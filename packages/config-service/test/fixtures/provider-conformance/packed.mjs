import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { runInThisContext } from "node:vm";
import { root, run, tooling, withConsumer } from "../packed-consumer.mjs";

async function installBrowserProviders(directory) {
  const tarballs = [];
  for (const name of ["storage-provider-local-storage", "storage-provider-static-json"]) {
    const source = join(root, "packages", name);
    const manifest = JSON.parse(await readFile(join(source, "package.json"), "utf8"));
    run("pnpm", ["pack", "--pack-destination", directory], source);
    const tarball = join(directory, `weaver-conf-${name}-${manifest.version}.tgz`);
    console.log(`packed sha256 ${name}: ${createHash("sha256").update(await readFile(tarball)).digest("hex")}`);
    tarballs.push(tarball);
  }
  run("pnpm", ["add", "--ignore-scripts", "--offline", ...tarballs], directory);
}

async function runtimeImports(directory) {
  const require = createRequire(join(directory, "package.json"));
  for (const peer of ["mongodb", "simple-git", "react", "@scompr/core"]) assert.throws(() => require.resolve(peer), { code: "MODULE_NOT_FOUND" });
  for (const format of ["esm", "cjs"]) {
    const load = async (name) => format === "cjs" ? require(name) : import(pathToFileURL(require.resolve(name).replace(/\.cjs$/, ".js")));
    const memory = await load("@weaver-conf/storage-providers"), staticJson = await load("@weaver-conf/storage-provider-static-json");
    const local = await load("@weaver-conf/storage-provider-local-storage");
    const provider = memory.createInMemoryStorageProvider({ id: "m", layer: "base" });
    await provider.write("ns.key", { '雪["quoted"]': [null, true] });
    const entries = (await provider.load()).entries;
    const readonly = staticJson.createStaticJsonStorageProvider({ id: "s", layer: "base", data: entries });
    assert.deepEqual((await readonly.load()).entries, entries);
    assert.equal(typeof local.createLocalStorageProvider, "function");
  }
}

async function declarations(directory, nodeProviders) {
  const text = `import { createInMemoryStorageProvider, createGitStorageProvider } from '@weaver-conf/storage-providers';
import { createLocalStorageProvider } from '@weaver-conf/storage-provider-local-storage';
import { createStaticJsonStorageProvider } from '@weaver-conf/storage-provider-static-json';
import { buildPath } from '@weaver-conf/config-engine';
const memory = createInMemoryStorageProvider({id:'m',layer:'base'});
void memory.write!(buildPath(['ns','literal.dot']), null);
void createLocalStorageProvider({id:'l',layer:'user',storageKey:'data',storage:localStorage});
void createStaticJsonStorageProvider({id:'s',layer:'base',data:{ns:{x:undefined}}});
type Git = ReturnType<typeof createGitStorageProvider>;
const read = (git: Git) => git.loadLayer('scope'); void read;
`;
  for (const [module, moduleResolution, suffix] of [["NodeNext", "NodeNext", "mts"], ["NodeNext", "NodeNext", "cts"], ["ESNext", "Bundler", "mts"]]) {
    const source = nodeProviders ? text : text.split("\n").filter(line => !/storage-providers|memory|type Git|const read/.test(line)).join("\n");
    const filename = `providers.${suffix}`;
    await writeFile(join(directory, filename), source);
    run(process.execPath, [tooling.resolve("typescript/bin/tsc"), "--noEmit", "--strict", "--target", "ES2022", "--lib", "ES2022,DOM", "--module", module, "--moduleResolution", moduleResolution, filename], directory);
  }
}

async function browser(directory) {
  const names = ["config-engine", "config-types", "storage-provider-local-storage", "storage-provider-static-json"];
  for (const cjs of [false, true]) {
    const imports = names.map((name, index) => cjs ? `const p${index}=require('@weaver-conf/${name}');` : `import * as p${index} from '@weaver-conf/${name}';`).join("\n");
    const contents = `${imports}\nexport const modules=[p0,p1,p2,p3]; export async function exercise(){
const storage={value:null,getItem(){return this.value;},setItem(_key,value){this.value=value;}};
const provider=p2.createLocalStorageProvider({id:'l',layer:'user',storageKey:'data',storage});
await provider.write(p0.buildPath(['ns','literal.dot']), {'雪["quoted"]':[null,true]});
const data=(await provider.load()).entries;
return (await p3.createStaticJsonStorageProvider({id:'s',layer:'base',data}).load()).entries;
}`;
    const result = await tooling("esbuild").build({ stdin: { contents, resolveDir: directory, loader: "js" }, absWorkingDir: directory,
      bundle: true, platform: "browser", format: "iife", globalName: "proof", treeShaking: false, write: false, metafile: true });
    for (const [path, input] of Object.entries(result.metafile.inputs)) {
      assert.doesNotMatch(path, /storage-providers|weaver-server|mongodb|simple-git/);
      for (const imported of input.imports) { assert.equal(imported.external, undefined); assert.doesNotMatch(imported.path, /^node:/); }
    }
    const proof = runInThisContext(`(() => { ${result.outputFiles[0].text}; return proof; })()`);
    assert.deepEqual(await proof.exercise(), { ns: { "literal.dot": { '雪["quoted"]': [null, true] } } });
    console.log(`provider browser ${cjs ? "CJS" : "ESM"} unshaken inputs=${Object.keys(result.metafile.inputs).length} sha256=${createHash("sha256").update(result.outputFiles[0].text).digest("hex")}`);
  }
}

export async function packedProviderProof() {
  await withConsumer(async (directory) => {
    await installBrowserProviders(directory);
    await runtimeImports(directory);
    await declarations(directory, false);
    await browser(directory);
    // The Node adapter's published option types reference its optional peers.
    const peers = [];
    for (const name of ["simple-git", "mongodb", "@types/node"]) {
      const manifest = JSON.parse(await readFile(join(root, "packages/storage-providers/node_modules", name, "package.json"), "utf8"));
      peers.push(`${name}@${manifest.version}`);
    }
    // The consumer can reside on a different filesystem with an empty pnpm store.
    run("pnpm", ["add", "--lockfile-only", "--ignore-scripts", ...peers], directory);
    const isolated = ["--store-dir", join(directory, "peer-store"), "--ignore-scripts", "--config.confirmModulesPurge=false"];
    run("pnpm", ["fetch", ...isolated], directory);
    run("pnpm", ["install", "--offline", "--frozen-lockfile", ...isolated], directory);
    await declarations(directory, true);
  });
}

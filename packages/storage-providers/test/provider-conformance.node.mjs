import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildPath } from "@weaver-conf/config-engine";
import { createFileSystemStorageProvider, createGitStorageProvider, createInMemoryStorageProvider } from "../dist/index.js";

async function directory(t) {
  const path = await mkdtemp(join(tmpdir(), "weaver-conformance-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  return path;
}

function manager(localPath) {
  return {
    localPath, calls: [], fail: false,
    async commitAndPush(message, files) {
      this.calls.push({ message, files });
      return { success: !this.fail, error: "controlled failure" };
    },
    async refresh() { this.calls.push("refresh"); return { success: true }; },
    async revert(revision, actor) {
      this.calls.push({ revision, actor });
      return { success: true, data: { revertedCommits: 1 } };
    },
  };
}

for (const backend of ["memory", "filesystem", "git"]) {
  test(`${backend}: actual nested and literal storage keys, scoped isolation and reload`, async (t) => {
    const localPath = await directory(t);
    const common = { id: backend, layer: "base", writable: true };
    const provider = backend === "memory" ? createInMemoryStorageProvider(common)
      : backend === "filesystem" ? createFileSystemStorageProvider({ ...common, filePath: join(localPath, "data.json") })
      : createGitStorageProvider({ ...common, filePath: "data.json", gitManager: manager(localPath) });
    const literal = buildPath(["namespace", "literal.dot", '雪"quoted"']);
    assert.equal((await provider.write("namespace.key", { values: [null, 2] })).success, true);
    assert.equal((await provider.write(literal, "literal")).success, true);
    assert.deepEqual((await provider.load()).entries.namespace.key, { values: [null, 2] });
    assert.equal(Object.hasOwn((await provider.load()).entries, "namespace.key"), false);
    assert.equal((await provider.load()).entries.namespace["literal.dot"]['雪"quoted"'], "literal");
    await provider.writeLayer("scope/east", "namespace.key", null);
    assert.deepEqual((await provider.loadLayer("scope/east")).entries, { namespace: { key: null } });
    assert.notEqual((await provider.load()).entries.namespace.key, null);
    await provider.removeLayer("scope/east", "namespace.key");
    assert.deepEqual((await provider.loadLayer("scope/east")).entries, { namespace: {} });
    assert.equal((await provider.remove("absent.key")).success, true);
    await provider.remove(literal);
    assert.deepEqual((await provider.load()).entries.namespace["literal.dot"], {});
    const opaque = { '雪["quoted"]': [null, { "literal.dot": true }] };
    await provider.write("namespace.opaque", opaque);
    assert.deepEqual((await provider.load()).entries.namespace.opaque, opaque);
    await provider.write(buildPath(["namespace", "a..b"]), "literal-double-dot");
    assert.equal((await provider.load()).entries.namespace["a..b"], "literal-double-dot");
    const payload = { nested: [1] }, pending = provider.write("namespace.captured", payload);
    payload.nested.push(2); await pending;
    assert.deepEqual((await provider.load()).entries.namespace.captured, { nested: [1] });
  });
}

test("memory detaches constructor, scoped payload and returned containers; rejects accessors before invocation", async () => {
  const initial = { ns: { array: [{ value: 1 }], missing: undefined } };
  const provider = createInMemoryStorageProvider({ id: "m", layer: "base", initialEntries: initial });
  initial.ns.array[0].value = 2;
  const loaded = await provider.load(); loaded.entries.ns.array[0].value = 3;
  assert.equal((await provider.load()).entries.ns.array[0].value, 1);
  assert.equal(Object.hasOwn((await provider.load()).entries.ns, "missing"), true);
  const payload = { nested: [] }; await provider.writeLayer("east", "ns.key", payload);
  payload.nested.push("changed");
  assert.deepEqual((await provider.loadLayer("east")).entries.ns.key, { nested: [] });
  let calls = 0;
  await assert.rejects(provider.write("ns.bad", { get secret() { calls++; return 1; } }), { code: "VALIDATION_ERROR" });
  assert.equal(calls, 0);
});

test("Git flush stages exact physical files, retains failed batch and writes arriving during await", async (t) => {
  const gitManager = manager(await directory(t));
  const provider = createGitStorageProvider({ id: "g", layer: "base", filePath: "data.json", gitManager });
  await provider.write("ns.key", 1); await provider.writeLayer("scope/east", "ns.key", 2);
  gitManager.fail = true;
  await assert.rejects(provider.flush(), /Git flush failed/); assert.equal(provider.dirty, true);
  assert.deepEqual(gitManager.calls[0].files, ["data.json", "data.json.scope%2Feast.json"]);
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  gitManager.commitAndPush = async function (_message, files) { this.calls.push({ files }); await gate; return { success: true }; };
  const flushing = provider.flush();
  const later = provider.writeLayer("later", "ns.key", 3);
  const same = provider.write("ns.key", 4);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(JSON.parse(await readFile(join(gitManager.localPath, "data.json"), "utf8")).ns.key, 1);
  release(); await flushing; await Promise.all([later, same]); assert.equal(provider.dirty, true);
  await provider.flush(); assert.equal(provider.dirty, false);
  assert.deepEqual(gitManager.calls.at(-1).files, ["data.json.later.json", "data.json"]);
  await provider.refresh(); assert.deepEqual(await provider.revert("revision", "actor"), { revertedCommits: 1 });
});

test("readonly overlays remain composable; writable hidden overlays fail before filesystem effects", async (t) => {
  const path = await directory(t), filePath = join(path, "base.json"), overlay = join(path, "east.json");
  await writeFile(filePath, JSON.stringify({ ns: { flag: "base", retained: true } }));
  await writeFile(overlay, JSON.stringify({ ns: { flag: "east" } }));
  const options = { id: "f", layer: "base", filePath, environmentOverlayPath: overlay };
  const provider = createFileSystemStorageProvider(options);
  assert.deepEqual((await provider.load()).entries, { ns: { flag: "east", retained: true } });
  assert.equal((await provider.write("ns.flag", "no")).success, false);
  assert.throws(() => createFileSystemStorageProvider({ ...options, writable: true }), { code: "VALIDATION_ERROR" });
  const gitManager = manager(path);
  assert.throws(() => createGitStorageProvider({ ...options, filePath: "base.json", environmentOverlayPath: "east.json", gitManager }), { code: "VALIDATION_ERROR" });
  assert.deepEqual(gitManager.calls, []);
  assert.equal(JSON.parse(await readFile(filePath, "utf8")).ns.flag, "base");
});

import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const example = join(root, "examples", "embedded-client");
const { dependencies } = JSON.parse(await readFile(join(example, "package.json"), "utf8"));
const direct = Object.keys(dependencies);

function pnpm(args, cwd = root, capture = false) {
  return execFileSync("pnpm", args, {
    cwd, encoding: "utf8", stdio: ["ignore", capture ? "pipe" : "inherit", "inherit"],
    env: { ...process.env, NODE_PATH: "" },
  });
}

async function installPackedConsumer(directory) {
  const filters = direct.map(name => `--filter-prod=${name}...`);
  const packages = JSON.parse(pnpm([...filters, "list", "--depth", "-1", "--json"], root, true));
  const overrides = {};
  for (const { name, path } of packages) {
    const tarball = `${name.replace("/", "-")}.tgz`;
    pnpm(["pack", "--out", join(directory, tarball)], path, true);
    overrides[name] = `file:./${tarball}`;
  }
  for (const name of direct) {
    if (!overrides[name]) throw new Error(`Missing workspace package for example: ${name}`);
  }
  await writeFile(join(directory, "pnpm-workspace.yaml"),
    `packages: []\nlinkWorkspacePackages: false\nautoInstallPeers: false\noverrides: ${JSON.stringify(overrides)}\n`);
  pnpm(["install", "--ignore-scripts"], directory);
}

pnpm(["exec", "turbo", "build", ...direct.map(name => `--filter=${name}`)]);
const directory = await mkdtemp(join(tmpdir(), "weaver-embedded-client-"));
try {
  for (const path of ["package.json", "host.mjs", "display.mjs", "demo.mjs", "test"]) {
    await cp(join(example, path), join(directory, path), { recursive: true });
  }
  await installPackedConsumer(directory);
  pnpm(["run", "demo"], directory);
  pnpm(["test"], directory);
} finally {
  await rm(directory, { recursive: true, force: true });
}

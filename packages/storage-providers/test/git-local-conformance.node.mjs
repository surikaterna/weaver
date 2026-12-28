import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { simpleGit } from "simple-git";
import { createGitManager, createGitStorageProvider } from "../dist/index.js";

async function checkout(t) {
  const directory = await mkdtemp(join(tmpdir(), "weaver-local-git-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const remote = join(directory, "remote.git"), seed = join(directory, "seed"), clone = join(directory, "clone");
  const env = { PATH: process.env.PATH, HOME: directory, XDG_CONFIG_HOME: directory, GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0",
    GIT_AUTHOR_NAME: "Provider fixture", GIT_AUTHOR_EMAIL: "fixture@example.invalid",
    GIT_COMMITTER_NAME: "Provider fixture", GIT_COMMITTER_EMAIL: "fixture@example.invalid" };
  const git = (cwd, ...args) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  git(directory, "init", "--bare", "--initial-branch=main", remote);
  await mkdir(seed); git(seed, "init", "--initial-branch=main");
  await writeFile(join(seed, "data.json"), '{"alpha":{"flag":"initial"}}');
  git(seed, "add", "data.json"); git(seed, "commit", "-m", "fixture seed");
  git(seed, "remote", "add", "origin", remote); git(seed, "push", "-u", "origin", "main");
  const baseline = git(seed, "rev-parse", "HEAD");
  const gitManager = createGitManager({ repoUrl: remote, localPath: clone, git: simpleGit().env(env) });
  const cloned = await gitManager.ensureClone();
  assert.equal(cloned.success, true, cloned.error);
  return { git, remote, seed, clone, baseline, gitManager };
}

test("flush cannot silently pull a sibling scope; explicit refresh and retry preserve both edits", async (t) => {
  const { git, remote, seed, clone, gitManager } = await checkout(t);
  const provider = createGitStorageProvider({ id: "git", layer: "base", filePath: "data.json", gitManager });
  const file = "data.json.tenant%3Aeast.json";
  await writeFile(join(seed, file), '{"app":{"sibling":"remote"}}');
  git(seed, "add", file); git(seed, "commit", "-m", "remote scope"); git(seed, "push");
  await provider.write("alpha.flag", "local");
  await assert.rejects(provider.flush(), /Git flush failed/);
  assert.equal(provider.dirty, true);
  await assert.rejects(readFile(join(clone, file)), { code: "ENOENT" });
  await provider.refresh();
  assert.equal((await provider.loadLayer("tenant:east")).entries.app.sibling, "remote");
  await provider.flush();
  assert.equal(provider.dirty, false);
  assert.equal(JSON.parse(git(remote, "show", "main:data.json")).alpha.flag, "local");
  assert.equal(JSON.parse(git(remote, "show", `main:${file}`)).app.sibling, "remote");
});

test("shared checkout flushes two tracked layers independently and treats wildcard scopes literally", async (t) => {
  const { git, remote, clone, gitManager } = await checkout(t);
  const layer = (filePath) => createGitStorageProvider({ id: filePath, layer: "base", filePath, gitManager });
  const a = layer("data.json"), b = layer("second.json");
  await b.write("n", 0); await b.flush();
  await a.write("n", 1); await b.write("n", 2);
  await writeFile(join(clone, "data.json.region%3Aeast.json"), "{}");
  await a.writeLayer("region:*", "n", 3);
  await a.flush();
  assert.equal(a.dirty, false); assert.equal(b.dirty, true);
  assert.equal(JSON.parse(git(remote, "show", "main:second.json")).n, 0);
  assert.equal(JSON.parse(git(remote, "show", "main:data.json.region%3A*.json")).n, 3);
  assert.equal(git(clone, "status", "--porcelain", "--", "data.json.region%3Aeast.json"), "?? data.json.region%3Aeast.json");
  await b.flush();
  assert.equal(JSON.parse(git(remote, "show", "main:second.json")).n, 2);
  assert.equal(b.dirty, false);
});

test("actual GitManager persists base/scoped files, retries a rejected local-remote push and retains refresh/revert", async (t) => {
  const { git, remote, clone, baseline, gitManager } = await checkout(t);
  await writeFile(join(clone, "unrelated.txt"), "not provider data");
  const provider = createGitStorageProvider({ id: "git", layer: "base", filePath: "data.json", gitManager });
  await provider.write("alpha.flag", "base");
  await provider.writeLayer("scope/east", "alpha.opaque", { '雪["quoted"]': [null, true] });
  await provider.flush(); assert.equal(provider.dirty, false);
  assert.deepEqual(git(remote, "ls-tree", "--name-only", "main").split("\n"), ["data.json", "data.json.scope%2Feast.json"]);
  assert.equal(git(clone, "status", "--porcelain"), "?? unrelated.txt");
  assert.deepEqual(JSON.parse(git(remote, "show", "main:data.json.scope%2Feast.json")), { alpha: { opaque: { '雪["quoted"]': [null, true] } } });
  await provider.removeLayer("scope/east", "alpha.opaque"); await provider.flush();
  assert.deepEqual(JSON.parse(git(remote, "show", "main:data.json.scope%2Feast.json")), { alpha: {} });
  await provider.write("alpha.flag", "retry");
  const rejectionHook = join(remote, "hooks", "pre-receive");
  await writeFile(rejectionHook, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  await assert.rejects(provider.flush(), /Git flush failed/); assert.equal(provider.dirty, true);
  const pendingCommit = git(clone, "rev-parse", "HEAD");
  assert.equal(JSON.parse(git(clone, "show", "HEAD:data.json")).alpha.flag, "retry");
  assert.equal(JSON.parse(git(remote, "show", "main:data.json")).alpha.flag, "base");
  await rm(rejectionHook);
  await provider.flush(); assert.equal(provider.dirty, false);
  assert.equal(git(remote, "rev-parse", "main"), pendingCommit);
  assert.equal(JSON.parse(git(remote, "show", "main:data.json")).alpha.flag, "retry");
  await provider.refresh();
  const reverted = await provider.revert(baseline, "fixture"); assert.ok(reverted.revertedCommits >= 3);
  assert.equal((await provider.load()).entries.alpha.flag, "initial");
  assert.equal(JSON.parse(await readFile(join(clone, "data.json"), "utf8")).alpha.flag, "initial");
});

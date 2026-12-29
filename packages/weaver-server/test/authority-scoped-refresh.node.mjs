import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createGitStorageProvider, createInMemoryStorageProvider } from "@weaver-conf/storage-providers";
import { createWeaverConfigService } from "../src/core/config-service.ts";
import { createScopeManager } from "../src/core/scope-manager.ts";
import { registerTestService } from "./fixtures/schema-authority.mjs";

const scopePath = [{ scopeId: "tenant", value: "east" }];
const layer = "tenant:east";

test("service flush waits for sibling edits queued behind the first Git commit", async (t) => {
  const localPath = await mkdtemp(join(tmpdir(), "weaver-sibling-flush-"));
  t.after(() => rm(localPath, { recursive: true, force: true }));
  const started = Promise.withResolvers(), resume = Promise.withResolvers(), commits = [];
  const gitManager = {
    localPath,
    async commitAndPush(_message, files) {
      commits.push(files);
      started.resolve();
      await resume.promise;
      return { success: true };
    },
  };
  const make = id => createGitStorageProvider({ id, layer: id, filePath: `${id}.json`, gitManager });
  const first = make("first"), second = make("second");
  const service = await createWeaverConfigService({ providers: [first, second], environment: "dev" });
  await first.write("app.flag", true);
  const drain = service.flush();
  await started.promise;
  const edit = second.write("app.flag", true);
  resume.resolve();
  await drain;
  assert.deepEqual(commits, [["first.json"], ["second.json"]]);
  assert.equal((await edit).success, true);
  assert.equal(second.dirty, false);
});

test("a failed cached scope reload cannot roll back a refreshed base before patch", async () => {
  const base = createInMemoryStorageProvider({ id: "platform", layer: "platform" });
  const scope = createInMemoryStorageProvider({ id: "tenant", layer: "tenant" });
  await base.write("app.settings", { flag: false, sibling: "old" });
  const service = await createWeaverConfigService({ providers: [base, scope], environment: "dev" });
  const schemaRegistry = await registerTestService(service, "app", "dev", {
    settings: { type: "object", properties: { flag: { type: "boolean" }, sibling: { type: "string" } } },
  });
  assert.equal(await service.get("app.settings.sibling", { scopePath }), "old");
  base.refresh = async () => { await base.write("app.settings.sibling", "remote"); };
  scope.loadLayer = async () => { throw new Error("scope unavailable"); };
  await assert.rejects(service.refreshProviders(), /scope unavailable/);
  assert.equal(await service.get("app.settings.sibling"), "remote");
  const result = await service.patchRegisteredPath("platform", "/app/settings/flag", true, { schemaRegistry });
  assert.equal(result.success, true, JSON.stringify(result));
  await service.flush();
  assert.deepEqual((await base.load()).entries.app.settings, { flag: true, sibling: "remote" });
});

test("registered scoped patches retain siblings from Git refresh and explicit reload", async (t) => {
  const localPath = await mkdtemp(join(tmpdir(), "weaver-scope-refresh-"));
  t.after(() => rm(localPath, { recursive: true, force: true }));
  const replace = sibling => writeFile(join(localPath, "data.json.tenant%3Aeast.json"),
    JSON.stringify({ app: { settings: { flag: false, sibling } } }));
  await replace("before");
  const gitManager = {
    localPath,
    async refresh() { await replace("pulled"); return { success: true }; },
    async commitAndPush() { return { success: true }; },
  };
  const provider = createGitStorageProvider({ id: "git", layer: "tenant", filePath: "data.json", gitManager });
  const platform = createInMemoryStorageProvider({ id: "platform", layer: "platform" });
  const service = await createWeaverConfigService({ providers: [platform, provider], environment: "dev" });
  const schemaRegistry = await registerTestService(service, "app", "dev", {
    settings: { type: "object", properties: { flag: { type: "boolean" }, sibling: { type: "string" } } },
  });
  const scopes = createScopeManager({ configService: service, schemaRegistry });
  const provision = await scopes.provision({ scopeId: "tenant", value: "east", actor: "host" });
  assert.equal(provision.success, true);
  const read = () => service.get("app.settings.sibling", { scopePath });
  assert.equal(await read(), "before");
  for (const sibling of ["before", "pulled", "reloaded"]) {
    if (sibling === "pulled") await service.refreshProviders();
    if (sibling === "reloaded") { await replace(sibling); await service.reloadProvider("git"); }
    assert.equal(await read(), sibling);
    const result = await service.patchRegisteredPath(layer, "/app/settings/flag", true, { schemaRegistry, scopePath });
    assert.equal(result.success, true, JSON.stringify(result));
    await service.flush();
    assert.deepEqual((await provider.loadLayer(layer)).entries.app.settings, { flag: true, sibling });
  }
});

test("reloading a non-owner cannot replace another provider's dynamic scope", async () => {
  const first = createInMemoryStorageProvider({ id: "first", layer: "tenant" });
  const second = createInMemoryStorageProvider({ id: "second", layer: "tenant" });
  await first.writeLayer(layer, "key", "first");
  await second.writeLayer(layer, "key", "second");
  const service = await createWeaverConfigService({ providers: [first, second], environment: "dev" });
  const read = () => service.get("key", { scopePath });
  assert.equal(await read(), "first");
  await first.writeLayer(layer, "key", "updated");
  await service.reloadProvider("second");
  assert.equal(await read(), "first");
  await service.refreshProviders();
  assert.equal(await read(), "updated");
});

test("a cold read completing mid-refresh cannot publish or return stale entries", async () => {
  const provider = createInMemoryStorageProvider({ id: "tenant", layer: "tenant" });
  const cold = Promise.withResolvers(), resume = Promise.withResolvers();
  const pulling = Promise.withResolvers(), pulled = Promise.withResolvers();
  let value = "before";
  provider.loadLayer = async () => {
    const captured = value;
    cold.resolve();
    await resume.promise;
    return { entries: { key: captured } };
  };
  provider.refresh = async () => {
    pulling.resolve();
    await pulled.promise;
    value = "after";
  };
  const service = await createWeaverConfigService({ providers: [provider], environment: "dev" });
  const read = service.get("key", { scopePath });
  await cold.promise;
  const refresh = service.refreshProviders();
  await pulling.promise;
  resume.resolve();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual((await service.resolveAll()).scopes, {});
  pulled.resolve();
  await refresh;
  assert.equal(await read, "after");
});

test("a cold scoped read finishing after refresh cannot repopulate stale data", async () => {
  const provider = createInMemoryStorageProvider({ id: "tenant", layer: "tenant" });
  const started = Promise.withResolvers(), resume = Promise.withResolvers();
  let value = "before";
  provider.loadLayer = async () => {
    const captured = value;
    started.resolve();
    await resume.promise;
    return { entries: { key: captured } };
  };
  provider.refresh = async () => { value = "after"; };
  const service = await createWeaverConfigService({ providers: [provider], environment: "dev" });
  const cold = service.get("key", { scopePath });
  await started.promise;
  await service.refreshProviders();
  resume.resolve();
  assert.equal(await cold, "after");
  assert.equal(await service.get("key", { scopePath }), "after");
});

test("a failed refresh cannot leave a previously cached scope usable after a pull", async () => {
  const provider = createInMemoryStorageProvider({ id: "tenant", layer: "tenant" });
  await provider.writeLayer(layer, "key", "before");
  const service = await createWeaverConfigService({ providers: [provider], environment: "dev" });
  assert.equal(await service.get("key", { scopePath }), "before");
  provider.refresh = async () => {
    await provider.writeLayer(layer, "key", "after");
    throw new Error("refresh interrupted");
  };
  await assert.rejects(service.refreshProviders(), /refresh interrupted/);
  assert.equal(await service.get("key", { scopePath }), "after");
});

test("a failed flush does not starve the next dirty layer and still reports the error", async () => {
  const calls = [];
  function dirty(id) {
    return {
      id, layer: id, writable: true, dirty: true,
      async load() { return { entries: {} }; },
      async flush() {
        calls.push(id);
        if (id === "first") throw new Error("push rejected");
      },
    };
  }
  const service = await createWeaverConfigService({ providers: [dirty("first"), dirty("second")], environment: "dev" });
  await assert.rejects(service.flush(), /push rejected/);
  assert.deepEqual(calls, ["first", "second"]);
});

import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { createFileSystemStorageProvider, createGitStorageProvider } from "../../storage-providers/dist/index.js";
import { commands, writable, writableOptions, writer } from "./fixtures/writable-memory.mjs";
import { registration } from "./fixtures/memory.mjs";
import { principal } from "./fixtures/authority.mjs";
import { actualProvider, opaque, storageEvents } from "./fixtures/provider-conformance/providers.mjs";
import { packedProviderProof } from "./fixtures/provider-conformance/packed.mjs";

test("packed provider ESM/CJS, strict types and unshaken browser graph with optional peers absent", packedProviderProof);

function inputFor(providers) {
  const input = writableOptions(providers);
  input.schemas = [registration("east", "alpha", { type: "object", additionalProperties: true })];
  return input;
}
async function mount(provider, extra = {}) {
  const input = extra.input ?? inputFor([provider]);
  return writable({ provider, input, host: { writers: provider.writable ? [writer(provider, { flush: provider.flush ? "required" : "none" })] : [] }, ...extra });
}
async function apply(setup, command) {
  const result = await setup.mutations.apply(commands(setup.input, command));
  assert.equal(result.success, true, JSON.stringify(result));
  return result;
}

for (const backend of ["memory", "filesystem", "git", "localStorage"]) {
  test(`${backend}: actual provider canonical apply/get/snapshot/reload, opaque JSON and direct-path rejection`, async (t) => {
    const { provider } = await actualProvider(t, backend), setup = await mount(provider);
    t.after(() => setup.root.dispose());
    await apply(setup, { operation: "set", path: "/alpha", value: { nested: { key: 1 }, opaque, "literal.dot": { '雪"quoted"': "literal" }, array: [null, 1] } });
    assert.equal(setup.reader.get(["literal.dot", '雪"quoted"']), "literal");
    assert.deepEqual(setup.reader.get(["opaque"]), opaque);
    assert.deepEqual(setup.reader.snapshot(["opaque"]).value, { state: "value", value: opaque });
    assert.deepEqual((await provider.load()).entries.alpha.opaque, opaque);
    await apply(setup, { operation: "patch", path: "/alpha/nested/added", value: true });
    await apply(setup, { operation: "set", path: "/alpha/array", value: [3, null] });
    const before = await provider.load(), revision = setup.reader.revision;
    const rejected = await setup.mutations.apply(commands(setup.input, { operation: "set", path: '/alpha/opaque/雪["quoted"]', value: "no" }));
    assert.equal(rejected.error.code, "VALIDATION_ERROR");
    assert.throws(() => setup.reader.get(['雪["quoted"]']), { code: "VALIDATION_ERROR" });
    assert.deepEqual(await provider.load(), before); assert.equal(setup.reader.revision, revision);
    assert.equal((await setup.root.reloadProvider(provider.id)).ok, true);
    assert.deepEqual(setup.reader.get(["nested"]), { key: 1, added: true });
    assert.deepEqual(setup.reader.get(["array"]), [3, null]);
    assert.deepEqual(setup.reader.get(["opaque"]), opaque);
    assert.equal(Object.hasOwn((await provider.load()).entries, "alpha.nested"), false);
    await apply(setup, { operation: "remove", path: "/alpha/nested/key" });
    await apply(setup, { operation: "remove", path: "/alpha/missing" });
    await apply(setup, { operation: "remove", path: "/alpha/opaque" });
    assert.deepEqual((await provider.load()).entries.alpha.nested, { added: true });
    assert.equal((await setup.root.reloadProvider(provider.id)).ok, true);
    assert.equal(setup.reader.get(["opaque"]), undefined);
  });
}

test("static actual readonly provider retains opaque object snapshots and rejects mutation", async (t) => {
  const { provider } = await actualProvider(t, "static", { alpha: { opaque } });
  const setup = await mount(provider); t.after(() => setup.root.dispose());
  assert.deepEqual(setup.reader.get(["opaque"]), opaque);
  assert.deepEqual(setup.reader.snapshot().value, { state: "value", value: { opaque } });
  assert.equal((await setup.root.reloadProvider(provider.id)).ok, true);
  const result = await setup.mutations.apply(commands(setup.input, { operation: "set", path: "/alpha/opaque", value: null }));
  assert.equal(result.success, false);
  assert.deepEqual((await provider.load()).entries.alpha.opaque, opaque);
});

for (const backend of ["memory", "filesystem", "git"]) {
  test(`${backend}: explicit scoped dialect reads and writes the same opaque layer selection`, async (t) => {
    const { provider: base } = await actualProvider(t, backend);
    const { provider: scoped } = await actualProvider(t, backend, {}, `${backend}-scope`, "regional");
    await base.write("alpha.flag", "base");
    const input = inputFor([base, scoped]), scopePath = [{ scopeId: "region", value: "east/雪" }], physical = "literal/scope:雪";
    input.layers[1] = { kind: "scope", layer: "regional", providerIds: [scoped.id] };
    Object.assign(input.providers[1], { layer: "regional", scopePath, operation: { kind: "load-layer", layer: physical } });
    const claims = principal(input), identity = { environment: "east", scopePath };
    claims.grants.push({ ...claims.grants[0], identity });
    const setup = await mount(base, { input, claims, host: { writers: [writer(base), writer(scoped, {
      operation: { kind: "write-layer", layer: physical }, flush: scoped.flush ? "required" : "none",
    })] } });
    t.after(() => setup.root.dispose());
    const reader = setup.reader.withScope(scopePath); await reader.prepare();
    await apply(setup, { operation: "set", identity, layer: "regional", path: "/alpha/flag", value: "scoped" });
    assert.equal(reader.get(["flag"]), "scoped"); assert.equal(setup.reader.get(["flag"]), "base");
    assert.deepEqual((await scoped.loadLayer(physical)).entries, { alpha: { flag: "scoped" } });
    assert.deepEqual((await scoped.load()).entries, {});
    assert.equal((await setup.root.reloadProvider(scoped.id)).ok, true);
    await apply(setup, { operation: "remove", identity, layer: "regional", path: "/alpha/flag" });
    assert.equal(reader.get(["flag"]), "base");
  });
}

test("one Git pull restages every prepared sibling and fences edits on incomplete reload", async (t) => {
  const { provider: base, manager, directory } = await actualProvider(t, "git");
  const scoped = createGitStorageProvider({ id: "sibling", layer: "regional", filePath: "other.json", gitManager: manager });
  const input = inputFor([base, scoped]), scopePath = [{ scopeId: "region", value: "east" }];
  const identity = { environment: "east", scopePath };
  input.layers[1] = { kind: "scope", layer: "regional", providerIds: [scoped.id] };
  Object.assign(input.providers[1], { scopePath, operation: { kind: "load-layer", layer: "east" } });
  const claims = principal(input);
  claims.grants.push({ ...claims.grants[0], identity });
  await scoped.writeLayer("east", "alpha.cfg", { sibling: "old" });
  const setup = await mount(base, { input, claims, host: { writers: [writer(base), writer(scoped, {
    operation: { kind: "write-layer", layer: "east" }, flush: "required",
  })] } });
  t.after(() => setup.root.dispose());
  const reader = setup.reader.withScope(scopePath);
  await reader.prepare();
  let broken = true, pulls = 0;
  manager.refresh = async () => {
    pulls++;
    await writeFile(join(directory, "data.json"), '{"alpha":{"flag":"pulled"}}');
    await writeFile(join(directory, "other.json.east.json"), broken ? "{" : '{"alpha":{"cfg":{"sibling":"remote"}}}');
    return { success: true };
  };
  const patch = { operation: "patch", identity, layer: "regional", path: "/alpha/cfg/edited", value: true };
  assert.equal((await setup.root.reloadProvider(base.id)).ok, false);
  assert.equal(setup.reader.get(["flag"]), undefined);
  assert.equal(reader.get(["cfg", "sibling"]), "old");
  assert.equal((await setup.mutations.apply(commands(input, patch))).error.code, "WRITE_UNAVAILABLE");
  broken = false;
  assert.equal((await setup.root.reloadProvider(base.id)).ok, true);
  assert.equal(pulls, 2);
  assert.equal(setup.reader.get(["flag"]), "pulled");
  assert.equal(reader.get(["cfg", "sibling"]), "remote");
  assert.equal(reader.revision, setup.reader.revision);
  await apply(setup, patch);
  assert.deepEqual((await scoped.loadLayer("east")).entries.alpha.cfg, { sibling: "remote", edited: true });
});

test("explicit writable filesystem base and overlay bindings preserve independent files and reset fallback", async (t) => {
  const { provider: base, directory } = await actualProvider(t, "filesystem");
  const overlayPath = join(directory, "east.json");
  const overlay = createFileSystemStorageProvider({ id: "overlay-file", layer: "east-override", filePath: overlayPath, writable: true });
  await base.write("alpha.flag", "base");
  const input = inputFor([base, overlay]);
  const setup = await mount(base, { input, host: { writers: [writer(base), writer(overlay)] } });
  t.after(() => setup.root.dispose());
  await apply(setup, { operation: "set", path: "/alpha/flag", layer: "east-override", value: "east" });
  assert.equal(setup.reader.get(["flag"]), "east");
  assert.equal((await base.load()).entries.alpha.flag, "base");
  assert.equal(JSON.parse(await readFile(overlayPath, "utf8")).alpha.flag, "east");
  await apply(setup, { operation: "set", path: "/alpha/flag", value: "new-base" });
  assert.equal(setup.reader.get(["flag"]), "east");
  await apply(setup, { operation: "remove", path: "/alpha/flag", layer: "east-override" });
  assert.equal(setup.reader.get(["flag"]), "new-base");
  assert.equal((await setup.root.reloadProvider(overlay.id)).ok, true);
  assert.equal(setup.reader.inspect(["flag"]).effectiveLayer, base.layer);
});

test("Git required flush failure is unknown and fences the canonical writer without clearing pending persistence", async (t) => {
  const { provider, manager } = await actualProvider(t, "git"), setup = await mount(provider);
  t.after(() => setup.root.dispose()); manager.fail = true;
  const result = await setup.mutations.apply(commands(setup.input, { operation: "set", path: "/alpha/flag", value: "written" }));
  assert.equal(result.success, false); assert.equal(provider.dirty, true);
  assert.equal((await provider.load()).entries.alpha.flag, "written");
  assert.match(JSON.stringify(result), /unknown/);
  manager.fail = false; await provider.flush(); assert.equal(provider.dirty, false);
  const blocked = await setup.mutations.apply(commands(setup.input, { operation: "set", path: "/alpha/flag", value: "no retry" }));
  assert.equal(blocked.success, false); assert.equal((await provider.load()).entries.alpha.flag, "written");
});

test("localStorage corrupt/security reloads retain prior root generation; area/clear hints use actual storage", async (t) => {
  const events = storageEvents(t), { provider, storage } = await actualProvider(t, "localStorage", { alpha: { flag: "good" } });
  const input = inputFor([provider]); input.providers[0].watch = true;
  const setup = await mount(provider, { input }); t.after(() => setup.root.dispose());
  const revision = setup.reader.revision;
  storage.setItem("data", "");
  events.emit({ storageArea: storage, key: "data", newValue: "" });
  assert.equal((await setup.root.reloadProvider(provider.id)).ok, false);
  assert.equal(setup.reader.get(["flag"]), "good"); assert.equal(setup.reader.revision, revision);
  const original = storage.getItem; storage.getItem = () => { throw Error("private"); };
  assert.equal((await setup.root.reloadProvider(provider.id)).ok, false);
  assert.equal(setup.reader.revision, revision); storage.getItem = original;
  storage.setItem("data", JSON.stringify({ alpha: { flag: "external" } }));
  events.emit({ storageArea: {}, key: "data" });
  await new Promise(resolve => setImmediate(resolve)); assert.equal(setup.reader.get(["flag"]), "good");
  const changed = new Promise(resolve => setup.reader.onChange(["flag"], resolve));
  events.emit({ storageArea: storage, key: "data", newValue: "corrupt-event-not-authority" });
  await changed; assert.equal(setup.reader.get(["flag"]), "external");
  const cleared = new Promise(resolve => setup.reader.onChange(["flag"], resolve));
  storage.clear(); events.emit({ storageArea: storage, key: null });
  await cleared; assert.equal(setup.reader.get(["flag"]), undefined);
  await setup.root.dispose(); assert.equal(events.listeners.size, 0);
});

test("localStorage quota failure returns an honest unknown receipt without publishing a fictional value", async (t) => {
  const { provider, storage } = await actualProvider(t, "localStorage", { alpha: { flag: "good" } });
  const setup = await mount(provider); t.after(() => setup.root.dispose());
  const revision = setup.reader.revision;
  storage.setItem = () => { throw new DOMException("PRIVATE", "QuotaExceededError"); };
  const result = await setup.mutations.apply(commands(setup.input, { operation: "set", path: "/alpha/flag", value: "not stored" }));
  assert.equal(result.success, false); assert.match(JSON.stringify(result), /unknown/);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE/);
  assert.equal(setup.reader.get(["flag"]), "good");
  // Successful uncertainty readback publishes an observation, not a committed write.
  assert.notEqual(setup.reader.revision, revision);
  assert.equal((await provider.load()).entries.alpha.flag, "good");
});

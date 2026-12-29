import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPath } from "@weaver-conf/config-engine";
import { createLocalStorageProvider } from "../dist/index.js";

// Unit I/O adapter only: the provider under test is the actual shipped class.
class FakeStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}
function setup(storage = new FakeStorage()) {
  return { storage, provider: createLocalStorageProvider({ id: "ls", layer: "user", storageKey: "data", storage }) };
}

test("localStorage uses one canonical nested codec, preserves literal dotted records and snapshots payloads", async () => {
  const { storage, provider } = setup();
  storage.setItem("data", JSON.stringify({ "ns.key": "literal" }));
  const payload = { values: [null, "雪"] }, pending = provider.write("ns.key", payload);
  payload.values.push("late"); assert.equal((await pending).success, true);
  assert.deepEqual((await provider.load()).entries, { "ns.key": "literal", ns: { key: { values: [null, "雪"] } } });
  await provider.write(buildPath(["ns", 'dot.雪"quoted"']), 2);
  assert.equal((await provider.load()).entries.ns['dot.雪"quoted"'], 2);
  const opaque = { '雪["quoted"]': [null, { "literal.dot": true }] };
  await provider.write("ns.opaque", opaque);
  assert.deepEqual((await provider.load()).entries.ns.opaque, opaque);
  await provider.remove("ns.key");
  assert.equal((await provider.load()).entries["ns.key"], "literal");
  assert.equal((await provider.remove("missing.key")).success, true);
});

test("invalid stored data never becomes empty or gets overwritten, including empty string", async () => {
  const { storage, provider } = setup();
  assert.deepEqual((await provider.load()).entries, {});
  for (const raw of ["", "secret{{", "null", "[]", "1", '"secret"']) {
    storage.setItem("data", raw);
    await assert.rejects(provider.load(), { code: "VALIDATION_ERROR", message: "Configuration storage contains invalid configuration data" });
    assert.equal((await provider.write("ns.key", 1)).success, false);
    assert.equal((await provider.remove("ns.key")).success, false);
    assert.equal(storage.getItem("data"), raw);
  }
});

test("read denial and quota failures are sanitized; unsupported values/accessors have no write effects", async () => {
  const { storage, provider } = setup();
  let calls = 0;
  for (const value of [NaN, Infinity, undefined, { x: undefined }, /pattern/, { get value() { calls++; return 1; } }]) {
    assert.equal((await provider.write("ns.key", value)).success, false);
    assert.equal(storage.getItem("data"), null);
  }
  assert.equal(calls, 0);
  storage.setItem = () => { throw new DOMException("secret", "QuotaExceededError"); };
  const result = await provider.write("ns.key", 1);
  assert.equal(result.success, false); assert.doesNotMatch(JSON.stringify(result), /secret/);
  storage.getItem = () => { throw new DOMException("secret", "SecurityError"); };
  await assert.rejects(provider.load(), { code: "SERVER_DEGRADED", message: "Configuration storage could not be read" });
});

test("watch filters storage area, accepts clear/corrupt reload hints and removes its listener", (t) => {
  const { storage, provider } = setup(); const listeners = new Set();
  for (const [name, callback] of [["addEventListener", (_name, handler) => listeners.add(handler)], ["removeEventListener", (_name, handler) => listeners.delete(handler)]]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value: callback, configurable: true });
    t.after(() => { if (original) Object.defineProperty(globalThis, name, original); else delete globalThis[name]; });
  }
  const events = [], off = provider.onExternalChange((changes) => events.push(changes));
  const emit = (event) => { for (const listener of listeners) listener({ oldValue: null, newValue: null, ...event }); };
  emit({ storageArea: new FakeStorage(), key: "data" }); emit({ storageArea: storage, key: "other" });
  assert.equal(events.length, 0);
  emit({ storageArea: storage, key: "data", newValue: '{"ns":{"key":1}}' });
  emit({ storageArea: storage, key: "data", newValue: "bad" });
  emit({ storageArea: storage, key: null });
  assert.equal(events.length, 3); assert.deepEqual(events[1], []);
  off(); off(); assert.equal(listeners.size, 0);
});

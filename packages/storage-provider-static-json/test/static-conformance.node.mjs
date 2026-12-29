import assert from "node:assert/strict";
import { test } from "node:test";
import { createStaticJsonStorageProvider } from "../dist/index.js";

test("static snapshot detaches input and each load while preserving own undefined", async () => {
  const data = { ns: { array: [{ value: 1 }], missing: undefined } };
  const provider = createStaticJsonStorageProvider({ id: "static", layer: "base", data });
  data.ns.array[0].value = 2;
  const first = await provider.load(); first.entries.ns.array[0].value = 3;
  assert.equal((await provider.load()).entries.ns.array[0].value, 1);
  assert.equal(Object.hasOwn((await provider.load()).entries.ns, "missing"), true);
  let calls = 0;
  const payload = { get value() { calls++; throw Error("secret"); } };
  assert.equal((await provider.write("ns", payload)).success, false);
  assert.equal((await provider.remove("ns")).success, false);
  assert.equal(provider.writable, false); assert.equal(calls, 0);
  assert.throws(() => createStaticJsonStorageProvider({ id: "s", layer: "b", data: payload }), { code: "VALIDATION_ERROR" });
  assert.equal(calls, 0);
});

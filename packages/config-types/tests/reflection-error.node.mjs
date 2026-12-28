import assert from "node:assert/strict";
import test from "node:test";
import { configurationServiceIdentitySchema } from "../dist/index.js";

test("safeParse contains a reflection failure", () => {
  const { proxy, revoke } = Proxy.revocable({}, {});
  revoke();
  assert.equal(configurationServiceIdentitySchema.safeParse(proxy).success, false);
});

test("service schemas parse captured descriptors without reading the caller again", () => {
  let reads = 0;
  const identity = { environment: "dev", scopePath: [] };
  const proxy = new Proxy(identity, { get() { reads++; throw new Error("reread"); } });
  assert.deepEqual(configurationServiceIdentitySchema.parse(proxy), identity);
  const accessor = { ...identity, get environment() { reads++; return "dev"; } };
  assert.equal(configurationServiceIdentitySchema.safeParse(accessor).success, false);
  assert.equal(reads, 0);
});

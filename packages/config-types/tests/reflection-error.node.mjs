import assert from "node:assert/strict";
import test from "node:test";
import { configurationServiceIdentitySchema } from "../dist/index.js";

test("safeParse contains a reflection failure", () => {
  const { proxy, revoke } = Proxy.revocable({}, {});
  revoke();
  assert.equal(configurationServiceIdentitySchema.safeParse(proxy).success, false);
});

import assert from "node:assert/strict";
import test from "node:test";
import { isNodeError } from "../dist/index.js";

test("isNodeError contains failures while inspecting caught values", () => {
  const { proxy, revoke } = Proxy.revocable(new Error(), {});
  revoke();
  assert.equal(isNodeError(proxy), false);
  const fail = () => { throw new Error("reflection"); };
  assert.equal(isNodeError(new Proxy(new Error(), { has: fail })), false);
  for (const key of ["code", "errno", "path", "syscall"]) {
    const error = Object.assign(new Error(), { code: "ENOENT" });
    assert.equal(isNodeError(Object.defineProperty(error, key, { get: fail })), false);
  }
});

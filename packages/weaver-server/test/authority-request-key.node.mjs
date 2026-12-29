import assert from "node:assert/strict";
import { test } from "node:test";
import { createRestAdapter } from "../src/transport/rest-adapter.ts";

test("request-key rejection returns existing 400 envelope without dispatch or revision changes", async () => {
  let effects = 0;
  const fail = async () => { effects++; throw Error("must not dispatch"); };
  const configService = { revision: "retained", get: fail, inspect: fail, set: fail, remove: fail, flush: fail };
  const adapter = createRestAdapter({ configService });
  for (const method of ["GET", "PUT", "DELETE"]) {
    // Express supplies decoded paths; the retained rollout test exercises HTTP encoding.
    for (const key of ["items[0]", "items[", "items]"]) {
      const response = await adapter.handleRequest(method, `/v1/config/billing/${key}`, {
        params: {}, query: {}, headers: {}, body: { value: "bad" },
      });
      assert.equal(response.status, 400);
      assert.equal(response.body.error.code, "UNSUPPORTED_OPERATION");
      assert.equal(response.body.meta.revision, "retained");
    }
  }
  assert.equal(effects, 0); assert.equal(configService.revision, "retained");
});

test("representable request keys retain the shared codec and unrelated service failures remain 500", async () => {
  const calls = [];
  const adapter = createRestAdapter({ configService: {
    revision: "retained",
    async set(layer, key) { calls.push({ layer, key }); throw Error("provider unavailable"); },
  } });
  const response = await adapter.handleRequest("PUT", "/v1/config/billing/literal.dot", {
    params: {}, query: {}, headers: {}, body: { value: "valid" },
  });
  assert.equal(response.status, 500); assert.equal(response.body.error.code, "INTERNAL_ERROR");
  assert.deepEqual(calls, [{ layer: "platform", key: "billing[literal.dot]" }]);
});

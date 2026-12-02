import { createLocalTransport } from "../src/local-transport.js";

const snapshot = {
  entries: { db: { host: "localhost", port: 5432 }, cache: { ttl: 300 } },
  scopes: { "tenant:t1": { feature: { x: true } }, "tenant:t1/env:prod": { feature: { y: false } } },
  revision: "rev-1",
  timestamp: "2026-01-01T00:00:00Z",
};

function makeSnapshot() {
  return JSON.parse(JSON.stringify(snapshot));
}

describe("LocalTransport", () => {
  test("resolveAll returns provided snapshot", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    const result = await t.resolveAll();
    expect(result).toEqual(snapshot);
  });

  test("get returns correct value", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    expect(await t.get("db.host")).toBe("localhost");
    expect(await t.get("feature.x", { scopePath: [{ scopeId: "tenant", value: "t1" }] })).toBe(true);
  });

  test("getNamespace returns subtree", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    const ns = await t.getNamespace("db");
    expect(ns).toEqual({ host: "localhost", port: 5432 });
  });

  test("subscribe + pushDelta fires handler", () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    const received = [];
    t.subscribe((delta) => received.push(delta));
    const delta = { action: "set", key: "db.host", value: "newhost", layer: "platform", environment: "prod", timestamp: "t1" };
    t.pushDelta(delta);
    expect(received.length).toBe(1);
    expect(received[0]).toEqual(delta);
  });

  test("close is safe to call multiple times", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    await t.close();
    await t.close();
  });

  test("inspect returns key info", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    const info = await t.inspect("db.host");
    expect(info).toEqual({ key: "db.host", value: "localhost", source: "local" });
  });

  test("snapshot reads are detached and writes never acknowledge a commit", async () => {
    const source = makeSnapshot();
    const t = createLocalTransport({ snapshot: source });
    source.entries.db.host = "caller edit";
    (await t.resolveAll()).entries.db.host = "borrower edit";
    for (const result of [await t.set("db.host", "new"), await t.remove("db.host"), await t.setMany({"db.port": 1})]) {
      expect(result.error.code).toBe("WRITE_UNAVAILABLE");
      expect(result.revision).toBeUndefined();
    }
    expect(await t.get("db.host")).toBe("localhost");
    expect(await t.get("db.port")).toBe(5432);
  });

  test("listScopes returns scope definitions from snapshot", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    const scopes = await t.listScopes();
    const ids = scopes.map(s => s.id).sort();
    expect(ids).toEqual(["env", "tenant"]);
    expect("label" in scopes[0]).toBeTruthy();
  });

  test("listScopeValues returns values for a scope", async () => {
    const t = createLocalTransport({ snapshot: makeSnapshot() });
    const values = await t.listScopeValues("tenant");
    expect(values).toEqual(["t1"]);
    const envValues = await t.listScopeValues("env");
    expect(envValues).toEqual(["prod"]);
  });

});

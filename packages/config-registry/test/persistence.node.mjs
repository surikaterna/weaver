import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import * as persistence from "../dist/persistence.js";
import { createRegistryAdapter } from "../dist/internal/server-adapter.js";
import { service } from "./fixtures/requests.mjs";
import { exercisePersistenceBoundary } from "./operation-support-fixture.mjs";

test("public ESM/CJS graph boundaries reject all own accessors without losing valid graphs", () => {
  const require = createRequire(import.meta.url);
  for (const codec of [persistence, require("../dist/persistence.cjs")])
    assert.deepEqual(exercisePersistenceBoundary(codec), { accessorCases: 16, getters: 0, calls: 0 });
});

test("ESM/CJS persistence share v1/v2 tuple codec, schema aliases and deterministic ordering", () => {
  const require = createRequire(import.meta.url);
  for (const codec of [persistence, require("../dist/persistence.cjs")]) {
    const adapter = createRegistryAdapter({ defaultEnvironment: "dev" });
    const request = service("prod/dev:x");
    const shared = { type: "string", title: "leaf", examples: ["value"] };
    request.schema = { type: "object", properties: { z: shared, a: shared }, additionalProperties: shared };
    const prepared = adapter.prepare(request); assert.equal(prepared.result.success, true); prepared.publish();
    const encoded = codec.serializeRegistry(adapter.snapshot());
    assert.equal(codec.serializedSchemaRegistrySchema.safeParse(encoded).success, true);
    for (const raw of [encoded, { environments: encoded.environments }]) {
      const decoded = codec.parsePersistedRegistry(raw);
      const schema = [...decoded.schemas.values()][0].schema;
      assert.equal(schema.properties.z, schema.properties.a);
      assert.equal(schema.properties.z, schema.additionalProperties);
      assert.equal(JSON.stringify(codec.serializeRegistry(decoded)), JSON.stringify(encoded));
    }
  }
});

test("standalone graph codecs consume detached structural fields, not inherited or reread values", () => {
  let reads = 0;
  const inherited = Object.create({ get type() { reads++; return "object"; } });
  assert.throws(() => persistence.encodeSchemaGraph(inherited), { code: "VALIDATION_ERROR" });
  const schema = new Proxy({ type: "object" }, { get() { reads++; throw Error(); } });
  const encoded = persistence.encodeSchemaGraph(schema);
  assert.equal(persistence.decodeSchemaGraph(new Proxy(encoded, { get() { reads++; throw Error(); } })).type, "object");
  assert.throws(() => persistence.decodeSchemaGraph({ ...encoded, nodes: [inherited] }), { code: "VALIDATION_ERROR" });
  assert.equal(reads, 0);
});

test("public parsing errors are static and typed; initial descriptor hazards never execute", () => {
  let gets = 0;
  const bad = { get environments() { gets++; throw Error("SECRET"); } };
  for (const input of [bad, null, {}, { version: 99, environments: {} }, { environments: { SECRET: {} } }])
    assert.throws(() => persistence.parsePersistedRegistry(input), (error) => {
      assert.equal(error.code, "VALIDATION_ERROR");
      assert.equal(error.message, "Invalid registry persistence data");
      assert.equal(error.cause, undefined); assert.equal(error.issues, undefined);
      assert.doesNotMatch(JSON.stringify(error), /SECRET/); return true;
    });
  assert.equal(gets, 0);
  assert.equal(persistence.parsePersistedRegistry(undefined).schemas.size, 0);
  assert.throws(() => persistence.decodeSchemaGraph({ encoding: "SECRET" }), { code: "VALIDATION_ERROR" });
});

test("public serializer admits the state envelope, map contents and metadata before encoding", () => {
  const adapter = createRegistryAdapter({ defaultEnvironment: "dev" });
  const prepared = adapter.prepare(service("dev"));
  assert.equal(prepared.result.success, true);
  prepared.publish();
  const state = adapter.snapshot();
  const [key, entry] = [...state.schemas][0];
  let gets = 0;
  const accessor = { get name() { gets++; return "unexpected"; } };
  for (const invalid of [
    { get schemas() { gets++; return state.schemas; }, slots: state.slots },
    { ...state, schemas: new Map([[key, { ...entry, metadata: {} }]]) },
    { ...state, schemas: new Map([[key, { ...entry, metadata: accessor }]]) },
    { ...state, schemas: new Map([[key, { ...entry, schema: { get type() { gets++; return "object"; } } }]]) },
    { ...state, schemas: new Map([[key,{...entry,schema:{type:"object","x-weaver":Object.create(accessor)}}]]) },
    { ...state, slots: new Map([[key, accessor]]) },
    { ...state, schemas: new Map([["wrong-key", entry]]) },
  ]) assert.throws(() => persistence.serializeRegistry(invalid), { code: "VALIDATION_ERROR" });
  assert.equal(gets, 0);
});

test("serializer preserves shared schema edges and cyclic annotation identity", () => {
  const adapter = createRegistryAdapter({ defaultEnvironment: "dev" });
  const prepared = adapter.prepare(service("dev")); prepared.publish();
  const state = adapter.snapshot(), [key,entry] = [...state.schemas][0];
  const literal = {}; literal.self = literal;
  const shared = { type: "string", default: literal };
  const changed = { ...entry, schema:{ type:"object", properties:{a:shared,b:shared} } };
  const encoded = persistence.serializeRegistry({...state,schemas:new Map([[key,changed]])});
  const restored = persistence.decodeSchemaGraph(encoded.environments.dev.schemas[entry.path].schema);
  assert.equal(restored.properties.a, restored.properties.b);
  assert.equal(restored.properties.a.default,literal);
  assert.throws(() => persistence.serializeRegistry({...state,schemas:new Map([[key,{...entry,metadata:{...entry.metadata,environment:"other"}}]])}),{code:"VALIDATION_ERROR"});
});

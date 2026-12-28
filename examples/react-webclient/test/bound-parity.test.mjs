import assert from "node:assert/strict";
import test from "node:test";
import { openLocalConfiguration } from "@weaver-conf/config-service/local";
import { createInMemoryStorageProvider } from "@weaver-conf/storage-providers/memory";
import { createBoundClient } from "@weaver-conf/weaver-client/bound";

const registration = { serviceId: "book", environment: "demo", owner: { name: "Book", contact: "book@example.org" }, fragmentSlots: [],
  schema: { type: "object", additionalProperties: false, properties: { title: { type: "string" }, pages: { type: "number", default: 0 },
    locked: { type: "string", "x-weaver": { writeRestriction: ["publisher"] } } } } };
async function open(write) {
  const provider = createInMemoryStorageProvider({ id: "tab", layer: "draft", initialEntries: {book:{title:"before"}} });
  const host = await openLocalConfiguration({ registration, provider, principalId: "reader", ...(write ? { write: { role:"editor", flush:"none" } } : {}) });
  return { provider, host, client:createBoundClient(host.reader,host.writer) };
}

test("storage writability does not issue a writer; a reader never implies write access", async () => {
  const {provider,host,client} = await open(false);
  try {
    assert.equal(host.writer,undefined);
    assert.equal(client.inspect(["title"]).effectiveLayer,"draft");
    assert.equal((await client.set(["title"],"after")).error.code,"WRITE_UNAVAILABLE");
    assert.deepEqual((await provider.load()).entries,{book:{title:"before"}});
  } finally { assert.equal((await host.close()).ok,true); }
});

for (const mode of ["direct", "bound"]) test(`${mode}: one authority decides edits, batch and remove`, async () => {
  const {provider,host,client} = await open(true);
  const events = [];
  const stop = client.onChange(["title"],event => events.push(event.current.value));
  const apply = edits => mode === "bound" ? client.apply(edits) : host.writer.authority.apply(edits.map(({path,...edit}) => ({...host.reader.selection, layer:host.writer.layer,path:["/book",...path].join("/"),...edit})));
  const set = (key,value) => ({operation:"set",path:[key],value});
  try {
    assert.equal(client.get(["pages"]), 0);
    assert.equal(host.reader.get(["pages"], {layer:"draft"}), undefined);
    assert.equal(host.reader.snapshot(["pages"]).value.value, 0);
    assert.equal(host.reader.inspect(["pages"]).effectiveSource, "schema");
    const valid = await apply([set("title","after"),set("pages",12)]);
    assert.equal(host.reader.inspect(["pages"]).effectiveLayer, "draft");
    assert.deepEqual(valid.results.map(item => item.effect),["committed","committed"]);
    const before = structuredClone(await provider.load());
    const revision = host.reader.revision;
    for (const [invalid,code] of [[set("undeclared",1),"SCHEMA_NOT_REGISTERED"],[set("pages","many"),"VALIDATION_ERROR"],[set("locked","private"),"POLICY_VIOLATION"]]) {
      const denied = await apply([set("title","not published"),invalid]);
      assert.equal(denied.outcome,"rejected"); assert.equal(denied.error.code,code);
      assert.deepEqual(await provider.load(),before); assert.equal(host.reader.revision,revision);
      assert.deepEqual(events,["after"]);
    }
    assert.equal((await apply([{operation:"remove",path:["pages"]}])).success,true);
    assert.equal(client.get(["pages"]),0);
    assert.equal(host.reader.inspect(["pages"]).effectiveLayer,undefined);
    assert.equal(Object.hasOwn((await provider.load()).entries.book,"pages"),false);
  } finally {stop(); await host.close();}
});

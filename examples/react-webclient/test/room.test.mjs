import assert from "node:assert/strict";
import test from "node:test";
import { openRoom } from "../src/room.mjs";

test("accepted palette edits and removal drive SDK subscriptions in this tab only", async () => {
  const room = await openRoom();
  const other = await openRoom();
  try {
    const seen = [];
    assert.equal(room.getPalette(), "paper");
    const unsubscribe = room.subscribe(() => seen.push(room.getPalette()));
    await room.select("night");
    assert.equal(other.getPalette(), "paper");
    await room.reset();
    unsubscribe();
    await room.select("dusk");
    assert.deepEqual(seen, ["night", "paper"]);
    assert.equal(room.getPalette(), "dusk");
  } finally {
    await Promise.all([room.close(), other.close()]);
  }
});

test("the registered palette enum governs edits and the audit hook reports actual outcomes", async () => {
  const room = await openRoom();
  try {
    assert.deepEqual(room.schema.properties.palette.enum, ["paper", "dusk", "night"]);
    assert.deepEqual(room.getAudit(), []);
    const observed = [];
    const stop = room.subscribeAudit(() => observed.push(room.getAudit().at(-1).phase));
    await room.select("night");
    await assert.rejects(room.select("ultraviolet"), /VALIDATION_ERROR/);
    assert.equal(room.getPalette(), "night");
    stop();
    await room.reset();
    assert.equal(room.getPalette(), room.schema.properties.palette.default);
    assert.deepEqual(observed, ["before-dispatch", "committed", "denied"]);
    assert.deepEqual(room.getAudit().map(r => [r.request.mutation, r.phase]), [
      ["set", "before-dispatch"], ["set", "committed"], ["set", "denied"],
      ["remove", "before-dispatch"], ["remove", "committed"],
    ]);
    assert.ok(room.getAudit().every(r => r.principalId === "demo-editor" && r.request.path === "/reader/palette"));
    assert.doesNotMatch(JSON.stringify(room.getAudit()), /ultraviolet|night/);
  } finally { await room.close(); }
});

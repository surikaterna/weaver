import assert from "node:assert/strict";
import test from "node:test";
import { inspectResolvedPath, resolveConfigurationSnapshot } from "../dist/index.js";

test("schema origins survive merging but never appear as physical contributions", () => {
  const defaults = { ui:{ color:"paper", contrast:false, columns:[2,3], note:"text" } };
  const snapshot = resolveConfigurationSnapshot({
    schemaDefaults:defaults, configuredRanks:[0], ceilings:[],
    layers:[{layer:"prefs", providerId:"disk", rank:0, entries:{ui:{ columns:[1], note:null }}}],
  });
  defaults.ui.color = "changed";
  assert.deepEqual(snapshot.entries.ui, {color:"paper",contrast:false,columns:[1],note:null});
  const inspect = (...path) => inspectResolvedPath(snapshot, ["ui",...path]);
  assert.equal(inspect("color").schemaDefault,true);
  assert.equal(inspect("color").effectiveProviderId,undefined);
  assert.deepEqual(inspect("color").contributions.map(row=>row.present),[false]);
  assert.equal(inspect("note").effectiveLayer,"prefs");
  assert.equal(inspect("columns","1").present,false);
  assert.equal(inspect().schemaDefault,undefined);
  assert.equal(inspect().effectiveLayer,undefined);
});

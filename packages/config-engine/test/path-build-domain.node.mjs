import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPath, parsePath } from "../dist/index.js";

test("storage builder roundtrips its supported segment domain without a new quoting grammar", () => {
  for (const segments of [["namespace", "literal.dot", '雪"quoted"'], ["a/b", "back\\slash"], [" leading ", "trailing "]]) {
    assert.deepEqual(parsePath(buildPath(segments)), segments);
  }
  assert.equal(buildPath([]), "");
  assert.deepEqual(parsePath('a["b"]'), ["a", '"b"']);
  assert.deepEqual(parsePath("a[b.c]"), ["a", "b.c"]);
});

test("storage builder rejects unrepresentable strings and retains own-data/reserved guards", () => {
  for (const segment of ["", "[", "]", "a[b.c]", '雪["quoted"]', "__proto__", "constructor", "prototype"]) {
    assert.throws(() => buildPath(["namespace", segment]), { code: "VALIDATION_ERROR" });
  }
  let calls = 0;
  const segments = ["namespace"];
  Object.defineProperty(segments, "1", { get() { calls++; return "value"; } });
  assert.throws(() => buildPath(segments), { code: "VALIDATION_ERROR" });
  assert.equal(calls, 0);
});

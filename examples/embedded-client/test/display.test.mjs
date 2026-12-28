import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { displayCard } from "../display.mjs";
import { openDisplay } from "../host.mjs";

test("the viewer sees the authorized, persisted preference and its fallback", async t => {
  const directory = await mkdtemp(join(tmpdir(), "weaver-client-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, "settings.json");
  await writeFile(file, '{"display":{"theme":"light"}}');
  const disk = () => readFile(file, "utf8");
  const first = await openDisplay(file);
  try {
    assert.equal(first.reader.get(["theme"]), "light");
    assert.equal(first.reader.inspect(["theme"]).effectiveLayer, "preferences");
    const changes = [];
    first.reader.onChange(["theme"], event => changes.push(event.current.value));
    assert.equal((await first.setTheme("dark")).success, true);
    const saved = await disk();
    const revision = first.reader.revision;
    assert.equal(JSON.parse(saved).display.theme, "dark");
    assert.equal(await displayCard(first.reader), "Display theme: dark");
    const denied = await first.tryViewerWrite("light");
    assert.equal(denied.outcome, "rejected");
    assert.equal(denied.error.code, "FORBIDDEN");
    assert.equal((await first.setTheme("not-a-theme")).success, false);
    assert.equal(await disk(), saved);
    assert.equal(first.reader.revision, revision);
    assert.equal(first.reader.get(["theme"]), "dark");
    assert.deepEqual(changes, ["dark"]);
  } finally { assert.equal((await first.close()).ok, true); }

  const reopened = await openDisplay(file);
  try {
    assert.equal(await displayCard(reopened.reader), "Display theme: dark");
    assert.equal((await reopened.resetTheme()).success, true);
    assert.equal(JSON.parse(await disk()).display?.theme, undefined);
    assert.equal(await displayCard(reopened.reader), "Display theme: system");
    assert.equal(reopened.reader.inspect(["theme"]).effectiveLayer, "defaults");
  } finally { assert.equal((await reopened.close()).ok, true); }
});

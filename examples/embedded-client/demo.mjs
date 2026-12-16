import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { displayCard } from "./display.mjs";
import { openDisplay } from "./host.mjs";

async function withDisplay(file, run) {
  const display = await openDisplay(file);
  try { return await run(display); }
  finally {
    const closed = await display.close();
    if (!closed.ok) throw new Error(closed.error.message);
  }
}

async function show(label, reader) {
  const source = reader.inspect(["theme"]).effectiveLayer;
  console.log(`${label}: ${await displayCard(reader)} (${source})`);
}

function requireSuccess(result) {
  if (!result.success) throw new Error(`Mutation ${result.outcome}: ${result.error.code}`);
}

const directory = await mkdtemp(join(tmpdir(), "weaver-display-"));
try {
  const file = join(directory, "preferences.json");
  await writeFile(file, JSON.stringify({ display: { theme: "light" } }));
  await withDisplay(file, async display => {
    await show("On startup", display.reader);
    display.reader.onChange(["theme"], event => console.log(`Notification: ${event.current.value}`));
    requireSuccess(await display.setTheme("dark"));
    console.log("Saved preferences:", (await readFile(file, "utf8")).trim());
    const denied = await display.tryViewerWrite("light");
    if (denied.outcome !== "rejected") throw new Error("Expected viewer write to be rejected");
    console.log(`Viewer write rejected: ${denied.error.code}`);
  });
  await withDisplay(file, async display => {
    await show("After restart", display.reader);
    requireSuccess(await display.resetTheme());
    await show("After removing override", display.reader);
  });
} finally {
  await rm(directory, { recursive: true, force: true });
}

import { createLocalTransport, createWeaverClient } from "@weaver-conf/weaver-client";

// Hand only the viewer's projected snapshot to the local SDK. No write-back or sync.
export async function displayCard(reader) {
  const { value, revision } = reader.snapshot(["theme"]);
  if (value.state !== "value") throw new Error("Theme is unavailable to this viewer");
  const client = await createWeaverClient({
    transport: createLocalTransport({
      snapshot: { entries: { display: { theme: value.value } }, revision, scopes: {} },
    }),
  });
  try {
    return `Display theme: ${client.namespace("display").get("theme")}`;
  } finally {
    await client.close();
  }
}

import { openLocalConfiguration } from "@weaver-conf/config-service/local";
import { createInMemoryStorageProvider } from "@weaver-conf/storage-providers/memory";

const registration = {
  serviceId: "reader", environment: "demo",
  owner: { name: "Reading room", contact: "reader@example.org" }, fragmentSlots: [],
  schema: {
    type: "object", additionalProperties: false,
    properties: { palette: { type: "string", enum: ["paper", "dusk", "night"], default: "paper" } },
  },
};

export function openAuthority(audit) {
  return openLocalConfiguration({
    registration, provider: createInMemoryStorageProvider({ id: "tab", layer: "preview" }),
    principalId: "demo-editor", write: { role: "editor", flush: "none" }, audit,
  });
}

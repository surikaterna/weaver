import { createConfigurationService } from "@weaver-conf/config-service";
import { defineWeaver, Layers } from "@weaver-conf/config-types";
import { createStaticJsonStorageProvider } from "@weaver-conf/storage-provider-static-json";
import { createFileSystemStorageProvider } from "@weaver-conf/storage-providers";

const identity = { environment: "demo", scopePath: [] };
const namespace = "/display";
const layers = ["defaults", "preferences"];
const schema = {
  serviceId: "display", environment: identity.environment,
  owner: { name: "Display", contact: "display@example.org" }, fragmentSlots: [],
  schema: { type: "object", properties: { theme: { type: "string", enum: ["system", "light", "dark"] } } },
};

function configuration(filePath) {
  const defaults = createStaticJsonStorageProvider({
    id: "built-in", layer: "defaults", data: { display: { theme: "system" } },
  });
  const preferences = createFileSystemStorageProvider({
    id: "user-file", layer: "preferences", filePath, writable: true,
  });
  const providers = [defaults, preferences].map(provider => ({
    id: provider.id, layer: provider.layer, provider,
    operation: { kind: "load" }, environment: { kind: "environments", environments: [identity.environment] },
    ownership: provider === preferences
      ? { kind: "owned", dispose: () => preferences.dispose() }
      : { kind: "borrowed" },
  }));
  return {
    identity, schemas: [schema], providers,
    layers: providers.map(({ id, layer }) => ({ kind: "fixed", layer, providerIds: [id] })),
  };
}

function mint(controller, editor) {
  return controller.mint({
    principalId: editor ? "operator" : "viewer", roles: editor ? ["editor"] : [],
    grants: [{ identity, namespace, layers, views: [], sensitive: false,
      operations: editor ? ["read", "inspect", "write"] : ["read", "inspect"] }],
  });
}

export async function openDisplay(filePath) {
  let controller;
  const root = await createConfigurationService(configuration(filePath), {
    authConfig: {
      weaverConfig: defineWeaver(layers.map(layer => Layers.Static(layer))),
      visibilityRoles: { admin: new Set(), platform: new Set() }, dynamicScopeRoles: new Set(),
      layerWritePolicies: [{ layer: "preferences", allowedRoles: ["editor"] }],
    },
    hostAuthority: {
      authorizeReadSync: () => "allowed",
      authorizeWrite: async principal => principal.roles.includes("editor") ? "allowed" : "denied",
    },
    writers: [{ providerId: "user-file", operation: { kind: "write" }, flush: "none", failureSemantics: "unknown" }],
    onAuthorityReady(value) { controller = value; },
  });
  try {
    const viewer = mint(controller, false);
    const editor = controller.forMutations(mint(controller, true));
    const restricted = controller.forMutations(viewer);
    const target = { identity, namespace, path: "/display/theme", layer: "preferences" };
    return {
      reader: controller.forIdentity(viewer, { identity, namespace }),
      setTheme: value => editor.apply([{ ...target, operation: "set", value }]),
      tryViewerWrite: value => restricted.apply([{ ...target, operation: "set", value }]),
      resetTheme: () => editor.apply([{ ...target, operation: "remove" }]),
      close: () => root.dispose(),
    };
  } catch (error) {
    await root.dispose();
    throw error;
  }
}

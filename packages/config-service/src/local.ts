import { deriveServicePath } from "@weaver-conf/config-engine";
import {
  type CanonicalConfigurationPath,
  type ConfigurationAuthorityAuditRecord,
  type ConfigurationAuthorityController,
  type ConfigurationServiceIdentity,
  type ConfigurationServiceOptions,
  canonicalConfigurationPathSchema,
  configurationRoleSchema,
  configurationServiceProviderBindingSchema,
  createWeaverError,
  defineWeaver,
  Layers,
  serviceSchemaRegistrationRequestSchema,
} from "@weaver-conf/config-types";
import { z } from "zod";
import {
  captureData,
  ownRecord,
  portMember,
} from "./authority/authority-contract-capture";
import { createConfigurationService } from "./create-configuration-service";
import type { ConfigurationServiceHostOptions } from "./service-host";

// One borrowed fixed provider; advanced hosts explicitly configure lifecycle and scopes.
const shape = z.strictObject({
  registration: serviceSchemaRegistrationRequestSchema,
  provider: configurationServiceProviderBindingSchema.unwrap().shape.provider,
  principalId: z.string().min(1),
  write: z
    .strictObject({
      role: configurationRoleSchema,
      flush: z.enum(["none", "required"]),
    })
    .readonly()
    .optional(),
  audit: z
    .custom<
      (record: ConfigurationAuthorityAuditRecord) => void | Promise<void>
    >((value) => typeof value === "function")
    .optional(),
});
export const localConfigurationOptionsSchema = z.preprocess((input, ctx) => {
  try {
    const fields = ownRecord(input);
    return {
      ...fields,
      registration: captureData(fields.registration),
      write: captureData(fields.write),
    };
  } catch {
    ctx.addIssue({ code: "custom", message: "Invalid local configuration" });
    return z.NEVER;
  }
}, shape);
export type LocalConfigurationOptions = z.output<typeof shape>;

function configuration(
  options: LocalConfigurationOptions,
  identity: ConfigurationServiceIdentity,
  layer: string,
  id: string,
): ConfigurationServiceOptions {
  const { registration, provider } = options;
  return {
    identity,
    schemas: [registration],
    layers: [{ kind: "fixed", layer, providerIds: [id] }],
    providers: [
      {
        id,
        layer,
        provider,
        operation: { kind: "load" },
        environment: {
          kind: "environments",
          environments: [identity.environment],
        },
        ownership: { kind: "borrowed" },
      },
    ],
  };
}
function host(
  options: LocalConfigurationOptions,
  layer: string,
  id: string,
  onAuthorityReady: ConfigurationServiceHostOptions["onAuthorityReady"],
): ConfigurationServiceHostOptions {
  const { write, audit } = options;
  return {
    authConfig: {
      weaverConfig: defineWeaver([Layers.Static(layer)]),
      visibilityRoles: { admin: new Set(), platform: new Set() },
      dynamicScopeRoles: new Set(),
      layerWritePolicies: write ? [{ layer, allowedRoles: [write.role] }] : [],
    },
    hostAuthority: {
      authorizeReadSync: () => "allowed",
      authorizeWrite: async (principal) =>
        write && principal.roles.includes(write.role) ? "allowed" : "denied",
    },
    writers: write
      ? [
          {
            providerId: id,
            operation: { kind: "write" },
            flush: write.flush,
            failureSemantics: "unknown",
          },
        ]
      : [],
    ...(audit ? { audit } : {}),
    onAuthorityReady,
  };
}
function issue(
  controller: ConfigurationAuthorityController,
  identity: ConfigurationServiceIdentity,
  namespace: CanonicalConfigurationPath,
  layer: string,
  options: LocalConfigurationOptions,
) {
  const { write, principalId } = options;
  const token = controller.mint({
    principalId,
    roles: write ? [write.role] : [],
    schemaPermissions: ["read"],
    grants: [
      {
        identity,
        namespace,
        layers: [layer],
        operations: write ? ["read", "inspect", "write"] : ["read", "inspect"],
        sensitive: false,
        views: [],
      },
    ],
  });
  const detail = controller
    .forSchemas(token)
    .get(namespace, identity.environment).detail;
  if (!detail)
    throw createWeaverError(
      "SCHEMA_NOT_REGISTERED",
      "Local schema unavailable",
    );
  return Object.freeze({
    reader: controller.forIdentity(token, { identity, namespace }),
    schema: detail.schema,
    writer: write
      ? Object.freeze({ authority: controller.forMutations(token), layer })
      : undefined,
  });
}
export async function openLocalConfiguration(input: LocalConfigurationOptions) {
  const options = localConfigurationOptionsSchema.parse(input);
  const { registration, provider } = options;
  const identity = { environment: registration.environment, scopePath: [] };
  const namespace = canonicalConfigurationPathSchema.parse(
    deriveServicePath(registration.serviceId).servicePath,
  );
  const layer = z.string().min(1).parse(portMember(provider, "layer"));
  const id = z.string().min(1).parse(portMember(provider, "id"));
  let controller: ConfigurationAuthorityController | undefined;
  const root = await createConfigurationService(
    configuration(options, identity, layer, id),
    host(options, layer, id, (value) => {
      controller = value;
    }),
  );
  try {
    if (!controller)
      throw createWeaverError("INTERNAL_ERROR", "Local authority unavailable");
    return Object.freeze({
      ...issue(controller, identity, namespace, layer, options),
      close: root.dispose,
    });
  } catch (error) {
    await root.dispose();
    throw error;
  }
}

import {
  deepMerge,
  parseCanonicalConfigPath,
  validateEffectiveConfiguration,
} from "@weaver-conf/config-engine";
import type { RegistryProjectionReader } from "@weaver-conf/config-registry";
import {
  type ConfigurationPropertySchema,
  configurationValueSchema,
  createWeaverError,
} from "@weaver-conf/config-types";

type Schema = ConfigurationPropertySchema;
type Entries = Record<string, unknown>;

function namedProperties(schema: Schema) {
  const object =
    schema.type === "object" ||
    (Array.isArray(schema.type) && schema.type.includes("object"));
  return object ? (schema.properties ?? {}) : {};
}

function record(value: unknown): value is Entries {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function defaultsOf(
  schema: Schema,
  resolved: WeakMap<Schema, unknown>,
): unknown {
  const explicit = schema.default;
  const properties = namedProperties(schema);
  const children = Object.fromEntries(
    Object.entries(properties).flatMap(([key, child]) => {
      const value = resolved.get(child);
      return value === undefined ? [] : [[key, value]];
    }),
  );
  if (explicit === undefined)
    return Object.keys(children).length ? children : undefined;
  const data = configurationValueSchema.safeParse(explicit);
  if (!data.success)
    throw createWeaverError(
      "VALIDATION_ERROR",
      "Schema default must be configuration data",
    );
  const value = record(data.data) ? deepMerge(children, data.data) : data.data;
  if (!validateEffectiveConfiguration(schema, value).valid)
    throw createWeaverError(
      "VALIDATION_ERROR",
      "Schema default does not match its declaration",
    );
  return value;
}

// Only named properties declare concrete addresses. Never invent array items,
// wildcard keys or a winning oneOf/anyOf branch to manufacture defaults.
export function namedDefaults(root: Schema): unknown {
  const resolved = new WeakMap<Schema, unknown>();
  const pending = [{ schema: root, exit: false }];
  while (pending.length) {
    const frame = pending.pop();
    if (!frame || resolved.has(frame.schema)) continue;
    if (frame.exit) {
      resolved.set(frame.schema, defaultsOf(frame.schema, resolved));
      continue;
    }
    pending.push({ schema: frame.schema, exit: true });
    for (const child of Object.values(namedProperties(frame.schema)))
      pending.push({ schema: child, exit: false });
  }
  return resolved.get(root);
}

export function registeredDefaults(
  registry: RegistryProjectionReader,
  environment: string,
): Entries {
  let entries: Entries = {};
  const anchors = registry
    .listRegisteredSchemaIdentities()
    .anchors.filter((item) => item.environment === environment)
    .sort((a, b) => a.path.length - b.path.length);
  for (const item of anchors) {
    const anchor = registry.resolveAnchor(item.path, environment);
    if (!anchor) continue;
    let value = namedDefaults(anchor.schema);
    if (value === undefined) continue;
    for (const key of [
      ...parseCanonicalConfigPath(item.path).segments,
    ].reverse())
      value = Object.fromEntries([[key, value]]);
    if (record(value)) entries = deepMerge(entries, value);
  }
  return entries;
}

import {
  createWeaverError,
  fragmentSlotRegistrationMetadataSchema,
  objectConfigurationPropertySchemaSchema,
  schemaRegistrationMetadataSchema,
} from "@weaver-conf/config-types";
import type { z } from "zod";
import { captureSchemaStructure } from "./persistence-schema-capture";
import { snapshotPlainData } from "./plain-data-graph";
import {
  parsePersistedRegistry as parse,
  serializeRegistry as serialize,
  validatePersistedEntry,
  validatePersistedSlot,
} from "./registry-persistence";
import {
  type RegistryState,
  registryStateSchema,
  schemaKey,
} from "./registry-state";
import {
  decodeSchemaGraph as decode,
  encodeSchemaGraph as encode,
} from "./schema-graph-codec";
import { ownValue } from "./structural-witness-own-data";

export {
  type SerializedSchemaRegistry,
  serializedSchemaRegistrySchema,
} from "./registry-persistence";
export type { RegistryState } from "./registry-state";
export { registryStateSchema } from "./registry-state";
export {
  type PersistedSchemaGraph,
  persistedSchemaGraphSchema,
  schemaGraphEncoding,
} from "./schema-graph-codec";

function boundary<T>(operation: () => T): T {
  try {
    return operation();
  } catch {
    throw createWeaverError(
      "VALIDATION_ERROR",
      "Invalid registry persistence data",
    );
  }
}

export function parsePersistedRegistry(input: unknown): RegistryState {
  return boundary(() => {
    const captured = snapshotPlainData(input);
    if (!captured.success) throw new Error();
    return parse(captured.value);
  });
}

export function serializeRegistry(
  state: RegistryState,
): ReturnType<typeof serialize> {
  return boundary(() => {
    const fields = ownRecord(state);
    const schemas = captureMap(fields.schemas, (value) => {
      const entry = ownRecord(value);
      return {
        ...entry,
        schema: captureSchemaStructure(entry.schema),
        metadata: captureMetadata(
          entry.metadata,
          schemaRegistrationMetadataSchema,
        ),
      };
    });
    const slots = captureMap(fields.slots, (value) =>
      captureMetadata(value, fragmentSlotRegistrationMetadataSchema),
    );
    const admitted = registryStateSchema.parse({ ...fields, schemas, slots });
    for (const [key, entry] of admitted.schemas) {
      const original = schemas.get(key);
      if (!original) throw new Error();
      admitted.schemas.set(key, { ...entry, metadata: original.metadata });
      validatePersistedEntry(entry.environment, entry.path, entry);
      if (key !== schemaKey(entry.path, entry.environment)) throw new Error();
    }
    for (const [key, slot] of admitted.slots) {
      validatePersistedSlot(slot.environment, slot.canonicalSlotPath, slot);
      if (key !== schemaKey(slot.canonicalSlotPath, slot.environment))
        throw new Error();
    }
    return serialize({ schemas: admitted.schemas, slots });
  });
}

function ownRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object") throw new Error();
  const proto = Object.getPrototypeOf(input);
  if (proto !== null && proto !== Object.prototype) throw new Error();
  return Object.fromEntries(
    Reflect.ownKeys(input).map((key) => {
      if (typeof key !== "string") throw new Error();
      return [key, ownValue(input, key)];
    }),
  );
}

function capturePlain(input: unknown): unknown {
  const captured = snapshotPlainData(input);
  if (!captured.success) throw new Error();
  return captured.value;
}

// Zod checks semantic fields; preserve the detached metadata's original field
// order because the persistence format also promises byte-for-byte stability.
function captureMetadata<T>(input: unknown, schema: z.ZodType<T>): T {
  const data = ownRecord(capturePlain(input));
  data.owner = ownRecord(data.owner);
  if (data.audit !== undefined) {
    const audit = ownRecord(data.audit);
    if (Object.keys(audit).some((key) => key !== "actor")) throw new Error();
    data.audit = audit;
  }
  if (!matches(data, schema)) throw new Error();
  return data;
}
function matches<T>(input: unknown, schema: z.ZodType<T>): input is T {
  return schema.safeParse(input).success;
}
function captureMap<T>(input: unknown, capture: (item: unknown) => T) {
  if (
    !(input instanceof Map) ||
    Object.getPrototypeOf(input) !== Map.prototype ||
    Reflect.ownKeys(input).length
  )
    throw new Error();
  const result = new Map<string, T>();
  for (const [key, value] of Map.prototype.entries.call(input)) {
    if (typeof key !== "string") throw new Error();
    result.set(key, capture(value));
  }
  return result;
}

export function encodeSchemaGraph(input: Parameters<typeof encode>[0]) {
  return boundary(() =>
    encode(
      objectConfigurationPropertySchemaSchema.parse(
        captureSchemaStructure(input),
      ),
    ),
  );
}

export function decodeSchemaGraph(input: unknown) {
  return boundary(() => decode(captureSchemaStructure(input, "envelope")));
}

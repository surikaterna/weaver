import { createWeaverError } from "@weaver-conf/config-types";
import { copySnapshotData, freezeSnapshotData } from "./descriptor-copy";
import { mergeObservedRecords } from "./merge-traversal";
import { isPlainObject, ownDataValue } from "./own-data";
import { assertSafePathSegment } from "./path";
import {
  observeOriginGraph,
  observeResolution,
} from "./resolution-observation";
import type { OriginNode, RecordOrigin } from "./resolution-origins";
import { compileResolutionPolicy } from "./resolution-policy";
import {
  type ConfigurationSnapshot,
  type ResolutionLayer,
  type ResolutionOrigin,
  type ResolutionSnapshotInput,
  type ResolvedPathInspection,
  resolutionPathSchema,
  resolutionSnapshotInputSchema,
} from "./snapshot-contracts";

const issuedSnapshots = new WeakMap<object, RecordOrigin>();
// Never a provider origin: actual layer/provider identifiers must be nonempty.
const schemaOrigin = Object.freeze({
  layer: "",
  providerId: "",
  rank: -Infinity,
});

function originOf(layer: ResolutionLayer): ResolutionOrigin {
  return Object.freeze({
    layer: layer.layer,
    providerId: layer.providerId,
    rank: layer.rank,
    ...(layer.sourcePath === undefined ? {} : { sourcePath: layer.sourcePath }),
  });
}

function validatePlan(input: ResolutionSnapshotInput): void {
  const pairs = new Set<string>();
  for (const layer of input.layers) {
    if (layer.merge !== undefined)
      throw createWeaverError(
        "UNSUPPORTED_OPERATION",
        "Opaque custom merge cannot provide provenance",
      );
    const pair = JSON.stringify([
      layer.layer,
      layer.providerId,
      layer.sourcePath,
    ]);
    if (pairs.has(pair))
      throw createWeaverError(
        "VALIDATION_ERROR",
        "Duplicate resolution layer/provider",
      );
    pairs.add(pair);
    if (!input.configuredRanks.includes(layer.rank))
      throw createWeaverError("VALIDATION_ERROR", "Unknown layer rank");
    for (const ceiling of layer.sourceCeilings ?? []) {
      if (!input.configuredRanks.includes(ceiling.maxRank))
        throw createWeaverError("VALIDATION_ERROR", "Unknown ceiling rank");
    }
  }
  for (const ceiling of input.ceilings) {
    if (!input.configuredRanks.includes(ceiling.maxRank))
      throw createWeaverError("VALIDATION_ERROR", "Unknown ceiling rank");
  }
}

/** Data DTOs serialize; exact issued object identity is the inspection handle. */
export function resolveConfigurationSnapshot(
  input: ResolutionSnapshotInput,
): ConfigurationSnapshot {
  // Capture once outside Zod to retain typed engine errors for executable data.
  const parsed = resolutionSnapshotInputSchema.out.safeParse(
    copySnapshotData(input),
  );
  if (!parsed.success)
    throw createWeaverError(
      "VALIDATION_ERROR",
      "Invalid resolution snapshot input",
    );
  validatePlan(parsed.data);
  const policy = compileResolutionPolicy(parsed.data.ceilings);
  const baseline = parsed.data.schemaDefaults;
  let { entries, origin } =
    baseline && Object.keys(baseline).length
      ? mergeObservedRecords({}, baseline, undefined, {
          origin: schemaOrigin,
          rank: schemaOrigin.rank,
          policy: compileResolutionPolicy([]),
        })
      : { entries: {}, origin: undefined };
  for (const layer of parsed.data.layers) {
    if (Object.keys(layer.entries).length === 0) continue;
    const sourcePolicy = layer.sourceCeilings?.length
      ? compileResolutionPolicy([
          ...parsed.data.ceilings,
          ...layer.sourceCeilings,
        ])
      : policy;
    const merged = mergeObservedRecords(entries, layer.entries, origin, {
      origin: originOf(layer),
      rank: layer.rank,
      policy: sourcePolicy,
    });
    entries = merged.entries;
    origin = merged.origin;
  }
  const snapshot = freezeSnapshotData({ entries, layers: parsed.data.layers });
  const root = origin ?? emptyOrigin();
  issuedSnapshots.set(snapshot, root);
  observeOriginGraph(root);
  return snapshot;
}

function emptyOrigin(): RecordOrigin {
  return Object.freeze({
    kind: "record",
    children: new Map(),
    summary: "empty",
  });
}

function lookup(
  entries: unknown,
  path: readonly string[],
  origin?: OriginNode,
) {
  let value = entries;
  let current = origin;
  for (const segment of path) {
    observeResolution("inspectSteps");
    if (
      (!isPlainObject(value) && !Array.isArray(value)) ||
      !Object.hasOwn(value, segment)
    )
      return { present: false, value: undefined, origin: undefined };
    value = ownDataValue(value, segment);
    if (current?.kind === "record") current = current.children.get(segment);
  }
  return { present: true, value, origin: current };
}

export function inspectResolvedPath(
  snapshot: ConfigurationSnapshot,
  path: readonly string[],
): ResolvedPathInspection {
  const root = issuedSnapshots.get(snapshot);
  if (!root)
    throw createWeaverError(
      "VALIDATION_ERROR",
      "Inspection requires an engine-issued snapshot handle",
    );
  const parsed = resolutionPathSchema.safeParse(path);
  if (!parsed.success)
    throw createWeaverError("VALIDATION_ERROR", "Invalid resolution path");
  for (const segment of parsed.data) assertSafePathSegment(segment);
  const effective = lookup(snapshot.entries, parsed.data, root);
  const summary = effective.origin?.summary;
  const winner =
    effective.present && typeof summary === "object" ? summary : undefined;
  const contributions = snapshot.layers.map((layer) => {
    const raw = lookup(layer.entries, parsed.data);
    return Object.freeze({
      origin: originOf(layer),
      present: raw.present,
      value: raw.value,
    });
  });
  return Object.freeze({
    path: parsed.data,
    present: effective.present,
    effectiveValue: effective.value,
    effectiveLayer: winner === schemaOrigin ? undefined : winner?.layer,
    effectiveProviderId:
      winner === schemaOrigin ? undefined : winner?.providerId,
    ...(winner === schemaOrigin ? { schemaDefault: true as const } : {}),
    ...(winner?.sourcePath === undefined
      ? {}
      : { effectiveSourcePath: winner.sourcePath }),
    contributions: Object.freeze(contributions),
  });
}

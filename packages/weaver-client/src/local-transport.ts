import { deepGet } from "@weaver-conf/config-engine";
import type { ScopeDefinition, ScopeInstance } from "@weaver-conf/config-types";
import {
  captureServiceData,
  configSnapshotSchema,
  formatScopePath,
} from "@weaver-conf/config-types";
import { z } from "zod";
import { unidentifiedTransport } from "./client-unsupported";
import type { WeaverTransport } from "./transport";
import type {
  ConfigDelta,
  ConfigSnapshot,
  GetOptions,
  ResolveOptions,
  Unsubscribe,
} from "./types";

export const localTransportOptionsSchema = z.preprocess(
  (value, ctx) => {
    const data = captureServiceData(value);
    if (data.success) return data.value;
    ctx.addIssue({
      code: "custom",
      message: "Invalid local transport options",
    });
    return z.NEVER;
  },
  z.strictObject({
    snapshot: configSnapshotSchema,
    latencyMs: z.number().nonnegative().optional(),
  }),
);
export type LocalTransportOptions = z.output<
  typeof localTransportOptionsSchema
>;

export interface LocalTransport extends WeaverTransport {
  pushDelta(delta: ConfigDelta): void;
}

function buildScopeKey(scopePath: ScopeInstance[]): string {
  return formatScopePath(scopePath);
}

/**
 * Creates an in-memory transport backed by a static snapshot.
 * Useful for testing, offline-first scenarios, and local development.
 *
 * @param options - Snapshot data and optional simulated latency
 * @returns A LocalTransport that can also push synthetic deltas
 */
export function createLocalTransport(
  options: LocalTransportOptions,
): LocalTransport {
  const { snapshot, latencyMs } = localTransportOptionsSchema.parse(options);
  const subscribers = new Set<(delta: ConfigDelta) => void>();

  async function withLatency<T>(value: T): Promise<T> {
    if (latencyMs && latencyMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, latencyMs));
    }
    return structuredClone(value);
  }

  return {
    async resolveAll(_opts?: ResolveOptions): Promise<ConfigSnapshot> {
      return withLatency(snapshot);
    },

    async get(key: string, opts?: GetOptions): Promise<unknown> {
      const source = opts?.scopePath?.length
        ? (snapshot.scopes[buildScopeKey(opts.scopePath)] ?? {})
        : snapshot.entries;
      // SAFETY: source is Record<string, unknown> from snapshot structure
      return withLatency(deepGet(source, key));
    },

    async getNamespace(
      prefix: string,
      opts?: GetOptions,
    ): Promise<Record<string, unknown>> {
      const source = opts?.scopePath?.length
        ? (snapshot.scopes[buildScopeKey(opts.scopePath)] ?? {})
        : snapshot.entries;
      // SAFETY: source is Record<string, unknown> from snapshot structure
      const value = deepGet(source, prefix);
      if (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
      ) {
        return withLatency(value as Record<string, unknown>); // SAFETY: guarded by typeof/null/array checks
      }
      return withLatency({});
    },

    subscribe(handler: (delta: ConfigDelta) => void): Unsubscribe {
      subscribers.add(handler);
      return () => {
        subscribers.delete(handler);
      };
    },

    async inspect(key: string): Promise<unknown> {
      // SAFETY: snapshot.entries is Record<string, unknown>
      const value = deepGet(snapshot.entries, key);
      return withLatency({ key, value, source: "local" });
    },

    set: async () => unidentifiedTransport(),
    remove: async () => unidentifiedTransport(),
    setMany: async () => unidentifiedTransport(),

    async listScopes(): Promise<ScopeDefinition[]> {
      const scopeIds = new Set<string>();
      for (const scopePathStr of Object.keys(snapshot.scopes ?? {})) {
        const parts = scopePathStr.split("/");
        for (const part of parts) {
          const colonIdx = part.indexOf(":");
          if (colonIdx !== -1) scopeIds.add(part.slice(0, colonIdx));
        }
      }
      return withLatency([...scopeIds].map((id) => ({ id, label: id })));
    },

    async listScopeValues(
      scopeId: string,
      _parentScope?: ScopeInstance[],
    ): Promise<string[]> {
      const values = new Set<string>();
      for (const scopePathStr of Object.keys(snapshot.scopes ?? {})) {
        const parts = scopePathStr.split("/");
        for (const part of parts) {
          const colonIdx = part.indexOf(":");
          if (colonIdx !== -1 && part.slice(0, colonIdx) === scopeId) {
            values.add(part.slice(colonIdx + 1));
          }
        }
      }
      return withLatency([...values]);
    },

    async close(): Promise<void> {
      subscribers.clear();
    },

    pushDelta(delta: ConfigDelta): void {
      for (const handler of subscribers) {
        handler(delta);
      }
    },
  };
}

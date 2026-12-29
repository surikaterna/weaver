import type {
  ConfigurationStorageProvider,
  ScopeInstance,
} from "@weaver-conf/config-types";
import { hasScopedLayerIo } from "./config-service-internal";
import { resolveOrderedEntries } from "./ordered-config-resolution";
import {
  isSameScopeLayer,
  isScopedLayer,
  normalizeScopeLayer,
  parseScopeLayer,
} from "./scope-utils";

interface StateContext {
  readonly providers: readonly ConfigurationStorageProvider[];
  readonly layerData: Map<string, Record<string, unknown>>;
  readonly dynamicScopeEntries: Map<string, Record<string, unknown>>;
  generation: number;
  reloading?: Promise<void>;
}

async function warmScopeLayers(
  state: StateContext,
  scopePath?: ScopeInstance[],
): Promise<void> {
  if (!scopePath?.length) return;
  for (const scope of scopePath) {
    const layer = `${scope.scopeId}:${scope.value}`;
    const owner = scopeOwner(state, scope.scopeId);
    if (owner) await loadScope(state, owner, layer);
  }
}

function scopeOwner(state: StateContext, scopeId: string | undefined) {
  return state.providers.find(
    (provider) => provider.layer === scopeId && hasScopedLayerIo(provider),
  );
}

async function loadScope(
  state: StateContext,
  provider: ConfigurationStorageProvider,
  layer: string,
): Promise<void> {
  if (!hasScopedLayerIo(provider)) return;
  while (!state.dynamicScopeEntries.has(layer)) {
    if (state.reloading) {
      await state.reloading;
      continue;
    }
    const generation = state.generation;
    const data = await provider.loadLayer(layer);
    // A cold read may finish after a refresh or a newer write.
    if (generation !== state.generation) continue;
    if (!state.dynamicScopeEntries.has(layer))
      state.dynamicScopeEntries.set(layer, data.entries);
  }
}

async function reloadLayers(
  state: StateContext,
  selected: readonly ConfigurationStorageProvider[],
  refresh: boolean,
) {
  const cached = state.dynamicScopeEntries;
  const ownerOf = (layer: string) => {
    const owner = scopeOwner(state, parseScopeLayer(layer)?.scopeId);
    return owner && selected.includes(owner) ? owner : undefined;
  };
  const next = new Map<string, Record<string, unknown>>();
  let release: (() => void) | undefined;
  state.generation++;
  state.reloading = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    // Providers can share a checkout. Finish every pull before reading any file.
    if (refresh) {
      for (const provider of selected) await provider.refresh?.();
    }
    // A later scope failure cannot undo the checkout pull. Keep every base
    // that loaded successfully so patches never rebuild it from older data.
    for (const provider of selected)
      state.layerData.set(provider.id, (await provider.load()).entries);
    for (const layer of cached.keys()) {
      const owner = ownerOf(layer);
      if (owner && hasScopedLayerIo(owner))
        next.set(layer, (await owner.loadLayer(layer)).entries);
    }
    for (const [layer, entries] of next) cached.set(layer, entries);
  } catch (error) {
    // A pull may have changed disk even if a subsequent load failed.
    for (const layer of cached.keys()) if (ownerOf(layer)) cached.delete(layer);
    throw error;
  } finally {
    delete state.reloading;
    release?.();
  }
}

function baseEntries(state: StateContext): Record<string, unknown> {
  const entries: Record<string, unknown>[] = [];
  for (const provider of state.providers) {
    if (isScopedLayer(provider.layer)) continue;
    entries.push(state.layerData.get(provider.id) ?? {});
  }
  return resolveOrderedEntries(entries);
}

function scopeState(
  state: StateContext,
  scopePath: ScopeInstance[],
): Record<string, unknown> {
  const entries: Record<string, unknown>[] = [];
  for (const scope of scopePath) {
    const scopedLayer = `${scope.scopeId}:${scope.value}`;
    for (const provider of state.providers) {
      if (!isSameScopeLayer(provider.layer, scopedLayer)) continue;
      entries.push(state.layerData.get(provider.id) ?? {});
    }
    const dynamic = state.dynamicScopeEntries.get(scopedLayer);
    if (dynamic) entries.push(dynamic);
  }
  return resolveOrderedEntries(entries);
}

function allScopes(
  state: StateContext,
): Record<string, Record<string, unknown>> {
  const scopes: Record<string, Record<string, unknown>> = {};
  for (const provider of state.providers) {
    if (!isScopedLayer(provider.layer)) continue;
    const entries = state.layerData.get(provider.id) ?? {};
    scopes[provider.layer] = { ...(scopes[provider.layer] ?? {}), ...entries };
  }
  for (const [layer, entries] of state.dynamicScopeEntries) {
    if (!isScopedLayer(layer)) continue;
    const normalized = normalizeScopeLayer(layer);
    scopes[normalized] = { ...(scopes[normalized] ?? {}), ...entries };
  }
  return scopes;
}

export function createConfigStateReader(
  providers: readonly ConfigurationStorageProvider[],
  layerData: Map<string, Record<string, unknown>>,
  dynamicScopeEntries: Map<string, Record<string, unknown>>,
) {
  const state = { providers, layerData, dynamicScopeEntries, generation: 0 };
  return {
    reloadLayers: (
      selected: readonly ConfigurationStorageProvider[],
      refresh: boolean,
    ) => reloadLayers(state, selected, refresh),
    loadScope: (provider: ConfigurationStorageProvider, layer: string) =>
      loadScope(state, provider, layer),
    getBaseEntries: () => baseEntries(state),
    getScopeState: (path: ScopeInstance[]) => scopeState(state, path),
    getAllScopes: () => allScopes(state),
    getMergedState: (path?: ScopeInstance[]) => {
      const base = baseEntries(state);
      return path?.length
        ? resolveOrderedEntries([base, scopeState(state, path)])
        : base;
    },
    getRevisionState: () => ({
      base: baseEntries(state),
      scopes: allScopes(state),
    }),
    warmScopeLayers: (path?: ScopeInstance[]) => warmScopeLayers(state, path),
  };
}

export function computeRevision(state: Record<string, unknown>): string {
  const content = JSON.stringify(state);
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    hash = ((hash << 5) - hash + content.charCodeAt(i)) | 0;
  }
  return `rev-${(hash >>> 0).toString(36)}-${Date.now().toString(36)}`;
}

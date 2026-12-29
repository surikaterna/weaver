import { deepEqual } from "@weaver-conf/config-engine";
import {
  createWeaverError,
  type Result,
  type WeaverError,
  WeaverErrorInstance,
} from "@weaver-conf/config-types";
import { metadataMatches } from "./authority/mutation-reconcile";
import {
  initialPublication,
  type PublicationPlan,
  publish,
  validateCandidate,
} from "./authority/publication";
import { type LoadedContribution, loadContributions } from "./hydration";
import {
  type IdentitySnapshot,
  resolveIdentitySnapshot,
  stageIdentity,
} from "./identity-snapshots";
import type { CapturedBinding } from "./provider-binding";
import { captureResolutionContext } from "./resolution-context";
import { errorData } from "./resource-ownership";
import { publicationRestart } from "./restart-state";
import { assertReadable, type RootState } from "./root-state";
import { stageViews } from "./view-snapshots";

function admitReload(
  state: RootState,
  id: string,
  cause: "reload" | "external",
) {
  assertReadable(state);
  if (
    state.writeHookActive ||
    (cause !== "external" && state.hookScope?.active())
  )
    throw createWeaverError(
      "WRITE_UNAVAILABLE",
      "Host hook reentry is unavailable",
    );
  const binding = state.factory.captured.find((item) => item.binding.id === id);
  if (!binding) throw createWeaverError("VALIDATION_ERROR", "Unknown provider");
  if (cause === "external" && state.writeFence)
    throw createWeaverError(
      "WRITE_UNAVAILABLE",
      "External observation is fenced",
    );
  return binding;
}

export async function reloadProvider(
  state: RootState,
  id: string,
  cause: "reload" | "external" = "reload",
  started: () => void = () => {},
): Promise<Result<undefined, WeaverError>> {
  try {
    admitReload(state, id, cause);
    return await state.queue.enqueue(async () => {
      const binding = admitReload(state, id, cause);
      const targets = reloadTargets(state, binding, cause);
      const ids = targets.map((item) => item.binding.id);
      try {
        started();
        if (!bindingUsed(state, binding))
          return { ok: true, value: undefined } as const;
        if (cause === "reload") await binding.refresh?.();
        assertReadable(state);
        const plan = await stageReload(state, new Set(targets));
        assertReadable(state);
        state.reloadFailures = Object.freeze(
          (state.reloadFailures ?? []).filter((item) => !ids.includes(item)),
        );
        if (plan) publish(state, plan, cause);
        return { ok: true, value: undefined } as const;
      } catch (error) {
        if (!state.disposed)
          state.reloadFailures = Object.freeze([
            ...new Set([...(state.reloadFailures ?? []), ...ids]),
          ]);
        if (error instanceof WeaverErrorInstance && error.code === "DISPOSED")
          throw error;
        throw createWeaverError(
          "SERVER_DEGRADED",
          "Provider observation failed",
        );
      }
    });
  } catch (error) {
    return {
      ok: false,
      error: errorData(
        error instanceof WeaverErrorInstance ? error.code : "SERVER_DEGRADED",
        "Provider observation unavailable",
      ),
    };
  }
}

function reloadTargets(
  state: RootState,
  binding: CapturedBinding,
  cause: string,
) {
  if (cause !== "reload" || !binding.refreshGroup) return [binding];
  return state.factory.captured.filter(
    (item) =>
      item.refreshGroup === binding.refreshGroup && bindingUsed(state, item),
  );
}

function bindingUsed(state: RootState, binding: CapturedBinding): boolean {
  return [...state.ready.values()].some((snapshot) =>
    snapshot.contributions.some((item) => item.selection.captured === binding),
  );
}

async function observe(
  state: RootState,
  target: LoadedContribution,
  identity: Parameters<CapturedBinding["load"]>[0],
): Promise<LoadedContribution> {
  assertReadable(state);
  const [loaded] = await loadContributions([target.selection], identity);
  assertReadable(state);
  if (!loaded || loaded.failed || !loaded.layer)
    throw createWeaverError("SERVER_DEGRADED", "Provider observation failed");
  if (!metadataMatches(state, [loaded])) {
    state.schemaFence = Object.freeze([target.selection.captured.binding.id]);
    disposeSessions(state);
    throw createWeaverError(
      "SERVER_DEGRADED",
      "Observed registry differs from owned metadata",
    );
  }
  return loaded;
}

async function stageReload(
  state: RootState,
  targets: ReadonlySet<CapturedBinding>,
): Promise<PublicationPlan | undefined> {
  const draft = initialPublication(state);
  const ready = new Map(state.ready);
  const fixed = new Map<CapturedBinding, LoadedContribution>();
  for (const item of state.fixed) {
    const binding = item.selection.captured;
    if (targets.has(binding) && binding.binding.operation.kind !== "read")
      fixed.set(
        binding,
        await observe(state, item, state.factory.options.identity),
      );
  }
  let changed = false;
  for (const [key, previous] of state.ready) {
    const contributions: LoadedContribution[] = [];
    let updated = false;
    for (const item of previous.contributions) {
      const binding = item.selection.captured;
      const loaded = targets.has(binding)
        ? (fixed.get(binding) ??
          (await observe(state, item, previous.identity)))
        : item;
      contributions.push(loaded);
      if (
        item !== loaded &&
        (item.failed !== loaded.failed || !deepEqual(item.layer, loaded.layer))
      )
        updated = true;
    }
    if (!updated) continue;
    ready.set(
      key,
      stageObserved(state, previous, draft.revision, contributions),
    );
    changed = true;
  }
  if (!changed) return;
  const plan = Object.freeze({
    ...draft,
    ready,
    fixed: state.fixed.map(
      (item) => fixed.get(item.selection.captured) ?? item,
    ),
    views: stageViews(state.views, ready, state.factory.registry, true),
  });
  return Object.freeze({ ...plan, restart: publicationRestart(state, plan) });
}

function stageObserved(
  state: RootState,
  previous: IdentitySnapshot,
  revision: string,
  contributions: readonly LoadedContribution[],
): IdentitySnapshot {
  const context = captureResolutionContext(state, previous.identity);
  const effective = resolveIdentitySnapshot(contributions, context);
  validateCandidate(state, previous, contributions, effective.entries);
  return stageIdentity(
    previous.identity,
    revision,
    contributions,
    context,
    state.factory.options.failureMode,
  );
}

import { disposeSessions } from "./authority/session-lifecycle";

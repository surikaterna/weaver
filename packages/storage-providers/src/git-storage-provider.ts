// GitStorageProvider — composes FileSystemStorageProvider for reads, GitManager for batched writes

import { join } from "node:path";
import type {
  ConfigurationLayerData,
  ConfigurationStorageProvider,
  WriteResult,
} from "@weaver-conf/config-types";
import { filesystemLayerPath } from "./filesystem-layer-path";
import {
  captureFileValue,
  createFileSystemStorageProvider,
  type FileSystemStorageProvider,
} from "./fs-provider";
import type { GitManager } from "./git-manager";

// A manager serializes Git commands, but filesystem edits must also wait for
// staging, commits and rebases in the same checkout (including sibling layers).
const checkoutTails = new WeakMap<GitManager, Promise<void>>();
const checkoutGroups = new WeakMap<GitManager, symbol>();
const refreshGroup = Symbol.for("@weaver-conf/provider-refresh-group");

function inCheckout<T>(
  manager: GitManager,
  task: () => Promise<T>,
): Promise<T> {
  const result = (checkoutTails.get(manager) ?? Promise.resolve()).then(task);
  checkoutTails.set(
    manager,
    result.then(
      () => undefined,
      () => undefined,
    ),
  );
  return result;
}

export interface GitStorageProviderOptions {
  id: string;
  layer: string;
  gitManager: GitManager;
  filePath: string;
  environmentOverlayPath?: string | undefined;
  writable?: boolean | undefined;
}

/** @see {@link createGitStorageProvider} — prefer the factory function for consistency */
class GitStorageProvider implements ConfigurationStorageProvider {
  readonly [refreshGroup]: symbol;
  readonly id: string;
  readonly layer: string;
  readonly writable: boolean;

  private readonly fsp: FileSystemStorageProvider;
  private readonly gitManager: GitManager;
  private readonly filePath: string;
  private readonly pending: { file: string; summary: string }[] = [];
  private queuedEdits = 0;

  constructor(options: GitStorageProviderOptions) {
    this.id = options.id;
    this.layer = options.layer;
    this.writable = options.writable ?? true;
    this.gitManager = options.gitManager;
    // Expose shared refresh identity without handing out the Git manager.
    this[refreshGroup] = checkoutGroups.get(options.gitManager) ?? Symbol();
    checkoutGroups.set(options.gitManager, this[refreshGroup]);
    this.filePath = options.filePath;

    const absoluteFilePath = join(
      options.gitManager.localPath,
      options.filePath,
    );
    const envOverlay = options.environmentOverlayPath
      ? join(options.gitManager.localPath, options.environmentOverlayPath)
      : undefined;

    this.fsp = createFileSystemStorageProvider({
      id: `${options.id}-fsp`,
      layer: options.layer,
      filePath: absoluteFilePath,
      writable: this.writable,
      environmentOverlayPath: envOverlay,
    });
  }

  async load(): Promise<ConfigurationLayerData> {
    return this.fsp.load();
  }

  async loadLayer(layer: string): Promise<ConfigurationLayerData> {
    return this.fsp.loadLayer(layer);
  }

  get dirty(): boolean {
    return this.queuedEdits > 0 || this.pending.length > 0;
  }

  async write(key: string, value: unknown): Promise<WriteResult> {
    return this.writeLayer(this.layer, key, value);
  }

  async writeLayer(
    layer: string,
    key: string,
    value: unknown,
  ): Promise<WriteResult> {
    if (!this.writable) {
      return {
        success: false,
        error: { code: "READONLY", message: "Provider is read-only" },
      };
    }
    const captured = captureFileValue(value);
    return this.edit(layer, `set ${layer}:${key}`, () =>
      this.fsp.writeLayer(layer, key, captured),
    );
  }

  async remove(key: string): Promise<WriteResult> {
    return this.removeLayer(this.layer, key);
  }

  async removeLayer(layer: string, key: string): Promise<WriteResult> {
    if (!this.writable) {
      return {
        success: false,
        error: { code: "READONLY", message: "Provider is read-only" },
      };
    }
    return this.edit(layer, `remove ${layer}:${key}`, () =>
      this.fsp.removeLayer(layer, key),
    );
  }

  private async edit(
    layer: string,
    summary: string,
    apply: () => Promise<WriteResult>,
  ) {
    // Service drains inspect dirty before joining a sibling's checkout queue.
    this.queuedEdits++;
    try {
      return await inCheckout(this.gitManager, async () => {
        const file = filesystemLayerPath(this.filePath, this.layer, layer);
        const result = await apply();
        if (result.success) this.pending.push({ file, summary });
        return result;
      });
    } finally {
      this.queuedEdits--;
    }
  }

  flush(): Promise<void> {
    return inCheckout(this.gitManager, () => this.flushPending());
  }

  private async flushPending(): Promise<void> {
    if (!this.pending.length) return;
    const batch = this.pending;
    const summary =
      batch.length === 1
        ? `config: ${batch[0]?.summary}`
        : `config: ${batch.length} changes in ${this.layer}`;
    const files = [...new Set(batch.map((change) => change.file))];
    const result = await this.gitManager.commitAndPush(summary, files);
    if (!result.success) {
      throw new Error(`Git flush failed: ${result.error}`);
    }
    this.pending.length = 0;
  }

  async revert(
    toRevision: string,
    actor: string,
  ): Promise<{ revertedCommits: number }> {
    const result = await inCheckout(this.gitManager, () =>
      this.gitManager.revert(toRevision, actor),
    );
    if (!result.success) {
      throw new Error(`Git revert failed: ${result.error}`);
    }
    return result.data;
  }

  async refresh(): Promise<void> {
    const result = await inCheckout(this.gitManager, () =>
      this.gitManager.refresh(),
    );
    if (!result.success) {
      throw new Error(`Git refresh failed: ${result.error}`);
    }
  }
}

/** Creates a Git-backed storage provider instance. */
export function createGitStorageProvider(
  options: GitStorageProviderOptions,
): ConfigurationStorageProvider & {
  dirty: boolean;
  loadLayer(layer: string): Promise<ConfigurationLayerData>;
  flush(): Promise<void>;
  revert(
    toRevision: string,
    actor: string,
  ): Promise<{ revertedCommits: number }>;
  refresh(): Promise<void>;
} {
  return new GitStorageProvider(options);
}

// GitStorageProvider — composes FileSystemStorageProvider for reads, GitManager for batched writes

import { join } from "node:path";
import type {
  ConfigurationLayerData,
  ConfigurationStorageProvider,
  WriteResult,
} from "@weaver-conf/config-types";
import { filesystemLayerPath } from "./filesystem-layer-path";
import {
  createFileSystemStorageProvider,
  type FileSystemStorageProvider,
} from "./fs-provider";
import type { GitManager } from "./git-manager";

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
  readonly id: string;
  readonly layer: string;
  readonly writable: boolean;

  private readonly fsp: FileSystemStorageProvider;
  private readonly gitManager: GitManager;
  private readonly filePath: string;
  private readonly pending: { file: string; summary: string }[] = [];
  private flushing: Promise<void> | undefined;

  constructor(options: GitStorageProviderOptions) {
    this.id = options.id;
    this.layer = options.layer;
    this.writable = options.writable ?? true;
    this.gitManager = options.gitManager;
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
    return this.pending.length > 0;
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
    const result = await this.fsp.writeLayer(layer, key, value);
    if (result.success) {
      this.pending.push({
        file: filesystemLayerPath(this.filePath, this.layer, layer),
        summary: `set ${layer}:${key}`,
      });
    }
    return result;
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
    const result = await this.fsp.removeLayer(layer, key);
    if (result.success) {
      this.pending.push({
        file: filesystemLayerPath(this.filePath, this.layer, layer),
        summary: `remove ${layer}:${key}`,
      });
    }
    return result;
  }

  async flush(): Promise<void> {
    // Serialize flush callers without dropping writes appended during a commit.
    while (this.flushing) await this.flushing;
    if (!this.dirty) return;
    const flushing = this.flushPending();
    this.flushing = flushing;
    try {
      await flushing;
    } finally {
      this.flushing = undefined;
    }
  }

  private async flushPending(): Promise<void> {
    const batch = this.pending.slice();
    const summary =
      batch.length === 1
        ? `config: ${batch[0]?.summary}`
        : `config: ${batch.length} changes in ${this.layer}`;
    const files = [...new Set(batch.map((change) => change.file))];
    const result = await this.gitManager.commitAndPush(summary, files);
    if (!result.success) {
      throw new Error(`Git flush failed: ${result.error}`);
    }
    this.pending.splice(0, batch.length);
  }

  async revert(
    toRevision: string,
    actor: string,
  ): Promise<{ revertedCommits: number }> {
    const result = await this.gitManager.revert(toRevision, actor);
    if (!result.success) {
      throw new Error(`Git revert failed: ${result.error}`);
    }
    return result.data;
  }

  async refresh(): Promise<void> {
    const result = await this.gitManager.refresh();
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

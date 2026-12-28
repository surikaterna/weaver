// localStorage-backed configuration storage provider — USER and DEVICE layers

import {
  deepEqual,
  deepRemove,
  deepSet,
  projectConfigurationData,
  safeParseConfigEntries,
} from "@weaver-conf/config-engine";
import type {
  ConfigurationChange,
  ConfigurationLayer,
  ConfigurationLayerData,
  ConfigurationStorageProvider,
  WriteResult,
} from "@weaver-conf/config-types";
import { createWeaverError } from "@weaver-conf/config-types";

export interface LocalStorageProviderOptions {
  id: string;
  layer: ConfigurationLayer | string;
  storageKey: string;
  storage?: Storage | undefined;
}

/** @see {@link createLocalStorageProvider} — prefer the factory function for consistency */
class LocalStorageProvider implements ConfigurationStorageProvider {
  readonly id: string;
  readonly layer: ConfigurationLayer | string;
  readonly writable = true as const;

  private readonly storageKey: string;
  private readonly storage: Storage;

  constructor(options: LocalStorageProviderOptions) {
    this.id = options.id;
    this.layer = options.layer;
    this.storageKey = options.storageKey;
    this.storage = options.storage ?? localStorage;
  }

  async load(): Promise<ConfigurationLayerData> {
    let raw: string | null;
    try {
      raw = this.storage.getItem(this.storageKey);
    } catch {
      throw createWeaverError(
        "SERVER_DEGRADED",
        "Configuration storage could not be read",
      );
    }
    return { entries: this.parseEntries(raw) };
  }

  async write(key: string, value: unknown): Promise<WriteResult> {
    try {
      const captured = projectConfigurationData(
        value,
        {},
        {
          decide: () => "retain",
          child: (context) => context,
        },
      );
      const encoded = JSON.stringify(captured);
      if (encoded === undefined || !deepEqual(captured, JSON.parse(encoded))) {
        throw createWeaverError("VALIDATION_ERROR", "Value is not JSON data");
      }
      const current = await this.loadEntries();
      deepSet(current, key, captured);
      this.storage.setItem(this.storageKey, JSON.stringify(current));
      return { success: true };
    } catch {
      return {
        success: false,
        error: {
          code: "WRITE_ERROR",
          message: "Configuration storage write failed",
        },
      };
    }
  }

  async remove(key: string): Promise<WriteResult> {
    try {
      const current = await this.loadEntries();
      deepRemove(current, key);
      this.storage.setItem(this.storageKey, JSON.stringify(current));
      return { success: true };
    } catch {
      return {
        success: false,
        error: {
          code: "WRITE_ERROR",
          message: "Configuration storage remove failed",
        },
      };
    }
  }

  onExternalChange(
    listener: (changes: ConfigurationChange[]) => void,
  ): () => void {
    if (typeof addEventListener !== "function") {
      return () => {};
    }

    const handler = (event: StorageEvent): void => {
      if (event.storageArea !== this.storage) return;
      if (event.key !== null && event.key !== this.storageKey) return;
      // Even corruption and clear events are reload hints, never empty publications.
      listener(this.eventChanges(event));
    };

    addEventListener("storage", handler as EventListener); // SAFETY: StorageEvent handler is compatible with EventListener
    return () => {
      removeEventListener("storage", handler as EventListener); // SAFETY: same handler reference for cleanup
    };
  }

  private async loadEntries(): Promise<Record<string, unknown>> {
    const data = await this.load();
    return data.entries;
  }

  private parseEntries(raw: string | null): Record<string, unknown> {
    if (raw === null) return {};
    try {
      return safeParseConfigEntries(JSON.parse(raw));
    } catch {
      throw createWeaverError(
        "VALIDATION_ERROR",
        "Configuration storage contains invalid configuration data",
      );
    }
  }

  private eventChanges(event: StorageEvent): ConfigurationChange[] {
    try {
      const before = this.parseEntries(event.oldValue);
      const after = this.parseEntries(event.newValue);
      const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
      return [...keys]
        .filter((key) => !deepEqual(before[key], after[key]))
        .map((key) => ({ key, oldValue: before[key], newValue: after[key] }));
    } catch {
      return [];
    }
  }
}

/** Creates a localStorage-backed storage provider instance. */
export function createLocalStorageProvider(
  options: LocalStorageProviderOptions,
): ConfigurationStorageProvider & {
  onExternalChange: (
    listener: (changes: ConfigurationChange[]) => void,
  ) => () => void;
} {
  return new LocalStorageProvider(options);
}

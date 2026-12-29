// Static JSON configuration storage provider — read-only layers (CORE, APP, MODULE)

import {
  cloneValue,
  projectConfigurationData,
  readonlyGuard,
} from "@weaver-conf/config-engine";
import type {
  ConfigurationLayer,
  ConfigurationLayerData,
  ConfigurationStorageProvider,
  WriteResult,
} from "@weaver-conf/config-types";

export interface StaticJsonProviderOptions {
  id: string;
  layer: ConfigurationLayer | string;
  data: Record<string, unknown>;
}

class StaticJsonStorageProvider implements ConfigurationStorageProvider {
  readonly id: string;
  readonly layer: ConfigurationLayer | string;
  readonly writable = false as const;

  private readonly data: Record<string, unknown>;

  constructor(options: StaticJsonProviderOptions) {
    this.id = options.id;
    this.layer = options.layer;
    // Descriptor-first capture rejects accessors without executing user code.
    const captured = projectConfigurationData(
      options.data,
      {},
      {
        decide: () => "retain",
        child: (context) => context,
      },
    );
    this.data = captured as Record<string, unknown>; // SAFETY: retain preserves the input record shape.
  }

  async load(): Promise<ConfigurationLayerData> {
    return {
      entries: cloneValue(this.data),
    };
  }

  async write(_key: string, _value: unknown): Promise<WriteResult> {
    return readonlyGuard("StaticJsonStorageProvider");
  }

  async remove(_key: string): Promise<WriteResult> {
    return readonlyGuard("StaticJsonStorageProvider");
  }
}

/** Creates a read-only static JSON storage provider instance. */
export function createStaticJsonStorageProvider(
  options: StaticJsonProviderOptions,
): ConfigurationStorageProvider {
  return new StaticJsonStorageProvider(options);
}

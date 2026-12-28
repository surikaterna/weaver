import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFileSystemStorageProvider, createGitStorageProvider, createInMemoryStorageProvider } from "../../../../storage-providers/dist/index.js";
import { createLocalStorageProvider } from "../../../../storage-provider-local-storage/dist/index.js";
import { createStaticJsonStorageProvider } from "../../../../storage-provider-static-json/dist/index.js";

/** Unit Web Storage I/O adapter, not a replacement provider. @implements {Storage} */
export class FakeStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
  clear() { this.values.clear(); }
}

export const opaque = { "literal.dot": { '雪["quoted"]': [null, { flag: true }] } };
export async function actualProvider(t, backend, initial = {}, id = backend, layer = "base") {
  const common = { id, layer };
  if (backend === "static") return { provider: createStaticJsonStorageProvider({ ...common, data: initial }) };
  if (backend === "memory") return { provider: createInMemoryStorageProvider({ ...common, initialEntries: initial }) };
  if (backend === "localStorage") {
    const storage = new FakeStorage(); storage.setItem("data", JSON.stringify(initial));
    return { storage, provider: createLocalStorageProvider({ ...common, storageKey: "data", storage }) };
  }
  const directory = await mkdtemp(join(tmpdir(), "weaver-root-provider-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  if (backend === "filesystem") return { directory, provider: createFileSystemStorageProvider({ ...common, filePath: join(directory, "data.json"), writable: true }) };
  const manager = { localPath: directory, fail: false, calls: [],
    async refresh() { return { success: true }; },
    async commitAndPush(summary, files) { this.calls.push({ summary, files }); return { success: !this.fail, error: "fixture failure" }; },
  };
  return { directory, manager, provider: createGitStorageProvider({ ...common, filePath: "data.json", gitManager: manager }) };
}

export function storageEvents(t) {
  const listeners = new Set();
  for (const [name, callback] of [["addEventListener", (_name, handler) => listeners.add(handler)], ["removeEventListener", (_name, handler) => listeners.delete(handler)]]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value: callback, configurable: true });
    t.after(() => { if (original) Object.defineProperty(globalThis, name, original); else delete globalThis[name]; });
  }
  return { listeners, emit(event) { for (const callback of listeners) callback({ oldValue: null, newValue: null, ...event }); } };
}

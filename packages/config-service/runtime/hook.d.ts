export interface HookScope {
  active(): boolean;
  run<T>(callback: () => T | Promise<T>): Promise<T>;
}
export function createHookScope(): HookScope;

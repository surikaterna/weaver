import { ownValue } from "./structural-witness-own-data";

type Role = "envelope" | "node" | "children" | "plain" | "literals" | "opaque";

// Only structural fields will be interpreted by Zod. Literal annotations are
// opaque, can be cyclic, and retain identity (including callable literals).
function childRole(role: Role, key: string, value: unknown): Role {
  if (role === "envelope") return key === "nodes" ? "children" : "plain";
  if (role === "children") return "node";
  if (role === "literals") return "opaque";
  if (role !== "node") return "plain";
  switch (key) {
    case "default":
    case "const":
      return "opaque";
    case "enum":
    case "examples":
      return "literals";
    case "properties":
    case "patternProperties":
    case "oneOf":
    case "anyOf":
    case "allOf":
      return "children";
    case "items":
      return Array.isArray(value) ? "children" : "node";
    case "not":
    case "additionalProperties":
      return "node";
    default:
      return "plain";
  }
}
function container(input: object): object {
  const proto = Object.getPrototypeOf(input);
  if (Array.isArray(input)) {
    if (proto !== Array.prototype) throw new Error();
    return [];
  }
  if (proto === null || proto === Object.prototype) return Object.create(null);
  throw new Error();
}

export function captureSchemaStructure(
  input: unknown,
  rootRole: "node" | "envelope" = "node",
): unknown {
  const seen = new WeakMap<object, Map<Role, object>>();
  const work: { source: object; target: object; role: Role }[] = [];
  const opaque = new WeakSet<object>();
  function capture(value: unknown, role: Role): unknown {
    if (role === "opaque") {
      admitGraphDescriptors(value, opaque);
      return value;
    }
    if (typeof value === "function") throw new Error();
    if (!value || typeof value !== "object") return value;
    const copies = seen.get(value) ?? new Map<Role, object>();
    if (copies.has(role)) return copies.get(role);
    const copy = container(value);
    copies.set(role, copy);
    seen.set(value, copies);
    work.push({ source: value, target: copy, role });
    return copy;
  }
  const root = capture(input, rootRole);
  while (work.length) {
    const frame = work.pop();
    if (!frame) break;
    copyFields(frame, capture);
  }
  return root;
}

function copyFields(
  { source, target, role }: { source: object; target: object; role: Role },
  capture: (value: unknown, role: Role) => unknown,
): void {
  const length: unknown = Array.isArray(target)
    ? ownValue(source, "length")
    : undefined;
  for (const key of Reflect.ownKeys(source)) {
    if (typeof key !== "string") throw new Error();
    if (typeof length === "number") {
      if (key === "length") continue;
      if (!/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= length)
        throw new Error();
    }
    const value = ownValue(source, key);
    Object.defineProperty(target, key, {
      enumerable: true,
      value: capture(value, childRole(role, key, value)),
    });
  }
  if (Array.isArray(target) && Object.keys(target).length !== length)
    throw new Error();
}

function admitGraphDescriptors(
  input: unknown,
  seen = new WeakSet<object>(),
): void {
  const pending: unknown[] = [input];
  while (pending.length) {
    const value = pending.pop();
    if (!value || (typeof value !== "object" && typeof value !== "function"))
      continue;
    if (seen.has(value)) continue;
    seen.add(value);
    for (const key of Reflect.ownKeys(value))
      pending.push(ownValue(value, key));
  }
}

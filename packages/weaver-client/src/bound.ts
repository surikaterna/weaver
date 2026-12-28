import {
  type ConfigurationMutationResult,
  type ConfigurationReader,
  type ConfigurationValue,
  canonicalConfigurationPathSchema,
  captureServiceData,
  configurationMutationAuthoritySchema,
  configurationValueSchema,
  type RelativeConfigurationPath,
  relativeConfigurationPathSchema,
} from "@weaver-conf/config-types";
import { z } from "zod";

function admitted(input: unknown, ctx: z.RefinementCtx) {
  const copy = captureServiceData(input);
  if (copy.success) return copy.value;
  ctx.addIssue({ code: "custom", message: "Invalid local client data" });
  return z.NEVER;
}
export const boundWriterSchema = z.preprocess(
  admitted,
  z.strictObject({
    layer: z.string().min(1),
    authority: configurationMutationAuthoritySchema,
  }),
);
const path = relativeConfigurationPathSchema;
const editShape = z.discriminatedUnion("operation", [
  z.strictObject({
    operation: z.literal("set"),
    path,
    value: configurationValueSchema,
  }),
  z.strictObject({ operation: z.literal("remove"), path }),
]);
export const localEditSchema = z.preprocess(admitted, editShape);
export type LocalEdit = z.infer<typeof localEditSchema>;
const editsSchema = z.preprocess(admitted, z.array(editShape).min(1));
function rejected(
  code: "WRITE_UNAVAILABLE" | "VALIDATION_ERROR",
): ConfigurationMutationResult {
  return {
    success: false,
    outcome: "rejected",
    error: {
      code,
      message:
        code === "WRITE_UNAVAILABLE" ? "No bound writer" : "Invalid local edit",
    },
    results: [],
  };
}
/** An SDK view of an issued reader, not another cache, policy engine, or storage owner. */
export function createBoundClient(
  reader: ConfigurationReader,
  writer?: z.output<typeof boundWriterSchema>,
) {
  const binding =
    writer === undefined ? undefined : boundWriterSchema.parse(writer);
  async function apply(
    input: readonly LocalEdit[],
  ): Promise<ConfigurationMutationResult> {
    if (!binding) return rejected("WRITE_UNAVAILABLE");
    const edits = editsSchema.safeParse(input);
    if (!edits.success) return rejected("VALIDATION_ERROR");
    const { namespace, identity, viewId } = reader.selection;
    const base = canonicalConfigurationPathSchema.safeParse(namespace);
    if (!base.success) return rejected("VALIDATION_ERROR");
    const commands = edits.data.map((edit) => ({
      ...edit,
      identity,
      namespace: base.data,
      layer: binding.layer,
      ...(viewId ? { viewId } : {}),
      path: canonicalConfigurationPathSchema.parse(
        [base.data, ...edit.path].join("/"),
      ),
    }));
    return binding.authority.apply(commands);
  }
  return Object.freeze({
    get: reader.get,
    inspect: reader.inspect,
    snapshot: reader.snapshot,
    onChange: reader.onChange,
    apply,
    set: (path: RelativeConfigurationPath, value: ConfigurationValue) =>
      apply([{ operation: "set", path, value }]),
    remove: (path: RelativeConfigurationPath) =>
      apply([{ operation: "remove", path }]),
  });
}

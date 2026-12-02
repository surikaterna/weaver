import { captureServiceData } from "@weaver-conf/config-types";
import { z } from "zod";
import type { WriteResult } from "./transport";

const entriesSchema = z.record(z.string(), z.unknown());
export function dispatchPrefixedBatch(
  input: unknown,
  prefix: (key: string) => string,
  dispatch: (entries: Record<string, unknown>) => Promise<WriteResult>,
): Promise<WriteResult> {
  const data = captureServiceData(input);
  const entries = data.success
    ? entriesSchema.safeParse(data.value)
    : undefined;
  if (!entries?.success)
    return Promise.resolve({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid batch entries" },
    });
  return dispatch(
    Object.fromEntries(
      Object.entries(entries.data).map(([key, value]) => [prefix(key), value]),
    ),
  );
}

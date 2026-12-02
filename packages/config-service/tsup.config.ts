import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/local.ts", "src/admission.ts"],
  format: ["esm", "cjs"],
  dts: true,
  clean: true,
  external: ["#hook-scope"],
  outDir: "dist",
  outExtension({ format }) {
    return { js: format === "cjs" ? ".cjs" : ".js" };
  },
});

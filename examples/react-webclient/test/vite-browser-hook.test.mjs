import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

test("the browser hook served by Vite dev is importable as native ESM", async () => {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const importer = fileURLToPath(import.meta.resolve("@weaver-conf/config-service/local"));
    const resolved = await server.environments.client.pluginContainer.resolveId("#hook-scope", importer);
    assert.ok(resolved);
    const served = await server.transformRequest(`/@fs${resolved.id}`);
    assert.ok(served);
    // Load the bytes as a browser module, without Node's file-based CJS interop.
    const url = `data:text/javascript;base64,${Buffer.from(served.code).toString("base64")}`;
    const { createHookScope } = await import(url);
    const scope = createHookScope();
    assert.equal(scope.active(), false);
    await scope.run(async () => assert.equal(scope.active(), true));
    assert.equal(scope.active(), false);
  } finally {
    await server.close();
  }
});

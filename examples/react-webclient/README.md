# Reading room — React web client

From the Weaver repository root, with Node 26 and pnpm 11.13.0:

```sh
pnpm install --frozen-lockfile
pnpm example:react
```

Open **http://127.0.0.1:4174**. Select **night** to change the reading card,
then **Reset to default** to remove the override. Refreshing starts a new
in-memory client. Stop the local Vite server with Ctrl+C.

Use the links above the preview to explore:

- **Audit log** — the most recent 50 records from the embedded Weaver authority's
  `audit(record)` hook. A valid edit produces `before-dispatch` and `committed`.
  Click **Try invalid palette** to see a schema rejection and a `denied` record
  without changing the displayed palette. This in-memory log isn't a durable audit trail.
- **Config schema** — the JSON Schema actually returned by the authority's
  read-only schema capability for `/reader` in `demo`. The UI takes its buttons
  from the enum. The authority resolves the palette default: a plain `get` returns
  `paper` initially and after reset, without writing a value to storage.
- **Example code** — choose a file to read its source, including the host setup,
  React UI, bound client, and tests. Vite bundles an explicit list of example files
  as text; there's no filesystem browsing endpoint.

[`authority.mjs`](src/authority.mjs) registers the schema and supplies a local
editor grant plus a browser-safe memory provider. Omit `write` to open a read-only
host. [`room.mjs`](src/room.mjs) binds the issued reader and optional writer to
the SDK. Reads and subscriptions come straight from Weaver; a batch is submitted
to the same mutation authority once. There is no snapshot bridge or second store.
React subscribes with `useSyncExternalStore`. No credentials or backend are
needed. This example does **not** demonstrate remote sync, durable writes, or
server authentication.

For a React app with a backend, put Weaver's registration, providers and
authorization on the server, not in this browser module. The authority server's
authenticated `GET /v1/config/reader/palette` returns the same resolved value.
`createBoundClient` takes in-process handles; `createWeaverClient` boots from a
transport snapshot and tracks remote changes. Its full snapshot/SSE protocol is
not yet implemented by the opt-in authority HTTP server.

For the provider-backed persistence and authorization example, see
[embedded-client](../embedded-client/). To build and test just the web example:

```sh
pnpm exec turbo run build test --filter=weaver-react-webclient
```

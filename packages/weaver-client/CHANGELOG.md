# @weaver-conf/weaver-client

## 0.2.0-alpha.1

### Minor Changes

- [#182](https://github.com/surikaterna/weaver/pull/182) [`3fa0290`](https://github.com/surikaterna/weaver/commit/3fa02907ba36ded59f6fbc166d286fca0a658367) Thanks [@spralle](https://github.com/spralle)! - Add an explicit browser-safe ESM/CJS/types entry at `@weaver-conf/weaver-client/browser`, reusing the existing client APIs without filesystem persistence. The Node root and its real filesystem adapter remain unchanged. Browser consumers should import the new subpath and use IndexedDB or their own persistence adapter.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`df37cc5`](https://github.com/surikaterna/weaver/commit/df37cc506bb454669c2219600537ef8f237f3388) Thanks [@spralle](https://github.com/spralle)! - Breaking: snapshot transports no longer acknowledge `set`, `setMany`, or `remove`. For a static display keep `createLocalTransport({ snapshot })`; writes now return `WRITE_UNAVAILABLE`. For live embedded use, bind an issued reader with `createBoundClient` from `weaver-client/bound`. Pass the host-issued writer explicitly to submit relative edits and batches to the existing mutation authority. `config-service/local` composes a single fixed provider read-only by default; `storage-providers/memory` needs no Node backend. Keep the full service factory for multiple layers, sessions, custom policy or provider ownership.

### Patch Changes

- Updated dependencies [[`06739b2`](https://github.com/surikaterna/weaver/commit/06739b26b07e88f212ccc5677fee4db3c1bcb8b7), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`325163a`](https://github.com/surikaterna/weaver/commit/325163a39cd9b4780b80f711ffcfda737f1533f3), [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2), [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39), [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2), [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55), [`c69e401`](https://github.com/surikaterna/weaver/commit/c69e401081d52d7f509c0031a66b29aa2137bbd2), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6), [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb), [`2c7d7fd`](https://github.com/surikaterna/weaver/commit/2c7d7fdb1aee28c01e4c13841a6eb9f1c322f6b2)]:
  - @weaver-conf/config-engine@0.2.0-alpha.1
  - @weaver-conf/config-types@0.2.0-alpha.1
  - @weaver-conf/config-runtime@0.1.3-alpha.1
  - @weaver-conf/config-sync@0.1.3-alpha.1

## 0.2.0-alpha.0

### Minor Changes

- [#155](https://github.com/surikaterna/weaver/pull/155) [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f) Thanks [@spralle](https://github.com/spralle)! - Introduce canonical JSON Schema service and fragment registration contracts, address registry entries by canonical paths, and preserve schema requests directly across transport and server boundaries. Remove namespace-derived registration and its Zod-to-JSON-Schema conversion so the canonical request and response are the only registration transport contracts.

- [#177](https://github.com/surikaterna/weaver/pull/177) [`4a80a03`](https://github.com/surikaterna/weaver/commit/4a80a03bba972f30b930c855ba4ca090334834cc) Thanks [@spralle](https://github.com/spralle)! - Server-mode writes now return the server's decision rather than preflight against cached schemas. Generic HTTP writes dispatch once, do not queue or optimistically commit, and distinguish proven unsent requests from uncertain outcomes after dispatch. Local-only transports remain explicitly non-server-authoritative.

- [#172](https://github.com/surikaterna/weaver/pull/172) [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436) Thanks [@spralle](https://github.com/spralle)! - Add exact registered-schema identity listing and on-demand detail contracts for authenticated HTTP and trusted SCOMP peers. Keep bulk fetching available as deprecated compatibility for opted-in boot validation.

- [#159](https://github.com/surikaterna/weaver/pull/159) [`4aa13f0`](https://github.com/surikaterna/weaver/commit/4aa13f0f0192378d8c380cab43eccdd11cefcb86) Thanks [@spralle](https://github.com/spralle)! - Register canonical JSON Schema requests directly, resolve environment-specific server schemas for client validation and metadata, replace Zod-backed namespace authority with compile-time generic path access, validate registered HTTP contracts at runtime, and prevent mutation replay while preserving caller cancellation through safe retries.

- [#174](https://github.com/surikaterna/weaver/pull/174) [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5) Thanks [@spralle](https://github.com/spralle)! - Add opt-in bounded-count schema identity pages with configurable server maximum and local-revision cursors without changing legacy bulk/list APIs.

### Patch Changes

- [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff) Thanks [@kennyek](https://github.com/kennyek)! - Update development types to Node.js 26.

- [#156](https://github.com/surikaterna/weaver/pull/156) [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2) Thanks [@spralle](https://github.com/spralle)! - Reject unsafe persisted paths and environments plus non-object schema roots before mutation, and expose an enforced runtime schema for lexically stable canonical path round trips.

- Updated dependencies [[`c092133`](https://github.com/surikaterna/weaver/commit/c0921332fdb46a25e4c6395ca658b4776b3a6c40), [`de46525`](https://github.com/surikaterna/weaver/commit/de465259b1581903ddf02e82c05192e01218c1fd), [`139b311`](https://github.com/surikaterna/weaver/commit/139b3113436f7b7ccaa0513563f04ac2f7e27de1), [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f), [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436), [`a16d5a6`](https://github.com/surikaterna/weaver/commit/a16d5a62915663a361001ca1f70bb2b4fd2fccc4), [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff), [`efb7660`](https://github.com/surikaterna/weaver/commit/efb766065b9a95fff271984030e79dbec90e8f60), [`c95cc74`](https://github.com/surikaterna/weaver/commit/c95cc74934cb172da7bfe04de4bcaa7c02d02b49), [`33ce80b`](https://github.com/surikaterna/weaver/commit/33ce80b5f7f0405075a72e6cdc4c3b83b1163ce7), [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2), [`9501058`](https://github.com/surikaterna/weaver/commit/9501058744b84db85669e73dabe54125f20b00a8), [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5)]:
  - @weaver-conf/config-engine@0.2.0-alpha.0
  - @weaver-conf/config-types@0.2.0-alpha.0
  - @weaver-conf/config-runtime@0.1.3-alpha.0
  - @weaver-conf/config-sync@0.1.3-alpha.0

## 0.1.2

### Patch Changes

- Dual export CJS and ESM.

- Updated dependencies []:
  - @weaver-conf/config-runtime@0.1.2
  - @weaver-conf/config-engine@0.1.2
  - @weaver-conf/config-types@0.1.2
  - @weaver-conf/config-sync@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies []:
  - @weaver-conf/config-types@0.1.1
  - @weaver-conf/config-engine@0.1.1
  - @weaver-conf/config-runtime@0.1.1
  - @weaver-conf/config-sync@0.1.1

## 0.1.0

### Minor Changes

- [#40](https://github.com/spralle/weaver/pull/40) [`b2ff575`](https://github.com/spralle/weaver/commit/b2ff575961ce38ccfb794f16ce13f2f42b3e8e07) Thanks [@spralle](https://github.com/spralle)! - Add offline boot resilience, IndexedDB persistence, and staleness detection

- [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349) Thanks [@spralle](https://github.com/spralle)! - Initial release of the Weaver configuration library. Provides a fully generic, consumer-declarable layered configuration system with deep merge semantics, scope hierarchies, schema validation, and composable extensions for auth, policy, secrets, and sessions.

- [#105](https://github.com/spralle/weaver/pull/105) [`a72884d`](https://github.com/spralle/weaver/commit/a72884d9f30d7d08f698af4ba56b2d3d324f875d) Thanks [@spralle](https://github.com/spralle)! - Add deep equality utility, transport middleware hooks, HTTP retry with backoff, and offline write queue

- [#20](https://github.com/spralle/weaver/pull/20) [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b) Thanks [@spralle](https://github.com/spralle)! - Redesign: replace tenant abstraction with generic scope model, implement nested config state with deep merge semantics, add batch writes (setMany, setNamespace, PATCH /v1/config), wildcard REST routing, provider lifecycle (flush/refresh/dirty), auto-flush on writes, and SSE streaming adapter.

- [#102](https://github.com/spralle/weaver/pull/102) [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5) Thanks [@spralle](https://github.com/spralle)! - Add Result<T,E> discriminated union type for fallible operations. Adopt Result pattern in secret-resolution-service and fs-provider. Add typed TransportError events to HTTP transport via onError callback.

- [#21](https://github.com/spralle/weaver/pull/21) [`d81bb9f`](https://github.com/spralle/weaver/commit/d81bb9f73aeaa091c763ae80364610d615ad37ea) Thanks [@spralle](https://github.com/spralle)! - Wire server entry point with REST/SSE adapters, add Zod request validation, implement Git revert rollback, and build HTTP+SSE transport for weaver-client.

- [#69](https://github.com/spralle/weaver/pull/69) [`2ec292a`](https://github.com/spralle/weaver/commit/2ec292a41745cb1b9a0f639c52a25b80d0ec6bbf) Thanks [@spralle](https://github.com/spralle)! - Unified client: typed namespace accessors (defineNamespace), client-side schema validation, instance overrides, mode tracking, pendingRestart wiring, untyped namespace escape hatch, server schema registration

- [#38](https://github.com/spralle/weaver/pull/38) [`4451043`](https://github.com/spralle/weaver/commit/445104393842826747ba98aa2a2ec6f82ef2d851) Thanks [@spralle](https://github.com/spralle)! - Add sync-runtime bridge for integrating config-sync with config-runtime state container

### Patch Changes

- [#101](https://github.com/spralle/weaver/pull/101) [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f) Thanks [@spralle](https://github.com/spralle)! - Add path traversal guard, regex caching, and ReDoS safety checks

- Updated dependencies [[`4451043`](https://github.com/spralle/weaver/commit/445104393842826747ba98aa2a2ec6f82ef2d851), [`4451043`](https://github.com/spralle/weaver/commit/445104393842826747ba98aa2a2ec6f82ef2d851), [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349), [`4207041`](https://github.com/spralle/weaver/commit/42070418fc4636aa928d3e786fe10e5c7ebd1dcd), [`a72884d`](https://github.com/spralle/weaver/commit/a72884d9f30d7d08f698af4ba56b2d3d324f875d), [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b), [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5), [`af3178c`](https://github.com/spralle/weaver/commit/af3178cf65828a755d61e49f2a6ce87784124967), [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f)]:
  - @weaver-conf/config-runtime@0.1.0
  - @weaver-conf/config-sync@0.1.0
  - @weaver-conf/config-types@0.1.0
  - @weaver-conf/config-engine@0.1.0

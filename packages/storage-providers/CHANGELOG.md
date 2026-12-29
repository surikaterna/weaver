# @weaver-conf/storage-providers

## 0.2.0-alpha.1

### Minor Changes

- [#188](https://github.com/surikaterna/weaver/pull/188) [`325163a`](https://github.com/surikaterna/weaver/commit/325163a39cd9b4780b80f711ffcfda737f1533f3) Thanks [@spralle](https://github.com/spralle)! - Conform provider snapshots and persistence to nested configuration entries.

  Reject empty or literal bracket-containing segments in `buildPath` rather than
  emitting lossy storage keys. The empty segment array remains the root sentinel.
  The existing path grammar is unchanged: bracket-containing object member names
  remain opaque JSON data accessible through their nearest addressable ancestor.
  The existing REST request-key boundary returns its 400 unsupported-operation
  response for unrepresentable segments before dispatch, rather than allowing the
  builder rejection to become an internal server error.

  Memory and static providers detach plain-data inputs and load results. Accessors
  and unsupported executable snapshot data are rejected without invocation.
  localStorage applies the shared nested storage-key helpers and rejects corrupt
  stored documents rather than silently replacing them with empty data. Missing
  storage remains an empty document; an empty string is invalid JSON. Storage
  failures are sanitized and matching storage events are authoritative-reload hints.

  Git supports scoped reads and stages literal base/scoped paths. Providers sharing
  a GitManager queue edits behind in-flight flushes. Failed flushes retain pending
  persistence. The legacy server attempts remaining dirty layers before reporting
  flush failures and reloads cached scopes on refresh or explicit provider reload.
  Breaking for Git users: flush no longer implicitly pulls before pushing. If a
  push is rejected because the remote advanced, explicitly refresh (using
  `refreshProviders()` on the legacy server), resolve conflicts, then retry the
  pending flush. Do not replay configuration mutations.
  Within one configuration root, reloading a Git binding now restages all ready
  bindings sharing its manager. An incomplete checkout reload blocks mutations
  until a successful reload. The legacy server retains successfully reloaded base
  documents if a later scope load fails.
  FS and Git reject writable hidden environment overlays. Represent a writable base
  and overlay as two separate providers targeting their respective files, with
  explicit ordered root bindings and writer policies. Read-only merged overlays
  remain supported. Native FS watch covers the base file only; explicitly reload
  overlay and scoped files.

  Migration: localStorage records accidentally persisted as flattened keys must be
  converted once, with application knowledge of which keys were intended as paths.
  Existing literal dotted keys remain literal; there is no automatic reinterpretation
  or alternate flat runtime profile. Use the existing engine storage-key codec.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`df37cc5`](https://github.com/surikaterna/weaver/commit/df37cc506bb454669c2219600537ef8f237f3388) Thanks [@spralle](https://github.com/spralle)! - Breaking: snapshot transports no longer acknowledge `set`, `setMany`, or `remove`. For a static display keep `createLocalTransport({ snapshot })`; writes now return `WRITE_UNAVAILABLE`. For live embedded use, bind an issued reader with `createBoundClient` from `weaver-client/bound`. Pass the host-issued writer explicitly to submit relative edits and batches to the existing mutation authority. `config-service/local` composes a single fixed provider read-only by default; `storage-providers/memory` needs no Node backend. Keep the full service factory for multiple layers, sessions, custom policy or provider ownership.

### Patch Changes

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Reject malformed or unreadable filesystem configuration instead of reporting
  healthy empty entries. JSON/shape failures now reject with a sanitized
  `VALIDATION_ERROR`; non-ENOENT read failures reject with `SERVER_DEGRADED`.
  Missing files and optional missing overlays still resolve as empty inputs.
  An invalid overlay rejects the entire load, and corrupt mutation targets are
  preserved rather than overwritten. Callers that relied on malformed files
  appearing empty must now catch failures or use their host's explicit degraded
  hydration policy.

  Watcher read failures retain the last good snapshot without emitting false
  deletions. An active watcher can recover on the next valid filesystem event;
  after an initial subscription read failure, repair the file and re-subscribe.
  Pending watcher reads and unsubscribe callbacks are bound to their own
  subscription, so replacing a subscription cannot leak native watchers or let
  retired callbacks interfere with the replacement.

- Updated dependencies [[`06739b2`](https://github.com/surikaterna/weaver/commit/06739b26b07e88f212ccc5677fee4db3c1bcb8b7), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`325163a`](https://github.com/surikaterna/weaver/commit/325163a39cd9b4780b80f711ffcfda737f1533f3), [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2), [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39), [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2), [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55), [`c69e401`](https://github.com/surikaterna/weaver/commit/c69e401081d52d7f509c0031a66b29aa2137bbd2), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6), [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb), [`2c7d7fd`](https://github.com/surikaterna/weaver/commit/2c7d7fdb1aee28c01e4c13841a6eb9f1c322f6b2)]:
  - @weaver-conf/config-engine@0.2.0-alpha.1
  - @weaver-conf/config-types@0.2.0-alpha.1

## 0.1.3-alpha.0

### Patch Changes

- [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff) Thanks [@kennyek](https://github.com/kennyek)! - Update development types to Node.js 26.

- Updated dependencies [[`c092133`](https://github.com/surikaterna/weaver/commit/c0921332fdb46a25e4c6395ca658b4776b3a6c40), [`de46525`](https://github.com/surikaterna/weaver/commit/de465259b1581903ddf02e82c05192e01218c1fd), [`139b311`](https://github.com/surikaterna/weaver/commit/139b3113436f7b7ccaa0513563f04ac2f7e27de1), [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f), [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436), [`a16d5a6`](https://github.com/surikaterna/weaver/commit/a16d5a62915663a361001ca1f70bb2b4fd2fccc4), [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff), [`efb7660`](https://github.com/surikaterna/weaver/commit/efb766065b9a95fff271984030e79dbec90e8f60), [`c95cc74`](https://github.com/surikaterna/weaver/commit/c95cc74934cb172da7bfe04de4bcaa7c02d02b49), [`33ce80b`](https://github.com/surikaterna/weaver/commit/33ce80b5f7f0405075a72e6cdc4c3b83b1163ce7), [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2), [`9501058`](https://github.com/surikaterna/weaver/commit/9501058744b84db85669e73dabe54125f20b00a8), [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5)]:
  - @weaver-conf/config-engine@0.2.0-alpha.0
  - @weaver-conf/config-types@0.2.0-alpha.0

## 0.1.2

### Patch Changes

- Dual export CJS and ESM.

- Updated dependencies []:
  - @weaver-conf/config-engine@0.1.2
  - @weaver-conf/config-types@0.1.2

## 0.1.1

### Patch Changes

- Add support for tenant layer keys

- Updated dependencies []:
  - @weaver-conf/config-types@0.1.1
  - @weaver-conf/config-engine@0.1.1

## 0.1.0

### Minor Changes

- [#39](https://github.com/spralle/weaver/pull/39) [`3c0b9df`](https://github.com/spralle/weaver/commit/3c0b9df2d4594e15c9ee872d1fe2ff38fe549bfe) Thanks [@spralle](https://github.com/spralle)! - Extract storage providers into dedicated @weaver-conf/storage-providers package (SRP)

- [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349) Thanks [@spralle](https://github.com/spralle)! - Initial release of the Weaver configuration library. Provides a fully generic, consumer-declarable layered configuration system with deep merge semantics, scope hierarchies, schema validation, and composable extensions for auth, policy, secrets, and sessions.

### Patch Changes

- [#102](https://github.com/spralle/weaver/pull/102) [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5) Thanks [@spralle](https://github.com/spralle)! - Add Result<T,E> discriminated union type for fallible operations. Adopt Result pattern in secret-resolution-service and fs-provider. Add typed TransportError events to HTTP transport via onError callback.

- [#101](https://github.com/spralle/weaver/pull/101) [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f) Thanks [@spralle](https://github.com/spralle)! - Add path traversal guard, regex caching, and ReDoS safety checks

- Updated dependencies [[`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349), [`4207041`](https://github.com/spralle/weaver/commit/42070418fc4636aa928d3e786fe10e5c7ebd1dcd), [`a72884d`](https://github.com/spralle/weaver/commit/a72884d9f30d7d08f698af4ba56b2d3d324f875d), [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b), [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5), [`af3178c`](https://github.com/spralle/weaver/commit/af3178cf65828a755d61e49f2a6ce87784124967), [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f)]:
  - @weaver-conf/config-types@0.1.0
  - @weaver-conf/config-engine@0.1.0

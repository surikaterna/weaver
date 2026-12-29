# @weaver-conf/config-engine

## 0.2.0-alpha.1

### Minor Changes

- [#185](https://github.com/surikaterna/weaver/pull/185) [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c) Thanks [@spralle](https://github.com/spralle)! - Add optional source-local ceilings to resolution layers. The canonical resolver
  intersects them with global ceilings using physical configured ranks while
  preserving input stack order, atomic replacement protection, and source origins.
  All supplied ceiling ranks are validated, including on empty layers. Emergency
  exceptions are compiled by the service from its confined session bindings,
  not from caller or provider flags.
  Omitting source ceilings preserves existing resolution behavior.

  Enable registered configured-name ceilings across native service snapshots,
  prospective writes, views, schema publication, reload and session lifecycle.
  Raw layer observations remain distinct from ceiling-resolved effective values.
  Preserve finite declared tuple ceilings in object/array unions even when all raw
  candidates are objects, null, or missing; destructive higher-rank writes cannot
  erase that policy. Ordinary read membership and wildcard expansion are unchanged.

  Breaking: replace policy-toolkit access `sessionMode` and `overrideReason` with
  host-verified `trustedSession: { id, emergency, reason }`; remove
  `AuthConfig.elevatedSessionMode`. Native service callers must select an actual
  root-owned session, never supply trusted eligibility in request data. Unknown
  ceiling names fail before provider effects, including annotations under `not`.
  Native negative assertions remain validation-only, not positive or inverse
  ceiling policy. Configure ceiling names in the root layer order.

  Fix native partial validation of `not`: negative predicates use complete effective
  semantics and mode-partitioned memoization, avoiding false rejection when a required
  member is absent. Ordinary partial omissions and ancestor patch deferral are unchanged.

  Breaking: custom server auth gates must implement `gateSchemaWrite`. Factory
  compositions must explicitly configure `schemaAdminRoles` and migrate any schema
  restriction in `canWrite` to optional synchronous `canRegisterSchema`. The callback
  only narrows configured roles; service-token administrative markers do not bypass
  them. Schema reads retain `gateRead`. Default server authorization captures actual
  bootstrapped provider slot ranks instead of a hardcoded profile; unknown targets
  and ceilings fail closed. This does not migrate the legacy resolution engine.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea) Thanks [@spralle](https://github.com/spralle)! - Replace unbound configuration-root reads and mutable root principal binding with
  host-issued captured readers. The configuration root owns lifecycle operations
  only. Configure explicit host authorization and obtain a reader with
  `controller.forIdentity(capability, { identity, namespace })`.

  Migrate absolute reader paths to relative literal segment arrays. Use
  `get(segments, { layer, defaultValue })` instead of separate layer/default
  methods, and `snapshot(segments)` for one coherent value/revision envelope.
  `withScope` replaces the entire ordered scope tuple and returns an independent
  handle. Root reads and `bindRoot` are removed without compatibility aliases.

  Resolve named views through the canonical engine using base-then-view tiers and
  source-aware provenance, preserving physical provider ranks. Named view mutations
  use the same `forMutations(capability).apply(commands)` executor with an optional
  `viewId`; removing the selected namespace resets only that view's explicit layer.
  Base namespace replacement/removal preserves existing instance storage.

  Reader projection checks current grants and host authorization for each requested
  branch, including explicit sensitive/role access. Restricted arrays are redacted
  as a whole rather than returned with holes or fabricated null elements.

  Validation authorizes captured metadata independently of value validity and returns
  sanitized canonical validator diagnostics for authorized invalid compositions.
  The registry projection contract includes `authorizeValidation(path, access)` as a
  payload-free policy check; it does not enable raw reads. Partial raw layers retain
  their restrictive metadata without invalidating a valid resolved composition.

  Suppress private queued deliveries whose previous or current snapshot uses an older
  registry policy revision, including physical view policy changes. This prevents stale
  aggregate projections from disclosing newly restricted children without discarding
  ordinary data-only generations or substituting newer values into older events.

  Keep inherited policy identities in structural read-context cache keys so shared
  schema graphs cannot transfer an allowed sibling's privileges to a restricted
  physical view source. Structural sharing remains enabled without global path keys.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35) Thanks [@spralle](https://github.com/spralle)! - Resolve defaults declared at concrete registered properties before provider layers in authority-backed effective reads. Reads, snapshots, notifications and inspection now agree after removal, without storing defaults or reporting a fictitious provider. A value supplied solely by the schema has `effectiveSource: "schema"` and no `effectiveLayer`. Remove per-read fallbacks that only repeated the registered default. Raw layer reads remain unchanged.

- [#183](https://github.com/surikaterna/weaver/pull/183) [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55) Thanks [@spralle](https://github.com/spralle)! - Add canonical immutable resolution snapshots with operation-derived nested provenance and per-path ceilings. Opaque custom merges remain supported by legacy resolution but are rejected by governed snapshots before callback execution.

  Breaking for preview consumers: remove `trustedEmergency` from layer data. Use host-authorized sessions instead; ordinary snapshot input cannot bypass ceilings. Native path and snapshot schemas report admission failures as Zod issues. Server patch preparation and effective validation refresh the registered schema after awaited retrieval.

  Use iterative context-aware traversal and compact private provenance rather than expanding shared DAGs into leaf-path traces. The new snapshot API exposes only frozen entries/raw layers: retain the exact engine-issued object for inspection. Parsed, cloned or JSON-roundtripped data DTOs are not inspect handles and reject with VALIDATION_ERROR before field reads. Remove the unmerged expanded trace field and trace-only type/schema exports; no consumer provenance import API is provided.

  Preserve reserved own data keys safely through descriptor copying, schema parsing and merging without granting reserved-path access. Inspection ignores inherited properties and validates forged snapshot descriptors without executing getters. Correct the private legacy ceiling helper to retain its original custom merge callbacks during filtering; it remains unexported.

  Server inspection now returns the merged effective object rather than the last partial layer object. Composite objects with multiple surviving provider origins have no single effectiveLayer; consumers must use the contribution breakdown instead of assuming a highest-layer winner. Primitive, null and atomic array winners remain exact. Existing server state grouping, scope order and protected projection are preserved.

- [#183](https://github.com/surikaterna/weaver/pull/183) [`c69e401`](https://github.com/surikaterna/weaver/commit/c69e401081d52d7f509c0031a66b29aa2137bbd2) Thanks [@spralle](https://github.com/spralle)! - Expose nine existing contract, namespace, resolution, inspection, composition, and code-generation helpers from the supported package root for configuration tooling. Existing implementations and package subpath boundaries are unchanged.

- [#183](https://github.com/surikaterna/weaver/pull/183) [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6) Thanks [@spralle](https://github.com/spralle)! - Add descriptor-safe contextual data projection and a public-only registered read boundary over canonical schemas and issued resolution snapshots. Delegate the server's existing protected-path and mount filtering to shared engine helpers without introducing a registered-read gate into legacy server reads.

### Patch Changes

- [#182](https://github.com/surikaterna/weaver/pull/182) [`06739b2`](https://github.com/surikaterna/weaver/commit/06739b26b07e88f212ccc5677fee4db3c1bcb8b7) Thanks [@spralle](https://github.com/spralle)! - Remove the ambient Node type dependency from isNodeError declarations while preserving the structurally compatible Node error result. Reject malformed optional error fields to correct previously unsound narrowing; valid Node errors retain their original identity.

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

- [#182](https://github.com/surikaterna/weaver/pull/182) [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39) Thanks [@spralle](https://github.com/spralle)! - Return false when error inspection fails and parse service data from captured descriptors without rereading caller properties.

- [#183](https://github.com/surikaterna/weaver/pull/183) [`2c7d7fd`](https://github.com/surikaterna/weaver/commit/2c7d7fdb1aee28c01e4c13841a6eb9f1c322f6b2) Thanks [@spralle](https://github.com/spralle)! - Reject unsafe caller configuration values and malformed own path/options slots before semantic reads or coercion. Preserve own schema/member membership, sparse-array distinctions, Unicode/bracket diagnostics, schema-valued additional properties, and mutation-aware call-local cache behavior.

  The low-level validator consumes trusted typed schemas, whose getters may execute. Caller schema descriptor admission belongs to canonical registry and facade boundaries. Internal scratch uses native arrays under standard prototypes; executable ambient prototype modification and Proxy reflection are not sandbox guarantees.

- Updated dependencies [[`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2), [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39), [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb)]:
  - @weaver-conf/config-types@0.2.0-alpha.1

## 0.2.0-alpha.0

### Minor Changes

- [#157](https://github.com/surikaterna/weaver/pull/157) [`c092133`](https://github.com/surikaterna/weaver/commit/c0921332fdb46a25e4c6395ca658b4776b3a6c40) Thanks [@spralle](https://github.com/spralle)! - Add schema validation primitives and dedicated registered-configuration write and validation APIs.

- [#163](https://github.com/surikaterna/weaver/pull/163) [`de46525`](https://github.com/surikaterna/weaver/commit/de465259b1581903ddf02e82c05192e01218c1fd) Thanks [@spralle](https://github.com/spralle)! - Support `anyOf`, `oneOf`, `allOf`, and `not` in configuration validation and registered schema patch writes.

- [#155](https://github.com/surikaterna/weaver/pull/155) [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f) Thanks [@spralle](https://github.com/spralle)! - Introduce canonical JSON Schema service and fragment registration contracts, address registry entries by canonical paths, and preserve schema requests directly across transport and server boundaries. Remove namespace-derived registration and its Zod-to-JSON-Schema conversion so the canonical request and response are the only registration transport contracts.

### Patch Changes

- [#167](https://github.com/surikaterna/weaver/pull/167) [`139b311`](https://github.com/surikaterna/weaver/commit/139b3113436f7b7ccaa0513563f04ac2f7e27de1) Thanks [@spralle](https://github.com/spralle)! - Safely reuse unchanged call-local schema preparation across registered patch validation stages.

- [#166](https://github.com/surikaterna/weaver/pull/166) [`a16d5a6`](https://github.com/surikaterna/weaver/commit/a16d5a62915663a361001ca1f70bb2b4fd2fccc4) Thanks [@spralle](https://github.com/spralle)! - Remove fixed composition-validation overhead from ordinary configuration checks while preserving composition and graph-safety semantics. Bump the server so its workspace dependency delivers the config-engine runtime fix to server consumers.

- [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff) Thanks [@kennyek](https://github.com/kennyek)! - Update development types to Node.js 26.

- [#156](https://github.com/surikaterna/weaver/pull/156) [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2) Thanks [@spralle](https://github.com/spralle)! - Reject unsafe persisted paths and environments plus non-object schema roots before mutation, and expose an enforced runtime schema for lexically stable canonical path round trips.

- Updated dependencies [[`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f), [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436), [`efb7660`](https://github.com/surikaterna/weaver/commit/efb766065b9a95fff271984030e79dbec90e8f60), [`c95cc74`](https://github.com/surikaterna/weaver/commit/c95cc74934cb172da7bfe04de4bcaa7c02d02b49), [`33ce80b`](https://github.com/surikaterna/weaver/commit/33ce80b5f7f0405075a72e6cdc4c3b83b1163ce7), [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2), [`9501058`](https://github.com/surikaterna/weaver/commit/9501058744b84db85669e73dabe54125f20b00a8), [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5)]:
  - @weaver-conf/config-types@0.2.0-alpha.0

## 0.1.2

### Patch Changes

- Dual export CJS and ESM.

- Updated dependencies []:
  - @weaver-conf/config-types@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies []:
  - @weaver-conf/config-types@0.1.1

## 0.1.0

### Minor Changes

- [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349) Thanks [@spralle](https://github.com/spralle)! - Initial release of the Weaver configuration library. Provides a fully generic, consumer-declarable layered configuration system with deep merge semantics, scope hierarchies, schema validation, and composable extensions for auth, policy, secrets, and sessions.

- [#9](https://github.com/spralle/weaver/pull/9) [`4207041`](https://github.com/spralle/weaver/commit/42070418fc4636aa928d3e786fe10e5c7ebd1dcd) Thanks [@spralle](https://github.com/spralle)! - Restructure JSON Schema output from flat `x-weaver-*` keys to a single `x-weaver` object and emit all extension fields (sensitive, maxOverrideLayer, writeRestriction, sessionMode, expressionAllowed, instanceOverridable, viewConfig)

- [#20](https://github.com/spralle/weaver/pull/20) [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b) Thanks [@spralle](https://github.com/spralle)! - Redesign: replace tenant abstraction with generic scope model, implement nested config state with deep merge semantics, add batch writes (setMany, setNamespace, PATCH /v1/config), wildcard REST routing, provider lifecycle (flush/refresh/dirty), auto-flush on writes, and SSE streaming adapter.

### Patch Changes

- [#105](https://github.com/spralle/weaver/pull/105) [`a72884d`](https://github.com/spralle/weaver/commit/a72884d9f30d7d08f698af4ba56b2d3d324f875d) Thanks [@spralle](https://github.com/spralle)! - Add deep equality utility, transport middleware hooks, HTTP retry with backoff, and offline write queue

- [#101](https://github.com/spralle/weaver/pull/101) [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f) Thanks [@spralle](https://github.com/spralle)! - Add path traversal guard, regex caching, and ReDoS safety checks

- Updated dependencies [[`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349), [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b), [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5), [`af3178c`](https://github.com/spralle/weaver/commit/af3178cf65828a755d61e49f2a6ce87784124967)]:
  - @weaver-conf/config-types@0.1.0

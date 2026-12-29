# @weaver-conf/config-types

## 0.2.0-alpha.1

### Minor Changes

- [#185](https://github.com/surikaterna/weaver/pull/185) [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea) Thanks [@spralle](https://github.com/spralle)! - Connect canonical core publication, provider reload, explicit declared-writer flush,
  opt-in provider watch and revision-bounded host restart acknowledgement.

  Breaking: replace ConfigurationEffectiveChange/configurationEffectiveChangeSchema
  with ConfigurationReaderChange/configurationReaderChangeSchema. Subscribe with
  reader.onChange(relativeSegments, listener, options?) and narrow kind to effective,
  layer or invalidation. Selection and previousRevision are explicit; stale/schema
  invalidations carry no values. Root restartState/acknowledgeRestart are host-only.
  No transport feed, automatic replay, uncertainty recovery or process rollout is added.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d) Thanks [@spralle](https://github.com/spralle)! - Use lease-fenced expiry intents and an injected clock in the existing session domain.
  Session storage now uses canonical nested paths, detached values, and rejects inactive
  writes. Standalone activation rejects ignored elevated-auth fields and invalid durations.
  Consumers of flat dotted override records must use nested data. Configure one explicit
  session layer and host limits, mint explicit session permissions plus complete config
  grants, then use the host controller's `forSessions` lifecycle port. Data changes use
  the existing `forMutations().apply` with a session selector. Sessions are shared scoped
  ephemeral contributions; expiration and revocation publish queued fallback through
  the existing authority. Caller mode strings are not authority.

  Remove the unwired server `createSessionManager` and its types, the deprecated
  `SessionMode`/`GodModeSession` and schema aliases, and principal `session` claims.
  Migrate to the native session port; no compatibility facade or network route is added.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea) Thanks [@spralle](https://github.com/spralle)! - Add native contracts for ordered configuration mutation commands with explicit
  selectors, detached JSON values, per-command storage receipts, and rejected,
  partial, or unknown outcomes.

  Replace native root and identity-port `set`/`remove` and their write DTOs with
  `controller.forMutations(capability).apply(commands)`. Migrate single writes to
  one-command lists with explicit identity, namespace, layer and path. The shared
  FIFO validates every ordered prefix before effects, flushes each touched binding
  once, and publishes a known final/prefix generation. Uncertainty reconciles a whole
  observation without replay, remains fenced, and exposes no accepted revisions.
  Existing shared-authority HTTP PUT/DELETE responses now contain canonical receipts
  and commanded-identity revisions. Provider storage APIs and the legacy SDK protocol
  are distinct and unchanged.

  Share canonical declaration and policy evidence for explicitly permissive JSON
  descendants, preserving inherited restrictions. Move value-patch preparation to
  the service admission boundary and use canonical evidence for container inference;
  ambiguous missing containers are rejected rather than guessed. Preserve explicit
  null in dedicated patch admission.

  Authorize public aggregate queries with shared canonical branch evidence, retaining
  projection redaction and per-path host checks. Add the synchronous identity-port
  `validate(anchorPath)` query over the current raw engine snapshot, with subtree
  read authorization and sanitized native validation diagnostics.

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

- [#183](https://github.com/surikaterna/weaver/pull/183) [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2) Thanks [@spralle](https://github.com/spralle)! - Export `captureServiceData` for descriptor-based service contract admission. Pass ordinary own data: service schemas reject accessors and unexpected prototypes before domain parsing and return detached data rather than freezing caller-owned objects.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35) Thanks [@spralle](https://github.com/spralle)! - Resolve defaults declared at concrete registered properties before provider layers in authority-backed effective reads. Reads, snapshots, notifications and inspection now agree after removal, without storing defaults or reporting a fictitious provider. A value supplied solely by the schema has `effectiveSource: "schema"` and no `effectiveLayer`. Remove per-read fallbacks that only repeated the registered default. Raw layer reads remain unchanged.

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Add an optional trusted host composition argument, native authority DTO schemas,
  root-local opaque capabilities, and revocable public-leaf read request ports.
  Retain current identity snapshots behind one shared operation queue. Existing
  one-argument public reads remain unchanged. Explicit trusted writer bindings now
  enable governed public primitive/null leaf set/remove through the same root and
  request ports, with schema/policy admission, required flush, and coherent snapshot
  publication. Uncertain provider outcomes trigger one readback and a root-wide
  write fence; they do not imply rollback or durability. Add the shared canonical
  admission package subpath. Central server hosting remains separate.

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Add a provider-backed, read-only hydrated root and explicit factory binding contracts.
  The root awaits hydration, shares canonical registered public projection and engine
  provenance, and owns only explicitly transferred resources. Writes, reload and flush
  remain unavailable; scoped factories, sessions and governed authority are not included.

- [#182](https://github.com/surikaterna/weaver/pull/182) [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2) Thanks [@spralle](https://github.com/spralle)! - Add canonical hydrated service capability types and shape-only Zod schemas, literal path contracts, redaction-aware inspection and typed asynchronous write outcomes. Deprecate legacy service interfaces without removing or changing them. These additive pre-1 contracts do not implement service factories or authorize capabilities.

- [#185](https://github.com/surikaterna/weaver/pull/185) [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea) Thanks [@spralle](https://github.com/spralle)! - Own one live canonical registry per configuration root with explicit schema
  capabilities, metadata queries, and same-queue persistence-before-publication.

  Breaking: replace callable `host.registry` injection with detached persisted
  `initial` data and a memory/provider storage selection. Migrate hosts to
  `controller.forSchemas(token)` and explicit `schemaPermissions`, namespace and
  environment grants. Authorization callbacks must handle schema-read/schema-register
  variants. Uncertain schema persistence fences all payload access until recreation.

  Move the existing v1/v2 registry and graph codecs into the browser-safe
  `@weaver-conf/config-registry/persistence` export. Invalid public persistence data
  now raises sanitized `VALIDATION_ERROR`, not raw parser exceptions. Server bootstrap
  passes raw data to the owning root; the server's public options are unchanged.

### Patch Changes

- [#182](https://github.com/surikaterna/weaver/pull/182) [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39) Thanks [@spralle](https://github.com/spralle)! - Return false when error inspection fails and parse service data from captured descriptors without rereading caller properties.

- [#182](https://github.com/surikaterna/weaver/pull/182) [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb) Thanks [@spralle](https://github.com/spralle)! - Contain reflection failures during service data admission so `safeParse` reports invalid input instead of throwing.

## 0.2.0-alpha.0

### Minor Changes

- [#155](https://github.com/surikaterna/weaver/pull/155) [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f) Thanks [@spralle](https://github.com/spralle)! - Introduce canonical JSON Schema service and fragment registration contracts, address registry entries by canonical paths, and preserve schema requests directly across transport and server boundaries. Remove namespace-derived registration and its Zod-to-JSON-Schema conversion so the canonical request and response are the only registration transport contracts.

- [#172](https://github.com/surikaterna/weaver/pull/172) [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436) Thanks [@spralle](https://github.com/spralle)! - Add exact registered-schema identity listing and on-demand detail contracts for authenticated HTTP and trusted SCOMP peers. Keep bulk fetching available as deprecated compatibility for opted-in boot validation.

- [#158](https://github.com/surikaterna/weaver/pull/158) [`c95cc74`](https://github.com/surikaterna/weaver/commit/c95cc74934cb172da7bfe04de4bcaa7c02d02b49) Thanks [@spralle](https://github.com/spralle)! - Add runtime-validated REST and SCOMP contracts for registered writes and effective validation, including authorized canonical REST routes and accurate degraded-provider health.

- [#177](https://github.com/surikaterna/weaver/pull/177) [`33ce80b`](https://github.com/surikaterna/weaver/commit/33ce80b5f7f0405075a72e6cdc4c3b83b1163ce7) Thanks [@spralle](https://github.com/spralle)! - Require registered structural declarations for public configuration mutations and expose `SCHEMA_NOT_REGISTERED`, `WRITE_UNAVAILABLE` (proven unsent), and `WRITE_OUTCOME_UNKNOWN` (dispatch or receipt uncertain) as typed errors. Existing schemaless writes must register schemas before they can succeed. Persistent schema registries now accept only the omitted or exact `_weaver.registry.schemas` key; operators using a custom key must back up, inventory and migrate its metadata offline to that protected key before upgrading. Custom keys are rejected without moving or deleting stored data.

- [#160](https://github.com/surikaterna/weaver/pull/160) [`9501058`](https://github.com/surikaterna/weaver/commit/9501058744b84db85669e73dabe54125f20b00a8) Thanks [@spralle](https://github.com/spralle)! - Add typed schema operation audit events for REST and SCOMP registration, registered writes, and effective validation, and keep internal schema registry metadata out of public configuration reads.

- [#174](https://github.com/surikaterna/weaver/pull/174) [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5) Thanks [@spralle](https://github.com/spralle)! - Add opt-in bounded-count schema identity pages with configurable server maximum and local-revision cursors without changing legacy bulk/list APIs.

### Patch Changes

- [#165](https://github.com/surikaterna/weaver/pull/165) [`efb7660`](https://github.com/surikaterna/weaver/commit/efb766065b9a95fff271984030e79dbec90e8f60) Thanks [@spralle](https://github.com/spralle)! - Parse recursive configuration schemas as identity-aware graphs and persist registered schemas with a compact deterministic graph encoding.

- [#156](https://github.com/surikaterna/weaver/pull/156) [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2) Thanks [@spralle](https://github.com/spralle)! - Reject unsafe persisted paths and environments plus non-object schema roots before mutation, and expose an enforced runtime schema for lexically stable canonical path round trips.

## 0.1.2

### Patch Changes

- Dual export CJS and ESM.

## 0.1.1

### Patch Changes

- Add support for tenant layer keys

## 0.1.0

### Minor Changes

- [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349) Thanks [@spralle](https://github.com/spralle)! - Initial release of the Weaver configuration library. Provides a fully generic, consumer-declarable layered configuration system with deep merge semantics, scope hierarchies, schema validation, and composable extensions for auth, policy, secrets, and sessions.

- [#20](https://github.com/spralle/weaver/pull/20) [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b) Thanks [@spralle](https://github.com/spralle)! - Redesign: replace tenant abstraction with generic scope model, implement nested config state with deep merge semantics, add batch writes (setMany, setNamespace, PATCH /v1/config), wildcard REST routing, provider lifecycle (flush/refresh/dirty), auto-flush on writes, and SSE streaming adapter.

- [#102](https://github.com/spralle/weaver/pull/102) [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5) Thanks [@spralle](https://github.com/spralle)! - Add Result<T,E> discriminated union type for fallible operations. Adopt Result pattern in secret-resolution-service and fs-provider. Add typed TransportError events to HTTP transport via onError callback.

- [#6](https://github.com/spralle/weaver/pull/6) [`af3178c`](https://github.com/spralle/weaver/commit/af3178cf65828a755d61e49f2a6ce87784124967) Thanks [@spralle](https://github.com/spralle)! - Add pluggable scope resolution cache for efficient batch getForScope() calls.
  New ScopeResolutionCache interface, built-in LRU implementation via createScopeResolutionCache(),
  and opt-in scopeCache option on ConfigurationServiceOptions.

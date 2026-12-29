# @weaver-conf/config-service

## 0.1.0-alpha.0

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

- [#185](https://github.com/surikaterna/weaver/pull/185) [`df37cc5`](https://github.com/surikaterna/weaver/commit/df37cc506bb454669c2219600537ef8f237f3388) Thanks [@spralle](https://github.com/spralle)! - Breaking: snapshot transports no longer acknowledge `set`, `setMany`, or `remove`. For a static display keep `createLocalTransport({ snapshot })`; writes now return `WRITE_UNAVAILABLE`. For live embedded use, bind an issued reader with `createBoundClient` from `weaver-client/bound`. Pass the host-issued writer explicitly to submit relative edits and batches to the existing mutation authority. `config-service/local` composes a single fixed provider read-only by default; `storage-providers/memory` needs no Node backend. Keep the full service factory for multiple layers, sessions, custom policy or provider ownership.

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Add a provider-backed, read-only hydrated root and explicit factory binding contracts.
  The root awaits hydration, shares canonical registered public projection and engine
  provenance, and owns only explicitly transferred resources. Writes, reload and flush
  remain unavailable; scoped factories, sessions and governed authority are not included.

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

- [#184](https://github.com/surikaterna/weaver/pull/184) [`2f22d93`](https://github.com/surikaterna/weaver/commit/2f22d93113635f7ee61ea0dc52300a23f90a24cc) Thanks [@spralle](https://github.com/spralle)! - Prevent authority hooks from waiting for their own queue, expose the browser hook as native ESM for unbundled development servers, select a namespace with preparation and operation layer coverage, and serialize authority parser failures without an automatic ETag. Legacy HTTP handling is unchanged.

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

- Updated dependencies [[`90356cc`](https://github.com/surikaterna/weaver/commit/90356cc5a3336db1bf1cc3a70891d951858ba7dc), [`06739b2`](https://github.com/surikaterna/weaver/commit/06739b26b07e88f212ccc5677fee4db3c1bcb8b7), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`325163a`](https://github.com/surikaterna/weaver/commit/325163a39cd9b4780b80f711ffcfda737f1533f3), [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2), [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39), [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2), [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55), [`c69e401`](https://github.com/surikaterna/weaver/commit/c69e401081d52d7f509c0031a66b29aa2137bbd2), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`62e70b4`](https://github.com/surikaterna/weaver/commit/62e70b4621fe47afabf841021b402180ac30638d), [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6), [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb), [`aed81e4`](https://github.com/surikaterna/weaver/commit/aed81e4e43b912b94457ee0329aea72ac5cd184c), [`f85a1a2`](https://github.com/surikaterna/weaver/commit/f85a1a28bc75b6399dd4aa182dcfbda5b6214798), [`e32e376`](https://github.com/surikaterna/weaver/commit/e32e376318fa27808d2e033c36e4641c2ab37c3d), [`2c7d7fd`](https://github.com/surikaterna/weaver/commit/2c7d7fdb1aee28c01e4c13841a6eb9f1c322f6b2)]:
  - @weaver-conf/config-policy@0.2.0-alpha.1
  - @weaver-conf/config-engine@0.2.0-alpha.1
  - @weaver-conf/config-types@0.2.0-alpha.1
  - @weaver-conf/config-sessions@0.2.0-alpha.1
  - @weaver-conf/config-registry@0.1.0-alpha.0
  - @weaver-conf/config-auth@0.2.0-alpha.1

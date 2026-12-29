# @weaver-conf/weaver-server

## 0.2.0-alpha.1

### Minor Changes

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

- [#183](https://github.com/surikaterna/weaver/pull/183) [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55) Thanks [@spralle](https://github.com/spralle)! - Add canonical immutable resolution snapshots with operation-derived nested provenance and per-path ceilings. Opaque custom merges remain supported by legacy resolution but are rejected by governed snapshots before callback execution.

  Breaking for preview consumers: remove `trustedEmergency` from layer data. Use host-authorized sessions instead; ordinary snapshot input cannot bypass ceilings. Native path and snapshot schemas report admission failures as Zod issues. Server patch preparation and effective validation refresh the registered schema after awaited retrieval.

  Use iterative context-aware traversal and compact private provenance rather than expanding shared DAGs into leaf-path traces. The new snapshot API exposes only frozen entries/raw layers: retain the exact engine-issued object for inspection. Parsed, cloned or JSON-roundtripped data DTOs are not inspect handles and reject with VALIDATION_ERROR before field reads. Remove the unmerged expanded trace field and trace-only type/schema exports; no consumer provenance import API is provided.

  Preserve reserved own data keys safely through descriptor copying, schema parsing and merging without granting reserved-path access. Inspection ignores inherited properties and validates forged snapshot descriptors without executing getters. Correct the private legacy ceiling helper to retain its original custom merge callbacks during filtering; it remains unexported.

  Server inspection now returns the merged effective object rather than the last partial layer object. Composite objects with multiple surviving provider origins have no single effectiveLayer; consumers must use the contribution breakdown instead of assuming a highest-layer winner. Primitive, null and atomic array winners remain exact. Existing server state grouping, scope order and protected projection are preserved.

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Add opt-in programmatic shared-authority hosting with explicit host policy and real JWT authentication, persisted canonical registry bootstrap, and registered public primitive/null GET/inspect/PUT/DELETE operations. The legacy server remains the default. Authority mode has a distinct canonical inspection/write-result wire contract and does not yet support the current SDK's list/SSE startup, live registry administration, sessions or aggregate operations; use the documented raw HTTP subset rather than switching an existing SDK deployment unchanged.

  Await actual in-flight authority settlement before releasing server-owned providers, preserve known committed and unknown write outcomes, and reject Express listen callback errors instead of falsely reporting readiness on bind failure. Route CommonJS consumers to the existing CommonJS declarations. This minor includes the backward-compatible listen-error correction tracked as weaver-pfq5; no separate duplicate patch changeset is needed.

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

- [#182](https://github.com/surikaterna/weaver/pull/182) [`636272f`](https://github.com/surikaterna/weaver/commit/636272fec74511f7eacac9788f85479eebaf355d) Thanks [@spralle](https://github.com/spralle)! - Restore exhaustive generic HTTP status mapping for the shared hydrated error codes: DISPOSED maps to 410 and WRITE_ERROR to 500. Preserve all existing mappings and the legacy REST write-code allowlist and fallback behavior; no facade routes or runtime authority are introduced.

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

- [#182](https://github.com/surikaterna/weaver/pull/182) [`62e70b4`](https://github.com/surikaterna/weaver/commit/62e70b4621fe47afabf841021b402180ac30638d) Thanks [@spralle](https://github.com/spralle)! - Extract the canonical schema registration and detached read authority into a browser-safe package so portable hosts and server adapters share one parser, evaluator and identity index. Preserve server persistence, binding and strict write admission; use the same instance-bound cursor format with Web Crypto entropy.

- [#183](https://github.com/surikaterna/weaver/pull/183) [`a2bc4f8`](https://github.com/surikaterna/weaver/commit/a2bc4f852085869dd4f7375decaf3763b6a8caa7) Thanks [@spralle](https://github.com/spralle)! - Admit raw registered schema descriptors at object-write, patch-write and effective-validation boundaries before semantic preparation or retrieval. Recheck current schemas after awaited reads, including absent returned values, and refresh the call-local patch session when the schema reference changes. Own accessor hazards reject with static typed schema errors without invoking getters; legitimate plain schema mutations and borrower identities are preserved. This keeps caller-data safety at the facade boundary while the pure engine remains a trusted-schema validator, not an executable-code sandbox.

- [#183](https://github.com/surikaterna/weaver/pull/183) [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6) Thanks [@spralle](https://github.com/spralle)! - Add descriptor-safe contextual data projection and a public-only registered read boundary over canonical schemas and issued resolution snapshots. Delegate the server's existing protected-path and mount filtering to shared engine helpers without introducing a registered-read gate into legacy server reads.

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Bundle the used portions of the existing locked `@scompr/core` dependency into both ESM and CommonJS builds so synchronous CommonJS consumers no longer enter its broken external require artifact. Preserve runtime entry points, declarations and dependency versions. Include the complete upstream MIT attribution in each published package. This is a packaging correction, not authority-mode SCOMP support or a new wire protocol.

- [#184](https://github.com/surikaterna/weaver/pull/184) [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4) Thanks [@spralle](https://github.com/spralle)! - Delegate canonical configuration mutation admission to the shared
  `@weaver-conf/config-service/admission` implementation. Legacy server batch,
  dedicated mutation, validation and transport behavior are unchanged. This does
  not enable the separately planned central authority hosting mode.

- [#182](https://github.com/surikaterna/weaver/pull/182) [`aed81e4`](https://github.com/surikaterna/weaver/commit/aed81e4e43b912b94457ee0329aea72ac5cd184c) Thanks [@spralle](https://github.com/spralle)! - Expose the existing structural operation-support check from the portable canonical registry so consumers and server admission use one implementation and the same engine validator. Server behavior is unchanged.

- Updated dependencies [[`2f22d93`](https://github.com/surikaterna/weaver/commit/2f22d93113635f7ee61ea0dc52300a23f90a24cc), [`06739b2`](https://github.com/surikaterna/weaver/commit/06739b26b07e88f212ccc5677fee4db3c1bcb8b7), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`325163a`](https://github.com/surikaterna/weaver/commit/325163a39cd9b4780b80f711ffcfda737f1533f3), [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2), [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39), [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df37cc5`](https://github.com/surikaterna/weaver/commit/df37cc506bb454669c2219600537ef8f237f3388), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2), [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55), [`c69e401`](https://github.com/surikaterna/weaver/commit/c69e401081d52d7f509c0031a66b29aa2137bbd2), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`62e70b4`](https://github.com/surikaterna/weaver/commit/62e70b4621fe47afabf841021b402180ac30638d), [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6), [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`aed81e4`](https://github.com/surikaterna/weaver/commit/aed81e4e43b912b94457ee0329aea72ac5cd184c), [`f85a1a2`](https://github.com/surikaterna/weaver/commit/f85a1a28bc75b6399dd4aa182dcfbda5b6214798), [`e32e376`](https://github.com/surikaterna/weaver/commit/e32e376318fa27808d2e033c36e4641c2ab37c3d), [`2c7d7fd`](https://github.com/surikaterna/weaver/commit/2c7d7fdb1aee28c01e4c13841a6eb9f1c322f6b2)]:
  - @weaver-conf/config-service@0.1.0-alpha.0
  - @weaver-conf/config-engine@0.2.0-alpha.1
  - @weaver-conf/config-types@0.2.0-alpha.1
  - @weaver-conf/config-registry@0.1.0-alpha.0
  - @weaver-conf/storage-providers@0.2.0-alpha.1
  - @weaver-conf/config-auth@0.2.0-alpha.1
  - @weaver-conf/transport-scomp@0.2.0-alpha.1
  - @weaver-conf/config-runtime@0.1.3-alpha.1

## 0.2.0-alpha.0

### Minor Changes

- [#157](https://github.com/surikaterna/weaver/pull/157) [`c092133`](https://github.com/surikaterna/weaver/commit/c0921332fdb46a25e4c6395ca658b4776b3a6c40) Thanks [@spralle](https://github.com/spralle)! - Add schema validation primitives and dedicated registered-configuration write and validation APIs.

- [#163](https://github.com/surikaterna/weaver/pull/163) [`de46525`](https://github.com/surikaterna/weaver/commit/de465259b1581903ddf02e82c05192e01218c1fd) Thanks [@spralle](https://github.com/spralle)! - Support `anyOf`, `oneOf`, `allOf`, and `not` in configuration validation and registered schema patch writes.

- [#155](https://github.com/surikaterna/weaver/pull/155) [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f) Thanks [@spralle](https://github.com/spralle)! - Introduce canonical JSON Schema service and fragment registration contracts, address registry entries by canonical paths, and preserve schema requests directly across transport and server boundaries. Remove namespace-derived registration and its Zod-to-JSON-Schema conversion so the canonical request and response are the only registration transport contracts.

- [#172](https://github.com/surikaterna/weaver/pull/172) [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436) Thanks [@spralle](https://github.com/spralle)! - Add exact registered-schema identity listing and on-demand detail contracts for authenticated HTTP and trusted SCOMP peers. Keep bulk fetching available as deprecated compatibility for opted-in boot validation.

- [#158](https://github.com/surikaterna/weaver/pull/158) [`c95cc74`](https://github.com/surikaterna/weaver/commit/c95cc74934cb172da7bfe04de4bcaa7c02d02b49) Thanks [@spralle](https://github.com/spralle)! - Add runtime-validated REST and SCOMP contracts for registered writes and effective validation, including authorized canonical REST routes and accurate degraded-provider health.

- [#177](https://github.com/surikaterna/weaver/pull/177) [`33ce80b`](https://github.com/surikaterna/weaver/commit/33ce80b5f7f0405075a72e6cdc4c3b83b1163ce7) Thanks [@spralle](https://github.com/spralle)! - Require registered structural declarations for public configuration mutations and expose `SCHEMA_NOT_REGISTERED`, `WRITE_UNAVAILABLE` (proven unsent), and `WRITE_OUTCOME_UNKNOWN` (dispatch or receipt uncertain) as typed errors. Existing schemaless writes must register schemas before they can succeed. Persistent schema registries now accept only the omitted or exact `_weaver.registry.schemas` key; operators using a custom key must back up, inventory and migrate its metadata offline to that protected key before upgrading. Custom keys are rejected without moving or deleting stored data.

- [#160](https://github.com/surikaterna/weaver/pull/160) [`9501058`](https://github.com/surikaterna/weaver/commit/9501058744b84db85669e73dabe54125f20b00a8) Thanks [@spralle](https://github.com/spralle)! - Add typed schema operation audit events for REST and SCOMP registration, registered writes, and effective validation, and keep internal schema registry metadata out of public configuration reads.

- [#174](https://github.com/surikaterna/weaver/pull/174) [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5) Thanks [@spralle](https://github.com/spralle)! - Add opt-in bounded-count schema identity pages with configurable server maximum and local-revision cursors without changing legacy bulk/list APIs.

### Patch Changes

- [#169](https://github.com/surikaterna/weaver/pull/169) [`a2b33b0`](https://github.com/surikaterna/weaver/commit/a2b33b041d54d04228051e453bb07287d99efb30) Thanks [@spralle](https://github.com/spralle)! - Preserve completed schema operation results when audit recording fails, while keeping sink failures isolated and diagnostics sanitized.

- [#173](https://github.com/surikaterna/weaver/pull/173) [`ff20c4c`](https://github.com/surikaterna/weaver/commit/ff20c4cb4cdb3d1bbda51b10ca0fea901c53c0c1) Thanks [@spralle](https://github.com/spralle)! - Preserve distinct schema and slot registrations whose path/environment pairs used to collide, and fail ambiguous legacy bulk projection instead of overwriting entries.

- [#167](https://github.com/surikaterna/weaver/pull/167) [`139b311`](https://github.com/surikaterna/weaver/commit/139b3113436f7b7ccaa0513563f04ac2f7e27de1) Thanks [@spralle](https://github.com/spralle)! - Safely reuse unchanged call-local schema preparation across registered patch validation stages.

- [#166](https://github.com/surikaterna/weaver/pull/166) [`a16d5a6`](https://github.com/surikaterna/weaver/commit/a16d5a62915663a361001ca1f70bb2b4fd2fccc4) Thanks [@spralle](https://github.com/spralle)! - Remove fixed composition-validation overhead from ordinary configuration checks while preserving composition and graph-safety semantics. Bump the server so its workspace dependency delivers the config-engine runtime fix to server consumers.

- [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff) Thanks [@kennyek](https://github.com/kennyek)! - Update development types to Node.js 26.

- [#165](https://github.com/surikaterna/weaver/pull/165) [`efb7660`](https://github.com/surikaterna/weaver/commit/efb766065b9a95fff271984030e79dbec90e8f60) Thanks [@spralle](https://github.com/spralle)! - Parse recursive configuration schemas as identity-aware graphs and persist registered schemas with a compact deterministic graph encoding.

- [#168](https://github.com/surikaterna/weaver/pull/168) [`7b1f1cb`](https://github.com/surikaterna/weaver/commit/7b1f1cb921b626705e6abe046fd269b2ca5688d2) Thanks [@spralle](https://github.com/spralle)! - Return revision-safe REST envelopes for pre-routing invalid request targets and JWT failures, so strict clients can map 400/401 errors without exposing protected state.

- [#156](https://github.com/surikaterna/weaver/pull/156) [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2) Thanks [@spralle](https://github.com/spralle)! - Reject unsafe persisted paths and environments plus non-object schema roots before mutation, and expose an enforced runtime schema for lexically stable canonical path round trips.

- [#177](https://github.com/surikaterna/weaver/pull/177) [`779bca1`](https://github.com/surikaterna/weaver/commit/779bca151e39c42a2635449bf15d7c622be827ea) Thanks [@spralle](https://github.com/spralle)! - Prevent multiple schema registries from binding to one config service and require verified persistence before exposing a hydrated registry. Generic writes retain their existing behavior until the schema-required cutover.

- Updated dependencies [[`c092133`](https://github.com/surikaterna/weaver/commit/c0921332fdb46a25e4c6395ca658b4776b3a6c40), [`de46525`](https://github.com/surikaterna/weaver/commit/de465259b1581903ddf02e82c05192e01218c1fd), [`139b311`](https://github.com/surikaterna/weaver/commit/139b3113436f7b7ccaa0513563f04ac2f7e27de1), [`4081689`](https://github.com/surikaterna/weaver/commit/4081689aaa06236e354cf62ec56ef7ccaede370f), [`fcf5f23`](https://github.com/surikaterna/weaver/commit/fcf5f23ab9dfe601bf9b0ad1599e2cfe1da35436), [`a16d5a6`](https://github.com/surikaterna/weaver/commit/a16d5a62915663a361001ca1f70bb2b4fd2fccc4), [`dc99c56`](https://github.com/surikaterna/weaver/commit/dc99c56222bdd67ebe7f3409ad5057db3926a9ff), [`efb7660`](https://github.com/surikaterna/weaver/commit/efb766065b9a95fff271984030e79dbec90e8f60), [`c95cc74`](https://github.com/surikaterna/weaver/commit/c95cc74934cb172da7bfe04de4bcaa7c02d02b49), [`33ce80b`](https://github.com/surikaterna/weaver/commit/33ce80b5f7f0405075a72e6cdc4c3b83b1163ce7), [`b894b26`](https://github.com/surikaterna/weaver/commit/b894b26bada468e3ca74ae91e8ac3459d209d2e2), [`9501058`](https://github.com/surikaterna/weaver/commit/9501058744b84db85669e73dabe54125f20b00a8), [`52f3786`](https://github.com/surikaterna/weaver/commit/52f3786b6e8ffa8e0cb2ad46ce726cb9a38b73b5)]:
  - @weaver-conf/config-engine@0.2.0-alpha.0
  - @weaver-conf/config-types@0.2.0-alpha.0
  - @weaver-conf/transport-scomp@0.2.0-alpha.0
  - @weaver-conf/storage-providers@0.1.3-alpha.0
  - @weaver-conf/config-runtime@0.1.3-alpha.0
  - @weaver-conf/config-auth@0.1.3-alpha.0

## 0.1.4

### Patch Changes

- Dual export CJS and ESM.

- Updated dependencies []:
  - @weaver-conf/storage-providers@0.1.2
  - @weaver-conf/transport-scomp@0.1.2
  - @weaver-conf/config-runtime@0.1.2
  - @weaver-conf/config-engine@0.1.2
  - @weaver-conf/config-types@0.1.2
  - @weaver-conf/config-auth@0.1.2

## 0.1.3

### Patch Changes

- Add CORS headers to /v1/events responses.

## 0.1.2

### Patch Changes

- Add support for tenant layer keys

- Updated dependencies []:
  - @weaver-conf/storage-providers@0.1.1
  - @weaver-conf/config-types@0.1.1
  - @weaver-conf/config-auth@0.1.1
  - @weaver-conf/config-engine@0.1.1
  - @weaver-conf/config-runtime@0.1.1
  - @weaver-conf/transport-scomp@0.1.1

## 0.1.1

### Patch Changes

- Fix CORS handling in weaver-server.

## 0.1.0

### Minor Changes

- [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349) Thanks [@spralle](https://github.com/spralle)! - Initial release of the Weaver configuration library. Provides a fully generic, consumer-declarable layered configuration system with deep merge semantics, scope hierarchies, schema validation, and composable extensions for auth, policy, secrets, and sessions.

- [#20](https://github.com/spralle/weaver/pull/20) [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b) Thanks [@spralle](https://github.com/spralle)! - Redesign: replace tenant abstraction with generic scope model, implement nested config state with deep merge semantics, add batch writes (setMany, setNamespace, PATCH /v1/config), wildcard REST routing, provider lifecycle (flush/refresh/dirty), auto-flush on writes, and SSE streaming adapter.

- [#21](https://github.com/spralle/weaver/pull/21) [`d81bb9f`](https://github.com/spralle/weaver/commit/d81bb9f73aeaa091c763ae80364610d615ad37ea) Thanks [@spralle](https://github.com/spralle)! - Wire server entry point with REST/SSE adapters, add Zod request validation, implement Git revert rollback, and build HTTP+SSE transport for weaver-client.

### Patch Changes

- [#39](https://github.com/spralle/weaver/pull/39) [`3c0b9df`](https://github.com/spralle/weaver/commit/3c0b9df2d4594e15c9ee872d1fe2ff38fe549bfe) Thanks [@spralle](https://github.com/spralle)! - Extract storage providers into dedicated @weaver-conf/storage-providers package (SRP)

- [#101](https://github.com/spralle/weaver/pull/101) [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f) Thanks [@spralle](https://github.com/spralle)! - Add path traversal guard, regex caching, and ReDoS safety checks

- Updated dependencies [[`3c0b9df`](https://github.com/spralle/weaver/commit/3c0b9df2d4594e15c9ee872d1fe2ff38fe549bfe), [`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349), [`4207041`](https://github.com/spralle/weaver/commit/42070418fc4636aa928d3e786fe10e5c7ebd1dcd), [`a72884d`](https://github.com/spralle/weaver/commit/a72884d9f30d7d08f698af4ba56b2d3d324f875d), [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b), [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5), [`af3178c`](https://github.com/spralle/weaver/commit/af3178cf65828a755d61e49f2a6ce87784124967), [`6799071`](https://github.com/spralle/weaver/commit/6799071dd7fbb40c6d6247694bfa63713d8b029f)]:
  - @weaver-conf/storage-providers@0.1.0
  - @weaver-conf/config-types@0.1.0
  - @weaver-conf/config-engine@0.1.0
  - @weaver-conf/config-auth@0.0.1

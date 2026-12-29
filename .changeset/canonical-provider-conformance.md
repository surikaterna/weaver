---
"@weaver-conf/config-engine": patch
"@weaver-conf/config-service": patch
"@weaver-conf/weaver-server": patch
"@weaver-conf/storage-providers": minor
"@weaver-conf/storage-provider-local-storage": minor
"@weaver-conf/storage-provider-static-json": minor
---

Conform provider snapshots and persistence to nested configuration entries.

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

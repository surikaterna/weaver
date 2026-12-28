---
"@weaver-conf/config-service": minor
"@weaver-conf/weaver-client": minor
"@weaver-conf/storage-providers": minor
---

Breaking: snapshot transports no longer acknowledge `set`, `setMany`, or `remove`. For a static display keep `createLocalTransport({ snapshot })`; writes now return `WRITE_UNAVAILABLE`. For live embedded use, bind an issued reader with `createBoundClient` from `weaver-client/bound`. Pass the host-issued writer explicitly to submit relative edits and batches to the existing mutation authority. `config-service/local` composes a single fixed provider read-only by default; `storage-providers/memory` needs no Node backend. Keep the full service factory for multiple layers, sessions, custom policy or provider ownership.

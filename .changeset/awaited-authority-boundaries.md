---
"@weaver-conf/config-service": patch
"@weaver-conf/weaver-server": patch
---

Prevent authority hooks from waiting for their own queue, expose the browser hook as native ESM for unbundled development servers, select an operation-appropriate namespace, and serialize authority parser failures without an automatic ETag. Legacy HTTP handling is unchanged.

---
"@weaver-conf/config-engine": minor
"@weaver-conf/config-types": minor
"@weaver-conf/config-registry": minor
"@weaver-conf/config-service": minor
---

Resolve defaults declared at concrete registered properties before provider layers in authority-backed effective reads. Reads, snapshots, notifications and inspection now agree after removal, without storing defaults or reporting a fictitious provider. A value supplied solely by the schema has `effectiveSource: "schema"` and no `effectiveLayer`. Remove per-read fallbacks that only repeated the registered default. Raw layer reads remain unchanged.

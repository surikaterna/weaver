# A display preference, powered by Weaver

The display ships with the theme `system`, but the preferences file says `light`.
What does a viewer see after an editor selects `dark`, after restarting the app,
and after removing the override?

From the **Weaver repository root** (Node 26, pnpm 11.13.0):

```sh
pnpm install --frozen-lockfile
pnpm example:embedded-client
```

The command builds the public packages, packs them from this checkout, then runs
the demo and its acceptance test in a temporary directory outside the workspace.
It overrides the example's Weaver dependencies (including transitive packages)
with those tarballs; no published candidate versions or workspace links are
needed. Installation may access the registry for third-party dependencies.
The demo opens no ports and cleans up its temporary preferences file.

| Action | Result |
|---|---|
| Start | The SDK shows `light`; Weaver identifies `preferences` as the winning layer. |
| Editor selects `dark` | One change notification, and the JSON file contains `dark`. |
| Viewer tries to change it back | Weaver rejects the write with `FORBIDDEN`. |
| Reopen the core using the same file | The display still reads `dark`. |
| Remove the preference | The display reads `system`; provenance switches to `defaults`. |

[`host.mjs`](host.mjs) configures the embedded authority, its static and filesystem
providers, and two local grants. These stand in for identities supplied by a
trusted host; the example is not an authentication service. The core owns policy,
persistence, notifications, and layer resolution.

[`display.mjs`](display.mjs) hands the viewer's projected value and revision to
the client SDK's local transport. The SDK reads `namespace("display").get("theme")`
to render a card. This is a point-in-time view, **not** live SDK synchronization
or a remote write path. [`demo.mjs`](demo.mjs) drives the interaction;
[`test/display.test.mjs`](test/display.test.mjs) also checks that denied and
schema-invalid writes leave the data, revision, and notifications unchanged.

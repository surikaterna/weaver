# @weaver-conf/config-sessions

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

### Patch Changes

- Updated dependencies [[`06739b2`](https://github.com/surikaterna/weaver/commit/06739b26b07e88f212ccc5677fee4db3c1bcb8b7), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`18b7bb6`](https://github.com/surikaterna/weaver/commit/18b7bb6796936685f8c686ebd73d10be7984367d), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`325163a`](https://github.com/surikaterna/weaver/commit/325163a39cd9b4780b80f711ffcfda737f1533f3), [`29bef8a`](https://github.com/surikaterna/weaver/commit/29bef8aef537866af2c613029ed14ffbda72101c), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`34410f2`](https://github.com/surikaterna/weaver/commit/34410f2121297ca13f39c2c0220fc2466835adf2), [`209833f`](https://github.com/surikaterna/weaver/commit/209833f04acd6104fd6939f69cfb6b08ed011a39), [`e2eaf84`](https://github.com/surikaterna/weaver/commit/e2eaf842c0f3c7a6e595a902986c87f2eb7f7f35), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`df7fe52`](https://github.com/surikaterna/weaver/commit/df7fe52508accacaa4996fb2af0d30efce49cda4), [`faf3c64`](https://github.com/surikaterna/weaver/commit/faf3c64982b51616a9fe982f4789b1071834e4b2), [`5b18183`](https://github.com/surikaterna/weaver/commit/5b1818312aadd58504f1e207d5aefca7da778b55), [`c69e401`](https://github.com/surikaterna/weaver/commit/c69e401081d52d7f509c0031a66b29aa2137bbd2), [`bdce6be`](https://github.com/surikaterna/weaver/commit/bdce6be98127a3cbec946ffd5327b5971354caea), [`be94dad`](https://github.com/surikaterna/weaver/commit/be94dad17c0d85355402d649fce84211561bd1a6), [`ecc40cf`](https://github.com/surikaterna/weaver/commit/ecc40cfd3037add288b63fc33322b719597e1feb), [`2c7d7fd`](https://github.com/surikaterna/weaver/commit/2c7d7fdb1aee28c01e4c13841a6eb9f1c322f6b2)]:
  - @weaver-conf/config-engine@0.2.0-alpha.1
  - @weaver-conf/config-types@0.2.0-alpha.1

## 0.1.3-alpha.0

### Patch Changes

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

### Patch Changes

- Updated dependencies [[`0f352bc`](https://github.com/spralle/weaver/commit/0f352bc0dbd3c7f8eda9cd5854224bc681236349), [`c650157`](https://github.com/spralle/weaver/commit/c6501578df1f59960c2259b0e19f904a3b284b6b), [`308bf19`](https://github.com/spralle/weaver/commit/308bf190e26c9b0586b419b74aa3bab200898de5), [`af3178c`](https://github.com/spralle/weaver/commit/af3178cf65828a755d61e49f2a6ce87784124967)]:
  - @weaver-conf/config-types@0.1.0

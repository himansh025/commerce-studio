# Verification requirements

| Level | Required coverage |
|---|---|
| Unit / property | Every setting type, registered preset, migration, tree operation, cycle, lock, depth, compatibility, responsive override and idempotency behavior. Generate trees to prove failed moves preserve identity/order and successful inverse returns prior tree. |
| Integration | CAS concurrent saves, transaction failure mid-publish, same-tenant rollback, worker dedupe, asset lifecycle, adapter fixtures, membership revocation and signed preview restrictions. |
| E2E | Create page, insert hero, nested pointer/keyboard moves, invalid drop, mobile settings, undo/redo, save/reload, publish/rollback and cross-browser parity. |
| Visual / accessibility | 320/390/768/1440 px, Chromium/Firefox/WebKit, RTL, 200% zoom, reduced motion, axe and manual AT; fixtures have fixed fonts/assets. |
| Operations | Backup restore to staging, rollback under load, failed CDN invalidation and recovery, sample traces and configured alerts. |

Run all changed-contract suites in CI and gate promotion on no unresolved critical accessibility/security violations. Compare normalized storefront markup and layout captures with preview excluding preview instrumentation. Require no horizontal overflow for every first-party preset at target widths. Store experimental performance evidence with fixture and environment configuration.

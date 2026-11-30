# Clarity 2.0.1 release notes

## Technical identity

Clarity uses `bcgov-clarity` for block/pattern namespaces, translations, asset handles, categories and editor registration identifiers; `bcgov_clarity_` for PHP functions/theme hooks; and `bcgovClarity` for JavaScript globals. The public theme name and PSW editor labels stay the same.

## Administrator migration

**Appearance → Clarity update** provides a read-only scan, a review step, batched conversion and conditional restore. Administrators can update saved identifiers without WP-CLI or database access. Each conversion saves a private original-content copy before a conditional write. Changed, locked, oversized or inaccessible records are skipped. Dates and publishing states are preserved.

Compatibility handling normalizes old names in supported render, editor REST and native-save paths during the transition, and bridges existing companion filter consumers. Old block types are not separately registered. Private workflow snapshots and approval evidence are left untouched. Plugin-specific paths and integrations still require installed testing.

See `docs/identifiers.md` for the browser workflow, scope, limits and rollback. Keep the installed directory during an in-place update. Page-setting keys, audience taxonomies, template assignments, component styling and companion-plugin APIs retain their established contracts.

## Source baseline

The namespace update is based on `bcgov/clarity-wp-theme` main at `75fc624e409f37a830a795dfa56b55b77d09f049` (version 1.19.0). This release adds administrator migration and compatibility handling to version 2.0.0. Upstream asset licences and source records remain unchanged.

## Verification

The migration is tested in disposable WordPress Playground installations with SQLite. Checks cover source normalization, actual rendering and core editor REST reads, native saves from old content, read-only scans, backup integrity, metadata/date/state preservation, skipped concurrent edits and locks, conditional restores, batch locking and protected AJAX operations. Detailed results are in `docs/identifier-migration-testing.md`.

Hosting/MySQL configuration, page/CDN cache purges and end-to-end behaviour of the site's actual companion plugins remain staging checks. Private plugin tables and approvals are not migrated by this tool.

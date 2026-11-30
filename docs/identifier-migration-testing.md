# Identifier migration verification

## Automated WordPress checks

The migration was exercised in fresh, disposable WordPress Playground installations using SQLite:

| WordPress | PHP | Result |
| --- | --- | --- |
| 6.6.12 | 7.4.33 | 63 assertions passed |
| 7.1.5 | 8.3.36 | 63 assertions passed |

Each profile parses all 79 theme PHP files and tests:

- Idempotent technical-token conversion, including escaped JSON names and generated block classes
- Preservation of ordinary prose, original content, metadata, template assignments, authors, dates and publishing states
- Actual rendering of old static and dynamic blocks, heading/pattern expansion and managed-table publication checks
- Core editor REST responses that supply matching block names and HTML without changing the saved source
- Native post-save normalization and the legacy companion-filter bridge
- Read-only scanning of the supported record types, with opaque plugin post types and their revisions excluded
- Explicit page-editor post-type integration; private workflow snapshots and approval evidence remain untouched
- Private non-autoloaded backups, backup integrity, safe recovery from interrupted writes and refusal to write after a backup failure
- Skipped concurrent edits, editor locks, oversized records, the plan limit, compare-and-swap failures and a site-wide batch lock
- Conditional restore that preserves later edits
- Administrator capability and nonce enforcement, stale plans, preview acknowledgement and complete AJAX batch transitions

All 12 JavaScript files pass Node syntax checks. Earlier namespace checks verified the 27 matching client/server block registrations, 66 patterns, asset dependencies and unchanged pattern markup/CSS declarations apart from identifiers.

## Administrator interface checks

A DOM test used the actual served administration page, WordPress login, theme script and authenticated HTTP/AJAX requests on WordPress 7.1.5/PHP 8.3.36. It completed this flow:

1. Apply is disabled before scanning.
2. Scan shows both seeded affected records without converting them.
3. Apply remains disabled until the review acknowledgement is selected.
4. Convert finishes; a new scan reports zero affected records.
5. Restore preview finds the two copies; restore succeeds.
6. A new scan finds the original identifiers again.
7. Focus moves to the results heading after a completed preview.

The DOM test does not establish visual layout, keyboard or assistive-technology conformance. Full browser visual testing was not completed in this environment.

## Checks on the development site

After deployment, an administrator should:

1. Open Appearance → Clarity update, scan and review the listed record types.
2. Convert a representative development dataset and review every skipped-item message.
3. Use the site's available cache controls; have the hosting maintainer purge inaccessible page/CDN caches.
4. Open, save and reopen pages containing tabs, steps, icons, agendas and navigation. Verify native block validation and undo behaviour.
5. Check customized templates, header/footer parts, Global Styles, mobile widths, keyboard focus and screen-reader announcements.
6. Exercise the installed companion workflow's drafting, preview, review and publication paths. Direct plugin storage or custom editor endpoints need their own adapter if they bypass the supported paths.
7. On disposable content, verify conditional restore and preservation of a later edit. Coordinate a file rollback with a content restore if reverting versions.

MySQL/MariaDB, host-specific caching, installed companion-plugin implementations and external code/stylesheets were not tested by the disposable Playground checks. Do not treat the migration copies as a complete site backup.

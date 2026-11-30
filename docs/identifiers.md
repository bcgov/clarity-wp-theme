# Clarity identifiers

Clarity: BC Public Service Web Theme uses `bcgov-clarity` as its technical identity. Editor labels describe each component without a brand or acronym prefix. Descriptions identify items included with this site’s theme; the custom block category is Site components.

## Naming conventions

| Area | Identifier or example |
| --- | --- |
| Block namespace | `bcgov-clarity/audience-tabs` |
| Pattern namespace | `bcgov-clarity/outlined-text-card` |
| Translation domain | `bcgov-clarity` |
| PHP functions and theme hooks | `bcgov_clarity_`, such as `bcgov_clarity_setup` |
| PHP render callbacks | `bcgov_clarity_render_` |
| JavaScript globals | `bcgovClarity`, such as `window.bcgovClarityEditorTools` |
| CSS and JavaScript asset handles | `bcgov-clarity-`, such as `bcgov-clarity-tokens` |
| Pattern and custom block categories | `bcgov-clarity-`, such as `bcgov-clarity-cards` |
| Editor plugin, panel and variation identifiers | `bcgov-clarity-` |
| Editor settings | `bcgovClarityNavigationStarter` |
| Generated block CSS class | `wp-block-bcgov-clarity-audience-tabs` |

PHP loads theme translations from `languages/` when provided. The editor-tools and component-blocks scripts register the same translation domain for JavaScript translations. This update changes translation identifiers; it does not provide new translations or wrap every existing interface string for translation.

## Stable content and integration identifiers

The following identifiers remain stable so this update does not require a second, unrelated data migration:

- Page-setting keys beginning `_bc_`, including title, navigation, guide and related-page settings
- The `bc_audience` and `bc_applicability` taxonomies and their existing terms
- Template filenames and assignments, including `bc-topic-landing` and `bc-long-reference`
- Component CSS classes, `data-bc-*` attributes, anchors, design tokens and saved block metadata such as `bcDataTable`
- Companion-plugin contracts, including `bc-page-feedback-footer`, the `bc_pf_*` functions and the `bc-page-workflow/v1` routes

The old theme-specific `bc-practice-header` and `bc-practice-footer` classes change along with the generated `wp-block-bc-practice-*` classes. Update site-specific CSS that uses these selectors.

For an in-place update, keep the installed theme directory as it is. WordPress associates saved templates and Global Styles with that directory. Use `bcgov-clarity` for a new installation; renaming an active directory requires a separately planned theme-switch and customization migration.

## Updating an existing site from WordPress admin

No terminal, hosting file manager or database login is required to use the conversion screen. You need WordPress administrator permissions (`manage_options`). The updated theme must first be deployed through the site's normal theme-update process. Keep the existing theme directory.

1. Open **Appearance → Clarity update**.
2. Select **Scan saved content**. The scan makes no changes to saved content. It lists affected record titles, types and statuses, plus any skipped items. The preview displays the first 100 matches and counts every matching record in the plan.
3. Review the results and pause content editing. Select the acknowledgement, then **Update saved identifiers**.
4. Keep the screen open while the short batches run. Every content write first saves a private copy. The screen reports completed changes and skipped records.
5. Scan again to find remaining old identifiers. Clear any page/CDN cache available through your site's controls and test the affected pages. Ask the hosting maintainer to purge caches you cannot access.

The tool converts exact technical tokens: old block/pattern namespace prefixes (including escaped JSON slashes), generated block classes and the theme-specific header/footer classes. Exact mentions of those tokens in prose or CSS within saved content also change. Ordinary mentions of the bare old theme name remain unchanged.

## Scope and safeguards

The tool works only on this site's WordPress posts table and its `post_content` column. This includes pages, posts, revisions, synced and unsynced saved patterns, customized templates, template parts, navigation and Global Styles stored there. It includes custom post types explicitly declared through the theme’s page-editor integration or the `bcgov_clarity_identifier_post_types` filter, when the administrator can edit them. Other plugin post types and their revisions are excluded to protect opaque snapshots and approval records. Page IDs, publishing states, authors, dates, page settings, template ownership and taxonomy assignments stay unchanged.

The scan records source hashes. A write checks permission, editing locks and the exact scanned source before changing a record. Changed, locked, inaccessible or oversized records are skipped. Native post caches and theme JSON caches are cleared; hosting caches still require their own purge. This storage migration intentionally bypasses normal content-save/editorial hooks and never publishes a draft.

Records larger than 1 MiB require individual review. A scan exceeding 2,000 affected records cannot be applied; it reports the limit. Operations use authenticated administrator-only requests, nonces, per-user expiring plans, version checks and a short site-wide batch lock. No content changes run automatically on theme activation, screen load or scanning.

## Compatibility during the transition

Old block and pattern types are not separately registered. Compatibility code normalizes their technical names and corresponding markup in memory before rendering, in core editor REST raw-content responses, and on native WordPress post saves. This supports existing content before bulk conversion and old content restored or passed through a workflow later. New insertions and saved content use the canonical names.

The compatibility layer also bridges these existing companion filters to their new names: `context_page`, `footer_feedback`, `page_image`, `page_preview`, `page_terms`, `page_editor_types` and `page_meta`. New integrations should use `bcgov_clarity_`. This does not provide aliases for direct calls to old PHP function names or old JavaScript globals; update such custom code separately.

Custom plugin tables, private workflow snapshots, approval evidence, options and external stylesheets are not rewritten. Snapshot content that reaches the standard render/editor REST/native-save paths benefits from compatibility handling. A plugin that bypasses these paths needs its own adapter. Test its authoring, preview and publishing behaviour with the installed plugin; the theme cannot certify an unavailable plugin implementation. Existing workflow approvals are not edited or invalidated by this tool.

Custom Global Styles selectors need bulk conversion before all renamed selectors can take effect. Compatibility rendering is not a substitute for converting persisted styles or purging stale caches.

## Backups and rollback

Before each conversion, the tool saves the exact original content and before/after hashes in a private, non-autoloaded option for that record. These copies remain available across theme updates; no public endpoint exposes them. They are affected-record restore copies, not a full database or hosting backup. Site maintainers should include them in their ordinary backup and records-retention practices.

To undo converted records, open **Appearance → Clarity update → Scan restore options**, review the preview, acknowledge that editing is paused, and select **Restore unchanged records**. A restore checks backup integrity and only reverts a record that still matches its converted version. Later edits, locked records and inaccessible records are preserved and reported. Successful restores retain a marked backup record.

If reverting the theme files too, restore the affected records first, then reinstall the matching previous theme version in the same directory. Do not overwrite later content edits to make a rollback fit. A fresh scan is required after interruptions; earlier completed writes retain their private copies. Interrupted pre-write copies are reused safely, and verified post-write copies can be restored even if their completion marker was interrupted.

## Other integration changes

Inspect custom plugins, child themes and snippets for old theme function names, globals, asset handles and CSS selectors. Existing translation catalogues need to use the new text domain. Regenerate JavaScript JSON catalogues from the updated sources. The page-feedback and page-workflow plugins retain their own API identities.

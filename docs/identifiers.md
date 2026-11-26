# Clarity identifiers

Clarity: BC Public Service Web Theme uses `bcgov-clarity` as its technical identity. Theme-owned editor labels continue to start with `PSW `.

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

## Updating an existing site

Version 2.0 is a breaking identifier update. Old block types and pattern namespaces are not registered as aliases. Applying the source patch does not modify WordPress database content.

For a fresh installation with no saved content, install the updated theme normally. For an existing test or staging site:

1. Back up the database and theme files. Export any Site Editor customizations. Stop editing while converting content.
2. Apply the patch in the existing theme directory. Do not reset customized templates merely to adopt the new identifiers.
3. Inspect custom plugins, child themes and snippets for `bc_practice_`, `bcPractice`, `bc-practice/` and old asset handles. Update theme-hook consumers and function callers to the new names. Plugin-owned APIs listed above retain their own names.
4. Dry-run the content replacements below. Review the affected rows before repeating the commands without `--dry-run`.
5. Clear page, object and asset caches. Reopen and save representative pages, synced patterns and customized templates; verify tabs, steps, agenda entries, icons, navigation and the Navigation page starter. Check Global Styles and custom CSS.
6. Search the affected content again. Resolve any remaining old technical references before publishing.

Run these commands with WP-CLI from the WordPress installation directory on the appropriate site. On multisite, supply the intended site's `--url` consistently. The replacements are limited to the `post_content` column in that site's posts table, which includes saved pages/posts, revisions, synced patterns, templates, template parts, navigation and Global Styles. They leave post IDs, page settings, template ownership, titles and saved modification dates unchanged. WP-CLI writes directly; it does not create editorial revisions or invalidate all hosting caches.

```sh
wp db prefix
```

Use the returned prefix to identify the posts table. For example, with `wp_`:

```sh
wp search-replace 'bc-practice/' 'bcgov-clarity/' wp_posts --include-columns=post_content --precise --dry-run
wp search-replace 'wp-block-bc-practice-' 'wp-block-bcgov-clarity-' wp_posts --include-columns=post_content --precise --dry-run
wp search-replace 'bc-practice-header' 'bcgov-clarity-header' wp_posts --include-columns=post_content --precise --dry-run
wp search-replace 'bc-practice-footer' 'bcgov-clarity-footer' wp_posts --include-columns=post_content --precise --dry-run
```

Replace `wp_posts` with the actual table name. These are explicit text replacements inside the selected column, including any prose containing those exact strings. Review exported content if it intentionally documents the old identifiers. External CSS files, plugin code, options and other custom storage are not converted by these commands. Scan and update those separately; do not run a broad database-wide replacement.

Existing translation catalogues need to be rebuilt or renamed for the new text domain. Regenerate JavaScript JSON catalogues using the updated source paths and translation domain. Any site-specific code that dequeues or depends on theme assets must use the new handles.

## Rollback

Before making further content edits, restore the matching database backup and previous theme files together. Reversing only the source patch leaves converted content referencing block types that the previous version does not register. Keep a post-conversion backup if later edits need to be retained and reconciled.

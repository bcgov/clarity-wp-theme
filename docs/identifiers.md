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

PHP loads theme translations from `languages/` when provided. The editor-tools and component-blocks scripts register the same translation domain for JavaScript translations. Translation catalogues use the current `bcgov-clarity` domain.

## Current content and integration identifiers

The theme uses `bc-*` CSS classes, `_bc_*` page metadata, `bc_audience` and `bc_applicability` taxonomies, and the `bc-topic-landing` Navigation template. Topic pages use the default `page` template. The installed theme directory is `bcgov-clarity`.

Companion integrations use `bcgov_clarity_*` filters. The page-feedback and page-workflow plugins retain their own APIs. Icon values such as `wallet` and the Plain cards value `image` are current saved identifiers even when their visible labels differ.

## Removed legacy support in 2.15.25

The theme no longer rewrites the old `bc-practice/` namespace, generated classes or `bc_practice_*` hooks. The identifier conversion/restore screen, earlier title-template aliases and their migration/restore screen, the duplicate `bc-long-reference` template, 20 retired hidden patterns, the `panels` navigation-card value and the Featured update `graphic` value have been removed.

Sites with those old identifiers must update affected content and integrations before adopting this release. Use the default Topic template for earlier content/reference assignments, `bc-topic-landing` for Navigation pages, `icons` for Icon cards and `icon` for Featured update graphics. The catalogue lists current pattern identifiers.

This release does not perform a database migration, delete saved content, remove saved Site Editor customizations or erase stored restore copies. Export any restore data needed from the earlier tools before updating; those tools are unavailable in this release. Keep a database backup and the previous theme package if a full rollback is needed.

# Editor maintenance review

Clarity 2.15.1 · Patch 32 · Applies after patch 31 (2.15.0)

## Page setup fixes

The parent-page picker now separates the page title from a Selected badge. The row has a light blue background and left accent; the badge has a dark blue background and white text. This applies to the tree, search results and Top-level page. Location-dialog styles now load in the outer editor document, where the dialog renders.

Written for and Applies to in guided creation already accept existing taxonomy terms only. The fields now open existing suggestions on focus, say Search existing options and explain that typing searches the list. Saved term IDs that have not finished loading are retained. Editors can assign terms; administrators retain the existing ability to manage the vocabulary. No new terms are created by these fields.

## Code changes

| Area | Change | Behaviour retained |
| --- | --- | --- |
| Page, shared-content and template saves | Walk parsed blocks directly for managed Data table validation; parse each referenced source once per validation call. | Required titles and headings, issue ordering, cycle limits, draft saves and publication validation. |
| Parent and related-page pickers | Index display titles and search strings once per model; memoize search results. | Eligible pages, search ranking, tree order, pagination, refresh, retries and request cancellation. |
| Pattern editing and previews | Subscribe to complete component children only for previews; use block IDs, names and attributes for collection controls. | Preview content, appenders, item actions and saved block markup. |
| Icon selection | Reuse indexed icon search keywords while the options collection is unchanged. | Keyword matching, short-word handling, visible labels and the selected option. |
| Metadata editing | Reuse derived parent labels while native entity records are unchanged; use root block IDs and attributes for empty-page detection. | Updated parent paths, guide context, starter eligibility and page setup. |
| Editor sidebar | Filter DOM changes and batch relevant row scans into one animation frame. | Existing duplicate-control suppression and restoration when custom controls disappear. |

## Before and after measurements

The comparison uses the same fixtures against patch 31 and patch 32. Counts are repeatable work reductions. Local timings measure individual functions; they do not measure total editor or save latency.

| Fixture | Before | After |
| --- | ---: | ---: |
| Managed table validation: 20 nested Groups around 180 paragraphs | 21 block-parser calls | 1 |
| Same nested content with a managed table | 21 block-parser calls | 1 |
| 12 references to one shared table inside five nested Groups | 73 block-parser calls | 2 |
| Parent-picker model: 903 pages, including cycles and an orphan | 5,044 title-parser calls | 903 |
| Metadata selector: 51 evaluations with unchanged parent records on a published page | 51 full block-tree reads; 102 title parses | 0 full block-tree reads; 0 additional title parses |
| DOM change outside sidebar controls | Full sidebar-row scan | No sidebar-row scan |
| 12 related row additions in one DOM batch | Immediate scan on each delivered mutation batch | One scan in the next animation frame |

In the WordPress 7.1.3/PHP 8.3 local runtime, five-run median table-validation times were 47 ms to 2 ms for nested ordinary content, 40 ms to 2 ms with a managed table and 5 ms to 1 ms for repeated shared content. These small local timings vary with runtime load. The parser-call counts give stronger evidence of the avoided work.

The native WordPress rich-text parser in a DOM runtime built the 903-page model in a five-run median of about 275 ms before and 37 ms after. This excludes network loading and dialog rendering and is not a browser interaction benchmark.

## Verification

- WordPress 7.1.3 with PHP 8.3.37 and WordPress 6.6.12 with PHP 7.4.33.
- 30 PHP behaviour checks per runtime: identical validation results across normal, invalid, nested, shared and cyclic content; REST draft/publication and metadata saves; editor menu-setting access and taxonomy permissions.
- 76 JavaScript/native-control checks per runtime: picker eligibility and ranking; parent-path refresh; controlled audience values and focus suggestions; selected badge and admin stylesheet; sidebar observer filtering and cleanup; item controls; icon search; component preview subscription; pattern appenders; native pattern save/reload.
- PHP 7.4 parsing for all 88 PHP files, JavaScript parsing for all 18 scripts and CSS parsing for all 15 stylesheets.
- Patch application and reversal against patch 31 with LF and Windows CRLF checkouts.

## Limits and remaining checks

Hosting, network round trips, database size, installed plugins and the companion workflow service were not profiled on the deployed site. General WordPress settings saves receive no separate speed claim from this patch. Permissions, concurrency locks, validation, normal save actions and existing options remain in place. The cleanup adds no persistent cache.

Live editor geometry still needs a check on the deployed site. Confirm the parent-picker badge at a narrow window width, open the two audience fields, and create, edit and save a representative page containing several patterns. Compare total save latency there if a production performance measurement is needed.

# Performance review

This pass reviewed the frequent editing paths around tables, component selection, page ordering, page metadata and page loading, plus table publication validation. Changes target repeated work while preserving controls, saved block structures and validation rules.

## Changes

- Normalize only table sections present in an attribute update. Caption-only changes do not process rows. Reuse rows and cells whose required tags and scopes are already correct.
- Insert and remove rows without cloning unaffected rows or cell arrays. Column operations clone the cells they change.
- Cache table row facts and normalized rows with WeakMap keys. Native immutable row replacement invalidates the affected entry naturally. Obsolete rows can be collected; no cross-request or persistent validation cache is introduced.
- Reuse table analysis while selection or insertion quantity changes. Unselected tables do not build hidden inspection panels or scan their rows for those panels.
- Navigate to adjacent DOM cells without constructing the entire table's cell list on every Tab press.
- Scan content for link guidance only after identifying an actual card. Ordinary text and ancestor patterns use metadata alone.
- Resolve component ownership and pattern layout settings through block IDs, names and attributes. Stop an ambiguous-owner search after the second owner. Retain synced/controlled block boundaries.
- Decode each page-order option title once, retaining duplicate-name and publication-status labels.
- Avoid HTML tag parsers for server-side cells with no span attributes or row-heading scope to inspect. Retain header, span, row-heading, nested-table and footer-width validation.

## Measured work

The diagnostic table has 500 body rows, eight columns, a heading row and a footer row.

| Operation | Before | After |
| --- | ---: | ---: |
| Cells visited by the title-update normalizer per edit | 4,016 | 0 |
| HTML tag parsers constructed during valid-table checking | 8,024 | 8 |
| Title decodes for 1,000 page-order choices | 2,000 | 1,000 |

These are isolated operation counts. They do not measure production page loads, database latency or the complete WordPress rendering pipeline. A first table normalization still inspects uncached rows; subsequent edits reuse unchanged row objects. WordPress's own table rendering remains a separate cost.

## Validation

Regression budgets cover unchanged row reuse, changed-row cache invalidation, header-mode changes, captions with no row work, repeated validation without repeated cell scans, component selection without subtree reads, and page-order labels. Larger server-side fixtures retain late merged-cell, footer-width and row-heading checks. Existing publication, permission and serialization tests remain in the supported WordPress/PHP profiles.

## Server-side follow-up (2.15.11)

- Prime guide-boundary metadata in one native WordPress cache batch. Keep the existing get_pages query and filters. Skip the direct-child query whose result was discarded in Guide layout.
- Share theme-level parsed sources within one content-expansion call. Cache source trees rather than expanded output so each placement retains its own cycle/depth path and heading anchors. The cache is discarded when that call returns; edits, publication changes and registered-pattern replacements are resolved afresh on subsequent calls. WordPress still retrieves registered patterns through its native block-hook processing for each placement.
- Check menu ancestors on entry to a branch and each descendant's own visibility during traversal. Keep page-only and hidden branches, front-page flattening, separately selected roots and depth/cycle guards.
- Omit the unused icon-options list during block registration; full catalogue requests and the editor's existing localized options remain available.

The before/after fixtures ran in a disposable WordPress 7.1.3/PHP 8.3 installation using the native WordPress cache. Guide metadata was deliberately cold. No hosting or database settings were changed.

| Operation | Before | After |
| --- | ---: | ---: |
| Metadata SELECTs for a 30-chapter guide traversal | 30 | 1 |
| Discarded direct-child queries when rendering Guide cards | 1 | 0 |
| Parser calls to prepare 12 placements of the same synced source | 13 | 2 |
| Visibility metadata reads for a 20-level menu branch | 250 | 22 |

These are isolated counts rather than complete HTTP request timings. A guide already warmed by the mega menu or a persistent object cache may already avoid those database reads. Heading generation, link generation and WordPress's own rendering still run. No persistent output cache, database schema change, dependency upgrade or visual change is introduced by this pass.

Further hosting work should follow measurements from the deployed site: distinguish public cached responses, authenticated previews and editor REST/save requests, and inspect database queries, PHP CPU/memory, PHP opcode caching and cache hit rates. Server configuration and companion plugins were outside this source-code review; deployment-wide speed gains have not been measured.

## Navigation and icon work (2.15.39)

These counts compare 2.15.38 and 2.15.39 in disposable WordPress and Chromium fixtures. They measure work per operation. They do not predict production load times.

| Operation | Before | After |
| --- | ---: | ---: |
| Translated icon catalogue builds during initialization | 4 | 0 |
| Additional catalogue builds when rendering the first icon | 1 | 0 |
| Guide traversals for a chapter menu and Previous/Next links on the same page | 2 | 1 |
| Page hierarchy requests for a menu containing only direct links | 1 | 0 |
| Heading position reads with a closed mobile index | 3,000 | 0 |
| Heading style reads with a closed mobile index | 3,000 | 0 |
| Desktop bounding rectangle reads outside the headings | 360 | 120 |

The scroll fixture dispatched one scroll event per frame for 60 frames with 50 headings. Desktop tracking still checks all 50 headings each frame. Layout measurements run on initial display and changes such as resizing, font loading or toggling the section menu. Opening the mobile index refreshes its highlight.

The editor still receives all 89 icon options, with the same labels, search terms and artwork. The chapter order is shared only within the request and refreshed after post or metadata changes. Only expandable menu entries need introductions. The current three-level limit brings the earlier 20-level menu fixture to five visibility reads.

## Editor page lookups (2.15.40)

Two concurrent, identical catalogue loads for 1,000 simulated pages made 10 requests in total, down from 20. Both callers received all 1,000 entries. Each fresh load still requests the full matching collection in batches of 100 to support searches across parent paths. The same parent, status filter and requested fields are required to share a load.

On a simulated 500-block page without Navigation cards, the theme replaced 500 individual block-name lookups with one call to the WordPress selector `getBlocksByName`. WordPress still filters the block list when its selector needs to recompute. The settings and cards panels share the result. Insert and removal actions query the current state again to respect intervening changes and block locks.

The related-page picker requests a boolean protection flag. Existing links to protected pages keep their hidden status. Tests cover protected destinations, nested cards, synced references, concurrent readers, cancellation, retries and changes to the parent or status filter. These counts measure operations in test fixtures, not elapsed editing time.

## CSS cleanup (2.15.41)

The 17 files in `assets/css` total 184,837 bytes, down from 187,468 in 2.15.40. This count includes editor styles. Individual pages load a subset of these files, and compression and caching affect the bytes transferred.

The icon row, featured update and simple step rules now live together with their components in `pattern-components.css`. Keep the fallback layout for saved icon rows without the WordPress Group class. The editor canvas and the settings sidebar load styles in separate documents, so shared controls can need rules in both.

In Chromium, the main content matched pixel for pixel across five public examples at 390, 900 and 1,400 pixels wide. These covered a topic, a navigation page, a guide overview, a chapter and a page of patterns. A separate comparison of 70 elements at five screen widths and one print width found no changes in computed styles.

## Mega menu and article preparation (2.15.42)

In a WordPress 7.1.3 and PHP 8.3 test, a separate menu section contained a root, five children and 25 grandchildren. Clarity previously built the branch for All topics and discarded it before building the separate section. Calls to the WordPress `page_link` filter for that branch fell from 62 to 31. The menu data matched after making local URLs relative. The hierarchy query and the number of links shown to readers stayed the same.

For a topic with 50 repeated H2 headings in nested groups, preparing the index and article together required one Clarity parse, down from two. Across the index and the full WordPress `the_content` filters, parser calls fell from six to five. The rendered article and all 50 heading targets matched. These counts measure work in the test installation. Production load time depends on the site and its plugins.

The shortcut keeps one ordinary article for the current request. It requires identical input and the default block parser. Synced block and registered pattern references still go through expansion each time so edits and visibility changes take effect.

## Page location and order (2.15.43)

The Create a page wizard and Page settings sidebar now share parent lookup, guide detection, address formatting and sibling loading. The wizard keeps the selection in its draft. The sidebar manages editor changes, private page ordering and the save lock.

In a simulated wizard with two ancestors, an initial lookup and 50 unchanged updates decoded 102 titles in 2.15.42 and two in 2.15.43. Both versions read the 102 WordPress entity records so the editor can detect changes. These reads use the editor store and do not count HTTP requests. Replacing an ancestor record refreshes the path.

Each sibling request belongs to the current page, parent and status selection. Switching parents, retrying or finishing a save starts a fresh lookup. A late response cannot supply a position for another parent.

## Page placement (2.15.44)

These counts show how many existing siblings changed menu_order when a draft was placed after page 25 of 50. Both disposable WordPress installations (6.6.12 and 7.1.3) produced the same results.

| Starting positions | 2.15.43 | 2.15.44 |
| --- | ---: | ---: |
| Gaps of 100 | 0 | 0 |
| Gaps of 100 except positions 2,500 and 2,501 | 50 | 1 |
| Consecutive from 1 through 50 | 50 | 25 |
| All set to 0 | 50 | 25 |

The writer could read page 1 but could not edit it. In 2.15.43 the last three placements returned 403, so the counts for those rows come from retrying with permission. In 2.15.44 all four placements and an append succeeded with the original restriction. Every resulting sequence matched the requested order and all section locks were released. The new predecessor check reads its order directly without clearing its post cache.

In a separate WordPress 7.1.3 test, inserting a draft after the sixth of 12 newly appended drafts changed 11 existing positions in 2.15.43 and none in 2.15.44. These tests count changes to stored positions. They do not measure production response time.

## On this page during scrolling (2.15.45)

The reading index checks the current and next headings during ordinary scrolling. After a jump it searches the relevant part of the list by halving the remaining range. It reads positions directly each time so the returning header and article changes can move the activation point.

The index checks the whole list on the first display and after layout changes. It keeps scanning the whole list if headings are hidden, appear out of order or have different scroll margins. A closed mobile index still skips heading checks. The section toggle now measures its own position once when looking for the paragraph to keep in view.

A Chromium fixture used 50 headings spaced 260 pixels apart in an 800-pixel-high viewport. Each run started at the top and visited 60 scroll positions. The table counts heading rectangle reads. Computed style reads for the headings had the same counts.

| Scroll sequence | 2.15.44 | 2.15.45 |
| --- | ---: | ---: |
| Within the first section, 2 pixels at a time | 3,000 | 60 |
| Through successive sections, 60 pixels at a time | 3,000 | 186 |
| Large jumps in both directions | 3,000 | 399 |

The active link matched the full scan at all 180 positions. These counts exclude initial layout and measure browser operations, not elapsed time or production page speed.

## Shared navigation hierarchy (2.15.53)

Patch 90 keeps a map of published page IDs and their parents for the current WordPress request. The map uses the native `id=>parent` query. Its size still grows with the site. The benefit comes from limiting which page bodies and metadata WordPress loads.

- The mega menu retrieves candidate pages within three visible levels of each configured root. The flattened home page uses no visible level. Direct links bypass the index. The existing visibility, protected excerpt, separate root and fallback link rules still run.
- The section sidebar and guides use the same map to constrain `get_pages` by parent before WordPress applies `child_of`. The existing page filters, sorting, chapter boundaries and previous and next links still apply. A plugin inspecting query arguments will now see narrower parent or include lists.
- The map is scoped to the blog, user, locale and WordPress posts revision. Changes to post metadata also invalidate the reading navigation and chapter sequence. The theme does not persist rendered menus between requests.

The benchmark trades a small number of extra queries for smaller collections. On the 5,000-page fixture with 40 menu entries, the topic now returns 40 and 83 full pages from the menu and section queries. The guide chapter returns 40 and eight. Previously each query returned 5,000 pages before filtering. The number of entries and the resulting menu HTML stay the same. A very wide menu or a very large single section will still be expensive.

See [the benchmark instructions](testing.md#large-site-performance) and [the original measurements](large-site-performance.md). When comparing versions, check the rendered output and peak memory alongside elapsed time. The editor pickers are a separate workload and still fetch the complete catalogue.

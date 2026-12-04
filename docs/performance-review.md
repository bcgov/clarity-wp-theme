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

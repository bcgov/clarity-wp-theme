# Pattern controls review

This review checked the registered pattern catalogue and the shared editor controls. It focused on complete-item actions, optional content removal, active editor state, saved-content compatibility and documentation consistency.

## Findings addressed

| Finding | Change |
| --- | --- |
| Structured contact methods had no shared Add or item menu | Add contact method plus the existing move, duplicate and confirmed-removal commands |
| Item menus depended on selecting the wrapper | Resolve the closest collection item from selected text, images and nested body Groups |
| Core Group siblings were treated as equivalent items | Match the collection's item class as well as its native block type; retain native Details panels inside accordion groups |
| Shared commands used the global editor store | Use the active editor registry for insertions, item commands, selection and affected layout controls |
| An open menu could retain stale order/permission information | Resolve the source, parent, order and native permissions again when a command is clicked |
| Converted section duplication retained titleAnchor | Clear copied block anchors and converted-section title anchors recursively; retain source content and synced references |
| README count and starter guidance had drifted | Correct the count and movable Navigation cards description; check published counts against native registrations |
| Opening version claims in catalogue/testing docs had drifted | Remove the duplicated version claims; retain historical patch verification records |

A native browser fixture reproduced the registry issue before the change: Add card left the comparison collection at two items. The corrected helper adds the third item in that editor's registry. Selecting a nested card heading also exposes Item actions.

## Collection coverage

All collection-bearing registered patterns, including compatibility patterns and image-card grids inside resource tabs, are exercised by the catalogue regressions.

| Collection family | Add control | Item unit |
| --- | --- | --- |
| Accordion group | Add accordion panel | Details panel |
| Comparison cards | Add card | Comparison card |
| Icon link cards | Add card | Icon tile |
| Compact links | Add link | Link row |
| Icon summaries | Add summary | Icon/text summary |
| Image link cards | Add card | Image card |
| Text and list columns | Add column | Text/list column |
| Icon link rows | Add link | Icon link row |
| Icon checklists | Add checklist | Checklist item group |
| Image navigation cards | Add card | Manual navigation card |
| Icon navigation cards | Add card | Manual navigation card |
| Icon link panels | Add panel | Manual navigation panel |
| Text link cards | Add card | Column containing the card |
| Structured contact details | Add contact method | Complete contact row |

Each family uses Move up, Move down, Duplicate and confirmed Remove for complete items. Add remains available in an empty collection. Existing steps, tabs, content sections and agenda items retain their inline item controls. Generated Navigation cards use page hierarchy and ordering; their separate removal protection and restoration remain in place. Standalone content blocks and ordinary unrecognized Columns retain native WordPress controls.

## Editing freedom and structural limits

Optional ordinary headings, paragraphs, images and complete items remain removable, subject to existing authored locks. This change adds no minimum item count and no blanket pattern lock. Synced-reference and disabled/content-only boundaries remain respected by the new item resolver.

Styled Groups and their classes still carry layout structure. Ungrouping or changing essential classes can alter the layout; these changes do not make arbitrary structural editing damage-proof. Dedicated component blocks already provide parent/child rules for steps, tabs and content sections. Moving more legacy Group-based layouts to dedicated blocks would need explicit saved-content compatibility and upgrade tests.

## Validation and remaining assurance work

Repository regressions exercise catalogue coverage, native insertion and serialization, active-registry commands, helper-Group exclusion, selection from nested content, stale permissions, removal cancellation, empty collections and duplicate anchors. Separate browser fixtures exercise native BlockEditorProvider registries. Those browser fixtures are not yet a committed browser CI layer, a full installed-site acceptance test or a screen-reader accessibility assessment.

The wider review supports the following follow-up work:

1. Add a small repeatable browser/accessibility suite to CI and packaged-theme installation/upgrade tests, including saved Site Editor overrides and rollback expectations.
2. Document compatibility and maintenance commitments after the supported deployment targets and maintenance responsibility are agreed. Add extension guidance around supported hooks, child themes, templates and design tokens.
3. Add dependency auditing alongside the existing regression workflow and CodeQL checks; adopt code-quality linting incrementally with focused changes.
4. Design advisory content review for rendered heading order, missing destinations and recognizable sample text across native and theme components. Keep optional content removal available and avoid automatic heading rewrites or adding publishing gates without an agreed policy.
5. Measure complete deployed requests, asset transfer and realistic hierarchy sizes with companion plugins. Keep those results separate from isolated operation budgets.

Clarity's existing repository can host these checks without adopting monorepo tooling. Broader support guarantees, demo-site hosting and a maintained child-theme starter are separate deliverables; this patch does not imply those commitments have been made.

## Visible collection controls (2.15.13)

Add was visible at collection level while management commands lived in a selected item's toolbar menu or inline controls. The collection footer now also shows Move up/down, Duplicate and Remove for its selected item, with a position label identifying the target. With no item selected, it displays a selection prompt. Card and column footer commands name their item explicitly.

The toolbar and existing inline controls remain available. Pointer and focus handling keep the intended editor selection while interacting with the footer. Confirmation state is keyed to the target item. Optional content remains removable, and native permissions/locks still apply.

## Adoption checks started (2.15.14)

The repository now includes a repeatable real-browser/axe layer and native ZIP installation, upgrade and rollback checks in both compatibility profiles. CI audits locked dependencies, and the new upgrade/extension guide documents existing compatibility declarations, installed-directory identifiers, Site Editor overrides and specific integration filters. It deliberately leaves maintenance duration and service-level commitments open for the maintaining team.

Remaining priorities are advisory content review across components, incremental linting, deployed performance measurements with companion plugins, manual accessibility acceptance and an agreed maintenance policy. The automated browser cases are representative; they do not exercise every editor or production workflow.


## Remove canvas selection notes (2.15.15)

The unselected collection footer now shows only Add. Selection instructions have been removed from the canvas because they resemble authored page copy. Selecting an item or its nested content still reveals its position label and the existing move, duplicate and remove controls. The former prompt styles and strings have been removed.


## Advisory content review (2.15.16)

The optional Review content panel now checks rendered block output for heading-level gaps, empty/extra first-level headings, unfinished link destinations and explicit sample markers. It includes dynamic component titles and published shared sources, retains native synced overrides and leaves publishing rules unchanged. It runs on demand, marks edited content stale, bounds request processing and reports omitted template blocks. Full template/plugin acceptance, external link availability and semantic content judgments still require manual review. See [Review page content](content-review.md).

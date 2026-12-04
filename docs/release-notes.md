# Clarity 2.15.4 release notes (patch 36)

## Consistent ordinary text spacing

- Share the 0.75rem heading-to-paragraph gap between ordinary page/editor text flows and Heading and paragraph, across H2–H6.
- Replace the pattern's blanket paragraph override with the shared heading rule. Later paragraphs inherit the normal WordPress flow gap (1.5rem by default) in both authoring routes.
- Apply the stylesheet correction to existing blocks and patterns without rebuilding content. Keep flex/grid Groups and component containers out of the new ordinary-flow selector.
- Restore the original Bottleneck dependency ranges after they were inadvertently included in the preceding version-number replacement. Resolved dependency versions are unchanged.

# Clarity 2.15.3 release notes (patch 35)

## Step markers after switching layouts

- Restrict the horizontal step icon surface to Icons mode. Its container-query rule no longer overrides Numbers mode on the published page.
- Hide stored marker icons in numbered steps, including older blocks whose marker attribute is omitted, in both the editor and published output. Keep nested content icons visible.
- Preserve saved step bodies, links, order and icon choices when switching layouts or markers. Existing pages receive the stylesheet fix without reinserting their patterns.
- Give the Component settings label the native text-button sizing treatment so it fits beside its sliders icon on wider screens; retain the compact icon-only presentation on narrow screens.

# Clarity 2.15.2 release notes (patch 34)

## Pattern toolbar shortcuts

- Move Select entire pattern from the Pattern sidebar panel to an icon-only toolbar button immediately beside Component settings. Use Font Awesome Free’s regular object-group icon, a tooltip and an accessible button name. Hide the action once its target pattern is already selected.
- Give Component settings a sliders icon and keep its text on wider screens. At viewport widths of 960px or less, hide the visible text so both actions remain compact; retain both accessible names and tooltips.
- Keep Component settings opening the nearest controls owner in the Block sidebar. Whole-pattern selection selects the enclosing pattern and its heading without opening the sidebar. Retain nested-component, locked/content-only and synced-reference boundaries; selection does not change saved content.
- Bundle both icons as inline SVGs with the existing Font Awesome attribution. Add no font, package or external request. Update editor guidance and exercise the native toolbar buttons and selection boundaries in both WordPress test profiles.

# Test toolchain check (patch 33a)

- Declare the locked Playground packages’ full minimums: Node.js 24.18.0 within the 24.x series and npm 11.16.0. Reject unsupported installation versions and give a concise preflight message before tests start WordPress.
- Clarify Windows upgrade instructions and cover supported/unsupported toolchain combinations. Theme behaviour and dependency versions are unchanged.

# Repository testing (patch 33)

- Add a portable npm test runner with locked development dependencies and disposable WordPress/PHP profiles for 6.6.12/7.4 and 7.1.3/8.3. Keep the deployed theme version at 2.15.1.
- Commit static checks, WordPress REST/permission/order/table checks, native pattern save/reload and content-conversion checks, editor-control regressions and deterministic performance budgets. Record local timings without timing-based failures.
- Run the same profile commands on pull requests, main/workflow-theme pushes and manual GitHub Actions runs. Preserve reports, use read-only permissions and pin actions to commit SHAs.
- Document setup, coverage, failure diagnosis, dependency/profile maintenance and remaining browser/site-integration checks. Ignore local dependencies and generated results.

# Clarity 2.15.1 release notes

## Page setup clarity and editor maintenance

- Give the chosen parent page a separate Selected badge, visible spacing and a selected-row accent in tree and search results, including the Top-level page choice. Load location-dialog and page-sidebar rules in the outer editor UI where those controls render.
- Show existing Written for and Applies to options when the guided-creation field receives focus. Add a search placeholder and explanation. Keep the existing restriction to registered terms, unresolved saved selections and administrator term-management permissions.
- Parse managed Data table content once per content source during validation, then walk the parsed blocks directly. Reuse parsed synced-block and pattern sources within the validation call. Preserve issue order, reference-cycle limits and draft/publication checks.
- Index page-picker display titles and search strings once per catalogue model; memoize search results without changing eligibility, ranking, pagination, refresh or request cancellation.
- Subscribe to component child trees only when generating pattern previews. Avoid sibling-tree reads for unselected item controls and full ancestor-tree reads for pattern appenders. Reuse indexed icon keywords while retaining search results and selected options.
- Reuse derived ancestor labels while native entity records are unchanged. Check starter eligibility through root block IDs and attributes. Batch relevant native-sidebar mutations into one frame and ignore unrelated editor mutations.
- Retain page, pattern, metadata, permission and save workflows and their existing options. No persistent cache or validation bypass is introduced.

# Clarity 2.15.0 release notes

## Finding and configuring patterns

- Add Common patterns below All in the pattern inserter, cross-listing the ten selected existing patterns while preserving their purpose categories and registrations. Pin the native category entry in desktop, explorer and mobile inserter lists; keep keyboard focus order consistent with the displayed list.
- Add Contact: structured details with ordinary editable blocks for email, phone, address and hours. Reuse locally bundled Font Awesome icons at a small size with visible method labels. The existing Contact and support pattern remains available.
- Add per-card Header colour settings to comparison cards: Blue/information, Green/positive, Red/negative or avoid, Yellow/caution and Grey/neutral. Pair the bundled B.C. Design System support surfaces and accents with readable header text; the five text/background pairs exceed 4.5:1 contrast. Preserve the existing blue default, card contents and equal-height layout.
- Let Component settings select an individual comparison card for its colour control and recognize contact panels. Document the existing shared Site notice slot and its publishing/removal workflow; no notice is published automatically.

# Clarity 2.14.1 release notes

## Saved titles and home-page editing

- Add the title-area Section pages and Guide contents controls to earlier saved Page title blocks without a layout attribute, while keeping their selected title presentation. Respect the existing navigation switch and avoid duplicate page-end menus.
- Extend the homepage title/image area to the screen edges and keep the editable home content within the shared content margins.
- Restore Page title presentation and Page image controls when editing the static homepage. Add optional presentation and image choices directly to the Page title and introduction block for templates without a fixed standard title treatment. Use page setting inherits the page's existing choices; template choices override them. Existing defaults and saved page values are retained.
- Preview the configured static homepage when editing its front-page template without a page context. Other templates retain their own context.
- Place Select entire pattern after the existing content and layout controls in the Block sidebar.

# Clarity 2.14.0 release notes

## Page navigation and template bands

- Move Section pages and Guide contents into the standard page-title area, beside page information and above the divider. Their lists expand below the divider in document flow. Keep On this page in its own rail, available while the list is open.
- Use a fixed control label, wrap controls below metadata on narrow screens, preserve native disclosure fallback without JavaScript and close with Escape while restoring focus. Keep optional Topic/subsection menu preferences and the existing Section menu block as a fallback for customized templates.
- Show chapter position on guide chapters and share the overview/Previous/Next traversal with Guide contents. Exclude separate guides and unpublished chapters from that sequence. Guide overviews list their chapters once and omit the duplicate dropdown.
- Restore full-width Navigation title and feedback background bands while retaining shared inner content margins, article reading widths and feedback above Related pages. Dynamic titles apply the change to saved standard templates without resetting them.

## Component selection

- Add Component settings to the selected block toolbar within recognized theme components. Select the nearest controls owner, including the Steps and shared Content sections layout controls, and open the Block sidebar.
- Add Select entire pattern in the sidebar for selecting the enclosing pattern and its heading. Respect nested components, content-only/disabled editing and synced-reference boundaries. Selection changes no saved content or attributes.

# Clarity 2.13.2 release notes

## Content sections accordions

- Give the Accordion presentation the shared Details styling class used by the existing theme accordion pattern. Summary typography, borders, spacing and open content now use the same rules.
- Keep the Content sections registration, saved content, anchors, icons, open state and layout switching unchanged. Existing saved Content sections receive the rendering fix without reinsertion. Tabs and Icon summaries are unaffected.

# Clarity 2.13.1 release notes

## Editor refinements

- Label the general Written for audience as Everyone in Related pages cards. Other audience and applicability labels keep their existing wording.
- Remove Theme graphic from Featured update's Visual and unavailable-photo choices. Earlier saved graphic values render as the shared document icon; no content migration is required. Icon, Photo, Solid colour and Text only remain available. An unavailable photo can use Icon or Solid colour.
- Reserve space for the native table toolbar below the editor's required table-title field. The title still updates the existing caption; public table markup and publication checks are unchanged.

# Clarity 2.13.0 release notes

## Page block-access trial

- Curate known core and theme insertion choices in ordinary Pages editing. Keep paragraphs, headings, lists, quotes, media, buttons, Groups/Rows/Stacks/Grids, Columns, separators, search, embeds and the theme's content components.
- Keep the underlying Table and Details registrations; make Data table and styled Accordion panel their default inserter choices. Component icons and Accordion controls are contextual children. Retain Cover for the existing image-banner pattern.
- Hide native Accordion, Tabs and Icon duplicates, decorative/unused blocks, blog widgets, discussion blocks and template-only blocks from new page insertion. Existing saved blocks keep their registrations and rendering.
- Offer Custom HTML, Shortcode, Code, Preformatted, Math and Classic Block to users with manage_options by default. The technical-blocks filter can use a dedicated capability; no role capabilities change.
- Reduce ordinary authors' provider tiles to YouTube, Vimeo and WordPress plus the generic Embed block. This is inserter curation, not a provider-security policy; pasted URLs still use WordPress embedding rules.
- Keep the Site Editor and non-page editing contexts unchanged. Preserve stricter existing allowed-block lists and unrelated plugin namespaces. The block-access-enabled filter provides a developer opt-out.

# Clarity 2.12.0 release notes

## Maintenance and content layouts

- Show site-menu visibility to authors who can edit the current page, in Page setup and guided creation. Retain the existing server-side page-edit permission.
- Include Written for terms, including Everyone, and separately labelled Applies to terms below Related pages excerpts. Retain the current card sizing, selection order and publication exclusions.
- Allow comparison groups a wider Topic content area while keeping other direct content and patterns at the reading measure. Three comparisons still require 58rem; smaller areas wrap to two or one columns.
- Add Content sections with Accordion, Tabs and Icon summaries presentations. Supported theme Accordion groups, Resource tabs, Audience tabs and Icon summaries can be converted explicitly through Display as. Keep nested content blocks, order, links, anchors and chosen icons; changing presentation afterwards updates one parent attribute. No saved pages are migrated automatically.
- Keep conversion unavailable for unrecognized or interleaved structures and locked items. Native Undo applies to the explicit replacement action. All section bodies remain visible while editing; preview the page to test tabs or disclosure behaviour.
- Add a selectable shared icon to Featured update. New pattern and inserter previews use a document icon on blue. Existing text-only, graphic, solid-colour and photo choices retain their behaviour.
- Show the required Data table title in the editing canvas, using the existing caption attribute and publishing checks.
- Separate editor interface CSS from canvas CSS to remove the theme's compatibility iframe-loading warning. No change to the separate core/global-styles warning is claimed.

# Clarity 2.11.0 release notes

## Cards and step markers

- Keep Related pages after feedback. Use compact, equal-height white cards on a neutral section background, a darker blue top border, current excerpts and bottom-aligned audience tags from Written for. Retain selection order and skip unavailable or protected destinations.
- Preserve normal H3/H4 typography. Give step icons light artwork on dark blue circular or boxed markers in both editor and public layouts.
- Use a 21:9 image crop for exactly two image-link cards in containers at least 36rem wide; retain 16:9 for other counts and narrow layouts.
- Stretch icon/sub-link panels to equal row heights. Align their heading, introduction and link groups with subgrid when the simple structure permits it; additional content retains a natural layout.
- Show concise link guidance for selected link patterns, including an Add link cue for missing card-title links. Use native WordPress link controls and keep hints out of saved content.
- Avoid repeating feedback when a footer contains the feedback block as well as the saved-footer integration. No identifiers or saved block markup are rewritten.

# Clarity 2.10.0 release notes

## Pattern editing

- Keep the ordinary H3/H4 hierarchy and plain text-column styling introduced in 2.9.2.
- Use consistent Columns, Layout and Add item labels across related patterns; resource groups use Add tab.
- Add Comparison cards through the existing appender and move, duplicate or remove them through Item actions. Three cards gain a third column only in a wide reading area; wrapped rows retain their spacing.
- Add Heading level to Audience tabs, Resource groups, Event dates and Featured update. Preserve H3 defaults and saved identifiers; new event sessions follow the date heading without rewriting existing session headings.
- Match each notice's direct status icon to its type in the editor and on the site. Keep the stored icon choice and the full collection for ordinary icons.
- Use ordinary bullets for Checklist: before you start, two initial items for new Icon summaries, and clearer starter headings in Callout: with heading and Navigation: panels. Existing inserted content is retained.
- Explain the existing six-step stacking behaviour in Horizontal steps settings. No new front-end script, dependency or database conversion is required.

# Clarity 2.9.2 release notes

## Ordinary content headings

- Restore the normal 1.75rem H3 size within topic-page content by removing the broad page-body override.
- Set ordinary H4s to 1.5rem in the shared theme styles so their size is consistent in the editor and on the site.
- Let Text columns and Lists: columns use the ordinary heading scale, including their first heading. Retain the first heading's spacing without imposing a component-title size or line height.
- Preserve the existing H2 section accent and fixed title styles for cards, notices and other designed components. Saved content, heading levels and identifiers are unchanged.

# Clarity 2.9.1 release notes

## Pattern rendering corrections

- Expand existing icon-tile and image-card link areas only when the rendered card contains one usable link and no other interactive target. Multiple links, buttons, fields and other controls keep independent targets.
- Keep description text selectable and show focus on individual icon-tile links. The render-only card marker is not written to saved block content; no additional front-end script is required.
- Apply component-title typography to the first direct H2–H6, preserving the intended size when its semantic level changes. Further headings retain their hierarchy. Main-content H2s keep their 2rem size and existing yellow-line rules.
- Style the actual panel paragraph link instead of making every paragraph after the first bold.

# Clarity 2.9.0 release notes

## Guided page creation

- Open a three-step setup for a genuinely new, empty page: Page basics, Location and path, and Finish setup. Existing drafts, existing content and non-page editors open normally.
- Wait for the native WordPress welcome guide to close before opening the setup, so first-time writers see one guided screen at a time.
- Preview the title, introduction and supported audience labels using the selected standard layout. Navigation pages can start a connected guide.
- Reuse the native authenticated parent tree, collection reader, named sibling-order controls, shared icon catalogue and existing taxonomy lists. Require a title, an explicit parent or Top-level choice, and a page path; keep other details optional.
- Save the current auto-draft through the normal WordPress editor action. Stage choices until Create draft, retain choices on Back and failed saves, prevent duplicate submissions and release editor locks after success.
- Preserve explicit page paths during the initial save. Keep page icons available in the regular sidebar, with Document as the existing default.
- Rank exact page-title matches ahead of descendant path matches in the shared parent/related picker, keeping large sections easy to find.
- Retain the three site-menu visibility choices and their existing UI permissions. Show reading menus and media controls according to the page and parent context.
- Load creation assets only for Add page; disable the setup when the B.C. page workflow integration is active. No new endpoint, content type, publishing workflow or database migration is introduced.

# Clarity 2.8.1 release notes

## Plain-text editor labels

- Replace regular-expression tag removal with the native WordPress Rich Text parser when extracting page labels, pattern preview text and table captions.
- Keep extracted labels in text controls and React text children. Convert table-caption edits back to escaped content before saving; extracted text is never an HTML sanitizer.
- Declare the core Rich Text dependency explicitly for the affected editor scripts. No external library, front-end asset or saved-content conversion is added.

# Clarity 2.8.0 release notes

## Additional HR icons

- Add Employment transitions, Joining, Workplace relationships, Family responsibilities, Classification and hierarchy, and Ergonomics. The author collection now has 58 choices.
- Preserve every existing icon, including Leaving, Agreement and Add person, with the same artwork, labels, keywords and saved identifiers.
- Add the HR search terms and the `people-arrows-left-right` alias. The canonical `people-arrows` SVG is bundled once.
- Include the six additions in content-icon and page-icon pickers, with the existing local editor previews and inline published SVGs.
- Document the HR use cases and distinctions between related symbols.

# Clarity 2.7.0 release notes

## Searchable icons and instant editor previews

- Add the expanded search vocabulary and category terms for all existing icons. Match multi-word phrases across labels, keywords, saved names and Font Awesome names, with case, accents, hyphens and whitespace normalized.
- Rename Bank / pension to Government while retaining the `bank` saved identifier and both previous terms for search. Status icons and notice patterns keep their existing artwork and identifiers.
- Add Healthcare, Rules and rights, Document to sign, Add person, Leaving, Agreement, Remote work and Community, using the eight requested Free Solid icons. The author collection now has 52 choices.
- Render icon-block previews locally from the shared bundled catalogue. Inserting patterns or changing icons makes no icon-preview server request. Save behaviour, published SVGs and the server previews for other generated blocks retain their existing operation.
- Reuse one SVG renderer for editor previews and picker rows, preserving decorative accessibility, sizing, optical overflow and the existing saved block structure.

# Clarity 2.6.0 release notes

## Font Awesome icons

- Replace all 44 shared content icons with equivalent Font Awesome Free Classic Solid artwork. Keep saved block attributes, page-icon metadata, labels and validation enums unchanged.
- Use matching Font Awesome arrows and chevrons in cards, guide links, reading menus and the global menu.
- Render local SVGs with the upstream view boxes, currentColor and decorative accessibility attributes. Preserve visible optical overshoot so artwork is not cropped.
- Share one editor icon catalogue between block and page pickers. Search supports the existing names and Font Awesome names; previews support non-square view boxes and filled artwork.
- Pin the official Free package and include its licence, attribution and complete icon mapping. No icon font, remote kit, runtime Font Awesome library or database migration is required.

# Clarity 2.5.1 release notes

## Workflow review and lighter runtime work

- Change the published-address reminder to “Changing this address may require a redirect.”
- Load front-end menu, reading-navigation and component scripts when rendered blocks need them, including saved templates, synced patterns and raw HTML. Preserve navigation dependencies and no-JavaScript fallbacks.
- Skip section-page retrieval and tree construction when the section navigator is off.
- Reuse fixed SVG paths during a request instead of rebuilding and sorting the icon catalogue for every icon. Translated labels remain dynamic.
- Reduce the earlier-template admin notice to one matching page ID. Theme setup and explicit migration actions retain full records.

The standard page families retain their headings, cards, reading menus, guide order and spacing before feedback. Existing content, template customizations, compatibility identifiers, fonts and design tokens remain supported.

# Clarity 2.5.0 release notes

## Page addresses and related pages

- Build the full-address preview consistently from the selected parent hierarchy and editable Page path, before and after Save. Sibling placement and stale native sample-permalink prefixes cannot add a sibling to the address.
- Add a related page opens the shared searchable page tree. Expand sections or search page names, containing sections and path segments. Duplicate names show their location and, when needed, their slug.
- Show containing sections in the selected related-page list. Retain Move up and Move down, add a clear Remove control, preserve keyboard focus after removal and announce list changes.
- Keep new choices to published pages without passwords. Preserve existing unpublished or unavailable selections until explicitly removed; their public cards remain hidden.
- Reuse native authenticated page queries, existing related-page metadata and normal Save/Update. No hierarchy changes, publishing workflow, data migration or companion plugin is required.

# Clarity 2.4.0 release notes

## Parent page and page order

- Rename the location field to Parent page and its button and picker title to Choose parent page.
- Replace the numeric Order row with First in this section or After another page in Page setup. The After picker searches siblings in their saved order and excludes the edited page.
- Refresh sibling choices when the parent changes. Existing placement is derived from the saved sequence; a new section defaults after its last available sibling.
- Apply placement on normal Save, using native menu_order values shared by navigation cards and guide Previous/Next links. Recheck stale targets, serialize competing REST saves and enforce permissions for any sibling changes.
- Preserve sibling writing and modification dates. Placement instructions are temporary request data and are cleared in the successful response.

# Clarity 2.3.0 release notes

## Page location

- Add Page location to Page setup, with a searchable hierarchy, expandable sections and a Top-level page option. Search results include parent paths.
- Replace the duplicate native Parent row while retaining normal WordPress saving. Location changes update the full-address preview before saving.
- Load the native page catalogue in stable batches and render expanded branches in groups of 50. Loading failures offer retry; closing the picker cancels requests.
- Prevent choosing the current page or its descendants and validate parent changes again on the server before saving.

Guide navigation, sibling order, related-page selection and publishing permissions retain their existing behaviour. The workflow plugin remains optional.

# Clarity 2.2.2 release notes

## Page setup and guide navigation

- Put Short introduction first. Move the renamed Page path field, address preview and administrator site-menu visibility control into Page setup.
- Rename the section-menu switch to Show section navigator and make it available on guide overviews. Guide overviews can opt into a navigator of their connected chapters; chapter menus remain automatic.
- Replace the guide overview's framed image introduction with a plain blue heading and yellow underline. Previously assigned images remain stored.
- Add bottom padding to Navigation layouts so the final card stays separated from the feedback area, including on pages with no body content.

# Clarity 2.2.1 release notes

## Simpler page settings

- Remove routine explanatory text from Page settings while retaining loading states, errors and consequential-change warnings.
- Replace the address explanation with one Page name field and a full-address preview. New pages suggest a name from their title; existing names and explicit edits are preserved. Standard permalink previews follow parent changes.
- Remove per-page title and navigation-card appearance selectors, including on earlier and custom layouts. Existing stored preferences and rendering remain unchanged.
- Show a chapter's guide as a label and name in Page setup.

Page content, template assignments, location, ordering and publishing permissions are unchanged. Navigation presets and hierarchy selection are separate work; the workflow plugin remains optional.

# Clarity 2.2.0 release notes

## Clear page setup and settings

- Page setup offers Topic page and Navigation page, with a guide switch for connected chapters. Existing template identifiers and customized layouts remain supported.
- Page address shows the containing path, editable final name and full address. Address and purpose changes use the native editor Save/Update action.
- Reading navigation follows page role. Subsection hubs can opt into a section menu independently of Topic preferences; guide chapters receive guide context automatically.
- Media controls appear where the template or parent listing uses them. Introduction, address and template controls are consolidated, and help text uses dark 14px type.
- Public Discussion controls, comments, pingbacks and trackbacks are disabled. Editorial Notes remain supported on compatible WordPress versions; stored discussion data is preserved.

No page content, location or template assignment is converted automatically. The page workflow plugin is optional. Searchable hierarchy selection, named sibling placement and guided creation are separate features.

# Clarity 2.1.0 release notes

## Consistent page layouts

- Navigation hubs and subsections use a compact blue title area and standard automatic child-page cards.
- Both Topic templates use a blue title on white with the yellow rule and a consistent reading width, independently of reading-menu preferences.
- Marked guide overviews use a framed introduction, an optional featured image and compact icon chapter rows. Guide rows follow the same order and nested-guide boundaries as Previous/Next links.
- Guide chapters retain Topic titles, automatic guide contents and Previous/Next links. Overviews use their chapter list instead of reading menus or separate Previous/Next links.
- The standard editor explains template-controlled title and card presentation. Stored appearance preferences and legacy/custom template markup are preserved.

The standard page templates work with the page workflow plugin inactive. This release does not alter page content, hierarchy, addresses, publishing permissions or the content-pattern catalogue. Saved Site Editor template overrides remain in control until deliberately updated.

See [Page layouts](page-layouts.md) for the template mapping and compatibility behaviour.

# Clarity 2.0.2 release notes

## Pattern and block names

Pattern and custom block names describe their purpose without a brand or acronym prefix. For example, editors can find **Audience tabs**, **Outlined text card**, **Text columns** and **Comparison cards** directly by their visible features.

All 66 theme pattern descriptions and all 27 custom block descriptions identify their source with “Included with this site's theme.” The custom block category is **Site components**. The 14 functional pattern categories and existing page/template availability remain the same.

The pattern catalogue and README use the current names. Feature keywords remain available; the old acronym is removed from pattern search keywords. Clarity remains an optional theme search keyword.

## Existing content

The `bcgov-clarity` namespace, stored block and pattern IDs, block attributes, render callbacks, category identifiers, styles and layouts remain stable. No database conversion is required for this release.

Newly inserted patterns and the Data table variation use the descriptive names in editor outline metadata. Names already saved in existing content, including manually assigned names, are retained. Those names are cosmetic and can be edited normally.

The compatibility handling and optional administrator migration tools introduced in 2.0.1 remain available. This release does not change their operation. Existing template customizations and Global Styles retain their current settings.

## Validation

- WordPress registration checks compare 2.0.1 and 2.0.2 to verify stable IDs, attributes, supports, parents, render callbacks, category memberships and availability.
- Source comparisons verify that pattern bodies only change their display-name metadata; styles, templates, theme.json and identifier migration/compatibility code remain byte-identical.
- Server and client registration checks verify unprefixed names and source descriptions.
- PHP and JavaScript syntax checks and patch application/reversal checks are run for this update.

After deployment, reload the editor to pick up the updated script version and check pattern search and Site components. Existing authored outline names are not automatically renamed.

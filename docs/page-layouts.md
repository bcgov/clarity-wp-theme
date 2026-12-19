# Page layouts

The standard templates provide two page families, Navigation and Topic, with a guide-overview variation. They work with the normal WordPress page editor and do not require the B.C. page workflow plugin.

| Page role | Existing template or setting | Presentation |
| --- | --- | --- |
| Navigation hub or subsection | Navigation page | Blue title band above child-page cards or compact icon rows, with text grandchild links |
| Topic | Topic page in Page setup; default `page` template | Blue title on white, a thin divider below the introduction and the update date at the end |
| Guide overview | Enable **This page starts a guide** on one of those templates | Plain blue title with a yellow underline, introduction and compact icon rows in the guide's existing chapter order |
| Guide chapter | A page inside a marked guide | Topic title, guide contents and Previous/Next links |

Use a guide for chapters that form one connected reading sequence. A normal Navigation page is suitable for browsing a collection of topics.

## Place content around navigation cards

Navigation pages can contain a **Navigation cards** block in their page content. Use the normal move controls or List View to place paragraphs and patterns before or after it. The cards remain generated from published child pages, excerpts, Parent and Order settings.

The Navigation page starter includes one cards block. On an existing page, use **Page setup → Add navigation cards** in the page settings to add it at the start of the current content. Adding preserves the current page body and respects insertion permissions and container locks. Opening a page does not migrate or rewrite its content.

Removal is locked; movement remains available. Users with `edit_theme_options` (normally administrators) can deliberately change this block's lock. Other users do not receive its lock/unlock control. These are native editor safeguards. Deleting a containing Group can still remove its children; the automatic fallback and Add navigation cards action cover that case. Existing content cannot lose its navigation simply because the explicit block is missing: the template fallback remains available. In the updated Navigation template, that fallback follows the page content. Saved customized templates retain their existing fallback placement until deliberately reset in the Site Editor.

Navigation card links are inactive in editor previews, including the child-page sublinks. Titles and descriptions remain readable. Editor previews request this presentation without adding the preview flag to saved blocks. Published pages and ordinary REST content retain working links.

Standard, Plain and Icon cards match total heights within each grid row, including cards with different introductions, optional images or grandchild links. The summary area expands to fill unused space. Cards stacked in a single column, including Compact icon rows and guide chapters, use natural heights.

An explicit cards block suppresses the template copy, including when an older saved template places that copy before the content. Guide card data, chapter order and Previous/Next behavior retain their existing sources. This change adds no new controls to guide pages.

## Titles and reading menus

On wide screens, the section menu sits to the left of the title and body. Collapsing the menu gives the article more space. The menu, divider and toggle scroll away together. On smaller screens, the reading menus open below the introduction.

When enabled, **On this page** lists at least two eligible H2 headings. On wide screens it stays on the right and highlights the current heading in bold against a pale blue background. On mobile, heading tracking pauses while the list is closed and resumes when it opens.

A Navigation hub uses the available width for its blue title band and introduction. A subsection can show a section menu alongside the band when a sibling of the page or one of its ancestors offers another destination. Child pages already listed as cards stay out of that menu. Navigation pages omit **On this page**.

Guide overviews list their chapters once. Chapters have a guide menu with a link to the overview and an ordered list of chapters. The menu and Previous/Next links share the same chapter order, including nested pages and separate guide boundaries. The first chapter links back to the overview.

## Home title and template choices

The homepage title/image area spans the screen. Its content below the title retains the shared 80rem shell and responsive padding. The static homepage editor offers Page title → Presentation and Page image for image presentations. The existing featured image and `_bc_title_style` remain the page-level source.

For Page title and introduction blocks without a fixed Topic or Navigation layout, the template editor also offers Presentation and a title-image picker. Use page setting inherits the page presentation; an explicit template presentation overrides it. A selected template title image overrides the page's featured image; Use page image clears that override. Missing or non-public template images fall back to the page image, and an image presentation without an available image falls back to a readable plain title. Template overrides are block attributes; they do not rewrite page metadata or existing templates.

The front-page template preview uses the configured static homepage when no page context is available. Other templates keep their own context. Fixed standard Topic/Navigation title treatments retain their existing settings.

## Content and media

The existing page introduction supplies the text beneath the title and the descriptions in automatic cards. Guide titles use the plain heading treatment with no image frame. Previously assigned featured images remain stored; a Page image control appears only when an existing title or parent listing uses images.

Child links use published pages. Password-protected pages do not expose their excerpts or featured images. Guide rows follow the same traversal as Previous/Next links, including existing nested chapters and separate guide boundaries. This presentation does not move pages, change their order or enforce a new hierarchy.

## Existing customizations

The updated file-based templates opt into these treatments through their template-block attributes. Existing saved Site Editor templates retain their own markup until deliberately updated or reset. Existing legacy title-template aliases keep their earlier rendering. Stored title and card preferences remain available to layouts that use them; rendering does not rewrite page records.

The Page setup panel offers Topic page and Navigation page, with a guide switch for Navigation pages. Per-page title selectors remain hidden for standard templates. Card layout appears in Page setup on Navigation pages, eligible custom layouts and Topic pages retaining a cards block. The selected Navigation cards block provides the same controls in the Block tab. Their stored values and existing rendering remain intact. Choosing Topic page removes the generated Navigation cards block, including its removal lock, while preserving ordinary body content and the page hierarchy. Existing Topic pages with cards offer Remove navigation cards in Page setup. Inherited template locks remain in force.

Headers, footers, existing page addresses, page content, related pages and publishing permissions are preserved. Open Change address in Location and path to edit Page path; an explicitly edited path is saved through WordPress. The existing publishing workflow remains in use. Navigation layouts retain bottom padding before feedback, including pages with only automatic cards and no body content.


## Page settings

- **Short introduction:** first theme panel; one excerpt field used beneath the title and in navigation cards, with a 250-character counter. New or changed introductions over 250 Unicode characters are rejected by the page REST save route. Existing longer introductions can be saved unchanged while other page fields are edited; no text is silently shortened. Guided creation uses the same counter and limit.
- **Page setup** groups the page type, guide switch and card controls. Card layout and the preview appear here when available. Home keeps its centrally managed layout and read-only address.
- **Page icon and image** controls how the parent links to this page. The image comes first when the parent uses Image cards. Changing the layout keeps both values.
- **Location and path** groups Parent page, Position in this section and the full address. Open Change address to edit Page path.
- **Parent page:** Choose parent page opens a collapsed page hierarchy, with expandable sections and a Search pages field. Clicking a page name selects the parent and closes the picker. Top-level page selects native parent ID 0. The displayed breadcrumb ends at the selected parent; the full address below includes the current page. Search results show the containing page path; exact names rank first, followed by title-prefix and other title matches, then path or slug matches. Duplicate names remain distinct. Selection changes the editor's parent field; the normal Save/Update action persists it. Cancelling the picker leaves the current selection intact. The duplicate native Parent row stays hidden when Page setup is collapsed or the sidebar is closed.
- **Position in this section:** First in this section or After another page, followed by an After picker listing only the other available siblings in their actual order. Duplicate titles are distinguished by their page-path segment. The current page is excluded. Existing placement is derived from the saved sequence. A new page or changed parent defaults after the last available sibling, or first in an empty section. Loading the new section's siblings and preparing that default temporarily locks saving. The controller remains mounted when the settings sidebar is closed. Changing back to the saved parent restores its existing placement unless another position is explicitly chosen.
- **Page path:** the final editable address segment under Location and path → Change address. New pages suggest a path from their title until the writer edits it. Saved paths do not change with later title edits. For a draft or an unsaved move or path edit, Address preview waits for the complete parent path. For published and private pages, Saved address uses the link WordPress returns after saving. When a parent’s path differs from its title, open **Why the address looks different** to match the title to the saved path. This explanation only appears when the address follows the standard page hierarchy. Plain permalinks retain their native page-ID address. WordPress confirms uniqueness on save. A published-address change shows “Changing this address may require a redirect.”
- **Page navigation:** Show On this page for Topic sections, Show section navigation for eligible pages, and Site menu inclusion. On this page requires at least two Heading 2 sections. Guide contents is automatic for chapters. Site menu visibility affects menu inclusion; it does not unpublish pages or restrict access.
- **Audience and applicability** contains Written for and Applies to. Each field uses its own WordPress term tree and permissions. Other taxonomies keep their own panels.
- **Related pages:** Add a related page inside Manage related pages opens the shared searchable hierarchy. Clicking a page name adds it and closes the picker. Selected pages show their containing section, with Move up, Move down and Remove controls. Existing selections keep their saved order until explicitly changed; normal Save persists the list.
- **Site menu:** menu inclusion in Page navigation. It never controls access.

Native title/content and controlled audience terms remain available. Duplicate native excerpt, featured-image, template, slug, parent and numeric Order controls are replaced by the unified Page settings where the corresponding controls are present. Custom and existing template assignments remain supported; selecting a new Page type is an explicit edit. Related pages retain the same `_bc_related_pages` array and public-card rendering; no migration or content rewrite is required.

The page editor checks both the classic document sidebar and WordPress’s DataForm inspector for duplicate controls. It uses WordPress translations when matching field labels and refreshes the matches when WordPress reuses a row. The Site Editor and user permissions are unchanged. When testing a WordPress upgrade, check that Page setup and Location and path each appear once and that status and publishing controls remain available.

The parent picker reads only ID, parent, title, status and slug through the authenticated native pages REST collection in batches of 100, with at most three requests in flight. Stable menu-order/title/ID sorting keeps pagination consistent. All accessible results are loaded before the tree is shown; the DOM renders only expanded branches and up to 50 siblings or search matches at a time, with Show more pages for the rest. Panels requesting the same pages and fields at the same time share one load. Closing a panel cancels its subscription. When the last panel closes, any outstanding requests stop. Completed results and failed loads are discarded, so subsequent openings and retries fetch current data.

Position controls reuse the native collection reader with a parent filter and the additional menu_order field. Opening Location and path loads the current siblings. While the controls are open, choices refresh after a parent or status change and after saving. A new page, a parent change or a pending position still requires the order check when the controls are closed. The searchable After control preserves collection order. Its label and options represent the actual saved placement; there is no persistent instruction for multiple pages to remain after the same page.

Native REST capabilities determine which page statuses can be listed. Trash and auto-drafts are excluded. The current page, descendants, cycles and branches with unavailable ancestors are excluded from destination choices. A server check also rejects invalid parents and cycles at save time, including changes made after the picker loaded. A failed save retains the editor's unsaved changes and displays the native error. No new public endpoint, stored hierarchy field or separate publishing workflow is introduced. Permission to publish and site-menu access controls are unchanged.

The related-page picker uses the same collection reader and adds a read-only protection flag (`bcgov_clarity_protected`) in edit context. The picker and selected-page summaries never request the password. Ancestor labels need only the ID, parent and title. It offers published pages without a password, excluding the current page and IDs already selected. Search matches names, containing paths and slug segments. Duplicate name/path combinations show their slug. Draft or already selected ancestors remain as non-selectable branch labels when needed to reach available descendants. Unlike parent destinations, related links may point to a child of the current page. A published page with an unavailable ancestor remains searchable with an explicit unavailable-parent label. No private ancestor title is inferred.

Selected related pages resolve their containing section through the authenticated native page records. Failed or missing records show Unavailable page; unpublished and password-protected records show that their public card is hidden. IDs are retained until explicitly removed. Reordering uses the existing array, without moving pages in the hierarchy or changing their menu_order. Keyboard removal returns focus to the next or previous item, or to Manage related pages for an empty sidebar list (Add a related page inside the manager); a hidden status announces list changes. Escape closes either picker without selecting a page. Reopening after a completed load refreshes the catalogue.

Settings use concise labels and controls. Routine explanatory text is omitted; loading states, failures and warnings about consequential edits remain visible. The address preview is provisional until WordPress saves it; custom permalink plugins may apply additional routing rules.

Subsection section-menu preference is stored separately from Topic reading-menu preferences. Changing purpose does not erase inactive appearance or navigation preferences. Choosing Topic explicitly turns off the guide-start flag; changing a guide relationship changes the guide links when saved.

## Saving page order

`bcgov_clarity_position` is an edit-context REST field carrying `{ parent, after }` for one normal page save. After 0 means first. The field always reads back as null and is not stored in post metadata. Autosave and revision routes do not apply placement actions. Without an action, ordinary content saves retain native ordering behaviour, including WordPress's title/ID tiebreak for existing equal order values.

The save checks the target parent and predecessor against the current sequence. It normally leaves 1,024 positions between new pages at either end and uses the midpoint for an insertion. If there is no free integer, Clarity finds the shortest contiguous group of editable siblings that can fit the insertion with distinct positions. It prefers the following pages when both directions need the same number of edits. A sibling the writer cannot edit acts as a fixed boundary. If neither side provides enough space, WordPress rejects the move before saving. Sibling content, modification dates, template assignments and parents stay intact. Existing sections need no migration.

If the selected page disappears from the section, Create a page reloads the choices and returns to Location and path. The writer can choose a different position without starting over. If the selected page changes parent or order during the native save, the draft may already be saved. Clarity reports the conflict and skips the pending order changes.

Short-lived, non-autoloaded option locks serialize cooperating REST saves that change a section's parent, numeric order or placement. Both old and new sections are locked in a stable order. A busy section returns a retryable conflict. Locks are released after the request or at shutdown and expire after five minutes following an interrupted process. Direct database writes and non-REST integrations do not participate in these locks.

After the native page save succeeds, one SQL statement applies the changed order values and the affected post caches are cleared. The normal REST response returns the edited page's resulting menu_order. A failed native save applies no placement. If the final order statement fails, the error explicitly says that the page saved but its position did not update; the author can retry. This is not a transaction covering all WordPress content, term and metadata writes.

## Public discussion and editorial Notes

Public comments, pingbacks and trackbacks are closed, public post types lose their Discussion support and saved public posts remain closed. Existing comments and Notes are not deleted. The comments REST endpoint rejects ordinary public comments while retaining authenticated editorial Notes where WordPress supports them. The page-feedback integration is unchanged.

## Runtime work

Front-end enhancement scripts are registered once and enqueued from rendered block output. This covers shared template parts, synced patterns, saved HTML. The reading-navigation script retains its page-navigation dependency for shared sticky offsets. Audience-tab assets retain native block-based loading. Navigation-owned Details disclosures do not load accordion code; content Details retain fragment-opening behaviour.

Section-page retrieval and tree construction run only when a section menu is enabled. The existing request-local reading-data cache and native page/query caches remain in use. Fixed SVG paths are reused during a request; translated icon labels and their ordering remain dynamic.

The standard page families retain their title treatment, menu choices, card descriptions, guide traversal and page-end spacing. Desktop/mobile checks cover top-level hubs, subsections with and without a navigator, guide overviews, chapters and Topic pages with and without reading menus. No page records, saved templates, content patterns, fonts or design tokens are removed by these optimizations.

## Guided page creation

Add page loads the creation screen only for a native, empty page with auto-draft status, an empty title and introduction, and a standard template. It does not run for existing drafts, published pages, non-page editors, or an active B.C. page workflow integration. The existing auto-draft is reused, so completing the setup updates one page ID. If the native WordPress welcome guide is open, creation waits for it to close; if WordPress automatically reopens that completed guide while stacking dialogs, the setup preserves the writer's completed choice. Automatic modal-stack dismissal does not cancel the form; only explicit user cancellation leaves the setup.

1. **Page basics:** required title and page family, optional introduction and Navigation guide flag, with a live standard-layout heading preview.
2. **Location and path:** explicit parent or Top-level choice, existing First/After controls and a required final path segment. The full-address preview uses the selected parent's ancestors. The 1–4 word length is guidance, not a saving restriction.
3. **Finish setup:** a setup summary and collapsed Optional page settings, containing existing Written for and Applies to terms, permitted Site menu choices and Page navigation. Page icon is a required explicit choice and stays visible; Page image is inside Optional page settings. Written for is omitted from Navigation title previews, matching the standard title renderer; selected terms still save.

Choices are held in component state until Create draft. Back retains them. Refreshing or leaving an edited, unfinished setup uses the browser's standard unsaved-changes prompt; intentional Cancel bypasses that prompt. Cancel returns to Pages without applying those choices; WordPress retains its normal handling of the initial auto-draft. Native media uploads create attachments through the media library, as they do in the normal editor. Audience fields offer existing terms only, respect assignment capabilities, paginate term collections and preserve unresolved selections. Empty configured term lists are omitted. A failed optional term request offers retry and does not require selecting terms.

Create draft marks the explicit page path, applies the native title, excerpt, template, parent, slug, media, taxonomy and existing metadata fields, and supplies the existing temporary placement instruction. It waits for the shared native ordering controller, then calls the editor's normal save action with draft status. No body blocks are inserted or replaced. The normal permissions and server-side parent/order checks remain authoritative. Related pages are selected later in the editor.

While the screen is open it locks native autosaving and prevents unrelated native saves; explicit Create draft releases the creation save lock while retaining the autosave lock through completion. Waiting for order data has a recoverable timeout. A failed save keeps the form and its choices; retry updates the same page ID. Back or field changes can correct the choices before retrying. A successful save closes the screen, releases its locks and focuses the normal editor. Published visibility and access controls are unchanged.

The implementation uses native modal, focus, form, media and picker controls. Parent-picker cancellation returns to the setup without changing its parent choice. New-page creation JavaScript and styles are not enqueued for existing-page editing or the front end. After creation, Page icon and optional Page image remain editable, including when the current parent does not display them.


## Returning site navigation

The site header and Browse topics bar return together after about 24 pixels of upward scrolling. Scrolling down hides them once the page has moved beyond the header. Search focus or an expanded menu keeps the header visible. Anchor targets and the reading rail use the visible header height when calculating their offsets.

This progressively enhances the existing header template; saved headers that retain the `bc-site-header` group and Mega menu inside one header work without being reset. Unusually tall headers on short screens remain in normal page flow so they do not cover most of the viewport. Without JavaScript, the normal header and expandable fallback menu remain available. Reduced-motion preferences disable the slide animation.

## Navigation cards and page icons

On a Navigation page, open **Page setup → Card layout**. Choose Standard cards, Plain cards, Image cards, Icon cards, Compact icon rows, Short lists or Rows. Standard cards remain the default. Choices update the inactive-link editor preview before saving; saving stores the choice on the parent page. Guides retain their compact rows and chapter ordering.

**Short lists** gives cards in the same row equal heights. Links follow each introduction directly. Cards show up to four links in full. With five or more links, readers see the first three and can expand the rest. The grid fits up to three cards across and stacks on narrow screens.

**Rows** shows all links beside each summary on wide screens. Lists of four or more links can use two columns. On narrow screens the links appear below the summary. Both Short lists and Rows use the child page’s icon.

Each icon entry uses the Page icon selected on its child page. Grandchildren remain text links. Standard and Plain cards do not display page icons. Plain cards never show images. Image cards use each child’s optional Page image, with a 144px-high cropped image and three columns on wide screens, reducing to two or one as space narrows. Page icons also remain available to components using the shared icon picker; changing the page's icon does not replace icons in manually authored cards.

Ordinary editor paragraphs, headings, lists, quotations and Heading and paragraph patterns retain their reading width and align with the start edge of wider patterns. The correction is editor-only and preserves deliberate wide/full alignments and component layouts.

## Switching an established page to a guide

**Page setup → This page starts a guide** updates the existing movable Navigation cards block, including older blocks without an explicit layout attribute. The editor preview immediately switches to a flat chapter listing in guide order. Saving applies the guide title and chapter navigation on the published site. The block's position, surrounding copy, child pages and stored card-style preference are preserved.

Switching the guide setting off restores the prior card style and ordinary child/grandchild navigation. Guide overviews hide Navigation cards settings because their chapter layout is fixed. Turning the guide setting off restores those settings and the existing card preference. Select navigation cards and the separate Navigation appearance panel have been removed.

The retired Icon panels choice and its `panels` metadata value are no longer supported; use Icon cards (`icons`). Image cards uses the existing `image` identifier; Plain cards has a separate `plain` identifier. Existing image selections keep their images.

## Icon card columns

Choose **Page setup → Card layout → Icon cards (2 columns)** or **Icon cards (3 columns)**. The column count is part of the layout choice in setup and both editor sidebars; it does not reveal an extra control. The existing default is 3. The choice updates the editor preview immediately and is saved per page.

Three-column layouts reduce to two columns at medium widths; both choices stack on narrow screens. Card heights continue to match within each row. Standard and Plain cards retain two columns on wide screens, while Compact icon rows and guide chapters remain single-column. The icon column preference remains stored when switching styles or guide mode.

## Navigation text width

Navigation pages use the available body width for ordinary headings, paragraphs, lists and callout text, matching their other components. On Topic pages, the reading area adjusts to the available space and the open menus. Navigation-page editor previews follow the same choice when switching page purpose; individual cards and columns remain bounded by their own containers.

## Compact backend controls

Short introduction starts with two rows and grows with its text in browsers supporting CSS field sizing; native resizing remains available. Backend image previews are capped at 160px high. Finish setup places optional settings behind a disclosure and keeps its action footer visible while fields scroll. Audience suggestions remain collapsed on step entry; focusing an audience field opens its existing choices.

Related pages lists every selected title and offers Manage related pages for zero, one or more selections. New selections are limited to three in the editor and REST save route. Existing longer lists are retained; they can be reordered or reduced, but cannot receive additions while above the limit. The management window retains ordering, removal, status notices and Add a related page. Done closes it; the normal page Save/Update action persists changes. The picker explains that new choices must be published and unprotected.

Generated blocks keep their explanatory help in the Block sidebar. Navigation cards uses the shared layout controls there; other generated blocks use About this block. These backend controls do not alter saved block identifiers or frontend rendering.

Navigation pages choose Card layout, including two- or three-column Icon cards, during Page basics. A guide uses its fixed chapter rows; turning the guide switch off restores the chosen card layout. Every setup-step change, including selecting the current step tab again, returns the scrolling form to its start.

In Page icon and image, the button shows the selected icon, its name and Change. The visual catalogue searches the shared icon labels, visual descriptions and topic keywords. Its tiles apply immediately; Escape and Cancel retain the current value and return focus to the trigger. The page sidebar lists every related page with a labelled Remove link X; Add remains inside Manage related pages. The three-link limit and normal Save/Update behaviour are retained.

Overlong introduction text is retained and flagged with red help and a red border. In setup, the help explains that shortening is needed to continue; attempting to proceed focuses the invalid field. Valid text clears the visual error. Card-layout examples appear in setup and the Page/Block controls for ordinary navigation. These examples are UI-only and never enter saved page content. Selected page icons use an explicit pale background and dark text/icon colours, including hover and focus states. Related pages omits the capacity fraction; its add-limit guidance appears in the management window.

The toolbar’s + New shortcut follows its existing Page destination when the user can create pages. Other creation choices remain in the dropdown; users without a Page entry retain the native shortcut. Page basics keeps the heading/intro preview beside the basic fields for every page type. Ordinary navigation pages have a separate Navigation cards row below, with controls on the left and their own preview aligned on the right. Each preview follows its own fields on narrow screens. Guide overviews hide the card row while retaining the heading preview. The editor sidebar keeps its compact inline example.

Guided creation inserts one movable Navigation cards block at the start of Navigation pages and guide overviews before the first draft save. Changing Page type to Navigation page or starting a guide also adds it when absent. Existing cards keep their position; other content is retained. The Add navigation cards recovery action inserts at the start and uses a brief confirmation. Saved block placement controls the front-end order; the template’s automatic fallback remains for pages without an explicit block.

Navigation-card help consolidates the child-page sources into one short note and no longer keeps an insertion message in the sidebar. View page links for the current saved page reuse WordPress’s named preview target. Other destinations, native preview generation and explicit modifier-key clicks retain their normal behaviour.

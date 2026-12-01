# Page layouts

The standard templates provide two page families, Navigation and Topic, with a guide-overview variation. They work with the normal WordPress page editor and do not require the B.C. page workflow plugin.

| Page role | Existing template or setting | Presentation |
| --- | --- | --- |
| Navigation hub or subsection | Navigation page | Compact blue title area; standard child-page cards and grandchild links |
| Topic | Topic page in Page setup; existing `page` or `bc-long-reference` assignment | Blue title on white with a yellow rule; the same reading width on both templates |
| Guide overview | Enable **This page starts a guide** on one of those templates | Plain blue title with a yellow underline, introduction and compact icon rows in the guide's existing chapter order; optional section navigator |
| Guide chapter | A page inside a marked guide | Topic title, guide contents and Previous/Next links |

Use a guide for chapters that form one connected reading sequence. A normal Navigation page is suitable for browsing a collection of topics.

## Titles and reading menus

Reading-menu switches affect navigation and available space. They do not select a different title treatment. Guide overviews use chapter rows and can enable a section navigator listing the same connected chapters. They have no H2 contents list or Previous/Next links; the first chapter links back to the overview. The guide's section navigator starts off, uses the existing subsection-menu preference and can be enabled on a top-level or nested guide overview. Chapter-page guide navigation remains automatic.

Both Topic templates use a 52rem maximum reading width. Titles and articles stay aligned at desktop sizes. Layouts stack on smaller screens. Unboxed section H2s retain their existing 2rem type and yellow accent; card and menu headings keep their component styles.

## Content and media

The existing page introduction supplies the text beneath the title and the descriptions in automatic cards. Guide titles use the plain heading treatment with no image frame. Previously assigned featured images remain stored; a Page image control appears only when an existing title or parent listing uses images.

Child links use published pages. Password-protected pages do not expose their excerpts or featured images. Guide rows follow the same traversal as Previous/Next links, including existing nested chapters and separate guide boundaries. This presentation does not move pages, change their order or enforce a new hierarchy.

## Existing customizations

The updated file-based templates opt into these treatments through their template-block attributes. Existing saved Site Editor templates retain their own markup until deliberately updated or reset. Existing legacy title-template aliases keep their earlier rendering. Stored title and card preferences remain available to layouts that use them; rendering does not rewrite page records.

The Page setup panel offers Topic page and Navigation page, with a guide switch for Navigation pages. Guide and reference remains supported for existing assignments and appears as an existing Topic template in advanced template listings. Per-page title and card-style selectors are hidden, including on custom and earlier layouts. Their stored values and existing rendering remain intact. Choosing a purpose changes the template through the normal editor without rewriting the page body or hierarchy.

Headers, footers, existing page addresses, page content, related pages and publishing permissions are preserved. Page path is a normal visible setting in Page setup; an explicitly edited path is saved through WordPress. The existing publishing workflow remains in use. Navigation layouts retain bottom padding before feedback, including pages with only automatic cards and no body content.


## Page settings

- **Short introduction:** first theme panel; one excerpt field used beneath the title and in navigation cards.
- **Page setup:** Topic or Navigation purpose, Navigation guide switch, current guide name, Page location, Page path and full-address preview. Administrators also see Visibility in the site menu. Home retains its centrally managed layout and read-only address.
- **Page location:** Choose location opens a collapsed page hierarchy, with expandable sections and a Search pages field. Clicking a page name selects the parent and closes the picker. Top-level page selects native parent ID 0. Search results show the containing page path. Duplicate names remain distinct. Selection changes the editor's parent field; the normal Save/Update action persists it. Cancelling the picker leaves the current selection intact. The duplicate native Parent row is hidden while this control is present.
- **Page path:** the final editable address segment within Page setup. New pages suggest a path from their title until the writer edits it. Saved paths do not change with later title edits. On standard WordPress permalinks, the preview includes the selected parent's path; it waits for ancestor records before showing a changed path. Plain permalinks retain their native page-ID address. WordPress confirms uniqueness on save. A published-address change shows a redirect reminder.
- **Reading navigation:** Topic contents/section preferences; Show section navigator for subsection hubs and guide overviews, initially off; automatic guide menus for chapters. Ordinary top-level hubs have no reading-menu panel.
- **Page image / Page icon:** shown only when the resolved template or parent listing uses that media. Existing media values remain stored when the controls are hidden.
- **Related pages:** optional existing search and named reordering controls. The hierarchy picker is separate work.
- **Visibility in the site menu:** existing administrator control within Page setup. It never controls access.

Native title/content, numeric order and controlled audience terms remain available. Duplicate native excerpt, featured-image, template, slug and parent controls are replaced by the unified Page settings. Custom and existing template assignments remain supported; selecting a new purpose is an explicit edit. The existing related-page picker and numeric ordering are separate controls.

The location picker reads only ID, parent, title and status through the authenticated native pages REST collection in batches of 100, with at most three requests in flight. Stable menu-order/title/ID sorting keeps pagination consistent. All accessible results are loaded before the tree is shown; the DOM renders only expanded branches and up to 50 siblings or search matches at a time, with Show more pages for the rest. Opening the picker refreshes its catalogue. Closing or retrying cancels pending requests.

Native REST capabilities determine which page statuses can be listed. Trash and auto-drafts are excluded. The current page, descendants, cycles and branches with unavailable ancestors are excluded from destination choices. A server check also rejects invalid parents and cycles at save time, including changes made after the picker loaded. A failed save retains the editor's unsaved changes and displays the native error. No new public endpoint, stored hierarchy field or separate publishing workflow is introduced. Permission to publish and site-menu access controls are unchanged.

Settings use concise labels and controls. Routine explanatory text is omitted; loading states, failures and warnings about consequential edits remain visible. The address preview is provisional until WordPress saves it; custom permalink plugins may apply additional routing rules.

Subsection section-menu preference is stored separately from Topic reading-menu preferences. Changing purpose does not erase inactive appearance or navigation preferences. Choosing Topic explicitly turns off the guide-start flag; changing a guide relationship changes the guide links when saved.

## Public discussion and editorial Notes

Public comments, pingbacks and trackbacks are closed, public post types lose their Discussion support and saved public posts remain closed. Existing comments and Notes are not deleted. The comments REST endpoint rejects ordinary public comments while retaining authenticated editorial Notes where WordPress supports them. The page-feedback integration is unchanged.

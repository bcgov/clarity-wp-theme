# Page layouts

The standard templates provide two page families, Navigation and Topic, with a guide-overview variation. They work with the normal WordPress page editor and do not require the B.C. page workflow plugin.

| Page role | Existing template or setting | Presentation |
| --- | --- | --- |
| Navigation hub or subsection | Navigation page | Compact blue title area; standard child-page cards and grandchild links |
| Topic | Topic page in Page setup; existing `page` or `bc-long-reference` assignment | Blue title on white with a yellow rule; the same reading width on both templates |
| Guide overview | Enable **This page starts a guide** on one of those templates | Framed introduction, optional featured image and compact icon rows in the guide's existing chapter order |
| Guide chapter | A page inside a marked guide | Topic title, guide contents and Previous/Next links |

Use a guide for chapters that form one connected reading sequence. A normal Navigation page is suitable for browsing a collection of topics.

## Titles and reading menus

Reading-menu switches affect navigation and available space. They do not select a different title treatment. Guide overviews use the chapter rows instead of reading menus or Previous/Next links; the first chapter links back to the overview.

Both Topic templates use a 52rem maximum reading width. Titles and articles stay aligned at desktop sizes. Layouts stack on smaller screens. Unboxed section H2s retain their existing 2rem type and yellow accent; card and menu headings keep their component styles.

## Content and media

The existing page introduction supplies the text beneath the title and the descriptions in automatic cards. The guide's optional image uses the existing featured image and is decorative in this placement. Without an image, the framed introduction uses the available width.

Child links use published pages. Password-protected pages do not expose their excerpts or featured images. Guide rows follow the same traversal as Previous/Next links, including existing nested chapters and separate guide boundaries. This presentation does not move pages, change their order or enforce a new hierarchy.

## Existing customizations

The updated file-based templates opt into these treatments through their template-block attributes. Existing saved Site Editor templates retain their own markup until deliberately updated or reset. Existing legacy title-template aliases keep their earlier rendering. Stored title and card preferences remain available to layouts that use them; rendering does not rewrite page records.

The Page setup panel offers Topic page and Navigation page, with a guide switch for Navigation pages. Guide and reference remains supported for existing assignments and appears as an existing Topic template in advanced template listings. Per-page title and card-style selectors are hidden, including on custom and earlier layouts. Their stored values and existing rendering remain intact. Choosing a purpose changes the template through the normal editor without rewriting the page body or hierarchy.

Headers, footers, existing page addresses, page content, related pages and publishing permissions are preserved. Page address is a normal visible setting; an explicitly edited address is saved through WordPress. The existing publishing workflow remains in use.


## Page settings

- **Page setup:** Topic or Navigation purpose, Navigation guide switch and current guide name. Home retains its centrally managed layout.
- **Page address:** one Page name field and one full-address preview. New pages suggest a name from their title until the writer edits it. Saved names do not change with later title edits. On standard WordPress permalinks, the preview includes the selected parent's path; it waits for ancestor records before showing a changed path. Plain permalinks retain their native page-ID address. WordPress confirms name uniqueness on save. A published-address change shows a redirect reminder.
- **Short introduction:** one excerpt field used beneath the title and in navigation cards.
- **Reading navigation:** Topic contents/section preferences; subsection-hub section preference, initially off; automatic guide menus for chapters. Top-level hubs and guide overviews have no reading-menu panel.
- **Guide image / Page image / Page icon:** shown only when the resolved template or parent listing uses that media. Existing media values remain stored when the controls are hidden.
- **Related pages:** optional existing search and named reordering controls. The hierarchy picker is separate work.
- **Site menu:** existing visibility control, presented to administrators. It never controls access.

Native title/content, parent/order and controlled audience terms remain available. Duplicate native excerpt, featured-image, template and slug controls are replaced by the unified Page settings. Custom and existing template assignments remain supported; selecting a new purpose is an explicit edit.

Settings use concise labels and controls. Routine explanatory text is omitted; loading states, failures and warnings about consequential edits remain visible. The address preview is provisional until WordPress saves it; custom permalink plugins may apply additional routing rules.

Subsection section-menu preference is stored separately from Topic reading-menu preferences. Changing purpose does not erase inactive appearance or navigation preferences. Choosing Topic explicitly turns off the guide-start flag; changing a guide relationship changes the guide links when saved.

## Public discussion and editorial Notes

Public comments, pingbacks and trackbacks are closed, public post types lose their Discussion support and saved public posts remain closed. Existing comments and Notes are not deleted. The comments REST endpoint rejects ordinary public comments while retaining authenticated editorial Notes where WordPress supports them. The page-feedback integration is unchanged.

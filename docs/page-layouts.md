# Page layouts

The standard templates provide two page families, Navigation and Topic, with a guide-overview variation. They work with the normal WordPress page editor and do not require the B.C. page workflow plugin.

| Page role | Existing template or setting | Presentation |
| --- | --- | --- |
| Navigation hub or subsection | Navigation page | Compact blue title area; standard child-page cards and grandchild links |
| Topic | Pages, or Guide and reference | Blue title on white with a yellow rule; the same reading width on both templates |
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

The title and automatic-card settings display their template-controlled presentation when the resolved standard template uses these treatments. Custom layouts retain their existing appearance controls. Other Page settings are unchanged.

Headers, footers, page addresses, page content, related pages, publishing permissions and the publishing workflow are unchanged.

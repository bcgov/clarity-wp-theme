Clarity: BC Public Service Web Theme
Version 2.1.0

About Clarity
Clarity is a WordPress block theme for BC Public Service information and services. It provides page layouts, editable content patterns, page-driven navigation and locally hosted BC Sans typography, using bundled B.C. Design System tokens.

Pattern and custom block names describe their purpose without a brand or acronym prefix. Search by features such as card, tab, icon or column. Descriptions identify items included with this site’s theme; custom blocks are grouped under Site components.

Requirements
- WordPress 6.6 or later
- PHP 7.4 or later

Page layouts
- Home: the site's static front page
- Navigation page: a browsing hub with a compact blue title and automatic child-page cards with grandchild links
- Pages: the standard Topic layout, with a blue title on white, a yellow rule and optional reading navigation
- Guide and reference: the Topic layout with the same title treatment and reading width
- Guide overview: enable This page starts a guide on one of these standard templates. It uses a framed introduction, an optional featured image and automatic compact icon rows for its connected chapters in guide order. Chapters retain their Topic title and Previous/Next navigation.

Page settings
The page settings sidebar groups controls under Page title and introduction, Page navigation, Navigation cards, and Site menu and guides. Related pages has its own panel.

The standard templates set title and automatic-card presentation consistently. Reading-menu switches change the available space without changing title appearance. Editors can write an introduction, manage reading menus and guide settings, and select related pages. Existing title/card overrides remain stored for custom and legacy layouts; saved Site Editor templates retain their own markup. No workflow plugin is required.

Content patterns
Pages and posts have 38 content patterns. The categories are:
- Cards and panels
- Text and columns
- Images and introductions
- Lists and checklists
- Links
- Tabs and accordions
- Steps and processes
- Comparisons and tables
- Notices and callouts
- News and events
- Contact and support

Patterns may appear in more than one relevant category. Search keywords describe features such as card, icon, numbered, image, column, feature, callout, box and tab.

Text columns provides two columns, three columns or fit available space, with optional separators. Comparison cards includes a Show icons option. Select the relevant pattern or group and use Block > Pattern layout to change these options.

Outlined text card provides a neutral bordered container with padding and a transparent background. Add ordinary headings, paragraphs, lists and optional links. It does not require a destination link.

The full categorized list, descriptions, registered identifiers and compatibility entries are in docs/pattern-catalogue.md.

Template patterns
Template and template-part editing includes the shared content patterns and seven additional structural patterns. These are grouped under Header and site navigation, Page and section navigation, and Page information.

Generated layout blocks provide functions such as breadcrumbs, page titles, automatic navigation cards, reading menus and page information. These are available for template development; ordinary page content uses the content-pattern catalogue.

Navigation page setup
On an empty page, select the Navigation page template. Open Navigation page setup in the page settings sidebar and choose Insert navigation page starter.

The template supplies automatic child-page cards. The starter adds optional manual related-link content below them. It is available only while the page body is empty and respects block locks and insertion permissions.

Headings and spacing
Main-content section H2s use 2rem text with a short yellow line above the heading. This includes headings introducing entire accordion, card, tab, table, step and text-column sections.

Navigation labels, feedback prompts, individual cards, callouts and framed introductions use their component typography without a heading line. H3 and lower headings have no yellow heading accent. Choose heading levels to reflect the content structure.

Section spacing is 4rem, reduced to 3rem at viewport widths up to 600px. The larger gap sits outside the pattern; its first section heading has no additional top margin. Component padding and ordinary pattern spacing retain their own rhythm.

Related pages and feedback
Select and order related pages in the page settings sidebar. The page-end cards use the selected pages' current titles and explicit excerpts.

The optional B.C. page feedback plugin supplies the page-linked feedback form when available. Selected related pages can display independently of feedback collection.

Site customization
Use the Site Editor for templates, template parts and Global Styles. Saved template and style customizations can override the theme's file-based defaults.

Theme details
- Recommended directory for new installations: bcgov-clarity
- Existing installations: keep the current directory when applying an in-place update
- Block and pattern namespace: bcgov-clarity
- Translation domain: bcgov-clarity
- PHP function and hook prefix: bcgov_clarity_
- JavaScript global prefix: bcgovClarity
- Asset and category prefix: bcgov-clarity-
- Theme licence: GNU General Public License v3 or later

Bundled fonts, design tokens and other assets retain their upstream licences supplied with the theme.

Identifier changes
Clarity uses bcgov-clarity for its technical identifiers. Administrators can open Appearance > Clarity update to scan saved content, review affected records and convert earlier identifiers without terminal or database access. The tool saves private restore copies and skips conflicting edits. Compatibility handling supports old content during the transition. See docs/identifiers.md for the workflow, scope and rollback. Page-setting keys, audience taxonomies, template slugs and the page-feedback integration remain stable.

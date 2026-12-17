Clarity: BC Public Service Web Theme
Version 2.15.51

About Clarity
Clarity is a WordPress block theme for BC Public Service information and services. It provides page layouts, editable content patterns, page-driven navigation and locally hosted BC Sans typography, using bundled B.C. Design System tokens.

Pattern and custom block names describe their purpose without a brand or acronym prefix. Search by features such as card, tab, icon or column. Descriptions identify items included with this site’s theme; custom blocks are grouped under Site components.

Requirements
- WordPress 6.6 or later
- PHP 7.4 or later

Page layouts
- Home: the site's static front page, managed through the shared home layout
- Topic page: explain a topic or help someone complete a task, with optional reading navigation
- Navigation page: help readers find pages within a section, using automatic child-page cards; place a protected Navigation cards block between other content
- Guide overview: turn on This page starts a guide for a Navigation page to connect chapters in reading order

Choose Topic page or Navigation page in Page setup. Clarity hides the native template controls in the page editor. Administrators can still manage shared templates in Appearance → Editor. Existing saved Site Editor templates keep their markup and titles.

Page settings
Short introduction appears first and supplies text beneath the title and in navigation cards. New or changed introductions have a 250-character maximum. Page setup groups Page type, guide settings and Card layout. Select the cards block to change the same layout from the Block tab.

Page icon and image controls how this page appears in its parent’s cards. Location and path groups the parent page, position in the section and full address. Open Change address to edit Page path. Page navigation groups On this page, section navigation and site menu settings.

Open Audience and applicability to edit Written for and Applies to. The two fields keep separate lists of terms. During guided page creation, typing searches existing terms. Administrators retain term management.

Choose parent page opens a searchable page tree. The selected page has a separate Selected badge. Expand a section to see its pages, then select a page name as the parent. The displayed breadcrumb ends at the selected parent. Search results show parent paths to distinguish repeated names. Choose Top-level page for a main section. Address preview uses the selected parent’s path and the current Page path. Once you save a published page, Saved address shows the link WordPress returns. If parent titles and paths differ, open Why the address looks different to see which path belongs to each page. Position in this section affects ordering only. The move takes effect with the normal Save/Update action. The current page and its subpages cannot be selected as destinations.

Position in this section offers First in this section or After another page. The After picker lists the other pages under the selected parent in their saved order and supports searching. Existing placements are derived from that sequence. A new page or a change of parent defaults after the last available sibling, or first when the section is empty. Saving inserts the page at the chosen position. Navigation cards and guide Previous/Next links follow the saved order.

Top-level Navigation pages and guide overviews show their cards without side menus. Create a page selects Show section navigation by default for new subsection Navigation pages. Change it in Finish setup or in the Page navigation panel. Existing pages keep their saved choices. The menu appears beside the blue title when it offers a published destination beyond the breadcrumbs, current page and child cards. It returns automatically when another branch is published if section navigation is enabled. Topic pages can show a section tree on the left and a sticky On this page list of H2 headings on the right. Guide chapters use an ordered chapter menu and Previous/Next links. On narrow screens the menus collapse below the introduction.

On wide screens the section menu, its divider and its collapse button scroll away together. When collapsed, the expand button stays in reach. The right side follows the current heading. Browse topics shows up to three levels per menu section. Pages at level three link directly to their destination. Deeper pages remain available through local menus and cards.

The navigation banner, including its short introduction, fills the available content column. Collapsing the section menu widens that column. The homepage title/image area and feedback background span the screen. Standard article layouts show the optional update date after the content and omit Written for. Saved audience data is retained.

On the static homepage, Page title → Presentation and Page image control the title area. In the Home template, select Page title and introduction to inherit those page choices or choose a template presentation and title image.

Component settings in the selected block toolbar uses a sliders icon, selects the nearest theme component that owns its layout controls and opens the Block sidebar. The adjacent object-group icon, Select entire pattern, selects its enclosing pattern including the heading, without opening the sidebar. That action disappears when the whole pattern is already selected. At viewport widths of 960px or less, both actions use icons with tooltips and accessible names. Ordinary text outside theme components keeps its usual controls.

Guide overviews use a plain blue heading with a yellow underline and compact chapter rows. Navigation layouts retain space below their content before the feedback area. Featured images already assigned to guides remain stored for other supported uses.

Use 1–4 descriptive words for the final name in the address where possible. WordPress confirms the final address on save. Published address changes may require a redirect. Page settings use the normal WordPress Save/Update action. View page reuses the current page’s preview tab; explicit modifier-key clicks retain their normal browser behaviour.

Add a related page opens a searchable page tree with expandable sections. Search matches page names, containing sections and page-path segments. Results and selected pages show their containing section; matching names within the same section also show their path segment. Click a page name to add it. Open Manage related pages to add or reorder links. The sidebar lists every selection with a quick Remove link X. Every related page is listed, with Manage related pages opening the editing window at any count. Up to three links can be selected; changes take effect with the normal Save/Update action. New choices are published pages without a password, excluding the current page and pages already added. Existing unpublished, unavailable or password-protected selections remain editable; their cards stay hidden from visitors.

The standard templates set title and card presentation consistently. Per-page appearance selectors are hidden; saved appearance preferences remain stored and custom or earlier layouts can still render them. Public comments, pingbacks and trackbacks are closed while Clarity is active, and Discussion controls are removed. WordPress editorial Notes remain available on versions that support them. Page feedback is a separate integration.

Guided page creation
Clicking + New in the toolbar opens Add page when the user has permission to create pages. The other dropdown choices remain available. Add page opens a three-step setup for a new, empty page: Page basics, Location and path, and Finish setup. Set the title and page type, preview the introduction beneath the heading, choose a parent or Top-level page, and confirm the position and page path. Finish setup keeps Create draft visible while fields scroll. Finish setup requires a page icon. Optional page settings contains Page image, Written for, Applies to and Site menu/navigation choices. Page basics retains the heading/intro preview for every page type. Navigation pages choose their card layout in a separate Navigation cards row, with its preview alongside on wide screens. Icon cards (2 columns) and Icon cards (3 columns) are explicit layout choices; no extra column selector appears. Audience terms come from the existing controlled lists; an icon must be selected before creating the draft.

Create draft inserts a protected, movable Navigation cards block at the start of a new Navigation page or guide overview, then saves the page and opens the normal editor. Content added after that block appears below the cards; move the block to change its position. Switching Page type to Topic page removes the generated cards while keeping ordinary text and child pages. Existing Topic pages with cards offer Remove navigation cards in Page setup. Back retains choices; Cancel returns to Pages without applying setup choices. Failed saves retain the setup for correction and retry. Existing drafts and published pages open directly in the editor. All chosen values remain editable in Page settings. The guided setup is inactive when the B.C. page workflow integration is active.

Content patterns
Pages and posts have 40 content patterns. The categories are:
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

Text columns provides two columns, three columns or fit available space, with optional separators. Comparison cards starts with two cards; Add card and the existing item actions manage the set. Exactly three cards use three columns when the reading area is wide enough, two at intermediate widths and one in narrow spaces. Comparison cards includes a Show icons option. Select the relevant pattern or group and use Block > Pattern layout to change these options.

Outlined text card provides a neutral bordered container with padding and a transparent background. Add ordinary headings, paragraphs, lists and optional links. It does not require a destination link.

New Icon summaries starts with two items; existing inserted summaries retain their content. Checklist: before you start uses ordinary bullets. Notice symbols follow the notice type: information, success, warning or error. Other icon blocks keep the complete shared collection.

The full categorized list, descriptions, registered identifiers are in docs/pattern-catalogue.md. Editing controls and heading choices are described in docs/pattern-editing.md.

Template patterns
Template and template-part editing includes the shared content patterns and seven additional structural patterns. These are grouped under Header and site navigation, Page and section navigation, and Page information.

Generated layout blocks provide functions such as breadcrumbs, page titles, automatic navigation cards, reading menus and page information. These are available for template development; ordinary page content uses the content-pattern catalogue.

Navigation page setup
On an empty page, select the Navigation page template. Open Page setup in the page settings sidebar and choose Insert navigation page starter.

The starter includes a protected Navigation cards block. Place introductory content above it and supporting content below it. The cards use published child pages and their saved order. The starter is available only while the page body is empty and respects block locks and insertion permissions. The template supplies automatic cards as a fallback for pages without an explicit Navigation cards block.

Headings and spacing
Ordinary content uses H2 at 2rem, H3 at 1.75rem and H4 at 1.5rem, including headings and paragraphs in plain text columns. Main-content section H2s use a short yellow line above the heading. This includes headings introducing entire accordion, card, tab, table, step and text-column sections.

Navigation labels, feedback prompts, individual cards, callouts and framed introductions use their component typography without a heading line. H3 and lower headings have no yellow heading accent. Choose heading levels to reflect the content structure.

Editable component titles retain their visual size when their heading level changes. Audience tabs, Resource groups and Featured update provide an H2–H6 Heading level setting; Event dates offer H2–H5 so session headings can sit one level below. Existing component headings default to H3. New sessions follow their date heading, while existing session headings keep their authored levels. Further headings within each component keep their own hierarchy. Link cards and icon rows with one link make the entire surface clickable, including the description. Cards containing several links or other controls retain individual targets.

Section spacing is 4rem, reduced to 3rem at viewport widths up to 600px. The larger gap sits outside the pattern; its first section heading has no additional top margin. Component padding and ordinary pattern spacing retain their own rhythm.

Related pages and feedback
Select and order related pages in the page settings sidebar. The compact page-end cards follow feedback and use a light neutral section background, white surfaces and a dark blue top border. They use the selected pages’ current titles and explicit short introductions/excerpts, followed by bottom-aligned Written for audience tags. Everyone and other generic all-audience labels are omitted. Cards share the height required by the longest content; selected order and visibility rules remain in use.

Image links use a shallower 21:9 crop when exactly two cards appear in a wide enough container; narrow layouts and other card counts retain 16:9. Icon and sub-link panels share row heights, with simple heading/intro/link groups aligned by subgrid where supported. Step icons use light artwork on the same dark blue marker backgrounds as numbered steps.

Select a link pattern or one of its fields to see brief Links guidance in the editor sidebar. Unlinked single-card titles receive an Add link cue pointing to the native toolbar; multi-link lists retain independent destinations. These hints are not saved into page content.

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

Current identifiers
Clarity uses bcgov-clarity for its technical identifiers. Version 2.15.25 removes old-name conversion, retired pattern/template aliases and migration tools. Sites with earlier names must update affected content before adopting this release. See docs/identifiers.md for the current identifiers and removed support. Existing database content and saved customizations are not rewritten by this release.

Asset loading
Interactive scripts load when rendered blocks need them, including components in shared templates and synced patterns. Plain pages do not load accordion, tab or reading-menu scripts. Shared styles and local BC Sans font definitions remain available in the editor and on the site.

Icon library
The shared icon collection uses Font Awesome Free 7.3.1 (Classic Solid). All 44 original saved icon identifiers remain valid. Bank / pension now displays as Government. The artwork appears in content and navigation automatically. SVGs are bundled locally, with one shared editor catalogue and no Font Awesome icon font, CDN kit or runtime JavaScript library. The collection includes 58 choices. Search accepts descriptive keywords, categories, theme names and Font Awesome names, including multi-word searches. Icon previews render locally in the editor when inserting patterns or changing choices. The mapping, keywords and update details are in docs/icon-library.md; licence attribution is in THIRD-PARTY-NOTICES.txt.

Common patterns
Common patterns appears below All in the pattern inserter and contains ten frequently used patterns. Each remains in its existing purpose category too. Contact: structured details adds individually editable email, phone, address and hours with small local Font Awesome icons. Comparison cards have a per-card Header colour choice: Blue, Green, Red, Yellow or Grey. Use clear headings such as Do and Do not to carry the meaning.

Site-wide notices
Open Appearance → Editor → Patterns → Template parts → Site notice. Add a Notice: information or Notice: warning pattern inside the existing Group, edit the message and save the template part. The shared header places it below Browse topics on every page using that header. Remove the notice's inner content when it is no longer needed; an empty slot is hidden. Customized headers need to include the Site notice template part.

Development tests
Install Node.js 24.18 or later in the 24.x series, with npm 11.16 or later, run npm ci once in the repository folder, then npm test. The suite runs in disposable WordPress/PHP installations and needs no local database or development-site login. See docs/testing.md for coverage, profiles, reports and contribution instructions. GitHub Actions runs the same checks for pull requests. Keep node_modules and test-results out of theme deployment ZIPs; WordPress needs no Node dependencies to serve the theme.

Install/upgrade and extension guidance: docs/upgrades-and-extensions.md. Browser, accessibility and package checks: docs/testing.md.

Page icon selection
Open Page icon and image and select the current icon to change it. During page creation, select Choose page icon. Search matches visual descriptions and topic keywords. Select a tile to apply it; Escape or Cancel retains the current choice.

Navigation card styles
Standard cards retain the pale-blue summary. Plain cards use a white summary without images. Image cards retain optional child-page images, cropped to 144px high, with three columns on wide screens and responsive two/one-column layouts. Existing image selections remain images and are labelled Image cards; choose Plain cards for an image-free layout. Icon cards and Compact icon rows remain available.

Setup feedback
Overlong introductions show a red counter/help message and border. Trying to continue focuses the invalid field and retains the text. Navigation-card controls and example previews are hidden for guide overviews; other Navigation pages show a representative preview for the selected layout. Show section navigation controls the existing section menu preference. Related pages has no capacity counter; its actual selected count remains in the panel title.

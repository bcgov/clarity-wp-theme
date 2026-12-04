Clarity: BC Public Service Web Theme
Version 2.15.16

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

The Page setup panel offers Topic page and Navigation page. Existing Guide and reference assignments keep their identifiers and remain supported. Existing saved Site Editor templates keep their markup and titles.

Page settings
Short introduction appears first and supplies text beneath the title and in navigation cards. Page setup contains purpose, guide settings, Parent page, Position in this section, Page path and a full-address preview. Authors who can edit the page also see Visibility in the site menu in Page setup. Reading navigation and page images appear when relevant. Page icon remains available for incoming icon cards. Related pages and the existing audience terms are optional. Written for and Applies to in guided page creation search existing terms and show those choices on focus; typing cannot create a new term. Administrators retain term management.

Choose parent page opens a searchable page tree. The selected page has a separate Selected badge. Expand a section to see its pages, then select a page name as the parent. The displayed breadcrumb ends at the selected parent. Search results show parent paths to distinguish repeated names. Choose Top-level page for a main section. The full-address preview follows the selected parent and the editable Page path, including after saving. Position in this section affects ordering only. The move takes effect with the normal Save/Update action. The current page and its subpages cannot be selected as destinations.

Position in this section offers First in this section or After another page. The After picker lists the other pages under the selected parent in their saved order and supports searching. Existing placements are derived from that sequence. A new page or a change of parent defaults after the last available sibling, or first when the section is empty. Saving inserts the page at the chosen position. Navigation cards and guide Previous/Next links follow the saved order.

Top-level Navigation pages have no reading-menu controls. Subsection Navigation pages can enable Show section pages; their headings are not indexed. Topic pages can show an H2 contents list and optional Section pages. Section pages and automatic Guide contents sit beside page information above the title divider; their lists expand below it. On this page stays in its own rail. Guide overviews list chapters once, without a duplicate menu. Guide chapters receive Guide contents, a chapter count and Previous/Next automatically.

Navigation-page title backgrounds, the homepage title/image area and the feedback background span the screen, with their text aligned to the shared content margins. Article reading widths remain constrained.

On the static homepage, Page title → Presentation and Page image control the title area. In the Home template, select Page title and introduction to inherit those page choices or choose a template presentation and title image.

Component settings in the selected block toolbar uses a sliders icon, selects the nearest theme component that owns its layout controls and opens the Block sidebar. The adjacent object-group icon, Select entire pattern, selects its enclosing pattern including the heading, without opening the sidebar. That action disappears when the whole pattern is already selected. At viewport widths of 960px or less, both actions use icons with tooltips and accessible names. Ordinary text outside theme components keeps its usual controls.

Guide overviews use a plain blue heading with a yellow underline and compact chapter rows. Navigation layouts retain space below their content before the feedback area. Featured images already assigned to guides remain stored for other supported uses.

Use 1–4 descriptive words for the final name in the address where possible. WordPress confirms the final address on save. Published address changes may require a redirect. Page settings use the normal WordPress Save/Update action.

Add a related page opens a searchable page tree with expandable sections. Search matches page names, containing sections and page-path segments. Results and selected pages show their containing section; matching names within the same section also show their path segment. Click a page name to add it. Move up, Move down and Remove manage the selected list; changes take effect with the normal Save/Update action. New choices are published pages without a password, excluding the current page and pages already added. Existing unpublished, unavailable or password-protected selections remain editable; their cards stay hidden from visitors.

The standard templates set title and card presentation consistently. Per-page appearance selectors are hidden; saved appearance preferences remain stored and custom or earlier layouts can still render them. Public comments, pingbacks and trackbacks are closed while Clarity is active, and Discussion controls are removed. WordPress editorial Notes remain available on versions that support them. Page feedback is a separate integration.

Guided page creation
Add page opens a three-step setup for a new, empty page: Page basics, Location and path, and Finish setup. Set the title and page type, preview the introduction beneath the heading, choose a parent or Top-level page, and confirm the position and page path. Written for, Applies to, the page icon and relevant reading or media choices are optional. Audience terms come from the existing controlled lists; the default icon is Document.

Create draft saves the current new-page record through WordPress and opens the normal editor. Back retains choices; Cancel returns to Pages without applying setup choices. Failed saves retain the setup for correction and retry. Existing drafts and published pages open directly in the editor. All chosen values remain editable in Page settings. The guided setup is inactive when the B.C. page workflow integration is active.

Content patterns
Pages and posts have 39 content patterns. The categories are:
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

The full categorized list, descriptions, registered identifiers and compatibility entries are in docs/pattern-catalogue.md. Editing controls and heading choices are described in docs/pattern-editing.md.

Template patterns
Template and template-part editing includes the shared content patterns and seven additional structural patterns. These are grouped under Header and site navigation, Page and section navigation, and Page information.

Generated layout blocks provide functions such as breadcrumbs, page titles, automatic navigation cards, reading menus and page information. These are available for template development; ordinary page content uses the content-pattern catalogue.

Navigation page setup
On an empty page, select the Navigation page template. Open Navigation page setup in the page settings sidebar and choose Insert navigation page starter.

The starter includes a protected Navigation cards block. Place introductory content above it and supporting content below it. The cards use published child pages and their saved order. The starter is available only while the page body is empty and respects block locks and insertion permissions. The template supplies automatic cards as a fallback for pages without an explicit Navigation cards block.

Headings and spacing
Ordinary content uses H2 at 2rem, H3 at 1.75rem and H4 at 1.5rem, including headings and paragraphs in plain text columns. Main-content section H2s use a short yellow line above the heading. This includes headings introducing entire accordion, card, tab, table, step and text-column sections.

Navigation labels, feedback prompts, individual cards, callouts and framed introductions use their component typography without a heading line. H3 and lower headings have no yellow heading accent. Choose heading levels to reflect the content structure.

Editable component titles retain their visual size when their heading level changes. Audience tabs, Resource groups and Featured update provide an H2–H6 Heading level setting; Event dates offer H2–H5 so session headings can sit one level below. Existing component headings default to H3. New sessions follow their date heading, while existing session headings keep their authored levels. Further headings within each component keep their own hierarchy. Single-link icon and image cards expand the destination into the surrounding card space while keeping descriptions selectable. Cards containing several links or other controls retain individual targets.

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

Identifier changes
Clarity uses bcgov-clarity for its technical identifiers. Administrators can open Appearance > Clarity update to scan saved content, review affected records and convert earlier identifiers without terminal or database access. The tool saves private restore copies and skips conflicting edits. Compatibility handling supports old content during the transition. See docs/identifiers.md for the workflow, scope and rollback. Page-setting keys, audience taxonomies, template slugs and the page-feedback integration remain stable.

Asset loading
Interactive scripts load when rendered blocks need them, including components in shared templates and synced patterns. Plain pages do not load accordion, tab or reading-menu scripts. Shared styles and local BC Sans font definitions remain available in the editor and on the site. Hidden compatibility patterns and earlier template support remain registered for existing content.

Icon library
The shared icon collection uses Font Awesome Free 7.3.1 (Classic Solid). All 44 original saved icon identifiers remain valid. Bank / pension now displays as Government. The artwork appears in content and navigation automatically. SVGs are bundled locally, with one shared editor catalogue and no Font Awesome icon font, CDN kit or runtime JavaScript library. The collection includes 58 choices. Search accepts descriptive keywords, categories, theme names and Font Awesome names, including multi-word searches. Icon previews render locally in the editor when inserting patterns or changing choices. The mapping, keywords and update details are in docs/icon-library.md; licence attribution is in THIRD-PARTY-NOTICES.txt.

Common patterns
Common patterns appears below All in the pattern inserter and contains ten frequently used patterns. Each remains in its existing purpose category too. Contact: structured details adds individually editable email, phone, address and hours with small local Font Awesome icons. Comparison cards have a per-card Header colour choice: Blue, Green, Red, Yellow or Grey. Use clear headings such as Do and Do not to carry the meaning.

Site-wide notices
Open Appearance → Editor → Patterns → Template parts → Site notice. Add a Notice: information or Notice: warning pattern inside the existing Group, edit the message and save the template part. The shared header places it below Browse topics on every page using that header. Remove the notice's inner content when it is no longer needed; an empty slot is hidden. Customized headers need to include the Site notice template part.

Development tests
Install Node.js 24.18 or later in the 24.x series, with npm 11.16 or later, run npm ci once in the repository folder, then npm test. The suite runs in disposable WordPress/PHP installations and needs no local database or development-site login. See docs/testing.md for coverage, profiles, reports and contribution instructions. GitHub Actions runs the same checks for pull requests. Keep node_modules and test-results out of theme deployment ZIPs; WordPress needs no Node dependencies to serve the theme.

Install/upgrade and extension guidance: docs/upgrades-and-extensions.md. Browser, accessibility and package checks: docs/testing.md.

Optional content review: docs/content-review.md.

# Editing content patterns

## Automatic editing indicators

A small red exclamation mark appears in the editing gutter beside a skipped heading level or a link whose destination is exactly `#`. Hover over it or focus it with the keyboard to read the explanation; Escape closes the explanation. Correcting the heading or destination removes the indicator automatically. Named anchors such as `#eligibility` are valid destinations and do not receive this indicator.

Heading checks follow the rendered content order, starting after the page title (H1). Empty heading prompts and editor controls are ignored. Converted accordion titles are summary labels, so their bodies contribute headings without treating those labels as headings. These are editing suggestions, not a complete accessibility or link check. They do not block saving or publishing. Indicators and explanations never become page content or appear on the public site.

## Empty starter fields

New pattern insertions use empty fields with editing prompts for instructional starter copy such as “Add accordion body text”. Prompts appear while editing and are omitted from rendered page text. Example table values, dummy contact details and new event-session instructions also start empty. WordPress supplies its own empty-field prompt for list items, table cells and Details summaries.

Accordion panels, checklists, icon summaries, notices and steps start with empty headings and text fields. Prompts describe the field or give guidance appropriate to the component’s purpose, without assuming a topic. Existing saved pages and copied or duplicated author content retain their text; inserting a fresh pattern does not rewrite older pages. Optional paragraphs, headings, list items and collection items retain their removal controls.

## Flexible starter prompts

Accordion: group inserts three empty panels and Expand all/Collapse all controls, without a section heading. Panel titles show “Accordion panel heading”; bodies show “Add accordion body text”. Add accordion panel uses the same prompts. Add a separate Heading block above the group when the page needs one.

Checklist: before you start and Checklist: with icon start with empty headings and list items. Icon and text and Icon summaries use “Summary heading” and “Add summary text”. Optional headings and list items remain removable.

Callout: main point (previously Callout: with heading, still searchable by that name) starts with a bold Large body paragraph showing “Summarize main point”, followed by “Add supporting information”. Its main point introduces no heading level. Existing callouts retain their saved Heading blocks. Notice headings show “Summarized main point”; their body prompts still guide authors to explain the information, risk, problem or result and any action needed.

Every Steps layout starts with empty step headings and “Add step instructions”, with no starter bullet list. Add lists or other supported content inside a step when needed. Existing step content remains unchanged when switching layout.

Links: compact list starts with one icon and empty text field for an internal page, an external website, a restricted-access resource and a document. The prompts describe each link type; document prompts include file type/size and restricted-link prompts ask who can access it. Enter descriptive link text and add its real destination using the native link controls. Icons remain changeable; add, remove or duplicate rows as needed.

Data table inserts only the managed Table block, without a surrounding section heading or Group. The caption, column headings and data cells start empty. The table still needs a descriptive title and column headings before publishing. Use Table title in the sidebar to enter its caption. A separate page-section heading can be added above the table when needed.

## Inserter previews and generic fields

Content patterns use short, generic prompts for section and column headings, card headings/descriptions, tab labels and tab content. Lists begin with empty items. Tabs do not assume audiences such as Applicants or Reviewers, and column layouts do not assume a service journey. Notice bodies retain guidance suited to their type. Starter copy affects fresh insertions; saved page text and saved prompt attributes are preserved.

The pattern inserter shows filled examples so you can recognize each layout. Selecting a pattern inserts its empty fields and prompts. Fill those fields with your own content. The preview’s example copy does not appear in the inserted pattern or on the public page.

Empty entries in task-link lists and card sublinks show “Link text”. This hint follows their list context, including existing items and newly added items. Ordinary lists retain their native prompt, and explicit custom prompts are preserved. The hint does not add a link or change saved copy.

Normal editing keeps the empty prompts and the existing Add, move, duplicate and remove controls. New columns, cards and tabs follow the same generic-field approach.

## Adding and arranging items

Select a pattern or its collection to find Add card, Add link, Add summary, Add column, Add checklist, Add panel, Add contact method or Add tab. The name describes the item being added. A checklist item is still edited with the native List block controls.

Select an item or text/image inside it to show Move up, Move down, Duplicate and Remove in the collection footer beside Add. A label such as Card 2 of 4 identifies the complete item being managed. Card and column footers use explicit Duplicate card/column and Remove card/column labels. When the collection itself is selected, the footer shows only Add. Item actions remains available in the block toolbar. Move up and Move down change the complete item's position; Duplicate copies its content and clears copied block and converted-section title anchors; Remove asks for confirmation. Helper Groups are not collection items. Undo restores a removed item. Block insertion, movement and removal permissions still apply, including changes made while a menu is open. Steps, tab groups, content sections and event items retain their existing inline controls.

Comparison cards starts with two cards. Add card creates an empty heading, introduction and Requirements list. Exactly three cards use three columns when the containing reading area is at least 58rem wide. Intermediate spaces use two columns; spaces up to 42rem use one. Four cards use the existing two-column grid where space permits.

## Layout settings

Pattern layout uses Columns for text columns, link columns and manual navigation cards. Each retains its supported column counts. Icon summaries uses Layout for List or Two columns. All stack in narrow spaces.

Horizontal steps retains its existing responsive layout: six or more steps stack vertically. Its Layout setting describes this behaviour.

## Ordinary text spacing

Standalone headings and paragraphs and Heading and paragraph use the same 0.75rem gap below headings and 1rem gap between consecutive paragraphs. Ordinary H3 headings start a subsection with 2.5rem above (2rem on screens up to 600px); H4 headings use 1.5rem above. A section wrapper receives the gap when its first heading starts the section, so wrapping content does not add a second gap. First headings at the start of a container have no extra top margin, and consecutive headings remain close.

Ordinary H2/H3/H4 use 32/28/22px at a 16px root size, with 1.25 heading line height. H4 is a deliberate Clarity adjustment from the B.C. Design System’s 24px size; its semantic heading level remains H4. Body typography retains its existing line height. Component titles keep their internal spacing. An author's explicit block margins take precedence. These shared styles apply to existing and newly inserted content.

Ordinary bulleted and numbered lists have 0.75rem above the list and 0.375rem between items. Navigation lists, checklists and other component interiors retain their existing spacing.

## Paste and edit data tables

HTML tables pasted into the editor default to Data table styling and checks. Existing explicit column headings are retained. A first row marked entirely with header cells is treated as a heading row; if no headings are supplied, an empty heading row is added above the data. Data rows, inline formatting, links and merged-cell values are retained. Complete the required title and column headings before publishing; drafts can still be saved. Merged cells and uneven rows remain flagged for correction, without flattening the imported content.

Existing saved tables and copied WordPress table blocks retain their settings. For a standard table, use **Use Data table checks** in **Table headings** to convert it explicitly.

Select a cell and open **Component settings**. **Table editing** appears before the other table settings, with the native WordPress icons and labels: Insert row before/after, Delete row, Insert column before/after and Delete column. The panel identifies the selected cell below the commands. To insert multiple rows, set **Rows to insert** (1–100), then choose Insert row before or after once. The count affects insertion only; Delete row removes one row. The heading row and final column remain protected.

Tab explicitly moves to the next editable table cell; Shift+Tab moves back, including between header, body and footer sections. From the last cell, Tab leaves the table normally; Shift+Tab from the first cell also leaves normally. Other keyboard shortcuts retain their normal behaviour. For complex tables, the native toolbar remains available. Native Undo can reverse table edits.

## Heading levels

Use the Heading level setting for these component titles:

| Component | Available levels | Existing default |
| --- | --- | --- |
| Audience tab | H2–H6 | H3 |
| Resource group | H2–H6 | H3 |
| Event date | H2–H5 | H3 |
| Featured update | H2–H6 | H3 |

Ordinary content, Heading and paragraph, Text columns and Lists: columns retain the normal H2 (2rem), H3 (1.75rem) and H4 (1.5rem) scale.

Select the individual tab, date group or update to change its title level. Ordinary Heading blocks retain their native controls. Heading levels describe the document hierarchy; component titles retain their visual size and existing accent rules.

Add session creates a heading one level below its date group. Add date group follows the first existing date group's level, or H3 in an empty agenda. Existing session headings remain editable Heading blocks and keep their authored levels when the date heading changes.

The page's On this page list continues to use ordinary H2 Heading blocks. Tab labels and date titles do not become contents-list entries.

## Notice symbols

A notice's direct icon follows its type: Information, Check mark, Warning or Error. Its icon picker is hidden while it belongs directly to the notice. Changing the notice type changes the displayed status symbol in the editor and on the site. The saved icon attribute is retained. Standalone icons and icons nested within the notice's content keep the full shared collection.

## Starter content

New Icon summaries contains two empty summary items. Callout: main point uses empty main-point and supporting-text fields. Accordion panels, checklists and process steps use generic prompts; checklist items retain ordinary list editing.

Starter wording and initial item counts affect new insertions. Existing inserted patterns keep their saved content. No database conversion is required.

## Related pages

Selected Related pages follow the feedback area and precede site information. They remain available when feedback is off. Each destination supplies its current title, explicit short introduction/excerpt and Written for audience terms. Everyone appears without a For prefix; other Written for terms retain their audience labels. Applies to terms appear separately with an Applies to prefix.

Audience tags follow the excerpt and align at the bottom. Cards share the height needed by the longest content; their text remains complete. Keep introductions concise. The existing picker, saved order and visibility exclusions are retained. A title provides one native link, with surrounding card space included in its target; descriptions and audience text remain selectable.

## Image links and icon panels

Exactly two Cards: image links use a shallower 21:9 crop when their grid is at least 36rem wide. Other counts and narrower grids retain 16:9. Adding or removing cards updates the crop automatically; saved images, alternative text and links stay intact.

Cards: icons and sublinks stretch to equal heights within each row. Browsers with subgrid align the heading, introduction and link groups for the standard three-part body. Additional body blocks retain a natural layout, with equal outer card heights. No content is hidden to achieve alignment.

Step icons use light artwork on dark blue markers. Connected and horizontal layouts retain circular markers; boxed steps retain square corner markers. The chosen icons and numbered alternatives remain stored. Numbers hides those stored marker icons in every layout, including Horizontal steps; selecting Icons shows them again. Steps without an explicit marker setting use numbers. Icons nested within step content remain visible.

## Link guidance

Selecting an image card, icon/link card, link row or supported link list shows a short Links panel in the editor. A missing single-card title link shows an Add link cue: select the title and use the native toolbar link button. Multi-link panels identify the list items as the individual destinations and allow an optional overview link on the heading. Descriptions remain ordinary text. Guidance is editor-only and does not rewrite saved content or block publishing.


## Switching content layouts

Select the whole Accordion group, Resource tabs, Audience tabs or Icon summaries group. In Content layout, choose Display as: Accordion, Tabs or Icon summaries. The enclosing pattern heading and any supporting text remain outside the converted sections. Content sections then offers the same Display as control for further switches. Select a section to change its title, heading level or icon. All section content stays visible while editing.

The first conversion creates Content sections and Content section blocks; it retains the original nested content. Later switches change presentation only. Original tab and section anchors, nested anchors, icon choices, item order and accordion open state are retained when present. A source without an icon receives Information. Unrecognized item structures, interleaved content and locked source items are not offered for conversion. Synced content and other nested blocks remain nested; the conversion does not expand them. Use native Undo to reverse the initial conversion before saving. Existing content is not converted automatically.

New Featured updates start with Icon. Choose the shared icon in Featured update settings, or choose Solid colour, Photo or Text only. Earlier Theme graphic values now use the document icon, including unavailable-photo fallbacks. Text-only blocks whose visual attribute was omitted remain text-only.

Comparison groups may use a wider Topic layout where there is sufficient space. Other direct body content keeps its usual reading width; comparison cards wrap in smaller spaces. Check pages with and without the section navigator at desktop and mobile widths.

## Selecting component settings

Select text or an image inside a theme component, then choose **Component settings** in the block toolbar. This selects the nearest component that owns the layout controls and opens the Block sidebar. For example, text inside a Step selects Steps; text inside Content sections selects the shared accordion, tabs and icon-summary controls. Incidental Groups around paragraphs are skipped. A pattern heading can resolve its single component too.

Choose the **Select entire pattern** object-group icon beside **Component settings** in the toolbar to select the enclosing pattern with its section heading, for moving, copying or duplicating the whole pattern. Hover over or focus the icon to see its label. The action disappears once the whole pattern is selected. The former Pattern sidebar panel is removed.

**Component settings** uses a sliders icon and opens the Block sidebar. At viewport widths of 960px or less, its visible text is hidden to keep both actions compact; both retain their tooltips and accessible names. **Select entire pattern** changes selection without opening the sidebar. Nested components select their own nearest controls. Selection changes no content or saved attributes. Disabled, content-only and synced-reference boundaries are respected; ordinary content outside recognized components keeps its normal toolbar. The two icons are inline SVGs from Font Awesome Free; no font or external request is added.

## Common patterns

Common patterns is a starting collection below All in the pattern inserter. It cross-lists Outlined text card, Icon summaries, Callout: main point, Notice: information, Notice: warning, Checklist: before you start, Steps: cards, Links: compact list, Accordion: group and Data table. Each keeps its original categories and saved identifier. All retains every available pattern.

## Structured contact information

Choose Contact: structured details under Contact and support. Change the team heading and introduction, then edit the labelled Email, Phone, Address and Hours rows. Update both the displayed email/phone text and its mailto:/tel: destination. Use Add contact method for another row. Select a row or its text and use Item actions to duplicate, move or remove the complete row. Change its label, icon and destination as appropriate. The visible labels carry the meaning; the small Font Awesome icons are decorative. The original contact paragraph pattern remains suitable for short contact instructions.

## Comparison header colours

Select an individual comparison card, or use Component settings from its text, then choose Pattern layout → Header colour. Each card can use Blue, Green, Red, Yellow or Grey independently. Choose clear headings such as Do and Do not; readers should be able to understand the comparison without colour. Header background, heading text, icon and top border change together. Other card content and normal headings retain their existing styles.

The fills and accents use the bundled B.C. Design System tokens. Red and amber text derive from those tokens mixed with the primary text colour; browsers without colour-mix use primary text. All five default text/background pairs exceed 4.5:1.

## Optional content and structural containers

Ordinary headings, paragraphs, images and complete collection items remain removable through native WordPress controls, subject to existing authored locks. Removing all items leaves the collection's Add control available. Item actions targets the complete card, column, panel or contact method, including when its inner text is selected.

Pattern layouts still use structural Groups, classes and nested blocks. Ungrouping a styled container or editing its layout classes can change its presentation. This release does not automatically lock or rewrite existing saved content. Native insertion/removal permissions and the parent rules of dedicated component blocks continue to apply. Generated Navigation cards retain their separate removal protection and restoration workflow.

Link cards and icon rows with exactly one usable link make their whole surface clickable, including the image, icon and description. This uses the existing link and adds no keyboard stops. Navigation cards with grandchild links, or cards containing other controls, keep their separate click targets. The expanded hit area is inactive while editing.

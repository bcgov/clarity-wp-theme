# Pattern rendering

## Component headings

The first direct H2–H6 in an editable component title area retains that component's typography. This covers icon text, notices, callouts, outlined cards, support panels, image cards, manual navigation cards, link rows, checklist items, preparation panels, comparisons, steps and introduction title areas.

Ordinary content, Heading and paragraph, Text columns and Lists: columns use the normal heading scale: H2 is 2rem, H3 is 1.75rem and H4 is 1.5rem. Plain text columns preserve that scale even for their first heading.

The heading level still defines the document structure. Further headings in the same component and headings inside nested content groups retain their own hierarchy. Main-content section H2s retain their 2rem size and existing yellow accent. The existing component exclusions still determine where that accent is omitted.

Component typography is supplied by the existing shared editor and front-end stylesheets. No saved heading level or block markup is rewritten.

## Card link targets

The `render_block_core/group` filter checks existing `bc-image-card` and `bc-quick-tile` Group blocks. WordPress's HTML Tag Processor inspects the rendered markup. Only a card with exactly one usable link and no competing interactive target receives the `bc-single-link-card` class. Placeholder-only, empty and rejected-protocol links do not qualify.

Additional links, buttons, inputs, disclosures, embedded content, editable regions, explicit tab stops and recognized interactive ARIA roles prevent expansion. A saved marker is removed from a recognized card when it no longer qualifies. Scanning stops when the card is known to be ineligible.

CSS expands the existing image-card title link or icon-tile label link into surrounding card space. Description blocks remain above that area so text can be selected. Multiple-link cards retain their ordinary anchors. Native destinations, modifier-click behaviour and keyboard activation stay on those anchors; no click delegation or extra front-end script is used.

The marker is added only to rendered output. Saved block content and validation stay unchanged. Administrative and REST rendering omit this enhancement, and editor CSS continues to disable expanded hit areas. Plain custom markup without an enhancement marker retains its ordinary links.

## Panel paragraph links

Navigation panels retain spacing between description paragraphs. A paragraph's direct, sole-element link receives the bold principal-link treatment. Paragraph position does not make its prose bold. Ordinary inline emphasis and author-supplied formatting are retained.

## Compatibility checks

Check saved and newly inserted examples. Cover one and several links, a linked image, nested controls, keyboard focus, selectable descriptions and phone widths. Change component-title levels in the editor, save and reopen, and confirm that ordinary section H2s and subordinate headings retain their intended treatment.

# Page block-access trial

Patch 26 follows patch 25. It curates the inserter in ordinary Pages editing. Template editing in the Site Editor retains its existing block set. Existing blocks keep their registrations, saved markup and public rendering. Saved content is not migrated.

| Access | Choices |
| --- | --- |
| Everyday content with existing theme defaults | Paragraph, Heading, List, Quote, Image, Gallery, Audio, Video, File, Buttons, Separator, Search |
| Standard configured insertion | Data table; Accordion panel (the styled Details block) |
| Layout flexibility and pattern structure | Group, Row, Stack, Grid, Columns and their children |
| Existing banner support | Cover remains available because the image-banner pattern uses it |
| Theme content components | Steps, Resource tabs, Audience tabs, Content sections, Featured update, Event agenda |
| Contextual components | Step, Resource group, Audience tab, Content section, Event date, Event session; Component icon inside supported containers; Accordion controls inside Groups |
| Technical options, normally administrators | Custom HTML, Shortcode, Code, Preformatted, Math, Classic Block |
| Hidden from new page insertion | Native Accordion, Tabs and Icon duplicates; Media & Text, Pullquote, Poetry, Spacer, More, Page Break, Playlist, blog widgets, social icons, discussion blocks and template-only blocks |
| Embeds for ordinary authors | Generic Embed, YouTube, Vimeo and WordPress tiles |
| Embeds for technical users | Existing provider tiles |
| Other plugin namespaces | Retained for an explicit integration review |

Data table remains core/table and Accordion panel remains core/details. Their default variations change the insertion choice without unregistering either block. Existing generic tables and Details remain editable. Use the complete Accordion pattern when several panels need shared Expand all and Collapse all controls. Media & Text's common composition is covered by Introduction: image and text; Gallery remains available because the theme has no dedicated gallery pattern.

The technical default checks manage_options; a developer can change the bcgov_clarity_technical_blocks_allowed filter to use a dedicated capability. No capabilities are granted or removed. Administrators editing normal pages use the same content set plus the technical options. Existing stricter allowed-block settings are respected. New blocks from unrelated plugins remain available pending review.

This trial limits insertion choices. It is not content authorization or an embed-provider security policy. Pasted URLs still follow WordPress's embedding rules. Existing hidden blocks continue rendering and can be edited; duplicating or reinserting a hidden block may be unavailable.

For a developer opt-out, return false from bcgov_clarity_block_access_enabled. Reversing patch 26 also removes the trial without removing patch 25's new content-layout blocks.

## Checks on the development site

1. With an editor account, insert Paragraph, Heading, Image, Gallery, Data table, Accordion: group, Icon summaries, Steps, Resource tabs, Audience tabs, Content sections, Featured update and Event agenda.
2. Check every Add item button, duplication and movement control. In Steps, switch to icon markers and change an icon. Check that Component icon is available inside a Group or Step and absent at the page root.
3. Confirm Data table appears as the normal table choice and its required title is visible. Confirm Accordion panel appears instead of generic Details.
4. Confirm native Accordion, Tabs and Icon duplicates, template blocks and technical options are absent from the editor account's page inserter. Existing instances should still edit and render.
5. With an administrator account, confirm technical options are present in Pages. In the Site Editor, confirm the normal template block set is intact.
6. Check pattern search and paste a copy of an existing pattern. Confirm no content is removed and saved pages retain their layout.

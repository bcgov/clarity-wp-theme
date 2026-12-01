# Icon library

Clarity bundles a curated subset of Font Awesome Free 7.3.1, using the Classic Solid style. All 44 existing content-icon choices retain their saved identifiers and plain-language labels. Their artwork updates automatically on render, including previously saved patterns, notices, guide cards and page-icon settings. No database conversion or re-selection is required.

## Content icon mapping

| Picker label | Saved theme identifier | Font Awesome Free icon |
| --- | --- | --- |
| Accessibility | `accessibility` | [`universal-access`](https://fontawesome.com/icons/universal-access?s=solid) |
| Arrow right / go to | `arrow-right` | [`arrow-right`](https://fontawesome.com/icons/arrow-right?s=solid) |
| Award / recognition | `award` | [`award`](https://fontawesome.com/icons/award?s=solid) |
| Bank / pension | `bank` | [`building-columns`](https://fontawesome.com/icons/building-columns?s=solid) |
| Book / learning | `book` | [`book-open`](https://fontawesome.com/icons/book-open?s=solid) |
| Briefcase / jobs | `briefcase` | [`briefcase`](https://fontawesome.com/icons/briefcase?s=solid) |
| Building / workplace | `building` | [`building`](https://fontawesome.com/icons/building?s=solid) |
| Calendar | `calendar` | [`calendar-days`](https://fontawesome.com/icons/calendar-days?s=solid) |
| Chart / performance | `chart` | [`chart-line`](https://fontawesome.com/icons/chart-line?s=solid) |
| Chat / feedback | `chat` | [`comment-dots`](https://fontawesome.com/icons/comment-dots?s=solid) |
| Check mark | `check` | [`circle-check`](https://fontawesome.com/icons/circle-check?s=solid) |
| Clipboard / checklist | `clipboard` | [`clipboard-list`](https://fontawesome.com/icons/clipboard-list?s=solid) |
| Clock | `clock` | [`clock`](https://fontawesome.com/icons/clock?s=solid) |
| Contact | `contact` | [`envelope`](https://fontawesome.com/icons/envelope?s=solid) |
| Document | `document` | [`file-lines`](https://fontawesome.com/icons/file-lines?s=solid) |
| Download | `download` | [`download`](https://fontawesome.com/icons/download?s=solid) |
| Error | `error` | [`circle-xmark`](https://fontawesome.com/icons/circle-xmark?s=solid) |
| External link | `external-link` | [`arrow-up-right-from-square`](https://fontawesome.com/icons/arrow-up-right-from-square?s=solid) |
| Folder / resources | `folder` | [`folder`](https://fontawesome.com/icons/folder?s=solid) |
| Globe / website | `globe` | [`globe`](https://fontawesome.com/icons/globe?s=solid) |
| Graduation / training | `graduation` | [`graduation-cap`](https://fontawesome.com/icons/graduation-cap?s=solid) |
| Heart / well-being | `heart` | [`heart`](https://fontawesome.com/icons/heart?s=solid) |
| Help / question | `help` | [`circle-question`](https://fontawesome.com/icons/circle-question?s=solid) |
| Home | `home` | [`house`](https://fontawesome.com/icons/house?s=solid) |
| Information | `info` | [`circle-info`](https://fontawesome.com/icons/circle-info?s=solid) |
| Key / access | `key` | [`key`](https://fontawesome.com/icons/key?s=solid) |
| Laptop / telework | `laptop` | [`laptop`](https://fontawesome.com/icons/laptop?s=solid) |
| Leaf / environment | `leaf` | [`leaf`](https://fontawesome.com/icons/leaf?s=solid) |
| Light bulb / ideas | `lightbulb` | [`lightbulb`](https://fontawesome.com/icons/lightbulb?s=solid) |
| Link | `link` | [`link`](https://fontawesome.com/icons/link?s=solid) |
| Location | `location` | [`location-dot`](https://fontawesome.com/icons/location-dot?s=solid) |
| Lock / privacy | `lock` | [`lock`](https://fontawesome.com/icons/lock?s=solid) |
| People / team | `people` | [`users`](https://fontawesome.com/icons/users?s=solid) |
| Person / profile | `person` | [`user`](https://fontawesome.com/icons/user?s=solid) |
| Phone | `phone` | [`phone`](https://fontawesome.com/icons/phone?s=solid) |
| Refresh / update | `refresh` | [`arrows-rotate`](https://fontawesome.com/icons/arrows-rotate?s=solid) |
| Search | `search` | [`magnifying-glass`](https://fontawesome.com/icons/magnifying-glass?s=solid) |
| Settings | `settings` | [`sliders`](https://fontawesome.com/icons/sliders?s=solid) |
| Shield / safety | `shield` | [`shield-halved`](https://fontawesome.com/icons/shield-halved?s=solid) |
| Star / favourite | `star` | [`star`](https://fontawesome.com/icons/star?s=solid) |
| Tools | `tools` | [`screwdriver-wrench`](https://fontawesome.com/icons/screwdriver-wrench?s=solid) |
| Upload | `upload` | [`upload`](https://fontawesome.com/icons/upload?s=solid) |
| Wallet / pay | `wallet` | [`wallet`](https://fontawesome.com/icons/wallet?s=solid) |
| Warning | `warning` | [`triangle-exclamation`](https://fontawesome.com/icons/triangle-exclamation?s=solid) |

## Navigation icons

Theme-drawn card arrows, guide Previous/Next arrows, reading-menu chevrons and global-menu controls use the same Free Solid family. Five additional utilities are bundled: arrow-left, chevron-down, chevron-left, chevron-right and xmark. They do not expand the author-facing collection. WordPress's own editor controls retain their native icons.

## Rendering and asset loading

The selected path data and view boxes live in `inc/font-awesome-icons.php` and are loaded once per PHP request. SVGs use `currentColor`, no stroke, `aria-hidden="true"` and `focusable="false"`. Labels and button/link names carry their meaning. The original view boxes and path geometry are retained, including the visible overflow used for optical overshoot in some Font Awesome shapes. Existing theme sizing, colours and spacing continue to apply.

The theme loads no Font Awesome font files, CDN kit or runtime JavaScript library. Public pages contain only their rendered SVGs and the global menu's four small utility definitions. The editor serializes one shared icon catalogue for the block and page-icon pickers; both retain their existing public option-array properties. Search accepts the theme label, saved identifier and Font Awesome name. New options carry viewBox/fill/stroke metadata; the picker still accepts older stroke-based option objects.

## Source and updates

`theme-sources.json` pins the official `@fortawesome/free-solid-svg-icons` package version, tarball, integrity hash, content mapping and navigation utilities. The bundled paths and view boxes are copied without modification from the integrity-verified package. Icons are licensed under CC BY 4.0; attribution and the upstream licence are included in `THIRD-PARTY-NOTICES.txt` and `licenses/font-awesome-free.txt`.

When updating the subset, verify the official package integrity, keep saved theme identifiers stable, check every mapped icon is present in Free Solid, and update provenance and attribution together. Verify non-square previews, optical overshoot, colour inheritance, keyboard selection, old saved blocks, page-icon metadata and navigation controls in the supported WordPress versions.

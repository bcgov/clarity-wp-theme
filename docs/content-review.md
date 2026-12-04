# Review page content

The optional Review content panel helps editors check heading levels, link destinations and recognizable unfinished text. Suggestions do not change content or add restrictions on saving or publishing. Existing required Data table checks continue to apply.

## Run a review

1. Open the page settings in the editor.
2. Open **Review content** and select **Run review**.
3. Check each suggestion in context. Expand **Heading outline** to see the headings in reading order.

The review uses the current title, introduction and block content, including unsaved edits. Page settings and referenced synced content come from their saved versions. Save changes to those settings or shared sources before reviewing them.

Editing the title, introduction or blocks marks the results as out of date. Run the review again when you want updated results. It does not scan automatically while you type or select blocks. Suggestions remain in page settings and never become page copy.

## Checks

| Area | Suggestions |
| --- | --- |
| Headings | Missing page title, empty content headings, extra Heading 1 and upward jumps that skip a heading level. The page title is assumed to supply Heading 1. Returning from a deeper heading to a parent level is allowed. |
| Links | Missing destinations, `#` destinations, unnamed links, clearly unsafe URL schemes, unreadable absolute website URLs, example website hosts and fragment-only anchors with no matching target in the reviewed content. |
| Sample text | Explicit markers such as `[Add details]`, `[Insert text]`, `[Replace name]`, `Lorem ipsum` and `add file size`. Inline formatting does not hide these markers. Code examples are excluded. |

Heading checks use rendered block output. This includes ordinary headings, card and step headings, component titles, event content, converted content sections and published synced or registered patterns. Accordion summaries remain summaries; they are not counted as headings. Native synced-pattern overrides are retained.

The outline covers block output before front-end scripts enhance tabs and other interactions. It does not establish the complete accessible outline of a customized template. It cannot decide whether one section belongs conceptually under another.

Example website detection matches `example.com`, `example.org`, `example.net`, `example.invalid` and their subdomains. A URL containing one of those strings in its path or query is not treated as an example host.

## Interpret suggestions

A suggestion identifies something to check. It does not establish that the content is wrong. For example, a `#` link may intentionally return to the top, an anchor may be supplied by a template, and a tutorial may intentionally quote sample text. Use List View or the editor's Find command to locate the quoted text.

The review does not request link destinations or establish that a website is available. It is not a broken-link crawler, spelling checker, plain-language assessment, accessibility audit or approval workflow.

## Scope and limits

The review covers the introduction and block content. Full templates, navigation blocks, Query blocks and Post Content/Post Template blocks are omitted; the panel reports their presence. Check their output in the page preview. Final shortcode output and arbitrary plugin transformations after block rendering are outside this review.

Referenced content is checked from its saved, published source. Draft or password-protected synced sources are not exposed. Plugin-specific dynamic blocks use their registered renderers and may need additional integration testing.

Requests are bounded to one MiB of submitted block content, 2,000 traversed blocks, 20 nesting/reference levels and two MiB of rendered markup. Reference cycles or malformed references stop the review with a message. The browser processes up to 30,000 nodes and displays at most 50 suggestions and 200 outline entries. Limits are reported; they do not prevent normal editing or saving.

## Processing and permissions

The panel is loaded only for supported post editors. Its script is not added to public page views. One click serializes the current blocks and sends one authenticated POST request to `bcgov-clarity/v1/content-review`. The caller must be allowed to edit that supported page. WordPress supplies the editor's normal REST authentication.

Rendering uses a temporary copy of the post. The endpoint writes no post content, metadata or review results. It restores the previous WordPress post context even after a renderer fails and returns a private, non-cacheable response. Repeated referenced sources share parsed trees within the request's preflight. No persistent review cache or background job is introduced.

The browser analyzes the returned markup inside an inert template, then renders findings as ordinary React text. It does not insert the reviewed HTML into the editor or execute its scripts. Results are held only for the current editor session.

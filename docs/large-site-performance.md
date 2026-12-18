# Clarity 2.15.52 large-site performance

18 December 2026

**Start with the page hierarchy used by the mega menu and section navigation.** Even with the same 40 menu entries, the topic took about five times as long to render at 5,000 pages as it did at 100. The topic's HTML size stayed constant. The next priority is the page list that the editor downloads when choosing a parent or a related page.

## Where the time went

These are median milliseconds from the main WordPress query through template rendering. Peak memory includes WordPress startup. The control uses the same topic and sidebar with only the mega menu renderer disabled.

| Published pages | Menu entries | Topic (ms) | Cards page (ms) | Guide chapter (ms) | Control (ms) | Topic peak (MiB) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 40 | 185 | 156 | 136 | 171 | 42.6 |
| 1,000 | 40 | 367 | 303 | 247 | 212 | 49.7 |
| 5,000 | 40 | 938 | 1,000 | 854 | 335 | 85.2 |
| 5,000 | 500 | 895 | 1,015 | 946 | 365 | 85.2 |
| 5,000 | 4,940 | 1,721 | 1,779 | 1,521 | 347 | 88.2 |

The three templates kept the same query counts at every size. Topics and chapters used 15 each. Navigation pages used 17, including two queries for the cards. A single query can still return thousands of records.

At 5,000 pages with 40 menu entries, the topic took 938 ms. The menu block took 724 ms. Turning it off brought the topic to 335 ms. Some work moved to the title and section navigation because the menu had already populated WordPress caches in the normal run.

WordPress passed two collections of 5,000 pages through its page query filter. The section list kept 83 descendants and the chapter list kept eight. With the menu disabled, one 5,000-page collection remained on the topic. Those counts include cached results and do not imply two separate database reads. The cards themselves retrieved 12 children and 60 grandchildren. Their block took 55 ms of the 1,000 ms navigation page render.

## What happens when the menu gets wider

At 5,000 pages, moving records from level four to level three changed the menu payload on every tested template. The last row is an extreme case. The third-level count refers to one of four equally populated branches.

| Total menu entries | Links in one third-level panel | Menu bytes | Topic HTML bytes | Topic gzip estimate (bytes) |
| ---: | ---: | ---: | ---: | ---: |
| 40 | 2 | 11,291 | 124,952 | 13,432 |
| 500 | 117 | 124,451 | 238,112 | 21,446 |
| 4,940 | 1,227 | 1,232,695 | 1,346,356 | 84,688 |

The 40-entry and 500-entry timing ranges overlap. The small difference in their medians is inconclusive. The extra 113,160 bytes of HTML are measurable.

The three-level limit controls depth. Each visible entry still contributes to the fallback links and the data used by the interactive menu. Compression reduces transfer size while the browser still has to parse both representations.

## What writers experience

Each picker requests up to 100 records at a time, with up to three requests in flight after the first. The table shows raw JSON bytes and local browser work. Paired figures list the parent picker first and related pages second.

| Pages | Requests per picker | Parent bytes | Related bytes | Build list (ms) | Search (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 1 | 13,735 | 16,935 | 0.8 / 1.1 | 0 / 0 |
| 1,000 | 10 | 142,447 | 174,447 | 6.8 / 8.1 | 0.7 / 0.4 |
| 5,000 | 50 | 726,487 | 886,487 | 59.8 / 30.5 | 3 / 1.8 |

A zero in the search column means the time rounded to zero at browser timer precision. The browser received all expected records and found the last generated page. New requests and transferred data are the first things to reduce. Local filtering already takes only a few milliseconds once the list has loaded.

## What to change first

1. **Limit the records used for navigation.** Test a lightweight hierarchy shared within each request. Fetch the fields and metadata needed for visible branches. Preserve page order, permissions, visibility filters, protected content, translated links, guide sequences and the fallback menu. Verify moves and edits appear immediately. Compare both the normal topic and the control.
2. **Load editor results on demand.** Request the current path and first level when a picker opens. Fetch branches as writers expand them and search on the server. Retest duplicate titles, unpublished pages, protected pages and exclusions for the current page and its descendants.
3. **Keep the reading index and card presentation as they are for now.** The active heading was correct at all 60 tested jumps across five desktop scenarios. The card block continued to use two queries. Retest larger card grids and mobile layouts separately if those change.

## How to read the numbers

The primary run used WordPress 7.1.3, PHP 8.3.37, Node 24.24.0 and Chromium 158 on Linux. A compatibility run on WordPress 6.6.12 and PHP 7.4.33 showed the same growth pattern at 40 and 4,940 menu entries. At 40 entries the minimum profile's topic rose from 172 ms at 100 pages to 1,112 ms at 5,000.

The disposable WordPress Playground site used SQLite, WebAssembly PHP, synthetic English content, and the default Clarity header. The fixed branch included an 80-heading topic, 12 navigation cards with five child links each and chapter four of an eight-chapter guide. Other branches grew independently. Each template had one warm-up and three separate measured requests. Timings varied across runs.

Chromium replayed captured HTML with local theme assets at 1440 × 900. The picker test dispatched the WordPress REST collections in one PHP boot per picker, then replayed the responses through Clarity's loader, model and search functions. It excludes actual network delays and full editor rendering.

Use these numbers to compare code changes on the same setup. They cannot predict live response times, concurrent capacity or a safe production page limit. Before launch, repeat representative requests on staging with the actual database, plugins, cache settings, editorial roles and expected traffic. Include cold and warm responses, peak memory and the 95th percentile under load.

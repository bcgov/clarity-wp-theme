# Testing the theme

Patch 33 introduced development tooling and automated checks to the repository. WordPress does not load these test files during normal use, and editors use the same controls and workflows.

## Run the checks

Install a current [Node.js 24.x release](https://nodejs.org/en/download) (at least 24.18.0) with npm 11.16.0 or later, and open a terminal in the theme's repository folder. Install the locked development dependencies once, and again after the lockfile changes:

```sh
npm ci
```

Run the PHP and editor regression suite with:

```sh
npm test
```

This runs syntax/configuration checks, then both WordPress/PHP profiles in `tests/profiles.json`:

| Profile | WordPress | PHP |
| --- | --- | --- |
| minimum | 6.6.12 | 7.4 |
| development | 7.1.3 | 8.3 |

The minimum profile exercises the supported 6.6 version family. The development profile matches the current development-site version. Both WordPress versions are pinned. Update the development profile deliberately when upgrading the site; the workflow reads the same profile names, and the runner verifies the actual runtime versions.

Playground creates a fresh temporary WordPress installation and SQLite database for each profile. Tests use generated example content and accounts. They do not connect to an existing WordPress site. No separate PHP installation, database server, Docker or site credentials are required. The first run needs internet access to download WordPress and the PHP runtime; allow several minutes. Dependency installation also needs the npm registry.

On Windows, install a current 24.x release using the official Windows installer, then close and reopen PowerShell. Check `node -v` and `npm -v` before rerunning `npm ci` and `npm test`. The download page may default to a newer major release; choose the 24.x series for this test suite. Installing a Node release also supplies npm. If the terminal still reports an old version, use `Get-Command node -All` and `Get-Command npm -All` to identify which installation it is finding.

The runner uses Node argument arrays and separate host/virtual mount arguments to support paths containing spaces or Windows drive letters. The suite has been exercised on Linux. Contributor-provided PowerShell output also confirms all 407 patch-47 checks passing on Windows with Node 24.23.0, npm 11.21.3 and Playwright Chromium 159.0.8154.6. If PowerShell blocks `npm.ps1`, use `npm.cmd ci` and `npm.cmd test`.

For a shorter run:

```sh
npm run test:static
npm test -- --profile=minimum
npm test -- --profile=development
```

The package engines and `.npmrc` stop installation on unsupported Node/npm versions. `npm test` also checks versions before starting WordPress and gives an upgrade message.

A failed assertion, missing dependency/export, PHP startup error or unexpected runtime version exits with a nonzero status. The default command attempts the other profile after a profile fails. An invalid profile name fails immediately. Each profile starts with a fresh report directory, so an earlier success cannot mask a failed run. Avoid running two copies of the same profile concurrently in one checkout.

## Coverage

| Layer | Checks |
| --- | --- |
| Static | Theme JavaScript and test-module syntax, stylesheet syntax, theme/configuration JSON, workflow YAML and matrix consistency. |
| WordPress integration | PHP syntax in the selected runtime, theme/editor registrations and dependencies, managed tables and shared-reference cycles, actual REST draft/publication and metadata saves, parent validation, sibling ordering and lock conflicts, administrator/editor/anonymous permissions, taxonomy assignments and Common patterns categories. |
| Native editor | Every registered theme pattern parses, saves and reloads through the matching WordPress block library; all theme server blocks have editor registrations. Content conversions preserve section titles and bodies. Featured update insertions and previews retain their icon defaults and editable icon value. |
| Editor controls | Native component and whole-pattern toolbar selection, preserved content and nesting/lock/reference boundaries, parent and related-page eligibility, search ranking, controlled audience values, visible Selected badge and audience choices on focus, parent-path updates, starter eligibility, item-control eligibility and movement, icon search, previews and sidebar observer behaviour. |
| Performance | Parser-call budgets for nested and shared content, one title parse per catalogue entry, stable derived metadata and avoided full-tree reads, preview-only child subscriptions and filtered/batched sidebar scans. |

Performance checks enforce repeatable work budgets. Millisecond measurements are saved as informational data and do not decide whether CI passes.

The integration tests execute actual WordPress code. JavaScript tests load that runtime's exported WordPress/editor scripts into JSDOM, use native components for selected interactions and controlled selector doubles for isolated logic/performance checks. Test-only copies expose a few lexical functions at their module boundary; no public testing API or product-code change is needed.

## Reports and failures

Reports are written under `test-results/minimum/` and `test-results/development/`:

- `wordpress.log`: Playground boot and PHP execution output.
- `php.json`: named PHP checks and failures, plus actual WordPress/PHP versions.
- `editor.json`: named JavaScript checks and failures, plus informational timings.
- `performance.json`: PHP parser counts and informational timings.
- `runner-error.txt`: profile setup, export or process failure, when present.
- `scripts.json`, `patterns.json`, `blocks.json`: disposable exports used by the native-editor tests.

Read the first failed check and its expected/actual values. A download or boot failure is an infrastructure failure; check the log and connectivity before changing assertions. Reproduce a regression with the same profile locally. Keep expected results tied to intended behaviour rather than copying a broken implementation's output.

`node_modules/` and `test-results/` are ignored by Git and are not required on the WordPress server. Keep them out of deployment ZIPs. No build step or Node dependency is needed to serve the theme.

## Pull requests

`.github/workflows/theme-tests.yml` runs both profiles independently for pull requests, pushes to `main` and `workflow-theme`, and manual workflow runs. It installs the locked dependencies with `npm ci`, runs the same local command for each profile, and retains reports for seven days, including failed runs. The two profile jobs can complete independently.

The workflow uses read-only repository permissions, a normal `pull_request` trigger and actions pinned to commit SHAs. It requires no repository secrets or development-site login. Repository or organization settings may require approval for a fork's first run or restrict permitted actions.

After the workflow has run on GitHub, a repository administrator can make both profile checks required in branch rules. Adding the workflow file alone does not configure merge protection. The hosted workflow has not been executed from this workspace; the same commands have been run locally.

## Maintaining tests and dependencies

- Add a failing example for a bug, then verify the fix makes it pass. Keep PHP cases in `tests/php/integration.php` and editor cases in `tests/js/editor.test.mjs`; shared helpers live beside them.
- Assert preserved content and user-visible behaviour as well as registration or markup validity. Extend the suite when a new component, permission or integration is added.
- Use a representative fixture for a performance regression. Prefer parser/read/scan counts to time limits. Keep timing output informational.
- Update dependencies and `package-lock.json` together, then run `npm ci`, `npm test` and `npm audit`. Never copy a machine-specific `node_modules` folder into the repository.
- The pinned Playground dependency currently needs patched transitive versions of `ws`, `qs` and `isomorphic-git`. The exact overrides are recorded in `package.json`; reassess them when updating Playground. The final lockfile was checked with `npm audit` when this patch was prepared.
- Add new profile names to the workflow matrix as well as `tests/profiles.json`; the static suite verifies they agree.

## Patch verification

Patch 33 initially passed all four static checks and 134 named checks per WordPress profile (32 PHP and 102 editor checks), including all 67 theme patterns. It was run after a clean `npm ci` install. Disposable copies with a deliberate JavaScript syntax error, doubled page-title parsing and disabled table validation each failed as expected. Restoring the editor fault returned that suite to a passing state. The dependency audit reported zero known vulnerabilities for the prepared lockfile.

Patch 35 passed six static checks and 137 named checks per profile (32 PHP and 105 editor checks), including native step layout/marker save-and-reload checks. The final development-profile boot used the pinned WordPress 7.1.3 release ZIP directly after the release metadata API became unavailable; the exported runtime was verified as WordPress 7.1.3/PHP 8.3 before running the editor suite.

Separate Chromium 131 fixtures reproduced the original double-marker problem before the CSS change, then passed 216 combinations of step layout, marker mode (including an omitted/default value), item count, editor/published markup and viewport width. They also checked that icons inside step content remain visible. Native toolbar markup was checked at 375, 782, 960, 961 and 1440px: the Component settings label fits on wider screens and both shortcuts remain compact at narrow widths. These fixtures use the theme styles and representative markup, not a complete installed-site editor session.

Patch 36 passed seven static checks and 137 named checks per WordPress profile (281 total), using the configured, verified releases via their pinned ZIP URLs. A separate Chromium 131 fixture reproduced the original 12px/24px spacing mismatch, then passed 60 combinations of heading level (H2–H6), viewport width, published/native-editor markup and authored spacing overrides. The editor fixture used the native BlockList markup and WordPress-generated root layout styles. Both authoring routes produced 12px immediately below headings, the normal 24px paragraph gap and identical inherited text line heights at the default root size.

## Separate checks

This is an initial regression suite, not complete test coverage. JSDOM does not establish rendered geometry, responsive layout, screen-reader behaviour, colour contrast or full keyboard accessibility. The suite does not profile the production host, MySQL/MariaDB, caching or installed companion-plugin implementations. Keep browser/device and installed-workflow acceptance checks alongside these automated checks. The committed browser and package layers below complement these checks.

References: [WordPress Playground CLI](https://github.com/WordPress/wordpress-playground/tree/trunk/packages/playground/cli) and [GitHub Actions for Node.js](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs).

Navigation-card regressions cover native removal and movement locks, inherited template movement locks, one-block restoration without content replacement, role-specific unlocking, nested/synced placement and template fallback in both old and new rendering orders. Native locks do not protect an enclosing Group from deletion; recovery and published fallback cover that case.

Navigation preview checks verify inactive title and grandchild links, retained readable text and working published destinations. The editor request must not persist its preview flag. Browser geometry checks cover per-row card heights, narrow single-column cards, text enlargement and unchanged alternative layouts.

The text-hierarchy contract uses 32/28/22px H2/H3/H4 sizes, compact 1.25 heading leading, 12px below headings and 16px between paragraphs. Browser checks compare standalone, wrapped and native editor text, authored margins, component titles, responsive layouts and introduction widths with and without reading navigation.

Table regression checks run native HTML conversion, saved-table reloads, header and merged-cell preservation, and row/column edits with immutable source attributes. Native browser interaction checks cover the selected-cell controls, current text retention, required headings and Tab navigation.

Table navigation regressions cover roving tabindex, forward/backward movement across table sections and normal boundary exit. Bulk insertion checks retain original data and independent row cells, validate the quantity and keep row-heading semantics. Native browser checks confirm Table editing is the first panel and that 20 rows can be inserted with one command while Meta Boxes remains outside the table focus path.

Performance regression budgets cover 500-row table normalization and analysis, cache invalidation on row replacement or row-heading changes, metadata-only component resolution, single-pass page-order labels and late server-side validation failures. See [Performance review](performance-review.md) for the cleanup scope and isolated operation counts.

Server efficiency checks cover cold guide metadata queries, guide-card query selection, repeated-source parsing, unique heading anchors, in-request source/metadata changes, nested guide boundaries, menu visibility and front-page flattening. These run in both PHP profiles and record operation counts in performance.json.

Pattern-control regressions cover every collection-bearing registered pattern across 14 families, native item insertion and save/reload, commands using the active editor registry, closest-item detection from nested text, helper-Group exclusion, empty collections, optional removal, stale permissions, controlled-reference boundaries and duplicate anchors. Catalogue/README counts are checked against native registrations. Separate native browser fixtures exercise private BlockEditorProvider registries; these fixtures supplied the initial interaction cases for the committed browser layer below.

Collection-footer checks require visible move, duplicate and remove commands for all recognized collection families, an Add-only footer when no item is selected, target positions, isolation from other collections and synced-reference boundaries. Browser fixtures check pointer interaction, keyboard activation and removal confirmation without losing the target selection.


## Browser and accessibility checks

Install Chromium after installing npm dependencies, then run either profile or both:

```sh
npm run test:browser:install
npm run test:browser
npm run test:browser -- --profile=minimum
```

On PowerShell use `npm.cmd run test:browser:install` and `npm.cmd run test:browser`. Linux CI installs Chromium and its system dependencies with `npx --no-install playwright install --with-deps chromium`.

The runner starts a disposable local WordPress HTTP server and exercises the actual front-end pages and post editor. The fixture creates a local test administrator with a disposable password. No real site, account or credentials are used. It verifies the same pinned WordPress/PHP versions as the regression runner and shuts down the server afterwards.

Browser cases cover returning header behaviour, focused search and open menus, upward anchors, reading-rail clearance, narrow/short viewports, reduced motion, the no-JavaScript menu, navigation-card row heights, item controls, bulk table insertion, Tab/Shift+Tab, saved introductions and inactive generated links in the editor. Assertions use rendered geometry and native interactions; they do not compare committed pixel-perfect screenshots.

The setup tests cover short screens, the icon picker, publication with movable cards and the saved sidebar in separate scenarios. The sidebar checks include a save as an Editor and template controls in the classic and DataForm inspectors. WordPress 6.6 skips the DataForm case. The JavaScript tests simulate translated labels and field reuse.

Each browser profile has a 25-minute Playwright process limit. Individual tests have two minutes, with four minutes for the card and icon-row test that follows multiple destinations. Keep assertion timeouts separate so a missing control still fails promptly. The package and integration commands retain their 12-minute limits per child process.

The accessibility scans use axe-core's WCAG A/AA tags through WCAG 2.2. Whole-page scans cover the generated topic/navigation examples and the open mobile menu. Editor scanning is scoped to the theme's item controls; it is not an audit of every WordPress admin screen. A passing result establishes only what those automated rules and fixtures cover. Manual keyboard, screen-reader, zoom, text-spacing, high-contrast and site-specific acceptance checks remain necessary.

Reports appear under `test-results/browser/<profile>/`, including axe results, the actual browser version, a Playwright JSON report and failed-test screenshots/traces. Open a trace locally with `npx --no-install playwright show-trace <trace.zip>`. CI retains reports for seven days. Generated examples contain no production content.

Use the browser Playwright installs by default. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` optionally selects a local Chromium when the normal browser download is unavailable; the report records this override and its actual version. This fallback is not evidence that the pinned browser binary has been exercised locally.

## Package installation and upgrade checks

```sh
npm run build:theme
npm run test:package
npm run test:package -- --profile=minimum
npm run audit:dependencies
```

Package tests run independently of the browser tests. They build the current source and the real release commit pinned in `tests/upgrade-baseline.json`, then use WordPress's native installer/updater inside a fresh disposable site. They do not mount the source theme into the path that is being replaced.

The sequence checks fresh installation, baseline activation, upgrade and rollback, including preserved page content, hierarchy/order, metadata, audience terms, synced content, theme settings and Site Editor overrides. Reports appear under `test-results/package/<profile>/`. Each verification uses a new PHP request so it loads the theme files installed by the preceding stage. A missing baseline commit fails with instructions to fetch the repository history.

The package file allowlist excludes tests, npm dependencies, CI and generated output. Its manifest lists the runtime files and SHA-256 digest. See [Installing, upgrading and extending Clarity](upgrades-and-extensions.md) for installed-directory compatibility, staging, backup and rollback guidance. These checks cover the pinned baseline and fixtures; they do not establish every historical upgrade path or plugin combination.

CI runs regression, dependency audit, package and browser checks for both profiles with read-only pull-request permissions. Package checks require the checkout's full Git history. Development dependencies are excluded from the installation ZIP; they do not add processing to the production theme.

An exploratory scan of the broader development-profile editing canvas flagged WordPress RichText markup with `role="document"` and `aria-multiline`/`aria-readonly` attributes (`aria-allowed-attr`). The committed editor scan targets the theme-owned item-action controls and leaves axe rules enabled. That broader admin finding remains a follow-up; the scoped passing result does not establish accessibility of the full block editor.

## Inline editing suggestions and starter prompts

The editor suite checks heading-level jumps, literal `#` links, real anchor links, converted accordion labels, separately stored Featured update destinations and automatic indicator cleanup. It verifies that selection and scrolling do not trigger content rescans, prompts stay out of saved visible text, and real author copy remains unchanged. Every registered pattern must still parse, save and reload with the native WordPress serializers in both profiles.

Browser tests exercise automatic indicators, their gutter placement, focus/hover explanations, Escape dismissal, correction, saving and reloading. A scoped axe check covers the indicator UI. An accordion test verifies that empty prompts remain editable and are absent from public page text.

## Generic pattern prompts

Starter-prompt regressions check empty fields, absent accordion section headings, the standalone table, four compact-link types, emphasized paragraph callouts and list-free starter steps across layouts. They check Add-item factories and verify that existing saved callout/accordion markup is unchanged. Browser coverage edits and publishes real accordion text, exercises the callout main point as a paragraph, and checks compact-link prompts.

## Inserter preview isolation

The content-pattern audit checks empty text fields throughout the component catalogue, including hidden layout variants. Read-only preview regressions check filled sample rendering, unchanged source serialization, independent table cell arrays, authored content/destination retention, registry boundaries and empty new-tab templates. A real inserter browser test checks a visible filled checklist preview and verifies that selecting it inserts empty prompts.

## Large-site performance

Run the optional [large-site benchmark](large-site-performance.md) from a clean checkout after installing the locked dependencies. Install Chromium once if you haven't run the browser suite.

```sh
npm run test:browser:install
npm run test:performance -- --profile=development
```

Use `--profile=minimum` for the compatibility profile or omit the argument to run both sequentially. Each run replaces only the selected profile's files in `test-results/performance/`. Allow several minutes for setup and measurements. The command runs in a disposable WordPress Playground instance and accepts no site address or credentials. Keep the seed scripts in the test environment.

For each profile, open `summary.json` in its results folder. The folder also contains the generated blueprint, a WordPress log, individual samples, captured HTML and REST bodies. Keep a copy of the summary before running a second version. Compare results on the same machine and runtime with other heavy processes stopped. The standard test suite and CI skip this benchmark.

The benchmark checks the correct templates, chapter position, navigation card count, menu sizes, active headings and picker results. Time and memory measurements are diagnostic. The control replaces the mega menu renderer only for that request. A reduction in render time can shift work to another block, so compare the full request too.

- `ms` and `queries` cover the main WordPress query and template rendering after startup. `timings` holds the three measured durations in milliseconds. The block durations are inclusive and can overlap.
- `peakMiB` measures peak PHP usage for the request including startup. `htmlBytes` and `menuBytes` measure uncompressed markup. `gzipBytes` is a local compression estimate of the whole response.
- `collections` records page collection lengths from the WordPress `the_posts` filter before descendant selection. `lists` records final `get_pages` counts. These can include cached data. Neither measures SQL rows read from disk.
- `topics` records the jumps tested, heading position reads and one synchronous third-level menu expansion through a layout read. Browser replay uses local theme files and captured markup, with other network requests blocked.
- `pickers` records a single serial WordPress REST dispatch pass per picker in one PHP boot. Chromium replays those batches through the theme's loader with a mock transport. It measures the median of three model builds and broad searches after a warm-up. This excludes HTTP overhead, full editor startup and painting the results.

## Editor save performance

After installing the test dependencies and Chromium, run the dedicated save benchmark inside the repository.

```sh
npm run test:saves -- --profile=development
```

The runner starts an isolated WordPress Playground site with 5,000 published pages and a draft. It signs in as an Editor and changes disposable content. It never needs a live site URL. Results go to `test-results/saves/development/saves.json`.

The benchmark clicks the editor's save button for a short page, an 80-heading page, a page in a 613-page section, a draft, an introduction change and a move. It invokes WordPress autosave directly to avoid waiting for the timer. Each case has a warm-up and three measured runs. Exclude warm-ups and compare medians on the same machine. Run without other benchmarks when comparing times.

| Field | Meaning |
| --- | --- |
| savedMs | Time from invoking the control until the editor leaves its saving state |
| readyMs | Time through two subsequent animation frames, an estimate of when the editor can repaint |
| orderEndMs | Later of the repaint estimate and the last observed page-order response |
| siblingCalls | Page picker requests during the save and subsequent refresh |

These times overlap. Do not add them. The last response can arrive after writing has resumed. The test asserts that ordinary saves with Location and path closed send no sibling requests. For a move, the lookup needed to choose the new position takes place before the timed save. Test opening the panel and changing the position separately. Site plugins, hosting, network conditions and other writers can affect real save times.

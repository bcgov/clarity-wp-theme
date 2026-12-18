# Installing, upgrading and extending Clarity

## Compatibility

The theme declares WordPress 6.6 or later and PHP 7.4 or later in `style.css`. Automated checks exercise the exact combinations in `tests/profiles.json`; this is evidence for those combinations, not a promise that every intervening release, plugin or hosting configuration has been tested. Node.js and npm requirements apply to development and tests, not the production WordPress server.

This repository does not currently promise a release support duration, response time or security-fix service level. Site owners should agree those responsibilities with the maintaining team before adoption. Record deliberate compatibility changes in the release notes and update the profiles alongside them.

## Build an installation ZIP

From a repository checkout with locked dependencies installed:

```sh
npm run build:theme
```

The ZIP and its file list/SHA-256 manifest appear in `dist/`. The package includes the runtime theme, local fonts, licences and documentation. It excludes tests, development dependencies, CI files and generated reports. Rebuilding the same files with the same theme directory produces the same archive.

### Check for retired files

The build skips the paths in `tools/retired-theme-files.json`. If it finds any, it prints their names and records them under `excluded` in the manifest. It leaves the originals on disk. Add newly retired paths to this list when removing a pattern, template or supporting file. Remove a path from the list before intentionally reusing it.

Use the ZIP from `dist/` for deployment. A manually zipped folder can still contain older patterns. A site that loads the working folder directly can also register them. If you deploy by copying files over an existing directory, check that retired files are gone on the destination.

The default installation directory is `bcgov-clarity`. **An existing site's theme directory must stay the same during an update.** The repository checkout name does not establish the installed directory. Check the site's installed theme directory/stylesheet identifier before building an update. If it differs, build with that existing name:

```sh
npm run build:theme -- --slug=existing-theme-directory
```

The packaged lifecycle test uses the default `bcgov-clarity` identifier. A differently named deployment needs its own staging upgrade check, particularly for Site Editor customizations associated with that name.

## Before updating a live site

Back up the database and installed theme files together. Keep a copy of the installed release and its directory name. Install the candidate package on staging with the site's plugins, customizations and representative content. Check navigation, saved templates, metadata, forms, pattern editing and permissions there.

WordPress stores customized Site Editor templates and template parts in the database. They can continue to override updated theme files. Keep intentional customizations; compare them with the new defaults when an updated layout does not appear. Resetting a customized template is a deliberate site-owner decision, not a routine upgrade step.

The package tests install the current ZIP, install the genuine previous release pinned in `tests/upgrade-baseline.json`, then use WordPress's theme updater to upgrade it. They check existing content, hierarchy, order, metadata, audience terms, synced content, theme settings and saved page/header templates. They then reinstall the baseline package and check preservation again. Each verification loads WordPress in a new PHP request.

The test baseline is currently 2.15.1. It does not represent every possible upgrade path. To change it, choose a real release commit, update the pinned version/ref together and review the fixtures. Tests need that commit in local Git history; CI fetches the history automatically.

A package rollback restores code. If a future release changes stored data, a code rollback alone may be insufficient; document and test that migration separately. Restore the matching database backup when required by the release's migration instructions.

## Customize without editing the parent theme

Use a child theme for site-specific styles and template files. Keep the child theme's `Template` header equal to the actual installed parent directory. Site Editor changes are also supported by WordPress, with the override behaviour described above.

Use a small site plugin for integrations and site-owned behaviour that should survive a theme change. Register additional patterns with `register_block_pattern()` and blocks with `register_block_type()` using the integration's own namespace. Keep the theme's existing `bcgov-clarity/` identifiers intact so saved content continues to resolve.

The following existing filters provide specific integration points:

| Filter | Value and additional arguments | Purpose |
| --- | --- | --- |
| `bcgov_clarity_page_editor_types` | Post-type name array | Enable the page controls for selected registered post types; each integration must supply compatible REST metadata and capabilities. |
| `bcgov_clarity_page_meta` | Metadata value, post ID, metadata key | Supply a theme-facing metadata value. This does not register or save the metadata. |
| `bcgov_clarity_page_terms` | Terms or error/false, page object, taxonomy | Adapt terms used by theme page information and related-page rendering. |
| `bcgov_clarity_page_image` | Image HTML, page object, image size, image attributes | Adapt the rendered page image. Return appropriately escaped HTML. |
| `bcgov_clarity_footer_feedback` | Feedback HTML | Integrate a site feedback form. Return appropriately escaped HTML. |

Treat other PHP functions and editor JavaScript globals as implementation details. Existing filters should be reviewed for compatibility when changing their signatures or behaviour. The project has no formal deprecation-period guarantee yet.

Use the CSS custom properties in `assets/css/design-tokens.css` and the presets in `theme.json` when adapting colours and typography. Check the actual token name before overriding it. Test front-end and editor styles together, including narrow screens and enlarged text. Avoid replacing essential component classes or block identifiers merely to restyle a component.

## Scope of assurance

CI adds browser interactions, automated accessibility scans, dependency auditing and package lifecycle checks to the existing PHP/editor regressions. Browser artifacts retain failed screenshots and traces. Accessibility automation covers the representative fixtures and theme-owned editor controls identified in `docs/testing.md`; manual keyboard, screen-reader and real-site acceptance testing remain necessary. No production response-time or server-capacity claim follows from these checks.

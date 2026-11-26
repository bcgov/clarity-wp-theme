# Clarity 2.0.0 release notes

## Technical identity

Clarity uses `bcgov-clarity` for its block and pattern namespaces, translation domain, asset handles, categories and editor registration identifiers. PHP functions and theme hooks use `bcgov_clarity_`; JavaScript globals use `bcgovClarity`. The generic setup function is now `bcgov_clarity_setup`, and the bootstrap comment identifies Clarity: BC Public Service Web Theme.

All bundled pattern includes, template block references, editor block creation paths, render callbacks, generated block CSS selectors and asset dependencies use the new identifiers. PHP and the two scripts that call the WordPress translation functions load the `bcgov-clarity` translation domain.

The public theme name and PSW editor labels remain the same. Page-setting keys, audience taxonomies, template assignments, component styling and companion-plugin APIs retain their established storage and integration contracts.

## Upgrade

This is a breaking identifier change. Source changes do not convert existing saved blocks or pattern references. Follow `docs/identifiers.md` for staging checks, targeted WP-CLI dry runs, translation updates and rollback. Keep the installed directory during an in-place update so saved theme customizations keep their association. No old block or pattern namespace aliases are added.

## Source baseline

This release is based on `bcgov/clarity-wp-theme` main at commit `75fc624e409f37a830a795dfa56b55b77d09f049` (version 1.19.0). Upstream asset licences and source records remain unchanged.

## Verification

- All 77 PHP files pass PHP 8.5.12 syntax parsing using PHP.wasm; all 11 JavaScript files pass Node syntax checks.
- API-stub checks resolve all 27 PHP/JavaScript block registrations, render callbacks, parent blocks, asset dependencies, editor globals, translation setup, editor plugin and data-table variation. All 27 client save callbacks execute with default attributes.
- The WordPress 6.6 block parser reads all 66 patterns and 12 templates/template parts; custom block and pattern references resolve. The 14 active pattern categories remain consistent.
- Inverse identifier comparisons confirm unchanged pattern markup and CSS declarations. Runtime files contain no old theme namespace, generic setup function or practice-theme description.

These checks do not exercise a running WordPress installation. Staging verification must include converted saved content, editor save/reopen and block validation, custom plugin hook consumers, customized templates, Global Styles, and translation catalogue loading on the deployed WordPress/PHP versions.

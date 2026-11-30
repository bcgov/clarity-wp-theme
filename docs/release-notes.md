# Clarity 2.0.2 release notes

## Pattern and block names

Pattern and custom block names describe their purpose without a brand or acronym prefix. For example, editors can find **Audience tabs**, **Outlined text card**, **Text columns** and **Comparison cards** directly by their visible features.

All 66 theme pattern descriptions and all 27 custom block descriptions identify their source with “Included with this site's theme.” The custom block category is **Site components**. The 14 functional pattern categories and existing page/template availability remain the same.

The pattern catalogue and README use the current names. Feature keywords remain available; the old acronym is removed from pattern search keywords. Clarity remains an optional theme search keyword.

## Existing content

The `bcgov-clarity` namespace, stored block and pattern IDs, block attributes, render callbacks, category identifiers, styles and layouts remain stable. No database conversion is required for this release.

Newly inserted patterns and the Data table variation use the descriptive names in editor outline metadata. Names already saved in existing content, including manually assigned names, are retained. Those names are cosmetic and can be edited normally.

The compatibility handling and optional administrator migration tools introduced in 2.0.1 remain available. This release does not change their operation. Existing template customizations and Global Styles retain their current settings.

## Validation

- WordPress registration checks compare 2.0.1 and 2.0.2 to verify stable IDs, attributes, supports, parents, render callbacks, category memberships and availability.
- Source comparisons verify that pattern bodies only change their display-name metadata; styles, templates, theme.json and identifier migration/compatibility code remain byte-identical.
- Server and client registration checks verify unprefixed names and source descriptions.
- PHP and JavaScript syntax checks and patch application/reversal checks are run for this update.

After deployment, reload the editor to pick up the updated script version and check pattern search and Site components. Existing authored outline names are not automatically renamed.

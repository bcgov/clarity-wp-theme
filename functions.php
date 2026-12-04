<?php
/** Theme setup and asset loading for Clarity: BC Public Service Web Theme. */
defined( 'ABSPATH' ) || exit;

add_action( 'after_setup_theme', function () {
    add_theme_support( 'wp-block-styles' );
    add_theme_support( 'responsive-embeds' );
} );

// WordPress 6.6+ loads block assets in both the front end and the editor canvas.
add_action( 'enqueue_block_assets', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_enqueue_style( 'bcgov-clarity-tokens', get_theme_file_uri( 'assets/css/design-tokens.css' ), array(), $version );
    wp_enqueue_style( 'bcgov-clarity-blocks', get_theme_file_uri( 'assets/css/theme.css' ), array( 'bcgov-clarity-tokens' ), $version );
} );

require_once get_theme_file_path( 'inc/identifier-compatibility.php' );
require_once get_theme_file_path( 'inc/frontend-assets.php' );
require_once get_theme_file_path( 'inc/page-templates.php' );
require_once get_theme_file_path( 'inc/components.php' );
require_once get_theme_file_path( 'inc/mega-menu.php' );
require_once get_theme_file_path( 'inc/page-settings.php' );
require_once get_theme_file_path( 'inc/page-framework.php' );
require_once get_theme_file_path( 'inc/page-layouts.php' );
require_once get_theme_file_path( 'inc/editor-settings.php' );
require_once get_theme_file_path( 'inc/content-review.php' );
require_once get_theme_file_path( 'inc/content-sections.php' );
require_once get_theme_file_path( 'inc/block-access.php' );
require_once get_theme_file_path( 'inc/page-location.php' );
require_once get_theme_file_path( 'inc/page-order.php' );
require_once get_theme_file_path( 'inc/pattern-library.php' );
require_once get_theme_file_path( 'inc/template-updates.php' );
require_once get_theme_file_path( 'inc/identifier-migration.php' );

function bcgov_clarity_setup() {
    load_theme_textdomain( 'bcgov-clarity', get_theme_file_path( 'languages' ) );

    // 1. Disable the remote patterns from loading from WordPress.org
    add_filter( 'should_load_remote_block_patterns', '__return_false' );

    // 2. Remove all native core patterns bundled with WordPress
    remove_theme_support( 'core-block-patterns' );
}
add_action( 'after_setup_theme', 'bcgov_clarity_setup' );

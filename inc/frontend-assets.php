<?php
/** Load progressive enhancements when rendered blocks actually need them. */
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
    $version = wp_get_theme()->get( 'Version' );
    foreach ( array(
        'mega-menu' => array(), 'site-header' => array(), 'components' => array(), 'page-navigation' => array(),
        'reading-navigation' => array( 'bcgov-clarity-page-navigation' ),
    ) as $name => $dependencies ) {
        wp_register_script( 'bcgov-clarity-' . $name, get_theme_file_uri( 'assets/js/' . $name . '.js' ), $dependencies, $version, array( 'strategy' => 'defer', 'in_footer' => true ) );
    }
    wp_register_style( 'bcgov-clarity-site-header', get_theme_file_uri( 'assets/css/site-header.css' ), array(), $version );
} );

// Inspect rendered output so saved templates, synced patterns and core HTML
// blocks work too. A post-content-only scan would miss those components.
add_filter( 'render_block', function ( $html ) {
    if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || '' === $html ) return $html;
    if ( false !== strpos( $html, 'data-bc-mega' ) ) wp_enqueue_script( 'bcgov-clarity-mega-menu' );
    if ( ! wp_script_is( 'bcgov-clarity-site-header', 'enqueued' ) && false !== strpos( $html, 'bc-site-header' ) && false !== strpos( $html, 'data-bc-mega' ) ) {
        wp_enqueue_script( 'bcgov-clarity-site-header' );
        wp_enqueue_style( 'bcgov-clarity-site-header' );
    }
    if ( false !== strpos( $html, 'data-bc-reading-navigation' ) || false !== strpos( $html, 'data-reading-section-disclosure' ) ) wp_enqueue_script( 'bcgov-clarity-reading-navigation' );
    if ( false !== strpos( $html, 'data-bc-topic-navigation' ) || false !== strpos( $html, 'data-bc-page-contents' ) ) wp_enqueue_script( 'bcgov-clarity-page-navigation' );
    if ( ! wp_script_is( 'bcgov-clarity-components', 'enqueued' ) ) {
        $components = false !== strpos( $html, 'bc-resource-tabs' ) || false !== strpos( $html, 'data-bc-accordion-controls' );
        // Navigation scripts own their disclosures; these need no accordion code.
        if ( ! $components && preg_match_all( '/<details\b[^>]*>/i', $html, $matches ) ) {
            foreach ( $matches[0] as $opening ) {
                $tag = new WP_HTML_Tag_Processor( $opening );
                if ( ! $tag->next_tag( 'DETAILS' ) || ( ! $tag->has_class( 'bc-mega-fallback' ) && ! $tag->has_class( 'bc-section-menu' ) && ! $tag->has_class( 'bc-reading-page-disclosure' ) && ! $tag->has_class( 'bc-topic-disclosure' ) ) ) { $components = true; break; }
            }
        }
        if ( $components ) wp_enqueue_script( 'bcgov-clarity-components' );
    }
    return $html;
}, 20 );

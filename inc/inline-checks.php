<?php
/** Lightweight visual editing suggestions; no requests or publishing restrictions. */
defined( 'ABSPATH' ) || exit;

add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    $types = array_unique( array_merge( array( 'post' ), apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ) ) );
    if ( ! $screen || 'post' !== $screen->base || ! in_array( $screen->post_type, $types, true ) ) return;
    $version = wp_get_theme()->get( 'Version' );
    wp_enqueue_style( 'bcgov-clarity-inline-checks', get_theme_file_uri( 'assets/css/inline-checks.css' ), array(), $version );
    wp_enqueue_script( 'bcgov-clarity-inline-checks', get_theme_file_uri( 'assets/js/inline-checks.js' ), array( 'wp-data', 'wp-element', 'wp-plugins', 'wp-i18n' ), $version, true );
    wp_add_inline_script( 'bcgov-clarity-inline-checks', 'window.bcgovClarityInlineChecksStyle = ' . wp_json_encode( add_query_arg( 'ver', $version, get_theme_file_uri( 'assets/css/inline-checks.css' ) ) ) . ';', 'before' );
} );

<?php
/** Page presentation, navigation boundaries and site-managed audience terms. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_page_meta( $id, $key ) {
    return apply_filters( 'bcgov_clarity_page_meta', get_post_meta( $id, $key, true ), $id, $key );
}

function bcgov_clarity_introduction_limit() { return 250; }
function bcgov_clarity_related_pages_limit() { return 3; }

/** Reject additional links above the limit without silently dropping saved selections. */
function bcgov_clarity_validate_related_pages( $prepared, $request ) {
    $meta = $request->get_param( 'meta' );
    if ( is_wp_error( $prepared ) || ! is_array( $meta ) || ! isset( $meta['_bc_related_pages'] ) || ! is_array( $meta['_bc_related_pages'] ) ) return $prepared;
    $ids = array_values( array_unique( array_filter( array_map( 'absint', $meta['_bc_related_pages'] ) ) ) );
    if ( count( $ids ) <= bcgov_clarity_related_pages_limit() ) return $prepared;
    $existing = (array) get_post_meta( (int) $request->get_param( 'id' ), '_bc_related_pages', true );
    if ( count( $ids ) <= count( $existing ) && ! array_diff( $ids, $existing ) ) return $prepared;
    return new WP_Error( 'bcgov_clarity_related_pages_limit', sprintf( __( 'Choose up to %d related pages. Remove a link before adding another.', 'bcgov-clarity' ), bcgov_clarity_related_pages_limit() ), array( 'status' => 400 ) );
}

/** Keep existing text intact; reject only a newly supplied or changed overlong introduction. */
function bcgov_clarity_validate_introduction( $prepared, $request ) {
    if ( is_wp_error( $prepared ) || ! isset( $prepared->post_excerpt ) ) return $prepared;
    $excerpt = $prepared->post_excerpt;
    $existing = $request->get_param( 'id' ) ? get_post( (int) $request->get_param( 'id' ) ) : null;
    if ( $existing && $existing->post_excerpt === $excerpt ) return $prepared;
    $length = preg_match_all( '/./us', $excerpt );
    if ( $length > bcgov_clarity_introduction_limit() ) {
        return new WP_Error( 'bcgov_clarity_introduction_too_long', sprintf( __( 'Keep the short introduction to %d characters or fewer. Your text has not been shortened.', 'bcgov-clarity' ), bcgov_clarity_introduction_limit() ), array( 'status' => 400 ) );
    }
    return $prepared;
}

add_action( 'init', function () {
    foreach ( apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ) as $type ) {
        add_filter( 'rest_pre_insert_' . $type, 'bcgov_clarity_validate_introduction', 10, 2 );
        add_filter( 'rest_pre_insert_' . $type, 'bcgov_clarity_validate_related_pages', 10, 2 );
    }
} );

function bcgov_clarity_title_styles() {
    return array( '' => 'Plain', 'plain' => 'Plain', 'image-compact' => 'Compact image', 'image-tall' => 'Taller image', 'solid-compact' => 'Compact solid colour', 'solid-tall' => 'Taller solid colour' );
}

function bcgov_clarity_title_style( $id ) {
    $style = bcgov_clarity_page_meta( $id, '_bc_title_style' );
    if ( $style && isset( bcgov_clarity_title_styles()[ $style ] ) ) {
        return $style;
    }
    return 'plain';
}

function bcgov_clarity_navigation_mode( $id ) {
    $mode = get_post_meta( $id, '_bc_menu_visibility', true );
    return in_array( $mode, array( 'branch', 'page', 'hidden' ), true ) ? $mode : 'branch';
}

/** A branch boundary also applies when a descendant is selected as a menu root. */
function bcgov_clarity_in_mega_menu( $id ) {
    if ( 'hidden' === bcgov_clarity_navigation_mode( $id ) ) {
        return false;
    }
    foreach ( get_post_ancestors( $id ) as $ancestor ) {
        if ( 'branch' !== bcgov_clarity_navigation_mode( $ancestor ) ) {
            return false;
        }
    }
    return true;
}

/** The closest explicitly marked guide wins for nested guides. */
function bcgov_clarity_guide_root( $id ) {
    foreach ( array_merge( array( $id ), get_post_ancestors( $id ) ) as $candidate ) {
        if ( bcgov_clarity_page_meta( $candidate, '_bc_guide_start' ) && ( 'publish' === get_post_status( $candidate ) || apply_filters( 'bcgov_clarity_page_preview', false, $candidate ) ) ) {
            return (int) $candidate;
        }
    }
    return 0;
}

add_action( 'after_setup_theme', function () {
    add_post_type_support( 'page', 'custom-fields' );
    add_theme_support( 'bc-page-feedback-footer' );
} );

add_action( 'init', function () {
    $permission = function ( $allowed, $key, $post_id ) { return current_user_can( 'edit_post', $post_id ); };
    foreach ( array(
        '_bc_title_style' => array( 'default' => '', 'enum' => array_keys( bcgov_clarity_title_styles() ) ),
        '_bc_menu_visibility' => array( 'default' => 'branch', 'enum' => array( 'branch', 'page', 'hidden' ) ),
    ) as $key => $settings ) {
        register_post_meta( 'page', $key, array(
            'type' => 'string', 'single' => true, 'default' => $settings['default'],
            'show_in_rest' => array( 'schema' => array( 'type' => 'string', 'enum' => $settings['enum'] ) ),
            'auth_callback' => $permission,
            'sanitize_callback' => function ( $value ) use ( $settings ) { return in_array( $value, $settings['enum'], true ) ? $value : $settings['default']; },
        ) );
    }
    register_post_meta( 'page', '_bc_related_pages', array(
        'type' => 'array', 'single' => true, 'default' => array(),
        'show_in_rest' => array( 'schema' => array( 'type' => 'array', 'context' => array( 'edit' ), 'items' => array( 'type' => 'integer', 'minimum' => 1 ) ) ),
        'auth_callback' => $permission,
        'sanitize_callback' => function ( $value ) { return is_array( $value ) ? array_values( array_unique( array_filter( array_map( 'absint', $value ) ) ) ) : array(); },
    ) );
    register_post_meta( 'page', '_bc_guide_start', array( 'type' => 'boolean', 'single' => true, 'default' => false, 'show_in_rest' => true, 'auth_callback' => $permission, 'sanitize_callback' => 'rest_sanitize_boolean' ) );
    foreach ( array( 'bc_audience' => array( 'Written for', 'Audience' ), 'bc_applicability' => array( 'Applies to', 'Applicability group' ) ) as $name => $labels ) {
        register_taxonomy( $name, 'page', array(
            'labels' => array( 'name' => $labels[0], 'singular_name' => $labels[1], 'menu_name' => $labels[0], 'add_new_item' => 'Add ' . strtolower( $labels[1] ), 'edit_item' => 'Edit ' . strtolower( $labels[1] ), 'search_items' => 'Search ' . strtolower( $labels[0] ) ),
            'public' => false, 'show_ui' => true, 'show_in_rest' => true, 'show_admin_column' => true,
            'hierarchical' => true, 'rewrite' => false, 'query_var' => false,
            'capabilities' => array( 'manage_terms' => 'manage_options', 'edit_terms' => 'manage_options', 'delete_terms' => 'manage_options', 'assign_terms' => 'edit_pages' ),
        ) );
    }
} );

add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    if ( ! $screen || ! in_array( $screen->post_type, apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ), true ) || 'post' !== $screen->base ) {
        return;
    }
    wp_register_script( 'bcgov-clarity-page-location', get_theme_file_uri( 'assets/js/page-location.js' ), array( 'wp-element', 'wp-components', 'wp-api-fetch', 'wp-url', 'wp-rich-text', 'wp-i18n' ), wp_get_theme()->get( 'Version' ), true );
    wp_register_script( 'bcgov-clarity-page-order', get_theme_file_uri( 'assets/js/page-order.js' ), array( 'bcgov-clarity-page-location', 'wp-element', 'wp-components', 'wp-data', 'wp-i18n' ), wp_get_theme()->get( 'Version' ), true );
    $dependencies = array( 'bcgov-clarity-editor-tools', 'bcgov-clarity-page-order', 'wp-blocks', 'wp-plugins', 'wp-editor', 'wp-edit-post', 'wp-element', 'wp-components', 'wp-data', 'wp-core-data', 'wp-rich-text', 'wp-url', 'wp-dom-ready', 'wp-block-editor', 'wp-i18n' );
    // Guided creation belongs only to a new native page, with no workflow integration active.
    if ( 'page' === $screen->post_type && 'add' === $screen->action && ! defined( 'BCW_VERSION' ) ) {
        $taxonomies = array();
        foreach ( array( 'bc_audience', 'bc_applicability' ) as $name ) {
            $taxonomy = get_taxonomy( $name );
            if ( $taxonomy && current_user_can( $taxonomy->cap->assign_terms ) ) {
                $taxonomies[] = array( 'name' => $name, 'label' => $taxonomy->label, 'restBase' => $taxonomy->rest_base ?: $name );
            }
        }
        wp_register_script( 'bcgov-clarity-page-creation', get_theme_file_uri( 'assets/js/page-creation.js' ), $dependencies, wp_get_theme()->get( 'Version' ), true );
        wp_set_script_translations( 'bcgov-clarity-page-creation', 'bcgov-clarity', get_theme_file_path( 'languages' ) );
        wp_add_inline_script( 'bcgov-clarity-page-creation', 'window.bcgovClarityPageCreationConfig = ' . wp_json_encode( array( 'pagesUrl' => admin_url( 'edit.php?post_type=page' ), 'taxonomies' => $taxonomies ) ) . ';', 'before' );
        wp_enqueue_style( 'bcgov-clarity-page-creation', get_theme_file_uri( 'assets/css/page-creation.css' ), array( 'wp-components' ), wp_get_theme()->get( 'Version' ) );
        $dependencies[] = 'bcgov-clarity-page-creation';
    }
    wp_enqueue_script( 'bcgov-clarity-page-settings', get_theme_file_uri( 'assets/js/page-settings.js' ), $dependencies, wp_get_theme()->get( 'Version' ), true );
    wp_add_inline_script( 'bcgov-clarity-editor-tools', 'window.bcgovClarityIntroductionLimit = ' . wp_json_encode( bcgov_clarity_introduction_limit() ) . ';', 'before' );
    wp_add_inline_script( 'bcgov-clarity-page-settings', 'window.bcgovClarityPageEditorTypes = ' . wp_json_encode( apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ) ) . ';', 'before' );
    wp_add_inline_script( 'bcgov-clarity-page-settings', 'window.bcgovClarityTitleSettings = ' . wp_json_encode( array( 'styles' => bcgov_clarity_title_styles(), 'homeId' => (int) get_option( 'page_on_front' ) ) ) . ';', 'before' );
} );

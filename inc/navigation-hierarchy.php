<?php
/** Request-local navigation index. Keep page objects and metadata out of the index. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_hierarchy_key() {
    return array( get_current_blog_id(), get_current_user_id(), get_locale(), wp_cache_get_last_changed( 'posts' ) );
}

/** Get the ID relationships once. WordPress still retrieves and sorts the selected pages. */
function bcgov_clarity_navigation_index() {
    static $last_key = null, $children = array();
    $key = bcgov_clarity_hierarchy_key();
    if ( $key !== $last_key ) {
        $query = new WP_Query();
        $parents = $query->query( array(
            'post_type' => 'page', 'post_status' => 'publish', 'fields' => 'id=>parent',
            'orderby' => 'none', 'posts_per_page' => -1, 'no_found_rows' => true,
            'ignore_sticky_posts' => true, 'update_post_term_cache' => false,
            'update_post_meta_cache' => false,
        ) );
        $children = array();
        foreach ( $parents as $id => $parent ) {
            $children[ $parent ][] = (int) $id;
        }
        $last_key = $key;
    }
    return $children;
}

/** Restrict get_pages before core applies child_of, preserving the descendant order and filters. */
function bcgov_clarity_section_pages( $root ) {
    $children = bcgov_clarity_navigation_index();
    $parents = array();
    $pending = array( (int) $root );
    while ( $pending ) {
        $parent = array_pop( $pending );
        if ( isset( $parents[ $parent ] ) ) { continue; }
        $parents[ $parent ] = true;
        foreach ( $children[ $parent ] ?? array() as $child ) {
            if ( isset( $children[ $child ] ) ) { $pending[] = $child; }
        }
    }
    return get_pages( array(
        'parent' => array_keys( $parents ), 'child_of' => $root, 'post_status' => 'publish',
        'sort_column' => 'menu_order,post_title,ID',
    ) );
}

/** Guide boundaries and panel choices can change without a post edit. */
function bcgov_clarity_navigation_revision() {
    return array(
        bcgov_clarity_hierarchy_key(), (int) get_option( 'page_on_front' ),
        did_action( 'added_post_meta' ), did_action( 'updated_post_meta' ), did_action( 'deleted_post_meta' ),
    );
}

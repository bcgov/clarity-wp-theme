<?php
/** Clear page-purpose labels and the standard editor's page settings. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_template_label( $template ) {
    if ( ! $template || ! empty( $template->wp_id ) || ! in_array( $template->theme ?? '', array( get_stylesheet(), get_template() ), true ) ) {
        return $template;
    }
    $labels = array( 'page' => __( 'Topic page', 'bcgov-clarity' ), 'bc-topic-landing' => __( 'Navigation page', 'bcgov-clarity' ) );
    if ( isset( $labels[ $template->slug ] ) ) {
        $template = clone $template;
        $template->title = $labels[ $template->slug ];
    }
    return $template;
}
add_filter( 'get_block_template', 'bcgov_clarity_template_label', 20 );
add_filter( 'get_block_templates', function ( $templates ) { return array_map( 'bcgov_clarity_template_label', $templates ); } );
add_filter( 'default_page_template_title', function () { return __( 'Topic page', 'bcgov-clarity' ); } );

/** The toolbar shortcut follows the existing, permission-checked Add Page entry. */
add_action( 'admin_bar_menu', function ( $bar ) {
    $page = $bar->get_node( 'new-page' );
    if ( $page && $bar->get_node( 'new-content' ) ) {
        $bar->add_node( array( 'id' => 'new-content', 'href' => $page->href ) );
    }
}, 90 );

add_action( 'init', function () {
    register_post_meta( 'page', '_bc_hub_section_menu', array(
        'type' => 'boolean', 'single' => true, 'default' => false, 'show_in_rest' => true, 'revisions_enabled' => true,
        'auth_callback' => function ( $allowed, $key, $id ) { return current_user_can( 'edit_post', $id ); },
        'sanitize_callback' => 'rest_sanitize_boolean',
    ) );
}, 25 );

/** Public discussion is closed; editorial Notes retain their separate support. */
function bcgov_clarity_close_discussion_support( $type ) {
    $object = get_post_type_object( $type );
    if ( $object && $object->public ) {
        remove_post_type_support( $type, 'comments' );
        remove_post_type_support( $type, 'trackbacks' );
    }
}
add_action( 'registered_post_type', 'bcgov_clarity_close_discussion_support' );
add_action( 'init', function () {
    foreach ( get_post_types( array( 'public' => true ) ) as $type ) {
        bcgov_clarity_close_discussion_support( $type );
    }
}, 100 );
add_filter( 'comments_open', '__return_false', 100 );
add_filter( 'pings_open', '__return_false', 100 );
add_filter( 'pre_option_default_comment_status', function () { return 'closed'; } );
add_filter( 'pre_option_default_ping_status', function () { return 'closed'; } );
add_filter( 'wp_insert_post_data', function ( $data ) {
    $type = get_post_type_object( $data['post_type'] ?? '' );
    if ( $type && $type->public ) {
        $data['comment_status'] = 'closed';
        $data['ping_status'] = 'closed';
    }
    return $data;
} );

add_action( 'add_meta_boxes', function () {
    foreach ( get_post_types( array( 'public' => true ) ) as $type ) {
        remove_meta_box( 'commentstatusdiv', $type, 'normal' );
    }
} );

add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    if ( ! $screen || 'post' !== $screen->base || ! in_array( $screen->post_type, apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ), true ) ) {
        return;
    }
    $id = (int) get_option( 'page_on_front' );
    global $wp_rewrite;
    $structure = $wp_rewrite->get_page_permastruct();
    $page_path = $structure ? home_url( user_trailingslashit( $structure, 'page' ) ) : '';
    $statuses = array( 'publish', 'draft', 'pending', 'future' );
    if ( current_user_can( 'read_private_pages' ) ) { $statuses[] = 'private'; }
    $status_labels = array();
    foreach ( $statuses as $status ) { $status_labels[ $status ] = get_post_status_object( $status )->label; }
    wp_add_inline_script( 'bcgov-clarity-page-settings', 'window.bcgovClarityPageSettings = ' . wp_json_encode( array( 'homeId' => $id, 'relatedLimit' => bcgov_clarity_related_pages_limit(), 'siteUrl' => home_url( '/' ), 'pagePath' => $page_path, 'locationStatuses' => $statuses, 'locationStatusLabels' => $status_labels ) ) . ';', 'before' );
}, 35 );

<?php
/** Page navigation choices and shared visual refinements. */
defined( 'ABSPATH' ) || exit;
function bcgov_clarity_navigation_panels( $id ) {
    $mode = bcgov_clarity_page_meta( $id, '_bc_navigation_panels' ) ?: 'both';
    return array( 'page' => in_array( $mode, array( 'both', 'page' ), true ), 'section' => in_array( $mode, array( 'both', 'section' ), true ) );
}
function bcgov_clarity_navigation_card_styles() { return array( 'standard' => 'Standard cards', 'image' => 'Plain cards', 'icons' => 'Icon cards', 'rows' => 'Compact icon rows' ); }
function bcgov_clarity_navigation_card_style( $id ) {
    $style = bcgov_clarity_page_meta( $id, '_bc_navigation_cards' );
    if ( 'panels' === $style ) return 'icons';
    return isset( bcgov_clarity_navigation_card_styles()[ $style ] ) ? $style : 'standard';
}
function bcgov_clarity_navigation_columns( $id ) {
    return in_array( bcgov_clarity_page_meta( $id, '_bc_navigation_columns' ), array( 2, '2' ), true ) ? 2 : 3;
}
add_action( 'init', function () {
    $fields = array(
        '_bc_navigation_panels' => array( 'both', array( 'both', 'page', 'section', 'none' ) ),
        // Accept the retired value in saved records; display it as Icon cards.
        '_bc_navigation_cards' => array( 'standard', array_merge( array_keys( bcgov_clarity_navigation_card_styles() ), array( 'panels' ) ) ),
        '_bc_navigation_columns' => array( 3, array( 2, 3 ) ),
        '_bc_page_icon' => array( 'document', array_keys( bcgov_clarity_component_icons() ) ),
    );
    foreach ( $fields as $key => $settings ) {
        $type = is_int( $settings[0] ) ? 'integer' : 'string';
        register_post_meta( 'page', $key, array( 'type' => $type, 'single' => true, 'default' => $settings[0], 'show_in_rest' => array( 'schema' => array( 'type' => $type, 'enum' => $settings[1] ) ),
            'auth_callback' => function ( $allowed, $key, $id ) { return current_user_can( 'edit_post', $id ); },
            'sanitize_callback' => function ( $value ) use ( $settings ) { return in_array( $value, $settings[1], true ) ? $value : $settings[0]; },
        ) );
    }
}, 20 );
add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-refinements', get_theme_file_uri( 'assets/css/refinements.css' ), array( 'bcgov-clarity-pattern-components', 'bcgov-clarity-reading-navigation' ), wp_get_theme()->get( 'Version' ) );
} );
add_action( 'enqueue_block_editor_assets', function () {
    wp_add_inline_script( 'bcgov-clarity-page-settings', 'window.bcgovClarityNavigationOptions = ' . wp_json_encode( array( 'styles' => bcgov_clarity_navigation_card_styles(), 'ready' => ! defined( 'BCW_VERSION' ) || version_compare( BCW_VERSION, '0.1.1', '>=' ) ) ) . '; window.bcgovClarityNavigationOptions.icons = window.bcgovClarityIconOptions;', 'before' );
}, 20 );
add_filter( 'body_class', function ( $classes ) {
    if ( is_singular( 'page' ) && 'none' === bcgov_clarity_page_meta( get_queried_object_id(), '_bc_navigation_panels' ) && ! bcgov_clarity_page_template_layout( get_queried_object_id() ) ) { $classes[] = 'bc-reading-off'; }
    return $classes;
} );

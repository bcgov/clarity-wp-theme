<?php
/** Page-location selection uses the native pages API and the native parent field. */
defined( 'ABSPATH' ) || exit;

// The related-page picker only needs the protection flag. Keep it out of public responses.
add_action( 'rest_api_init', function () {
    register_rest_field( 'page', 'bcgov_clarity_protected', array(
        'schema' => array( 'type' => 'boolean', 'readonly' => true, 'context' => array( 'edit' ) ),
        'get_callback' => function ( $record ) {
            if ( isset( $record['password'] ) ) {
                return '' !== $record['password'];
            }
            if ( empty( $record['id'] ) || ! current_user_can( 'read_post', $record['id'] ) ) {
                return null;
            }
            return '' !== get_post_field( 'post_password', $record['id'], 'raw' );
        },
    ) );
} );

add_filter( 'rest_page_collection_params', function ( $params ) {
    $params['bcgov_clarity_page_picker'] = array( 'type' => 'boolean', 'default' => false );
    return $params;
} );

add_filter( 'rest_page_query', function ( $args, $request ) {
    if ( $request['bcgov_clarity_page_picker'] && 'edit' === $request['context'] ) {
        // Stable ordering prevents missing/duplicated entries across result pages.
        $args['orderby'] = array( 'menu_order' => 'ASC', 'title' => 'ASC', 'ID' => 'ASC' );
    }
    return $args;
}, 10, 2 );

add_filter( 'rest_pre_insert_page', function ( $post, $request ) {
    if ( is_wp_error( $post ) || ! isset( $request['parent'] ) || ! $request['parent'] ) {
        return $post;
    }
    $parent = get_post( (int) $request['parent'] );
    $id = (int) ( $request['id'] ?? 0 );
    if ( ! $parent || 'page' !== $parent->post_type || in_array( $parent->post_status, array( 'trash', 'auto-draft' ), true ) || ! current_user_can( 'read_post', $parent->ID ) ) {
        return new WP_Error( 'bcgov_clarity_invalid_location', __( 'Choose an available parent page.', 'bcgov-clarity' ), array( 'status' => 400 ) );
    }
    if ( $id && ( $id === (int) $parent->ID || in_array( $id, array_map( 'intval', get_post_ancestors( $parent ) ), true ) ) ) {
        return new WP_Error( 'bcgov_clarity_location_cycle', __( 'A page cannot be placed inside itself or one of its subpages.', 'bcgov-clarity' ), array( 'status' => 400 ) );
    }
    return $post;
}, 20, 2 );

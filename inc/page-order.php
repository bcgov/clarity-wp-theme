<?php
/** Apply a placement action during the normal REST page save; store only menu_order. */
defined( 'ABSPATH' ) || exit;

add_action( 'rest_api_init', function () {
    register_rest_field( 'page', 'bcgov_clarity_position', array(
        'get_callback' => '__return_null', 'update_callback' => '__return_true',
        'schema' => array( 'type' => array( 'object', 'null' ), 'context' => array( 'edit' ), 'additionalProperties' => false,
            'properties' => array(
                'parent' => array( 'type' => 'integer', 'minimum' => 0 ),
                'after' => array( 'type' => 'integer', 'minimum' => 0 ),
            ),
        ),
    ) );
} );

function bcgov_clarity_order_release( $locks ) {
    global $wpdb;
    foreach ( $locks as $name => $value ) {
        // Compare-and-delete cannot release a newer request's lock.
        $wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name = %s AND option_value = %s", $name, $value ) );
        wp_cache_delete( $name, 'options' );
    }
    wp_cache_delete( 'notoptions', 'options' );
}

function bcgov_clarity_order_acquire( $parents ) {
    global $wpdb;
    $locks = array();
    $parents = array_unique( array_map( 'intval', $parents ) );
    sort( $parents, SORT_NUMERIC );
    foreach ( $parents as $parent ) {
        $name = 'bcgov_clarity_order_lock_' . $parent;
        $existing = $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s", $name ) );
        $old = maybe_unserialize( $existing );
        if ( is_array( $old ) && (int) ( $old['expires'] ?? 0 ) < time() ) {
            bcgov_clarity_order_release( array( $name => $existing ) );
        }
        wp_cache_delete( $name, 'options' );
        wp_cache_delete( 'notoptions', 'options' );
        $value = array( 'token' => wp_generate_uuid4(), 'expires' => time() + 300 );
        if ( ! add_option( $name, $value, '', false ) ) {
            bcgov_clarity_order_release( $locks );
            return new WP_Error( 'bcgov_clarity_order_busy', __( 'Another page in this section is being saved. Try saving again shortly.', 'bcgov-clarity' ), array( 'status' => 409 ) );
        }
        $locks[ $name ] = maybe_serialize( $value );
    }
    return $locks;
}

function bcgov_clarity_order_failure( $key, $message, $status = 409 ) {
    if ( isset( $GLOBALS['bcgov_clarity_order_plans'][ $key ] ) ) {
        bcgov_clarity_order_release( $GLOBALS['bcgov_clarity_order_plans'][ $key ]['locks'] );
        unset( $GLOBALS['bcgov_clarity_order_plans'][ $key ] );
    }
    return new WP_Error( 'bcgov_clarity_page_position', $message, array( 'status' => $status ) );
}

/**
 * Find the shortest editable run that can fit a new position between its
 * unchanged neighbours. The right edge is exclusive. Prefer moving pages
 * after the insertion when two runs have the same length.
 */
function bcgov_clarity_order_run( $pages, $index ) {
    $count = count( $pages );
    $before = $index ? (int) $pages[ $index - 1 ]->menu_order : -2147483649;
    $best = null;
    $limits = array();
    // Each included page needs one integer. Keep only right edges that buy
    // more space than a shorter run (ties can actually reduce the space).
    for ( $end = $index; $end <= $count; ++$end ) {
        $upper = $end < $count ? (int) $pages[ $end ]->menu_order : 2147483648;
        $limit = $upper - 1 - ( $end - $index );
        if ( ! $limits || $limit > end( $limits ) ) $limits[ $end ] = $limit;
        if ( $end === $count || $limit > $before ) break;
        if ( ! current_user_can( 'edit_post', $pages[ $end ]->ID ) ) break;
    }
    // As the left edge moves out, discard longer right runs once a shorter
    // one fits. Each edge is visited at most twice, even for a section of ties.
    for ( $start = $index; $start >= 0; --$start ) {
        $lower = $start ? (int) $pages[ $start - 1 ]->menu_order : -2147483649;
        $minimum = $lower + 1 + ( $index - $start );
        while ( $limits && end( $limits ) >= $minimum ) {
            $end = key( $limits );
            if ( ! $best || $end - $start < $best[1] - $best[0] ) $best = array( $start, $end );
            array_pop( $limits );
        }
        if ( ! $limits || ! $start || ( $best && $index - $start + 1 >= $best[1] - $best[0] ) ) break;
        if ( ! current_user_can( 'edit_post', $pages[ $start - 1 ]->ID ) ) break;
    }
    return $best;
}

/** Return the edited page's order and only the sibling values that must change. */
function bcgov_clarity_order_values( $pages, $index ) {
    $gap = 1024;
    $before = $index ? (int) $pages[ $index - 1 ]->menu_order : null;
    $next = isset( $pages[ $index ] ) ? (int) $pages[ $index ]->menu_order : null;
    if ( null === $before && null === $next ) return array( $gap, array() );
    if ( null === $before && $next > -2147483648 ) return array( max( -2147483648, $next - $gap ), array() );
    if ( null === $next && $before < 2147483647 ) return array( min( 2147483647, $before + $gap ), array() );
    if ( $before !== null && $next !== null && $next - $before > 1 ) {
        return array( (int) floor( ( $before + $next ) / 2 ), array() );
    }

    $run = bcgov_clarity_order_run( $pages, $index );
    if ( ! $run ) return null;
    list( $start, $end ) = $run;
    $slots = $end - $start + 1;
    $lower = $start ? (int) $pages[ $start - 1 ]->menu_order : -2147483649;
    $upper = isset( $pages[ $end ] ) ? (int) $pages[ $end ]->menu_order : 2147483648;
    $step = (int) min( $gap, floor( ( $upper - $lower ) / ( $slots + 1 ) ) );
    $first = $lower + $step;
    if ( ! $start ) {
        $first = $upper - $slots * $step;
        if ( ! isset( $pages[ $end ] ) ) $first = min( $gap, $first );
    }
    $updates = array();
    for ( $i = $start; $i < $end; ++$i ) {
        $value = (int) ( $first + ( $i - $start + ( $i >= $index ? 1 : 0 ) ) * $step );
        if ( $value !== (int) $pages[ $i ]->menu_order ) $updates[ $pages[ $i ]->ID ] = $value;
    }
    return array( (int) ( $first + ( $index - $start ) * $step ), $updates );
}

add_filter( 'rest_pre_insert_page', function ( $post, $request ) {
    if ( is_wp_error( $post ) || ! preg_match( '#^/wp/v2/pages(?:/\d+)?/?$#', $request->get_route() ) ) return $post;
    $current = ! empty( $post->ID ) ? get_post( $post->ID ) : null;
    $parent = (int) ( $post->post_parent ?? ( $current ? $current->post_parent : 0 ) );
    $placement = $request['bcgov_clarity_position'];
    if ( is_array( $placement ) && ( ! isset( $placement['parent'] ) || ! isset( $placement['after'] ) ) ) {
        return new WP_Error( 'bcgov_clarity_invalid_position', __( 'Choose both a parent page and a position.', 'bcgov-clarity' ), array( 'status' => 400 ) );
    }
    $moving = ! $current || $parent !== (int) $current->post_parent;
    $numeric = $current && isset( $post->menu_order ) && (int) $post->menu_order !== (int) $current->menu_order;
    if ( ! is_array( $placement ) && ! $moving && ! $numeric ) return $post;
    $key = spl_object_id( $request );
    $locks = bcgov_clarity_order_acquire( array( $parent, $current ? $current->post_parent : $parent ) );
    if ( is_wp_error( $locks ) ) return $locks;
    $GLOBALS['bcgov_clarity_order_plans'][ $key ] = array( 'locks' => $locks, 'placement' => false );
    if ( $current ) {
        clean_post_cache( $current->ID );
        $fresh = get_post( $current->ID );
        if ( ! $fresh || (int) $fresh->post_parent !== (int) $current->post_parent || (int) $fresh->menu_order !== (int) $current->menu_order ) {
            return bcgov_clarity_order_failure( $key, __( 'This page has moved. Reload it before choosing a position.', 'bcgov-clarity' ) );
        }
    }
    if ( ! is_array( $placement ) ) return $post;
    if ( (int) $placement['parent'] !== $parent ) {
        return bcgov_clarity_order_failure( $key, __( 'The parent page changed. Choose a position again.', 'bcgov-clarity' ) );
    }
    $id = $current ? (int) $current->ID : 0;
    $after = (int) $placement['after'];
    if ( $id && $after === $id ) return bcgov_clarity_order_failure( $key, __( 'Choose another page to place this page after.', 'bcgov-clarity' ), 400 );
    $siblings = get_posts( array( 'post_type' => 'page', 'post_parent' => $parent,
        'post_status' => array( 'publish', 'draft', 'pending', 'future', 'private' ), 'posts_per_page' => -1,
        'orderby' => array( 'menu_order' => 'ASC', 'title' => 'ASC', 'ID' => 'ASC' ), 'suppress_filters' => false,
    ) );
    $original = wp_list_pluck( $siblings, 'ID' );
    $others = array_values( array_filter( $siblings, function ( $page ) use ( $id ) { return (int) $page->ID !== $id; } ) );
    $ids = array_map( 'intval', wp_list_pluck( $others, 'ID' ) );
    $index = $after ? array_search( $after, $ids, true ) : -1;
    if ( false === $index || ( $after && ! current_user_can( 'read_post', $after ) ) ) {
        return bcgov_clarity_order_failure( $key, __( 'That page is no longer available in this section. Choose another position.', 'bcgov-clarity' ) );
    }
    $index++;
    $desired = $ids;
    array_splice( $desired, $index, 0, array( $id ) );
    $renamed = $current && isset( $post->post_title ) && $post->post_title !== $current->post_title;
    $updates = array();
    $own = $current ? (int) $current->menu_order : 0;
    // A title change can only move an otherwise stationary page within a tie.
    $tied = ( $index && (int) $others[ $index - 1 ]->menu_order === $own ) ||
        ( isset( $others[ $index ] ) && (int) $others[ $index ]->menu_order === $own );
    if ( $moving || ( $renamed && $tied ) || $desired !== array_map( 'intval', $original ) ) {
        $values = bcgov_clarity_order_values( $others, $index );
        if ( ! $values ) {
            return bcgov_clarity_order_failure( $key, __( 'You do not have permission to reorder these pages.', 'bcgov-clarity' ), 403 );
        }
        list( $own, $updates ) = $values;
    }
    $GLOBALS['bcgov_clarity_order_plans'][ $key ] += array(
        'parent' => $parent, 'after' => $after, 'own' => $own, 'updates' => $updates,
        'anchor_order' => $after ? (int) $others[ $index - 1 ]->menu_order : null,
    );
    $GLOBALS['bcgov_clarity_order_plans'][ $key ]['placement'] = true;
    // Apply all changed order values in one statement after the native page save succeeds.
    $post->menu_order = $current ? (int) $current->menu_order : 0;
    return $post;
}, 30, 2 );

add_action( 'rest_after_insert_page', function ( $post, $request ) {
    global $wpdb;
    $key = spl_object_id( $request );
    if ( empty( $GLOBALS['bcgov_clarity_order_plans'][ $key ]['placement'] ) ) return;
    $plan = $GLOBALS['bcgov_clarity_order_plans'][ $key ];
    if ( $plan['after'] ) {
        // Read the committed value without evicting an unchanged sibling from cache.
        $anchor = $wpdb->get_var( $wpdb->prepare(
            "SELECT menu_order FROM {$wpdb->posts} WHERE ID = %d AND post_parent = %d AND post_type = 'page'
             AND post_status IN ('publish','draft','pending','future','private')",
            $plan['after'], $plan['parent']
        ) );
        if ( null === $anchor || (int) $anchor !== $plan['anchor_order'] ) {
            $GLOBALS['bcgov_clarity_order_plans'][ $key ]['error'] = new WP_Error( 'bcgov_clarity_order_changed', __( 'The page was saved, but the section changed. Choose its position again.', 'bcgov-clarity' ), array( 'status' => 409 ) );
            return;
        }
    }
    $updates = $plan['updates'];
    if ( (int) $post->menu_order !== $plan['own'] ) $updates[ $post->ID ] = $plan['own'];
    if ( $updates ) {
        $cases = array(); $values = array();
        foreach ( $updates as $id => $value ) { $cases[] = 'WHEN %d THEN %d'; $values[] = $id; $values[] = $value; }
        $ids = array_map( 'intval', array_keys( $updates ) );
        $values[] = $plan['parent'];
        $sql = "UPDATE {$wpdb->posts} SET menu_order = CASE ID " . implode( ' ', $cases ) . ' END WHERE ID IN (' . implode( ',', $ids ) . ") AND post_type = 'page' AND post_parent = %d";
        if ( false === $wpdb->query( $wpdb->prepare( $sql, $values ) ) ) {
            $GLOBALS['bcgov_clarity_order_plans'][ $key ]['error'] = new WP_Error( 'bcgov_clarity_order_write', __( 'The page was saved, but its position could not be updated. Try saving again.', 'bcgov-clarity' ), array( 'status' => 500 ) );
            return;
        }
        foreach ( $ids as $id ) clean_post_cache( $id );
    }
    $post->menu_order = $plan['own'];
}, 100, 2 );

add_filter( 'rest_request_after_callbacks', function ( $response, $handler, $request ) {
    $key = spl_object_id( $request );
    if ( isset( $GLOBALS['bcgov_clarity_order_plans'][ $key ] ) ) {
        $plan = $GLOBALS['bcgov_clarity_order_plans'][ $key ];
        bcgov_clarity_order_release( $plan['locks'] );
        unset( $GLOBALS['bcgov_clarity_order_plans'][ $key ] );
        if ( isset( $plan['error'] ) ) return $plan['error'];
    }
    return $response;
}, 100, 3 );

register_shutdown_function( function () {
    foreach ( $GLOBALS['bcgov_clarity_order_plans'] ?? array() as $plan ) bcgov_clarity_order_release( $plan['locks'] );
} );

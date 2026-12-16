<?php
namespace ClarityThemeTests;

function place_draft( $id, $parent, $after ) {
    return request( '/wp/v2/pages/' . $id, array(
        'parent' => $parent, 'status' => 'draft',
        'bcgov_clarity_position' => array( 'parent' => $parent, 'after' => $after ),
    ) );
}

check( 'Appending drafts leaves space for a later insertion without changing siblings', function () {
    $parent = post( array() );
    $last = 0;
    $orders = array();
    for ( $i = 0; $i < 12; ++$i ) {
        $id = post( array( 'post_status' => 'auto-draft' ) );
        same( place_draft( $id, $parent, $last )->get_status(), 200 );
        $orders[ $id ] = (int) get_post( $id )->menu_order;
        $last = $id;
    }
    $ids = array_keys( $orders );
    $middle = post( array() );
    $cleared = array();
    $watch = function ( $id ) use ( &$cleared, $orders ) {
        if ( isset( $orders[ $id ] ) ) $cleared[] = $id;
    };
    add_action( 'clean_post_cache', $watch );
    try {
        same( place_draft( $middle, $parent, $ids[5] )->get_status(), 200 );
    } finally { remove_action( 'clean_post_cache', $watch ); }
    same( $cleared, array() );
    foreach ( $orders as $id => $value ) same( (int) get_post( $id )->menu_order, $value );
    $position = (int) get_post( $middle )->menu_order;
    expect( $orders[ $ids[5] ] < $position && $position < $orders[ $ids[6] ] );
} );

check( 'Renaming in place keeps a distinct order and separates a title tie', function () {
    $parent = post( array() );
    $after = post( array( 'post_parent' => $parent, 'menu_order' => 10, 'post_title' => 'Before' ) );
    $draft = post( array( 'post_parent' => $parent, 'menu_order' => 20, 'post_title' => 'Middle' ) );
    $params = array( 'title' => 'New title', 'bcgov_clarity_position' => array( 'parent' => $parent, 'after' => $after ) );
    same( request( '/wp/v2/pages/' . $draft, $params )->get_status(), 200 );
    same( (int) get_post( $draft )->menu_order, 20 );
    wp_update_post( array( 'ID' => $after, 'menu_order' => 20 ) );
    $params['title'] = 'Alphabetically first';
    same( request( '/wp/v2/pages/' . $draft, $params )->get_status(), 200 );
    expect( (int) get_post( $draft )->menu_order > 20 );
} );

check( 'A tight gap uses the editable side and fails safely if neither side is editable', function () {
    $parent = post( array() );
    $ids = array();
    foreach ( array( 100, 200, 201, 300 ) as $value ) {
        $ids[] = post( array( 'post_parent' => $parent, 'menu_order' => $value, 'post_status' => 'publish' ) );
    }
    $draft = post( array() );
    $denied = array( $ids[1], $ids[2] );
    $block = function ( $caps, $cap, $user, $args ) use ( &$denied ) {
        return 'edit_post' === $cap && in_array( (int) ( $args[0] ?? 0 ), $denied, true ) ? array( 'do_not_allow' ) : $caps;
    };
    add_filter( 'map_meta_cap', $block, 10, 4 );
    try {
        same( place_draft( $draft, $parent, $ids[1] )->get_status(), 403 );
        same( (int) get_post( $draft )->post_parent, 0 );
        same( get_option( 'bcgov_clarity_order_lock_' . $parent ), false );
        $denied = array( $ids[2] );
        same( place_draft( $draft, $parent, $ids[1] )->get_status(), 200 );
    } finally { remove_filter( 'map_meta_cap', $block, 10 ); }
    same( (int) get_post( $ids[0] )->menu_order, 100 );
    same( (int) get_post( $ids[2] )->menu_order, 201 );
    same( (int) get_post( $ids[3] )->menu_order, 300 );
    $left = (int) get_post( $ids[1] )->menu_order;
    $value = (int) get_post( $draft )->menu_order;
    expect( 100 < $left && $left < $value && $value < 201 );
} );

check( 'Local order runs handle ties, split gaps and signed integer boundaries', function () {
    $ids = array();
    for ( $i = 0; $i < 6; ++$i ) $ids[] = post( array() );
    foreach ( array(
        array( array( 0, 0, 0, 0, 0, 0 ), 3, 3 ),
        array( array( 1, 2, 3, 4, 5, 6 ), 1, 1 ),
        array( array( 0, 1, 3, 3, 5, 6 ), 3, 2 ),
        array( array( -2147483648, -2147483647, 0 ), 0, 2 ),
        array( array( 0, 2147483646, 2147483647 ), 3, 2 ),
        array( array( 2147483647, 2147483647 ), 1, 1 ),
        array( array( -2147483648, 2147483647 ), 1, 0 ),
    ) as list( $orders, $index, $changed ) ) {
        $pages = array();
        foreach ( $orders as $i => $order ) $pages[] = (object) array( 'ID' => $ids[ $i ], 'menu_order' => $order );
        list( $own, $updates ) = bcgov_clarity_order_values( $pages, $index );
        same( count( $updates ), $changed );
        foreach ( $pages as $i => $page ) $orders[ $i ] = $updates[ $page->ID ] ?? $orders[ $i ];
        array_splice( $orders, $index, 0, array( $own ) );
        $sorted = $orders;
        sort( $sorted, SORT_NUMERIC );
        same( $orders, $sorted );
        expect( min( $orders ) >= -2147483648 && max( $orders ) <= 2147483647 );
        expect( ! $index || $orders[ $index - 1 ] < $own );
        expect( ! isset( $orders[ $index + 1 ] ) || $own < $orders[ $index + 1 ] );
    }
} );

check( 'Stale choices before and during a save leave sibling orders intact and release locks', function () {
    $parent = post( array() );
    $anchor = post( array( 'post_parent' => $parent, 'menu_order' => 1 ) );
    $next = post( array( 'post_parent' => $parent, 'menu_order' => 2 ) );
    $draft = post( array() );
    $move = function () use ( $anchor ) { wp_update_post( array( 'ID' => $anchor, 'menu_order' => 9 ) ); };
    add_action( 'rest_after_insert_page', $move, 50 );
    try {
        $result = place_draft( $draft, $parent, $anchor );
    } finally { remove_action( 'rest_after_insert_page', $move, 50 ); }
    same( $result->get_status(), 409 );
    same( $result->get_data()['code'], 'bcgov_clarity_order_changed' );
    same( (int) get_post( $next )->menu_order, 2 );
    same( (int) get_post( $anchor )->menu_order, 9 );
    same( get_option( 'bcgov_clarity_order_lock_' . $parent ), false );
    wp_delete_post( $anchor, true );
    same( place_draft( $draft, $parent, $anchor )->get_status(), 409 );
    same( get_option( 'bcgov_clarity_order_lock_' . $parent ), false );
    same( place_draft( $draft, $parent, $next )->get_status(), 200 );
} );

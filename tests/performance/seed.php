<?php
/** Only invoked by the disposable Playground blueprint. */
defined( 'CLARITY_BENCHMARK' ) && ! defined( 'ABSPATH' ) || exit;
require '/wordpress/wp-load.php';
if ( 'bcgov-clarity' !== get_stylesheet() || ! is_dir( '/test-results' ) ) {
    throw new RuntimeException( 'Unexpected fixture environment.' );
}
if ( 0 === $previous ) {
    foreach ( get_posts( array( 'post_type' => 'page', 'post_status' => 'any', 'numberposts' => -1 ) ) as $sample ) {
        wp_update_post( array( 'ID' => $sample->ID, 'post_status' => 'trash' ) );
    }
    update_option( 'permalink_structure', '/%postname%/' );
}
$paragraph = '<!-- wp:paragraph --><p>Review your available leave and check your schedule before you request time away from work. Keep a copy of your request for your records.</p><!-- /wp:paragraph -->';
$body = str_repeat( $paragraph, 12 );
$topic = '';
for ( $i = 1; $i <= 80; $i++ ) {
    $topic .= '<!-- wp:heading {"anchor":"leave-' . $i . '"} --><h2 class="wp-block-heading" id="leave-' . $i . '">Leave example ' . $i . '</h2><!-- /wp:heading -->' . str_repeat( $paragraph, 3 );
}
$posts = array();
$meta = array();
// IDs 10001–10084 stay unchanged. Grow only the four unrelated branches.
for ( $i = $previous + 1; $i <= $size; $i++ ) {
    $parent = 0;
    $title = 'Employee services ' . $i;
    $content = $body;
    $fields = array( '_bc_navigation_panels' => 'both', '_bc_page_icon' => 'document' );
    if ( $i <= 3 ) {
        $title = array( '', 'Leave and time off', 'Leave options', 'Planning guide' )[ $i ];
        $parent = 1 === $i ? 0 : 1;
        $fields['_wp_page_template'] = 'bc-topic-landing';
        $fields['_bc_hub_section_menu'] = '1';
        if ( 3 === $i ) $fields['_bc_guide_start'] = '1';
        $content = '';
    } elseif ( $i <= 11 ) {
        $title = 'Guide chapter ' . ( $i - 3 );
        $parent = 3;
    } elseif ( $i <= 23 ) {
        $title = 'Leave option ' . ( $i - 11 );
        $parent = 2;
    } elseif ( $i <= 83 ) {
        $parent = 12 + ( $i - 24 ) % 12;
    } elseif ( 84 === $i ) {
        $title = 'Taking leave without pay';
        $parent = 1;
        $content = $topic;
    } elseif ( $i <= 100 ) {
        $offset = ( $i - 85 ) % 4;
        $parent = array( 0, $i - 1, $i - 1, $i - 2 )[ $offset ];
    } else {
        $parent = 87 + 4 * ( $i % 4 ) + (int) ( $i % 8 >= 4 );
    }
    $id = 10000 + $i;
    $date = '2025-01-01 12:00:00';
    $posts[] = $wpdb->prepare( '(%d,%d,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%d)',
        $id, 1, $date, $date, $content, $title, 'Find information about ' . strtolower( $title ) . '.',
        'publish', 'service-' . $i, '', '', $date, $date, '', 'page', 'closed', $parent ? 10000 + $parent : 0 );
    foreach ( $fields as $key => $value ) {
        $meta[] = $wpdb->prepare( '(%d,%s,%s)', $id, $key, $value );
    }
    if ( 25 === count( $posts ) || $i === $size ) {
        $insert = "INSERT INTO $wpdb->posts (ID,post_author,post_date,post_date_gmt,post_content,post_title,post_excerpt,post_status,post_name,to_ping,pinged,post_modified,post_modified_gmt,post_content_filtered,post_type,comment_status,post_parent) VALUES ";
        if ( false === $wpdb->query( $insert . implode( ',', $posts ) ) ||
             false === $wpdb->query( "INSERT INTO $wpdb->postmeta (post_id,meta_key,meta_value) VALUES " . implode( ',', $meta ) ) ) {
            throw new RuntimeException( $wpdb->last_error );
        }
        $posts = $meta = array();
    }
}
if ( $promote ) {
    // Promote extra pages from level four to level three, keeping the same content.
    $wpdb->query( $wpdb->prepare( "UPDATE $wpdb->posts SET post_parent = 10086 + 4 * (ID %% 4) WHERE ID > 10100 AND ID <= %d AND post_type = 'page'", 10100 + $promote ) );
}
wp_cache_flush();
if ( (int) wp_count_posts( 'page' )->publish !== $size ) throw new RuntimeException( 'Incorrect page count.' );

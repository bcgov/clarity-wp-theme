<?php
/** Prepare a separate, disposable site for measuring actual editor saves. */
defined( 'CLARITY_BENCHMARK' ) && ! defined( 'ABSPATH' ) || exit;
$previous = 0;
$size = 5000;
$promote = 0;
require __DIR__ . '/seed.php';
$writer = wp_create_user( 'save-test-editor', 'disposable-local-test', 'save-tests@example.invalid' );
if ( is_wp_error( $writer ) ) throw new RuntimeException( $writer->get_error_message() );
( new WP_User( $writer ) )->set_role( 'editor' );
$draft = wp_insert_post( array(
    'post_type' => 'page', 'post_status' => 'draft', 'post_parent' => 10002,
    'post_title' => 'Draft for saving', 'post_content' => get_post_field( 'post_content', 10012, 'raw' ),
), true );
if ( is_wp_error( $draft ) ) throw new RuntimeException( $draft->get_error_message() );
file_put_contents( '/test-results/fixtures.json', wp_json_encode( array(
    'wordpress' => get_bloginfo( 'version' ), 'php' => PHP_VERSION, 'draft' => $draft,
    'short' => 10012, 'long' => 10084, 'wide' => 10101, 'move' => 10013,
) ) );

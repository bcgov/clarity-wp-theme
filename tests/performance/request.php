<?php
defined( 'CLARITY_BENCHMARK' ) && ! defined( 'ABSPATH' ) || exit;
$_SERVER['REQUEST_METHOD'] = 'GET';
$_GET['page_id'] = $target;
$_SERVER['REQUEST_URI'] = '/?page_id=' . $target;
define( 'WP_USE_THEMES', true );
require '/wordpress/wp-load.php';
remove_action( 'template_redirect', 'redirect_canonical' );
if ( $skipMenu ) {
    $menu = WP_Block_Type_Registry::get_instance()->get_registered( 'bcgov-clarity/mega-menu' );
    $menu->render_callback = '__return_empty_string';
}
$blocks = array();
$starts = array();
add_filter( 'pre_render_block', function ( $pre, $block ) use ( &$starts, $wpdb ) {
    $starts[ $block['blockName'] ][] = array( microtime( true ), $wpdb->num_queries );
    return $pre;
}, 1, 2 );
add_filter( 'render_block', function ( $html, $block ) use ( &$starts, &$blocks, $wpdb ) {
    $name = $block['blockName'];
    if ( ! empty( $starts[ $name ] ) && ( 0 === strpos( (string) $name, 'bcgov-clarity/' ) || 'core/post-content' === $name ) ) {
        list( $time, $count ) = array_pop( $starts[ $name ] );
        $blocks[ $name ] = array( 'ms' => round( 1000 * ( microtime( true ) - $time ), 2 ), 'queries' => $wpdb->num_queries - $count, 'bytes' => strlen( $html ) );
    }
    return $html;
}, 999, 2 );
$collections = array();
add_filter( 'the_posts', function ( $pages, $query ) use ( &$collections ) {
    if ( 'page' === $query->get( 'post_type' ) && count( $pages ) > 1 ) $collections[] = count( $pages );
    return $pages;
}, 10, 2 );
$lists = array();
add_filter( 'get_pages', function ( $pages ) use ( &$lists ) {
    $lists[] = count( $pages );
    return $pages;
} );
$start = microtime( true );
$count = $wpdb->num_queries;
wp( 'page_id=' . $target );
ob_start();
require ABSPATH . WPINC . '/template-loader.php';
$html = ob_get_clean();
$data = array(
    'ms' => round( 1000 * ( microtime( true ) - $start ), 2 ),
    'queries' => $wpdb->num_queries - $count, 'peakBytes' => memory_get_peak_usage(),
    'bytes' => strlen( $html ), 'blocks' => $blocks, 'lists' => $lists, 'collections' => $collections,
    'wordpress' => $wp_version, 'php' => PHP_VERSION, 'theme' => wp_get_theme()->get( 'Version' ),
    'page' => get_queried_object_id(),
);
file_put_contents( '/test-results/' . $label . '.json', json_encode( $data ) );
if ( $capture ) file_put_contents( '/test-results/' . $label . '.html', $html );

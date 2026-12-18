<?php
/** Dispatch real REST collections in one boot per picker. No network or HTTP bootstrap. */
defined( 'CLARITY_BENCHMARK' ) && ! defined( 'ABSPATH' ) || exit;
define( 'REST_REQUEST', true );
require '/wordpress/wp-load.php';
wp_set_current_user( 1 );
$server = rest_get_server();
$fields = 'id,parent,title,status,slug' . ( $related ? ',bcgov_clarity_protected' : '' );
$batches = array();
$start = microtime( true );
$before = $wpdb->num_queries;
for ( $number = 1; $number <= ceil( $size / 100 ); $number++ ) {
    $request = new WP_REST_Request( 'GET', '/wp/v2/pages' );
    $request->set_query_params( array(
        'context' => 'edit', 'status' => 'publish,draft,pending,future,private', '_fields' => $fields,
        'bcgov_clarity_page_picker' => 'true', 'per_page' => 100, 'page' => $number,
    ) );
    $response = rest_do_request( $request );
    $response = apply_filters( 'rest_post_dispatch', $response, $server, $request );
    if ( 200 !== $response->get_status() || (int) ( $response->get_headers()['X-WP-Total'] ?? 0 ) !== $size ) {
        throw new RuntimeException( 'Unexpected editor collection: ' . wp_json_encode( $response->get_headers() ) . ' ' . $response->get_status() );
    }
    $batches[] = wp_json_encode( $server->response_to_data( $response, false ) );
}
$data = array( 'ms' => round( 1000 * ( microtime( true ) - $start ) ), 'queries' => $wpdb->num_queries - $before, 'batches' => $batches );
file_put_contents( '/test-results/' . $label . '.json', wp_json_encode( $data ) );
if ( 100 === $size && ! $related ) {
    // Export only the WordPress dependencies needed for parsing titles and building URLs.
    $scripts = wp_scripts();
    $scripts->to_do = array();
    $scripts->all_deps( array( 'wp-url', 'wp-rich-text', 'wp-element', 'wp-i18n' ) );
    $code = '';
    foreach ( $scripts->to_do as $handle ) {
        $path = parse_url( $scripts->registered[ $handle ]->src ?? '', PHP_URL_PATH );
        if ( $path && is_file( '/wordpress' . $path ) ) $code .= file_get_contents( '/wordpress' . $path ) . "\n;\n";
    }
    file_put_contents( '/test-results/picker-deps.js', $code );
}

<?php
namespace ClarityThemeTests;

function expect( $condition, $message = 'Expectation failed' ) {
    if ( ! $condition ) { throw new \RuntimeException( $message ); }
}

function same( $actual, $expected ) {
    expect( $actual === $expected, 'Expected ' . wp_json_encode( $expected ) . '; received ' . wp_json_encode( $actual ) );
}

function check( $name, $callback ) {
    try {
        $callback();
        $GLOBALS['clarity_test_results'][] = array( 'name' => $name, 'passed' => true );
    } catch ( \Throwable $error ) {
        $GLOBALS['clarity_test_results'][] = array( 'name' => $name, 'passed' => false, 'error' => $error->getMessage() );
    }
}

function post( $attributes ) {
    $id = wp_insert_post( wp_slash( array_merge( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Test page' ), $attributes ) ), true );
    expect( ! is_wp_error( $id ) && $id > 0, is_wp_error( $id ) ? $id->get_error_message() : 'Fixture insert failed' );
    return $id;
}

function request( $route, $parameters = array(), $method = 'POST' ) {
    $request = new \WP_REST_Request( $method, $route );
    foreach ( $parameters as $key => $value ) { $request->set_param( $key, $value ); }
    return rest_do_request( $request );
}

function nested( $content, $depth ) {
    for ( $i = 0; $i < $depth; $i++ ) {
        $content = '<!-- wp:group --><div class="wp-block-group">' . $content . '</div><!-- /wp:group -->';
    }
    return $content;
}

function table( $caption = 'Requirements', $body = 'Value' ) {
    return '<!-- wp:table {"className":"bc-data-table"} --><figure class="wp-block-table bc-data-table"><table><thead><tr><th scope="col">Heading</th></tr></thead><tbody><tr><td>' . $body . '</td></tr></tbody></table><figcaption>' . $caption . '</figcaption></figure><!-- /wp:table -->';
}

class Counting_Parser extends \WP_Block_Parser {
    public static $calls = 0;
    public function parse( $document ) {
        self::$calls++;
        return parent::parse( $document );
    }
}

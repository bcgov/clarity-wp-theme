<?php
namespace ClarityThemeTests;

function content_review_checks( $editor_id ) {
    $id = post( array( 'post_content' => '<!-- wp:paragraph --><p>Saved body</p><!-- /wp:paragraph -->', 'post_excerpt' => 'Saved introduction' ) );
    $params = array( 'post_id' => $id, 'title' => 'Unsaved title', 'introduction' => 'Unsaved introduction', 'content' => '<!-- wp:heading {"level":4} --><h4 class="wp-block-heading">Unsaved heading</h4><!-- /wp:heading -->' );
    check( 'Content review requires permission for the selected page', function () use ( $params, $editor_id ) {
        wp_set_current_user( 0 ); same( request( '/bcgov-clarity/v1/content-review', $params )->get_status(), 401 );
        $subscriber = wp_insert_user( array( 'user_login' => 'review-subscriber', 'user_pass' => 'disposable-local-test', 'role' => 'subscriber' ) );
        wp_set_current_user( $subscriber ); same( request( '/bcgov-clarity/v1/content-review', $params )->get_status(), 403 );
        wp_set_current_user( $editor_id ); same( request( '/bcgov-clarity/v1/content-review', $params )->get_status(), 200 );
        wp_set_current_user( 1 );
        $post_id = post( array( 'post_type' => 'post' ) );
        same( request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'post_id' => $post_id ) ) )->get_status(), 403 );
    } );
    wp_set_current_user( 1 );
    check( 'Content review renders unsaved content without changing saved posts or global context', function () use ( $id, $params ) {
        $before = get_post( $id )->to_array(); $global = $GLOBALS['post'] ?? null;
        $response = request( '/bcgov-clarity/v1/content-review', $params ); same( $response->get_status(), 200 );
        $html = $response->get_data()['html'];
        expect( false !== strpos( $html, 'Unsaved introduction' ) && false !== strpos( $html, 'Unsaved heading' ) );
        expect( false === strpos( $html, 'Saved body' ) );
        same( get_post( $id )->to_array(), $before ); same( $GLOBALS['post'] ?? null, $global );
        same( $response->get_headers()['Cache-Control'], 'no-store, private' );
        $literal = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'introduction' => '<h2>Literal introduction text</h2>' ) ) )->get_data()['html'];
        expect( false !== strpos( $literal, '&lt;h2&gt;Literal introduction text&lt;/h2&gt;' ), 'Introduction must stay plain text like the page title renderer' );
        expect( false === strpos( $literal, '<h2>Literal introduction text</h2>' ) );
    } );
    check( 'Content review uses rendered component titles and actual accordion semantics', function () use ( $params ) {
        $child = '<!-- wp:bcgov-clarity/content-section {"title":"Dynamic section","headingLevel":4} --><!-- wp:paragraph --><p>Section body</p><!-- /wp:paragraph --><!-- /wp:bcgov-clarity/content-section -->';
        foreach ( array( 'tabs', 'icons', 'accordion' ) as $mode ) {
            $content = '<!-- wp:bcgov-clarity/content-sections {"presentation":"' . $mode . '"} -->' . $child . '<!-- /wp:bcgov-clarity/content-sections -->';
            $response = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => $content ) ) ); same( $response->get_status(), 200 );
            $html = $response->get_data()['html'];
            expect( false !== strpos( $html, 'Dynamic section' ) );
            expect( 'accordion' === $mode ? false !== strpos( $html, '<summary' ) && false === strpos( $html, '<h4' ) : false !== strpos( $html, '<h4' ), 'Wrong heading semantics for ' . $mode );
        }
        $response = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => '<!-- wp:bcgov-clarity/featured-update {"title":"Dynamic update","headingLevel":5,"description":"Details","url":"/real-update"} /-->' ) ) );
        same( $response->get_status(), 200 ); expect( false !== strpos( $response->get_data()['html'], '<h5' ) );
    } );
    check( 'Content review resolves repeated published sources and generated heading anchors', function () use ( $params ) {
        $shared = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => '<!-- wp:heading --><h2 class="wp-block-heading">Shared heading</h2><!-- /wp:heading --><!-- wp:paragraph --><p>[Add shared detail]</p><!-- /wp:paragraph -->' ) );
        $private = post( array( 'post_type' => 'wp_block', 'post_status' => 'draft', 'post_content' => '<p>Unpublished secret</p>' ) );
        register_block_pattern( 'clarity-tests/review', array( 'title' => 'Review fixture', 'content' => '<!-- wp:heading {"level":4} --><h4 class="wp-block-heading">Registered heading</h4><!-- /wp:heading -->' ) );
        $content = str_repeat( '<!-- wp:block {"ref":' . $shared . '} /-->', 2 ) . '<!-- wp:block {"ref":' . $private . '} /--><!-- wp:pattern {"slug":"clarity-tests/review"} /-->';
        $response = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => $content ) ) ); same( $response->get_status(), 200 );
        $html = $response->get_data()['html']; same( substr_count( $html, '[Add shared detail]' ), 2 );
        expect( false !== strpos( $html, 'Registered heading' ) && false !== strpos( $html, 'id="section-shared-heading-2"' ) );
        expect( false === strpos( $html, 'Unpublished secret' ) );
        Counting_Parser::$calls = 0; $remaining = 2000;
        expect( bcgov_clarity_review_budget( parse_blocks( str_repeat( '<!-- wp:block {"ref":' . $shared . '} /-->', 12 ) ), $remaining ) );
        expect( Counting_Parser::$calls <= 2, 'Review preflight reparsed repeated shared sources' );
    } );
    check( 'Content review preserves native synced-pattern overrides', function () use ( $params ) {
        $shared = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => '<!-- wp:paragraph {"metadata":{"name":"Review text","bindings":{"content":{"source":"core/pattern-overrides"}}}} --><p>Original shared text</p><!-- /wp:paragraph -->' ) );
        $attrs = array( 'ref' => $shared, 'content' => array( 'Review text' => array( 'content' => 'Current overridden text' ) ) );
        $content = '<!-- wp:block ' . wp_json_encode( $attrs ) . ' /-->';
        expect( false !== strpos( do_blocks( $content ), 'Current overridden text' ), 'Native override fixture did not bind' );
        $response = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => $content ) ) );
        same( $response->get_status(), 200 );
        expect( false !== strpos( $response->get_data()['html'], 'Current overridden text' ) );
        expect( false === strpos( $response->get_data()['html'], 'Original shared text' ) );
    } );
    check( 'Content review omits technical template renderers and reports partial scope', function () use ( $params ) {
        $content = '<!-- wp:paragraph --><p>Real body</p><!-- /wp:paragraph --><!-- wp:post-content /--><!-- wp:template-part {"slug":"header"} /--><!-- wp:query {"query":{"perPage":1000}} /-->';
        $response = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => $content ) ) );
        same( $response->get_status(), 200 ); same( $response->get_data()['omitted'], 3 );
        expect( false !== strpos( $response->get_data()['html'], 'Real body' ), 'Body missing from omission fixture' );
        expect( false === strpos( $response->get_data()['html'], 'bc-site-header' ), 'Header was not omitted' );
    } );
    check( 'Content review bounds size, nesting, reference fan-out and cycles', function () use ( $params ) {
        $a = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish' ) );
        $b = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => '<!-- wp:block {"ref":' . $a . '} /-->' ) );
        wp_update_post( array( 'ID' => $a, 'post_content' => '<!-- wp:block {"ref":' . $b . '} /-->' ) );
        foreach ( array( '<!-- wp:block {"ref":' . $a . '} /-->', nested( '<p>Deep</p>', 22 ), str_repeat( '<!-- wp:paragraph --><p>Item</p><!-- /wp:paragraph -->', 2001 ), '<!-- wp:pattern {"slug":["malformed"]} /-->', '<!-- wp:block {"ref":[1]} /-->' ) as $content ) {
            same( request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => $content ) ) )->get_status(), 422 );
        }
        same( request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => str_repeat( 'x', 1024 * 1024 + 1 ) ) ) )->get_status(), 400 );
    } );
    check( 'Failed and oversized review renders restore context and do not affect saving', function () use ( $params, $id ) {
        $global = $GLOBALS['post'] ?? null;
        register_block_type( 'clarity-tests/review-failure', array( 'render_callback' => function () { throw new \RuntimeException( 'Private failure details' ); } ) );
        $response = request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => '<!-- wp:clarity-tests/review-failure /-->' ) ) );
        same( $response->get_status(), 500 ); expect( false === strpos( wp_json_encode( $response->get_data() ), 'Private failure details' ) );
        same( $GLOBALS['post'] ?? null, $global );
        register_block_type( 'clarity-tests/review-large', array( 'render_callback' => function () { return str_repeat( 'x', 2 * 1024 * 1024 + 1 ); } ) );
        same( request( '/bcgov-clarity/v1/content-review', array_merge( $params, array( 'content' => '<!-- wp:clarity-tests/review-large /-->' ) ) )->get_status(), 422 );
        same( $GLOBALS['post'] ?? null, $global );
        $content = '<!-- wp:heading {"level":4} --><h4 class="wp-block-heading">Advisory only</h4><!-- /wp:heading --><!-- wp:paragraph --><p>[Add content] <a href="#">Example</a></p><!-- /wp:paragraph -->';
        same( request( '/wp/v2/pages/' . $id, array( 'content' => $content, 'status' => 'publish' ) )->get_status(), 200 );
        same( get_post_field( 'post_content', $id ), $content );
    } );
}

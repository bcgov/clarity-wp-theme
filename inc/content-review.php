<?php
/** Optional, on-demand editor review. Never changes content or publication rules. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_review_template_block( $name ) {
    return in_array( $name, array( 'core/query', 'core/post-content', 'core/post-template', 'core/template-part', 'core/navigation' ), true );
}

/** Bound nested and referenced content before the normal rendering pipeline expands it. */
function bcgov_clarity_review_budget( $blocks, &$remaining, $trail = array(), $depth = 0, &$sources = array(), &$omitted = 0 ) {
    if ( $depth > 20 ) return false;
    foreach ( $blocks as $block ) {
        if ( --$remaining < 0 ) return false;
        $name = $block['blockName'] ?? '';
        if ( bcgov_clarity_review_template_block( $name ) ) { $omitted++; continue; }
        $key = '';
        if ( 'core/block' === $name && ! empty( $block['attrs']['ref'] ) ) {
            if ( ! is_int( $block['attrs']['ref'] ) || $block['attrs']['ref'] < 1 ) return false;
            $key = 'post:' . $block['attrs']['ref'];
        }
        if ( 'core/pattern' === $name && ! empty( $block['attrs']['slug'] ) ) {
            if ( ! is_string( $block['attrs']['slug'] ) ) return false;
            $key = 'pattern:' . $block['attrs']['slug'];
        }
        if ( $key ) {
            if ( isset( $trail[ $key ] ) ) return false;
            if ( ! array_key_exists( $key, $sources ) ) {
                $content = '';
                if ( 'core/block' === $name ) {
                    $post = get_post( absint( $block['attrs']['ref'] ) );
                    if ( $post && 'wp_block' === $post->post_type && 'publish' === $post->post_status && ! $post->post_password ) $content = $post->post_content;
                } else {
                    $registry = WP_Block_Patterns_Registry::get_instance();
                    if ( $registry->is_registered( $block['attrs']['slug'] ) ) $content = $registry->get_registered( $block['attrs']['slug'] )['content'];
                }
                $sources[ $key ] = parse_blocks( $content );
            }
            $next = $trail;
            $next[ $key ] = true;
            if ( ! bcgov_clarity_review_budget( $sources[ $key ], $remaining, $next, $depth + 1, $sources, $omitted ) ) return false;
        }
        if ( ! empty( $block['innerBlocks'] ) && ! bcgov_clarity_review_budget( $block['innerBlocks'], $remaining, $trail, $depth + 1, $sources, $omitted ) ) return false;
    }
    return true;
}

function bcgov_clarity_render_content_review( $request ) {
    $content = $request->get_param( 'content' );
    $remaining = 2000;
    $omitted = 0;
    $sources = array();
    $content = bcgov_clarity_normalize_identifiers( $content );
    if ( strlen( $content ) > 1024 * 1024 || ! bcgov_clarity_review_budget( parse_blocks( $content ), $remaining, array(), 0, $sources, $omitted ) ) {
        return new WP_Error( 'bcgov_clarity_review_size', __( 'This content could not be reviewed within the size and structure limits. Review its headings and links manually.', 'bcgov-clarity' ), array( 'status' => 422 ) );
    }
    $preview = clone get_post( $request->get_param( 'post_id' ) );
    $preview->post_content = $content;
    $preview->post_title = $request->get_param( 'title' );
    $preview->post_excerpt = $request->get_param( 'introduction' );
    $keys = array( 'post', 'id', 'authordata', 'currentday', 'currentmonth', 'page', 'pages', 'multipage', 'more', 'numpages' );
    $previous = array();
    foreach ( $keys as $key ) if ( array_key_exists( $key, $GLOBALS ) ) $previous[ $key ] = $GLOBALS[ $key ];
    $context = function ( $page ) use ( $preview ) { return $page && (int) $page->ID === (int) $preview->ID ? $preview : $page; };
    $skip_templates = function ( $html, $block ) {
        if ( bcgov_clarity_review_template_block( $block['blockName'] ?? '' ) ) { return ''; }
        return $html;
    };
    try {
        $GLOBALS['post'] = $preview;
        setup_postdata( $preview );
        add_filter( 'bcgov_clarity_context_page', $context, 100 );
        // Core's preset-style pre-render filter can reset an earlier short-circuit.
        add_filter( 'pre_render_block', $skip_templates, PHP_INT_MAX, 2 );
        $prepared = bcgov_clarity_prepared_content( $content );
        $html = ( $preview->post_excerpt ? '<div class="bc-page-introduction">' . wpautop( esc_html( $preview->post_excerpt ), false ) . '</div>' : '' ) . do_blocks( $prepared['content'] );
        if ( strlen( $html ) > 2 * 1024 * 1024 ) return new WP_Error( 'bcgov_clarity_review_output', __( 'The rendered content is too large for this review. Review its headings and links manually.', 'bcgov-clarity' ), array( 'status' => 422 ) );
        $response = new WP_REST_Response( array( 'html' => $html, 'base_url' => get_permalink( $preview->ID ), 'omitted' => $omitted ) );
        $response->header( 'Cache-Control', 'no-store, private' );
        return $response;
    } catch ( Throwable $error ) {
        return new WP_Error( 'bcgov_clarity_review_render', __( 'The content could not be rendered for review. You can continue editing and try again.', 'bcgov-clarity' ), array( 'status' => 500 ) );
    } finally {
        remove_filter( 'bcgov_clarity_context_page', $context, 100 );
        remove_filter( 'pre_render_block', $skip_templates, PHP_INT_MAX );
        foreach ( $keys as $key ) {
            if ( array_key_exists( $key, $previous ) ) $GLOBALS[ $key ] = $previous[ $key ];
            else unset( $GLOBALS[ $key ] );
        }
    }
}

add_action( 'rest_api_init', function () {
    register_rest_route( 'bcgov-clarity/v1', '/content-review', array(
        'methods' => 'POST', 'callback' => 'bcgov_clarity_render_content_review',
        'permission_callback' => function ( $request ) {
            $post = get_post( $request->get_param( 'post_id' ) );
            return $post && in_array( $post->post_type, apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ), true ) && current_user_can( 'edit_post', $post->ID );
        },
        'args' => array(
            'post_id' => array( 'type' => 'integer', 'required' => true, 'minimum' => 1 ),
            'content' => array( 'type' => 'string', 'required' => true, 'maxLength' => 1024 * 1024 ),
            'title' => array( 'type' => 'string', 'default' => '', 'maxLength' => 1000 ),
            'introduction' => array( 'type' => 'string', 'default' => '', 'maxLength' => 10000 ),
        ),
    ) );
} );

add_action( 'init', function () {
    wp_register_script( 'bcgov-clarity-content-review', get_theme_file_uri( 'assets/js/content-review.js' ), array( 'wp-api-fetch', 'wp-blocks', 'wp-components', 'wp-data', 'wp-editor', 'wp-edit-post', 'wp-element', 'wp-i18n', 'wp-plugins' ), wp_get_theme()->get( 'Version' ), true );
} );

add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    $types = apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) );
    if ( ! $screen || 'post' !== $screen->base || ! in_array( $screen->post_type, $types, true ) ) return;
    wp_enqueue_script( 'bcgov-clarity-content-review' );
    wp_add_inline_script( 'bcgov-clarity-content-review', 'window.bcgovClarityReviewTypes = ' . wp_json_encode( $types ) . ';', 'before' );
} );

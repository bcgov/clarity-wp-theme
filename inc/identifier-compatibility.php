<?php
/** Read/write compatibility for content created before Clarity 2.0. */
defined( 'ABSPATH' ) || exit;

/** Restrict writes to core content and post types explicitly used by the page editor. */
function bcgov_clarity_identifier_post_types() {
    $core = array( 'post', 'page', 'wp_block', 'wp_template', 'wp_template_part', 'wp_navigation', 'wp_global_styles', 'custom_css', 'revision' );
    $editor = (array) apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) );
    $types = (array) apply_filters( 'bcgov_clarity_identifier_post_types', array_merge( $core, $editor ) );
    return array_values( array_unique( array_filter( array_map( 'sanitize_key', $types ) ) ) );
}

function bcgov_clarity_identifier_supported_post( $post ) {
    $post = (array) $post;
    $type = $post['post_type'] ?? '';
    if ( 'revision' === $type ) { $type = get_post_type( (int) ( $post['post_parent'] ?? 0 ) ); }
    return $type && in_array( $type, bcgov_clarity_identifier_post_types(), true );
}

/** Only technical content tokens change; storage keys and visible labels stay stable. */
function bcgov_clarity_identifier_replacements() {
    return array(
        'bc-practice/' => 'bcgov-clarity/',
        'bc-practice\\/' => 'bcgov-clarity\\/',
        'wp-block-bc-practice-' => 'wp-block-bcgov-clarity-',
        'bc-practice-header' => 'bcgov-clarity-header',
        'bc-practice-footer' => 'bcgov-clarity-footer',
    );
}

function bcgov_clarity_normalize_identifiers( $content ) {
    return is_string( $content ) && false !== strpos( $content, 'bc-practice' ) ? strtr( $content, bcgov_clarity_identifier_replacements() ) : $content;
}

/** Transform a parsed block in memory; do not write to its source record. */
function bcgov_clarity_normalize_identifier_tree( $value ) {
    if ( is_string( $value ) ) {
        return bcgov_clarity_normalize_identifiers( $value );
    }
    if ( is_array( $value ) ) {
        $normalized = array();
        foreach ( $value as $key => $item ) {
            $normalized[ is_string( $key ) ? bcgov_clarity_normalize_identifiers( $key ) : $key ] = bcgov_clarity_normalize_identifier_tree( $item );
        }
        return $normalized;
    }
    return $value;
}
add_filter( 'render_block_data', 'bcgov_clarity_normalize_identifier_tree', 5 );
add_filter( 'the_content', 'bcgov_clarity_normalize_identifiers', 5 );

/** Native saves also cover old content restored or published from a workflow snapshot. */
add_filter( 'wp_insert_post_data', function ( $data ) {
    if ( isset( $data['post_content'] ) && bcgov_clarity_identifier_supported_post( $data ) ) {
        $data['post_content'] = bcgov_clarity_normalize_identifiers( $data['post_content'] );
    }
    return $data;
}, 5 );

/** Core editors receive matching names and wrapper classes before client-side parsing. */
function bcgov_clarity_prepare_identifier_response( $response ) {
    if ( ! $response instanceof WP_REST_Response ) {
        return $response;
    }
    $data = $response->get_data();
    if ( isset( $data['content']['raw'] ) && is_string( $data['content']['raw'] ) ) {
        $data['content']['raw'] = bcgov_clarity_normalize_identifiers( $data['content']['raw'] );
        $response->set_data( $data );
    }
    return $response;
}
add_action( 'rest_api_init', function () {
    foreach ( bcgov_clarity_identifier_post_types() as $post_type ) {
        add_filter( 'rest_prepare_' . $post_type, 'bcgov_clarity_prepare_identifier_response', 5 );
    }
    // The templates controller uses the same authenticated raw-content shape.
    foreach ( array( 'wp_template', 'wp_template_part', 'revision', 'autosave' ) as $post_type ) {
        add_filter( 'rest_prepare_' . $post_type, 'bcgov_clarity_prepare_identifier_response', 5 );
    }
} );

/** Preserve existing companion hook consumers while new integrations adopt the new prefix. */
foreach ( array( 'context_page', 'footer_feedback', 'page_image', 'page_preview', 'page_terms', 'page_editor_types', 'page_meta' ) as $bcgov_clarity_hook_suffix ) {
    add_filter( 'bcgov_clarity_' . $bcgov_clarity_hook_suffix, function ( $value, ...$args ) use ( $bcgov_clarity_hook_suffix ) {
        static $running = false;
        $legacy = 'bc_practice_' . $bcgov_clarity_hook_suffix;
        if ( $running || ! has_filter( $legacy ) ) {
            return $value;
        }
        $running = true;
        try {
            return apply_filters( $legacy, $value, ...$args );
        } finally {
            $running = false;
        }
    }, 5, 99 );
}
unset( $bcgov_clarity_hook_suffix );

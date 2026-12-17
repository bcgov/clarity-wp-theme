<?php
/** A reversible page-editor inserter trial. Existing registrations and content stay intact. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_block_access_enabled() {
    return (bool) apply_filters( 'bcgov_clarity_block_access_enabled', true );
}
function bcgov_clarity_technical_blocks_allowed() {
    return (bool) apply_filters( 'bcgov_clarity_technical_blocks_allowed', current_user_can( 'manage_options' ) );
}
function bcgov_clarity_content_block_names() {
    return array(
        'core/paragraph', 'core/heading', 'core/list', 'core/list-item', 'core/quote',
        'core/image', 'core/gallery', 'core/audio', 'core/video', 'core/file', 'core/cover',
        'core/buttons', 'core/button', 'core/columns', 'core/column', 'core/group',
        'core/details', 'core/table', 'core/separator', 'core/embed', 'core/footnotes',
        'core/block', 'core/pattern', 'core/missing', 'core/search',
        'bcgov-clarity/child-page-cards', 'bcgov-clarity/icon', 'bcgov-clarity/accordion-controls', 'bcgov-clarity/steps', 'bcgov-clarity/step',
        'bcgov-clarity/resource-tabs', 'bcgov-clarity/resource-panel', 'bcgov-clarity/audience-tabs', 'bcgov-clarity/audience-panel',
        'bcgov-clarity/content-sections', 'bcgov-clarity/content-section',
        'bcgov-clarity/labelled-list', 'bcgov-clarity/labelled-row',
        'bcgov-clarity/featured-update', 'bcgov-clarity/agenda', 'bcgov-clarity/event-day', 'bcgov-clarity/event',
    );
}
add_filter( 'allowed_block_types_all', function ( $allowed, $context ) {
    if ( ! bcgov_clarity_block_access_enabled() || false === $allowed || 'core/edit-site' === ( $context->name ?? '' ) || empty( $context->post ) || 'page' !== $context->post->post_type ) { return $allowed; }
    $approved = bcgov_clarity_content_block_names();
    if ( bcgov_clarity_technical_blocks_allowed() ) { $approved = array_merge( $approved, array( 'core/html', 'core/shortcode', 'core/code', 'core/preformatted', 'core/math', 'core/freeform' ) ); }
    $types = true === $allowed ? array_keys( WP_Block_Type_Registry::get_instance()->get_all_registered() ) : $allowed;
    // Leave unrelated plugin namespaces for a separate, explicit integration review.
    return array_values( array_filter( $types, function ( $name ) use ( $approved ) {
        if ( 0 !== strpos( $name, 'core/' ) && 0 !== strpos( $name, 'bcgov-clarity/' ) && 'bc-page-feedback/form' !== $name ) { return true; }
        return in_array( $name, $approved, true );
    } ) );
}, 20, 2 );

add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    if ( ! bcgov_clarity_block_access_enabled() || ! $screen || 'post' !== $screen->base || 'page' !== $screen->post_type ) { return; }
    wp_register_script( 'bcgov-clarity-block-access', get_theme_file_uri( 'assets/js/block-access.js' ), array( 'wp-blocks', 'wp-hooks', 'wp-dom-ready', 'wp-data' ), wp_get_theme()->get( 'Version' ), true );
    wp_add_inline_script( 'bcgov-clarity-block-access', 'window.bcgovClarityBlockAccess = ' . wp_json_encode( array( 'technical' => bcgov_clarity_technical_blocks_allowed() ) ) . ';', 'before' );
    // Install the registration filter before the component registrations consume it.
    $scripts = wp_scripts();
    if ( isset( $scripts->registered['bcgov-clarity-editor-tools'] ) ) { $scripts->registered['bcgov-clarity-editor-tools']->deps[] = 'bcgov-clarity-block-access'; }
    wp_enqueue_script( 'bcgov-clarity-block-access' );
}, 5 );

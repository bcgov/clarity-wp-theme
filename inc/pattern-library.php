<?php
/** Pattern categories describe components and layouts. Block categories remain separate. */
defined( 'ABSPATH' ) || exit;

/** Resolve the one setup-only starter without changing saved pattern content. */
function bcgov_clarity_navigation_starter_settings( $context ) {
    $page_types = apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) );
    if ( 'core/edit-site' === ( $context->name ?? '' ) || empty( $context->post ) || ! in_array( $context->post->post_type, $page_types, true ) ) {
        return array();
    }
    $registry = WP_Block_Patterns_Registry::get_instance();
    if ( ! $registry->is_registered( 'bcgov-clarity/page-topic' ) ) {
        return array();
    }
    $pattern = $registry->get_registered( 'bcgov-clarity/page-topic' );
    return array(
        'template' => 'bc-topic-landing',
        'content' => serialize_blocks( bcgov_clarity_expand_content_blocks( parse_blocks( $pattern['content'] ) ) ),
    );
}

/** Independent pattern copies use normal block editing; authored locks still apply. */
add_filter( 'block_editor_settings_all', function ( $settings, $context ) {
    $settings['disableContentOnlyForUnsyncedPatterns'] = true;
    $starter = bcgov_clarity_navigation_starter_settings( $context );
    if ( $starter ) {
        $settings['bcgovClarityNavigationStarter'] = $starter;
    }
    return $settings;
}, 10, 2 );

add_action( 'init', function () {
    foreach ( array(
        'bcgov-clarity-common' => 'Common patterns',
        'bcgov-clarity-cards' => 'Cards and panels',
        'bcgov-clarity-text' => 'Text and columns',
        'bcgov-clarity-introductions' => 'Images and introductions',
        'bcgov-clarity-lists' => 'Lists and checklists',
        'bcgov-clarity-links' => 'Links',
        'bcgov-clarity-tabs-accordions' => 'Tabs and accordions',
        'bcgov-clarity-processes' => 'Steps and processes',
        'bcgov-clarity-comparisons-tables' => 'Comparisons and tables',
        'bcgov-clarity-notices' => 'Notices and callouts',
        'bcgov-clarity-news' => 'News and events',
        'bcgov-clarity-contact' => 'Contact and support',
        'bcgov-clarity-site-header' => 'Header and site navigation',
        'bcgov-clarity-section-navigation' => 'Page and section navigation',
        'bcgov-clarity-page-information' => 'Page information',
    ) as $slug => $label ) {
        register_block_pattern_category( $slug, array( 'label' => $label ) );
    }
} );

/** Reserve generated page structure for template authors; registrations remain. */
add_filter( 'allowed_block_types_all', function ( $allowed, $context ) {
    // These dynamic layout blocks remain available to template authors.
    $page_types = apply_filters( 'bcgov_clarity_page_editor_types', array( 'page', 'post' ) );
    if ( 'core/edit-site' === ( $context->name ?? '' ) || empty( $context->post ) || ! in_array( $context->post->post_type, $page_types, true ) ) {
        return $allowed;
    }
    if ( false === $allowed ) {
        return $allowed;
    }
    $types = true === $allowed ? array_keys( WP_Block_Type_Registry::get_instance()->get_all_registered() ) : $allowed;
    return array_values( array_diff( $types, array(
        'bcgov-clarity/page-title', 'bcgov-clarity/home-content', 'bcgov-clarity/footer-feedback',
        'bcgov-clarity/reading-navigation', 'bcgov-clarity/section-menu', 'bcgov-clarity/breadcrumbs',
        'bcgov-clarity/page-introduction', 'bcgov-clarity/topic-navigation', 'bcgov-clarity/child-page-cards',
        'bcgov-clarity/page-information', 'bcgov-clarity/last-updated', 'bcgov-clarity/mega-menu',
        'bcgov-clarity/page-contents', 'bcgov-clarity/guide-contents', 'bcgov-clarity/guide-navigation',
    ) ) );
}, 10, 2 );

/** Keep the stable template slug and saved layouts; change its editor-facing label only. */
add_filter( 'theme_page_templates', function ( $templates ) {
    if ( isset( $templates['bc-topic-landing'] ) ) { $templates['bc-topic-landing'] = 'Navigation page'; }
    return $templates;
} );
function bcgov_clarity_navigation_template_label( $template ) {
    if ( $template && 'bc-topic-landing' === $template->slug && in_array( $template->theme, array( get_stylesheet(), get_template() ), true ) ) {
        $template = clone $template; $template->title = 'Navigation page';
    }
    return $template;
}
add_filter( 'get_block_templates', function ( $templates ) { return array_map( 'bcgov_clarity_navigation_template_label', $templates ); } );
add_filter( 'get_block_template', 'bcgov_clarity_navigation_template_label' );
// WordPress returns customized templates before its final get_block_template filter.
add_filter( 'pre_get_block_template', function ( $value, $id, $type ) {
    static $resolving = false;
    if ( $resolving || 'wp_template' !== $type || ! in_array( $id, array( get_stylesheet() . '//bc-topic-landing', get_template() . '//bc-topic-landing' ), true ) ) { return $value; }
    if ( null !== $value ) { return bcgov_clarity_navigation_template_label( $value ); }
    $resolving = true;
    try { return bcgov_clarity_navigation_template_label( get_block_template( $id, $type ) ); }
    finally { $resolving = false; }
}, 99, 3 );

/** Core alphabetizes categories; pin the native Common patterns entry in the inserter. */
add_action( 'enqueue_block_editor_assets', function () {
    wp_enqueue_script( 'bcgov-clarity-common-patterns', get_theme_file_uri( 'assets/js/common-patterns.js' ), array( 'wp-dom-ready', 'wp-i18n' ), wp_get_theme()->get( 'Version' ), true );
    wp_add_inline_script( 'bcgov-clarity-common-patterns', 'window.bcgovClarityCommonPatterns = ' . wp_json_encode( array( 'label' => __( 'Common patterns', 'bcgov-clarity' ) ) ) . ';', 'before' );
} );

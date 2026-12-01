<?php
/** One content model for accordions, tabs and icon summaries. */
defined( 'ABSPATH' ) || exit;

add_action( 'init', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_register_script( 'bcgov-clarity-content-sections', get_theme_file_uri( 'assets/js/content-sections.js' ), array( 'bcgov-clarity-pattern-components' ), $version, true );
    register_block_type( 'bcgov-clarity/content-sections', array(
        'api_version' => 3, 'title' => __( 'Content sections', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'index-card',
        'attributes' => array(
            'anchor' => array( 'type' => 'string', 'default' => '' ),
            'presentation' => array( 'type' => 'string', 'enum' => array( 'accordion', 'tabs', 'icons' ), 'default' => 'accordion' ),
            'label' => array( 'type' => 'string', 'default' => 'Content sections' ),
        ),
        'provides_context' => array( 'bcgov-clarity/sections-presentation' => 'presentation' ),
        'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-content-sections',
        'render_callback' => function ( $a, $content ) {
            $mode = $a['presentation'] ?? 'accordion';
            $classes = array( 'accordion' => 'bc-accordion-group', 'tabs' => 'bc-resource-tabs', 'icons' => 'bc-icon-list' );
            $wrapper = get_block_wrapper_attributes( array( 'class' => 'bc-content-sections ' . ( $classes[ $mode ] ?? $classes['accordion'] ), 'id' => $a['anchor'] ?? '' ) );
            return '<div ' . $wrapper . ' data-tab-label="' . esc_attr( $a['label'] ?? 'Content sections' ) . '">' . ( 'accordion' === $mode ? render_block( array( 'blockName' => 'bcgov-clarity/accordion-controls', 'attrs' => array(), 'innerBlocks' => array(), 'innerHTML' => '', 'innerContent' => array() ) ) : '' ) . $content . '</div>';
        },
    ) );
    register_block_type( 'bcgov-clarity/content-section', array(
        'api_version' => 3, 'title' => __( 'Content section', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'excerpt-view',
        'parent' => array( 'bcgov-clarity/content-sections' ), 'uses_context' => array( 'bcgov-clarity/sections-presentation' ),
        'attributes' => array(
            'anchor' => array( 'type' => 'string', 'default' => '' ),
            'title' => array( 'type' => 'string', 'default' => '' ), 'headingLevel' => bcgov_clarity_heading_level_attribute(),
            'icon' => array( 'type' => 'string', 'default' => 'info', 'enum' => array_keys( bcgov_clarity_component_icons() ) ),
            'titleAnchor' => array( 'type' => 'string', 'default' => '' ), 'open' => array( 'type' => 'boolean', 'default' => false ),
        ),
        'supports' => array( 'html' => false, 'anchor' => true, 'reusable' => false ), 'editor_script' => 'bcgov-clarity-content-sections',
        'render_callback' => function ( $a, $content, $block ) {
            $mode = $block->context['bcgov-clarity/sections-presentation'] ?? 'accordion';
            $title = wp_kses_post( $a['title'] ?? '' );
            $title_id = empty( $a['titleAnchor'] ) ? '' : ' id="' . esc_attr( $a['titleAnchor'] ) . '"';
            if ( 'accordion' === $mode ) {
                return '<details ' . get_block_wrapper_attributes( array( 'class' => 'wp-block-details bc-content-section bc-accordion-item', 'id' => $a['anchor'] ?? '' ) ) . ( ! empty( $a['open'] ) ? ' open' : '' ) . '><summary' . $title_id . '>' . $title . '</summary>' . $content . '</details>';
            }
            $level = in_array( $a['headingLevel'] ?? 3, range( 2, 6 ), true ) ? ( $a['headingLevel'] ?? 3 ) : 3;
            $heading = '<h' . $level . $title_id . ' class="' . ( 'tabs' === $mode ? 'bc-tab-panel-title' : 'bc-content-section-title' ) . '">' . $title . '</h' . $level . '>';
            $wrapper = get_block_wrapper_attributes( array( 'class' => 'bc-content-section ' . ( 'tabs' === $mode ? 'bc-tab-panel' : 'bc-icon-text' ), 'id' => $a['anchor'] ?? '' ) );
            return '<section ' . $wrapper . '>' . ( 'tabs' === $mode ? $heading : '' ) . ( 'icons' === $mode ? '<div class="bc-component-icon" aria-hidden="true">' . bcgov_clarity_component_svg( $a['icon'] ?? 'info' ) . '</div>' : '' ) . '<div class="' . ( 'tabs' === $mode ? 'bc-content-section-tab-body' : 'bc-icon-text-body' ) . '">' . ( 'tabs' === $mode ? '' : $heading ) . $content . '</div>' . '</section>';
        },
    ) );
} );
add_action( 'enqueue_block_editor_assets', function () { wp_enqueue_script( 'bcgov-clarity-content-sections' ); } );

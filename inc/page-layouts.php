<?php
/** Consistent presentation for the theme's standard page templates. */
defined( 'ABSPATH' ) || exit;

/** Empty layout preserves previously saved blocks and custom templates. */
function bcgov_clarity_page_layout( $page, $layout = '' ) {
    if ( ! $page || ! in_array( $layout, array( 'topic', 'navigation' ), true ) ) {
        return '';
    }
    return bcgov_clarity_page_meta( $page->ID, '_bc_guide_start' ) ? 'guide' : $layout;
}

/** Use the existing guide traversal, preserving nested chapter order and boundaries. */
function bcgov_clarity_layout_chapters( $root ) {
    $groups = array();
    foreach ( bcgov_clarity_guide_pages( $root ) as $page ) {
        $groups[ $page->post_parent ][] = $page;
    }
    $ordered = array();
    $seen = array( $root => true );
    bcgov_clarity_guide_order( $root, $groups, $ordered, $seen );
    return $ordered;
}

function bcgov_clarity_render_layout_title( $page, $layout, $copy, $information ) {
    $classes = 'bc-page-title bc-layout-title bc-layout-title-' . $layout;
    if ( 'guide' !== $layout ) {
        return '<div ' . get_block_wrapper_attributes( array( 'class' => $classes ) ) . '>' . $copy . $information . '</div>';
    }
    $image = '';
    if ( ! post_password_required( $page ) ) {
        $attributes = array( 'alt' => '', 'class' => 'bc-layout-guide-image', 'loading' => 'eager' );
        $image = apply_filters( 'bcgov_clarity_page_image', get_the_post_thumbnail( $page, 'large', $attributes ), $page, $attributes );
    }
    $frame = '<div class="bc-layout-guide-introduction' . ( $image ? ' has-guide-image' : '' ) . '"><div class="bc-layout-guide-copy">' . $copy . '</div>';
    if ( $image ) {
        $frame .= '<figure class="bc-layout-guide-media">' . $image . '</figure>';
    }
    return '<div ' . get_block_wrapper_attributes( array( 'class' => $classes ) ) . '>' . $frame . '</div>' . $information . '</div>';
}

/** Find the opted-in title block, including inside core Group blocks. */
function bcgov_clarity_find_template_layout( $blocks ) {
    foreach ( $blocks as $block ) {
        if ( 'bcgov-clarity/page-title' === $block['blockName'] && in_array( $block['attrs']['layout'] ?? '', array( 'topic', 'navigation' ), true ) ) {
            return $block['attrs']['layout'];
        }
        $layout = bcgov_clarity_find_template_layout( $block['innerBlocks'] ?? array() );
        if ( $layout ) {
            return $layout;
        }
    }
    return '';
}

function bcgov_clarity_page_template_layout( $id ) {
    $slug = bcgov_clarity_page_meta( $id, '_wp_page_template' );
    $slug = ! $slug || 'default' === $slug ? 'page' : $slug;
    $template = get_block_template( get_stylesheet() . '//' . $slug, 'wp_template' );
    return $template ? bcgov_clarity_find_template_layout( parse_blocks( $template->content ) ) : '';
}

/** A legacy template alias keeps its earlier title and navigation behaviour. */
function bcgov_clarity_legacy_layout_blocks( $blocks ) {
    $result = array();
    foreach ( $blocks as $block ) {
        if ( 0 === strpos( $block['blockName'] ?? '', 'bcgov-clarity/' ) ) {
            unset( $block['attrs']['layout'] );
        }
        if ( isset( $block['attrs']['className'] ) ) {
            $block['attrs']['className'] = trim( str_replace( 'bc-layout-consistent', '', $block['attrs']['className'] ) );
        }
        $block['innerHTML'] = str_replace( ' bc-layout-consistent', '', $block['innerHTML'] );
        $block['innerContent'] = array_map( function ( $part ) { return is_string( $part ) ? str_replace( ' bc-layout-consistent', '', $part ) : $part; }, $block['innerContent'] );
        $block['innerBlocks'] = bcgov_clarity_legacy_layout_blocks( $block['innerBlocks'] );
        $result[] = $block;
    }
    return $result;
}

add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-page-layouts', get_theme_file_uri( 'assets/css/page-layouts.css' ), array( 'bcgov-clarity-refinements' ), wp_get_theme()->get( 'Version' ) );
}, 30 );

/** Explain template-controlled choices without changing stored overrides. */
add_action( 'enqueue_block_editor_assets', function () {
    $screen = get_current_screen();
    if ( ! $screen || 'post' !== $screen->base || ! in_array( $screen->post_type, apply_filters( 'bcgov_clarity_page_editor_types', array( 'page' ) ), true ) ) {
        return;
    }
    $layouts = array();
    foreach ( array( 'default' => 'page', 'bc-topic-landing' => 'bc-topic-landing', 'bc-long-reference' => 'bc-long-reference' ) as $key => $slug ) {
        $template = get_block_template( get_stylesheet() . '//' . $slug, 'wp_template' );
        $layouts[ $key ] = $template ? bcgov_clarity_find_template_layout( parse_blocks( $template->content ) ) : '';
    }
    wp_add_inline_script( 'bcgov-clarity-page-settings', 'window.bcgovClarityPageLayouts = ' . wp_json_encode( $layouts ) . ';', 'before' );
}, 30 );

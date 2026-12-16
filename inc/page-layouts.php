<?php
/** Consistent presentation for the theme's standard page templates. */
defined( 'ABSPATH' ) || exit;

/** An empty layout lets custom templates control their presentation. */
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

/** Share one chapter sequence between the menu and Previous/Next, in either render order.
 * Keep only the last sequence in this request. Cards and standalone guide queries stay live.
 */
function bcgov_clarity_chapter_sequence( $root, $page_id ) {
    static $last_key = null, $chapters = array();
    // Changing a nested guide boundary can change the order without editing a post.
    $key = array(
        get_current_blog_id(), get_current_user_id(), get_locale(), (int) $root, (int) $page_id,
        wp_cache_get_last_changed( 'posts' ), did_action( 'added_post_meta' ),
        did_action( 'updated_post_meta' ), did_action( 'deleted_post_meta' ),
    );
    if ( $key !== $last_key ) {
        $chapters = bcgov_clarity_layout_chapters( $root );
        $last_key = $key;
    }
    return $chapters;
}

function bcgov_clarity_render_layout_title( $page, $layout, $copy, $information ) {
    $classes = 'bc-page-title bc-layout-title bc-layout-title-' . $layout;
    $navigation = bcgov_clarity_title_navigation( $page, $layout );
    $row = $information || $navigation['trigger'] ? '<div class="bc-title-information-row">' . $information . $navigation['trigger'] . '</div>' : '';
    return '<div ' . get_block_wrapper_attributes( array( 'class' => $classes ) ) . '><div class="bc-layout-title-header">' . $copy . $row . '</div>' . $navigation['panel'] . '</div>';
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
    foreach ( array( 'default' => 'page', 'bc-topic-landing' => 'bc-topic-landing' ) as $key => $slug ) {
        $template = get_block_template( get_stylesheet() . '//' . $slug, 'wp_template' );
        $layouts[ $key ] = $template ? bcgov_clarity_find_template_layout( parse_blocks( $template->content ) ) : '';
    }
    wp_add_inline_script( 'bcgov-clarity-page-settings', 'window.bcgovClarityPageLayouts = ' . wp_json_encode( $layouts ) . ';', 'before' );
}, 30 );

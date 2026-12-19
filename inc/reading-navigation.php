<?php
/** Separate the page index from inline guide and section navigation. */
defined( 'ABSPATH' ) || exit;

add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-reading-navigation', get_theme_file_uri( 'assets/css/reading-navigation.css' ), array( 'bcgov-clarity-framework' ), wp_get_theme()->get( 'Version' ) );
} );

/** A sibling of this page or one of its ancestors gives the menu another destination. */
function bcgov_clarity_has_section_alternative( $root, $groups, $page_id, $ancestors ) {
    $path_child = (int) $page_id;
    foreach ( $ancestors as $parent ) {
        foreach ( $groups[ $parent ] ?? array() as $item ) {
            if ( (int) $item->ID !== $path_child ) { return true; }
        }
        if ( $parent === (int) $root ) { break; }
        $path_child = $parent;
    }
    return false;
}

function bcgov_clarity_reading_data( $page, $layout = '' ) {
    static $cache = array();
    static $revision = null;
    $current = bcgov_clarity_navigation_revision();
    if ( $current !== $revision ) {
        $cache = array();
        $revision = $current;
    }
    $key = $page->ID . ':' . $layout;
    if ( isset( $cache[ $key ] ) ) {
        return $cache[ $key ];
    }
    $panels = bcgov_clarity_navigation_panels( $page->ID );
    $overview = 'guide' === $layout || 'guide' === bcgov_clarity_page_layout( $page, $layout );
    $root = bcgov_clarity_guide_root( $page->ID );
    $chapter = $root && (int) $root !== (int) $page->ID;
    if ( 'navigation' === $layout && ! $chapter ) {
        $panels = array( 'page' => false, 'section' => $page->post_parent && (int) $page->post_parent !== (int) get_option( 'page_on_front' ) && bcgov_clarity_page_meta( $page->ID, '_bc_hub_section_menu' ) );
    }
    if ( 'navigation' === $layout ) { $panels['page'] = false; }
    // The overview already lists its chapters. Chapter controls are automatic.
    if ( $overview ) {
        $root = $page->ID;
        $panels = array( 'page' => false, 'section' => false );
    } elseif ( $chapter ) {
        $panels['section'] = true;
    }
    if ( ! $root ) {
        // Keep the same section across siblings and deeper branches. Stop at the homepage.
        $root = $page->ID;
        $front = (int) get_option( 'page_on_front' );
        foreach ( get_post_ancestors( $page ) as $ancestor ) {
            if ( $front === (int) $ancestor || 'publish' !== get_post_status( $ancestor ) || post_password_required( $ancestor ) ) { break; }
            $root = $ancestor;
            if ( ! $layout ) { break; }
        }
        if ( $layout && (int) $root === (int) $page->ID ) { $panels['section'] = false; }
    }
    $root_page = get_post( $root );
    $section = '';
    $position = 0;
    $count = 0;
    if ( $panels['section'] && $root_page && 'publish' === $root_page->post_status ) {
        $overview_link = '<h2 class="bc-section-overview"><a href="' . esc_url( get_permalink( $root ) ) . '"' . ( (int) $root === (int) $page->ID ? ' aria-current="page"' : '' ) . '>' . esc_html( bcgov_clarity_card_title( $root_page ) ) . '</a></h2>';
        if ( $chapter ) {
            $chapters = bcgov_clarity_chapter_sequence( $root, $page->ID );
            $items = '';
            $count = count( $chapters );
            foreach ( $chapters as $index => $item ) {
                $current = (int) $item->ID === (int) $page->ID;
                if ( $current ) { $position = $index + 1; }
                $items .= '<li><a href="' . esc_url( get_permalink( $item ) ) . '"' . ( $current ? ' aria-current="page"' : '' ) . '>' . esc_html( bcgov_clarity_card_title( $item ) ) . '</a></li>';
            }
            if ( $items ) { $section = $overview_link . '<ol>' . $items . '</ol>'; }
        } else {
            $groups = array();
            foreach ( bcgov_clarity_section_pages( $root ) as $item ) { $groups[ $item->post_parent ][] = $item; }
            $ancestors = array_map( 'intval', get_post_ancestors( $page ) );
            $items = '';
            if ( 'navigation' !== $layout || bcgov_clarity_has_section_alternative( $root, $groups, $page->ID, $ancestors ) ) {
                // Navigation pages already list their children as cards.
                if ( 'navigation' === $layout ) { unset( $groups[ $page->ID ] ); }
                $items = bcgov_clarity_topic_items( $root, $groups, $page, $ancestors );
            }
            if ( $items ) { $section = $overview_link . '<ul>' . $items . '</ul>'; }
        }
    }
    $headings = ! $panels['page'] || post_password_required( $page ) ? array() : bcgov_clarity_prepared_content( $page->post_content )['headings'];
    if ( count( $headings ) < 2 ) { $headings = array(); }
    $cache[ $key ] = array( 'id' => 'bc-reading-' . $page->ID, 'root' => (int) $root, 'title' => $root_page ? bcgov_clarity_card_title( $root_page ) : '', 'section' => $section, 'headings' => $headings, 'guide' => (bool) $chapter, 'position' => $position, 'count' => $count );
    return $cache[ $key ];
}

function bcgov_clarity_reading_is_editor() {
    return defined( 'REST_REQUEST' ) && REST_REQUEST;
}

/** A native disclosure remains usable when JavaScript is unavailable. */
function bcgov_clarity_section_disclosure( $data ) {
    $id = $data['id'];
    $label = $data['guide'] ? __( 'Guide contents', 'bcgov-clarity' ) : __( 'Section menu', 'bcgov-clarity' );
    return '<details class="bc-section-menu" id="' . esc_attr( $id . '-section-pane' ) . '" data-reading-section-disclosure><summary id="' . esc_attr( $id . '-section-summary' ) . '"><span>' . esc_html( $label ) . '</span>' . bcgov_clarity_navigation_chevron() . '</summary><div class="bc-section-popup" id="' . esc_attr( $id . '-section-links' ) . '"><nav class="bc-reading-section-links" aria-label="' . esc_attr( $label ) . '">' . $data['section'] . '</nav></div></details>';
}

/** Title-owned controls also work in saved templates using the dynamic title. */
function bcgov_clarity_title_navigation( $page, $layout ) {
    $empty = array( 'trigger' => '', 'panel' => '' );
    if ( (int) $page->ID === (int) get_option( 'page_on_front' ) || bcgov_clarity_page_meta( $page->ID, '_bc_guide_start' ) ) { return $empty; }
    if ( '' === $layout && 'bc-topic-landing' === bcgov_clarity_page_meta( $page->ID, '_wp_page_template' ) ) { $layout = 'navigation'; }
    $data = bcgov_clarity_reading_data( $page, $layout );
    if ( ! $data['section'] || ( ! bcgov_clarity_reading_is_editor() && ! empty( $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] ) ) ) { return $empty; }
    if ( ! bcgov_clarity_reading_is_editor() ) { $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] = true; }
    $label = $data['guide'] ? __( 'Guide contents', 'bcgov-clarity' ) : __( 'Section menu', 'bcgov-clarity' );
    $count = $data['position'] ? '<span class="bc-guide-position">' . esc_html( sprintf( __( 'Chapter %1$d of %2$d', 'bcgov-clarity' ), $data['position'], $data['count'] ) ) . '</span>' : '';
    $hide = $data['guide'] ? __( 'Hide guide menu', 'bcgov-clarity' ) : __( 'Hide section menu', 'bcgov-clarity' );
    $show = $data['guide'] ? __( 'Show guide menu', 'bcgov-clarity' ) : __( 'Show section menu', 'bcgov-clarity' );
    $trigger = '<div class="bc-title-navigation-control">' . $count . '<button type="button" class="bc-section-toggle" hidden data-hide-label="' . esc_attr( $hide ) . '" data-show-label="' . esc_attr( $show ) . '" data-reading-section-trigger="' . esc_attr( $data['id'] . '-section-pane' ) . '" aria-expanded="false" aria-controls="' . esc_attr( $data['id'] . '-section-links' ) . '">' . esc_html( $label ) . bcgov_clarity_navigation_chevron() . '</button></div>';
    return array( 'trigger' => $trigger, 'panel' => '<div class="bc-title-navigation-panel">' . bcgov_clarity_section_disclosure( $data ) . '</div>' );
}

function bcgov_clarity_render_reading_navigation( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( ! $page ) { return bcgov_clarity_empty_preview( 'The page’s H2 headings appear here.' ); }
    $data = bcgov_clarity_reading_data( $page, $attributes['layout'] ?? '' );
    if ( ! $data['headings'] ) { return bcgov_clarity_empty_preview( 'Add at least two H2 headings to show On this page.' ); }
    if ( ! bcgov_clarity_reading_is_editor() ) {
        if ( ! empty( $GLOBALS['bcgov_clarity_reading_layout'][ $page->ID ] ) ) { return ''; }
        $GLOBALS['bcgov_clarity_reading_layout'][ $page->ID ] = true;
    }
    $id = $data['id'];
    $html = '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-reading-navigation' ) ) . ' data-bc-reading-navigation><div class="bc-reading-page-pane" id="' . esc_attr( $id . '-page-pane' ) . '"><h2 class="bc-reading-page-title" data-reading-page-title hidden>' . esc_html__( 'On this page', 'bcgov-clarity' ) . '</h2><details class="bc-reading-page-disclosure" open><summary>' . esc_html__( 'On this page', 'bcgov-clarity' ) . '</summary><nav aria-label="' . esc_attr__( 'On this page', 'bcgov-clarity' ) . '" data-bc-reading-index><ul>';
    foreach ( $data['headings'] as $heading ) {
        $html .= '<li><a href="#' . esc_attr( rawurlencode( $heading['id'] ) ) . '">' . esc_html( $heading['text'] ) . '</a></li>';
    }
    return $html . '</ul></nav></details></div></div>';
}

/** Fallback for a custom template that omits the standard title area. */
function bcgov_clarity_render_section_menu( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( ! $page ) { return bcgov_clarity_empty_preview( 'Section pages appear in the standard page title area.' ); }
    if ( ! empty( $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] ) && ! bcgov_clarity_reading_is_editor() ) { return ''; }
    $data = bcgov_clarity_reading_data( $page, $attributes['layout'] ?? '' );
    if ( ! $data['section'] ) { return ''; }
    if ( ! bcgov_clarity_reading_is_editor() ) { $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] = true; }
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-section-end' ) ) . '>' . bcgov_clarity_section_disclosure( $data ) . '</div>';
}

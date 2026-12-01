<?php
/** One reading index and one section menu, placed in document order at each size. */
defined( 'ABSPATH' ) || exit;

add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-reading-navigation', get_theme_file_uri( 'assets/css/reading-navigation.css' ), array( 'bcgov-clarity-framework' ), wp_get_theme()->get( 'Version' ) );
} );

add_action( 'wp_enqueue_scripts', function () {
    if ( is_singular( 'page' ) ) {
        wp_enqueue_script( 'bcgov-clarity-reading-navigation', get_theme_file_uri( 'assets/js/reading-navigation.js' ), array( 'bcgov-clarity-page-navigation' ), wp_get_theme()->get( 'Version' ), array( 'strategy' => 'defer', 'in_footer' => true ) );
    }
} );

function bcgov_clarity_reading_data( $page, $layout = '' ) {
    static $cache = array();
    $key = $page->ID . ':' . $layout;
    if ( isset( $cache[ $key ] ) ) {
        return $cache[ $key ];
    }
    $panels = bcgov_clarity_navigation_panels( $page->ID );
    if ( 'navigation' === $layout ) {
        $panels = array( 'page' => false, 'section' => $page->post_parent && (int) $page->post_parent !== (int) get_option( 'page_on_front' ) && bcgov_clarity_page_meta( $page->ID, '_bc_hub_section_menu' ) );
    }
    $root = bcgov_clarity_guide_root( $page->ID );
    $overview = 'guide' === bcgov_clarity_page_layout( $page, $layout );
    if ( $overview ) {
        $root = $page->ID;
        $panels = array( 'page' => false, 'section' => (bool) bcgov_clarity_page_meta( $page->ID, '_bc_hub_section_menu' ) );
    }
    if ( 'topic' === $layout && $root && (int) $root !== (int) $page->ID ) {
        $panels['section'] = true;
    }
    if ( ! $root ) {
        $parent = $page->post_parent;
        $root = $parent && 'publish' === get_post_status( $parent ) && (int) $parent !== (int) get_option( 'page_on_front' ) ? $parent : $page->ID;
    }
    $groups = array();
    $section_pages = $overview ? bcgov_clarity_layout_chapters( $root ) : get_pages( array( 'child_of' => $root, 'post_status' => 'publish', 'sort_column' => 'menu_order,post_title,ID' ) );
    foreach ( $section_pages as $item ) {
        $groups[ $item->post_parent ][] = $item;
    }
    $ancestors = array_map( 'intval', get_post_ancestors( $page ) );
    $items = bcgov_clarity_topic_items( $root, $groups, $page, $ancestors );
    $root_page = get_post( $root );
    $section = '';
    if ( $panels['section'] && $items && $root_page && 'publish' === $root_page->post_status ) {
        $section = '<h2 class="bc-section-overview"><a href="' . esc_url( get_permalink( $root ) ) . '"' . ( (int) $root === (int) $page->ID ? ' aria-current="page"' : '' ) . '>' . esc_html( bcgov_clarity_card_title( $root_page ) ) . '</a></h2><ul>' . $items . '</ul>';
    }
    $headings = ! $panels['page'] || post_password_required( $page ) ? array() : bcgov_clarity_prepared_content( $page->post_content )['headings'];
    if ( count( $headings ) < 2 ) {
        $headings = array();
    }
    $cache[ $key ] = array( 'id' => 'bc-reading-' . $page->ID, 'root' => (int) $root, 'title' => $root_page ? bcgov_clarity_card_title( $root_page ) : '', 'section' => $section, 'headings' => $headings );
    return $cache[ $key ];
}

function bcgov_clarity_reading_is_editor() {
    return defined( 'REST_REQUEST' ) && REST_REQUEST;
}

function bcgov_clarity_render_reading_navigation( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( ! $page ) {
        return bcgov_clarity_empty_preview( 'The page’s headings and published section pages appear here.' );
    }
    $data = bcgov_clarity_reading_data( $page, $attributes['layout'] ?? '' );
    if ( ! $data['headings'] && ! $data['section'] ) {
        return bcgov_clarity_empty_preview( 'Add at least two H2 headings or published pages in the section to show reading navigation.' );
    }
    if ( ! bcgov_clarity_reading_is_editor() ) {
        if ( ! empty( $GLOBALS['bcgov_clarity_reading_layout'][ $page->ID ] ) ) {
            return '';
        }
        $GLOBALS['bcgov_clarity_reading_layout'][ $page->ID ] = true;
    }
    $id = $data['id'];
    $html = '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-reading-navigation' ) ) . ' data-bc-reading-navigation data-section-id="' . esc_attr( $id . '-section-pane' ) . '" data-section-root="' . (int) $data['root'] . '">';
    if ( $data['headings'] ) {
        $html .= '<div class="bc-reading-page-pane" id="' . esc_attr( $id . '-page-pane' ) . '" data-reading-pane="page"><h2 class="bc-reading-page-title" data-reading-page-title hidden>On this page</h2><details class="bc-reading-page-disclosure" open data-reading-page-disclosure><summary>On this page</summary><nav aria-label="On this page" data-bc-reading-index><ul>';
        foreach ( $data['headings'] as $heading ) {
            $html .= '<li><a href="#' . esc_attr( rawurlencode( $heading['id'] ) ) . '">' . esc_html( $heading['text'] ) . '</a></li>';
        }
        $html .= '</ul></nav></details></div>';
    }
    if ( $data['section'] ) {
        $html .= '<a class="bc-section-jump" href="#' . esc_attr( $id . '-section-summary' ) . '" data-reading-section-jump>In this section ' . bcgov_clarity_navigation_chevron() . '</a>';
    }
    return $html . '</div>';
}

function bcgov_clarity_render_section_menu( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( ! $page ) {
        return bcgov_clarity_empty_preview( 'The section menu appears after the article on mobile.' );
    }
    $data = bcgov_clarity_reading_data( $page, $attributes['layout'] ?? '' );
    if ( ! $data['section'] ) {
        return '';
    }
    if ( ! bcgov_clarity_reading_is_editor() ) {
        if ( ! empty( $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] ) ) {
            return '';
        }
        $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] = true;
    }
    $id = $data['id'];
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-section-end' ) ) . ' data-reading-section-home><div class="bc-reading-section-pane" id="' . esc_attr( $id . '-section-pane' ) . '" data-reading-pane="section"><details class="bc-section-menu" data-reading-section-disclosure><summary id="' . esc_attr( $id . '-section-summary' ) . '">' . '<span>In this section</span>' . bcgov_clarity_navigation_chevron() . '</summary><div class="bc-section-popup" data-reading-section-popup><nav class="bc-reading-section-links" aria-label="In this section">' . $data['section'] . '</nav><div class="bc-section-close-row" data-reading-close-row hidden><button type="button" class="bc-section-close" data-reading-section-close>Close menu</button></div></div></details></div></div>';
}

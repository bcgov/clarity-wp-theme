<?php
/** Page-driven, progressively enhanced global navigation. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_mega_attributes() {
    return array(
        'sections' => array( 'type' => 'array', 'default' => array( array( 'label' => 'Browse topics', 'rootId' => 0, 'type' => 'tree' ) ) ),
        'navigationLabel' => array( 'type' => 'string', 'default' => 'Main navigation' ),
        'topicsLabel' => array( 'type' => 'string', 'default' => 'All topics' ),
        'supportLabel' => array( 'type' => 'string', 'default' => '' ),
        'supportUrl' => array( 'type' => 'string', 'default' => '' ),
    );
}

add_action( 'init', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_register_script( 'bcgov-clarity-mega-editor', get_theme_file_uri( 'assets/js/mega-menu-editor.js' ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-api-fetch', 'wp-server-side-render', 'wp-rich-text' ), $version, true );
    wp_add_inline_script( 'bcgov-clarity-mega-editor', 'window.bcgovClarityMegaAttributes = ' . wp_json_encode( bcgov_clarity_mega_attributes() ) . ';', 'before' );
    register_block_type( 'bcgov-clarity/mega-menu', array(
        'api_version' => 3,
        'title' => 'Mega menu',
        'description' => 'A global drill-down menu populated from published page hierarchies. Included with this site\'s theme.',
        'category' => 'theme',
        'icon' => 'menu-alt3',
        'attributes' => bcgov_clarity_mega_attributes(),
        'supports' => array( 'html' => false, 'align' => array( 'full', 'wide' ) ),
        'editor_script' => 'bcgov-clarity-mega-editor',
        'render_callback' => 'bcgov_clarity_render_mega_menu',
    ) );
} );

add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-mega-menu', get_theme_file_uri( 'assets/css/mega-menu.css' ), array( 'bcgov-clarity-blocks' ), wp_get_theme()->get( 'Version' ) );
} );

const BCGOV_CLARITY_MEGA_DEPTH = 3;

/** A flattened homepage consumes no visible level. Overlapping roots may need different depths. */
function bcgov_clarity_mega_parents( $parent, $remaining, $front, $children, &$parents ) {
    if ( $remaining <= ( $parents[ $parent ] ?? 0 ) || empty( $children[ $parent ] ) ) { return; }
    $parents[ $parent ] = $remaining;
    foreach ( $children[ $parent ] as $child ) {
        if ( isset( $children[ $child ] ) && ( $remaining > 1 || $child === $front ) ) {
            bcgov_clarity_mega_parents( $child, $remaining - ( $child === $front ? 0 : 1 ), $front, $children, $parents );
        }
    }
}

function bcgov_clarity_mega_pages( $roots = array( 0 ) ) {
    static $last_key = null, $pages = array();
    $front = (int) get_option( 'page_on_front' );
    $key = array( bcgov_clarity_hierarchy_key(), $front, $roots );
    if ( $last_key !== $key ) {
        $children = bcgov_clarity_navigation_index();
        $parents = array();
        foreach ( $roots as $root ) {
            bcgov_clarity_mega_parents( $root, BCGOV_CLARITY_MEGA_DEPTH, $front, $children, $parents );
        }
        $args = array(
            'post_status' => 'publish', 'hierarchical' => false,
            'sort_column' => 'menu_order,post_title,ID', 'sort_order' => 'ASC',
        );
        if ( array( 0 ) === $roots ) {
            // A short list of parents also works when thousands of siblings share a level.
            $args['parent'] = array_keys( $parents ) ?: array( 0 );
        } else {
            // Explicit roots can be anywhere, including leaves. Do not fetch their siblings.
            $ids = array_filter( $roots );
            foreach ( $parents as $id => $depth ) {
                foreach ( $children[ $id ] as $child ) { $ids[] = $child; }
            }
            $args['include'] = array_unique( $ids );
        }
        $pages = get_pages( $args );
        if ( $pages ) { update_meta_cache( 'post', wp_list_pluck( $pages, 'ID' ) ); }
        $last_key = $key;
    }
    return $pages;
}

function bcgov_clarity_mega_summary( $page ) {
    // Do not expose a protected page's excerpt, even to signed-in previews.
    return ! empty( $page->post_password ) ? '' : bcgov_clarity_mega_plain_text( wp_trim_words( wp_strip_all_tags( $page->post_excerpt ), 35 ) );
}

function bcgov_clarity_mega_plain_text( $text ) {
    return trim( html_entity_decode( wp_strip_all_tags( $text ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
}

function bcgov_clarity_mega_nodes( $parent, $groups, $seen = array(), $depth = 0, $ancestors_visible = false, $separate_roots = array() ) {
    $max_depth = BCGOV_CLARITY_MEGA_DEPTH;
    if ( $depth >= $max_depth || empty( $groups[ $parent ] ) ) {
        return array();
    }
    $nodes = array();
    foreach ( $groups[ $parent ] as $page ) {
        if ( isset( $seen[ $page->ID ] ) ) {
            continue;
        }
        $mode = bcgov_clarity_navigation_mode( $page->ID );
        // A visited branch has already checked its ancestors. Check each child once.
        if ( 'hidden' === $mode || ( ! $ancestors_visible && ! bcgov_clarity_in_mega_menu( $page->ID ) ) ) {
            continue;
        }
        $next = $seen;
        $next[ $page->ID ] = true;
        if ( (int) $page->ID === (int) get_option( 'page_on_front' ) ) {
            if ( 'branch' === $mode ) { $nodes = array_merge( $nodes, bcgov_clarity_mega_nodes( $page->ID, $groups, $next, $depth, true, $separate_roots ) ); }
            continue;
        }
        // Only the first visible level of All topics omits separate sections.
        // Flattening the homepage keeps this exclusion. Descendants do not inherit it.
        if ( isset( $separate_roots[ $page->ID ] ) ) {
            continue;
        }
        $children = array();
        if ( 'branch' === $mode && $depth + 1 < $max_depth && ! empty( $groups[ $page->ID ] ) ) {
            $children = bcgov_clarity_mega_nodes( $page->ID, $groups, $next, $depth + 1, true );
        }
        $nodes[] = array(
            'id' => (int) $page->ID,
            'title' => bcgov_clarity_mega_plain_text( bcgov_clarity_card_title( $page ) ),
            'url' => esc_url_raw( get_permalink( $page ) ),
            // Only an expandable entry can supply the next column's heading and introduction.
            'summary' => $children ? bcgov_clarity_mega_summary( $page ) : '',
            'children' => $children,
        );
    }
    return $nodes;
}

/** Treat saved block attributes as data, including blocks edited as code. */
function bcgov_clarity_mega_sections( $attributes ) {
    $by_id = array();
    $groups = null;
    $settings = $attributes['sections'] ?? bcgov_clarity_mega_attributes()['sections']['default'];
    $settings = is_array( $settings ) ? array_slice( $settings, 0, 20 ) : array();
    $roots = array();
    foreach ( $settings as $setting ) {
        if ( is_array( $setting ) && 'link' !== ( $setting['type'] ?? 'tree' ) ) {
            $id = isset( $setting['rootId'] ) && is_scalar( $setting['rootId'] ) ? absint( $setting['rootId'] ) : 0;
            $roots[ $id ] = true;
        }
    }
    $separate_roots = $roots;
    unset( $separate_roots[0] );
    $sections = array();
    foreach ( $settings as $setting ) {
        if ( ! is_array( $setting ) ) {
            continue;
        }
        $label = isset( $setting['label'] ) && is_scalar( $setting['label'] ) ? sanitize_text_field( $setting['label'] ) : '';
        if ( 'link' === ( $setting['type'] ?? 'tree' ) ) {
            $url = isset( $setting['url'] ) && is_string( $setting['url'] ) ? esc_url_raw( $setting['url'] ) : '';
            if ( $label && $url ) {
                $sections[] = array( 'label' => $label, 'title' => $label, 'url' => $url, 'children' => array(), 'id' => 0, 'summary' => '' );
            }
            continue;
        }
        // Direct links work without retrieving the site's published pages and metadata.
        if ( null === $groups ) {
            $groups = array();
            foreach ( bcgov_clarity_mega_pages( array_keys( $roots ) ) as $page ) {
                $by_id[ $page->ID ] = $page;
                $groups[ $page->post_parent ][] = $page;
            }
        }
        $root_id = isset( $setting['rootId'] ) && is_scalar( $setting['rootId'] ) ? absint( $setting['rootId'] ) : 0;
        if ( $root_id && ( ! isset( $by_id[ $root_id ] ) || ! bcgov_clarity_in_mega_menu( $root_id ) ) ) {
            continue; // A removed, draft or private root never falls back to the entire site.
        }
        $root = $root_id ? $by_id[ $root_id ] : null;
        if ( ! $root_id ) {
            $children = bcgov_clarity_mega_nodes( 0, $groups, array(), 0, false, $separate_roots );
        } elseif ( 'page' === bcgov_clarity_navigation_mode( $root_id ) ) {
            $children = array();
        } else {
            $children = bcgov_clarity_mega_nodes( $root_id, $groups, array( $root_id => true ) );
        }
        $title = $root ? bcgov_clarity_mega_plain_text( bcgov_clarity_card_title( $root ) ) : ( $attributes['topicsLabel'] ?? 'All topics' );
        if ( ! $children && ! $root ) {
            continue;
        }
        $sections[] = array(
            'label' => $label ?: $title, 'title' => $title, 'id' => $root_id,
            'url' => $root ? esc_url_raw( get_permalink( $root ) ) : '',
            'summary' => $root && $children ? bcgov_clarity_mega_summary( $root ) : '', 'children' => $children,
        );
    }
    return $sections;
}

function bcgov_clarity_mega_fallback_nodes( $nodes, $current ) {
    $html = '<ul>';
    foreach ( $nodes as $node ) {
        $html .= '<li><a href="' . esc_url( $node['url'] ) . '"' . ( $node['id'] && $node['id'] === $current ? ' aria-current="page"' : '' ) . '>' . esc_html( $node['title'] ) . '</a>';
        if ( $node['children'] ) {
            $html .= bcgov_clarity_mega_fallback_nodes( $node['children'], $current );
        }
        $html .= '</li>';
    }
    return $html . '</ul>';
}

function bcgov_clarity_render_mega_menu( $attributes ) {
    $sections = bcgov_clarity_mega_sections( $attributes );
    if ( ! $sections ) {
        return bcgov_clarity_empty_preview( 'Choose published parent pages in Mega menu settings. Publish child pages to create expandable sections.' );
    }
    $label = trim( $attributes['navigationLabel'] ?? '' ) ?: __( 'Main navigation', 'bcgov-clarity' );
    $current = is_singular( 'page' ) ? (int) get_queried_object_id() : 0;
    $fallback = '<details class="bc-mega-fallback" data-bc-mega-fallback><summary>' . esc_html__( 'Menu', 'bcgov-clarity' ) . '</summary><div class="bc-mega-fallback-content">';
    foreach ( $sections as $section ) {
        $fallback .= '<section><h2>';
        $fallback .= $section['url'] ? '<a href="' . esc_url( $section['url'] ) . '"' . ( $section['id'] && $section['id'] === $current ? ' aria-current="page"' : '' ) . '>' . esc_html( $section['label'] ) . '</a>' : esc_html( $section['label'] );
        $fallback .= '</h2>' . ( $section['children'] ? bcgov_clarity_mega_fallback_nodes( $section['children'], $current ) : '' ) . '</section>';
    }
    $fallback .= '</div></details>';
    $support_url = esc_url_raw( $attributes['supportUrl'] ?? '' );
    $support_label = sanitize_text_field( $attributes['supportLabel'] ?? '' );
    $icons = array(); $graphics = bcgov_clarity_font_awesome_icons();
    foreach ( array( 'down' => 'chevron-down', 'left' => 'chevron-left', 'right' => 'chevron-right', 'close' => 'xmark' ) as $direction => $name ) {
        $icons[ $direction ] = array_merge( array( 'name' => $name ), $graphics[ $name ] );
    }
    $data = array(
        'sections' => $sections, 'current' => $current,
        'icons' => $icons,
        'support' => $support_url && $support_label ? array( 'url' => $support_url, 'label' => $support_label ) : null,
        'strings' => array(
            'menu' => __( 'Menu', 'bcgov-clarity' ), 'close' => __( 'Close menu', 'bcgov-clarity' ),
            'backTo' => __( 'Back to %s', 'bcgov-clarity' ), 'main' => __( 'Main menu', 'bcgov-clarity' ),
            'chooseTopic' => __( 'Choose a topic to see its subtopics.', 'bcgov-clarity' ),
            'chooseSubtopic' => __( 'Choose a subtopic to see its pages.', 'bcgov-clarity' ),
        ),
    );
    if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
        // Preview the real hierarchy without interactive controls inside the editor.
        $bar = '';
        foreach ( $sections as $section ) {
            $bar .= '<span>' . esc_html( $section['label'] ) . ( $section['children'] ? ' ' . bcgov_clarity_navigation_chevron() : '' ) . '</span>';
        }
        $preview = '<div class="bc-mega-editor-bar">' . $bar . '</div><p class="bc-mega-editor-note">' . esc_html__( 'Page hierarchies update automatically. Preview the site to try the drill-down menu. Use Block settings to add or change sections.', 'bcgov-clarity' ) . '</p>';
        return '<div class="bc-mega-editor-preview">' . $preview . $fallback . '</div>';
    }
    return '<nav ' . get_block_wrapper_attributes( array( 'class' => 'bc-mega' ) ) . ' aria-label="' . esc_attr( $label ) . '" data-bc-mega>' . $fallback . '<div data-bc-mega-app hidden></div><script type="application/json" data-bc-mega-data>' . wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT ) . '</script></nav>';
}

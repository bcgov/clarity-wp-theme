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

/**
 * Reuse the native hierarchy query used by section and guide navigation.
 * WordPress can share its cached query IDs and complete post objects instead
 * of fetching a second set of every page body for the same response.
 */
function bcgov_clarity_mega_pages() {
    static $cache = array();
    $key = get_current_blog_id() . ':' . get_current_user_id() . ':' . get_locale() . ':' . wp_cache_get_last_changed( 'posts' );
    if ( ! isset( $cache[ $key ] ) ) {
        $pages = get_pages( array(
            'post_status' => 'publish', 'hierarchical' => false,
            'sort_column' => 'menu_order,post_title,ID', 'sort_order' => 'ASC',
        ) );
        // Visibility checks need page metadata. Keep this batched instead of
        // issuing a separate query for each entry or bypassing native filters.
        if ( $pages ) {
            update_meta_cache( 'post', wp_list_pluck( $pages, 'ID' ) );
        }
        // No rendered-output cache: titles, metadata and links remain native.
        // Replace old entries after an in-request page change or site switch.
        $cache = array( $key => $pages );
    }
    return $cache[ $key ];
}

function bcgov_clarity_mega_summary( $page ) {
    // Do not expose a protected page's excerpt, even to signed-in previews.
    return ! empty( $page->post_password ) ? '' : bcgov_clarity_mega_plain_text( wp_trim_words( wp_strip_all_tags( $page->post_excerpt ), 35 ) );
}

function bcgov_clarity_mega_plain_text( $text ) {
    return trim( html_entity_decode( wp_strip_all_tags( $text ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
}

function bcgov_clarity_mega_nodes( $parent, $groups, $seen = array(), $depth = 0, $ancestors_visible = false, $separate_roots = array() ) {
    $max_depth = 3;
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
    $separate_roots = array();
    foreach ( $settings as $setting ) {
        if ( is_array( $setting ) && 'link' !== ( $setting['type'] ?? 'tree' ) && ! empty( $setting['rootId'] ) && is_scalar( $setting['rootId'] ) ) {
            $separate_roots[ absint( $setting['rootId'] ) ] = true;
        }
    }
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
            foreach ( bcgov_clarity_mega_pages() as $page ) {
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

<?php
/** Reusable content components and their local assets. */
defined( 'ABSPATH' ) || exit;

/** The bundled subset is local, fixed artwork; never fetch an icon at runtime. */
function bcgov_clarity_font_awesome_icons() {
    static $icons = null;
    if ( null === $icons ) $icons = require get_theme_file_path( 'inc/font-awesome-icons.php' );
    return $icons;
}

function bcgov_clarity_font_awesome_svg( $name, $size = 32 ) {
    $icons = bcgov_clarity_font_awesome_icons();
    if ( ! isset( $icons[ $name ] ) ) $name = 'circle-info';
    $icon = $icons[ $name ]; $size = max( 1, absint( $size ) );
    return '<svg viewBox="' . esc_attr( $icon['viewBox'] ) . '" width="' . $size . '" height="' . $size . '" fill="currentColor" stroke="none" overflow="visible" aria-hidden="true" focusable="false" data-fa-icon="' . esc_attr( $name ) . '"><path d="' . esc_attr( $icon['path'] ) . '"/></svg>';
}

function bcgov_clarity_component_icons() {
    $icons = array(
        'info' => array( 'label' => __( 'Information', 'bcgov-clarity' ), 'name' => 'circle-info' ),
        'warning' => array( 'label' => __( 'Warning', 'bcgov-clarity' ), 'name' => 'triangle-exclamation' ),
        'check' => array( 'label' => __( 'Check mark', 'bcgov-clarity' ), 'name' => 'circle-check' ),
        'error' => array( 'label' => __( 'Error', 'bcgov-clarity' ), 'name' => 'circle-xmark' ),
        'document' => array( 'label' => __( 'Document', 'bcgov-clarity' ), 'name' => 'file-lines' ),
        'clock' => array( 'label' => __( 'Clock', 'bcgov-clarity' ), 'name' => 'clock' ),
        'contact' => array( 'label' => __( 'Contact', 'bcgov-clarity' ), 'name' => 'envelope' ),
        'location' => array( 'label' => __( 'Location', 'bcgov-clarity' ), 'name' => 'location-dot' ),
        'calendar' => array( 'label' => __( 'Calendar', 'bcgov-clarity' ), 'name' => 'calendar-days' ),
        'search' => array( 'label' => __( 'Search', 'bcgov-clarity' ), 'name' => 'magnifying-glass' ),
        'briefcase' => array( 'label' => __( 'Briefcase / jobs', 'bcgov-clarity' ), 'name' => 'briefcase' ),
        'book' => array( 'label' => __( 'Book / learning', 'bcgov-clarity' ), 'name' => 'book-open' ),
        'heart' => array( 'label' => __( 'Heart / well-being', 'bcgov-clarity' ), 'name' => 'heart' ),
        'laptop' => array( 'label' => __( 'Laptop / telework', 'bcgov-clarity' ), 'name' => 'laptop' ),
        'chart' => array( 'label' => __( 'Chart / performance', 'bcgov-clarity' ), 'name' => 'chart-line' ),
        'people' => array( 'label' => __( 'People / team', 'bcgov-clarity' ), 'name' => 'users' ),
        'person' => array( 'label' => __( 'Person / profile', 'bcgov-clarity' ), 'name' => 'user' ),
        'settings' => array( 'label' => __( 'Settings', 'bcgov-clarity' ), 'name' => 'sliders' ),
        'shield' => array( 'label' => __( 'Shield / safety', 'bcgov-clarity' ), 'name' => 'shield-halved' ),
        'lock' => array( 'label' => __( 'Lock / privacy', 'bcgov-clarity' ), 'name' => 'lock' ),
        'key' => array( 'label' => __( 'Key / access', 'bcgov-clarity' ), 'name' => 'key' ),
        'home' => array( 'label' => __( 'Home', 'bcgov-clarity' ), 'name' => 'house' ),
        'phone' => array( 'label' => __( 'Phone', 'bcgov-clarity' ), 'name' => 'phone' ),
        'chat' => array( 'label' => __( 'Chat / feedback', 'bcgov-clarity' ), 'name' => 'comment-dots' ),
        'help' => array( 'label' => __( 'Help / question', 'bcgov-clarity' ), 'name' => 'circle-question' ),
        'download' => array( 'label' => __( 'Download', 'bcgov-clarity' ), 'name' => 'download' ),
        'upload' => array( 'label' => __( 'Upload', 'bcgov-clarity' ), 'name' => 'upload' ),
        'external-link' => array( 'label' => __( 'External link', 'bcgov-clarity' ), 'name' => 'arrow-up-right-from-square' ),
        'arrow-right' => array( 'label' => __( 'Arrow right / go to', 'bcgov-clarity' ), 'name' => 'arrow-right' ),
        'link' => array( 'label' => __( 'Link', 'bcgov-clarity' ), 'name' => 'link' ),
        'globe' => array( 'label' => __( 'Globe / website', 'bcgov-clarity' ), 'name' => 'globe' ),
        'folder' => array( 'label' => __( 'Folder / resources', 'bcgov-clarity' ), 'name' => 'folder' ),
        'clipboard' => array( 'label' => __( 'Clipboard / checklist', 'bcgov-clarity' ), 'name' => 'clipboard-list' ),
        'wallet' => array( 'label' => __( 'Wallet / pay', 'bcgov-clarity' ), 'name' => 'wallet' ),
        'bank' => array( 'label' => __( 'Bank / pension', 'bcgov-clarity' ), 'name' => 'building-columns' ),
        'award' => array( 'label' => __( 'Award / recognition', 'bcgov-clarity' ), 'name' => 'award' ),
        'graduation' => array( 'label' => __( 'Graduation / training', 'bcgov-clarity' ), 'name' => 'graduation-cap' ),
        'building' => array( 'label' => __( 'Building / workplace', 'bcgov-clarity' ), 'name' => 'building' ),
        'lightbulb' => array( 'label' => __( 'Light bulb / ideas', 'bcgov-clarity' ), 'name' => 'lightbulb' ),
        'leaf' => array( 'label' => __( 'Leaf / environment', 'bcgov-clarity' ), 'name' => 'leaf' ),
        'accessibility' => array( 'label' => __( 'Accessibility', 'bcgov-clarity' ), 'name' => 'universal-access' ),
        'tools' => array( 'label' => __( 'Tools', 'bcgov-clarity' ), 'name' => 'screwdriver-wrench' ),
        'star' => array( 'label' => __( 'Star / favourite', 'bcgov-clarity' ), 'name' => 'star' ),
        'refresh' => array( 'label' => __( 'Refresh / update', 'bcgov-clarity' ), 'name' => 'arrows-rotate' ),
    );
    $graphics = bcgov_clarity_font_awesome_icons();
    foreach ( $icons as &$icon ) {
        $graphic = $graphics[ $icon['name'] ];
        $icon['viewBox'] = $graphic['viewBox'];
        $icon['paths'] = '<path d="' . esc_attr( $graphic['path'] ) . '"/>';
        $icon['fill'] = 'currentColor'; $icon['stroke'] = 'none';
    }
    unset( $icon );
    uasort( $icons, function ( $a, $b ) { return strnatcasecmp( $a['label'], $b['label'] ); } );
    return $icons;
}

function bcgov_clarity_icon_options() {
    $options = array();
    foreach ( bcgov_clarity_component_icons() as $value => $icon ) {
        $options[] = array( 'value' => $value, 'label' => $icon['label'], 'name' => $icon['name'], 'viewBox' => $icon['viewBox'], 'fill' => $icon['fill'], 'stroke' => $icon['stroke'], 'paths' => $icon['paths'] );
    }
    return $options;
}

function bcgov_clarity_component_blocks() {
    return array(
        'icon' => array( 'title' => __( 'Component icon', 'bcgov-clarity' ), 'icon' => 'info', 'description' => __( 'A decorative icon accompanying a heading or message.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'iconOptions' => bcgov_clarity_icon_options(), 'attributes' => array( 'icon' => array( 'type' => 'string', 'enum' => array_keys( bcgov_clarity_component_icons() ), 'default' => 'info' ) ) ),
        'accordion-controls' => array( 'title' => __( 'Accordion controls', 'bcgov-clarity' ), 'icon' => 'list-view', 'description' => __( 'Expand all and Collapse all for the Details blocks in an accordion group.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components' ),
        'last-updated' => array( 'title' => __( 'Last updated', 'bcgov-clarity' ), 'icon' => 'calendar-alt', 'description' => __( 'Shows the last saved modification date using the site date format and time zone.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components' ),
    );
}

add_filter( 'block_categories_all', function ( $categories ) {
    $categories[] = array( 'slug' => 'bcgov-clarity-components', 'title' => __( 'Site components', 'bcgov-clarity' ) );
    return $categories;
} );

add_action( 'init', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_register_script( 'bcgov-clarity-editor-tools', get_theme_file_uri( 'assets/js/editor-tools.js' ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n', 'wp-data', 'wp-hooks', 'wp-notices' ), $version, true );
    wp_register_script( 'bcgov-clarity-component-blocks', get_theme_file_uri( 'assets/js/component-blocks.js' ), array( 'bcgov-clarity-editor-tools' ), $version, true );
    wp_set_script_translations( 'bcgov-clarity-editor-tools', 'bcgov-clarity', get_theme_file_path( 'languages' ) );
    wp_set_script_translations( 'bcgov-clarity-component-blocks', 'bcgov-clarity', get_theme_file_path( 'languages' ) );
    register_block_type( 'bcgov-clarity/steps', array(
        'description' => __( 'An ordered process with editable headings, paragraphs and lists. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Steps', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'editor-ol',
        'attributes' => array( 'presentation' => array( 'type' => 'string', 'enum' => array( 'simple', 'connected', 'cards', 'roadmap' ), 'default' => 'connected' ), 'markers' => array( 'type' => 'string', 'enum' => array( '', 'numbers', 'icons' ), 'default' => '' ) ),
        'supports' => array( 'html' => false ), 'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    register_block_type( 'bcgov-clarity/resource-tabs', array(
        'description' => __( 'Groups of related resources, with tabs on the published page. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Resource tabs', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'index-card',
        'attributes' => array( 'label' => array( 'type' => 'string', 'default' => 'Resource categories' ) ),
        'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    register_block_type( 'bcgov-clarity/resource-panel', array(
        'description' => __( 'One named group of resources within resource tabs. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Resource group', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'screenoptions',
        'attributes' => array( 'title' => array( 'type' => 'string', 'source' => 'html', 'selector' => '.bc-tab-panel-title', 'default' => 'Resource group' ) ),
        'parent' => array( 'bcgov-clarity/resource-tabs' ), 'supports' => array( 'html' => false, 'anchor' => true, 'reusable' => false ),
        'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    wp_register_script( 'bcgov-clarity-audience-tabs', get_theme_file_uri( 'assets/js/audience-tabs.js' ), array(), $version, array( 'strategy' => 'defer', 'in_footer' => true ) );
    wp_localize_script( 'bcgov-clarity-audience-tabs', 'bcgovClarityAudienceTabsLabels', array( 'group' => __( 'Audience guidance', 'bcgov-clarity' ), 'tab' => __( 'Tab', 'bcgov-clarity' ) ) );
    wp_register_style( 'bcgov-clarity-audience-tabs', get_theme_file_uri( 'assets/css/audience-tabs.css' ), array( 'bcgov-clarity-components' ), $version );
    register_block_type( 'bcgov-clarity/audience-tabs', array(
        'description' => __( 'Labelled tabs containing editable text, blocks and patterns. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Audience tabs', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'index-card',
        'attributes' => array( 'label' => array( 'type' => 'string', 'default' => 'Audience guidance' ), 'presentation' => array( 'type' => 'string', 'enum' => array( 'underlined', 'framed' ), 'default' => 'underlined' ) ),
        'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-component-blocks',
        'style' => 'bcgov-clarity-audience-tabs', 'view_script' => 'bcgov-clarity-audience-tabs',
    ) );
    register_block_type( 'bcgov-clarity/audience-panel', array(
        'description' => __( 'One named audience tab with editable content. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Audience tab', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'excerpt-view',
        'attributes' => array( 'title' => array( 'type' => 'string', 'source' => 'html', 'selector' => '.bc-audience-panel-title', 'default' => '' ) ),
        'parent' => array( 'bcgov-clarity/audience-tabs' ), 'supports' => array( 'html' => false, 'anchor' => true, 'reusable' => false ),
        'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    register_block_type( 'bcgov-clarity/step', array(
        'description' => __( 'One editable step in an ordered process. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Step', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'editor-ol',
        'parent' => array( 'bcgov-clarity/steps' ), 'supports' => array( 'html' => false, 'reusable' => false ),
        'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
} );

add_action( 'after_setup_theme', function () {
    add_theme_support( 'editor-styles' );
    add_editor_style( 'assets/css/editor.css' );
} );

add_action( 'enqueue_block_editor_assets', function () {
    wp_add_inline_script( 'bcgov-clarity-editor-tools', 'window.bcgovClarityIconOptions = ' . wp_json_encode( bcgov_clarity_icon_options() ) . ';', 'before' );
    wp_enqueue_script( 'bcgov-clarity-editor-tools' );
    wp_enqueue_style( 'bcgov-clarity-editor-ui', get_theme_file_uri( 'assets/css/editor.css' ), array(), wp_get_theme()->get( 'Version' ) );
} );

add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-components', get_theme_file_uri( 'assets/css/components.css' ), array( 'bcgov-clarity-page-templates' ), wp_get_theme()->get( 'Version' ) );
    wp_enqueue_style( 'bcgov-clarity-banners', get_theme_file_uri( 'assets/css/banners.css' ), array( 'bcgov-clarity-components' ), wp_get_theme()->get( 'Version' ) );
    wp_enqueue_style( 'bcgov-clarity-framework', get_theme_file_uri( 'assets/css/page-framework.css' ), array( 'bcgov-clarity-banners' ), wp_get_theme()->get( 'Version' ) );
} );

function bcgov_clarity_component_svg( $name ) {
    // Keep saved theme identifiers stable and reuse their fixed artwork mapping.
    static $names = null;
    if ( null === $names ) $names = wp_list_pluck( bcgov_clarity_component_icons(), 'name' );
    return bcgov_clarity_font_awesome_svg( $names[ $name ] ?? 'circle-info' );
}

function bcgov_clarity_render_icon( $attributes ) {
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-component-icon' ) ) . ' aria-hidden="true">' . bcgov_clarity_component_svg( $attributes['icon'] ?? 'info' ) . '</div>';
}

function bcgov_clarity_render_accordion_controls() {
    $editor = defined( 'REST_REQUEST' ) && REST_REQUEST;
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-accordion-controls' ) ) . ' data-bc-accordion-controls data-expanded-message="' . esc_attr__( 'All sections expanded.', 'bcgov-clarity' ) . '" data-collapsed-message="' . esc_attr__( 'All sections collapsed.', 'bcgov-clarity' ) . '"' . ( $editor ? '' : ' hidden' ) . '><div class="bc-accordion-actions"><button type="button" data-bc-expand-all' . ( $editor ? ' disabled' : '' ) . '>' . esc_html__( 'Expand all', 'bcgov-clarity' ) . '</button><span aria-hidden="true">|</span><button type="button" data-bc-collapse-all' . ( $editor ? ' disabled' : '' ) . '>' . esc_html__( 'Collapse all', 'bcgov-clarity' ) . '</button></div><span class="screen-reader-text" data-bc-accordion-status aria-live="polite"></span></div>';
}

function bcgov_clarity_render_last_updated( $attributes, $content, $block ) {
    $id = isset( $block->context['postId'] ) ? absint( $block->context['postId'] ) : get_the_ID();
    $post = get_post( $id );
    $date = bcgov_clarity_updated_date( $post );
    if ( ! $date ) {
        return bcgov_clarity_empty_preview( __( 'The page layout displays this date automatically when enabled. It uses the last saved modification date.', 'bcgov-clarity' ) );
    }
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-last-updated' ) ) . '>' . bcgov_clarity_component_svg( 'calendar' ) . '<p>' . esc_html__( 'Last updated:', 'bcgov-clarity' ) . ' ' . $date . '</p></div>';
}

require_once get_theme_file_path( 'inc/pattern-components.php' );

<?php
/** Pattern-family controls, featured updates and data-table safeguards. */
defined( 'ABSPATH' ) || exit;

/** Expand an existing card link only when no other interactive target competes. */
function bcgov_clarity_card_link_area( $html, $block ) {
    if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
        return $html;
    }
    $card_classes = array( 'bc-image-card', 'bc-quick-tile', 'bc-navigation-card', 'bc-navigation-manual-card', 'bc-link-row', 'bc-component-card' );
    if ( ! array_intersect( $card_classes, preg_split( '/\s+/', $block['attrs']['className'] ?? '' ) ) ) {
        return $html;
    }
    $tags = new WP_HTML_Tag_Processor( $html );
    if ( ! $tags->next_tag() || ! array_intersect( $card_classes, preg_split( '/\s+/', (string) $tags->get_attribute( 'class' ) ) ) ) {
        return $html;
    }
    $tags->set_bookmark( 'card' );
    $links = 0;
    $eligible = ! $tags->has_class( 'bc-outlined-text-card' );
    do {
        $tag = $tags->get_tag();
        if ( 'A' === $tag && null !== $tags->get_attribute( 'href' ) ) {
            $links++;
            $href = trim( (string) $tags->get_attribute( 'href' ) );
            if ( '' === $href || '#' === $href || '' === esc_url( $href ) ) {
                $eligible = false;
            }
        } elseif ( in_array( $tag, array( 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY', 'DETAILS', 'IFRAME', 'OBJECT', 'EMBED', 'VIDEO', 'AUDIO' ), true ) ) {
            $eligible = false;
        }
        $editable = $tags->get_attribute( 'contenteditable' );
        $roles = preg_split( '/\s+/', strtolower( (string) $tags->get_attribute( 'role' ) ) );
        if ( null !== $tags->get_attribute( 'tabindex' ) || ( null !== $editable && 'false' !== strtolower( (string) $editable ) ) || array_intersect( $roles, array( 'button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'combobox', 'textbox', 'slider', 'spinbutton', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem' ) ) ) {
            $eligible = false;
        }
        if ( ! $eligible || $links > 1 ) {
            break;
        }
    } while ( $tags->next_tag() );
    if ( ! $tags->seek( 'card' ) ) {
        return $html;
    }
    if ( $eligible && 1 === $links ) {
        $tags->add_class( 'bc-single-link-card' );
    } else {
        $tags->remove_class( 'bc-single-link-card' );
    }
    return $tags->get_updated_html();
}
add_filter( 'render_block_core/group', 'bcgov_clarity_card_link_area', 20, 2 );

add_action( 'init', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_register_script( 'bcgov-clarity-data-table-import', get_theme_file_uri( 'assets/js/data-table-import.js' ), array( 'wp-blocks', 'wp-hooks' ), $version, true );
    // Install the raw-transform filter before core blocks are registered.
    wp_scripts()->registered['wp-block-library']->deps[] = 'bcgov-clarity-data-table-import';
    wp_register_script( 'bcgov-clarity-pattern-components', get_theme_file_uri( 'assets/js/pattern-components.js' ), array( 'bcgov-clarity-component-blocks', 'wp-dom-ready', 'wp-rich-text' ), $version, true );
    register_block_type( 'bcgov-clarity/featured-update', array(
        'description' => __( 'One linked update with an icon, photo, colour block or text. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => 'Featured update', 'category' => 'bcgov-clarity-components', 'icon' => 'megaphone',
        'attributes' => array(
            'headingLevel' => bcgov_clarity_heading_level_attribute(),
            'title' => array( 'type' => 'string', 'default' => '' ), 'description' => array( 'type' => 'string', 'default' => '' ),
            'url' => array( 'type' => 'string', 'default' => '' ), 'date' => array( 'type' => 'string', 'default' => '' ),
            'showDate' => array( 'type' => 'boolean', 'default' => false ), 'visual' => array( 'type' => 'string', 'enum' => array( 'none', 'photo', 'solid', 'icon' ), 'default' => 'none' ),
            'fallback' => array( 'type' => 'string', 'enum' => array( 'solid', 'icon' ), 'default' => 'icon' ),
            'icon' => array( 'type' => 'string', 'default' => 'document', 'enum' => array_keys( bcgov_clarity_icon_names() ) ),
            'imageId' => array( 'type' => 'number', 'default' => 0 ), 'imageAlt' => array( 'type' => 'string', 'default' => '' ),
        ),
        'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-pattern-components',
        'render_callback' => 'bcgov_clarity_render_featured_update',
    ) );
    $list_settings = array(
        'api_version' => 3, 'category' => 'bcgov-clarity-components', 'icon' => 'editor-ul',
        'supports' => array( 'html' => false ), 'editor_script' => 'bcgov-clarity-pattern-components',
    );
    register_block_type( 'bcgov-clarity/labelled-list', $list_settings + array(
        'title' => __( 'Labelled list', 'bcgov-clarity' ),
        'description' => __( "Pair each label with an explanation, links or a list. Included with this site's theme.", 'bcgov-clarity' ),
        'allowed_blocks' => array( 'bcgov-clarity/labelled-row' ),
    ) );
    register_block_type( 'bcgov-clarity/labelled-row', $list_settings + array(
        'title' => __( 'Labelled row', 'bcgov-clarity' ),
        'description' => __( "One label and its details. Included with this site's theme.", 'bcgov-clarity' ),
        'parent' => array( 'bcgov-clarity/labelled-list' ),
        'allowed_blocks' => array( 'core/paragraph', 'core/list' ),
        'attributes' => array( 'label' => array( 'type' => 'string', 'source' => 'html', 'selector' => 'dt', 'default' => '' ) ),
    ) );
    $descriptions = array(
        'agenda' => 'Event sessions grouped under editable dates.',
        'event-day' => 'One date group containing event sessions.',
        'event' => 'One event session with its heading and supporting details.',
    );
    foreach ( array( 'agenda' => array( 'Event agenda', null ), 'event-day' => array( 'Event date', array( 'bcgov-clarity/agenda' ) ), 'event' => array( 'Event session', array( 'bcgov-clarity/event-day' ) ) ) as $name => $settings ) {
        $args = array( 'api_version' => 3, 'title' => $settings[0], 'category' => 'bcgov-clarity-components', 'icon' => 'calendar', 'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-pattern-components' );
        $args['description'] = $descriptions[ $name ] . ' ' . __( "Included with this site's theme.", 'bcgov-clarity' );
        if ( $settings[1] ) { $args['parent'] = $settings[1]; }
        if ( 'event-day' === $name ) { $args['attributes'] = array( 'headingLevel' => bcgov_clarity_heading_level_attribute( 5 ), 'date' => array( 'type' => 'string', 'source' => 'html', 'selector' => '.bc-event-date', 'default' => '' ) ); }
        register_block_type( 'bcgov-clarity/' . $name, $args );
    }
} );
add_action( 'enqueue_block_editor_assets', function () {
    wp_enqueue_script( 'bcgov-clarity-pattern-components' );
} );
add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-pattern-components', get_theme_file_uri( 'assets/css/pattern-components.css' ), array( 'bcgov-clarity-framework' ), wp_get_theme()->get( 'Version' ) );
} );

function bcgov_clarity_render_featured_update( $a ) {
    $heading_level = in_array( $a['headingLevel'] ?? 3, array( 2, 3, 4, 5, 6 ), true ) ? ( $a['headingLevel'] ?? 3 ) : 3;
    $visual = $a['visual'] ?? 'none'; $media = '';
    if ( 'photo' === $visual && ! empty( $a['imageId'] ) && wp_attachment_is_image( $a['imageId'] ) ) {
        $media = wp_get_attachment_image( $a['imageId'], 'large', false, array( 'alt' => $a['imageAlt'] ?? '', 'class' => 'bc-featured-photo' ) );
    }
    if ( ! $media && 'none' !== $visual ) {
        $visual = 'photo' === $visual ? ( $a['fallback'] ?? 'icon' ) : $visual;
        if ( 'icon' === $visual ) { $media = bcgov_clarity_component_svg( $a['icon'] ?? 'document' ); }
    }
    $title = esc_html( html_entity_decode( wp_strip_all_tags( $a['title'] ?? '' ), ENT_QUOTES, 'UTF-8' ) ); $url = esc_url( $a['url'] ?? '' );
    if ( $url ) { $title = '<a href="' . $url . '">' . $title . '</a>'; }
    $date = ! empty( $a['showDate'] ) && ! empty( $a['date'] ) ? '<p class="bc-featured-date">' . esc_html( html_entity_decode( wp_strip_all_tags( $a['date'] ), ENT_QUOTES, 'UTF-8' ) ) . '</p>' : '';
    $wrapper = array( 'class' => 'bc-featured-update' );
    if ( ! empty( $a['anchor'] ) ) { $wrapper['id'] = $a['anchor']; }
    return '<div ' . get_block_wrapper_attributes( $wrapper ) . '>' . ( 'none' !== $visual ? '<div class="bc-featured-visual bc-featured-visual-' . esc_attr( $visual ) . '"' . ( 'solid' === $visual ? ' aria-hidden="true"' : '' ) . '>' . $media . '</div>' : '' ) . '<div class="bc-featured-copy"><h' . $heading_level . ' class="bc-featured-title">' . $title . '</h' . $heading_level . '>' . $date . '<p>' . wp_kses_post( $a['description'] ?? '' ) . '</p></div></div>';
}

/** Native table HTML is retained in saved content, so existing editor tools keep working. */
function bcgov_clarity_is_data_table( $block ) {
    return ! empty( $block['attrs']['metadata']['bcDataTable'] ) || preg_match( '/(?:^|\s)bc-data-table(?:\s|$)/', $block['attrs']['className'] ?? '' );
}
function bcgov_clarity_table_has_text( $html ) {
    return '' !== preg_replace( '/[\s\x{00a0}\x{200b}\x{feff}]+/u', '', html_entity_decode( wp_strip_all_tags( $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
}
function bcgov_clarity_data_table_issues( $block ) {
    $html = $block['innerHTML'] ?? ''; $issues = array();
    $rows_headers = false !== strpos( ' ' . ( $block['attrs']['className'] ?? '' ) . ' ', ' bc-data-table-row-headers ' );
    if ( substr_count( strtolower( $html ), '<table' ) !== 1 || preg_match( '/\b(?:colspan|rowspan)\s*=\s*["\']?(?:[2-9]|[1-9][0-9])/i', $html ) ) { return array( 'Use a simple table without merged cells or nested tables.' ); }
    preg_match_all( '/<(?:th|td)\b[^>]*>/is', $html, $cell_tags );
    foreach ( $cell_tags[0] as $cell_html ) {
        // Most cells have no spans; only parse tags that may declare one.
        if ( false === stripos( $cell_html, 'colspan' ) && false === stripos( $cell_html, 'rowspan' ) ) { continue; }
        $tag = new WP_HTML_Tag_Processor( $cell_html ); $tag->next_tag();
        foreach ( array( 'colspan', 'rowspan' ) as $span ) { $value = $tag->get_attribute( $span ); if ( null !== $value && '1' !== (string) $value ) { return array( 'Use a simple table without merged cells or nested tables.' ); } }
    }
    if ( ! preg_match( '/<(?:figcaption|caption)\b[^>]*>(.*?)<\/(?:figcaption|caption)>/is', $html, $caption ) || ! bcgov_clarity_table_has_text( $caption[1] ) ) { $issues[] = 'Enter a table title in the Table headings panel.'; }
    $head = array();
    if ( preg_match( '/<thead\b[^>]*>(.*?)<\/thead>/is', $html, $section ) && 1 === preg_match_all( '/<tr\b[^>]*>(.*?)<\/tr>/is', $section[1], $head_rows ) ) {
        preg_match_all( '/<(th|td)\b([^>]*)>(.*?)<\/\1>/is', $head_rows[1][0], $head, PREG_SET_ORDER );
    }
    if ( ! $head ) { $issues[] = 'Add one column-heading row. Existing data will stay in place.'; }
    foreach ( $head as $cell ) {
        $tag = new WP_HTML_Tag_Processor( '<' . $cell[1] . $cell[2] . '>' ); $tag->next_tag();
        if ( 'th' !== strtolower( $cell[1] ) || 'col' !== $tag->get_attribute( 'scope' ) ) { $issues[] = 'Use column heading cells for every cell in the heading row.'; break; }
        if ( ! bcgov_clarity_table_has_text( $cell[3] ) ) { $issues[] = 'Give each column a heading.'; break; }
    }
    if ( preg_match( '/<tbody\b[^>]*>(.*?)<\/tbody>/is', $html, $body ) ) {
        preg_match_all( '/<tr\b[^>]*>(.*?)<\/tr>/is', $body[1], $rows );
        foreach ( $rows[1] as $row ) {
            preg_match_all( '/<(th|td)\b([^>]*)>(.*?)<\/\1>/is', $row, $cells, PREG_SET_ORDER );
            if ( $head && count( $cells ) !== count( $head ) ) { $issues[] = 'Give every row the same number of cells as the heading row.'; break; }
            foreach ( $cells as $i => $cell ) {
                $is_row = $rows_headers && 0 === $i;
                if ( $is_row ) {
                    $tag = new WP_HTML_Tag_Processor( '<' . $cell[1] . $cell[2] . '>' ); $tag->next_tag();
                    if ( 'th' !== strtolower( $cell[1] ) || 'row' !== $tag->get_attribute( 'scope' ) || ! bcgov_clarity_table_has_text( $cell[3] ) ) { $issues[] = 'Give each row a row heading.'; break 2; }
                } elseif ( 'th' === strtolower( $cell[1] ) ) { $issues[] = 'Use the Row headings option to identify row headings consistently.'; break 2; }
            }
        }
    }
    if ( $head && preg_match( '/<tfoot\b[^>]*>(.*?)<\/tfoot>/is', $html, $foot ) ) {
        preg_match_all( '/<tr\b[^>]*>(.*?)<\/tr>/is', $foot[1], $rows );
        foreach ( $rows[1] as $row ) { preg_match_all( '/<(?:th|td)\b[^>]*>/is', $row, $cells ); if ( count( $cells[0] ) !== count( $head ) ) { $issues[] = 'Give every row the same number of cells as the heading row.'; break; } }
    }
    return array_values( array_unique( $issues ) );
}
/** Parse each content source once, then walk its existing block tree. */
function bcgov_clarity_validate_data_tables( $content, $seen = array() ) {
    // Native tables and sources that can contain them always have a block
    // delimiter. Custom parsers may synthesize blocks from other input.
    if ( ! has_filter( 'block_parser_class' ) && 0 === preg_match( '~wp:(?:core/)?(?:table|block|pattern)~', $content ) ) {
        return array();
    }
    $sources = array();
    return array_values( array_unique( bcgov_clarity_data_table_tree_issues( parse_blocks( $content ), $seen, $sources ) ) );
}

function bcgov_clarity_data_table_tree_issues( $blocks, $seen, &$sources ) {
    $issues = array();
    foreach ( $blocks as $block ) {
        if ( 'core/table' === $block['blockName'] && bcgov_clarity_is_data_table( $block ) ) { $issues = array_merge( $issues, bcgov_clarity_data_table_issues( $block ) ); }
        if ( ! empty( $block['innerBlocks'] ) ) { $issues = array_merge( $issues, bcgov_clarity_data_table_tree_issues( $block['innerBlocks'], $seen, $sources ) ); }
        $key = '';
        if ( 'core/block' === $block['blockName'] && ! empty( $block['attrs']['ref'] ) ) { $key = 'ref:' . (int) $block['attrs']['ref']; }
        if ( 'core/pattern' === $block['blockName'] && ! empty( $block['attrs']['slug'] ) ) { $key = 'pattern:' . $block['attrs']['slug']; }
        if ( ! $key || in_array( $key, $seen, true ) || count( $seen ) >= 20 ) { continue; }
        if ( ! array_key_exists( $key, $sources ) ) {
            $source = '';
            if ( 'core/block' === $block['blockName'] ) {
                $shared = get_post( (int) $block['attrs']['ref'] );
                if ( $shared ) { $source = $shared->post_content; }
            } else {
                $registry = WP_Block_Patterns_Registry::get_instance();
                if ( $registry->is_registered( $block['attrs']['slug'] ) ) { $pattern = $registry->get_registered( $block['attrs']['slug'] ); $source = $pattern['content']; }
            }
            $sources[ $key ] = parse_blocks( $source );
        }
        $issues = array_merge( $issues, bcgov_clarity_data_table_tree_issues( $sources[ $key ], array_merge( $seen, array( $key ) ), $sources ) );
    }
    return array_values( array_unique( $issues ) );
}
function bcgov_clarity_table_publication_error( $content ) {
    $issues = bcgov_clarity_validate_data_tables( $content );
    return $issues ? new WP_Error( 'bc_data_table', 'Check the Data table before publishing: ' . implode( ' ', $issues ) . ' You can still save a draft.', array( 'status' => 422 ) ) : null;
}
foreach ( array( 'page', 'post', 'wp_block', 'wp_template', 'wp_template_part' ) as $post_type ) {
    add_filter( 'rest_pre_insert_' . $post_type, function ( $prepared, $request ) {
        if ( is_wp_error( $prepared ) ) { return $prepared; }
        $id = (int) ( $request['id'] ?? 0 ); $status = $prepared->post_status ?? ( $id ? get_post_status( $id ) : 'draft' );
        if ( in_array( $status, array( 'publish', 'future', 'private' ), true ) ) {
            $content = $prepared->post_content ?? ( $id ? get_post_field( 'post_content', $id ) : '' );
            $error = bcgov_clarity_table_publication_error( $content ); if ( $error ) { return $error; }
        }
        return $prepared;
    }, 10, 2 );
}
/** The companion workflow retains its own API; validate its saved checkpoint without modifying the plugin. */
add_filter( 'rest_pre_dispatch', function ( $result, $server, $request ) {
    if ( 'POST' === $request->get_method() && preg_match( '#^/bc-page-workflow/v1/pages/(\d+)/publish$#', $request->get_route(), $match ) && function_exists( 'bcw_state' ) && current_user_can( 'edit_post', (int) $match[1] ) ) {
        $state = bcw_state( (int) $match[1] ); $snapshot = $state ? json_decode( $state->snapshot, true ) : null;
        if ( $snapshot ) { $error = bcgov_clarity_table_publication_error( $snapshot['content'] ); if ( $error ) { return $error; } }
    }
    return $result;
}, 4, 3 );
add_filter( 'render_block_core/table', function ( $html, $block ) {
    if ( ! bcgov_clarity_is_data_table( $block ) ) { return $html; }
    if ( preg_match( '/<figcaption\b[^>]*>(.*?)<\/figcaption>/is', $html, $caption ) ) {
        $html = preg_replace( '/<figcaption\b[^>]*>.*?<\/figcaption>/is', '', $html, 1 );
        $html = preg_replace_callback( '/<table\b[^>]*>/i', function ( $m ) use ( $caption ) { return $m[0] . '<caption>' . $caption[1] . '</caption>'; }, $html, 1 );
    }
    $label = isset( $caption[1] ) ? html_entity_decode( wp_strip_all_tags( $caption[1] ), ENT_QUOTES, 'UTF-8' ) : 'Data table';
    $processor = new WP_HTML_Tag_Processor( $html );
    if ( $processor->next_tag( 'FIGURE' ) ) { $processor->add_class( 'bc-data-table' ); $processor->set_attribute( 'tabindex', '0' ); $processor->set_attribute( 'role', 'region' ); $processor->set_attribute( 'aria-label', $label ); }
    return $processor->get_updated_html();
}, 10, 2 );

require_once get_theme_file_path( 'inc/refinements.php' );

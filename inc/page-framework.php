<?php
/** Shared page titles, metadata, guide links and footer integration. */
defined( 'ABSPATH' ) || exit;
require_once get_theme_file_path( 'inc/reading-navigation.php' );

function bcgov_clarity_framework_blocks() {
    return array(
        'page-title' => array( 'title' => 'Page title and introduction', 'icon' => 'heading', 'description' => 'Current page title, explicit excerpt, appearance and page information.', 'attributes' => array( 'showUpdated' => array( 'type' => 'boolean', 'default' => true ), 'showAudience' => array( 'type' => 'boolean', 'default' => true ), 'presentation' => array( 'type' => 'string', 'enum' => array( '', 'plain', 'image-compact', 'image-tall', 'solid-compact', 'solid-tall' ), 'default' => '' ), 'imageId' => array( 'type' => 'integer', 'default' => 0 ), 'layout' => array( 'type' => 'string', 'enum' => array( '', 'topic', 'navigation' ), 'default' => '' ) ) ),
        'page-information' => array( 'title' => 'Page information', 'icon' => 'info', 'description' => 'Selected audience and applicability terms, with an optional saved modification date.', 'attributes' => array( 'showUpdated' => array( 'type' => 'boolean', 'default' => false ), 'showAudience' => array( 'type' => 'boolean', 'default' => true ) ) ),
        'guide-contents' => array( 'title' => 'Guide contents', 'icon' => 'editor-ol', 'description' => 'Lists published pages within the closest marked guide, in page order.' ),
        'guide-navigation' => array( 'title' => 'Previous and next chapter', 'icon' => 'leftright', 'description' => 'Previous and next pages within an explicitly marked guide.', 'attributes' => array( 'layout' => array( 'type' => 'string', 'enum' => array( '', 'topic', 'navigation' ), 'default' => '' ) ) ),
        'home-content' => array( 'title' => 'Home page content', 'icon' => 'admin-home', 'description' => 'The static home page body, or the posts index when Reading settings use latest posts.' ),
        'footer-feedback' => array( 'title' => 'Footer page feedback', 'icon' => 'feedback', 'description' => 'Page-linked feedback followed by selected related pages above the site footer. Feedback requires B.C. page feedback 1.1 or later.' ),
        'reading-navigation' => array( 'title' => 'Reading navigation', 'icon' => 'menu', 'description' => 'On this page, generated from the current page’s H2 headings. Section and guide links appear separately in the title area.', 'attributes' => array( 'layout' => array( 'type' => 'string', 'enum' => array( '', 'topic', 'navigation' ), 'default' => '' ) ) ),
        'section-menu' => array( 'title' => 'Section pages fallback', 'icon' => 'editor-ul', 'description' => 'An inline section or guide disclosure for templates without the standard page title. Standard templates show it in the title area.', 'attributes' => array( 'layout' => array( 'type' => 'string', 'enum' => array( '', 'topic', 'navigation' ), 'default' => '' ) ) ),
    );
}

function bcgov_clarity_updated_date( $post ) {
    if ( ! $post || post_password_required( $post ) ) {
        return '';
    }
    $editor = defined( 'REST_REQUEST' ) && REST_REQUEST;
    if ( ! $editor && ! empty( $GLOBALS['bcgov_clarity_updated'][ $post->ID ] ) ) {
        return '';
    }
    $date = get_post_datetime( $post, 'modified' );
    if ( ! $date ) {
        return '';
    }
    if ( ! $editor ) {
        $GLOBALS['bcgov_clarity_updated'][ $post->ID ] = true;
    }
    return '<time datetime="' . esc_attr( $date->format( DATE_W3C ) ) . '">' . esc_html( wp_date( get_option( 'date_format' ) ?: 'F j, Y', $date->getTimestamp() ) ) . '</time>';
}

function bcgov_clarity_page_information( $page, $updated, $audience, $hide_written_for = false ) {
    if ( ! $page || post_password_required( $page ) ) {
        return '';
    }
    $items = '';
    $editor = defined( 'REST_REQUEST' ) && REST_REQUEST;
    if ( $audience && ( $editor || empty( $GLOBALS['bcgov_clarity_audience'][ $page->ID ] ) ) ) {
        foreach ( array( 'bc_audience' => 'Written for', 'bc_applicability' => 'Applies to' ) as $taxonomy => $label ) {
            if ( 'bc_audience' === $taxonomy && ( $hide_written_for || 'bc-topic-landing' === bcgov_clarity_page_meta( $page->ID, '_wp_page_template' ) ) ) {
                continue;
            }
            $terms = apply_filters( 'bcgov_clarity_page_terms', get_the_terms( $page, $taxonomy ), $page, $taxonomy );
            if ( ! $terms || is_wp_error( $terms ) ) {
                continue;
            }
            $names = array_map( function ( $term ) { return esc_html( $term->name ); }, $terms );
            $items .= '<div><dt>' . esc_html( $label ) . '</dt><dd>' . implode( ', ', $names ) . '</dd></div>';
        }
        if ( $items && ! $editor ) {
            $GLOBALS['bcgov_clarity_audience'][ $page->ID ] = true;
        }
    }
    if ( $updated ) {
        $date = bcgov_clarity_updated_date( $page );
        if ( $date ) {
            $items .= '<div><dt>Last updated</dt><dd>' . $date . '</dd></div>';
        }
    }
    return $items ? '<dl class="bc-page-information">' . $items . '</dl>' : '';
}

function bcgov_clarity_render_page_information( $attributes, $content, $block ) {
    $html = bcgov_clarity_page_information( bcgov_clarity_context_page( $block ), ! empty( $attributes['showUpdated'] ), $attributes['showAudience'] ?? true );
    return $html ? '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-page-information-block' ) ) . '>' . $html . '</div>' : bcgov_clarity_empty_preview( 'Select Written for or Applies to terms in the page settings. Empty fields are omitted.' );
}

function bcgov_clarity_render_page_title( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( ! $page ) {
        return ( is_front_page() && is_home() ) ? '<div class="bc-page-hero bc-page-title"><h1>' . esc_html( get_bloginfo( 'name' ) ) . '</h1></div>' : bcgov_clarity_empty_preview( 'The page title, Excerpt, selected appearance and page information appear here.' );
    }
    $copy = '<h1 class="wp-block-post-title">' . esc_html( bcgov_clarity_card_title( $page ) ) . '</h1>';
    if ( ! post_password_required( $page ) && '' !== trim( $page->post_excerpt ) ) {
        $copy .= '<div class="bc-page-introduction">' . wpautop( esc_html( $page->post_excerpt ), false ) . '</div>';
    }
    $layout = bcgov_clarity_page_layout( $page, $attributes['layout'] ?? '' );
    $updated = $attributes['showUpdated'] ?? true;
    if ( $layout && $updated && ! bcgov_clarity_reading_is_editor() && is_page( $page->ID ) ) {
        // Keep the block's visibility setting and the existing one-date-per-page guard.
        $GLOBALS['bcgov_clarity_article_date'][ $page->ID ] = true;
        $updated = false;
    }
    $information = bcgov_clarity_page_information( $page, $updated, $attributes['showAudience'] ?? true, (bool) $layout );
    if ( $layout ) {
        return bcgov_clarity_render_layout_title( $page, $layout, $copy, $information );
    }
    $style = $attributes['presentation'] ?? '';
    $style = $style && isset( bcgov_clarity_title_styles()[ $style ] ) ? $style : bcgov_clarity_title_style( $page->ID );
    $navigation = bcgov_clarity_title_navigation( $page, '' );
    $row = $navigation['trigger'] ? '<div class="bc-title-information-row">' . $information . $navigation['trigger'] . '</div>' : $information;
    $title_class = $navigation['panel'] ? ' bc-title-with-navigation' : '';
    $image = '';
    if ( 0 === strpos( $style, 'image-' ) && ! post_password_required( $page ) ) {
        $image_attributes = array( 'alt' => '', 'class' => 'bc-title-image', 'loading' => 'eager' );
        $image_size = (int) $page->ID === (int) get_option( 'page_on_front' ) ? 'full' : 'large';
        $image_id = absint( $attributes['imageId'] ?? 0 );
        $attachment = $image_id ? get_post( $image_id ) : null;
        // Template images are public attachments; never expose private media here.
        if ( $attachment && 'attachment' === $attachment->post_type && wp_attachment_is_image( $image_id ) && is_post_publicly_viewable( $attachment ) ) {
            $image = wp_get_attachment_image( $image_id, $image_size, false, $image_attributes );
        } else {
            $image = apply_filters( 'bcgov_clarity_page_image', get_the_post_thumbnail( $page, $image_size, $image_attributes ), $page, $image_attributes );
        }
    }
    if ( 'plain' === $style || ( 0 === strpos( $style, 'image-' ) && ! $image ) ) {
        return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-page-title bc-page-hero' . $title_class ) ) . '>' . ( $navigation['panel'] ? '<div class="bc-layout-title-header">' . $copy . $row . '</div>' . $navigation['panel'] : $copy . $information ) . '</div>';
    }
    if ( 'image-compact' === $style ) {
        $banner = '<div class="bc-banner bc-banner-image-compact"><div class="bc-banner-copy">' . $copy . '</div><figure class="bc-banner-media">' . $image . '</figure></div>';
    } elseif ( 'image-tall' === $style ) {
        $banner = '<div class="bc-banner bc-title-image-tall">' . $image . '<div class="bc-banner-copy">' . $copy . '</div></div>';
    } else {
        $banner = '<div class="bc-banner bc-banner-solid ' . ( 'solid-tall' === $style ? 'bc-banner-tall' : 'bc-banner-compact' ) . '"><div class="bc-banner-copy">' . $copy . '</div></div>';
    }
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-page-title bc-banner-frame' . $title_class ) ) . '>' . ( $navigation['panel'] ? '<div class="bc-layout-title-header">' . $banner . $row . '</div>' . $navigation['panel'] : $banner . $information ) . '</div>';
}

function bcgov_clarity_guide_pages( $root ) {
    $pages = get_pages( array( 'child_of' => $root, 'sort_column' => 'menu_order,post_title,ID', 'post_status' => 'publish' ) );
    // Guide traversal checks each chapter's boundary metadata. Prime it once.
    if ( $pages ) { update_meta_cache( 'post', wp_list_pluck( $pages, 'ID' ) ); }
    return $pages;
}

function bcgov_clarity_render_guide_contents( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( $page && ! bcgov_clarity_navigation_panels( $page->ID )['section'] ) { return ''; }
    if ( $page && ( ! empty( $GLOBALS['bcgov_clarity_automatic_cards'][ $page->ID ] ) || ! empty( $GLOBALS['bcgov_clarity_reading_layout'][ $page->ID ] ) || ! empty( $GLOBALS['bcgov_clarity_section_menu'][ $page->ID ] ) ) && ! ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
        return '';
    }
    $root = $page ? bcgov_clarity_guide_root( $page->ID ) : 0;
    if ( ! $root ) {
        return bcgov_clarity_empty_preview( 'Mark the guide’s starting page in Page presentation and navigation.' );
    }
    $pages = bcgov_clarity_layout_chapters( $root );
    if ( ! $pages ) {
        return bcgov_clarity_empty_preview( 'Publish child pages to populate the guide contents.' );
    }
    $list = '';
    foreach ( $pages as $chapter ) {
        $list .= '<li><a href="' . esc_url( get_permalink( $chapter ) ) . '"' . ( (int) $chapter->ID === (int) $page->ID ? ' aria-current="page"' : '' ) . '>' . esc_html( bcgov_clarity_card_title( $chapter ) ) . '</a></li>';
    }
    return '<nav ' . get_block_wrapper_attributes( array( 'class' => 'bc-guide-contents' ) ) . ' aria-label="' . esc_attr__( 'Guide contents', 'bcgov-clarity' ) . '"><h2>' . esc_html__( 'Guide contents', 'bcgov-clarity' ) . '</h2><ol>' . $list . '</ol></nav>';
}

function bcgov_clarity_guide_order( $parent, $groups, &$ordered, &$seen, $depth = 0 ) {
    if ( $depth > 20 || empty( $groups[ $parent ] ) ) {
        return;
    }
    foreach ( $groups[ $parent ] as $page ) {
        if ( isset( $seen[ $page->ID ] ) || get_post_meta( $page->ID, '_bc_guide_start', true ) ) {
            continue;
        }
        $seen[ $page->ID ] = true;
        $ordered[] = $page;
        bcgov_clarity_guide_order( $page->ID, $groups, $ordered, $seen, $depth + 1 );
    }
}

function bcgov_clarity_render_guide_navigation( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( 'guide' === bcgov_clarity_page_layout( $page, $attributes['layout'] ?? '' ) ) {
        return '';
    }
    $root = $page ? bcgov_clarity_guide_root( $page->ID ) : 0;
    if ( ! $root ) {
        return '';
    }
    $ordered = array_merge( array( get_post( $root ) ), bcgov_clarity_chapter_sequence( $root, $page->ID ) );
    $position = array_search( (int) $page->ID, array_map( 'intval', wp_list_pluck( $ordered, 'ID' ) ), true );
    if ( false === $position || count( $ordered ) < 2 ) {
        return '';
    }
    $links = '';
    foreach ( array( -1 => 'Previous', 1 => 'Next' ) as $offset => $label ) {
        if ( ! isset( $ordered[ $position + $offset ] ) ) {
            continue;
        }
        $target = $ordered[ $position + $offset ];
        $direction = $offset < 0 ? 'previous' : 'next';
        $arrow = bcgov_clarity_font_awesome_svg( $offset < 0 ? 'arrow-left' : 'arrow-right', 20 );
        $links .= '<a class="bc-guide-' . $direction . '" rel="' . ( $offset < 0 ? 'prev' : 'next' ) . '" href="' . esc_url( get_permalink( $target ) ) . '"><span>' . $arrow . esc_html( $label ) . '</span><strong>' . esc_html( bcgov_clarity_card_title( $target ) ) . '</strong></a>';
    }
    return '<nav ' . get_block_wrapper_attributes( array( 'class' => 'bc-guide-navigation' ) ) . ' aria-label="Guide chapters">' . $links . '</nav>';
}

function bcgov_clarity_render_home_content( $attributes, $content, $block ) {
    $page = bcgov_clarity_context_page( $block );
    if ( $page ) {
        $parsed = parse_blocks( '<!-- wp:post-content {"className":"bc-home-content","layout":{"type":"default"}} /-->' );
        $body = new WP_Block( $parsed[0], array( 'postId' => $page->ID, 'postType' => 'page' ) );
        return $body->render();
    }
    if ( is_home() ) {
        return do_blocks( '<!-- wp:heading --><h2 class="wp-block-heading">Latest updates</h2><!-- /wp:heading --><!-- wp:query {"query":{"inherit":true}} --><div class="wp-block-query"><!-- wp:post-template --><!-- wp:post-title {"level":3,"isLink":true} /--><!-- wp:post-excerpt /--><!-- /wp:post-template --><!-- wp:query-pagination --><!-- wp:query-pagination-previous /--><!-- wp:query-pagination-numbers /--><!-- wp:query-pagination-next /--><!-- /wp:query-pagination --><!-- wp:query-no-results --><!-- wp:paragraph --><p>No updates have been published yet.</p><!-- /wp:paragraph --><!-- /wp:query-no-results --></div><!-- /wp:query -->' );
    }
    return bcgov_clarity_empty_preview( 'Choose a static home page under Settings → Reading. Its body content appears here.' );
}

/** Related cards follow the queried page, independently of loops inside its content. */
function bcgov_clarity_render_related_pages() {
    if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || ! is_singular( 'page' ) ) {
        return '';
    }
    $page = apply_filters( 'bcgov_clarity_context_page', get_post( get_queried_object_id() ), null );
    if ( ! $page || ( ! is_post_publicly_viewable( $page ) && ! apply_filters( 'bcgov_clarity_page_preview', false, $page->ID ) ) || ! empty( $page->post_password ) || ! empty( $GLOBALS['bcgov_clarity_related_rendered'][ $page->ID ] ) ) {
        return '';
    }
    $ids = bcgov_clarity_page_meta( $page->ID, '_bc_related_pages' );
    $ids = is_array( $ids ) ? array_values( array_diff( array_unique( array_filter( array_map( 'absint', $ids ) ) ), array( $page->ID ) ) ) : array();
    if ( ! $ids ) {
        return '';
    }
    $pages = get_posts( array( 'post_type' => 'page', 'post_status' => 'publish', 'post__in' => $ids, 'orderby' => 'post__in', 'posts_per_page' => count( $ids ), 'has_password' => false, 'no_found_rows' => true ) );
    $cards = '';
    foreach ( $pages as $related ) {
        if ( ! is_post_publicly_viewable( $related ) ) {
            continue;
        }
        $cards .= '<li class="bc-related-page-card"><h3><a href="' . esc_url( get_permalink( $related ) ) . '">' . esc_html( bcgov_clarity_card_title( $related ) ) . '</a></h3>';
        if ( '' !== trim( $related->post_excerpt ) ) {
            $cards .= '<div class="bc-related-page-excerpt">' . wpautop( esc_html( $related->post_excerpt ) ) . '</div>';
        }
        $tags = '';
        foreach ( array( 'bc_audience' => __( 'Written for', 'bcgov-clarity' ), 'bc_applicability' => __( 'Applies to', 'bcgov-clarity' ) ) as $taxonomy => $group_label ) {
            $terms = apply_filters( 'bcgov_clarity_page_terms', get_the_terms( $related, $taxonomy ), $related, $taxonomy );
            if ( ! $terms || is_wp_error( $terms ) ) { continue; }
            $labels = array( 'employees' => __( 'For employees', 'bcgov-clarity' ), 'supervisors' => __( 'For supervisors', 'bcgov-clarity' ), 'everyone' => __( 'Everyone', 'bcgov-clarity' ), 'all' => __( 'Everyone', 'bcgov-clarity' ), 'all-audiences' => __( 'Everyone', 'bcgov-clarity' ) );
            foreach ( $terms as $term ) {
                $label = 'bc_audience' === $taxonomy ? ( $labels[ $term->slug ] ?? sprintf( __( 'For %s', 'bcgov-clarity' ), $term->name ) ) : sprintf( __( 'Applies to: %s', 'bcgov-clarity' ), $term->name );
                $tags .= '<span class="bc-related-page-audience" data-taxonomy="' . esc_attr( $taxonomy ) . '">' . esc_html( $label ) . '</span>';
            }
        }
        if ( $tags ) { $cards .= '<div class="bc-related-page-audiences" aria-label="' . esc_attr__( 'Audience and applicability', 'bcgov-clarity' ) . '">' . $tags . '</div>'; }
        $cards .= '</li>';
    }
    if ( ! $cards ) {
        return '';
    }
    $GLOBALS['bcgov_clarity_related_rendered'][ $page->ID ] = true;
    $heading = wp_unique_id( 'bc-related-pages-' );
    return '<section class="bc-related-pages" aria-labelledby="' . esc_attr( $heading ) . '"><div class="bc-page-shell"><h2 id="' . esc_attr( $heading ) . '">' . esc_html__( 'Related pages', 'bcgov-clarity' ) . '</h2><ul class="bc-related-page-grid">' . $cards . '</ul></div></section>';
}

function bcgov_clarity_render_footer_feedback( $attributes = array(), $content = '', $block = null ) {
    $key = absint( get_queried_object_id() );
    $form = '';
    if ( empty( $GLOBALS['bcgov_clarity_feedback_rendered'][ $key ] ) ) {
        $form = apply_filters( 'bcgov_clarity_footer_feedback', function_exists( 'bc_pf_render_footer' ) ? bc_pf_render_footer() : '' );
        if ( $form ) { $GLOBALS['bcgov_clarity_feedback_rendered'][ $key ] = true; }
    }
    $strip = $form ? '<div class="bc-footer-feedback"><div class="bc-page-shell">' . $form . '</div></div>' : '';
    return $strip . bcgov_clarity_render_related_pages();
}

/** Saved footer customizations also receive the shared strip, without rewriting them. */
add_filter( 'render_block_core/template-part', function ( $html, $block ) {
    if ( 'footer' !== ( $block['attrs']['slug'] ?? '' ) && 'footer' !== ( $block['attrs']['tagName'] ?? '' ) ) {
        return $html;
    }
    $strip = bcgov_clarity_render_footer_feedback();
    if ( ! $strip ) {
        return $html;
    }
    if ( preg_match( '/<footer\b[^>]*>/i', $html ) ) {
        return preg_replace_callback( '/<footer\b[^>]*>/i', function ( $match ) use ( $strip ) { return $match[0] . $strip; }, $html, 1 );
    }
    return $strip . $html;
}, 10, 2 );


// The standard templates already identify their article block, including saved copies.
add_filter( 'render_block_core/post-content', function ( $html, $parsed, $block ) {
    $id = (int) ( $block->context['postId'] ?? 0 );
    if ( empty( $GLOBALS['bcgov_clarity_article_date'][ $id ] ) ||
        ! preg_match( '/(?:^|\s)(bc-detail-body|bc-topic-content)(?:\s|$)/', $parsed['attrs']['className'] ?? '' ) ) {
        return $html;
    }
    unset( $GLOBALS['bcgov_clarity_article_date'][ $id ] );
    $date = bcgov_clarity_updated_date( get_post( $id ) );
    return $date ? $html . '<p class="bc-article-date">' . esc_html__( 'Last updated:', 'bcgov-clarity' ) . ' ' . $date . '</p>' : $html;
}, 10, 3 );

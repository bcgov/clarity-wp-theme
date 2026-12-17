<?php
namespace ClarityThemeTests;

function page_presentation_checks() {
    check( 'Navigation pages omit breadcrumb-only menus and keep other branches', function () {
        foreach ( array( 'none', 'sibling', 'parent sibling', 'disabled' ) as $case ) {
            $make = function ( $parent, $title ) {
                return post( array( 'post_title' => $title, 'post_status' => 'publish', 'post_parent' => $parent ) );
            };
            $root = $make( 0, 'Programs' );
            $parent = $make( $root, 'Community' );
            $hub = $make( $parent, 'Activities' );
            update_post_meta( $hub, '_wp_page_template', 'bc-topic-landing' );
            update_post_meta( $hub, '_bc_hub_section_menu', 'disabled' === $case ? '0' : '1' );
            $card = $make( $hub, 'Workshops' );
            $make( $card, 'Registration' );
            post( array( 'post_parent' => $parent, 'post_title' => 'Draft sibling' ) );
            if ( 'none' !== $case ) { $make( 'parent sibling' === $case ? $root : $parent, 'Other programs' ); }
            $data = bcgov_clarity_reading_data( get_post( $hub ), 'navigation' );
            if ( 'none' === $case || 'disabled' === $case ) {
                same( $data['section'], '' );
                same( bcgov_clarity_title_navigation( get_post( $hub ), 'navigation' ), array( 'trigger' => '', 'panel' => '' ) );
            } else {
                expect( false !== strpos( $data['section'], 'Other programs' ) );
                expect( false !== strpos( $data['section'], 'aria-current="page"' ) );
                expect( false === strpos( $data['section'], 'Workshops' ) );
            }
        }
    } );
    check( 'Toolbar New follows Page permissions while retaining other creation links', function () {
        require_once ABSPATH . WPINC . '/class-wp-admin-bar.php';
        $original_user = get_current_user_id();
        try {
            foreach ( array( 'administrator', 'editor', 'author', 'subscriber' ) as $role ) {
                $id = wp_insert_user( array( 'user_login' => 'toolbar-' . $role, 'user_pass' => wp_generate_password(), 'role' => $role ) );
                expect( ! is_wp_error( $id ) );
                wp_set_current_user( $id );
                $bar = new \WP_Admin_Bar();
                $bar->initialize();
                $bar->add_menus();
                do_action( 'admin_bar_menu', $bar );
                $root = $bar->get_node( 'new-content' );
                $page = $bar->get_node( 'new-page' );
                if ( in_array( $role, array( 'administrator', 'editor' ), true ) ) {
                    expect( (bool) $page );
                    same( $root->href, $page->href );
                    same( $page->href, admin_url( 'post-new.php?post_type=page' ) );
                    same( $bar->get_node( 'new-post' )->href, admin_url( 'post-new.php' ) );
                    expect( (bool) $bar->get_node( 'new-media' ) );
                } else {
                    same( $page, null );
                    if ( 'author' === $role ) same( $root->href, admin_url( 'post-new.php' ) );
                    else same( $root, null );
                }
            }
        } finally { wp_set_current_user( $original_user ); }
    } );
    check( 'The related picker reads only the protection flag in edit context', function () {
        $parent = post( array( 'post_status' => 'publish', 'post_password' => 'fixture-only' ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $parent ) );
        $fields = 'id,parent,title,status,slug,bcgov_clarity_protected';
        $result = request( '/wp/v2/pages', array( 'include' => array( $parent, $child ), 'bcgov_clarity_page_picker' => true, 'context' => 'edit', '_fields' => $fields ), 'GET' );
        same( $result->get_status(), 200 );
        $rows = array_column( $result->get_data(), null, 'id' );
        same( $rows[ $parent ]['bcgov_clarity_protected'], true );
        same( $rows[ $child ]['bcgov_clarity_protected'], false );
        same( $rows[ $child ]['parent'], $parent );
        expect( ! array_key_exists( 'password', $rows[ $parent ] ) );
        $route = '/wp/v2/pages/' . $parent;
        $saved = request( $route, array( 'context' => 'edit', '_fields' => $fields ), 'GET' )->get_data();
        same( $saved['bcgov_clarity_protected'], true );
        expect( ! array_key_exists( 'password', $saved ) );
        $user = get_current_user_id();
        try {
            wp_set_current_user( 0 );
            $public = request( $route, array( 'context' => 'view', '_fields' => $fields ), 'GET' )->get_data();
            same( $public['id'], $parent );
            expect( ! array_key_exists( 'bcgov_clarity_protected', $public ) );
            same( request( $route, array( 'context' => 'edit', '_fields' => $fields ), 'GET' )->get_status(), 401 );
        } finally { wp_set_current_user( $user ); }
    } );
    check( 'Related pages accept three unique links and reject a fourth without partially saving', function () {
        $links = array();
        for ( $i = 0; $i < 4; $i++ ) $links[] = post( array( 'post_title' => 'Related boundary ' . $i ) );
        $id = post( array( 'post_title' => 'Keep this title' ) );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_related_pages' => array_slice( $links, 0, 3 ) ) ) )->get_status(), 200 );
        $response = request( '/wp/v2/pages/' . $id, array( 'title' => 'Should not save', 'meta' => array( '_bc_related_pages' => $links ) ) );
        same( $response->get_status(), 400 );
        same( $response->get_data()['code'], 'bcgov_clarity_related_pages_limit' );
        same( get_post( $id )->post_title, 'Keep this title' );
        same( get_post_meta( $id, '_bc_related_pages', true ), array_slice( $links, 0, 3 ) );
    } );
    check( 'Existing longer related lists stay intact and can be reordered or reduced without adding above three', function () {
        $links = range( 9001, 9006 );
        $id = post( array() );
        update_post_meta( $id, '_bc_related_pages', $links );
        same( request( '/wp/v2/pages/' . $id, array( 'title' => 'Unrelated edit' ) )->get_status(), 200 );
        same( get_post_meta( $id, '_bc_related_pages', true ), $links );
        $reversed = array_reverse( $links );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_related_pages' => $reversed ) ) )->get_status(), 200 );
        $changed = $reversed; $changed[0] = 9999;
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_related_pages' => $changed ) ) )->get_status(), 400 );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_related_pages' => array_slice( $reversed, 0, 4 ) ) ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_related_pages' => array_slice( $reversed, 0, 3 ) ) ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_related_pages' => array_slice( $reversed, 0, 4 ) ) ) )->get_status(), 400 );
    } );
    check( 'Short introductions accept 250 Unicode characters and reject longer new text', function () {
        $text = str_repeat( 'é', 125 ) . str_repeat( '😀', 125 );
        $response = request( '/wp/v2/pages', array( 'title' => 'Introduction boundary', 'excerpt' => $text, 'status' => 'draft' ) );
        same( $response->get_status(), 201 );
        same( get_post( $response->get_data()['id'] )->post_excerpt, $text );
        $response = request( '/wp/v2/pages', array( 'title' => 'Too long', 'excerpt' => $text . 'x' ) );
        same( $response->get_status(), 400 );
        same( $response->get_data()['code'], 'bcgov_clarity_introduction_too_long' );
    } );
    check( 'Existing long introductions remain intact until changed, without silent truncation', function () {
        $existing = str_repeat( 'x', 275 );
        $id = post( array( 'post_excerpt' => $existing ) );
        same( request( '/wp/v2/pages/' . $id, array( 'title' => 'Updated title', 'excerpt' => $existing ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'title' => 'Another title' ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'excerpt' => $existing . 'Changed.' ) )->get_status(), 400 );
        same( get_post( $id )->post_excerpt, $existing );
        same( request( '/wp/v2/pages/' . $id, array( 'excerpt' => 'A short introduction.' ) )->get_status(), 200 );
        same( get_post( $id )->post_excerpt, 'A short introduction.' );
    } );
    check( 'Single-link card eligibility covers card families without swallowing other controls', function () {
        foreach ( array( 'bc-image-card', 'bc-quick-tile', 'bc-navigation-manual-card', 'bc-link-row', 'bc-component-card' ) as $class ) {
            $block = array( 'attrs' => array( 'className' => $class ) );
            $body = '<h3><a href="/destination/">Destination</a></h3><p>Description</p>';
            $html = '<div class="' . $class . '">' . $body . '</div>';
            expect( false !== strpos( bcgov_clarity_card_link_area( $html, $block ), 'bc-single-link-card' ), $class );
            foreach ( array( '<a href="/other/">Other</a>', '<button>Action</button>', '<input>', '<details><summary>Details</summary>Text</details>', '<span tabindex="0">Focusable</span>', '<span role="button">Action</span>' ) as $extra ) {
                $html = '<div class="' . $class . ' bc-single-link-card">' . $body . $extra . '</div>';
                expect( false === strpos( bcgov_clarity_card_link_area( $html, $block ), 'bc-single-link-card' ), $class . ': ' . $extra );
            }
            expect( false === strpos( bcgov_clarity_card_link_area( str_replace( '/destination/', '#', '<div class="' . $class . '">' . $body . '</div>' ), $block ), 'bc-single-link-card' ) );
        }
        $box = '<div class="bc-component-card bc-outlined-text-card"><h3><a href="/destination/">Link</a></h3><p>Ordinary boxed content.</p></div>';
        expect( false === strpos( bcgov_clarity_card_link_area( $box, array( 'attrs' => array( 'className' => 'bc-component-card bc-outlined-text-card' ) ) ), 'bc-single-link-card' ) );
    } );
    check( 'Generated cards stretch one destination in every layout while preserving grandchild links', function () {
        $parent = post( array( 'post_status' => 'publish', 'meta_input' => array( '_wp_page_template' => 'bc-topic-landing' ) ) );
        $single = post( array( 'post_status' => 'publish', 'post_parent' => $parent ) );
        $multiple = post( array( 'post_status' => 'publish', 'post_parent' => $parent ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $multiple ) );
        $block = new \WP_Block( array( 'blockName' => 'bcgov-clarity/child-page-cards', 'attrs' => array() ), array( 'postId' => $parent, 'postType' => 'page' ) );
        foreach ( array_keys( bcgov_clarity_navigation_card_styles() ) as $style ) {
            update_post_meta( $parent, '_bc_navigation_cards', $style );
            $tags = new \WP_HTML_Tag_Processor( bcgov_clarity_render_child_page_cards( array(), '', $block ) );
            $count = 0;
            while ( $tags->next_tag( 'SECTION' ) ) {
                if ( ! $tags->has_class( 'bc-navigation-card' ) ) continue;
                $single_card = 0 === strpos( (string) $tags->get_attribute( 'aria-labelledby' ), 'bc-child-page-' . $single . '-' );
                same( $tags->has_class( 'bc-single-link-card' ), $single_card );
                $count++;
            }
            same( $count, 2 );
        }
    } );
    check( 'Navigation pages honour each card layout and keep grandchild links free of icons', function () {
        $parent = post( array( 'post_status' => 'publish', 'meta_input' => array( '_wp_page_template' => 'bc-topic-landing' ) ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_title' => 'Child destination', 'meta_input' => array( '_bc_page_icon' => 'heart' ) ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $child, 'post_title' => 'Grandchild destination', 'meta_input' => array( '_bc_page_icon' => 'gavel' ) ) );
        $block = new \WP_Block( array( 'blockName' => 'bcgov-clarity/child-page-cards', 'attrs' => array() ), array( 'postId' => $parent, 'postType' => 'page' ) );
        foreach ( array_keys( bcgov_clarity_navigation_card_styles() ) as $style ) {
            update_post_meta( $parent, '_bc_navigation_cards', $style );
            unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
            $html = bcgov_clarity_render_child_page_cards( array( 'layout' => 'navigation', 'editorPreview' => true, 'previewStyle' => 'invalid' ), '', $block );
            expect( false !== strpos( $html, 'bc-navigation-style-' . $style ), $style );
            same( false !== strpos( $html, 'data-fa-icon="heart"' ), in_array( $style, array( 'icons', 'rows', 'short', 'directory' ), true ) );
            expect( 1 === preg_match( '/<ul class="bc-grandchild-links">(.*?)<\/ul>/s', $html, $match ) );
            expect( false !== strpos( $match[1], 'Grandchild destination' ) );
            expect( false === strpos( $match[1], '<svg' ) );
        }
        update_post_meta( $parent, '_bc_guide_start', true );
        update_post_meta( $parent, '_bc_navigation_cards', 'image' );
        unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
        $html = bcgov_clarity_render_child_page_cards( array( 'layout' => 'navigation' ), '', $block );
        expect( false !== strpos( $html, 'bc-navigation-style-rows' ) );
        expect( false === strpos( $html, 'bc-grandchild-links' ) );
    } );
    check( 'Short lists disclose at least two more links and Rows show every published link', function () {
        $parent = post( array( 'post_status' => 'publish', 'meta_input' => array( '_wp_page_template' => 'bc-topic-landing', '_bc_navigation_cards' => 'short' ) ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $parent ) );
        post( array( 'post_status' => 'draft', 'post_parent' => $child ) );
        $block = new \WP_Block( array( 'blockName' => 'bcgov-clarity/child-page-cards', 'attrs' => array() ), array( 'postId' => $parent, 'postType' => 'page' ) );
        for ( $count = 1; $count <= 7; $count++ ) {
            post( array( 'post_status' => 'publish', 'post_parent' => $child, 'post_title' => 'Destination ' . $count ) );
            unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
            $html = bcgov_clarity_render_child_page_cards( array(), '', $block );
            $parts = explode( '<details', $html );
            same( substr_count( $parts[0], '<li>' ), $count > 4 ? 3 : $count );
            same( count( $parts ), $count > 4 ? 2 : 1 );
            if ( $count > 4 ) {
                same( substr_count( $parts[1], '<li>' ), $count - 3 );
                expect( false !== strpos( $parts[1], 'Show ' . ( $count - 3 ) . ' more' ) );
                expect( false !== strpos( $parts[1], 'Destination 4' ) );
            }
        }
        update_post_meta( $parent, '_bc_navigation_cards', 'directory' );
        unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
        $html = bcgov_clarity_render_child_page_cards( array(), '', $block );
        same( substr_count( $html, '<li>' ), 7 );
        expect( false === strpos( $html, '<details' ) );
    } );
    check( 'Icon column preference accepts two or three and stays out of other layouts', function () {
        $parent = post( array( 'post_status' => 'publish', 'meta_input' => array( '_bc_navigation_cards' => 'icons' ) ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $parent ) );
        $block = new \WP_Block( array( 'blockName' => 'bcgov-clarity/child-page-cards', 'attrs' => array() ), array( 'postId' => $parent, 'postType' => 'page' ) );
        same( bcgov_clarity_navigation_columns( $parent ), 3 );
        foreach ( array( 2, 3 ) as $columns ) {
            $response = request( '/wp/v2/pages/' . $parent, array( 'meta' => array( '_bc_navigation_columns' => $columns ) ) );
            same( $response->get_status(), 200 ); same( $response->get_data()['meta']['_bc_navigation_columns'], $columns );
            same( bcgov_clarity_navigation_columns( $parent ), $columns );
            unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
            $html = bcgov_clarity_render_child_page_cards( array(), '', $block );
            expect( false !== strpos( $html, 'bc-navigation-columns-' . $columns ) );
        }
        same( request( '/wp/v2/pages/' . $parent, array( 'meta' => array( '_bc_navigation_columns' => 4 ) ) )->get_status(), 400 );
        same( bcgov_clarity_navigation_columns( $parent ), 3 );
        foreach ( array( 'standard', 'image', 'rows' ) as $style ) {
            update_post_meta( $parent, '_bc_navigation_cards', $style );
            unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
            expect( false === strpos( bcgov_clarity_render_child_page_cards( array(), '', $block ), 'bc-navigation-columns-' ) );
        }
        update_post_meta( $parent, '_bc_navigation_cards', 'icons' );
        update_post_meta( $parent, '_bc_guide_start', true );
        unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
        $html = bcgov_clarity_render_child_page_cards( array(), '', $block );
        expect( false !== strpos( $html, 'bc-navigation-style-rows' ) && false === strpos( $html, 'bc-navigation-columns-' ) );
    } );
    check( 'Navigation preferences accept the seven distinct card styles', function () {
        $styles = bcgov_clarity_navigation_card_styles();
        same( array_keys( $styles ), array( 'standard', 'plain', 'image', 'icons', 'rows', 'short', 'directory' ) );
        same( $styles['plain'], 'Plain cards' );
        same( $styles['image'], 'Image cards' );
        $id = post( array() );
        foreach ( array_keys( $styles ) as $style ) {
            same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_navigation_cards' => $style ) ) )->get_status(), 200 );
            same( bcgov_clarity_navigation_card_style( $id ), $style );
        }
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_navigation_cards' => 'panels' ) ) )->get_status(), 400 );
    } );
    check( 'Existing movable navigation becomes a guide and back without rewriting content or placement', function () {
        $content = '<!-- wp:paragraph --><p>Opening context</p><!-- /wp:paragraph --><!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /--><!-- wp:paragraph --><p>Closing context</p><!-- /wp:paragraph -->';
        $parent = post( array( 'post_status' => 'publish', 'post_content' => $content, 'meta_input' => array( '_wp_page_template' => 'bc-topic-landing', '_bc_navigation_cards' => 'image' ) ) );
        $first = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_title' => 'Chapter one', 'menu_order' => 0 ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_title' => 'Chapter two', 'menu_order' => 1 ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $first, 'post_title' => 'Nested chapter' ) );
        $nested = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_title' => 'Separate guide', 'menu_order' => 2, 'meta_input' => array( '_bc_guide_start' => true ) ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $nested, 'post_title' => 'Separate chapter' ) );
        $block = new \WP_Block( array( 'blockName' => 'bcgov-clarity/child-page-cards', 'attrs' => array() ), array( 'postId' => $parent, 'postType' => 'page' ) );
        foreach ( array( false, true, false ) as $guide ) {
            update_post_meta( $parent, '_bc_guide_start', $guide );
            unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
            $html = bcgov_clarity_render_child_page_cards( array(), '', $block );
            expect( false !== strpos( $html, $guide ? 'bc-navigation-style-rows' : 'bc-navigation-style-image' ) );
            same( false !== strpos( $html, 'bc-grandchild-links' ), ! $guide );
            if ( $guide ) {
                expect( strpos( $html, 'Chapter one' ) < strpos( $html, 'Nested chapter' ) );
                expect( strpos( $html, 'Nested chapter' ) < strpos( $html, 'Chapter two' ) );
                expect( false === strpos( $html, 'Separate guide' ) && false === strpos( $html, 'Separate chapter' ) );
            }
            same( get_post( $parent )->post_content, $content );
            same( get_post_meta( $parent, '_bc_navigation_cards', true ), 'image' );
        }
    } );
    check( 'Expanded icons preserve saved identifiers and provide visual and conceptual keywords', function () {
        $icons = bcgov_clarity_component_icons();
        same( count( $icons ), 89 );
        same( $icons['wallet']['name'], 'money-check-dollar' );
        foreach ( array( 'ministry', 'government', 'facility', 'business', 'organization' ) as $word ) expect( false !== strpos( $icons['building']['keywords'], $word ) );
        foreach ( array( 'wallet', 'payroll', 'cheque' ) as $word ) expect( false !== strpos( $icons['wallet']['keywords'], $word ) );
        foreach ( array( 'receipt' => 'reimbursement', 'hand-holding-heart' => 'caregiving', 'suitcase-rolling' => 'luggage', 'compass' => 'orientation', 'bus-simple' => 'commuting', 'gavel' => 'tribunal', 'signs-post' => 'referrals', 'wheelchair' => 'mobility', 'baby-carriage' => 'pram', 'business-time' => 'overtime' ) as $key => $word ) {
            expect( isset( $icons[ $key ] ), $key );
            expect( false !== strpos( $icons[ $key ]['keywords'], $word ), $key . ': ' . $word );
            expect( false !== strpos( bcgov_clarity_component_svg( $key ), 'data-fa-icon="' . $icons[ $key ]['name'] . '"' ) );
        }
        expect( isset( $icons['bank'], $icons['building'], $icons['remote-work'], $icons['family'], $icons['healthcare'] ) );
    } );
}

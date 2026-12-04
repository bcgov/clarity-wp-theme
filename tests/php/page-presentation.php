<?php
namespace ClarityThemeTests;

function page_presentation_checks() {
    check( 'Short introductions accept 300 Unicode characters and reject longer new text', function () {
        $text = str_repeat( 'é', 150 ) . str_repeat( '😀', 150 );
        $response = request( '/wp/v2/pages', array( 'title' => 'Introduction boundary', 'excerpt' => $text, 'status' => 'draft' ) );
        same( $response->get_status(), 201 );
        same( get_post( $response->get_data()['id'] )->post_excerpt, $text );
        $response = request( '/wp/v2/pages', array( 'title' => 'Too long', 'excerpt' => $text . 'x' ) );
        same( $response->get_status(), 400 );
        same( $response->get_data()['code'], 'bcgov_clarity_introduction_too_long' );
    } );
    check( 'Existing long introductions remain intact until changed, without silent truncation', function () {
        $legacy = str_repeat( 'Existing text. ', 30 );
        $id = post( array( 'post_excerpt' => $legacy ) );
        same( request( '/wp/v2/pages/' . $id, array( 'title' => 'Updated title', 'excerpt' => $legacy ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'title' => 'Another title' ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'excerpt' => $legacy . 'Changed.' ) )->get_status(), 400 );
        same( get_post( $id )->post_excerpt, $legacy );
        same( request( '/wp/v2/pages/' . $id, array( 'excerpt' => 'A short introduction.' ) )->get_status(), 200 );
        same( get_post( $id )->post_excerpt, 'A short introduction.' );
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
            same( false !== strpos( $html, 'data-fa-icon="heart"' ), in_array( $style, array( 'icons', 'panels', 'rows' ), true ) );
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

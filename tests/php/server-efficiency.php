<?php
/** Server-side work budgets and the navigation/content boundaries they preserve. */
namespace ClarityThemeTests;

function server_efficiency_checks( &$measurements ) {
    check( 'Guide metadata is batched while native page filters and nested-guide boundaries remain', function () use ( &$measurements ) {
        global $wpdb;
        $root = post( array( 'post_status' => 'publish' ) );
        $ids = array();
        for ( $i = 0; $i < 30; $i++ ) {
            $ids[] = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'menu_order' => $i ) );
        }
        update_post_meta( $ids[10], '_bc_guide_start', true );
        $nested = post( array( 'post_status' => 'publish', 'post_parent' => $ids[10] ) );
        foreach ( array_merge( $ids, array( $nested ) ) as $id ) { wp_cache_delete( $id, 'post_meta' ); }
        $selects = 0; $filtered = 0;
        $counter = function ( $sql ) use ( &$selects, $wpdb ) {
            if ( 0 === stripos( $sql, 'SELECT' ) && false !== strpos( $sql, $wpdb->postmeta ) ) { $selects++; }
            return $sql;
        };
        $filter = function ( $pages, $args ) use ( &$filtered, $root ) { if ( (int) $args['child_of'] === $root ) { $filtered++; } return $pages; };
        add_filter( 'query', $counter ); add_filter( 'get_pages', $filter, 10, 2 );
        try { $chapters = bcgov_clarity_layout_chapters( $root ); }
        finally { remove_filter( 'query', $counter ); remove_filter( 'get_pages', $filter, 10 ); }
        $expected = $ids; array_splice( $expected, 10, 1 );
        same( array_map( 'intval', wp_list_pluck( $chapters, 'ID' ) ), $expected );
        same( $filtered, 1 ); same( $selects, 1 );
        $measurements['guide metadata'] = array( 'chapters' => 31, 'metadata_selects' => $selects );
        // Metadata changes during the same request must take effect immediately.
        delete_post_meta( $ids[10], '_bc_guide_start' );
        expect( in_array( $nested, array_map( 'intval', wp_list_pluck( bcgov_clarity_layout_chapters( $root ), 'ID' ) ), true ) );
    } );

    check( 'Guide cards skip discarded child queries and retain native chapter order', function () {
        $root = post( array( 'post_status' => 'publish', 'meta_input' => array( '_bc_guide_start' => true ) ) );
        $first = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'post_title' => 'First guide chapter', 'menu_order' => 10 ) );
        $nested = post( array( 'post_status' => 'publish', 'post_parent' => $first, 'post_title' => 'Nested guide chapter' ) );
        $last = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'post_title' => 'Last guide chapter', 'menu_order' => 20 ) );
        $queries = 0;
        $counter = function ( $query ) use ( &$queries, $root ) { if ( (int) $query->get( 'post_parent' ) === $root ) { $queries++; } };
        add_action( 'pre_get_posts', $counter );
        try { $html = bcgov_clarity_render_child_page_cards( array( 'layout' => 'navigation' ), '', (object) array( 'context' => array( 'postId' => $root ) ) ); }
        finally { remove_action( 'pre_get_posts', $counter ); }
        same( $queries, 0 ); same( substr_count( $html, 'class="bc-topic-card bc-navigation-card"' ), 3 );
        expect( strpos( $html, 'First guide chapter' ) < strpos( $html, 'Nested guide chapter' ) );
        expect( strpos( $html, 'Nested guide chapter' ) < strpos( $html, 'Last guide chapter' ) );
        delete_post_meta( $root, '_bc_guide_start' );
        $ordinary = bcgov_clarity_render_child_page_cards( array( 'layout' => 'navigation' ), '', (object) array( 'context' => array( 'postId' => $root ) ) );
        same( substr_count( $ordinary, 'class="bc-topic-card bc-navigation-card"' ), 2 );
        expect( false !== strpos( $ordinary, 'bc-grandchild-links' ) );
    } );

    foreach ( array( 'synced', 'registered' ) as $kind ) {
        check( 'Repeated ' . $kind . ' sources reuse theme parsing and receive independent heading anchors', function () use ( $kind, &$measurements ) {
            $source = '<!-- wp:heading --><h2 class="wp-block-heading">Repeated source heading</h2><!-- /wp:heading -->';
            if ( 'synced' === $kind ) {
                $id = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => $source ) );
                $reference = '<!-- wp:block {"ref":' . $id . '} /-->';
            } else {
                register_block_pattern( 'clarity-tests/repeated-heading', array( 'title' => 'Repeated heading', 'content' => $source ) );
                $reference = '<!-- wp:pattern {"slug":"clarity-tests/repeated-heading"} /-->';
            }
            $native_lookup_parses = 0;
            if ( 'registered' === $kind ) {
                // Core applies block hooks when retrieving a registered pattern.
                Counting_Parser::$calls = 0;
                \WP_Block_Patterns_Registry::get_instance()->get_registered( 'clarity-tests/repeated-heading' );
                $native_lookup_parses = Counting_Parser::$calls;
            }
            Counting_Parser::$calls = 0;
            $prepared = bcgov_clarity_prepared_content( nested( str_repeat( $reference, 12 ), 3 ) );
            same( Counting_Parser::$calls, 2 + 12 * $native_lookup_parses ); same( count( $prepared['headings'] ), 12 );
            same( count( array_unique( wp_list_pluck( $prepared['headings'], 'id' ) ) ), 12 );
            $measurements[ 'repeated ' . $kind . ' source' ] = array( 'references' => 12, 'parser_calls' => Counting_Parser::$calls, 'native_lookup_parser_calls' => 12 * $native_lookup_parses );
        } );
    }

    check( 'Source reuse observes edits, publication changes and pattern replacements in the same request', function () {
        $first = '<!-- wp:paragraph --><p>First source</p><!-- /wp:paragraph -->';
        $second = '<!-- wp:paragraph --><p>Updated source</p><!-- /wp:paragraph -->';
        $id = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => $first ) );
        $input = parse_blocks( '<!-- wp:block {"ref":' . $id . '} /-->' );
        same( serialize_blocks( bcgov_clarity_expand_content_blocks( $input ) ), $first );
        wp_update_post( array( 'ID' => $id, 'post_content' => $second ) );
        same( serialize_blocks( bcgov_clarity_expand_content_blocks( $input ) ), $second );
        wp_update_post( array( 'ID' => $id, 'post_status' => 'draft' ) );
        same( bcgov_clarity_expand_content_blocks( $input ), array() );
        register_block_pattern( 'clarity-tests/replace-source', array( 'title' => 'Source', 'content' => $first ) );
        $input = parse_blocks( '<!-- wp:pattern {"slug":"clarity-tests/replace-source"} /-->' );
        same( serialize_blocks( bcgov_clarity_expand_content_blocks( $input ) ), $first );
        unregister_block_pattern( 'clarity-tests/replace-source' );
        register_block_pattern( 'clarity-tests/replace-source', array( 'title' => 'Source', 'content' => $second ) );
        same( serialize_blocks( bcgov_clarity_expand_content_blocks( $input ) ), $second );
    } );

    check( 'Source parsing reuse retains cycle guards, override boundaries and password protection', function () {
        $first = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish' ) );
        $second = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => '<!-- wp:block {"ref":' . $first . '} /--><!-- wp:paragraph --><p>Cycle text</p><!-- /wp:paragraph -->' ) );
        wp_update_post( array( 'ID' => $first, 'post_content' => '<!-- wp:block {"ref":' . $second . '} /-->' ) );
        $input = parse_blocks( str_repeat( '<!-- wp:block {"ref":' . $first . '} /-->', 4 ) );
        $expanded = bcgov_clarity_expand_content_blocks( $input );
        same( substr_count( serialize_blocks( $expanded ), 'Cycle text' ), 4 );
        $override = parse_blocks( '<!-- wp:block {"ref":' . $first . ',"content":{}} /-->' );
        same( bcgov_clarity_expand_content_blocks( $override ), $override );
        expect( bcgov_clarity_expand_content_blocks( $override, array(), 0, true )[0]['blockName'] === 'core/paragraph' );
        wp_update_post( array( 'ID' => $second, 'post_password' => 'protected' ) );
        same( bcgov_clarity_expand_content_blocks( $input ), array() );
    } );

    check( 'Deep mega menus check visibility once per descendant and preserve boundaries', function () use ( &$measurements ) {
        $root = post( array( 'post_status' => 'publish' ) ); $parent = $root; $ids = array(); $groups = array();
        for ( $i = 0; $i < 20; $i++ ) {
            $id = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_title' => 'Level ' . $i ) );
            $ids[] = $id; $groups[ $parent ][] = get_post( $id ); $parent = $id;
        }
        $reads = 0;
        $counter = function ( $value, $id, $key ) use ( &$reads ) { if ( '_bc_menu_visibility' === $key ) { $reads++; } return $value; };
        add_filter( 'get_post_metadata', $counter, 10, 3 );
        try { $nodes = bcgov_clarity_mega_nodes( $root, $groups ); }
        finally { remove_filter( 'get_post_metadata', $counter, 10 ); }
        expect( $reads <= 22, 'Repeated ancestor visibility reads: ' . $reads );
        $actual = array(); $cursor = $nodes;
        while ( $cursor ) { same( count( $cursor ), 1 ); $actual[] = $cursor[0]['id']; $cursor = $cursor[0]['children']; }
        same( $actual, $ids );
        $measurements['deep menu'] = array( 'pages' => 20, 'visibility_reads' => $reads );
        update_post_meta( $ids[5], '_bc_menu_visibility', 'page' );
        $cursor = bcgov_clarity_mega_nodes( $root, $groups );
        for ( $i = 0; $i < 5; $i++ ) { $cursor = $cursor[0]['children']; }
        same( $cursor[0]['id'], $ids[5] ); same( $cursor[0]['children'], array() );
        update_post_meta( $ids[5], '_bc_menu_visibility', 'hidden' );
        same( bcgov_clarity_mega_nodes( $ids[5], $groups ), array() );
        $sections = bcgov_clarity_mega_sections( array( 'sections' => array( array( 'rootId' => $ids[6], 'type' => 'tree' ) ) ) );
        same( $sections, array() );
    } );

    check( 'Home-page flattening retains page-only and hidden menu boundaries', function () {
        $home = post( array( 'post_status' => 'publish' ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $home ) );
        $groups = array( 0 => array( get_post( $home ) ), $home => array( get_post( $child ) ) );
        $previous = get_option( 'page_on_front' ); update_option( 'page_on_front', $home );
        try {
            same( wp_list_pluck( bcgov_clarity_mega_nodes( 0, $groups ), 'id' ), array( $child ) );
            foreach ( array( 'page', 'hidden' ) as $mode ) {
                update_post_meta( $home, '_bc_menu_visibility', $mode );
                same( bcgov_clarity_mega_nodes( 0, $groups ), array() );
            }
        } finally { update_option( 'page_on_front', $previous ); }
    } );

    check( 'Server block schemas skip unused icon options while the editor keeps the complete catalogue', function () {
        $builds = 0;
        $counter = function ( $translation, $text ) use ( &$builds ) { if ( 'status, information notice, about, details, note' === $text ) { $builds++; } return $translation; };
        add_filter( 'gettext_bcgov-clarity', $counter, 10, 2 );
        try { $lean = bcgov_clarity_template_blocks( false ); }
        finally { remove_filter( 'gettext_bcgov-clarity', $counter, 10 ); }
        same( $builds, 1 ); expect( ! isset( $lean['icon']['iconOptions'] ) );
        $full = bcgov_clarity_template_blocks(); $options = $full['icon']['iconOptions'];
        unset( $full['icon']['iconOptions'] ); same( $lean, $full );
        same( $options, bcgov_clarity_icon_options() );
        same( array_keys( bcgov_clarity_component_icons() ), $lean['icon']['attributes']['icon']['enum'] );
    } );
}

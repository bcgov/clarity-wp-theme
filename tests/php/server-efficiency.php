<?php
/** Server-side work budgets and the navigation/content boundaries they preserve. */
namespace ClarityThemeTests;

/** Run before the suite switches to its custom block parser. */
function article_reuse_checks( &$measurements ) {
    check( 'An unchanged article shares one parse between the heading index and body', function () use ( &$measurements ) {
        $heading = '<!-- wp:heading --><h2>Payment date</h2><!-- /wp:heading -->';
        $content = nested( str_repeat( $heading, 50 ), 2 );
        $before = did_filter( 'block_parser_class' );
        $index = bcgov_clarity_prepared_content( $content )['headings'];
        $body = bcgov_clarity_prepared_content( $content )['content'];
        $calls = did_filter( 'block_parser_class' ) - $before;
        same( $calls, 1 );
        same( count( array_unique( wp_list_pluck( $index, 'id' ) ) ), 50 );
        foreach ( $index as $item ) {
            same( substr_count( $body, 'id="' . $item['id'] . '"' ), 1 );
        }
        $measurements['article preparation'] = array( 'headings' => count( $index ), 'parser_calls' => $calls );

        $custom = function () { return __NAMESPACE__ . '\Counting_Parser'; };
        add_filter( 'block_parser_class', $custom );
        Counting_Parser::$calls = 0;
        try {
            same( bcgov_clarity_prepared_content( $content )['content'], $body );
            same( Counting_Parser::$calls, 1 );
        } finally { remove_filter( 'block_parser_class', $custom ); }
        $changed = str_replace( 'Payment date', 'Pay period', $content );
        same( bcgov_clarity_prepared_content( $changed )['headings'][0]['text'], 'Pay period' );
    } );

    check( 'Identical article markup sees new, replaced and unpublished shared sources', function () {
        $first = '<!-- wp:heading --><h2>Original</h2><!-- /wp:heading -->';
        $next = str_replace( 'Original', 'Replacement', $first );
        $id = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => $first ) );
        $synced = nested( '<!-- wp:block {"ref":' . $id . '} /-->', 2 );
        same( bcgov_clarity_prepared_content( $synced )['headings'][0]['text'], 'Original' );
        wp_update_post( array( 'ID' => $id, 'post_content' => $next ) );
        same( bcgov_clarity_prepared_content( $synced )['headings'][0]['text'], 'Replacement' );
        wp_update_post( array( 'ID' => $id, 'post_status' => 'draft' ) );
        same( bcgov_clarity_prepared_content( $synced )['headings'], array() );

        $slug = 'clarity-tests/article-heading';
        $pattern = nested( '<!-- wp:core/pattern {"slug":"' . $slug . '"} /-->', 2 );
        same( bcgov_clarity_prepared_content( $pattern )['headings'], array() );
        register_block_pattern( $slug, array( 'title' => 'Source', 'content' => $first ) );
        try {
            same( bcgov_clarity_prepared_content( $pattern )['headings'][0]['text'], 'Original' );
            unregister_block_pattern( $slug );
            register_block_pattern( $slug, array( 'title' => 'Source', 'content' => $next ) );
            same( bcgov_clarity_prepared_content( $pattern )['headings'][0]['text'], 'Replacement' );
        } finally { unregister_block_pattern( $slug ); }
    } );
}

function server_efficiency_checks( &$measurements ) {
    check( 'Menus, sections and guides share IDs without loading unrelated page bodies or metadata', function () use ( &$measurements ) {
        $root = post( array( 'post_status' => 'publish' ) );
        $chapter = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'menu_order' => 1 ) );
        $last = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'menu_order' => 2 ) );
        $third = post( array( 'post_status' => 'publish', 'post_parent' => $chapter ) );
        $fourth = post( array( 'post_status' => 'publish', 'post_parent' => $third ) );
        $other = post( array( 'post_status' => 'publish' ) );
        $outside = post( array( 'post_status' => 'publish', 'post_parent' => $other ) );
        $indexes = 0;
        $counter = function ( $query ) use ( &$indexes ) {
            if ( 'id=>parent' === $query->get( 'fields' ) && 'page' === $query->get( 'post_type' ) ) { $indexes++; }
        };
        wp_cache_delete( $fourth, 'posts' );
        wp_cache_delete( $fourth, 'post_meta' );
        add_action( 'pre_get_posts', $counter );
        try {
            $global = wp_list_pluck( bcgov_clarity_mega_pages(), 'ID' );
            expect( in_array( $third, $global, true ) && ! in_array( $fourth, $global, true ) );
            same( wp_cache_get( $fourth, 'posts' ), false );
            same( wp_cache_get( $fourth, 'post_meta' ), false );
            wp_cache_delete( $outside, 'posts' );
            $expected = array( $chapter, $third, $fourth, $last );
            same( wp_list_pluck( bcgov_clarity_section_pages( $root ), 'ID' ), $expected );
            same( wp_list_pluck( bcgov_clarity_layout_chapters( $root ), 'ID' ), $expected );
            same( wp_cache_get( $outside, 'posts' ), false );
            $custom = bcgov_clarity_mega_sections( array( 'sections' => array( array( 'rootId' => $root ) ) ) );
            same( $custom[0]['children'][0]['children'][0]['children'][0]['id'], $fourth );
            same( $indexes, 1 );
            $measurements['shared hierarchy'] = array( 'index_reads' => $indexes );
        } finally { remove_action( 'pre_get_posts', $counter ); }
    } );

    check( 'Menu and sidebar refresh after moving, hiding and unpublishing a page in one request', function () {
        $root = post( array( 'post_status' => 'publish' ) );
        $current = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'meta_input' => array( '_bc_navigation_panels' => 'both' ) ) );
        $other = post( array( 'post_status' => 'publish' ) );
        $child = post( array( 'post_status' => 'publish', 'post_title' => 'Transferred page', 'post_parent' => $other ) );
        $menu = function () use ( $root ) {
            $tree = bcgov_clarity_mega_sections( array( 'sections' => array( array( 'rootId' => $root ) ) ) );
            return wp_list_pluck( $tree[0]['children'], 'id' );
        };
        $sidebar = function () use ( $current ) {
            return bcgov_clarity_reading_data( get_post( $current ), 'topic' )['section'];
        };
        same( $menu(), array( $current ) );
        expect( false === strpos( $sidebar(), 'Transferred page' ) );
        wp_update_post( array( 'ID' => $child, 'post_parent' => $root, 'menu_order' => 2 ) );
        same( $menu(), array( $current, $child ) );
        expect( false !== strpos( $sidebar(), 'Transferred page' ) );
        update_post_meta( $child, '_bc_menu_visibility', 'hidden' );
        same( $menu(), array( $current ) );
        expect( false !== strpos( $sidebar(), 'Transferred page' ) );
        delete_post_meta( $child, '_bc_menu_visibility' );
        same( $menu(), array( $current, $child ) );
        wp_update_post( array( 'ID' => $child, 'post_status' => 'draft' ) );
        same( $menu(), array( $current ) );
        expect( false === strpos( $sidebar(), 'Transferred page' ) );
    } );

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
        same( $queries, 0 ); same( substr_count( $html, 'class="bc-topic-card bc-navigation-card' ), 3 );
        expect( strpos( $html, 'First guide chapter' ) < strpos( $html, 'Nested guide chapter' ) );
        expect( strpos( $html, 'Nested guide chapter' ) < strpos( $html, 'Last guide chapter' ) );
        delete_post_meta( $root, '_bc_guide_start' );
        $ordinary = bcgov_clarity_render_child_page_cards( array( 'layout' => 'navigation' ), '', (object) array( 'context' => array( 'postId' => $root ) ) );
        same( substr_count( $ordinary, 'class="bc-topic-card bc-navigation-card' ), 2 );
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
        expect( $reads <= 5, 'Repeated ancestor visibility reads: ' . $reads );
        $actual = array(); $cursor = $nodes;
        while ( $cursor ) { same( count( $cursor ), 1 ); $actual[] = $cursor[0]['id']; $cursor = $cursor[0]['children']; }
        same( $actual, array_slice( $ids, 0, 3 ) );
        $measurements['deep menu'] = array( 'pages' => 20, 'visibility_reads' => $reads );
        update_post_meta( $ids[1], '_bc_menu_visibility', 'page' );
        $cursor = bcgov_clarity_mega_nodes( $root, $groups );
        $cursor = $cursor[0]['children'];
        same( $cursor[0]['id'], $ids[1] ); same( $cursor[0]['children'], array() );
        update_post_meta( $ids[1], '_bc_menu_visibility', 'hidden' );
        same( bcgov_clarity_mega_nodes( $ids[1], $groups ), array() );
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

    check( 'Page index and section preferences work independently', function () {
        $parent = post( array( 'post_status' => 'publish' ) );
        $text = '<!-- wp:heading --><h2>One</h2><!-- /wp:heading --><!-- wp:heading --><h2>Two</h2><!-- /wp:heading -->';
        foreach ( array( 'both', 'page', 'section', 'none' ) as $mode ) {
            $id = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_content' => $text ) );
            update_post_meta( $id, '_bc_navigation_panels', $mode );
            $data = bcgov_clarity_reading_data( get_post( $id ), 'topic' );
            same( count( $data['headings'] ), in_array( $mode, array( 'both', 'page' ), true ) ? 2 : 0 );
            same( '' !== $data['section'], in_array( $mode, array( 'both', 'section' ), true ) );
        }
    } );

    check( 'Guide menu and adjacent links share one walk in either order and respect edits', function () use ( &$measurements ) {
        $root = post( array( 'post_status' => 'publish', 'post_title' => 'Overview', 'meta_input' => array( '_bc_guide_start' => true ) ) );
        $first = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'post_title' => 'Start', 'menu_order' => 10 ) );
        $last = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'post_title' => 'Finish', 'menu_order' => 20 ) );
        $walks = 0;
        $counter = function ( $pages, $args ) use ( &$walks, $root ) {
            if ( (int) $args['child_of'] === $root ) { $walks++; }
            return $pages;
        };
        $links = function ( $id ) {
            return bcgov_clarity_render_guide_navigation( array( 'layout' => 'topic' ), '', (object) array( 'context' => array( 'postId' => $id ) ) );
        };
        add_filter( 'get_pages', $counter, 10, 2 );
        try {
            $data = bcgov_clarity_reading_data( get_post( $first ), 'topic' );
            same( $data['position'], 1 ); same( $data['count'], 2 );
            $html = $links( $first );
            expect( false !== strpos( $html, 'Overview' ) && false !== strpos( $html, 'Finish' ) );
            same( $walks, 1 );
            $measurements['chapter menu and adjacent links'] = array( 'walks' => $walks );
            $html = $links( $last );
            expect( false !== strpos( $html, 'Start' ) && false === strpos( $html, 'rel="next"' ) );
            $data = bcgov_clarity_reading_data( get_post( $last ), 'topic' );
            same( $data['position'], 2 ); same( $walks, 2 );
            update_post_meta( $first, '_bc_guide_start', true );
            expect( false !== strpos( $links( $last ), 'Overview' ) );
            delete_post_meta( $first, '_bc_guide_start' );
            expect( false !== strpos( $links( $last ), 'Start' ) );
            wp_update_post( array( 'ID' => $first, 'menu_order' => 30 ) );
            expect( false !== strpos( $links( $last ), 'rel="next"' ) );
        } finally { remove_filter( 'get_pages', $counter, 10 ); }
    } );

    check( 'Separate sections skip duplicate link work only at the first visible level', function () use ( &$measurements ) {
        $home = post( array( 'post_status' => 'publish' ) );
        $root = post( array( 'post_status' => 'publish', 'post_parent' => $home ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $root ) );
        $other = post( array( 'post_status' => 'publish' ) );
        $nested = post( array( 'post_status' => 'publish', 'post_parent' => $other ) );
        $calls = 0;
        $counter = function ( $url, $id ) use ( &$calls, $root, $child ) {
            if ( $id === $root || $id === $child ) { $calls++; }
            return $url;
        };
        $old_home = get_option( 'page_on_front' );
        update_option( 'page_on_front', $home );
        add_filter( 'page_link', $counter, 10, 2 );
        try {
            $sections = bcgov_clarity_mega_sections( array( 'sections' => array(
                array( 'rootId' => 0 ), array( 'rootId' => $root ), array( 'rootId' => $nested ),
            ) ) );
            same( $calls, 2 );
            $measurements['separate section'] = array( 'pages' => 2, 'page_links' => $calls );
            same( wp_list_pluck( $sections, 'id' ), array( 0, $root, $nested ) );
            $topics = array_column( $sections[0]['children'], null, 'id' );
            expect( ! isset( $topics[ $root ] ) );
            same( wp_list_pluck( $topics[ $other ]['children'], 'id' ), array( $nested ) );
            same( wp_list_pluck( $sections[1]['children'], 'id' ), array( $child ) );
        } finally {
            remove_filter( 'page_link', $counter, 10 );
            update_option( 'page_on_front', $old_home );
        }
    } );

    check( 'Direct menu links skip hierarchy retrieval and only branches prepare introductions', function () use ( &$measurements ) {
        $root = post( array( 'post_status' => 'publish', 'post_excerpt' => 'About programs' ) );
        $parent = post( array( 'post_status' => 'publish', 'post_parent' => $root, 'post_excerpt' => 'About services' ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_excerpt' => 'About eligibility' ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $child, 'post_excerpt' => 'Unused introduction' ) );
        $loads = 0; $summaries = array();
        $counter = function ( $pages ) use ( &$loads ) { $loads++; return $pages; };
        $trim = function ( $text ) use ( &$summaries ) { $summaries[] = $text; return $text; };
        $link = array( 'type' => 'link', 'label' => 'Contact', 'url' => '/contact/' );
        add_filter( 'get_pages', $counter ); add_filter( 'wp_trim_words', $trim );
        try {
            $direct = bcgov_clarity_mega_sections( array( 'sections' => array( $link ) ) );
            same( $direct[0]['url'], '/contact/' ); same( $loads, 0 );
            $measurements['direct menu'] = array( 'hierarchy_requests' => $loads );
            $mixed = bcgov_clarity_mega_sections( array( 'sections' => array( $link, array( 'rootId' => $root ) ) ) );
            same( $loads, 1 ); same( $mixed[0], $direct[0] );
            $branch = $mixed[1]['children'][0];
            same( $branch['summary'], 'About services' );
            same( $branch['children'][0]['summary'], 'About eligibility' );
            same( $branch['children'][0]['children'][0]['summary'], '' );
            expect( ! in_array( 'Unused introduction', $summaries, true ) );
        } finally { remove_filter( 'get_pages', $counter ); remove_filter( 'wp_trim_words', $trim ); }
    } );

    check( 'Server block schemas skip unused icon options while the editor keeps the complete catalogue', function () {
        $builds = 0;
        $counter = function ( $translation, $text ) use ( &$builds ) { if ( 'status, information notice, about, details, note' === $text ) { $builds++; } return $translation; };
        add_filter( 'gettext_bcgov-clarity', $counter, 10, 2 );
        try {
            $lean = bcgov_clarity_template_blocks( false );
            expect( false !== strpos( bcgov_clarity_component_svg( 'document' ), 'data-fa-icon="file-lines"' ) );
        }
        finally { remove_filter( 'gettext_bcgov-clarity', $counter, 10 ); }
        same( $builds, 0 ); expect( ! isset( $lean['icon']['iconOptions'] ) );
        $full = bcgov_clarity_template_blocks(); $options = $full['icon']['iconOptions'];
        unset( $full['icon']['iconOptions'] ); same( $lean, $full );
        same( $options, bcgov_clarity_icon_options() );
        $ids = $lean['icon']['attributes']['icon']['enum'];
        $translated = array_keys( bcgov_clarity_component_icons() );
        sort( $ids ); sort( $translated ); same( $ids, $translated );
        foreach ( $options as $option ) {
            same( $option['name'], bcgov_clarity_icon_names()[ $option['value'] ] );
        }
    } );
}

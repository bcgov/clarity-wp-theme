<?php
/** Runs only inside the disposable installation created by tests/run.mjs. */
namespace ClarityThemeTests;

require '/wordpress/wp-load.php';
require __DIR__ . '/support.php';

function run() {
    wp_set_current_user( 1 );
    $GLOBALS['clarity_test_results'] = array();
    $theme = get_template_directory();
    require __DIR__ . '/page-presentation.php';
    page_presentation_checks();

    check( 'All theme and test PHP files parse in this runtime', function () use ( $theme ) {
        $files = new \RecursiveCallbackFilterIterator( new \RecursiveDirectoryIterator( $theme, \FilesystemIterator::SKIP_DOTS ), function ( $file ) {
            return ! $file->isDir() || ! in_array( $file->getFilename(), array( 'node_modules', 'test-results', '.git' ), true );
        } );
        $iterator = new \RecursiveIteratorIterator( $files );
        $count = 0;
        foreach ( $iterator as $file ) {
            $relative = substr( $file->getPathname(), strlen( $theme ) + 1 );
            if ( preg_match( '#^(?:node_modules|test-results|\.git)/#', $relative ) || 'php' !== $file->getExtension() ) { continue; }
            token_get_all( file_get_contents( $file->getPathname() ), TOKEN_PARSE );
            $count++;
        }
        expect( $count > 0, 'No PHP files found' );
    } );

    $good = table();
    $bad = table( '' );
    $missing_title = array( 'Enter a table title in the Table headings panel.' );
    $cases = array(
        'Ordinary content has no table errors' => array( '<!-- wp:paragraph --><p>Text</p><!-- /wp:paragraph -->', array() ),
        'A valid managed table has no errors' => array( $good, array() ),
        'Missing table title is rejected' => array( $bad, $missing_title ),
        'Merged cells are rejected' => array( str_replace( '<td>', '<td colspan="2">', $good ), array( 'Use a simple table without merged cells or nested tables.' ) ),
        'Empty column heading is rejected' => array( str_replace( '>Heading</th>', '></th>', $good ), array( 'Give each column a heading.' ) ),
        'Missing column scopes are rejected' => array( str_replace( ' scope="col"', '', $good ), array( 'Use column heading cells for every cell in the heading row.' ) ),
        'Missing heading row is rejected' => array( str_replace( '<thead><tr><th scope="col">Heading</th></tr></thead>', '', $good ), array( 'Add one column-heading row. Existing data will stay in place.' ) ),
        'Uneven table row is rejected' => array( str_replace( '<td>Value</td>', '<td>Value</td><td>Extra</td>', $good ), array( 'Give every row the same number of cells as the heading row.' ) ),
    );
    foreach ( array( 0, 1, 6, 20, 28 ) as $depth ) {
        $cases[ 'Nested table at depth ' . $depth . ' retains its title check' ] = array( nested( $bad, $depth ), $missing_title );
    }
    foreach ( $cases as $name => $fixture ) {
        check( $name, function () use ( $fixture ) { same( bcgov_clarity_validate_data_tables( $fixture[0] ), $fixture[1] ); } );
    }

    check( 'Large table validation still checks late spans, row headings and footer widths', function () {
        $head = '<thead><tr><th scope="col">Name</th><th scope="col">Value</th></tr></thead>';
        $body = str_repeat( '<tr><td>Item</td><td>Value</td></tr>', 500 );
        $html = '<!-- wp:table {"className":"bc-data-table"} --><figure class="wp-block-table bc-data-table"><table>' . $head . '<tbody>' . $body . '</tbody><tfoot><tr><td>Total</td><td>500</td></tr></tfoot></table><figcaption>Items</figcaption></figure><!-- /wp:table -->';
        same( bcgov_clarity_validate_data_tables( $html ), array() );
        $merged = str_replace( '<td>500</td>', '<td ROWSPAN="2">500</td>', $html );
        same( bcgov_clarity_validate_data_tables( $merged ), array( 'Use a simple table without merged cells or nested tables.' ) );
        $uneven = str_replace( '<td>500</td>', '', $html );
        same( bcgov_clarity_validate_data_tables( $uneven ), array( 'Give every row the same number of cells as the heading row.' ) );
        $row_headings = str_replace( '"className":"bc-data-table"', '"className":"bc-data-table bc-data-table-row-headers"', $html );
        expect( in_array( 'Give each row a row heading.', bcgov_clarity_validate_data_tables( $row_headings ), true ) );
    } );

    check( 'Only table candidates require native validation parsing', function () use ( $bad, $missing_title ) {
        $body = nested( str_repeat( '<!-- wp:paragraph --><p>Text</p><!-- /wp:paragraph -->', 180 ), 5 );
        $before = did_filter( 'block_parser_class' );
        same( bcgov_clarity_validate_data_tables( $body ), array() );
        same( did_filter( 'block_parser_class' ), $before );
        same( bcgov_clarity_validate_data_tables( str_replace( 'wp:table', 'wp:core/table', $bad ) ), $missing_title );
        $filter = function ( $parser ) { return $parser; };
        add_filter( 'block_parser_class', $filter );
        try {
            $before = did_filter( 'block_parser_class' );
            same( bcgov_clarity_validate_data_tables( $body ), array() );
            same( did_filter( 'block_parser_class' ), $before + 1 );
        } finally { remove_filter( 'block_parser_class', $filter ); }
    } );

    $shared = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => nested( $bad, 5 ) ) );
    $reference = '<!-- wp:block {"ref":' . $shared . '} /-->';
    check( 'Repeated synced references retain one validation message', function () use ( $reference, $missing_title ) {
        same( bcgov_clarity_validate_data_tables( str_repeat( $reference, 12 ) ), $missing_title );
    } );
    check( 'Synced reference cycles terminate and retain errors', function () use ( $bad, $missing_title ) {
        $first = post( array( 'post_type' => 'wp_block' ) );
        $second = post( array( 'post_type' => 'wp_block', 'post_content' => '<!-- wp:block {"ref":' . $first . '} /-->' . $bad ) );
        wp_update_post( array( 'ID' => $first, 'post_content' => '<!-- wp:block {"ref":' . $second . '} /-->' ) );
        same( bcgov_clarity_validate_data_tables( '<!-- wp:block {"ref":' . $first . '} /-->' ), $missing_title );
    } );
    register_block_pattern( 'clarity-tests/table', array( 'title' => 'Table fixture', 'content' => nested( $bad, 3 ) ) );
    register_block_pattern( 'clarity-tests/cycle-a', array( 'title' => 'Cycle A', 'content' => '<!-- wp:pattern {"slug":"clarity-tests/cycle-b"} /-->' ) );
    register_block_pattern( 'clarity-tests/cycle-b', array( 'title' => 'Cycle B', 'content' => '<!-- wp:pattern {"slug":"clarity-tests/cycle-a"} /-->' . $bad ) );
    foreach ( array( 'table', 'cycle-a' ) as $slug ) {
        check( 'Registered pattern ' . $slug . ' retains validation', function () use ( $slug, $missing_title ) {
            same( bcgov_clarity_validate_data_tables( '<!-- wp:pattern {"slug":"clarity-tests/' . $slug . '"} /-->' ), $missing_title );
        } );
    }
    check( 'Missing references do not prevent saving unrelated content', function () {
        same( bcgov_clarity_validate_data_tables( '<!-- wp:block {"ref":999999} /--><!-- wp:pattern {"slug":"clarity-tests/missing"} /-->' ), array() );
    } );
    check( 'Current block identifiers retain table validation', function () use ( $bad, $missing_title ) {
        $content = '<!-- wp:bcgov-clarity/icon {"icon":"contact"} /--><p>Read about benefits and leave.</p>' . $bad;
        same( bcgov_clarity_validate_data_tables( $content ), $missing_title );
    } );

    require __DIR__ . '/server-efficiency.php';
    $measurements = array();
    article_reuse_checks( $measurements );
    add_filter( 'block_parser_class', function () { return __NAMESPACE__ . '\\Counting_Parser'; } );
    $plain = str_repeat( '<!-- wp:paragraph --><p>Ordinary content.</p><!-- /wp:paragraph -->', 180 );
    foreach ( array(
        'nested ordinary content' => array( nested( $plain, 20 ), 1 ),
        'nested managed table' => array( nested( $bad . $plain, 20 ), 1 ),
        'repeated shared content' => array( str_repeat( $reference, 12 ), 2 ),
    ) as $name => $fixture ) {
        check( 'Parsing budget: ' . $name, function () use ( $fixture, $name, &$measurements ) {
            $times = array();
            for ( $i = 0; $i < 5; $i++ ) {
                Counting_Parser::$calls = 0;
                $start = microtime( true );
                bcgov_clarity_validate_data_tables( $fixture[0] );
                $times[] = ( microtime( true ) - $start ) * 1000;
                expect( Counting_Parser::$calls <= $fixture[1], 'Parser budget exceeded: ' . Counting_Parser::$calls );
            }
            sort( $times );
            $measurements[ $name ] = array( 'parser_calls' => Counting_Parser::$calls, 'median_ms' => $times[2] );
        } );
    }

    check( 'Draft saves allow incomplete tables; publication requires valid tables', function () use ( $good, $bad ) {
        $id = post( array( 'post_content' => $bad ) );
        same( request( '/wp/v2/pages/' . $id, array( 'status' => 'publish' ) )->get_status(), 422 );
        same( get_post_status( $id ), 'draft' );
        same( request( '/wp/v2/pages/' . $id, array( 'content' => $bad ) )->get_status(), 200 );
        same( request( '/wp/v2/pages/' . $id, array( 'content' => $good, 'status' => 'publish' ) )->get_status(), 200 );
        same( get_post_status( $id ), 'publish' );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_page_icon' => 'contact' ) ) )->get_status(), 200 );
        same( get_post_field( 'post_content', $id ), $good );
        same( get_post_meta( $id, '_bc_page_icon', true ), 'contact' );
    } );

    $editor_id = wp_insert_user( array( 'user_login' => 'test-editor', 'user_pass' => 'disposable-local-test', 'role' => 'editor' ) );
    expect( ! is_wp_error( $editor_id ), 'Editor fixture failed' );
    check( 'Editors can save audience assignments and menu visibility; vocabulary management remains admin-only', function () use ( $editor_id ) {
        wp_set_current_user( 1 );
        $term_response = request( '/wp/v2/bc_audience', array( 'name' => 'Everyone' ) );
        same( $term_response->get_status(), 201 );
        $term = $term_response->get_data();
        $id = post( array() );
        wp_set_current_user( $editor_id );
        $response = request( '/wp/v2/pages/' . $id, array( 'bc_audience' => array( $term['id'] ), 'meta' => array( '_bc_menu_visibility' => 'hidden' ) ) );
        same( $response->get_status(), 200 );
        same( get_post_meta( $id, '_bc_menu_visibility', true ), 'hidden' );
        same( array_map( 'intval', wp_get_object_terms( $id, 'bc_audience', array( 'fields' => 'ids' ) ) ), array( $term['id'] ) );
        same( request( '/wp/v2/bc_audience', array( 'name' => 'Invented audience' ) )->get_status(), 403 );
        wp_set_current_user( 1 );
        expect( current_user_can( get_taxonomy( 'bc_audience' )->cap->manage_terms ) );
    } );
    wp_set_current_user( 1 );

    check( 'Block access preserves content blocks and restricts technical blocks to administrators', function () use ( $editor_id ) {
        $context = new \WP_Block_Editor_Context( array( 'post' => get_post( post( array() ) ) ) );
        wp_set_current_user( $editor_id );
        $allowed = apply_filters( 'allowed_block_types_all', true, $context );
        expect( in_array( 'bcgov-clarity/steps', $allowed, true ) && in_array( 'core/paragraph', $allowed, true ) );
        expect( ! in_array( 'core/html', $allowed, true ) && ! in_array( 'bcgov-clarity/page-title', $allowed, true ) );
        wp_set_current_user( 1 );
        expect( in_array( 'core/html', apply_filters( 'allowed_block_types_all', true, $context ), true ) );
        same( apply_filters( 'allowed_block_types_all', false, $context ), false );
    } );
    wp_set_current_user( 1 );

    check( 'Navigation cards retain removal protection and restrict unlocking to theme administrators', function () use ( $editor_id ) {
        $context = new \WP_Block_Editor_Context( array( 'post' => get_post( post( array() ) ) ) );
        foreach ( array( $editor_id => false, 1 => true ) as $user => $unlock ) {
            wp_set_current_user( $user );
            $settings = bcgov_clarity_template_blocks()['child-page-cards'];
            same( $settings['supports']['lock'], $unlock );
            same( $settings['supports']['multiple'], false );
            same( $settings['attributes']['lock']['default'], array( 'remove' => true ) );
            expect( in_array( 'bcgov-clarity/child-page-cards', apply_filters( 'allowed_block_types_all', true, $context ), true ) );
            same( apply_filters( 'allowed_block_types_all', array( 'core/paragraph' ), $context ), array( 'core/paragraph' ) );
        }
        wp_set_current_user( 1 );
    } );
    check( 'Explicit navigation placement suppresses template cards in either template order', function () {
        $parent = post( array( 'post_status' => 'publish', 'meta_input' => array( '_wp_page_template' => 'bc-topic-landing' ) ) );
        $child = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'post_title' => 'Destination', 'post_excerpt' => 'Destination introduction' ) );
        $before = '<!-- wp:paragraph --><p>Opening context</p><!-- /wp:paragraph -->';
        $after = '<!-- wp:paragraph --><p>Supporting context</p><!-- /wp:paragraph -->';
        $cards = '<!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /-->';
        $content = $before . nested( $cards, 2 ) . $after;
        wp_update_post( array( 'ID' => $parent, 'post_content' => $content ) );
        $context = array( 'postId' => $parent, 'postType' => 'page' );
        $fallback = parse_blocks( '<!-- wp:bcgov-clarity/child-page-cards {"automatic":true,"layout":"navigation"} /-->' )[0];
        $body = parse_blocks( '<!-- wp:post-content /-->' )[0];
        $old_post = $GLOBALS['post'] ?? null;
        $GLOBALS['post'] = get_post( $parent );
        setup_postdata( $GLOBALS['post'] );
        try {
            foreach ( array( array( $fallback, $body ), array( $body, $fallback ) ) as $sequence ) {
                unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
                $html = '';
                foreach ( $sequence as $item ) { $html .= ( new \WP_Block( $item, $context ) )->render(); }
                expect( 1 === substr_count( $html, 'class="bc-topic-card bc-navigation-card' ), 'Card count mismatch: ' . $html );
                expect( strpos( $html, 'Opening context' ) < strpos( $html, 'Destination introduction' ) );
                expect( strpos( $html, 'Destination introduction' ) < strpos( $html, 'Supporting context' ) );
                expect( false !== strpos( $html, esc_url( get_permalink( $child ) ) ) );
            }
            // Removing the content block restores automatic navigation without changing the page body.
            wp_update_post( array( 'ID' => $parent, 'post_content' => $before . $after ) );
            unset( $GLOBALS['bcgov_clarity_automatic_cards'][ $parent ] );
            $html = ( new \WP_Block( $fallback, $context ) )->render();
            expect( 1 === substr_count( $html, 'class="bc-topic-card bc-navigation-card' ), 'Card count mismatch: ' . $html );
        } finally { $GLOBALS['post'] = $old_post; if ( $old_post ) { setup_postdata( $old_post ); } }
    } );
    check( 'Navigation preview links are inactive while published cards keep their destinations', function () {
        $parent = post( array( 'post_status' => 'publish', 'meta_input' => array( '_wp_page_template' => 'bc-topic-landing' ) ) );
        $fixtures = array(
            array( 'Change benefits after a life event', 'Certain life events allow you to make changes to your benefits outside the annual open enrolment period.' ),
            array( 'Long reference page', 'This is the page introduction.' ),
            array( 'Short page', 'A short summary.' ),
            array( 'Guide page', 'This is the guide introduction.' ),
        );
        foreach ( $fixtures as $index => $item ) {
            $child = post( array( 'post_status' => 'publish', 'post_parent' => $parent, 'menu_order' => $index, 'post_title' => $item[0], 'post_excerpt' => $item[1] ) );
        }
        post( array( 'post_status' => 'publish', 'post_parent' => $child, 'post_title' => 'First chapter' ) );
        post( array( 'post_status' => 'publish', 'post_parent' => $child, 'post_title' => 'Another chapter' ) );
        $parsed = parse_blocks( '<!-- wp:bcgov-clarity/child-page-cards {"editorPreview":true} /-->' )[0];
        $html = ( new \WP_Block( $parsed, array( 'postId' => $parent, 'postType' => 'page' ) ) )->render();
        expect( false !== strpos( $html, 'href=' ), 'A preview flag disabled published links outside an editor request' );
        $preview = bcgov_clarity_navigation_cards_preview( $html );
        $processor = new \WP_HTML_Tag_Processor( $preview );
        $count = 0;
        while ( $processor->next_tag( 'A' ) ) {
            same( $processor->get_attribute( 'href' ), null );
            same( $processor->get_attribute( 'tabindex' ), null );
            same( $processor->get_attribute( 'aria-disabled' ), 'true' );
            same( $processor->get_attribute( 'role' ), 'link' );
            $count++;
        }
        same( $count, 6 );
        same( substr_count( $html, '<a ' ), $count );
        foreach ( $fixtures as $item ) { expect( false !== strpos( $preview, $item[0] ) ); }
        file_put_contents( '/test-results/navigation-cards.json', wp_json_encode( array( 'published' => $html, 'preview' => $preview ) ) );
    } );

    check( 'Navigation placement recognizes synced blocks and preserves guide-only boundaries', function () {
        $cards = '<!-- wp:bcgov-clarity/child-page-cards /-->';
        $shared = post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_content' => nested( $cards, 2 ) ) );
        $blocks = bcgov_clarity_expand_content_blocks( parse_blocks( '<!-- wp:block {"ref":' . $shared . '} /-->' ) );
        expect( bcgov_clarity_content_has_navigation_cards( $blocks, 'navigation' ) );
        expect( bcgov_clarity_content_has_navigation_cards( $blocks, 'guide' ) );
        $overridden = parse_blocks( '<!-- wp:block {"ref":' . $shared . ',"content":{}} /-->' );
        expect( bcgov_clarity_content_has_navigation_cards( bcgov_clarity_expand_content_blocks( $overridden, array(), 0, true ), 'navigation' ) );
        same( bcgov_clarity_expand_content_blocks( $overridden )[0]['blockName'], 'core/block' );
        $guide_only = parse_blocks( '<!-- wp:bcgov-clarity/child-page-cards {"guideOnly":true} /-->' );
        expect( ! bcgov_clarity_content_has_navigation_cards( $guide_only, 'navigation' ) );
        expect( bcgov_clarity_content_has_navigation_cards( $guide_only, 'guide' ) );
        expect( ! bcgov_clarity_content_has_navigation_cards( parse_blocks( '<!-- wp:bcgov-clarity/child-page-cards {"automatic":true} /-->' ), 'navigation' ) );
    } );

    check( 'Parent changes reject self, descendant and unavailable destinations', function () {
        $root = post( array() );
        $child = post( array( 'post_parent' => $root ) );
        foreach ( array( $root, $child, 999999 ) as $parent ) {
            same( request( '/wp/v2/pages/' . $root, array( 'parent' => $parent ) )->get_status(), 400 );
        }
        same( (int) get_post( $root )->post_parent, 0 );
    } );
    require __DIR__ . '/page-order.php';
    check( 'Placement saves change sibling order and release the parent lock', function () {
        $parent = post( array() );
        $first = post( array( 'post_parent' => $parent, 'menu_order' => 1024 ) );
        $second = post( array( 'post_parent' => $parent, 'menu_order' => 2048 ) );
        $last = post( array( 'post_parent' => $parent, 'menu_order' => 3072 ) );
        same( request( '/wp/v2/pages/' . $last, array( 'parent' => $parent, 'bcgov_clarity_position' => array( 'parent' => $parent, 'after' => $first ) ) )->get_status(), 200 );
        $ids = get_posts( array( 'post_type' => 'page', 'post_parent' => $parent, 'post_status' => 'draft', 'orderby' => array( 'menu_order' => 'ASC', 'title' => 'ASC', 'ID' => 'ASC' ), 'fields' => 'ids', 'posts_per_page' => -1 ) );
        same( array_map( 'intval', $ids ), array( $first, $last, $second ) );
        same( get_option( 'bcgov_clarity_order_lock_' . $parent, false ), false );
        expect( empty( $GLOBALS['bcgov_clarity_order_plans'] ) );
    } );
    check( 'Busy sibling ordering returns a conflict without moving the page', function () {
        $parent = post( array() );
        $id = post( array() );
        $locks = bcgov_clarity_order_acquire( array( $parent ) );
        expect( ! is_wp_error( $locks ) );
        try {
            same( request( '/wp/v2/pages/' . $id, array( 'parent' => $parent ) )->get_status(), 409 );
            same( (int) get_post( $id )->post_parent, 0 );
        } finally { bcgov_clarity_order_release( $locks ); }
    } );
    check( 'Anonymous requests cannot change page metadata', function () {
        $id = post( array() );
        wp_set_current_user( 0 );
        same( request( '/wp/v2/pages/' . $id, array( 'meta' => array( '_bc_page_icon' => 'contact' ) ) )->get_status(), 401 );
        wp_set_current_user( 1 );
    } );

    server_efficiency_checks( $measurements );

    $registry = \WP_Block_Patterns_Registry::get_instance();
    $patterns = array_values( array_filter( $registry->get_all_registered(), function ( $pattern ) { return 0 === strpos( $pattern['name'], 'bcgov-clarity/' ); } ) );
    check( 'Only the active Navigation starter is hidden; migration endpoints are absent', function () use ( $patterns ) {
        $hidden = array_values( array_filter( $patterns, function ( $pattern ) { return false === ( $pattern['inserter'] ?? true ); } ) );
        same( wp_list_pluck( $hidden, 'name' ), array( 'bcgov-clarity/page-topic' ) );
        same( has_action( 'wp_ajax_bcgov_clarity_identifiers' ), false );
        same( has_action( 'admin_post_bcgov_clarity_template_update' ), false );
        same( get_block_template( get_stylesheet() . '//bc-detail-content', 'wp_template' ), null );
    } );
    check( 'Common patterns retain their purpose categories', function () use ( $patterns ) {
        $expected = array( 'outlined-text-card', 'icon-information-list', 'callout-box', 'information-notice', 'warning-notice', 'before-you-start', 'numbered-step-cards', 'quick-access-links', 'accordion-group', 'reference-table' );
        $actual = array();
        foreach ( $patterns as $pattern ) {
            if ( ! in_array( 'bcgov-clarity-common', $pattern['categories'] ?? array(), true ) ) { continue; }
            expect( count( $pattern['categories'] ) >= 2 );
            $actual[] = substr( $pattern['name'], strlen( 'bcgov-clarity/' ) );
        }
        sort( $actual ); sort( $expected ); same( $actual, $expected );
    } );
    check( 'Published pattern counts match the registered catalogue', function () use ( $patterns, $theme ) {
        $selectable = array_filter( $patterns, function ( $pattern ) { return false !== ( $pattern['inserter'] ?? true ); } );
        $catalogue = file_get_contents( $theme . '/docs/pattern-catalogue.md' );
        foreach ( array( 'page' => 'Pages', 'post' => 'Posts', 'wp_template' => 'Templates', 'wp_template_part' => 'Template parts' ) as $type => $label ) {
            $available = array_filter( $selectable, function ( $pattern ) use ( $type ) { return empty( $pattern['postTypes'] ) || in_array( $type, $pattern['postTypes'], true ); } );
            expect( 1 === preg_match( '/\| ' . preg_quote( $label, '/' ) . ' \| (\d+)/', $catalogue, $match ), 'Missing catalogue count: ' . $label );
            same( (int) $match[1], count( $available ) );
            if ( 'page' === $type ) {
                expect( 1 === preg_match( '/Pages and posts have (\d+) content patterns/', file_get_contents( $theme . '/README.txt' ), $readme ) );
                same( (int) $readme[1], count( $available ) );
            }
        }
        expect( 1 === preg_match( '/There are (\d+) registered pattern identifiers: (\d+) general inserter choices and (\d+) hidden entr(?:y|ies)/', $catalogue, $counts ) );
        same( (int) $counts[1], count( $patterns ) ); same( (int) $counts[2], count( $selectable ) ); same( (int) $counts[3], count( $patterns ) - count( $selectable ) );
    } );

    $scripts = wp_scripts();
    $handles = array( 'wp-block-library', 'wp-editor', 'wp-core-data' );
    foreach ( \WP_Block_Type_Registry::get_instance()->get_all_registered() as $name => $block_type ) {
        if ( 0 === strpos( $name, 'bcgov-clarity/' ) ) { $handles = array_merge( $handles, $block_type->editor_script_handles ); }
    }
    check( 'Every theme editor script and its dependencies resolve', function () use ( $scripts, $handles ) {
        expect( $scripts->all_deps( array_values( array_unique( $handles ) ) ), 'Missing editor script dependency' );
    } );
    $exports = array( array( 'name' => 'icons', 'code' => 'window.bcgovClarityIconOptions=' . wp_json_encode( bcgov_clarity_icon_options() ) . ';' ) );
    foreach ( $scripts->to_do as $handle ) {
        $script = $scripts->registered[ $handle ];
        foreach ( array( 'data', 'before' ) as $part ) {
            foreach ( (array) ( $script->extra[ $part ] ?? array() ) as $code ) { if ( is_string( $code ) && '' !== $code ) { $exports[] = array( 'name' => $handle . '-' . $part, 'code' => $code ); } }
        }
        $path = parse_url( $script->src ?? '', PHP_URL_PATH );
        if ( $path && is_file( '/wordpress' . $path ) ) { $exports[] = array( 'name' => $handle, 'code' => file_get_contents( '/wordpress' . $path ) ); }
        foreach ( (array) ( $script->extra['after'] ?? array() ) as $code ) { if ( is_string( $code ) && '' !== $code ) { $exports[] = array( 'name' => $handle . '-after', 'code' => $code ); } }
    }
    file_put_contents( '/test-results/scripts.json', wp_json_encode( $exports ) );
    file_put_contents( '/test-results/patterns.json', wp_json_encode( $patterns ) );
    file_put_contents( '/test-results/blocks.json', wp_json_encode( array_keys( \WP_Block_Type_Registry::get_instance()->get_all_registered() ) ) );
    file_put_contents( '/test-results/performance.json', wp_json_encode( $measurements ) );
}

try {
    run();
} catch ( \Throwable $error ) {
    $GLOBALS['clarity_test_results'][] = array( 'name' => 'Test setup and exports', 'passed' => false, 'error' => $error->getMessage() );
} finally {
    file_put_contents( '/test-results/php.json', wp_json_encode( array( 'wordpress' => $GLOBALS['wp_version'], 'php' => PHP_VERSION, 'tests' => $GLOBALS['clarity_test_results'] ?? array() ) ) );
}

<?php
/** Disposable package lifecycle. Never mounted over the working theme directory. */
namespace ClarityThemePackageTests;
require '/wordpress/wp-load.php';
require '/wordpress/wp-admin/includes/file.php';
require '/wordpress/wp-admin/includes/theme.php';
require '/wordpress/wp-admin/includes/class-wp-upgrader.php';
require '/theme-tests/php/support.php';
use function ClarityThemeTests\expect;
use function ClarityThemeTests\same;
use function ClarityThemeTests\check;

wp_set_current_user( 1 );
$report_path = '/test-results/lifecycle.json';
$report = is_file( $report_path ) ? json_decode( file_get_contents( $report_path ), true ) : array( 'stages' => array(), 'tests' => array() );
$GLOBALS['clarity_test_results'] = $report['tests'];
$versions = json_decode( file_get_contents( '/theme-packages/versions.json' ), true );
$slug = 'bcgov-clarity';
$upgrader = new \Theme_Upgrader( new \Automatic_Upgrader_Skin() );

function install_package( $upgrader, $name ) {
    $result = $upgrader->install( '/theme-packages/' . $name . '.zip', array( 'overwrite_package' => true ) );
    expect( true === $result, is_wp_error( $result ) ? $result->get_error_message() : 'Theme installer failed' );
    wp_clean_themes_cache();
}
function fixture_snapshot( $ids ) {
    $snapshot = array();
    foreach ( $ids as $label => $id ) {
        $post = get_post( $id );
        $snapshot[ $label ] = array(
            'title' => $post->post_title, 'content' => $post->post_content, 'excerpt' => $post->post_excerpt,
            'parent' => $post->post_parent, 'order' => $post->menu_order, 'type' => $post->post_type,
            'meta' => get_post_meta( $id ),
        );
    }
    $snapshot['audience'] = wp_get_object_terms( $ids['page'], 'bc_audience', array( 'fields' => 'names' ) );
    $snapshot['theme_mod'] = get_theme_mod( 'clarity_test_extension' );
    return $snapshot;
}
function verify_state( $label ) {
    $fixture = get_option( 'clarity_package_fixture' );
    same( fixture_snapshot( $fixture['ids'] ), $fixture['expected'] );
    same( bcgov_clarity_navigation_panels( $fixture['ids']['page'] ), array( 'page' => false, 'section' => true ) );
    $template = get_block_template( 'bcgov-clarity//page', 'wp_template' );
    expect( $template && false !== strpos( $template->content, 'Preserved custom page template' ), $label . ': saved page template missing' );
    $header = get_block_template( 'bcgov-clarity//header', 'wp_template_part' );
    expect( $header && false !== strpos( $header->content, 'Preserved custom header' ), $label . ': saved header missing' );
}

check( $stage, function () use ( $stage, $versions, $upgrader, $slug ) {
    if ( 'install-current' === $stage ) {
        install_package( $upgrader, 'current' );
        switch_theme( $slug );
    } elseif ( 'verify-fresh' === $stage ) {
        same( wp_get_theme()->get( 'Version' ), $versions['current'] );
        same( get_stylesheet(), $slug );
        expect( \WP_Block_Type_Registry::get_instance()->is_registered( 'bcgov-clarity/icon' ), 'Packaged blocks unavailable' );
        expect( is_file( get_template_directory() . '/assets/js/site-header.js' ), 'Runtime header asset missing' );
        expect( is_file( get_template_directory() . '/licenses/font-awesome-free.txt' ) || count( glob( get_template_directory() . '/licenses/*' ) ) > 0, 'License files missing' );
    } elseif ( 'install-baseline' === $stage ) {
        install_package( $upgrader, 'baseline' );
    } elseif ( 'seed-and-upgrade' === $stage ) {
        same( wp_get_theme()->get( 'Version' ), $versions['baseline'] );
        $parent = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Previous release parent' ) );
        $shared = wp_insert_post( array( 'post_type' => 'wp_block', 'post_status' => 'publish', 'post_title' => 'Reusable information', 'post_content' => '<!-- wp:paragraph --><p>Shared content survives.</p><!-- /wp:paragraph -->' ) );
        $page = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Existing page', 'post_parent' => $parent, 'menu_order' => 7, 'post_excerpt' => 'Existing introduction', 'post_content' => '<!-- wp:heading --><h2 class="wp-block-heading">Existing section</h2><!-- /wp:heading --><!-- wp:block {"ref":' . $shared . '} /-->' ) );
        update_post_meta( $page, '_bc_navigation_panels', 'section' );
        update_post_meta( $page, '_bc_page_icon', 'document' );
        update_post_meta( $page, 'extension_owned_value', 'Keep this too' );
        wp_set_object_terms( $page, 'Existing audience', 'bc_audience' );
        $template = wp_insert_post( array( 'post_type' => 'wp_template', 'post_status' => 'publish', 'post_name' => 'page', 'post_title' => 'Custom page', 'post_content' => '<!-- wp:paragraph --><p>Preserved custom page template</p><!-- /wp:paragraph --><!-- wp:post-content /-->' ) );
        $header = wp_insert_post( array( 'post_type' => 'wp_template_part', 'post_status' => 'publish', 'post_name' => 'header', 'post_title' => 'Custom header', 'post_content' => '<!-- wp:paragraph --><p>Preserved custom header</p><!-- /wp:paragraph -->' ) );
        wp_set_object_terms( $template, $slug, 'wp_theme' );
        wp_set_object_terms( $header, $slug, 'wp_theme' );
        wp_set_object_terms( $header, 'header', 'wp_template_part_area' );
        set_theme_mod( 'clarity_test_extension', 'Preserved setting' );
        $ids = compact( 'parent', 'shared', 'page', 'template', 'header' );
        update_option( 'clarity_package_fixture', array( 'ids' => $ids, 'expected' => fixture_snapshot( $ids ) ) );
        verify_state( 'Baseline' );
        $updates = new \stdClass();
        $updates->checked = array( $slug => $versions['baseline'] );
        $updates->response = array( $slug => array( 'theme' => $slug, 'new_version' => $versions['current'], 'url' => '', 'package' => '/theme-packages/current.zip' ) );
        set_site_transient( 'update_themes', $updates );
        $result = $upgrader->upgrade( $slug );
        expect( true === $result, is_wp_error( $result ) ? $result->get_error_message() : 'Native theme update failed' );
    } elseif ( 'verify-upgrade' === $stage ) {
        same( wp_get_theme()->get( 'Version' ), $versions['current'] );
        verify_state( 'Upgrade' );
    } elseif ( 'rollback' === $stage ) {
        install_package( $upgrader, 'baseline' );
    } elseif ( 'verify-rollback' === $stage ) {
        same( wp_get_theme()->get( 'Version' ), $versions['baseline'] );
        verify_state( 'Rollback' );
    } else { throw new \RuntimeException( 'Unknown lifecycle stage' ); }
} );
if ( 'verify-upgrade' === $stage || 'verify-rollback' === $stage ) {
    $fixture = get_option( 'clarity_package_fixture' );
    check( $stage . ': synced content still renders', function () use ( $fixture ) {
        expect( false !== strpos( do_blocks( get_post_field( 'post_content', $fixture['ids']['page'] ) ), 'Shared content survives.' ) );
    } );
    check( $stage . ': stylesheet and template directory stay stable', function () use ( $slug ) { same( get_stylesheet(), $slug ); same( get_template(), $slug ); } );
}
$report['stages'][] = $stage;
$report['tests'] = $GLOBALS['clarity_test_results'];
$report['wordpress'] = $GLOBALS['wp_version'];
$report['php'] = PHP_VERSION;
file_put_contents( $report_path, wp_json_encode( $report ) );
if ( array_filter( $report['tests'], function ( $test ) { return ! $test['passed']; } ) ) { throw new \RuntimeException( 'Package lifecycle failed; see lifecycle.json' ); }

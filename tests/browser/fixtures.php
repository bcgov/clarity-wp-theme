<?php
/** Generated public examples, used only by the local browser test server. */
require '/wordpress/wp-load.php';
wp_set_current_user( 1 );
$browser_user = get_user_by( 'login', 'test-admin' );
if ( ! $browser_user ) {
    $browser_user = get_user_by( 'id', wp_create_user( 'test-admin', 'disposable-local-test', 'browser-tests@example.invalid' ) );
}
$browser_user->set_role( 'administrator' );
wp_set_password( 'disposable-local-test', $browser_user->ID );
$editor_user = wp_create_user( 'test-editor', 'disposable-local-test', 'editor-tests@example.invalid' );
if ( is_wp_error( $editor_user ) ) {
    throw new RuntimeException( $editor_user->get_error_message() );
}
( new WP_User( $editor_user ) )->set_role( 'editor' );
update_option( 'blogname', 'Clarity browser tests' );
update_option( 'blogdescription', 'Disposable example site' );
$paragraph = '<!-- wp:paragraph --><p>Community gardens give people space to grow food, share tools and learn new skills. Choose the information you need for your next visit.</p><!-- /wp:paragraph -->';
$content = '';
for ( $i = 1; $i <= 10; $i++ ) {
    $content .= '<!-- wp:heading {"anchor":"section-' . $i . '"} --><h2 class="wp-block-heading" id="section-' . $i . '">Garden section ' . $i . '</h2><!-- /wp:heading -->' . str_repeat( $paragraph, 4 );
}
$content .= '<!-- wp:heading {"level":3} --><h3 class="wp-block-heading">What to bring</h3><!-- /wp:heading -->' . $paragraph;
$content .= '<!-- wp:heading {"level":4} --><h4 class="wp-block-heading">Shared tools</h4><!-- /wp:heading -->' . $paragraph;
$root = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Community programs', 'post_content' => $paragraph, 'post_excerpt' => 'Find local programs and activities.' ) );
update_post_meta( $root, '_wp_page_template', 'bc-topic-landing' );
$topic = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Community gardens', 'post_parent' => $root, 'post_content' => $content, 'post_excerpt' => 'Read about visiting a community garden.' ) );
update_post_meta( $topic, '_bc_navigation_panels', 'both' );
$other = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Local workshops', 'post_parent' => $root, 'post_content' => $paragraph, 'post_excerpt' => 'Learn a new skill at a local workshop.' ) );
$upload = wp_upload_bits( 'navigation-image.png', null, base64_decode( 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=' ) );
if ( $upload['error'] ) throw new \RuntimeException( $upload['error'] );
$image = wp_insert_attachment( array( 'post_title' => 'Navigation image fixture', 'post_mime_type' => 'image/png', 'post_status' => 'inherit' ), $upload['file'] );
wp_update_attachment_metadata( $image, array( 'width' => 1, 'height' => 1, 'file' => _wp_relative_upload_path( $upload['file'] ) ) );
$patterns = WP_Block_Patterns_Registry::get_instance()->get_all_registered();
$editor = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Editor workflow fixture', 'post_content' => $paragraph ) );
$section = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Garden resources' ) );
$hub = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Local events', 'post_parent' => $section, 'post_excerpt' => 'Find local events.' ) );
update_post_meta( $hub, '_wp_page_template', 'bc-topic-landing' );
update_post_meta( $hub, '_bc_hub_section_menu', '1' );
$deep = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Markets', 'post_parent' => $hub, 'post_content' => $content ) );
wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Winter market', 'post_parent' => $deep ) );
update_post_meta( $deep, '_bc_navigation_panels', 'both' );
$guide = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Planting guide', 'post_parent' => $section ) );
update_post_meta( $guide, '_bc_guide_start', '1' );
update_post_meta( $guide, '_wp_page_template', 'bc-topic-landing' );
foreach ( array( 'Choose seeds', 'Prepare soil', 'Plant seeds' ) as $name ) {
    $chapter = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => $name, 'post_parent' => $guide, 'post_content' => $content ) );
}
// Keep the Editor's native post lock separate from the administrator fixtures.
$editor_page = wp_insert_post( array( 'post_type' => 'page', 'post_status' => 'draft', 'post_title' => 'Editor permissions fixture', 'post_author' => $editor_user ) );
update_post_meta( $editor_page, '_wp_page_template', 'bc-topic-landing' );
file_put_contents( '/test-results/fixtures.json', wp_json_encode( array( 'editorPage' => $editor_page, 'hub' => $hub, 'deep' => $deep, 'guide' => $guide, 'chapter' => $chapter, 'image' => $image, 'root' => $root, 'topic' => $topic, 'editor' => $editor, 'other' => $other, 'wordpress' => $GLOBALS['wp_version'], 'php' => PHP_VERSION, 'patterns' => $patterns ) ) );

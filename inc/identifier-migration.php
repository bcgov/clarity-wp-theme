<?php
/** Reviewable, administrator-operated conversion of saved Clarity identifiers. */
defined( 'ABSPATH' ) || exit;

function bcgov_clarity_identifier_backup_prefix() {
    return 'bcgov_clarity_identifier_backup_';
}

function bcgov_clarity_identifier_backup_names() {
    global $wpdb;
    return $wpdb->get_col( $wpdb->prepare( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s ORDER BY option_id", $wpdb->esc_like( bcgov_clarity_identifier_backup_prefix() ) . '%' ) );
}

function bcgov_clarity_identifier_backup_valid( $record, $id ) {
    return is_array( $record ) && 1 === ( $record['schema'] ?? 0 ) && (int) $id === (int) ( $record['post_id'] ?? 0 )
        && isset( $record['before'], $record['before_hash'], $record['after_hash'] ) && is_string( $record['before'] )
        && is_string( $record['before_hash'] ) && is_string( $record['after_hash'] )
        && hash_equals( $record['before_hash'], hash( 'sha256', $record['before'] ) )
        && hash_equals( $record['after_hash'], hash( 'sha256', bcgov_clarity_normalize_identifiers( $record['before'] ) ) );
}

function bcgov_clarity_identifier_can_edit( $id ) {
    $post = get_post( $id );
    return $post && bcgov_clarity_identifier_supported_post( $post ) && current_user_can( 'edit_post', 'revision' === $post->post_type ? $post->post_parent : $post->ID );
}

/** The lock applies to one short batch, not to the entire editing session. */
function bcgov_clarity_identifier_lock() {
    global $wpdb;
    $name = 'bcgov_clarity_identifier_batch_lock';
    $value = array( 'token' => wp_generate_uuid4(), 'expires' => time() + 180 );
    $old = get_option( $name );
    if ( is_array( $old ) && isset( $old['expires'] ) && (int) $old['expires'] < time() ) {
        $wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name = %s AND BINARY option_value = %s", $name, maybe_serialize( $old ) ) );
        wp_cache_delete( $name, 'options' );
    }
    return add_option( $name, $value, '', false ) ? $value : false;
}

function bcgov_clarity_identifier_unlock( $value ) {
    global $wpdb;
    $name = 'bcgov_clarity_identifier_batch_lock';
    $wpdb->query( $wpdb->prepare( "DELETE FROM {$wpdb->options} WHERE option_name = %s AND BINARY option_value = %s", $name, maybe_serialize( $value ) ) );
    wp_cache_delete( $name, 'options' );
}

function bcgov_clarity_identifier_issue( &$job, $message ) {
    $job['skipped']++;
    if ( count( $job['issues'] ) < 100 ) {
        $job['issues'][] = $message;
    }
}

function bcgov_clarity_identifier_job_view( $job ) {
    return array_intersect_key( $job, array_flip( array( 'token', 'version', 'mode', 'state', 'checked', 'matched', 'changed', 'skipped', 'preview', 'issues', 'index' ) ) );
}

function bcgov_clarity_identifier_new_job( $mode ) {
    global $wpdb;
    return array(
        'token' => wp_generate_uuid4(), 'version' => 1, 'mode' => $mode, 'state' => 'scanning',
        'cursor' => 0, 'upper' => (int) $wpdb->get_var( "SELECT MAX(ID) FROM {$wpdb->posts}" ),
        'checked' => 0, 'matched' => 0, 'changed' => 0, 'skipped' => 0, 'index' => 0,
        'plan' => array(), 'preview' => array(), 'issues' => array(),
        'backup_names' => 'restore' === $mode ? bcgov_clarity_identifier_backup_names() : array(),
    );
}

function bcgov_clarity_identifier_add_plan( &$job, $post, $hash ) {
    if ( count( $job['plan'] ) >= 2000 ) {
        $job['state'] = 'limited';
        bcgov_clarity_identifier_issue( $job, __( 'More than 2,000 records need updating. This scan cannot be applied; ask the site maintainer to handle this larger migration.', 'bcgov-clarity' ) );
        return;
    }
    $job['plan'][] = array( 'id' => (int) $post->ID, 'hash' => $hash );
    $job['matched']++;
    if ( count( $job['preview'] ) < 100 ) {
        $type = get_post_type_object( $post->post_type );
        $status = get_post_status_object( $post->post_status );
        $job['preview'][] = array( 'title' => $post->post_title ?: __( '(Untitled)', 'bcgov-clarity' ), 'type' => $type ? $type->labels->singular_name : $post->post_type, 'status' => $status ? $status->label : $post->post_status );
    }
}

function bcgov_clarity_identifier_scan_batch( &$job ) {
    global $wpdb;
    if ( 'restore' === $job['mode'] ) {
        $names = array_slice( $job['backup_names'], $job['cursor'], 20 );
        foreach ( $names as $name ) {
            $job['checked']++;
            $record = get_option( $name );
            if ( ! is_array( $record ) || ! in_array( $record['state'] ?? '', array( 'prepared', 'converted' ), true ) ) { continue; }
            $id = (int) ( $record['post_id'] ?? 0 );
            if ( ! bcgov_clarity_identifier_backup_valid( $record, $id ) ) {
                bcgov_clarity_identifier_issue( $job, __( 'A backup failed its integrity check and was skipped.', 'bcgov-clarity' ) ); continue;
            }
            if ( ! bcgov_clarity_identifier_can_edit( $id ) ) {
                bcgov_clarity_identifier_issue( $job, __( 'A backed-up record is unavailable or outside your editing permissions.', 'bcgov-clarity' ) ); continue;
            }
            $content = get_post_field( 'post_content', $id, 'raw' );
            if ( 'prepared' === $record['state'] && hash_equals( $record['before_hash'], hash( 'sha256', $content ) ) ) { continue; }
            if ( ! hash_equals( $record['after_hash'], hash( 'sha256', $content ) ) ) {
                bcgov_clarity_identifier_issue( $job, sprintf( __( '“%s” has changed since conversion and will not be restored.', 'bcgov-clarity' ), get_the_title( $id ) ) ); continue;
            }
            bcgov_clarity_identifier_add_plan( $job, get_post( $id ), hash( 'sha256', $content ) );
        }
        $job['cursor'] += count( $names );
        if ( 'limited' !== $job['state'] && $job['cursor'] >= count( $job['backup_names'] ) ) { $job['state'] = 'ready'; }
        return;
    }
    $types = bcgov_clarity_identifier_post_types();
    if ( ! $types ) { $job['state'] = 'ready'; return; }
    $placeholders = implode( ', ', array_fill( 0, count( $types ), '%s' ) );
    $parameters = array_merge( array( $job['cursor'], $job['upper'] ), $types, array( '%' . $wpdb->esc_like( 'bc-practice' ) . '%' ) );
    $rows = $wpdb->get_results( $wpdb->prepare( "SELECT ID, post_title, post_type, post_status, OCTET_LENGTH(post_content) AS bytes FROM {$wpdb->posts} WHERE ID > %d AND ID <= %d AND post_type IN ($placeholders) AND post_content LIKE %s ORDER BY ID LIMIT 20", $parameters ) );
    if ( null === $rows || $wpdb->last_error ) { throw new RuntimeException( 'scan_failed' ); }
    foreach ( $rows as $post ) {
        $job['cursor'] = (int) $post->ID;
        $job['checked']++;
        if ( ! bcgov_clarity_identifier_supported_post( get_post( $post->ID ) ) ) { continue; }
        if ( ! bcgov_clarity_identifier_can_edit( $post->ID ) ) {
            bcgov_clarity_identifier_issue( $job, __( 'A matching record is outside your editing permissions.', 'bcgov-clarity' ) ); continue;
        }
        if ( (int) $post->bytes > 1048576 ) {
            bcgov_clarity_identifier_issue( $job, sprintf( __( '“%s” exceeds the 1 MiB record limit and needs individual review.', 'bcgov-clarity' ), $post->post_title ) ); continue;
        }
        $content = get_post_field( 'post_content', $post->ID, 'raw' );
        if ( $content !== bcgov_clarity_normalize_identifiers( $content ) ) {
            bcgov_clarity_identifier_add_plan( $job, $post, hash( 'sha256', $content ) );
        }
        if ( 'limited' === $job['state'] ) { break; }
    }
    if ( 'limited' !== $job['state'] && count( $rows ) < 20 ) { $job['state'] = 'ready'; }
}

/** Compare-and-swap preserves dates/status and refuses to overwrite intervening edits. */
function bcgov_clarity_identifier_replace_record( $id, $before, $after ) {
    global $wpdb;
    $updated = $wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->posts} SET post_content = %s WHERE ID = %d AND BINARY post_content = %s", $after, $id, $before ) );
    if ( 1 !== $updated ) { return false; }
    clean_post_cache( $id );
    if ( function_exists( 'wp_clean_theme_json_cache' ) ) { wp_clean_theme_json_cache(); }
    return true;
}

function bcgov_clarity_identifier_apply_item( &$job, $item ) {
    $id = $item['id'];
    if ( ! bcgov_clarity_identifier_can_edit( $id ) || wp_check_post_lock( $id ) ) {
        bcgov_clarity_identifier_issue( $job, __( 'A record is being edited or is outside your permissions; it was skipped.', 'bcgov-clarity' ) ); return;
    }
    $post = get_post( $id );
    $before = $post->post_content;
    $before_hash = hash( 'sha256', $before );
    $name = bcgov_clarity_identifier_backup_prefix() . $id;
    $backup = get_option( $name );
    // A lost HTTP response or interrupted batch can safely resume an already-completed write.
    if ( bcgov_clarity_identifier_backup_valid( $backup, $id ) && $job['token'] === ( $backup['job'] ?? '' ) && $before_hash === ( $backup['after_hash'] ?? '' ) && 'convert' === $job['mode'] ) {
        $backup['state'] = 'converted'; update_option( $name, $backup, false ); $job['changed']++; return;
    }
    if ( ! hash_equals( $item['hash'], $before_hash ) ) {
        bcgov_clarity_identifier_issue( $job, sprintf( __( '“%s” changed after the scan and was skipped. Scan again after editing stops.', 'bcgov-clarity' ), $post->post_title ) ); return;
    }
    if ( 'restore' === $job['mode'] ) {
        if ( ! bcgov_clarity_identifier_backup_valid( $backup, $id ) || ! in_array( $backup['state'] ?? '', array( 'prepared', 'converted' ), true ) || ! isset( $backup['before'], $backup['after_hash'] ) || ! hash_equals( $backup['after_hash'], $before_hash ) ) {
            bcgov_clarity_identifier_issue( $job, __( 'A matching backup could not be verified; the record was skipped.', 'bcgov-clarity' ) ); return;
        }
        $after = $backup['before'];
    } else {
        $after = bcgov_clarity_normalize_identifiers( $before );
        if ( $after === $before ) { return; }
        $reusable = bcgov_clarity_identifier_backup_valid( $backup, $id ) && 'prepared' === ( $backup['state'] ?? '' ) && hash_equals( $backup['before_hash'], $before_hash );
        // Reuse a saved pre-write backup after an interrupted request, without replacing its content.
        if ( $reusable ) {
            $backup['job'] = $job['token'];
            update_option( $name, $backup, false );
        } else {
            if ( $backup && ( ! is_array( $backup ) || 'restored' !== ( $backup['state'] ?? '' ) ) ) {
                bcgov_clarity_identifier_issue( $job, __( 'A record already has a migration backup and needs individual review.', 'bcgov-clarity' ) ); return;
            }
            if ( $backup ) { delete_option( $name ); }
            $backup = array( 'schema' => 1, 'post_id' => $id, 'post_type' => $post->post_type, 'title' => $post->post_title, 'before' => $before, 'before_hash' => $before_hash, 'after_hash' => hash( 'sha256', $after ), 'job' => $job['token'], 'user_id' => get_current_user_id(), 'created_at' => gmdate( 'c' ), 'state' => 'prepared' );
            if ( ! add_option( $name, $backup, '', false ) || get_option( $name ) !== $backup ) {
                bcgov_clarity_identifier_issue( $job, __( 'A private backup could not be saved. The original record was left unchanged.', 'bcgov-clarity' ) ); return;
            }
        }
    }
    if ( ! bcgov_clarity_identifier_replace_record( $id, $before, $after ) ) {
        bcgov_clarity_identifier_issue( $job, __( 'A record changed during the update or could not be written; it was skipped.', 'bcgov-clarity' ) ); return;
    }
    $backup['state'] = 'restore' === $job['mode'] ? 'restored' : 'converted';
    $backup['changed_at'] = gmdate( 'c' );
    if ( ! update_option( $name, $backup, false ) ) {
        bcgov_clarity_identifier_issue( $job, __( 'Content was updated, but its backup status needs reconciliation. Scan again before any rollback.', 'bcgov-clarity' ) );
    }
    $job['changed']++;
}

function bcgov_clarity_identifier_apply_batch( &$job ) {
    $items = array_slice( $job['plan'], $job['index'], 10 );
    foreach ( $items as $item ) {
        bcgov_clarity_identifier_apply_item( $job, $item );
        $job['index']++;
    }
    if ( $job['index'] >= count( $job['plan'] ) ) { $job['state'] = 'complete'; }
}

function bcgov_clarity_identifier_ajax() {
    if ( ! current_user_can( 'manage_options' ) ) { wp_send_json_error( array( 'message' => __( 'Administrator access is required.', 'bcgov-clarity' ) ), 403 ); }
    check_ajax_referer( 'bcgov_clarity_identifiers', 'nonce' );
    $lock = bcgov_clarity_identifier_lock();
    if ( ! $lock ) { wp_send_json_error( array( 'message' => __( 'Another update batch is running. Wait briefly, then scan again.', 'bcgov-clarity' ) ), 409 ); }
    $error = null; $view = null;
    try {
        $operation = isset( $_POST['operation'] ) && is_scalar( $_POST['operation'] ) ? sanitize_key( wp_unslash( $_POST['operation'] ) ) : '';
        $key = 'bcgov_clarity_identifiers_' . get_current_user_id();
        if ( 'begin' === $operation ) {
            $mode = isset( $_POST['mode'] ) && 'restore' === $_POST['mode'] ? 'restore' : 'convert';
            $job = bcgov_clarity_identifier_new_job( $mode );
        } else {
            $job = get_transient( $key );
            $token = isset( $_POST['token'] ) && is_string( $_POST['token'] ) ? wp_unslash( $_POST['token'] ) : '';
            if ( ! is_array( $job ) || ! hash_equals( $job['token'], $token ) || ( ! isset( $_POST['version'] ) || ! is_scalar( $_POST['version'] ) || (int) $_POST['version'] !== $job['version'] ) ) { throw new RuntimeException( 'stale_job' ); }
            if ( 'scan' === $operation && 'scanning' === $job['state'] ) {
                bcgov_clarity_identifier_scan_batch( $job );
            } elseif ( 'start' === $operation && 'ready' === $job['state'] && ! empty( $job['plan'] ) && isset( $_POST['confirmed'] ) && '1' === $_POST['confirmed'] ) {
                $job['state'] = 'applying';
            } elseif ( 'apply' === $operation && 'applying' === $job['state'] ) {
                bcgov_clarity_identifier_apply_batch( $job );
            } else { throw new RuntimeException( 'invalid_operation' ); }
            $job['version']++;
        }
        if ( ! set_transient( $key, $job, 2 * HOUR_IN_SECONDS ) ) { throw new RuntimeException( 'job_not_saved' ); }
        $view = bcgov_clarity_identifier_job_view( $job );
    } catch ( Throwable $exception ) {
        $error = __( 'The update stopped. Start a new scan to check the current state. Completed writes retain their private backups.', 'bcgov-clarity' );
    } finally {
        bcgov_clarity_identifier_unlock( $lock );
    }
    if ( $error ) { wp_send_json_error( array( 'message' => $error ), 409 ); }
    wp_send_json_success( $view );
}
add_action( 'wp_ajax_bcgov_clarity_identifiers', 'bcgov_clarity_identifier_ajax' );

function bcgov_clarity_identifier_migration_screen() {
    if ( ! current_user_can( 'manage_options' ) ) { return; }
    echo '<div class="wrap"><h1>' . esc_html__( 'Clarity update', 'bcgov-clarity' ) . '</h1>';
    echo '<p>' . esc_html__( 'Update saved blocks and pattern references to Clarity’s current technical names. Start with a scan; scanning does not change content.', 'bcgov-clarity' ) . '</p>';
    echo '<p>' . esc_html__( 'The update covers saved pages, posts, patterns, templates, template parts, revisions and Global Styles in this site’s content table. A private copy is saved before each change. Page text, publishing states and modification dates are preserved, except for exact mentions of the technical names being replaced.', 'bcgov-clarity' ) . '</p>';
    echo '<p>' . esc_html__( 'Pause content editing while updating. Records changed after the scan, locked by another editor, larger than 1 MiB or outside your permissions are skipped. A scan is limited to 2,000 affected records.', 'bcgov-clarity' ) . '</p>';
    if ( function_exists( 'bcw_state' ) || defined( 'BCW_VERSION' ) ) {
        echo '<div class="notice notice-info inline"><p>' . esc_html__( 'A page-workflow integration is active. Its private snapshots and approval records are left untouched. Compatibility handling updates old identifiers when content renders, opens through the standard editor REST response or saves through WordPress. Test the workflow’s preview and publishing steps after this update.', 'bcgov-clarity' ) . '</p></div>';
    }
    echo '<div id="bcgov-clarity-identifier-tool"><p><button type="button" class="button button-primary" id="bcgov-clarity-scan">' . esc_html__( 'Scan saved content', 'bcgov-clarity' ) . '</button> <button type="button" class="button" id="bcgov-clarity-restore-scan">' . esc_html__( 'Scan restore options', 'bcgov-clarity' ) . '</button></p>';
    echo '<p role="status" aria-live="polite" id="bcgov-clarity-update-status"></p><div id="bcgov-clarity-update-results"></div>';
    echo '<p><label><input type="checkbox" id="bcgov-clarity-update-confirm" disabled> ' . esc_html__( 'I have reviewed the scan and paused content editing.', 'bcgov-clarity' ) . '</label></p><p><button type="button" class="button button-primary" id="bcgov-clarity-update-apply" disabled>' . esc_html__( 'Update saved identifiers', 'bcgov-clarity' ) . '</button></p></div>';
    echo '<h2>' . esc_html__( 'Backups and restore', 'bcgov-clarity' ) . '</h2><p>' . esc_html__( 'Private migration copies remain in this site’s options table with autoload disabled. Restore only reverts records that still match the converted version; later edits are preserved. These copies are not a complete site backup. If reverting the theme, restore these records first and then reinstall the matching previous theme files.', 'bcgov-clarity' ) . '</p>';
    echo '<p>' . esc_html__( 'This tool does not change plugin tables, plugin settings, external stylesheets or PHP code. It does not publish drafts or run editorial save hooks. Clear hosting caches after conversion or restoration, then check the affected pages.', 'bcgov-clarity' ) . '</p></div>';
}

add_action( 'admin_menu', function () {
    $hook = add_theme_page( __( 'Clarity update', 'bcgov-clarity' ), __( 'Clarity update', 'bcgov-clarity' ), 'manage_options', 'bcgov-clarity-identifiers', 'bcgov_clarity_identifier_migration_screen' );
    add_action( 'admin_enqueue_scripts', function ( $screen ) use ( $hook ) {
        if ( $screen !== $hook ) { return; }
        wp_enqueue_script( 'bcgov-clarity-identifier-migration', get_theme_file_uri( 'assets/js/identifier-migration.js' ), array( 'wp-i18n' ), wp_get_theme()->get( 'Version' ), true );
        wp_set_script_translations( 'bcgov-clarity-identifier-migration', 'bcgov-clarity', get_theme_file_path( 'languages' ) );
        wp_add_inline_script( 'bcgov-clarity-identifier-migration', 'window.bcgovClarityIdentifierMigration = ' . wp_json_encode( array( 'url' => admin_url( 'admin-ajax.php' ), 'nonce' => wp_create_nonce( 'bcgov_clarity_identifiers' ) ) ) . ';', 'before' );
    } );
} );

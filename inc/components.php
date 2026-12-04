<?php
/** Reusable content components and their local assets. */
defined( 'ABSPATH' ) || exit;

/** The bundled subset is local, fixed artwork; never fetch an icon at runtime. */
function bcgov_clarity_font_awesome_icons() {
    static $icons = null;
    if ( null === $icons ) $icons = require get_theme_file_path( 'inc/font-awesome-icons.php' );
    return $icons;
}

function bcgov_clarity_font_awesome_svg( $name, $size = 32 ) {
    $icons = bcgov_clarity_font_awesome_icons();
    if ( ! isset( $icons[ $name ] ) ) $name = 'circle-info';
    $icon = $icons[ $name ]; $size = max( 1, absint( $size ) );
    return '<svg viewBox="' . esc_attr( $icon['viewBox'] ) . '" width="' . $size . '" height="' . $size . '" fill="currentColor" stroke="none" overflow="visible" aria-hidden="true" focusable="false" data-fa-icon="' . esc_attr( $name ) . '"><path d="' . esc_attr( $icon['path'] ) . '"/></svg>';
}

/** Shared heading schema retains the original H3 markup for saved blocks. */
function bcgov_clarity_heading_level_attribute( $maximum = 6 ) {
    return array( 'type' => 'number', 'enum' => range( 2, $maximum ), 'default' => 3 );
}

function bcgov_clarity_component_icons() {
    $icons = array(
        'info' => array( 'label' => __( 'Information', 'bcgov-clarity' ), 'name' => 'circle-info', 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, information notice, about, details, note', 'bcgov-clarity' ) ),
        'warning' => array( 'label' => __( 'Warning', 'bcgov-clarity' ), 'name' => 'triangle-exclamation', 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, warning notice, caution, risk, hazard, alert', 'bcgov-clarity' ) ),
        'check' => array( 'label' => __( 'Check mark', 'bcgov-clarity' ), 'name' => 'circle-check', 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, success notice, complete, done, approved, eligible, confirmed', 'bcgov-clarity' ) ),
        'error' => array( 'label' => __( 'Error', 'bcgov-clarity' ), 'name' => 'circle-xmark', 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, error notice, problem, denied, cancelled, outage', 'bcgov-clarity' ) ),
        'document' => array( 'label' => __( 'Document', 'bcgov-clarity' ), 'name' => 'file-lines', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'form, application, letter, PDF, report, file, paperwork, policy', 'bcgov-clarity' ) ),
        'clock' => array( 'label' => __( 'Clock', 'bcgov-clarity' ), 'name' => 'clock', 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'time, hours, wait times, processing time, office hours, duration', 'bcgov-clarity' ) ),
        'contact' => array( 'label' => __( 'Contact', 'bcgov-clarity' ), 'name' => 'envelope', 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'email, mail, mailing address, letter, inbox, newsletter, subscribe', 'bcgov-clarity' ) ),
        'location' => array( 'label' => __( 'Location', 'bcgov-clarity' ), 'name' => 'location-dot', 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'office, address, map, in person, directions, region, service centre', 'bcgov-clarity' ) ),
        'calendar' => array( 'label' => __( 'Calendar', 'bcgov-clarity' ), 'name' => 'calendar-days', 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'dates, deadlines, events, schedule, appointment, booking, holidays', 'bcgov-clarity' ) ),
        'search' => array( 'label' => __( 'Search', 'bcgov-clarity' ), 'name' => 'magnifying-glass', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'find, look up, browse, explore, investigate', 'bcgov-clarity' ) ),
        'briefcase' => array( 'label' => __( 'Briefcase / jobs', 'bcgov-clarity' ), 'name' => 'briefcase', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'jobs, careers, employment, work, hiring, business', 'bcgov-clarity' ) ),
        'book' => array( 'label' => __( 'Book / learning', 'bcgov-clarity' ), 'name' => 'book-open', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'learning, training, course, lesson, manual, guide, handbook, policy, reading', 'bcgov-clarity' ) ),
        'heart' => array( 'label' => __( 'Heart / well-being', 'bcgov-clarity' ), 'name' => 'heart', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'health, well-being, benefits, care, mental health, wellness, volunteering', 'bcgov-clarity' ) ),
        'laptop' => array( 'label' => __( 'Laptop / telework', 'bcgov-clarity' ), 'name' => 'laptop', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'online, telework, remote work, IT, tech, digital, computer, online service', 'bcgov-clarity' ) ),
        'chart' => array( 'label' => __( 'Chart / performance', 'bcgov-clarity' ), 'name' => 'chart-line', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'performance, reports, data, statistics, results, budget, trends', 'bcgov-clarity' ) ),
        'people' => array( 'label' => __( 'People / team', 'bcgov-clarity' ), 'name' => 'users', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'team, groups, community, staff, families, public, partners', 'bcgov-clarity' ) ),
        'person' => array( 'label' => __( 'Person / profile', 'bcgov-clarity' ), 'name' => 'user', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'profile, account, individual, employee, citizen, my information', 'bcgov-clarity' ) ),
        'settings' => array( 'label' => __( 'Settings', 'bcgov-clarity' ), 'name' => 'sliders', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'options, preferences, account settings, configure', 'bcgov-clarity' ) ),
        'shield' => array( 'label' => __( 'Shield / safety', 'bcgov-clarity' ), 'name' => 'shield-halved', 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'safety, security, protection, emergency, insurance, coverage', 'bcgov-clarity' ) ),
        'lock' => array( 'label' => __( 'Lock / privacy', 'bcgov-clarity' ), 'name' => 'lock', 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'privacy, secure, confidential, personal information, password', 'bcgov-clarity' ) ),
        'key' => array( 'label' => __( 'Key / access', 'bcgov-clarity' ), 'name' => 'key', 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'access, sign in, login, permissions, BCeID, credentials', 'bcgov-clarity' ) ),
        'home' => array( 'label' => __( 'Home', 'bcgov-clarity' ), 'name' => 'house', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'home page, housing, rent, residence, family home', 'bcgov-clarity' ) ),
        'phone' => array( 'label' => __( 'Phone', 'bcgov-clarity' ), 'name' => 'phone', 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'call, contact centre, hotline, telephone, mobile', 'bcgov-clarity' ) ),
        'chat' => array( 'label' => __( 'Chat / feedback', 'bcgov-clarity' ), 'name' => 'comment-dots', 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'feedback, questions, comments, survey, engagement, consultation, discussion', 'bcgov-clarity' ) ),
        'help' => array( 'label' => __( 'Help / question', 'bcgov-clarity' ), 'name' => 'circle-question', 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'support, questions, FAQ, assistance, service desk', 'bcgov-clarity' ) ),
        'download' => array( 'label' => __( 'Download', 'bcgov-clarity' ), 'name' => 'download', 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'files to save, forms, templates, PDF, download', 'bcgov-clarity' ) ),
        'upload' => array( 'label' => __( 'Upload', 'bcgov-clarity' ), 'name' => 'upload', 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'submit documents, send files, attach', 'bcgov-clarity' ) ),
        'external-link' => array( 'label' => __( 'External link', 'bcgov-clarity' ), 'name' => 'arrow-up-right-from-square', 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'other websites, external site, partner site', 'bcgov-clarity' ) ),
        'arrow-right' => array( 'label' => __( 'Arrow right / go to', 'bcgov-clarity' ), 'name' => 'arrow-right', 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'next, go to, start, continue, get started', 'bcgov-clarity' ) ),
        'link' => array( 'label' => __( 'Link', 'bcgov-clarity' ), 'name' => 'link', 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'related links, resources, connect', 'bcgov-clarity' ) ),
        'globe' => array( 'label' => __( 'Globe / website', 'bcgov-clarity' ), 'name' => 'globe', 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'website, international, world, travel, languages, immigration', 'bcgov-clarity' ) ),
        'folder' => array( 'label' => __( 'Folder / resources', 'bcgov-clarity' ), 'name' => 'folder', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'resources, files, collection, records, archive, library', 'bcgov-clarity' ) ),
        'clipboard' => array( 'label' => __( 'Clipboard / checklist', 'bcgov-clarity' ), 'name' => 'clipboard-list', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'checklist, requirements, eligibility, tasks, survey, assessment, inspection', 'bcgov-clarity' ) ),
        'wallet' => array( 'label' => __( 'Wallet / pay', 'bcgov-clarity' ), 'name' => 'wallet', 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'pay, payments, fees, money, costs, benefits, payroll, financial help', 'bcgov-clarity' ) ),
        'bank' => array( 'label' => __( 'Government', 'bcgov-clarity' ), 'name' => 'building-columns', 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'pension, government, building, legislature, laws, finance, institution, bank, Bank / pension', 'bcgov-clarity' ) ),
        'award' => array( 'label' => __( 'Award / recognition', 'bcgov-clarity' ), 'name' => 'award', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'recognition, achievement, awards, certification, excellence', 'bcgov-clarity' ) ),
        'graduation' => array( 'label' => __( 'Graduation / training', 'bcgov-clarity' ), 'name' => 'graduation-cap', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'training, education, courses, school, students, post-secondary, apprenticeship', 'bcgov-clarity' ) ),
        'building' => array( 'label' => __( 'Building / workplace', 'bcgov-clarity' ), 'name' => 'building', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'workplace, office, ministry, government, facility, business, organization', 'bcgov-clarity' ) ),
        'lightbulb' => array( 'label' => __( 'Light bulb / ideas', 'bcgov-clarity' ), 'name' => 'lightbulb', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'ideas, tips, innovation, suggestions, how it works', 'bcgov-clarity' ) ),
        'leaf' => array( 'label' => __( 'Leaf / environment', 'bcgov-clarity' ), 'name' => 'leaf', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'environment, sustainability, nature, climate, parks, agriculture', 'bcgov-clarity' ) ),
        'accessibility' => array( 'label' => __( 'Accessibility', 'bcgov-clarity' ), 'name' => 'universal-access', 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'accessible formats, accommodations, disability, inclusion, barriers', 'bcgov-clarity' ) ),
        'tools' => array( 'label' => __( 'Tools', 'bcgov-clarity' ), 'name' => 'screwdriver-wrench', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'tools, maintenance, repairs, resources, toolkit, trades', 'bcgov-clarity' ) ),
        'star' => array( 'label' => __( 'Star / favourite', 'bcgov-clarity' ), 'name' => 'star', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'featured, popular, favourite, highlights, top tasks', 'bcgov-clarity' ) ),
        'refresh' => array( 'label' => __( 'Refresh / update', 'bcgov-clarity' ), 'name' => 'arrows-rotate', 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'updates, renewals, changes, renew, reapply, recent changes', 'bcgov-clarity' ) ),
        'healthcare' => array( 'label' => __( 'Healthcare', 'bcgov-clarity' ), 'name' => 'stethoscope', 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'health, healthcare, dental benefits, health benefits, illness, disability, medical documentation, medical, return to work, stethoscope', 'bcgov-clarity' ) ),
        'rules' => array( 'label' => __( 'Rules and rights', 'bcgov-clarity' ), 'name' => 'scale-balanced', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'policies, agreements, labour relations, grievances, ethics, employment standards, rules, rights, law, laws, formal resolution, dispute', 'bcgov-clarity' ) ),
        'signature' => array( 'label' => __( 'Document to sign', 'bcgov-clarity' ), 'name' => 'file-signature', 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'forms, agreements, applications, approvals, employment records, complete, sign, signature, submit documents, file signature', 'bcgov-clarity' ) ),
        'onboarding' => array( 'label' => __( 'Add person', 'bcgov-clarity' ), 'name' => 'user-plus', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'hiring, onboarding, adding employees, recruitment, enrolment, enrollment, joining, add person, new employee', 'bcgov-clarity' ) ),
        'leaving' => array( 'label' => __( 'Leaving', 'bcgov-clarity' ), 'name' => 'door-open', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'retirement, leaving, resignation, departures, transitions, offboarding, exit, employment end', 'bcgov-clarity' ) ),
        'agreement' => array( 'label' => __( 'Agreement', 'bcgov-clarity' ), 'name' => 'handshake', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'workplace accommodations, conflict resolution, employee relations, coaching, support, agreements, collaboration, negotiated processes, negotiation, mediation, handshake', 'bcgov-clarity' ) ),
        'remote-work' => array( 'label' => __( 'Remote work', 'bcgov-clarity' ), 'name' => 'house-laptop', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'telework, remote work, flexible work, hybrid, hybrid arrangements, home office, work from home, working from home', 'bcgov-clarity' ) ),
        'community' => array( 'label' => __( 'Community', 'bcgov-clarity' ), 'name' => 'people-group', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'community, inclusion, culture, teams, employee networks, belonging, diversity, groups', 'bcgov-clarity' ) ),
        'transitions' => array( 'label' => __( 'Employment transitions', 'bcgov-clarity' ), 'name' => 'person-walking-arrow-right', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'employment transitions, leaving a role, offboarding, resignation, departures, retirement, career transitions', 'bcgov-clarity' ) ),
        'joining' => array( 'label' => __( 'Joining', 'bcgov-clarity' ), 'name' => 'person-circle-plus', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'joining, onboarding, hiring, recruitment, enrolment, enrollment, new employee, new member, person circle plus', 'bcgov-clarity' ) ),
        'relationships' => array( 'label' => __( 'Workplace relationships', 'bcgov-clarity' ), 'name' => 'people-arrows', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'workplace relationships, conflict resolution, mediation, labour relations, consultation, interpersonal issues, disagreement, resolution, people-arrows-left-right', 'bcgov-clarity' ) ),
        'family' => array( 'label' => __( 'Family responsibilities', 'bcgov-clarity' ), 'name' => 'people-roof', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'family responsibilities, parental leave, adoption, family responsibility leave, dependent support, dependents, family benefits, household, caregiving, child care', 'bcgov-clarity' ) ),
        'hierarchy' => array( 'label' => __( 'Classification and hierarchy', 'bcgov-clarity' ), 'name' => 'sitemap', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'job classification, classification, organizational levels, reporting structures, employment categories, hierarchy, organization chart, reporting relationships', 'bcgov-clarity' ) ),
        'ergonomics' => array( 'label' => __( 'Ergonomics', 'bcgov-clarity' ), 'name' => 'chair', 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'ergonomics, ergonomic assessments, seating, workstation setup, physical workspace adjustments, chair, desk', 'bcgov-clarity' ) ),
    );
    $graphics = bcgov_clarity_font_awesome_icons();
    foreach ( $icons as &$icon ) {
        $graphic = $graphics[ $icon['name'] ];
        $icon['viewBox'] = $graphic['viewBox'];
        $icon['paths'] = '<path d="' . esc_attr( $graphic['path'] ) . '"/>';
        $icon['fill'] = 'currentColor'; $icon['stroke'] = 'none';
    }
    unset( $icon );
    uasort( $icons, function ( $a, $b ) { return strnatcasecmp( $a['label'], $b['label'] ); } );
    return $icons;
}

function bcgov_clarity_icon_options() {
    $options = array();
    foreach ( bcgov_clarity_component_icons() as $value => $icon ) {
        $options[] = array( 'value' => $value, 'label' => $icon['label'], 'name' => $icon['name'], 'group' => $icon['group'], 'keywords' => $icon['keywords'], 'viewBox' => $icon['viewBox'], 'fill' => $icon['fill'], 'stroke' => $icon['stroke'], 'paths' => $icon['paths'] );
    }
    return $options;
}

function bcgov_clarity_component_blocks( $include_icon_options = true ) {
    $blocks = array(
        'icon' => array( 'title' => __( 'Component icon', 'bcgov-clarity' ), 'icon' => 'info', 'description' => __( 'A decorative icon accompanying a heading or message.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'attributes' => array( 'icon' => array( 'type' => 'string', 'enum' => array_keys( bcgov_clarity_component_icons() ), 'default' => 'info' ) ) ),
        'accordion-controls' => array( 'title' => __( 'Accordion controls', 'bcgov-clarity' ), 'icon' => 'list-view', 'description' => __( 'Expand all and Collapse all for the Details blocks in an accordion group.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components' ),
        'last-updated' => array( 'title' => __( 'Last updated', 'bcgov-clarity' ), 'icon' => 'calendar-alt', 'description' => __( 'Shows the last saved modification date using the site date format and time zone.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components' ),
    );
    if ( $include_icon_options ) { $blocks['icon']['iconOptions'] = bcgov_clarity_icon_options(); }
    return $blocks;
}

add_filter( 'block_categories_all', function ( $categories ) {
    $categories[] = array( 'slug' => 'bcgov-clarity-components', 'title' => __( 'Site components', 'bcgov-clarity' ) );
    return $categories;
} );

add_action( 'init', function () {
    $version = wp_get_theme()->get( 'Version' );
    wp_register_script( 'bcgov-clarity-editor-tools', get_theme_file_uri( 'assets/js/editor-tools.js' ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-i18n', 'wp-data', 'wp-hooks', 'wp-notices', 'wp-rich-text' ), $version, true );
    wp_register_script( 'bcgov-clarity-component-blocks', get_theme_file_uri( 'assets/js/component-blocks.js' ), array( 'bcgov-clarity-editor-tools' ), $version, true );
    wp_set_script_translations( 'bcgov-clarity-editor-tools', 'bcgov-clarity', get_theme_file_path( 'languages' ) );
    wp_set_script_translations( 'bcgov-clarity-component-blocks', 'bcgov-clarity', get_theme_file_path( 'languages' ) );
    register_block_type( 'bcgov-clarity/steps', array(
        'description' => __( 'An ordered process with editable headings, paragraphs and lists. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Steps', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'editor-ol',
        'attributes' => array( 'presentation' => array( 'type' => 'string', 'enum' => array( 'simple', 'connected', 'cards', 'roadmap' ), 'default' => 'connected' ), 'markers' => array( 'type' => 'string', 'enum' => array( '', 'numbers', 'icons' ), 'default' => '' ) ),
        'supports' => array( 'html' => false ), 'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    register_block_type( 'bcgov-clarity/resource-tabs', array(
        'description' => __( 'Groups of related resources, with tabs on the published page. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Resource tabs', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'index-card',
        'attributes' => array( 'label' => array( 'type' => 'string', 'default' => 'Resource categories' ) ),
        'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    register_block_type( 'bcgov-clarity/resource-panel', array(
        'description' => __( 'One named group of resources within resource tabs. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Resource group', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'screenoptions',
        'attributes' => array( 'headingLevel' => bcgov_clarity_heading_level_attribute(), 'title' => array( 'type' => 'string', 'source' => 'html', 'selector' => '.bc-tab-panel-title', 'default' => 'Resource group' ) ),
        'parent' => array( 'bcgov-clarity/resource-tabs' ), 'supports' => array( 'html' => false, 'anchor' => true, 'reusable' => false ),
        'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    wp_register_script( 'bcgov-clarity-audience-tabs', get_theme_file_uri( 'assets/js/audience-tabs.js' ), array(), $version, array( 'strategy' => 'defer', 'in_footer' => true ) );
    wp_localize_script( 'bcgov-clarity-audience-tabs', 'bcgovClarityAudienceTabsLabels', array( 'group' => __( 'Audience guidance', 'bcgov-clarity' ), 'tab' => __( 'Tab', 'bcgov-clarity' ) ) );
    wp_register_style( 'bcgov-clarity-audience-tabs', get_theme_file_uri( 'assets/css/audience-tabs.css' ), array( 'bcgov-clarity-components' ), $version );
    register_block_type( 'bcgov-clarity/audience-tabs', array(
        'description' => __( 'Labelled tabs containing editable text, blocks and patterns. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Audience tabs', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'index-card',
        'attributes' => array( 'label' => array( 'type' => 'string', 'default' => 'Audience guidance' ), 'presentation' => array( 'type' => 'string', 'enum' => array( 'underlined', 'framed' ), 'default' => 'underlined' ) ),
        'supports' => array( 'html' => false, 'anchor' => true ), 'editor_script' => 'bcgov-clarity-component-blocks',
        'style' => 'bcgov-clarity-audience-tabs', 'view_script' => 'bcgov-clarity-audience-tabs',
    ) );
    register_block_type( 'bcgov-clarity/audience-panel', array(
        'description' => __( 'One named audience tab with editable content. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Audience tab', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'excerpt-view',
        'attributes' => array( 'headingLevel' => bcgov_clarity_heading_level_attribute(), 'title' => array( 'type' => 'string', 'source' => 'html', 'selector' => '.bc-audience-panel-title', 'default' => '' ) ),
        'parent' => array( 'bcgov-clarity/audience-tabs' ), 'supports' => array( 'html' => false, 'anchor' => true, 'reusable' => false ),
        'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
    register_block_type( 'bcgov-clarity/step', array(
        'description' => __( 'One editable step in an ordered process. Included with this site\'s theme.', 'bcgov-clarity' ),
        'api_version' => 3, 'title' => __( 'Step', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'icon' => 'editor-ol',
        'parent' => array( 'bcgov-clarity/steps' ), 'supports' => array( 'html' => false, 'reusable' => false ),
        'editor_script' => 'bcgov-clarity-component-blocks',
    ) );
} );

add_action( 'after_setup_theme', function () {
    add_theme_support( 'editor-styles' );
    add_editor_style( 'assets/css/editor.css' );
} );

add_action( 'enqueue_block_editor_assets', function () {
    wp_add_inline_script( 'bcgov-clarity-editor-tools', 'window.bcgovClarityIconOptions = ' . wp_json_encode( bcgov_clarity_icon_options() ) . ';', 'before' );
    wp_enqueue_script( 'bcgov-clarity-editor-tools' );
    wp_enqueue_style( 'bcgov-clarity-editor-ui', get_theme_file_uri( 'assets/css/editor-ui.css' ), array(), wp_get_theme()->get( 'Version' ) );
} );

add_action( 'enqueue_block_assets', function () {
    wp_enqueue_style( 'bcgov-clarity-components', get_theme_file_uri( 'assets/css/components.css' ), array( 'bcgov-clarity-page-templates' ), wp_get_theme()->get( 'Version' ) );
    wp_enqueue_style( 'bcgov-clarity-banners', get_theme_file_uri( 'assets/css/banners.css' ), array( 'bcgov-clarity-components' ), wp_get_theme()->get( 'Version' ) );
    wp_enqueue_style( 'bcgov-clarity-framework', get_theme_file_uri( 'assets/css/page-framework.css' ), array( 'bcgov-clarity-banners' ), wp_get_theme()->get( 'Version' ) );
} );

function bcgov_clarity_component_svg( $name ) {
    // Keep saved theme identifiers stable and reuse their fixed artwork mapping.
    static $names = null;
    if ( null === $names ) $names = wp_list_pluck( bcgov_clarity_component_icons(), 'name' );
    return bcgov_clarity_font_awesome_svg( $names[ $name ] ?? 'circle-info' );
}

/** Match only the status symbol directly owned by a notice Group. */
function bcgov_clarity_notice_icon( $classes ) {
    $names = preg_split( '/\s+/', trim( (string) $classes ) );
    if ( ! in_array( 'bc-notice', $names, true ) ) { return ''; }
    foreach ( array( 'bc-notice-error' => 'error', 'bc-notice-success' => 'check', 'bc-notice-warning' => 'warning' ) as $class => $icon ) {
        if ( in_array( $class, $names, true ) ) { return $icon; }
    }
    return 'info';
}
add_filter( 'render_block_data', function ( $parsed, $source, $parent ) {
    if ( 'bcgov-clarity/icon' === ( $parsed['blockName'] ?? '' ) && $parent instanceof WP_Block && 'core/group' === $parent->name ) {
        $icon = bcgov_clarity_notice_icon( $parent->attributes['className'] ?? '' );
        if ( $icon ) { $parsed['attrs']['icon'] = $icon; }
    }
    return $parsed;
}, 10, 3 );

function bcgov_clarity_render_icon( $attributes ) {
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-component-icon' ) ) . ' aria-hidden="true">' . bcgov_clarity_component_svg( $attributes['icon'] ?? 'info' ) . '</div>';
}

function bcgov_clarity_render_accordion_controls() {
    $editor = defined( 'REST_REQUEST' ) && REST_REQUEST;
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-accordion-controls' ) ) . ' data-bc-accordion-controls data-expanded-message="' . esc_attr__( 'All sections expanded.', 'bcgov-clarity' ) . '" data-collapsed-message="' . esc_attr__( 'All sections collapsed.', 'bcgov-clarity' ) . '"' . ( $editor ? '' : ' hidden' ) . '><div class="bc-accordion-actions"><button type="button" data-bc-expand-all' . ( $editor ? ' disabled' : '' ) . '>' . esc_html__( 'Expand all', 'bcgov-clarity' ) . '</button><span aria-hidden="true">|</span><button type="button" data-bc-collapse-all' . ( $editor ? ' disabled' : '' ) . '>' . esc_html__( 'Collapse all', 'bcgov-clarity' ) . '</button></div><span class="screen-reader-text" data-bc-accordion-status aria-live="polite"></span></div>';
}

function bcgov_clarity_render_last_updated( $attributes, $content, $block ) {
    $id = isset( $block->context['postId'] ) ? absint( $block->context['postId'] ) : get_the_ID();
    $post = get_post( $id );
    $date = bcgov_clarity_updated_date( $post );
    if ( ! $date ) {
        return bcgov_clarity_empty_preview( __( 'The page layout displays this date automatically when enabled. It uses the last saved modification date.', 'bcgov-clarity' ) );
    }
    return '<div ' . get_block_wrapper_attributes( array( 'class' => 'bc-last-updated' ) ) . '>' . bcgov_clarity_component_svg( 'calendar' ) . '<p>' . esc_html__( 'Last updated:', 'bcgov-clarity' ) . ' ' . $date . '</p></div>';
}

require_once get_theme_file_path( 'inc/pattern-components.php' );

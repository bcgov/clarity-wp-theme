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

/** Stable saved IDs and artwork names. Registration and rendering need no picker labels. */
function bcgov_clarity_icon_names() {
    static $names = array(
        'accessibility' => 'universal-access',
        'onboarding' => 'user-plus',
        'agreement' => 'handshake',
        'right-to-bracket' => 'right-to-bracket',
        'arrow-right' => 'arrow-right',
        'award' => 'award',
        'umbrella-beach' => 'umbrella-beach',
        'book' => 'book-open',
        'briefcase' => 'briefcase',
        'business-time' => 'business-time',
        'building' => 'building',
        'bus-simple' => 'bus-simple',
        'calculator' => 'calculator',
        'calendar' => 'calendar-days',
        'calendar-check' => 'calendar-check',
        'chart' => 'chart-line',
        'chat' => 'comment-dots',
        'check' => 'circle-check',
        'wallet' => 'money-check-dollar',
        'hierarchy' => 'sitemap',
        'clipboard' => 'clipboard-list',
        'clipboard-check' => 'clipboard-check',
        'clock' => 'clock',
        'community' => 'people-group',
        'compass' => 'compass',
        'contact' => 'envelope',
        'plane-departure' => 'plane-departure',
        'document' => 'file-lines',
        'signature' => 'file-signature',
        'download' => 'download',
        'transitions' => 'person-walking-arrow-right',
        'ergonomics' => 'chair',
        'error' => 'circle-xmark',
        'external-link' => 'arrow-up-right-from-square',
        'family' => 'people-roof',
        'flag' => 'flag',
        'folder' => 'folder',
        'gavel' => 'gavel',
        'globe' => 'globe',
        'bank' => 'building-columns',
        'graduation' => 'graduation-cap',
        'hand-holding-heart' => 'hand-holding-heart',
        'healthcare' => 'stethoscope',
        'heart' => 'heart',
        'help' => 'circle-question',
        'home' => 'house',
        'bed-pulse' => 'bed-pulse',
        'hourglass-half' => 'hourglass-half',
        'house-user' => 'house-user',
        'info' => 'circle-info',
        'file-invoice-dollar' => 'file-invoice-dollar',
        'joining' => 'person-circle-plus',
        'key' => 'key',
        'laptop' => 'laptop',
        'leaf' => 'leaf',
        'leaving' => 'door-open',
        'lightbulb' => 'lightbulb',
        'link' => 'link',
        'location' => 'location-dot',
        'lock' => 'lock',
        'newspaper' => 'newspaper',
        'pen' => 'pen',
        'people' => 'users',
        'person' => 'user',
        'user-check' => 'user-check',
        'user-tie' => 'user-tie',
        'phone' => 'phone',
        'chart-pie' => 'chart-pie',
        'piggy-bank' => 'piggy-bank',
        'baby-carriage' => 'baby-carriage',
        'ranking-star' => 'ranking-star',
        'receipt' => 'receipt',
        'refresh' => 'arrows-rotate',
        'remote-work' => 'house-laptop',
        'suitcase-rolling' => 'suitcase-rolling',
        'rules' => 'scale-balanced',
        'search' => 'magnifying-glass',
        'seedling' => 'seedling',
        'settings' => 'sliders',
        'shield' => 'shield-halved',
        'signs-post' => 'signs-post',
        'comments' => 'comments',
        'stamp' => 'stamp',
        'star' => 'star',
        'tools' => 'screwdriver-wrench',
        'upload' => 'upload',
        'warning' => 'triangle-exclamation',
        'wheelchair' => 'wheelchair',
        'relationships' => 'people-arrows',
    );
    return $names;
}

/** Translate and sort only for callers requesting the editor catalogue. */
function bcgov_clarity_component_icons() {
    $icons = array(
        'info' => array( 'label' => __( 'Information', 'bcgov-clarity' ), 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, information notice, about, details, note', 'bcgov-clarity' ) ),
        'warning' => array( 'label' => __( 'Warning', 'bcgov-clarity' ), 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, warning notice, caution, risk, hazard, alert', 'bcgov-clarity' ) ),
        'check' => array( 'label' => __( 'Check mark', 'bcgov-clarity' ), 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, success notice, complete, done, approved, eligible, confirmed', 'bcgov-clarity' ) ),
        'error' => array( 'label' => __( 'Error', 'bcgov-clarity' ), 'group' => __( 'Status', 'bcgov-clarity' ), 'keywords' => __( 'status, error notice, problem, denied, cancelled, outage', 'bcgov-clarity' ) ),
        'document' => array( 'label' => __( 'Document', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'form, application, letter, PDF, report, file, paperwork, policy', 'bcgov-clarity' ) ),
        'clock' => array( 'label' => __( 'Clock', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'time, hours, wait times, processing time, office hours, duration', 'bcgov-clarity' ) ),
        'contact' => array( 'label' => __( 'Contact', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'email, mail, mailing address, letter, inbox, newsletter, subscribe', 'bcgov-clarity' ) ),
        'location' => array( 'label' => __( 'Location', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'office, address, map, in person, directions, region, service centre', 'bcgov-clarity' ) ),
        'calendar' => array( 'label' => __( 'Calendar', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'dates, deadlines, events, schedule, appointment, booking, holidays', 'bcgov-clarity' ) ),
        'search' => array( 'label' => __( 'Search', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'find, look up, browse, explore, investigate', 'bcgov-clarity' ) ),
        'briefcase' => array( 'label' => __( 'Briefcase / jobs', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'jobs, careers, employment, work, hiring, business', 'bcgov-clarity' ) ),
        'book' => array( 'label' => __( 'Book / learning', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'learning, training, course, lesson, manual, guide, handbook, policy, reading', 'bcgov-clarity' ) ),
        'heart' => array( 'label' => __( 'Heart / well-being', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'health, well-being, benefits, care, mental health, wellness, volunteering', 'bcgov-clarity' ) ),
        'laptop' => array( 'label' => __( 'Laptop / telework', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'online, telework, remote work, IT, tech, digital, computer, online service', 'bcgov-clarity' ) ),
        'chart' => array( 'label' => __( 'Chart / performance', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'performance, reports, data, statistics, results, budget, trends', 'bcgov-clarity' ) ),
        'people' => array( 'label' => __( 'People / team', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'team, groups, community, staff, families, public, partners', 'bcgov-clarity' ) ),
        'person' => array( 'label' => __( 'Person / profile', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'profile, account, individual, employee, citizen, my information', 'bcgov-clarity' ) ),
        'settings' => array( 'label' => __( 'Settings', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'options, preferences, account settings, configure', 'bcgov-clarity' ) ),
        'shield' => array( 'label' => __( 'Shield / safety', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'safety, security, protection, emergency, insurance, coverage', 'bcgov-clarity' ) ),
        'lock' => array( 'label' => __( 'Lock / privacy', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'privacy, secure, confidential, personal information, password', 'bcgov-clarity' ) ),
        'key' => array( 'label' => __( 'Key / access', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'access, sign in, login, permissions, BCeID, credentials', 'bcgov-clarity' ) ),
        'home' => array( 'label' => __( 'Home', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'home page, housing, rent, residence, family home', 'bcgov-clarity' ) ),
        'phone' => array( 'label' => __( 'Phone', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'call, contact centre, hotline, telephone, mobile', 'bcgov-clarity' ) ),
        'chat' => array( 'label' => __( 'Chat / feedback', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'feedback, questions, comments, survey, engagement, consultation, discussion', 'bcgov-clarity' ) ),
        'help' => array( 'label' => __( 'Help / question', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'support, questions, FAQ, assistance, service desk', 'bcgov-clarity' ) ),
        'download' => array( 'label' => __( 'Download', 'bcgov-clarity' ), 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'files to save, forms, templates, PDF, download', 'bcgov-clarity' ) ),
        'upload' => array( 'label' => __( 'Upload', 'bcgov-clarity' ), 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'submit documents, send files, attach', 'bcgov-clarity' ) ),
        'external-link' => array( 'label' => __( 'External link', 'bcgov-clarity' ), 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'other websites, external site, partner site', 'bcgov-clarity' ) ),
        'arrow-right' => array( 'label' => __( 'Arrow right / go to', 'bcgov-clarity' ), 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'next, go to, start, continue, get started', 'bcgov-clarity' ) ),
        'link' => array( 'label' => __( 'Link', 'bcgov-clarity' ), 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'related links, resources, connect', 'bcgov-clarity' ) ),
        'globe' => array( 'label' => __( 'Globe / website', 'bcgov-clarity' ), 'group' => __( 'Links and files', 'bcgov-clarity' ), 'keywords' => __( 'website, international, world, travel, languages, immigration', 'bcgov-clarity' ) ),
        'folder' => array( 'label' => __( 'Folder / resources', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'resources, files, collection, records, archive, library', 'bcgov-clarity' ) ),
        'clipboard' => array( 'label' => __( 'Clipboard / checklist', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'checklist, requirements, eligibility, tasks, survey, assessment, inspection', 'bcgov-clarity' ) ),
        'wallet' => array( 'label' => __( 'Cheque / pay', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'cheque, check, dollar sign, bank payment, payroll, pay, salary, payments, fees, money, costs, benefits, financial help, direct deposit, wallet, cheque book', 'bcgov-clarity' ) ),
        'bank' => array( 'label' => __( 'Government', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'pension, government, building, legislature, laws, finance, institution, bank, Bank / pension', 'bcgov-clarity' ) ),
        'award' => array( 'label' => __( 'Award / recognition', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'recognition, achievement, awards, certification, excellence', 'bcgov-clarity' ) ),
        'graduation' => array( 'label' => __( 'Graduation / training', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'training, education, courses, school, students, post-secondary, apprenticeship', 'bcgov-clarity' ) ),
        'building' => array( 'label' => __( 'Building / workplace', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'building, office block, windows, offices, workplace, facilities, workplace presence, office space, locations, premises, ministry, government, facility, business, organization', 'bcgov-clarity' ) ),
        'lightbulb' => array( 'label' => __( 'Light bulb / ideas', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'ideas, tips, innovation, suggestions, how it works', 'bcgov-clarity' ) ),
        'leaf' => array( 'label' => __( 'Leaf / environment', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'environment, sustainability, nature, climate, parks, agriculture', 'bcgov-clarity' ) ),
        'accessibility' => array( 'label' => __( 'Accessibility', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'accessible formats, accommodations, disability, inclusion, barriers', 'bcgov-clarity' ) ),
        'tools' => array( 'label' => __( 'Tools', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'tools, maintenance, repairs, resources, toolkit, trades', 'bcgov-clarity' ) ),
        'star' => array( 'label' => __( 'Star / favourite', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'featured, popular, favourite, highlights, top tasks', 'bcgov-clarity' ) ),
        'refresh' => array( 'label' => __( 'Refresh / update', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'updates, renewals, changes, renew, reapply, recent changes', 'bcgov-clarity' ) ),
        'healthcare' => array( 'label' => __( 'Healthcare', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'health, healthcare, dental benefits, health benefits, illness, disability, medical documentation, medical, return to work, stethoscope', 'bcgov-clarity' ) ),
        'rules' => array( 'label' => __( 'Rules and rights', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'policies, agreements, labour relations, grievances, ethics, employment standards, rules, rights, law, laws, formal resolution, dispute', 'bcgov-clarity' ) ),
        'signature' => array( 'label' => __( 'Document to sign', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'forms, agreements, applications, approvals, employment records, complete, sign, signature, submit documents, file signature', 'bcgov-clarity' ) ),
        'onboarding' => array( 'label' => __( 'Add person', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'hiring, onboarding, adding employees, recruitment, enrolment, enrollment, joining, add person, new employee', 'bcgov-clarity' ) ),
        'leaving' => array( 'label' => __( 'Leaving', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'retirement, leaving, resignation, departures, transitions, offboarding, exit, employment end', 'bcgov-clarity' ) ),
        'agreement' => array( 'label' => __( 'Agreement', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'workplace accommodations, conflict resolution, employee relations, coaching, support, agreements, collaboration, negotiated processes, negotiation, mediation, handshake', 'bcgov-clarity' ) ),
        'remote-work' => array( 'label' => __( 'Remote work', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'telework, remote work, flexible work, hybrid, hybrid arrangements, home office, work from home, working from home', 'bcgov-clarity' ) ),
        'community' => array( 'label' => __( 'Community', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'community, inclusion, culture, teams, employee networks, belonging, diversity, groups', 'bcgov-clarity' ) ),
        'transitions' => array( 'label' => __( 'Employment transitions', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'employment transitions, leaving a role, offboarding, resignation, departures, retirement, career transitions', 'bcgov-clarity' ) ),
        'joining' => array( 'label' => __( 'Joining', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'joining, onboarding, hiring, recruitment, enrolment, enrollment, new employee, new member, person circle plus', 'bcgov-clarity' ) ),
        'relationships' => array( 'label' => __( 'Workplace relationships', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'workplace relationships, conflict resolution, mediation, labour relations, consultation, interpersonal issues, disagreement, resolution, people-arrows-left-right', 'bcgov-clarity' ) ),
        'family' => array( 'label' => __( 'Family responsibilities', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'family responsibilities, parental leave, adoption, family responsibility leave, dependent support, dependents, family benefits, household, caregiving, child care', 'bcgov-clarity' ) ),
        'hierarchy' => array( 'label' => __( 'Classification and hierarchy', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'job classification, classification, organizational levels, reporting structures, employment categories, hierarchy, organization chart, reporting relationships', 'bcgov-clarity' ) ),
        'ergonomics' => array( 'label' => __( 'Ergonomics', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'ergonomics, ergonomic assessments, seating, workstation setup, physical workspace adjustments, chair, desk', 'bcgov-clarity' ) ),
        'receipt' => array( 'label' => __( 'Receipt / expenses', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'receipt, paper slip, itemized bill, expenses, reimbursement, proof of purchase, purchases, travel claims, payment records', 'bcgov-clarity' ) ),
        'calculator' => array( 'label' => __( 'Calculator / estimates', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'calculator, keypad, numbers, calculations, estimate, pay estimate, deductions, tax, pension estimate, budgeting, costing', 'bcgov-clarity' ) ),
        'pen' => array( 'label' => __( 'Pen / writing', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'pen, nib, writing, write, edit, drafting, signature, sign, forms, applications, consent, content', 'bcgov-clarity' ) ),
        'hand-holding-heart' => array( 'label' => __( 'Hand and heart / care', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'hand, palm, heart, care, caregiving, compassion, employee assistance, counselling, counseling, compassionate leave, support, volunteering, donations', 'bcgov-clarity' ) ),
        'suitcase-rolling' => array( 'label' => __( 'Rolling suitcase / travel', 'bcgov-clarity' ), 'group' => __( 'Travel and places', 'bcgov-clarity' ), 'keywords' => __( 'suitcase, rolling luggage, wheels, baggage, travel, business travel, relocation, moving, travel arrangements, trips', 'bcgov-clarity' ) ),
        'umbrella-beach' => array( 'label' => __( 'Beach umbrella / vacation', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'beach umbrella, parasol, sand, vacation, holidays, annual leave, time off, vacation planning, rest', 'bcgov-clarity' ) ),
        'compass' => array( 'label' => __( 'Compass / guidance', 'bcgov-clarity' ), 'group' => __( 'Travel and places', 'bcgov-clarity' ), 'keywords' => __( 'compass, needle, directions, orientation, navigation, guidance, planning, career exploration, career development, onboarding', 'bcgov-clarity' ) ),
        'bus-simple' => array( 'label' => __( 'Bus / transit', 'bcgov-clarity' ), 'group' => __( 'Travel and places', 'bcgov-clarity' ), 'keywords' => __( 'bus, transit vehicle, public transit, transportation, commute, commuting, bus pass, sustainable travel, transportation benefits', 'bcgov-clarity' ) ),
        'flag' => array( 'label' => __( 'Flag / milestones', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'flag, banner, pole, milestone, goals, objectives, priorities, reporting concerns, flag an issue, achievements', 'bcgov-clarity' ) ),
        'gavel' => array( 'label' => __( 'Gavel / decisions', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'gavel, judge hammer, law, legal, court, hearing, tribunal, appeals, decisions, adjudication, dispute resolution, discipline', 'bcgov-clarity' ) ),
        'seedling' => array( 'label' => __( 'Seedling / growth', 'bcgov-clarity' ), 'group' => __( 'General', 'bcgov-clarity' ), 'keywords' => __( 'seedling, sprout, young plant, leaves, growth, development, sustainability, environment, learning, early career, mentoring', 'bcgov-clarity' ) ),
        'user-tie' => array( 'label' => __( 'Person with tie / leadership', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'person, user, tie, suit, leadership, manager, supervisor, executive, professional development, management, careers', 'bcgov-clarity' ) ),
        'newspaper' => array( 'label' => __( 'Newspaper / news', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'newspaper, newsprint, headlines, articles, news, announcements, updates, bulletins, communications, publications', 'bcgov-clarity' ) ),
        'signs-post' => array( 'label' => __( 'Signpost / choices', 'bcgov-clarity' ), 'group' => __( 'Travel and places', 'bcgov-clarity' ), 'keywords' => __( 'signpost, directional signs, arrows, directions, choices, pathways, next steps, service navigation, referrals, career paths', 'bcgov-clarity' ) ),
        'plane-departure' => array( 'label' => __( 'Departing plane / travel', 'bcgov-clarity' ), 'group' => __( 'Travel and places', 'bcgov-clarity' ), 'keywords' => __( 'airplane, aeroplane, aircraft, taking off, departure, flight, air travel, business travel, travel approval, travel booking', 'bcgov-clarity' ) ),
        'ranking-star' => array( 'label' => __( 'Ranking and star / recognition', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'podium, ranking, star, recognition, awards, achievement, excellence, merit, performance, career progression', 'bcgov-clarity' ) ),
        'piggy-bank' => array( 'label' => __( 'Piggy bank / savings', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'piggy bank, pig, coin slot, savings, pension, retirement planning, financial well-being, savings plans, financial planning', 'bcgov-clarity' ) ),
        'comments' => array( 'label' => __( 'Speech bubbles / conversations', 'bcgov-clarity' ), 'group' => __( 'Contact and help', 'bcgov-clarity' ), 'keywords' => __( 'speech bubbles, two comments, conversation, dialogue, discussion, consultation, engagement, workplace relationships, feedback, conflict resolution', 'bcgov-clarity' ) ),
        'stamp' => array( 'label' => __( 'Stamp / authorization', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'rubber stamp, seal, authorization, certification, official records, approval, delegation, verified documents, attestations', 'bcgov-clarity' ) ),
        'clipboard-check' => array( 'label' => __( 'Clipboard and check / verification', 'bcgov-clarity' ), 'group' => __( 'Information and documents', 'bcgov-clarity' ), 'keywords' => __( 'clipboard, checklist, check mark, completed assessment, verification, compliance, inspections, requirements, onboarding checklist, audit', 'bcgov-clarity' ) ),
        'calendar-check' => array( 'label' => __( 'Calendar and check / scheduled', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'calendar, check mark, confirmed date, appointment, booking, approved leave, scheduled event, attendance, availability', 'bcgov-clarity' ) ),
        'file-invoice-dollar' => array( 'label' => __( 'Invoice / billing', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'invoice, document, file, dollar sign, bill, billing, accounts payable, procurement, purchasing, supplier payment, payment request', 'bcgov-clarity' ) ),
        'chart-pie' => array( 'label' => __( 'Pie chart / breakdown', 'bcgov-clarity' ), 'group' => __( 'Money', 'bcgov-clarity' ), 'keywords' => __( 'pie chart, circle, segments, proportions, allocation, spending, budget, distribution, data, statistics, workforce reporting', 'bcgov-clarity' ) ),
        'user-check' => array( 'label' => __( 'Person and check / eligibility', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'person, user, check mark, eligibility, verification, approved applicant, enrolment, enrollment, employee records, screening, attendance', 'bcgov-clarity' ) ),
        'hourglass-half' => array( 'label' => __( 'Hourglass / waiting', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'hourglass, sand timer, half full, waiting, pending, processing time, service standards, deadlines, temporary arrangements, time remaining', 'bcgov-clarity' ) ),
        'right-to-bracket' => array( 'label' => __( 'Arrow into doorway / sign in', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'arrow, right arrow, bracket, doorway, enter, sign in, log in, login, access, employee portal, account, self service', 'bcgov-clarity' ) ),
        'bed-pulse' => array( 'label' => __( 'Hospital bed / medical leave', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'bed, hospital bed, pulse, medical, hospitalization, hospitalisation, recovery, illness, sick leave, medical leave, health care', 'bcgov-clarity' ) ),
        'wheelchair' => array( 'label' => __( 'Wheelchair / mobility access', 'bcgov-clarity' ), 'group' => __( 'Safety, privacy and access', 'bcgov-clarity' ), 'keywords' => __( 'wheelchair, person seated, wheels, mobility, accessible facilities, accessibility, mobility assistance, disability, workplace accommodation', 'bcgov-clarity' ) ),
        'baby-carriage' => array( 'label' => __( 'Pram / parental leave', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'baby carriage, pram, stroller, infant, baby, parenting, parental leave, maternity leave, adoption, new parents, child care', 'bcgov-clarity' ) ),
        'house-user' => array( 'label' => __( 'House and person / home', 'bcgov-clarity' ), 'group' => __( 'Work and people', 'bcgov-clarity' ), 'keywords' => __( 'house, person, user, home, housing, residence, household, home working, remote work, family responsibilities, housing support', 'bcgov-clarity' ) ),
        'business-time' => array( 'label' => __( 'Briefcase and clock / work time', 'bcgov-clarity' ), 'group' => __( 'Dates and time', 'bcgov-clarity' ), 'keywords' => __( 'briefcase, clock, work time, business hours, work schedule, working hours, overtime, time reporting, flexible schedules, scheduling', 'bcgov-clarity' ) ),
    );
    $graphics = bcgov_clarity_font_awesome_icons();
    $names = bcgov_clarity_icon_names();
    foreach ( $icons as $id => &$icon ) {
        $icon['name'] = $names[ $id ];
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
        'icon' => array( 'title' => __( 'Component icon', 'bcgov-clarity' ), 'icon' => 'info', 'description' => __( 'A decorative icon accompanying a heading or message.', 'bcgov-clarity' ), 'category' => 'bcgov-clarity-components', 'attributes' => array( 'icon' => array( 'type' => 'string', 'enum' => array_keys( bcgov_clarity_icon_names() ), 'default' => 'info' ) ) ),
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
        'attributes' => array( 'headingLevel' => bcgov_clarity_heading_level_attribute(), 'title' => array( 'type' => 'string', 'source' => 'html', 'selector' => '.bc-tab-panel-title', 'default' => '' ) ),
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
    $names = bcgov_clarity_icon_names();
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

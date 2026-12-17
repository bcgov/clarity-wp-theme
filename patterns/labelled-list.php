<?php
/**
 * Title: Labelled list
 * Slug: bcgov-clarity/labelled-list
 * Categories: bcgov-clarity-lists, bcgov-clarity-text
 * Keywords: labelled list, labeled list, description list, definition list, terms, details, employee groups, eligibility
 * Post Types: page, post, wp_template, wp_template_part
 * Description: Pair each label with an explanation, links or a list. Labels move above the details in narrow spaces. Included with this site's theme.
 * Viewport Width: 832
 * Inserter: yes
 */
defined( 'ABSPATH' ) || exit;
?>
<!-- wp:group {"className":"bc-pattern","layout":{"type":"default"},"metadata":{"name":"Labelled list"}} -->
<div class="wp-block-group bc-pattern"><!-- wp:heading {"placeholder":"Section heading"} -->
<h2 class="wp-block-heading"></h2>
<!-- /wp:heading -->

<!-- wp:bcgov-clarity/labelled-list -->
<dl class="wp-block-bcgov-clarity-labelled-list bc-labelled-list"><?php for ( $row = 0; $row < 2; $row++ ) : ?><!-- wp:bcgov-clarity/labelled-row -->
<div class="wp-block-bcgov-clarity-labelled-row bc-labelled-row"><dt class="bc-labelled-term"></dt><dd class="bc-labelled-details"><!-- wp:paragraph {"placeholder":"Add details"} -->
<p></p>
<!-- /wp:paragraph --></dd></div>
<!-- /wp:bcgov-clarity/labelled-row --><?php endfor; ?></dl>
<!-- /wp:bcgov-clarity/labelled-list --></div>
<!-- /wp:group -->

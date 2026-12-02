<?php
/**
 * Title: Contact: structured details
 * Slug: bcgov-clarity/contact-details
 * Categories: bcgov-clarity-contact
 * Keywords: contact, support, help, email, telephone, phone, address, location, hours, office, contact details
 * Post Types: page, post, wp_template, wp_template_part
 * Description: A contact panel with separately editable email, phone, address and hours, using the shared Font Awesome icons. Remove methods that do not apply. Included with this site's theme.
 * Viewport Width: 1100
 * Inserter: yes
 */
defined( 'ABSPATH' ) || exit;
?>
<!-- wp:group {"className":"bc-pattern","layout":{"type":"default"},"metadata":{"name":"Contact: structured details"}} -->
<div class="wp-block-group bc-pattern"><!-- wp:group {"className":"bc-component-support bc-structured-contact","layout":{"type":"default"},"metadata":{"name":"Contact details"}} -->
<div class="wp-block-group bc-component-support bc-structured-contact"><!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Contact the office</h3><!-- /wp:heading -->
<!-- wp:paragraph --><p>Contact this team for help with your application or questions about the service.</p><!-- /wp:paragraph -->
<!-- wp:group {"className":"bc-contact-details","layout":{"type":"default"},"metadata":{"name":"Contact methods"}} -->
<div class="wp-block-group bc-contact-details">
<!-- wp:group {"className":"bc-contact-method","layout":{"type":"default"},"metadata":{"name":"Email"}} --><div class="wp-block-group bc-contact-method"><!-- wp:bcgov-clarity/icon {"icon":"contact"} /--><!-- wp:paragraph --><p><strong>Email</strong><br><a href="mailto:office@example.com">office@example.com</a></p><!-- /wp:paragraph --></div><!-- /wp:group -->
<!-- wp:group {"className":"bc-contact-method","layout":{"type":"default"},"metadata":{"name":"Phone"}} --><div class="wp-block-group bc-contact-method"><!-- wp:bcgov-clarity/icon {"icon":"phone"} /--><!-- wp:paragraph --><p><strong>Phone</strong><br><a href="tel:+18005550100">1-800-555-0100</a></p><!-- /wp:paragraph --></div><!-- /wp:group -->
<!-- wp:group {"className":"bc-contact-method","layout":{"type":"default"},"metadata":{"name":"Address"}} --><div class="wp-block-group bc-contact-method"><!-- wp:bcgov-clarity/icon {"icon":"location"} /--><!-- wp:paragraph --><p><strong>Address</strong><br>Street address<br>City, province and postal code</p><!-- /wp:paragraph --></div><!-- /wp:group -->
<!-- wp:group {"className":"bc-contact-method","layout":{"type":"default"},"metadata":{"name":"Hours"}} --><div class="wp-block-group bc-contact-method"><!-- wp:bcgov-clarity/icon {"icon":"clock"} /--><!-- wp:paragraph --><p><strong>Hours</strong><br>Monday to Friday, 8:30 am to 4:30 pm<br>Time zone and holiday closures</p><!-- /wp:paragraph --></div><!-- /wp:group -->
</div><!-- /wp:group --></div><!-- /wp:group --></div><!-- /wp:group -->

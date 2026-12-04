(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    function clean(value) { return String(value || '').replace(/\s+/g, ' ').trim(); }
    function excerpt(value) { var text = clean(value); return text.length > 100 ? text.slice(0, 97) + '…' : text; }
    function sampleHost(host) {
        return ['example.com', 'example.org', 'example.net', 'example.invalid'].some(function (domain) { return host === domain || host.endsWith('.' + domain); });
    }
    /** Analyze inert rendered markup; no resources are loaded or links requested. */
    function analyze(html, options) {
        options = options || {};
        var template = document.createElement('template');
        template.innerHTML = html;
        var root = template.content, issues = [], headings = [], total = 0, previous = 1, nodes = 0, limited = false;
        var textGroups = new Map();
        var ids = new Set(['main-content']), names = new Map();
        root.querySelectorAll('[id]').forEach(function (node) { ids.add(node.id); if (!names.has(node.id)) names.set(node.id, clean(node.textContent)); });
        function add(kind, code, message, value) {
            total++;
            if (issues.length < 50) issues.push({ kind: kind, code: code, message: message, excerpt: excerpt(value) });
        }
        if (!clean(options.title)) add('headings', 'page-title', __('Add a page title.'), '');
        var walker = document.createTreeWalker(root, 5); // Element and text nodes, in reading order.
        var node;
        while ((node = walker.nextNode())) {
            if (++nodes > 30000) { limited = true; break; }
            var element = node.nodeType === 1 ? node : node.parentElement;
            if (element && element.closest('script,style,code,pre,svg,template,textarea')) continue;
            if (node.nodeType === 1) {
                var name = node.tagName;
                if (/^H[1-6]$/.test(name)) {
                    var level = Number(name.slice(1)), text = clean(node.textContent);
                    if (headings.length < 200) headings.push({ level: level, text: excerpt(text) });
                    else limited = true;
                    if (!text) add('headings', 'empty-heading', __('Remove the unused heading or give it a name.'), name);
                    if (level === 1) add('headings', 'body-h1', __('The page title supplies Heading 1. Check whether this content heading should use another level.'), text);
                    else if (level > previous + 1) add('headings', 'heading-gap', wp.i18n.sprintf(__('Heading %1$d follows Heading %2$d. Check the section hierarchy.'), level, previous), text);
                    if (text) previous = level;
                }
                if (name === 'A') {
                    var href = clean(node.getAttribute('href'));
                    var image = node.querySelector('img[alt]');
                    var labelled = clean(node.getAttribute('aria-labelledby')).split(' ').map(function (id) { return names.get(id) || ''; }).join(' ');
                    var label = clean(node.getAttribute('aria-label')) || clean(labelled) || clean(node.textContent) || clean(image && image.alt);
                    // An id-only anchor can be a target without being a link.
                    if (!node.hasAttribute('href') && node.id) continue;
                    if (!href || href === '#') add('links', 'missing-destination', href === '#' ? __('Check this link: its destination is #.') : __('Add a destination for this link.'), label);
                    if (!label) add('links', 'empty-link', __('Give this link descriptive text or an accessible name.'), href);
                    if (/^(?:javascript|vbscript|data):/i.test(href)) add('links', 'link-scheme', __('Check this link: its destination uses an unsafe URL scheme.'), label);
                    if (href.length > 1 && href.charAt(0) === '#') {
                        var anchor;
                        try { anchor = decodeURIComponent(href.slice(1)); } catch (error) { anchor = ''; }
                        if (!ids.has(anchor)) add('links', 'missing-anchor', __('Check this anchor: no matching target was found in the reviewed content. It may belong to a template.'), href);
                    }
                    if (/^(?:https?:)?\/\//i.test(href)) {
                        try { if (sampleHost(new URL(href, options.baseUrl || window.location.href).hostname.toLowerCase())) add('links', 'example-destination', __('Check this link: it uses an example website address.'), label || href); }
                        catch (error) { add('links', 'invalid-destination', __('Check this link: its website address could not be read.'), href); }
                    }
                }
            } else {
                var owner = element && element.closest('p,li,th,td,summary,figcaption,h1,h2,h3,h4,h5,h6') || node.parentNode;
                if (!textGroups.has(owner)) textGroups.set(owner, []);
                textGroups.get(owner).push(node.nodeValue);
            }
        }
        textGroups.forEach(function (parts) {
            var content = clean(parts.join(''));
            if (/\blorem ipsum\b|\[(?:add|insert|replace)\b[^\]]*\]|\badd file size\b/i.test(content)) add('sample', 'sample-text', __('Check for unfinished sample text.'), content);
        });
        return { issues: issues, total: total, headings: headings, limited: limited };
    }
    function ReviewPanel() {
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor');
            return { id: window.bcPageWorkflow && window.bcPageWorkflow.page ? window.bcPageWorkflow.page.source_id : editor.getCurrentPostId(), type: editor.getCurrentPostType(), blocks: select('core/block-editor').getBlocks(), title: editor.getEditedPostAttribute('title') || '', introduction: editor.getEditedPostAttribute('excerpt') || '' };
        }, []);
        var state = wp.element.useState(null), report = state[0], setReport = state[1];
        var running = wp.element.useState(false), busy = running[0], setBusy = running[1];
        var failure = wp.element.useState(''), error = failure[0], setError = failure[1];
        var request = wp.element.useRef(null);
        wp.element.useEffect(function () {
            setReport(null); setError(''); setBusy(false);
            return function () { if (request.current) request.current.abort(); request.current = null; };
        }, [data.id]);
        if ((window.bcgovClarityReviewTypes || ['page']).indexOf(data.type) === -1) return null;
        var Panel = wp.editor.PluginDocumentSettingPanel || wp.editPost.PluginDocumentSettingPanel;
        var stale = report && (report.snapshot.id !== data.id || report.snapshot.blocks !== data.blocks || report.snapshot.title !== data.title || report.snapshot.introduction !== data.introduction);
        async function review() {
            if (busy || !data.id) return;
            var controller = new AbortController();
            request.current = controller; setBusy(true); setError(''); setReport(null);
            try {
                var result = await wp.apiFetch({ path: '/bcgov-clarity/v1/content-review', method: 'POST', signal: controller.signal, data: { post_id: data.id, content: wp.blocks.serialize(data.blocks), title: data.title, introduction: data.introduction } });
                if (request.current === controller) setReport({ snapshot: data, result: Object.assign(analyze(result.html, { title: data.title, baseUrl: result.base_url }), { omitted: result.omitted || 0 }) });
            } catch (problem) {
                if (request.current === controller && !controller.signal.aborted) setError(__('The review could not finish. You can continue editing and try again.') + (problem.message ? ' ' + problem.message : ''));
            } finally {
                if (request.current === controller) { request.current = null; setBusy(false); }
            }
        }
        var result = report && report.result;
        return el(Panel, { name: 'bcgov-clarity-content-review', title: __('Review content'), className: 'bc-page-sidebar-panel bc-content-review-panel' },
            el('div', { className: 'bc-page-sidebar-fields' },
                el('p', {}, __('Check heading order, link destinations and unfinished sample text. These suggestions do not prevent saving or publishing.')),
                el(wp.components.Button, { variant: 'secondary', onClick: review, disabled: busy || !data.id, isBusy: busy }, busy ? __('Reviewing…') : __('Run review')),
                el('div', { role: 'status', 'aria-live': 'polite' }, busy ? __('Reviewing the current content…') : stale ? __('Content has changed. Run the review again.') : result ? (result.total ? wp.i18n.sprintf(wp.i18n._n('%d suggestion to review.', '%d suggestions to review.', result.total, 'bcgov-clarity'), result.total) : __('No issues found by these checks.')) : ''),
                error && el(wp.components.Notice, { status: 'warning', isDismissible: false }, error),
                result && el(wp.element.Fragment, {},
                    result.omitted > 0 && el('p', {}, __('Some generated template blocks were omitted. Check them in the page preview.')),
                    result.limited && el('p', {}, __('This review reached a size limit. Some content or heading-outline entries were not included.')),
                    result.total > result.issues.length && el('p', {}, wp.i18n.sprintf(__('Showing the first %d suggestions.'), result.issues.length)),
                    result.issues.length > 0 && el('ol', {}, result.issues.map(function (issue, index) {
                        return el('li', { key: index }, el('p', {}, issue.message, issue.excerpt && el('span', {}, ' “' + issue.excerpt + '”')));
                    })),
                    result.headings.length > 0 && el('details', {}, el('summary', {}, __('Heading outline')), el('ol', {}, result.headings.map(function (heading, index) { return el('li', { key: index }, 'H' + heading.level + ': ' + (heading.text || __('Unnamed heading'))); }))),
                    el('p', {}, __('Review suggestions in context. This checks the current introduction and block content using saved page settings and synced content. It does not test live websites, full templates, final shortcode output or accessibility conformance.'))
                )
            )
        );
    }
    window.bcgovClarityContentReview = { analyze: analyze };
    wp.plugins.registerPlugin('bcgov-clarity-content-review', { render: ReviewPanel, icon: 'search' });
})(window.wp);

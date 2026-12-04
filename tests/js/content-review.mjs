import assert from 'node:assert/strict';
import { evaluate, element, walk } from './runtime.mjs';

export async function contentReviewChecks({ check, wp, window }) {
    const mock = { wp: { ...wp, plugins: { registerPlugin() {} } } };
    evaluate('content-review', mock, [], { document: window.document, URL });
    const analyze = mock.bcgovClarityContentReview.analyze;
    const review = html => analyze(html, { title: 'Real page title', baseUrl: 'https://real-site.gov.bc.ca/current/' });
    const codes = result => Array.from(result.issues, issue => issue.code);

    await check('Content review respects H1 title, heading nesting and returns to parent levels', () => {
        assert.deepEqual(codes(review('<h2>Start</h2><h3>Child</h3><h4>Detail</h4><h3>Next</h3><h2>End</h2>')), []);
        assert.deepEqual(codes(review('<h3>Skipped H2</h3><h1>Second title</h1><h2></h2><h4>Skipped H3</h4>')), ['heading-gap', 'body-h1', 'empty-heading', 'heading-gap']);
        assert.deepEqual(codes(analyze('', { title: '' })), ['page-title']);
    });
    await check('Content review checks exact example hosts, missing links and local anchors without fetching URLs', () => {
        const result = review('<a href="#">Choose a service</a><a>Missing URL</a><a href="/contact">Contact</a><a href="#real">Read more</a><h2 id="real">Real</h2><a href="#absent">Absent</a><a href="https://example.org/path">Sample</a><a href="https://sub.example.com/path">Sample too</a><a href="https://example.org.real-site.gov.bc.ca/">Real host</a><a href="https://real-site.gov.bc.ca/?sample=https://example.org">Real query</a><a href="mailto:contact@gov.bc.ca">Email</a><a href="tel:2505550100">Call</a><a href="javascript:alert(1)">Unsafe</a><a href="/icon"><img alt="Named image link"></a><a id="target"></a>');
        assert.deepEqual(codes(result), ['missing-destination', 'missing-destination', 'missing-anchor', 'example-destination', 'example-destination', 'link-scheme']);
        assert.deepEqual(codes(review('<a href="/destination"></a>')), ['empty-link']);
        assert.deepEqual(codes(review('<a href="#%">Malformed hash</a>')), ['missing-anchor']);
    });
    await check('Content review finds explicit sample markers across inline formatting and ignores code examples', () => {
        const result = review('<p>[Add <strong>your name</strong>]</p><p>Lorem <em>ipsum</em></p><li>Guide (PDF, add file size)</li><pre>[Add a code example]</pre><p><code>lorem ipsum</code> is code.</p><script>lorem ipsum</script><style>lorem ipsum</style><p>Good to know: standard eligibility rules.</p>');
        assert.deepEqual(codes(result), ['sample-text', 'sample-text', 'sample-text']);
        assert.equal(codes(review('Lorem ipsum')).includes('sample-text'), true);
    });
    await check('Content review caps results, handles large markup and leaves reviewed markup inert', () => {
        const result = review('<h4>Gap</h4>' + '<a href="#">Replace link</a>'.repeat(60));
        assert.equal(result.issues.length, 50); assert.equal(result.total, 61);
        const many = review('<span>x</span>'.repeat(16000)); assert.equal(many.limited, true);
        const original = window.document.body.innerHTML;
        review('<script>window.__reviewExecuted=true</script><img src="https://not-requested.invalid/a.png"><h2>Normal</h2>');
        assert.equal(window.__reviewExecuted, undefined); assert.equal(window.document.body.innerHTML, original);
    });
    await check('Content review renders findings as text and makes no request until explicitly started', async () => {
        const snapshot = { id: 42, type: 'page', blocks: [], title: 'Page title', introduction: '' };
        const slots = []; let cursor = 0, component, requests = 0, fail = false;
        const hooks = { ...wp.element, createElement: element, useRef: () => ({ current: null }), useEffect() {}, useState: initial => { const index = cursor++; if (!(index in slots)) slots[index] = initial; return [slots[index], value => { slots[index] = value; }]; } };
        const editor = { getCurrentPostId: () => snapshot.id, getCurrentPostType: () => snapshot.type, getEditedPostAttribute: key => key === 'title' ? snapshot.title : snapshot.introduction };
        const editorWindow = { wp: { ...wp, element: hooks, plugins: { registerPlugin(name, config) { component = config.render; } },
            data: { ...wp.data, useSelect: fn => fn(name => name === 'core/editor' ? editor : { getBlocks: () => snapshot.blocks }), dispatch() { throw Error('Review must not edit or lock the post'); } },
            apiFetch: async () => { requests++; if (fail) throw Error('Renderer stopped'); return { html: '<h4>&lt;img src=x onerror=alert(1)&gt;</h4>', base_url: 'https://real-site.gov.bc.ca/' }; },
        } };
        evaluate('content-review', editorWindow, [], { document: window.document, URL, AbortController });
        const render = () => { cursor = 0; return component(); };
        let tree = render(); assert.equal(requests, 0);
        const button = walk(tree).find(node => node.children.includes('Run review') && node.props.onClick);
        assert.ok(button); await button.props.onClick(); assert.equal(requests, 1);
        tree = render(); const serialized = JSON.stringify(tree); assert.ok(serialized.includes('Heading 4 follows Heading 1.')); // Findings stay in component state.
        assert.ok(!walk(tree).some(node => node.props.dangerouslySetInnerHTML));
        snapshot.blocks = [...snapshot.blocks];
        assert.ok(JSON.stringify(render()).includes('Content has changed. Run the review again.'));
        assert.equal(requests, 1);
        fail = true;
        await walk(render()).find(node => node.children.includes('Run review') && node.props.onClick).props.onClick();
        const failedTree = JSON.stringify(render());
        assert.ok(failedTree.includes('The review could not finish.'));
        assert.ok(!failedTree.includes('Heading 4 follows Heading 1.'));
    });
}

import assert from 'node:assert/strict';
import { evaluate, element, plain } from './runtime.mjs';

export async function patternPreviewChecks(check, w, wp, patterns) {
    const flatten = list => list.flatMap(block => [block, ...flatten(block.innerBlocks || [])]);
    const mock = { wp: { ...wp, hooks: { addFilter() {} } }, bcgovClarityIconOptions: w.bcgovClarityIconOptions };
    const { previewBlocks, previewAttributes, staticPreviewTree, PatternPreview } = evaluate('editor-tools', mock, ['previewBlocks', 'previewAttributes', 'staticPreviewTree', 'PatternPreview']);
    await check('Empty preview fields skip RichText parsing while formatted content keeps native semantics', () => {
        let parses = 0;
        const { emptyPreviewField } = evaluate('editor-tools', { wp: { ...wp, hooks: { addFilter() {} }, richText: { ...wp.richText, create: options => { parses++; return wp.richText.create(options); } } } }, ['emptyPreviewField']);
        for (const value of [undefined, null, '', { toHTMLString: () => '' }]) assert.equal(emptyPreviewField(value), true);
        assert.equal(parses, 0);
        assert.equal(emptyPreviewField('<strong>&nbsp;\u200b</strong>'), true);
        assert.equal(emptyPreviewField('<a href="/destination">Real text</a>'), false);
        assert.equal(parses, 2);
    });
    await check('All active content-pattern text fields are empty prompts', () => {
        let inspected = 0;
        for (const pattern of patterns) {
            const blocks = wp.blocks.parse(pattern.content);
            if (!blocks.some(block => (' ' + (block.attributes.className || '') + ' ').includes(' bc-pattern '))) continue;
            inspected++;
            for (const block of flatten(blocks)) {
                if (['core/heading', 'core/paragraph', 'core/list-item'].includes(block.name)) {
                    assert.equal(String(block.attributes.content || ''), '', pattern.name + ': ' + block.name);
                    if (block.name !== 'core/list-item') assert.ok(block.attributes.placeholder, pattern.name + ': missing prompt');
                }
                if (block.name === 'core/button') assert.equal(String(block.attributes.text || ''), '', pattern.name);
                if (['bcgov-clarity/resource-panel', 'bcgov-clarity/audience-panel'].includes(block.name)) assert.equal(String(block.attributes.title || ''), '', pattern.name);
            }
        }
        assert.equal(inspected, 44, 'Active content catalogue audit lost coverage');
    });
    await check('Preview samples fill static layouts and leave their original serialized source unchanged', () => {
        for (const name of ['heading-and-paragraph', 'before-you-start', 'icon-and-checklist', 'icon-and-text', 'icon-information-list', 'labelled-list', 'three-column-lists', 'text-columns', 'image-card-grid', 'tabbed-resource-cards', 'audience-tabs', 'navigation-panels', 'numbered-step-cards', 'reference-table']) {
            const source = wp.blocks.parse(patterns.find(pattern => pattern.name === 'bcgov-clarity/' + name).content);
            const before = wp.blocks.serialize(source), demo = previewBlocks(source);
            assert.equal(staticPreviewTree(source), true, name);
            const html = wp.blocks.getSaveContent(demo[0].name, demo[0].attributes, demo[0].innerBlocks);
            assert.match(html, /Supporting text|An item in this list|Example value/, name + ': no visible sample');
            if (name === 'labelled-list') {
                assert.match(html, /<dt[^>]*>Label 1<\/dt>/);
                assert.match(html, /<dt[^>]*>Label 2<\/dt>/);
                assert.ok(!before.includes('Label 1'));
            }
            const icons = flatten(source).filter(block => block.name === 'bcgov-clarity/icon');
            if (icons.length) { assert.match(html, /bc-component-icon/); assert.match(html, /<svg\b/); }
            assert.ok(!wp.blocks.serialize(source).includes('preview-icon'));
            assert.equal(wp.blocks.serialize(source), before, name + ': preview changed source');
            for (const block of flatten(demo)) if (block.name === 'core/heading' || block.name === 'core/paragraph') assert.ok(String(block.attributes.content || ''), name);
        }
        assert.equal(wp.blocks.getBlockType('bcgov-clarity/preview-icon').supports.inserter, false);
    });
    await check('Preview row/cell cloning preserves headings, authored content, links and source arrays', () => {
        const attrs = { head: [{ cells: [{ content: '', tag: 'th', scope: 'col' }, { content: 'Real column', tag: 'th', scope: 'col' }] }], body: [{ cells: [{ content: '' }, { content: '<a href="/real-destination">Real text</a>' }] }], caption: '' };
        const before = JSON.stringify(attrs), demo = previewAttributes('core/table', attrs);
        assert.notEqual(demo.body, attrs.body); assert.notEqual(demo.body[0].cells[0], attrs.body[0].cells[0]);
        assert.equal(demo.head[0].cells[0].content, 'Column 1'); assert.equal(demo.body[0].cells[0].content, 'Example value');
        assert.equal(demo.head[0].cells[1].content, 'Real column'); assert.equal(demo.body[0].cells[1].content, attrs.body[0].cells[1].content);
        assert.equal(JSON.stringify(attrs), before);
        const authored = { content: 'Actual heading', placeholder: '<img src=x onerror=alert(1)>' };
        assert.equal(previewAttributes('core/heading', authored).content, authored.content);
        assert.equal(previewAttributes('core/heading', { content: '', placeholder: '<script>bad()</script>' }).content, 'Section heading');
        const bound = { content: '', metadata: { bindings: { content: { source: 'core/post-meta', args: { key: 'summary' } } } } };
        assert.equal(previewAttributes('core/paragraph', bound).content, '');
        assert.equal(staticPreviewTree([{ name: 'core/paragraph', attributes: bound }]), false);
        assert.equal(staticPreviewTree([{ name: 'core/block', attributes: { ref: 1 } }]), false, 'Synced content was treated as a static preview');
        assert.equal(staticPreviewTree([{ name: 'bcgov-clarity/featured-update', attributes: {} }]), false, 'Dynamic block was discarded by static rendering');
    });
    await check('Preview renderer respects editor registry boundaries and leaves unrelated previews alone', () => {
        const theme = wp.blocks.createBlock('core/group', { className: 'bc-pattern' }, [wp.blocks.createBlock('core/heading', { content: '', placeholder: 'Column heading' }), wp.blocks.createBlock('core/paragraph', { content: '' })]);
        const ordinary = wp.blocks.createBlock('core/paragraph', { content: '' });
        const nodes = flatten([theme, ordinary]), byID = new Map(nodes.map(block => [block.clientId, block]));
        const editor = { getBlockParents: id => theme.innerBlocks.some(block => block.clientId === id) ? [theme.clientId] : [], getBlockAttributes: id => byID.get(id)?.attributes, getBlocks: id => byID.get(id)?.innerBlocks || [] };
        const isolated = { wp: { ...wp, element: { ...wp.element, createElement: element }, hooks: { addFilter() {} }, data: { useSelect: fn => fn(name => { assert.equal(name, 'core/block-editor'); return editor; }) } } };
        const helpers = evaluate('editor-tools', isolated, ['PatternPreview']);
        const before = wp.blocks.serialize([theme]);
        const original = () => null;
        const unrelated = helpers.PatternPreview({ ...ordinary, original });
        assert.equal(unrelated.type, original); assert.equal(unrelated.props.attributes, ordinary.attributes);
        const child = helpers.PatternPreview({ ...theme.innerBlocks[0], original });
        assert.equal(child.type, original); assert.equal(child.props.attributes.content, 'Column heading');
        helpers.PatternPreview({ ...theme, original });
        assert.equal(wp.blocks.serialize([theme]), before);
    });
    await check('New tabs and Add-column controls retain empty generic fields', () => {
        const blocks = {};
        evaluate('component-blocks', { wp: { ...wp, blocks: { ...wp.blocks, registerBlockType: (name, settings) => { blocks[name] = settings; } }, element: { ...wp.element, createElement: element }, blockEditor: { ...wp.blockEditor, useBlockProps: () => ({}), useInnerBlocksProps: (_props, options) => { blocks.template = options.template; return {}; } }, data: { ...wp.data, useRegistry: () => wp.data, useSelect: () => null } }, bcgovClarityEditorTools: { ...w.bcgovClarityEditorTools, usePreview: () => false } });
        for (const name of ['bcgov-clarity/resource-tabs', 'bcgov-clarity/audience-tabs']) {
            const node = blocks[name].edit({ name, clientId: 'new-tabs', attributes: {} }); node.type(node.props);
            assert.deepEqual(plain(blocks.template.map(item => item[1].title)), ['', '']);
        }
    });
}

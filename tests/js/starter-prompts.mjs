import assert from 'node:assert/strict';
import { evaluate, plain, element, walk } from './runtime.mjs';

export async function starterPromptChecks(check, w, wp, patterns) {
    const flatten = list => list.flatMap(block => [block, ...flatten(block.innerBlocks || [])]);
    const pattern = name => wp.blocks.parse(patterns.find(item => item.name === 'bcgov-clarity/' + name).content);
    const empty = block => assert.equal(String(block.attributes.content || ''), '', block.name);
    const neutral = ['accordion-group', 'accordion-item', 'before-you-start', 'icon-and-checklist', 'icon-and-text', 'icon-information-list', 'callout-box', 'callout-paragraph', 'information-notice', 'warning-notice', 'success-notice', 'error-notice', 'numbered-step-cards', 'numbered-steps', 'simple-steps', 'icon-roadmap', 'quick-access-links', 'reference-table'];
    await check('Flexible pattern fields start empty and carry editor prompts without topic copy', () => {
        for (const name of neutral) {
            for (const block of flatten(pattern(name))) {
                if (['core/heading', 'core/paragraph', 'core/list-item'].includes(block.name)) {
                    empty(block);
                    if (block.name !== 'core/list-item') assert.ok(block.attributes.placeholder, name + ': missing prompt');
                }
                if (block.name === 'core/details') assert.equal(String(block.attributes.summary), '');
            }
        }
        const warning = flatten(pattern('warning-notice')).find(block => block.name === 'core/paragraph');
        assert.equal(warning.attributes.placeholder, 'Explain the risk, who it affects and what people should do.');
    });
    await check('Accordion inserts only empty panels and controls; Data table inserts one bare table', () => {
        const accordion = flatten(pattern('accordion-group'));
        assert.equal(accordion.filter(block => block.name === 'core/details').length, 3);
        assert.equal(accordion.filter(block => block.name === 'core/heading').length, 0);
        assert.equal(accordion.filter(block => block.name === 'bcgov-clarity/accordion-controls').length, 1);
        const table = pattern('reference-table');
        assert.equal(table.length, 1); assert.equal(table[0].name, 'core/table');
        assert.equal(String(table[0].attributes.caption || ''), '');
        for (const row of [...table[0].attributes.head, ...table[0].attributes.body]) for (const cell of row.cells) assert.equal(String(cell.content), '');
        assert.equal(table[0].attributes.head.length, 1); assert.equal(table[0].attributes.head[0].cells.length, 3);
        assert.equal(table[0].attributes.metadata.bcDataTable, true);
    });
    await check('Callout main point uses emphasized Large body text without a document heading', () => {
        const blocks = flatten(pattern('callout-box'));
        assert.equal(blocks.filter(block => block.name === 'core/heading').length, 0);
        const lead = blocks.find(block => block.attributes.className === 'bc-callout-main-point');
        assert.equal(lead.name, 'core/paragraph'); assert.equal(lead.attributes.fontSize, 'large');
        assert.equal(lead.attributes.style.typography.fontWeight, '700');
        assert.equal(lead.attributes.placeholder, 'Summarize main point');
        lead.attributes.content = 'Applications close on Friday.';
        assert.match(wp.blocks.serialize([lead]), /<p\b[^>]*>Applications close on Friday\.<\/p>/);
    });
    await check('Every step layout starts with empty heading/body fields and no nested bullet list', () => {
        for (const name of ['numbered-step-cards', 'numbered-steps', 'simple-steps', 'icon-roadmap']) {
            const steps = flatten(pattern(name)).filter(block => block.name === 'bcgov-clarity/step');
            assert.ok(steps.length >= 3);
            for (const step of steps) {
                assert.equal(flatten(step.innerBlocks).filter(block => block.name === 'core/list').length, 0);
                const heading = step.innerBlocks.find(block => block.name === 'core/heading');
                const body = step.innerBlocks.find(block => block.name === 'core/paragraph');
                assert.equal(heading.attributes.placeholder, 'Step heading'); assert.equal(body.attributes.placeholder, 'Add step instructions');
            }
        }
    });
    await check('Compact links provide exactly one editable row per link type without fake URLs', () => {
        const blocks = flatten(pattern('quick-access-links'));
        assert.deepEqual(plain(blocks.filter(block => block.name === 'bcgov-clarity/icon').map(block => block.attributes.icon)), ['arrow-right', 'external-link', 'lock', 'document']);
        const prompts = blocks.filter(block => block.name === 'core/paragraph').map(block => block.attributes.placeholder);
        assert.deepEqual(plain(prompts), ['Internal page link text', 'External website link text', 'Restricted-access link text (include who can access it)', 'Document title (file type and size)']);
        assert.ok(!wp.blocks.serialize(pattern('quick-access-links')).includes('href='));
    });
    await check('Add panel, step and summary factories use the same neutral empty fields', () => {
        const mock = { wp: { ...wp, hooks: { addFilter() {} } } };
        const { panel, step, itemFactory } = evaluate('editor-tools', mock, ['panel', 'step', 'itemFactory']);
        const addedPanel = panel(); assert.equal(addedPanel.innerBlocks[0].attributes.placeholder, 'Add accordion body text');
        for (const layout of ['cards', 'connected', 'simple', 'roadmap']) {
            const added = step(layout, 'numbers'); const fields = added.innerBlocks.filter(block => ['core/heading', 'core/paragraph'].includes(block.name));
            assert.deepEqual(plain(fields.map(block => block.attributes.placeholder)), ['Step heading', 'Add step instructions']); fields.forEach(empty);
        }
        for (const kind of ['icons', 'features', 'links']) flatten([itemFactory(kind)()]).filter(block => ['core/heading', 'core/paragraph', 'core/list-item'].includes(block.name)).forEach(empty);
    });
    await check('Existing authored headings, callouts and summaries retain their saved text', () => {
        const original = '<!-- wp:group {"className":"bc-component-callout"} --><div class="wp-block-group bc-component-callout"><!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Good to know</h3><!-- /wp:heading --><!-- wp:paragraph --><p>Keep this authored text.</p><!-- /wp:paragraph --></div><!-- /wp:group --><!-- wp:details {"className":"bc-accordion-item"} --><details class="wp-block-details bc-accordion-item"><summary>Examples</summary><!-- wp:paragraph --><p>Existing example.</p><!-- /wp:paragraph --></details><!-- /wp:details -->';
        const saved = wp.blocks.serialize(wp.blocks.parse(original));
        assert.equal(saved.replace(/>\s+</g, '><'), original.replace(/>\s+</g, '><'));
        assert.ok(!saved.includes('bc-callout-main-point')); // No conversion of existing Heading blocks.
    });
    await check('Link-list hints follow context without changing ordinary lists, custom prompts or saved text', () => {
        let kind = 'bc-task-links';
        const nodes = { list: { name: 'core/list', attributes: { className: kind } }, reference: { name: 'core/block', attributes: { ref: 5 } } };
        const editor = { getBlockParents: id => id === 'synced' ? ['list', 'reference'] : ['list'], getBlockName: id => nodes[id].name, getBlockAttributes: id => nodes[id].attributes, getBlocks() { throw Error('Read complete content for a hint'); } };
        const mock = { wp: { ...wp, hooks: { addFilter() {} }, element: { ...wp.element, createElement: (type, props) => ({ type, props }) }, data: { useSelect: fn => fn(() => editor) } } };
        const { LinkListItemEdit, isLinkListItem } = evaluate('editor-tools', mock, ['LinkListItemEdit', 'isLinkListItem']);
        const attributes = { content: '' }, original = () => null;
        for (const className of ['bc-task-links', 'bc-navigation-sublinks']) {
            nodes.list.attributes.className = className;
            assert.equal(LinkListItemEdit({ clientId: 'item', attributes, original }).props.attributes.placeholder, 'Link text');
        }
        assert.deepEqual(attributes, { content: '' });
        const authored = { content: '<a href="/real-page">Real link</a>' };
        assert.equal(LinkListItemEdit({ clientId: 'item', attributes: authored, original }).props.attributes.content, authored.content);
        assert.equal(isLinkListItem(editor, 'synced'), false);
        const custom = { content: '', placeholder: 'Reference title' };
        assert.equal(LinkListItemEdit({ clientId: 'item', attributes: custom, original }).props.attributes, custom);
        const getParents = editor.getBlockParents;
        editor.getBlockParents = () => { throw Error('Read ancestors despite an explicit prompt'); };
        assert.equal(LinkListItemEdit({ clientId: 'item', attributes: custom, original }).props.attributes, custom);
        editor.getBlockParents = getParents;
        nodes.list.attributes.className = 'bc-checklist';
        assert.equal(LinkListItemEdit({ clientId: 'item', attributes, original }).props.attributes, attributes);
    });
    await check('Link guidance mounts only for the selected block', () => {
        let enhance;
        const mock = { wp: { ...wp, hooks: { addFilter(name, namespace, callback) { if (name === 'editor.BlockEdit' && namespace === 'bcgov-clarity/editor-tools') enhance = callback; } }, element: { ...wp.element, createElement: element }, data: { useSelect: fn => fn(() => ({ getSettings: () => ({}) })) } } };
        const { LinkGuidance } = evaluate('editor-tools', mock, ['LinkGuidance']);
        const edit = enhance(() => null);
        for (const name of ['core/group', 'core/columns', 'core/paragraph', 'core/list-item']) {
            const props = { name, clientId: 'block', attributes: {} };
            assert.equal(walk(edit({ ...props, isSelected: false })).some(node => node.type === LinkGuidance), false, name);
            assert.equal(walk(edit({ ...props, isSelected: true })).filter(node => node.type === LinkGuidance).length, 1, name);
        }
    });

}

import assert from 'node:assert/strict';
import { evaluate, element, walk } from './runtime.mjs';

export async function patternControlChecks({ check, wp, patterns }) {
    const store = 'core/block-editor', registry = wp.data;
    const editor = registry.select(store), actions = registry.dispatch(store);
    let confirming = false;
    const mock = { wp: { ...wp,
        hooks: { addFilter() {} },
        element: { ...wp.element, createElement: element, useRef: () => ({ current: null }), useEffect() {}, useState: initial => [initial === false ? confirming : initial, value => { confirming = value; }] },
        data: { ...wp.data, useRegistry: () => registry, useSelect: fn => fn(registry.select), select() { throw Error('Used global editor selection'); }, dispatch() { throw Error('Used global editor dispatch'); } },
    } };
    const helpers = evaluate('editor-tools', mock, ['collection', 'collectionItemTarget', 'PatternControls', 'CollectionItemToolbar', 'copy']);
    const tools = mock.bcgovClarityEditorTools;
    const flatten = blocks => blocks.flatMap(block => [block, ...flatten(block.innerBlocks || [])]);
    const button = (tree, label) => { const found = walk(tree).find(node => node.children?.includes(label) && typeof node.props?.onClick === 'function'); assert.ok(found, label); return found; };
    const valid = blocks => blocks.every(block => block.isValid !== false && valid(block.innerBlocks || []));
    const families = new Map();
    function collect(blocks, parent, pattern) {
        for (const block of blocks) {
            const config = helpers.collection(block, parent);
            if (config) {
                const entries = families.get(config[0]) || [];
                if (!entries.some(entry => entry.pattern.name === pattern.name)) entries.push({ pattern, config });
                families.set(config[0], entries);
            }
            collect(block.innerBlocks, block, pattern);
        }
    }
    for (const pattern of patterns) collect(wp.blocks.parse(pattern.content), null, pattern);
    assert.equal(families.size, 14, 'Update the catalogue audit when collection families change');
    for (const [kind, entries] of families) {
        await check('Catalogue collection controls: ' + kind, async () => {
            for (const { pattern, config } of entries) {
                const blocks = wp.blocks.parse(pattern.content);
                actions.updateSettings({ allowedBlockTypes: true, templateLock: false, readOnly: false });
                actions.resetBlocks(blocks);
                const candidates = [];
                function find(list, parent) { for (const block of list) { if (helpers.collection(block, parent)?.[0] === kind) candidates.push(block); find(block.innerBlocks, block); } }
                find(blocks, null);
                for (const root of candidates) {
                    // Core Group/Columns edit components register their InnerBlocks area.
                    actions.updateBlockListSettings(root.clientId, { allowedBlocks: [config[2]] });
                    const item = root.innerBlocks.find(block => block.name === config[2] && (!config[3] || (' ' + (block.attributes.className || '') + ' ').includes(' ' + config[3] + ' ')));
                    assert.ok(item, pattern.name + ': no collection item');
                    const leaf = flatten([item]).find(block => block.name === 'core/heading' || block.name === 'core/paragraph') || item;
                    const target = helpers.collectionItemTarget(editor, leaf.clientId);
                    assert.equal(target.clientId, item.clientId, pattern.name);
                    assert.equal(target.itemClass, config[3]);
                    assert.ok(helpers.CollectionItemToolbar({ clientId: leaf.clientId, isSelected: true }));
                    assert.equal(helpers.CollectionItemToolbar({ clientId: leaf.clientId, isSelected: false }), null);
                    const add = helpers.PatternControls(root);
                    assert.equal(add.props.label, config[1]); assert.equal(add.props.name, config[2]);
                    actions.selectBlock(root.clientId);
                    const unselectedFooter = tools.Appender(add.props);
                    assert.deepEqual(unselectedFooter.children.filter(Boolean).map(node => node.type), [wp.components.Button], pattern.name + ': unselected footer should contain only Add');
                    actions.selectBlock(leaf.clientId);
                    const selectedFooter = tools.Appender(add.props);
                    const controls = walk(selectedFooter).find(node => node.type === tools.ItemActions);
                    assert.ok(controls, pattern.name + ': no visible controls next to Add');
                    assert.equal(controls.props.clientId, item.clientId);
                    const commands = tools.ItemActions(controls.props);
                    button(commands, 'Move up'); button(commands, 'Move down');
                    button(commands, controls.props.duplicateLabel || 'Duplicate'); button(commands, controls.props.removeLabel || 'Remove…');
                    assert.ok(walk(commands).some(node => node.props?.className === 'bc-editor-action-label' && /1 of \d+/.test(node.children.join(''))), 'Visible item position missing');
                    const before = editor.getBlockOrder(root.clientId).length;
                    const addButton = button(tools.Appender(add.props), config[1]);
                    assert.equal(addButton.props.disabled, false, pattern.name + ': Add disabled');
                    await addButton.props.onClick();
                    assert.equal(editor.getBlockOrder(root.clientId).length, before + 1);
                    const added = editor.getBlock(editor.getBlockOrder(root.clientId).at(-1));
                    assert.equal(added.name, config[2]);
                    if (config[3]) assert.ok((' ' + added.attributes.className + ' ').includes(' ' + config[3] + ' '));
                    assert.ok(valid(wp.blocks.parse(wp.blocks.serialize(editor.getBlocks()))), pattern.name + ': new item fails native serialization');
                    assert.equal(editor.canRemoveBlock(item.clientId), true, 'Item removal was locked');
                    if (leaf.name === 'core/heading') assert.equal(editor.canRemoveBlock(leaf.clientId), true, 'Optional heading removal was locked');
                }
            }
        });
    }
    await check('Item operations use the active registry, match item classes and recheck stale permissions', async () => {
        const card = title => wp.blocks.createBlock('core/group', { className: 'bc-comparison-card', anchor: title }, [wp.blocks.createBlock('core/heading', { content: title, anchor: title + '-title' })]);
        const first = card('First'), helper = wp.blocks.createBlock('core/group', {}, [wp.blocks.createBlock('core/paragraph', { content: 'Keep this helper' })]), last = card('Last');
        const root = wp.blocks.createBlock('core/group', { className: 'bc-comparison-cards' }, [first, helper, last]);
        actions.resetBlocks([root]); actions.selectBlock(last.clientId);
        actions.updateBlockListSettings(root.clientId, { allowedBlocks: ['core/group'] });
        const props = { clientId: last.clientId, name: 'core/group', itemClass: 'bc-comparison-card', label: 'Item controls' };
        assert.equal(helpers.collectionItemTarget(editor, helper.innerBlocks[0].clientId), null);
        const up = button(tools.ItemActions(props), 'Move up');
        up.props.onClick();
        assert.equal(editor.getBlockOrder(root.clientId)[0], last.clientId);
        button(tools.ItemActions(props), 'Move down').props.onClick();
        assert.equal(editor.getBlockOrder(root.clientId)[1], last.clientId);
        up.props.onClick();
        const duplicate = button(tools.ItemActions(props), 'Duplicate');
        await duplicate.props.onClick();
        const copied = editor.getBlock(editor.getBlockOrder(root.clientId)[1]);
        assert.equal(copied.innerBlocks[0].attributes.content.toString(), 'Last');
        assert.equal(copied.attributes.anchor, undefined); assert.equal(copied.innerBlocks[0].attributes.anchor, undefined);
        assert.equal(editor.getBlock(last.clientId).attributes.anchor, 'Last');
        // A permission change while a menu is open must be respected on click.
        actions.updateBlockAttributes(last.clientId, { lock: { move: true, remove: true } });
        const before = wp.blocks.serialize(editor.getBlocks()); up.props.onClick();
        assert.equal(wp.blocks.serialize(editor.getBlocks()), before);
        actions.updateSettings({ readOnly: true }); await duplicate.props.onClick();
        assert.equal(wp.blocks.serialize(editor.getBlocks()), before);
        actions.updateSettings({ readOnly: false }); actions.updateBlockAttributes(last.clientId, { lock: {} });
        actions.selectBlock(last.clientId);
        button(tools.ItemActions(props), 'Remove…').props.onClick(); assert.equal(confirming, true);
        button(tools.ItemActions(props), 'Keep item').props.onClick(); assert.equal(confirming, false);
        assert.ok(editor.getBlock(last.clientId));
        button(tools.ItemActions(props), 'Remove…').props.onClick();
        await button(tools.ItemActions(props), 'Remove item').props.onClick();
        assert.equal(editor.getBlock(last.clientId), null); assert.ok(editor.getBlock(helper.clientId));
        // An already-deleted source is harmless if an old callback is invoked.
        await duplicate.props.onClick();
        assert.ok(editor.getBlock(root.clientId));
    });
    await check('Empty collections retain Add and optional headings/items remain removable', async () => {
        for (const patternName of ['comparison-cards', 'related-topics', 'text-columns', 'contact-details']) {
            const pattern = patterns.find(pattern => pattern.name === 'bcgov-clarity/' + patternName);
            const blocks = wp.blocks.parse(pattern.content); actions.resetBlocks(blocks);
            let root;
            function find(list, parent) { for (const block of list) { if (helpers.collection(block, parent)) root = block; find(block.innerBlocks, block); } }
            find(blocks, null); assert.ok(root);
            const parentId = editor.getBlockRootClientId(root.clientId), config = helpers.collection(root, parentId ? editor.getBlock(parentId) : null);
            actions.updateBlockListSettings(root.clientId, { allowedBlocks: [config[2]] });
            const ids = editor.getBlockOrder(root.clientId);
            assert.equal(editor.canRemoveBlocks(ids), true); actions.removeBlocks(ids);
            assert.equal(editor.getBlockOrder(root.clientId).length, 0);
            const add = helpers.PatternControls(editor.getBlock(root.clientId));
            await button(tools.Appender(add.props), add.props.label).props.onClick();
            assert.equal(editor.getBlockOrder(root.clientId).length, 1);
        }
    });
    await check('Item target lookup respects controlled references and editing modes without subtree reads', () => {
        const blocks = { text: { name: 'core/paragraph', attributes: {}, parent: 'body' }, body: { name: 'core/group', attributes: {}, parent: 'card' }, card: { name: 'core/group', attributes: { className: 'bc-image-card' }, parent: 'grid' }, grid: { name: 'core/group', attributes: { className: 'bc-image-card-grid' }, parent: '' } };
        let mode = 'default', readOnly = false;
        const selectors = { getBlockName: id => blocks[id]?.name, getBlockAttributes: id => blocks[id]?.attributes, getBlockRootClientId: id => blocks[id]?.parent || '', getBlockEditingMode: () => mode, getSettings: () => ({ readOnly }), getBlock() { throw Error('Subtree read'); }, getBlocks() { throw Error('Subtree read'); } };
        assert.equal(helpers.collectionItemTarget(selectors, 'text').clientId, 'card');
        for (mode of ['disabled', 'contentOnly']) assert.equal(helpers.collectionItemTarget(selectors, 'text'), null);
        mode = 'default'; readOnly = true; assert.equal(helpers.collectionItemTarget(selectors, 'text'), null);
        readOnly = false; blocks.body.name = 'core/block'; assert.equal(helpers.collectionItemTarget(selectors, 'text'), null);
    });
    await check('Duplicating converted sections clears title anchors and preserves synced references', () => {
        const reference = wp.blocks.createBlock('core/block', { ref: 123 });
        const heading = wp.blocks.createBlock('core/heading', { content: 'Nested', anchor: 'nested-title' });
        const original = wp.blocks.createBlock('bcgov-clarity/content-section', { title: 'Section', anchor: 'section', titleAnchor: 'section-title' }, [heading, reference]);
        const before = wp.blocks.serialize([original]), duplicate = helpers.copy(original);
        assert.equal(duplicate.attributes.anchor, undefined); assert.equal(duplicate.attributes.titleAnchor, undefined);
        assert.equal(duplicate.innerBlocks[0].attributes.anchor, undefined);
        assert.equal(duplicate.innerBlocks[1].attributes.ref, 123);
        assert.equal(wp.blocks.serialize([original]), before);
        assert.equal(duplicate.attributes.title, 'Section');
    });
    await check('Native Details panels inherit collection controls from an Accordion group', () => {
        const paragraph = wp.blocks.createBlock('core/paragraph', { content: 'Panel content' });
        const panel = wp.blocks.createBlock('core/details', { summary: 'Native panel' }, [paragraph]);
        const root = wp.blocks.createBlock('core/group', { className: 'bc-accordion-group' }, [panel]);
        actions.resetBlocks([root]);
        assert.equal(helpers.collectionItemTarget(editor, paragraph.clientId).clientId, panel.clientId);
        actions.updateSettings({ isPreviewMode: true });
        assert.equal(helpers.CollectionItemToolbar({ clientId: paragraph.clientId, isSelected: true }), null);
        actions.updateSettings({ isPreviewMode: false });
    });
    await check('Visible footer controls follow the selected collection and respect reference boundaries', () => {
        const column = text => wp.blocks.createBlock('core/group', { className: 'bc-text-column' }, [wp.blocks.createBlock('core/paragraph', { content: text })]);
        const first = wp.blocks.createBlock('core/group', { className: 'bc-three-column-grid' }, [column('First')]);
        const second = wp.blocks.createBlock('core/group', { className: 'bc-three-column-grid' }, [column('Second')]);
        actions.resetBlocks([first, second]); actions.selectBlock(second.innerBlocks[0].innerBlocks[0].clientId);
        const footer = root => tools.Appender(helpers.PatternControls(root).props);
        assert.equal(walk(footer(first)).some(node => node.type === tools.ItemActions), false);
        const controls = walk(footer(second)).find(node => node.type === tools.ItemActions);
        assert.equal(controls.props.clientId, second.innerBlocks[0].clientId);
        assert.equal(controls.props.removeLabel, 'Remove column…');
        const reference = wp.blocks.createBlock('core/block', { ref: 123 });
        const card = wp.blocks.createBlock('core/group', { className: 'bc-comparison-card' }, [reference]);
        const grid = wp.blocks.createBlock('core/group', { className: 'bc-comparison-cards' }, [card]);
        actions.resetBlocks([grid]); actions.selectBlock(reference.clientId);
        assert.equal(walk(footer(grid)).some(node => node.type === tools.ItemActions), false);
    });
    await check('Component selection targets the active editor registry', () => {
        const paragraph = wp.blocks.createBlock('core/paragraph', { content: 'Local editor' });
        actions.resetBlocks([paragraph]);
        tools.selectComponent(paragraph.clientId, false, registry);
        assert.equal(editor.getSelectedBlockClientId(), paragraph.clientId);
    });
}

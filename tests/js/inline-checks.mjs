import assert from 'node:assert/strict';
import { evaluate, waitFor, frames, plain, instrument } from './runtime.mjs';

export async function inlineChecks(check, w, wp, patterns) {
    const { issues, attach, checkInputs } = evaluate('inline-checks', { wp: { ...wp, plugins: { registerPlugin() {} } } }, ['issues', 'attach', 'checkInputs']);
    function fixture(markup) { const root = w.document.createElement('div'); root.innerHTML = markup; w.document.body.append(root); return root; }
    await check('Inline checks identify skipped levels and literal # links without changing content', () => {
        const root = fixture('<h2>Start</h2><h4><a href="#">Needs work</a></h4><h3>Back</h3><h4>Nested</h4><p><a href="#section">Real anchor</a> <a href="https://example.org/#">External</a> <a href=" # ">Blank destination</a></p>');
        try {
            const before = root.innerHTML, found = issues(root);
            assert.equal(found.length, 2);
            assert.deepEqual(Array.from(found[0].kinds), ['heading', 'link']);
            assert.equal(found[0].target.textContent, 'Needs work');
            assert.deepEqual(Array.from(found[1].kinds), ['link']);
            assert.equal(root.innerHTML, before);
        } finally { root.remove(); }
    });
    await check('Checks ignore empty prompts and editor UI, and keep actual accordion body headings', () => {
        const root = fixture('<h2>Start</h2><h5 data-empty="true">Prompt</h5><h5><span data-rich-text-placeholder>Prompt</span></h5><div class="bc-editor-add"><h6>Editor UI</h6><a href="#">UI</a></div><div class="bc-content-sections-accordion"><div class="bc-content-section-editor"><h5>Summary label</h5><div class="bc-content-section-editor-body"><h4>Body heading</h4></div></div></div>');
        try { const found = issues(root); assert.equal(found.length, 1); assert.equal(found[0].target.textContent, 'Body heading'); }
        finally { root.remove(); }
    });
    await check('Featured update checks the separately stored destination', () => {
        const root = fixture('<h2>Start</h2><div data-type="bcgov-clarity/featured-update" data-block="update"><h3 class="bc-featured-title">An update</h3></div>');
        try {
            let url = ' # ';
            const editor = { getBlocksByName(name) { assert.deepEqual(Array.from(name), ['bcgov-clarity/featured-update', 'bcgov-clarity/content-sections']); return ['update']; }, getBlockAttributes: () => ({ url }), getBlockName: () => 'bcgov-clarity/featured-update', getBlocks() { throw Error('Read full content for a stored link'); } };
            assert.equal(issues(root, checkInputs(editor)).length, 1);
            url = '#section'; assert.equal(issues(root, checkInputs(editor)).length, 0);
            assert.deepEqual(plain(checkInputs({ ...editor, getBlocksByName: () => [] })), {});
        } finally { root.remove(); }
    });
    await check('Inline link subscription ignores ordinary typing and reacts to nested update destinations', async () => {
        const editor = wp.data.select('core/block-editor'), dispatch = wp.data.dispatch('core/block-editor');
        const before = editor.getBlocks();
        const paragraph = wp.blocks.createBlock('core/paragraph', { content: 'Original' });
        const update = wp.blocks.createBlock('bcgov-clarity/featured-update', { title: 'Update', url: '#' });
        const sections = wp.blocks.createBlock('bcgov-clarity/content-sections', { presentation: 'accordion' });
        const nativeWP = w.wp;
        try { w.wp = { ...wp, plugins: { registerPlugin() {} } }; w.eval(instrument('inline-checks', ['checkInputs'])); }
        finally { w.wp = nativeWP; }
        const nativeInputs = w.__clarityTest.checkInputs;
        dispatch.resetBlocks([wp.blocks.createBlock('core/group', {}, [paragraph, update, sections])]);
        let renders = 0, snapshot;
        function Probe() {
            snapshot = wp.data.useSelect(select => nativeInputs(select('core/block-editor')), []);
            renders++; return null;
        }
        const host = w.document.createElement('div'); w.document.body.append(host);
        const mounted = wp.element.createRoot(host);
        try {
            mounted.render(wp.element.createElement(Probe));
            await waitFor(() => renders > 0, 'Link subscription did not mount');
            await frames(w);
            assert.deepEqual(plain(snapshot), { [update.clientId]: '#', [sections.clientId]: 'accordion' });
            const count = renders;
            dispatch.updateBlockAttributes(paragraph.clientId, { content: 'Typing ordinary body text' });
            dispatch.updateBlockAttributes(update.clientId, { title: 'Revised heading' });
            dispatch.selectBlock(paragraph.clientId); await frames(w);
            assert.equal(renders, count, 'Typing or selection rerendered the stored-link subscription');
            dispatch.updateBlockAttributes(sections.clientId, { presentation: 'tabs' });
            await waitFor(() => snapshot[sections.clientId] === 'tabs', 'Changing section presentation did not trigger a recheck');
            dispatch.updateBlockAttributes(update.clientId, { url: '/destination' });
            await waitFor(() => !snapshot[update.clientId], 'Correcting the destination did not clear the snapshot');
            dispatch.updateBlockAttributes(update.clientId, { url: ' # ' });
            await waitFor(() => snapshot[update.clientId], 'Changing the destination did not update the snapshot');
            dispatch.removeBlocks([update.clientId]);
            await waitFor(() => !snapshot[update.clientId], 'Removing a nested update retained its issue');
        } finally { mounted.unmount(); host.remove(); dispatch.resetBlocks(before); }
    });
    await check('Indicators update automatically outside content, preserve typing, and clean up observers', async () => {
        const root = fixture('<h2>Start</h2><h4>Needs a level</h4><p><a href="#">Destination</a></p>');
        const rect = { left: 100, top: 100, right: 260, bottom: 124, width: 160, height: 24 };
        root.querySelectorAll('*').forEach((node, i) => { node.getClientRects = () => [{ ...rect, top: 100 + i * 40, bottom: 124 + i * 40 }]; node.getBoundingClientRect = () => rect; });
        const rangeRects = w.Range.prototype.getClientRects;
        w.Range.prototype.getClientRects = () => [];
        let scans = 0; const query = root.querySelectorAll.bind(root);
        root.querySelectorAll = selector => { if (selector === 'h1,h2,h3,h4,h5,h6') scans++; return query(selector); };
        const before = root.innerHTML; const controller = attach(w.document, root, () => []);
        try {
            await waitFor(() => w.document.querySelectorAll('.bc-inline-check-button').length === 2, 'Automatic indicators did not mount');
            assert.equal(root.innerHTML, before);
            assert.equal(root.querySelector('.bc-inline-checks'), null);
            const button = w.document.querySelector('.bc-inline-check-button'); button.focus();
            const tooltip = w.document.querySelector('[role="tooltip"].bc-inline-check-tooltip');
            assert.equal(tooltip.hidden, false); assert.match(tooltip.textContent, /Heading 4 follows Heading 2/);
            assert.equal(button.getAttribute('aria-describedby'), tooltip.id);
            button.dispatchEvent(new w.MouseEvent('mouseleave')); await new Promise(resolve => setTimeout(resolve, 120));
            assert.equal(tooltip.hidden, false, 'Tooltip disappeared while keyboard focus remained');
            button.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); assert.equal(tooltip.hidden, true);
            scans = 0; root.querySelector('h4').className = 'is-selected';
            w.document.dispatchEvent(new w.Event('scroll')); await frames(w); await new Promise(resolve => setTimeout(resolve, 180));
            assert.equal(scans, 0, 'Selection or scrolling triggered a content scan');
            root.querySelector('h4').replaceWith(Object.assign(w.document.createElement('h3'), { textContent: 'Corrected' })); root.querySelector('a').setAttribute('href', '#section');
            await waitFor(() => !w.document.querySelector('.bc-inline-check-button'), 'Corrections did not remove indicators');
        } finally { controller.destroy(); root.remove(); w.Range.prototype.getClientRects = rangeRects; }
        assert.equal(w.document.querySelector('.bc-inline-checks'), null);
    });
    await check('Instructional starter copy stays out of saved pattern text and preserves real author copy', () => {
        const instructions = /^(?:Add |Describe |Explain |Replace |Use this |Briefly |Insert |Enter |Write |Provide |Introduce |Group related )/;
        for (const pattern of patterns) {
            const root = fixture(pattern.content);
            try { for (const node of root.querySelectorAll('p,li,h2,h3,h4,h5,h6,summary,td')) assert.ok(!instructions.test(node.textContent.trim()), `${pattern.name}: ${node.textContent}`); }
            finally { root.remove(); }
        }
        const accordion = patterns.find(p => p.name === 'bcgov-clarity/accordion-group');
        const blocks = wp.blocks.parse(accordion.content); const saved = wp.blocks.serialize(blocks);
        assert.ok(saved.includes('<summary></summary>'));
        assert.ok(!saved.includes('<summary>Examples</summary>'));
        assert.ok(!saved.includes('<p>Add the supplementary'));
        const editable = blocks[0].innerBlocks[0].innerBlocks.find(block => block.name === 'core/details').innerBlocks[0];
        assert.equal(String(editable.attributes.content), ''); assert.ok(editable.attributes.placeholder);
        editable.attributes.content = 'Add your documents to the application.';
        assert.ok(wp.blocks.serialize(blocks).includes('<p>Add your documents to the application.</p>'), 'Real author copy was suppressed');
    });
    await check('New event sessions and resource groups start without saved instructions', () => {
        const mock = { wp: { ...wp, blocks: { ...wp.blocks, registerBlockType() {}, registerBlockVariation() {} } }, bcgovClarityEditorTools: w.bcgovClarityEditorTools };
        const { day } = evaluate('pattern-components', mock, ['day']);
        const created = day(3); assert.equal(created.attributes.date, '');
        const text = wp.blocks.serialize([created]);
        assert.ok(!text.includes('>Session title<')); assert.ok(!text.includes('>Add the time'));
        assert.equal(wp.blocks.createBlock('bcgov-clarity/resource-panel').attributes.title, '');
    });
}

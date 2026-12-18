import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { root, results } from '../paths.mjs';
import { source, element, walk, plain, instrument, evaluate, runtime, waitFor, frames } from './runtime.mjs';
import { pageLocationChecks } from './page-location.mjs';
import { pagePresentationChecks } from './page-presentation.mjs';
import { patternPreviewChecks } from './pattern-previews.mjs';
import { starterPromptChecks } from './starter-prompts.mjs';
import { inlineChecks } from './inline-checks.mjs';
import { patternControlChecks } from './pattern-controls.mjs';

const profile = process.env.CLARITY_TEST_PROFILE;
assert.ok(profile && /^[a-z]+$/.test(profile), 'Run this suite through npm test');
const directory = path.join(results, profile);
const reports = [];
const timings = {};
let failed = false;
async function check(name, callback) {
    try {
        await callback();
        reports.push({ name, passed: true });
        console.log('PASS JS: ' + name);
    } catch (error) {
        failed = true;
        reports.push({ name, passed: false, error: error.stack || error.message });
        console.error('FAIL JS: ' + name + '\n' + (error.stack || error.message));
    }
}

const native = await runtime(directory);
const { window: w, wp } = native;
const rich = wp.richText;
try {
    wp.blockLibrary.registerCoreBlocks();
    const patterns = JSON.parse(fs.readFileSync(path.join(directory, 'patterns.json'), 'utf8'));
    const serverBlocks = JSON.parse(fs.readFileSync(path.join(directory, 'blocks.json'), 'utf8'));
    const valid = blocks => blocks.every(block => block.isValid !== false && valid(block.innerBlocks || []));
    const descendants = blocks => blocks.flatMap(block => [block, ...descendants(block.innerBlocks || [])]);

    await inlineChecks(check, w, wp, patterns);
    await starterPromptChecks(check, w, wp, patterns);
    await patternPreviewChecks(check, w, wp, patterns);
    await pagePresentationChecks(check, w, wp);
    await pageLocationChecks(check, w, wp);

    await check('Every theme server block has an editor registration', () => {
        const themeBlocks = serverBlocks.filter(name => name.startsWith('bcgov-clarity/'));
        assert.ok(themeBlocks.length > 0);
        for (const name of themeBlocks) assert.ok(wp.blocks.getBlockType(name), name);
    });
    assert.ok(patterns.length > 0, 'No theme patterns exported');
    for (const pattern of patterns) {
        await check('Pattern parses, saves and reloads: ' + pattern.name, () => {
            const parsed = wp.blocks.parse(pattern.content);
            assert.ok(parsed.length, 'Empty pattern');
            for (const block of descendants(parsed)) {
                assert.notEqual(block.name, 'core/missing', 'Unregistered block in pattern');
                assert.ok(wp.blocks.getBlockType(block.name), block.name);
            }
            assert.ok(valid(parsed), 'Initial markup fails native block validation');
            const saved = wp.blocks.serialize(parsed);
            const reloaded = wp.blocks.parse(saved);
            assert.ok(valid(reloaded), 'Saved markup fails native block validation');
            assert.equal(wp.blocks.serialize(reloaded), saved, 'Second save changes the markup');
        });
    }

    await check('Component settings resolve the card and enclosing pattern', () => {
        const pattern = patterns.find(item => item.name === 'bcgov-clarity/comparison-cards');
        const blocks = wp.blocks.parse(pattern.content);
        wp.data.dispatch('core/block-editor').resetBlocks(blocks);
        const card = descendants(blocks).find(block => block.attributes.className === 'bc-comparison-card');
        assert.ok(card);
        const paragraph = descendants(card.innerBlocks).find(block => block.name === 'core/paragraph');
        const targets = w.bcgovClarityEditorTools.componentTargets(wp.data.select('core/block-editor'), paragraph.clientId);
        assert.equal(targets.component, card.clientId);
        assert.equal(targets.pattern, blocks[0].clientId);
    });

    await check('Toolbar shortcuts select component or whole pattern without changing content', async () => {
        const blocks = wp.blocks.parse(patterns.find(item => item.name === 'bcgov-clarity/comparison-cards').content);
        const editor = wp.data.select('core/block-editor');
        wp.data.dispatch('core/block-editor').resetBlocks(blocks);
        const card = descendants(blocks).find(block => block.attributes.className === 'bc-comparison-card');
        const paragraph = descendants(card.innerBlocks).find(block => block.name === 'core/paragraph');
        const before = wp.blocks.serialize(editor.getBlocks());
        const sidebarCalls = [];
        // BlockControls normally supplies a toolbar slot inside the page/site editor.
        // Render its children here so the actual native buttons can be exercised.
        const shortcutWindow = { wp: { ...wp,
            blockEditor: { ...wp.blockEditor, BlockControls: props => props.children },
            hooks: { addFilter() {} },
            data: { ...wp.data, dispatch: name => name === 'core/interface' ? { enableComplementaryArea: (...args) => sidebarCalls.push(args) } : wp.data.dispatch(name) },
        } };
        shortcutWindow.wp.data.useRegistry = () => ({ select: wp.data.select, dispatch: shortcutWindow.wp.data.dispatch });
        const { ComponentShortcut } = evaluate('editor-tools', shortcutWindow, ['ComponentShortcut']);
        const mount = w.document.createElement('div');
        w.document.body.append(mount);
        const mounted = wp.element.createRoot(mount);
        const h = wp.element.createElement;
        const render = clientId => mounted.render(h(wp.components.Toolbar, { label: 'Pattern shortcuts' }, h(ComponentShortcut, { clientId, isSelected: true })));
        try {
            render(paragraph.clientId);
            await waitFor(() => mount.querySelector('[aria-label="Select entire pattern"]'), 'Pattern toolbar action did not mount');
            const settings = mount.querySelector('[aria-label="Component settings"]');
            const selectPattern = mount.querySelector('[aria-label="Select entire pattern"]');
            assert.ok(settings.textContent.includes('Component settings'));
            assert.ok(settings.classList.contains('has-text'), 'Settings label does not reserve space beside its icon');
            assert.equal(selectPattern.textContent.trim(), '', 'Selection action should be icon-only');
            assert.equal(settings.parentElement, selectPattern.parentElement, 'Shortcuts are not adjacent');
            assert.equal(selectPattern.querySelector('svg').getAttribute('aria-hidden'), 'true');
            settings.click();
            await waitFor(() => editor.getSelectedBlockClientId() === card.clientId, 'Component settings selected the wrong owner');
            assert.deepEqual(sidebarCalls, [['core', 'edit-post/block']]);
            sidebarCalls.length = 0;
            selectPattern.focus();
            assert.equal(w.document.activeElement, selectPattern, 'Selection action is not keyboard focusable');
            selectPattern.click();
            await waitFor(() => editor.getSelectedBlockClientId() === blocks[0].clientId, 'Whole pattern was not selected');
            assert.deepEqual(sidebarCalls, [], 'Whole-pattern selection opened the sidebar');
            assert.equal(wp.blocks.serialize(editor.getBlocks()), before, 'Selection changed saved content');
            render(blocks[0].clientId);
            await waitFor(() => !mount.querySelector('[aria-label="Select entire pattern"]'), 'Selection action remains on the selected pattern');
            assert.ok(mount.querySelector('[aria-label="Component settings"]'), 'Component settings disappeared');
        } finally { mounted.unmount(); mount.remove(); }
    });

    await check('Pattern shortcuts keep nested, locked, synced and read-only boundaries', () => {
        const targets = (classes, modes = {}, readOnly = false) => {
            const blocks = classes.map((entry, index) => ({ clientId: String(index), name: entry === 'synced' ? 'core/block' : 'core/group', attributes: { className: entry } }));
            const byID = Object.fromEntries(blocks.map(block => [block.clientId, block]));
            return plain(w.bcgovClarityEditorTools.componentTargets({
                getSettings: () => ({ readOnly }), getBlockName: id => byID[id]?.name, getBlockAttributes: id => byID[id]?.attributes, getBlockOrder: () => [],
                getBlockParents: () => blocks.slice(0, -1).map(block => block.clientId),
                getBlockEditingMode: id => modes[id] || 'default',
                getBlocks: () => [],
            }, blocks.at(-1).clientId));
        };
        const nested = ['bc-pattern', 'bc-comparison-cards', 'bc-pattern', 'bc-icon-list', ''];
        assert.deepEqual(targets(nested), { component: '3', pattern: '2' });
        for (const mode of ['disabled', 'contentOnly']) {
            assert.deepEqual(targets(nested, { 3: mode }), { component: null, pattern: null });
        }
        assert.deepEqual(targets(['bc-pattern', 'synced', 'bc-icon-list', '']), { component: '2', pattern: null });
        assert.deepEqual(targets(nested, {}, true), { component: null, pattern: null });
        assert.deepEqual(targets(['ordinary-content', '']), { component: null, pattern: null });
    });

    await check('Step layout and marker switches preserve saved bodies, links and chosen icons', () => {
        const blocks = wp.blocks.parse(patterns.find(item => item.name === 'bcgov-clarity/icon-roadmap').content);
        const steps = descendants(blocks).find(block => block.name === 'bcgov-clarity/steps');
        const heading = descendants(steps.innerBlocks).find(block => block.name === 'core/heading');
        heading.attributes.content = '<a href="/leave/#requirements">Check the requirements</a>';
        const icons = descendants(steps.innerBlocks).filter(block => block.name === 'bcgov-clarity/icon').map(block => block.attributes.icon);
        assert.ok(icons.length > 0, 'Fixture has no stored step icons');
        const before = wp.blocks.serialize(steps.innerBlocks);
        for (const presentation of ['cards', 'roadmap', 'connected', 'simple']) {
            for (const markers of ['numbers', 'icons', '']) {
                const changed = wp.blocks.cloneBlock(steps, { presentation, markers });
                const saved = wp.blocks.serialize([changed]);
                const [reloaded] = wp.blocks.parse(saved);
                assert.ok(valid([reloaded]), presentation + '/' + markers + ' failed native validation');
                assert.equal(wp.blocks.serialize(reloaded.innerBlocks), before, presentation + '/' + markers + ' changed step content');
                assert.deepEqual(plain(descendants(reloaded.innerBlocks).filter(block => block.name === 'bcgov-clarity/icon').map(block => block.attributes.icon)), plain(icons));
            }
        }
    });

    await check('Featured update insertions and previews default to an editable icon', () => {
        const type = wp.blocks.getBlockType('bcgov-clarity/featured-update');
        assert.equal(type.example.attributes.visual, 'icon');
        const variation = wp.blocks.getBlockVariations(type.name, 'inserter').find(item => item.isDefault);
        assert.ok(variation, 'Default Featured update variation missing');
        assert.equal(variation.attributes.visual, 'icon');
        const pattern = patterns.find(item => item.name === type.name);
        const update = descendants(wp.blocks.parse(pattern.content)).find(block => block.name === type.name);
        assert.equal(update.attributes.visual, 'icon');
        update.attributes.icon = 'contact';
        const reloaded = wp.blocks.parse(wp.blocks.serialize([update]))[0];
        assert.equal(reloaded.attributes.icon, 'contact');
    });

    for (const slug of ['accordion-group', 'icon-information-list', 'tabbed-resource-cards', 'audience-tabs']) {
        await check('Content conversion preserves titles and bodies: ' + slug, () => {
            const pattern = patterns.find(item => item.name === 'bcgov-clarity/' + slug);
            assert.ok(pattern, 'Pattern fixture missing');
            const blocks = wp.blocks.parse(pattern.content);
            const original = descendants(blocks).find(block => w.bcgovClaritySectionLayouts.source(block));
            assert.ok(original, 'No convertible collection');
            const model = w.bcgovClaritySectionLayouts.source(original);
            const expected = model.items.map(item => ({ title: item.attrs.title, body: wp.blocks.serialize(item.body) }));
            for (const mode of ['accordion', 'tabs', 'icons']) {
                const converted = w.bcgovClaritySectionLayouts.convert(original, mode);
                const sections = descendants([converted]).find(block => block.name === 'bcgov-clarity/content-sections');
                assert.equal(sections.attributes.presentation, mode);
                assert.deepEqual(plain(sections.innerBlocks.map(block => ({ title: block.attributes.title, body: wp.blocks.serialize(block.innerBlocks) }))), plain(expected));
                assert.ok(valid(wp.blocks.parse(wp.blocks.serialize([converted]))));
                const bodies = sections.innerBlocks.map(block => wp.blocks.serialize(block.innerBlocks));
                for (const next of ['accordion', 'tabs', 'icons']) {
                    sections.attributes.presentation = next;
                    const roundtrip = wp.blocks.parse(wp.blocks.serialize([sections]))[0];
                    assert.deepEqual(plain(roundtrip.innerBlocks.map(block => wp.blocks.serialize(block.innerBlocks))), plain(bodies));
                }
            }
        });
    }

    let parses = 0;
    const pickerWP = { ...wp, richText: { ...rich, create: value => { parses++; return rich.create(value); } } };
    const pickerWindow = { wp: pickerWP };
    const picker = evaluate('page-location', pickerWindow, ['pickerModel', 'searchPages']);
    const pages = [
        { id: 1, parent: 0, title: { raw: 'Benefits' }, slug: 'benefits', status: 'publish' },
        { id: 2, parent: 1, title: { raw: 'Leave &amp; pay' }, slug: 'leave-pay', status: 'publish' },
        { id: 3, parent: 2, title: { raw: 'My child' }, slug: 'child', status: 'publish' },
        { id: 4, parent: 1, title: { raw: 'Leave' }, slug: 'leave', status: 'draft' },
        { id: 5, parent: 99, title: { raw: 'Orphan' }, slug: 'orphan', status: 'publish' },
        { id: 6, parent: 7, title: { raw: 'Cycle A' }, status: 'publish' },
        { id: 7, parent: 6, title: { raw: 'Cycle B' }, status: 'publish' },
        { id: 8, parent: 1, title: { raw: 'Private password' }, status: 'publish', bcgov_clarity_protected: true },
        { id: 9, parent: 1, title: { raw: 'Selected related page' }, status: 'publish' },
    ];
    function pageLoader(fetch) {
        const mock = { wp: { ...wp, apiFetch: fetch, url: { addQueryArgs: (path, query) => query } } };
        evaluate('page-location', mock, [], { AbortController });
        return mock.bcgovClarityLoadPages;
    }
    function pageBatch(rows, total = 1) {
        return { ok: true, json: async () => rows, headers: { get: () => String(total) } };
    }
    await check('Two simultaneous 1,000-page reads share ten requests and refresh after completion', async () => {
        const calls = [];
        const load = pageLoader(async ({ path }) => {
            calls.push(path.page);
            return pageBatch(Array.from({ length: 100 }, (_, i) => ({ id: (path.page - 1) * 100 + i + 1 })), 10);
        });
        const first = new AbortController(), second = new AbortController();
        const [left, right] = await Promise.all([
            load({ parent: 0, _fields: 'id,parent,title' }, first.signal),
            load({ _fields: 'id,parent,title', parent: 0 }, second.signal)
        ]);
        assert.deepEqual(calls, [1,2,3,4,5,6,7,8,9,10]);
        assert.deepEqual(left, right);
        assert.equal(right.length, 1000);
        assert.equal(right[999].id, 1000);
        await load({ parent: 0, _fields: 'id,parent,title' }, first.signal);
        assert.equal(calls.length, 20);
    });
    await check('Siblings, statuses and related fields stay separate and cancelling one reader keeps the others alive', async () => {
        const calls = [];
        const load = pageLoader(({ signal }) => new Promise((resolve, reject) => {
            calls.push({ resolve, signal });
            signal.addEventListener('abort', () => reject(new Error('Aborted')));
        }));
        const first = new AbortController(), second = new AbortController();
        const left = load({ parent: 0 }, first.signal), right = load({ parent: 0 }, second.signal);
        const moved = load({ parent: 1 }, second.signal), draft = load({ parent: 0, status: 'draft' }, second.signal);
        const related = load({ parent: 0, _fields: 'id,bcgov_clarity_protected' }, second.signal);
        assert.equal(calls.length, 4);
        first.abort();
        await assert.rejects(left, /cancelled/);
        assert.equal(calls[0].signal.aborted, false);
        calls.forEach(({ resolve }, index) => resolve(pageBatch([{ id: index + 1 }])));
        const rows = await Promise.all([right, moved, draft, related]);
        assert.deepEqual(rows.map(batch => batch[0].id), [1, 2, 3, 4]);
        const last = load({}, second.signal);
        second.abort();
        const retry = load({}, new AbortController().signal);
        await assert.rejects(last, /cancelled/);
        assert.ok(calls[4].signal.aborted);
        calls[5].resolve(pageBatch([{ id: 6 }]));
        assert.equal((await retry)[0].id, 6);
    });
    await check('A failed page batch can be retried without reusing a partial result', async () => {
        let tries = 0;
        const load = pageLoader(async () => ++tries === 2 ? { ok: false } : pageBatch([{ id: tries }], 2));
        const { signal } = new AbortController();
        await assert.rejects(load({}, signal), /failed/);
        assert.deepEqual(plain(await load({}, signal)), [{ id: 3 }, { id: 4 }]);
    });

    await check('Parent picker excludes self, descendants, cycles and unavailable ancestry', () => {
        const model = picker.pickerModel(pages, 2, false, []);
        assert.deepEqual(plain(model.eligible.map(page => page.id)), [1, 4, 8, 9]);
        assert.equal(model.eligible.find(page => page.id === 4).path, 'Benefits');
    });
    await check('Related picker excludes drafts, passwords, self and existing selections', () => {
        const related = pages.map(page => ({ bcgov_clarity_protected: false, ...page }));
        const model = picker.pickerModel(related, 2, true, [9]);
        assert.deepEqual(plain(model.eligible.map(page => page.id)), [1, 3, 5]);
        assert.equal(model.eligible.find(page => page.id === 5).orphan, true);
    });
    await check('Search ranks exact titles before prefixes, title words and ancestor matches', () => {
        const model = picker.pickerModel([
            { id: 1, parent: 0, title: { raw: 'Leave guide' } },
            { id: 2, parent: 1, title: { raw: 'Forms' } },
            { id: 3, parent: 0, title: { raw: 'Taking leave' } },
            { id: 4, parent: 0, title: { raw: 'Leave' } },
        ], 99, false, []);
        assert.deepEqual(plain(picker.searchPages(model.eligible, ' LEAVE ').map(page => page.id)), [4, 1, 3, 2]);
        assert.deepEqual(plain(picker.searchPages(model.eligible, 'no-match')), []);
    });
    await check('Picker parses each title once for a large catalogue', () => {
        const catalogue = Array.from({ length: 903 }, (_, index) => ({ id: index + 1, parent: index ? Math.floor(index / 4) : 0, title: { raw: '<strong>Page &amp; records ' + index + '</strong>' }, status: 'publish' }));
        parses = 0;
        const start = performance.now();
        const model = picker.pickerModel(catalogue, 9999, false, []);
        assert.equal(model.eligible.length, catalogue.length);
        assert.equal(model.eligible[902].name, 'Page & records 902');
        timings.pickerModelMs = performance.now() - start;
        assert.ok(parses <= catalogue.length, 'Title parser budget exceeded: ' + parses);
        timings.pickerTitleParses = parses;
    });

    let chosenIDs = [];
    const fake = { wp: { i18n: { __: value => value }, richText: rich, element: { createElement: element }, components: { FormTokenField: 'Tokens' } } };
    const { Terms } = evaluate('page-creation', fake, ['Terms']);
    await check('Audience fields accept registered terms and preserve unresolved saved IDs', () => {
        const tree = Terms({ label: 'Written for', terms: [{ id: 1, name: 'Everyone' }, { id: 2, name: 'Supervisors' }], value: [1, 999], onChange: ids => { chosenIDs = plain(ids); } });
        const field = walk(tree).find(node => node.type === 'Tokens');
        assert.equal(field.props.__experimentalValidateInput('invented label'), false);
        assert.equal(field.props.__experimentalValidateInput('Everyone'), true);
        field.props.onChange(['Supervisors', 'invented label']);
        assert.deepEqual(chosenIDs, [2, 999]);
        assert.equal(field.props.__experimentalExpandOnFocus, true);
    });

    await check('Selected parent badge and audience suggestions render with native controls', async () => {
        w.eval(instrument('page-location', ['LocationRow']));
        const LocationRow = w.__clarityTest.LocationRow;
        w.eval(instrument('page-creation', ['Terms']));
        const NativeTerms = w.__clarityTest.Terms;
        const mount = w.document.createElement('div');
        w.document.body.append(mount);
        w.document.body.classList.add('wp-admin');
        const style = w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(root, 'assets/css/editor-ui.css'), 'utf8');
        w.document.head.append(style);
        const mounted = wp.element.createRoot(mount);
        const h = wp.element.createElement;
        try {
            mounted.render(h('div', { className: 'bc-location-modal' },
                h('ul', {}, h(LocationRow, { page: { id: 2, name: 'Pay and benefits', status: 'publish', selectable: true }, groups: {}, selected: 2, depth: 0, statusLabels: {}, choose() {} })),
                h(NativeTerms, { label: 'Written for', terms: [{ id: 1, name: 'Everyone' }, { id: 2, name: 'Supervisors' }], value: [], onChange() {} }),
            ));
            await waitFor(() => mount.querySelector('.components-form-token-field__input'), 'Native controls did not mount');
            const button = mount.querySelector('.bc-location-choice');
            const badge = button.querySelector('.bc-location-selected');
            assert.equal(button.getAttribute('aria-pressed'), 'true');
            assert.equal(button.querySelector('.bc-location-name').textContent, 'Pay and benefits');
            assert.equal(badge.textContent, 'Selected');
            assert.ok(parseFloat(w.getComputedStyle(button).gap) > 0, 'Selected badge has no spacing');
            assert.notEqual(w.getComputedStyle(badge).backgroundColor, w.getComputedStyle(badge).color);
            const input = mount.querySelector('.components-form-token-field__input');
            input.focus();
            await waitFor(() => input.getAttribute('aria-expanded') === 'true' && mount.textContent.includes('Everyone') && mount.textContent.includes('Supervisors'), 'Audience choices did not open on focus');
        } finally { mounted.unmount(); mount.remove(); style.remove(); }
    });

    await check('Metadata subscriptions reuse unchanged paths and refresh changed parents', () => {
        let projection, component, blockReads = 0;
        const records = {
            1: { id: 1, parent: 0, slug: 'pay', title: { raw: 'Pay' }, meta: {} },
            2: { id: 2, parent: 1, slug: 'benefits', title: { raw: 'Benefits' }, meta: {} },
        };
        const attributes = { parent: 2, featured_media: 0, template: '', meta: {}, excerpt: 'Introduction', slug: 'page', title: 'Page', status: 'publish', link: '/page/' };
        const editor = { getEditedPostAttribute: key => attributes[key], getCurrentPostAttribute: key => attributes[key], getCurrentPostId: () => 10, getCurrentPostType: () => 'page', isSavingPost: () => false, isAutosavingPost: () => false, isPostSavingLocked: () => false };
        const core = { getEntityRecord: (type, name, id) => records[id], hasResolutionFailed: () => false, canUser: () => true };
        const selectors = name => name === 'core/editor' ? editor : name === 'core' ? core : { getBlocks: () => { blockReads++; return []; }, getBlocksByName: () => [] };
        const settingsWindow = {
            wp: { element: { createElement: element, Fragment: 'Fragment', useState: value => [value, () => {}], useMemo: fn => fn(), useEffect() {}, useRef: () => ({ current: null }) }, editor: { PluginDocumentSettingPanel: 'Panel' }, editPost: {},
                data: { useSelect: fn => { projection = fn; return fn(selectors); }, dispatch: () => ({}) }, plugins: { registerPlugin: (name, settings) => { component = settings.render; } }, blockEditor: { MediaUploadCheck: 'MediaCheck', MediaUpload: 'MediaUpload' }, components: {}, richText: rich },
            bcgovClarityPageSettings: { homeId: 999, siteUrl: 'https://clarity-tests.example/' }, bcgovClarityPageLayouts: {}, bcgovClarityUsePageOrder: () => ({}), bcgovClarityEditorTools: { IconPicker: 'IconPicker', PageIconPicker: 'PageIconPicker', pageUsesCardImages: () => false, pageUsesCardIcons: () => false }, bcgovClarityTitleSettings: { styles: { plain: 'Plain' } },
        };
        evaluate('page-location', settingsWindow);
        evaluate('page-settings', settingsWindow);
        component();
        const first = projection(selectors);
        for (let index = 0; index < 50; index++) {
            const next = projection(selectors);
            for (const key of Object.keys(first)) assert.equal(next[key], first[key], 'Unrelated update changed ' + key);
        }
        assert.equal(blockReads, 0, 'Metadata read complete page block trees');
        records[2] = { ...records[2], slug: 'new-benefits', title: { raw: 'Updated benefits' } };
        const changed = projection(selectors);
        assert.deepEqual(plain(changed.parentPath), ['pay', 'new-benefits']);
        assert.deepEqual(plain(changed.parentNames), ['Pay', 'Updated benefits']);
    });

    await check('Saved page links take precedence and only relevant parent paths are explained', () => {
        const mock = { wp: { element: { createElement: element }, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} } } };
        evaluate('page-location', mock);
        const { pageAddress } = evaluate('page-settings', mock, ['pageAddress']);
        const page = {
            type: 'page', status: 'publish', pathReady: true, parentNames: ['Pay', 'Benefits'],
            parentPath: ['pay', 'old-name'], link: '/custom/address/',
        };
        const render = (changes, changed = false, pattern = '/%pagename%/') =>
            pageAddress({ ...page, ...changes }, pattern, 'child', changed, name => name.toLowerCase());
        const address = node => walk(node).find(item => item.props.className === 'bc-page-address')?.children[0];
        const rows = node => walk(node).filter(item => item.type === 'li');
        assert.equal(address(render({})), page.link);
        assert.equal(rows(render({})).length, 0);
        const preview = render({}, true);
        assert.equal(address(preview), '/pay/old-name/child/');
        assert.equal(rows(preview).length, 1);
        assert.equal(rows(preview)[0].children[0], 'Benefits');
        assert.equal(rows(render({ parentPath: ['pay', 'benefits'] }, true)).length, 0);
        assert.equal(render({ pathReady: false }, true), null);
        assert.equal(address(render({ pathReady: false })), page.link);
        assert.equal(address(render({ status: 'draft', link: '/?page_id=9' })), '/pay/old-name/child/');
        assert.equal(address(render({ link: '/?page_id=9' }, false, '')), '/?page_id=9');
    });

    await check('Audience panel uses the native controls only for assignable Clarity page terms', () => {
        const post = {};
        const mock = { wp: {
            element: { createElement: element }, editor: { PostTaxonomies: 'Taxonomies', PluginDocumentSettingPanel: 'Panel' },
            plugins: { registerPlugin() {} }, data: {
                dispatch: () => ({ removeEditorPanel() {} }),
                useSelect: fn => fn(() => ({ getCurrentPost: () => post })),
            },
        } };
        const { AudienceSettings, groupAudience } = evaluate('page-settings', mock, ['AudienceSettings', 'groupAudience']);
        assert.equal(groupAudience('page'), true);
        assert.equal(groupAudience('post'), false);
        assert.equal(AudienceSettings(), null);
        post._links = { 'wp:action-assign-bc_audience': [{}], 'wp:action-assign-unrelated': [{}] };
        const wrapper = walk(AudienceSettings()).find(node => node.type === 'Taxonomies').props.taxonomyWrapper;
        const field = slug => wrapper('Native control', { slug, rest_base: slug, labels: { menu_name: 'Written for' } });
        assert.equal(field('unrelated'), null);
        assert.equal(field('bc_applicability'), null);
        assert.ok(field('bc_audience').children.includes('Native control'));
        delete mock.wp.editor.PostTaxonomies;
        assert.equal(groupAudience('page'), false);
    });

    await check('Page ordering decodes each title once and retains duplicate/status labels', () => {
        let parses = 0;
        const siblings = Array.from({ length: 1000 }, (_, index) => ({ id: index + 1, title: { raw: index < 2 ? 'Benefits' : 'Page ' + index }, slug: 'page-' + index, status: index === 1 ? 'draft' : 'publish' }));
        const mock = { wp: { ...wp, element: { ...wp.element, createElement: element, useMemo: fn => fn() }, richText: { ...rich, create: input => { parses++;return rich.create(input); } } }, bcgovClarityPageSettings: { locationStatusLabels: { draft: 'Draft' } } };
        evaluate('page-location', mock);
        const { PageOrderControls } = evaluate('page-order', mock, ['PageOrderControls']);
        const tree = PageOrderControls({ model: { siblings, after: 2, valid: true, ready: true } });
        const options = walk(tree).find(node => node.props.label === 'After').props.options;
        assert.equal(parses, 1000);
        assert.equal(options[0].label, 'Benefits (page-0)');
        assert.equal(options[1].label, 'Benefits (page-1) (Draft)');
    });

    await check('Table normalization reuses immutable rows and skips unrelated sections', () => {
        const { normalizeTable } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['normalizeTable']);
        let reads = 0;
        const cell = (tag, content) => ({ get tag() { reads++; return tag; }, content, scope: tag === 'th' ? 'col' : undefined });
        const a = { head: [{ cells: Array.from({ length: 8 }, () => cell('th', 'Heading')) }], body: Array.from({ length: 500 }, () => ({ cells: Array.from({ length: 8 }, () => cell('td', 'Value')) })), foot: [{ cells: Array.from({ length: 8 }, () => cell('td', 'Total')) }] };
        const normalized = normalizeTable(a);
        assert.equal(normalized.head, a.head);assert.equal(normalized.body, a.body);assert.equal(normalized.foot, a.foot);
        reads = 0;
        assert.deepEqual(plain(normalizeTable({ ...a, caption: 'Changed title' }, [])), {});
        assert.equal(reads, 0);
        const body = a.body.slice();body[200] = { cells: Array.from({ length: 8 }, () => cell('td', 'Changed')) };
        const update = normalizeTable({ ...a, body }, ['body']);
        assert.equal(reads, 8, 'Unchanged rows were scanned again');
        assert.equal(update.body, body);assert.ok(!('head' in update) && !('foot' in update));
        const { editTableStructure } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['editTableStructure']);
        const added = editTableStructure(a, { section: 'body', row: 0, column: 0 }, 'row-below', 20);
        assert.equal(added.patch.body[0], a.body[0]);assert.equal(added.patch.body[21], a.body[1]);assert.equal(added.patch.foot, a.foot);
        const rowHeadings = normalizeTable({ ...a, className: 'bc-data-table-row-headers' }, ['body']);
        assert.equal(rowHeadings.body[0].cells[0].tag, 'th');assert.equal(rowHeadings.body[0].cells[0].scope, 'row');
        assert.equal(a.body[0].cells[0].tag, 'td');
    });
    await check('Table validation shares row scans and refreshes changed rows', () => {
        const { tableIssues, tableStructureEditable } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['tableIssues', 'tableStructureEditable']);
        let scans = 0;
        const cells = tag => Array.from({ length: 8 }, () => ({ tag, content: 'Text', get colspan() { scans++; return undefined; } }));
        const a = { caption: 'Title', head: [{ cells: cells('th') }], body: Array.from({ length: 500 }, () => ({ cells: cells('td') })) };
        assert.deepEqual(plain(tableIssues(a)), []);assert.equal(tableStructureEditable(a), true);
        scans = 0;
        for (let index = 0; index < 10; index++) { tableIssues(a); tableStructureEditable(a); }
        assert.equal(scans, 0, 'Unchanged cells were rescanned');
        const body = a.body.slice();body[100] = { cells: [{ tag: 'td', content: 'Merged', colspan: 2 }, ...a.body[100].cells.slice(1)] };
        assert.ok(tableIssues({ ...a, body }).includes('Use a simple table without merged cells.'));
        assert.equal(tableStructureEditable({ ...a, body }), false);
        const headings = { ...a, className: 'bc-data-table-row-headers' };
        assert.deepEqual(plain(tableIssues(headings)), []);
        const empty = a.body.slice();empty[20] = { cells: [{ tag: 'td', content: '' }, ...a.body[20].cells.slice(1)] };
        assert.ok(tableIssues({ ...headings, body: empty }).includes('Give each row a row heading.'));
        assert.deepEqual(plain(tableIssues(headings)), [], 'Returning to a valid row reused a stale error');
        const head = [{ cells: [{ tag: 'th', content: '' }, ...a.head[0].cells.slice(1)] }];
        assert.ok(tableIssues({ ...a, head }).includes('Give each column a heading.'));
        assert.deepEqual(plain(tableIssues(a)), []);
    });
    await check('Pattern settings resolve through metadata without reading text subtrees', () => {
        const { findPatternOptions } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['findPatternOptions']);
        const records = { pattern: { name: 'core/group', attributes: { className: 'bc-pattern' }, children: ['heading', 'collection'] }, heading: { name: 'core/heading', attributes: {}, children: [] }, collection: { name: 'core/group', attributes: { className: 'bc-icon-list' }, children: [] } };
        const selectors = { getSettings: () => ({}), getBlockParents: id => id === 'heading' ? ['pattern'] : [], getBlockEditingMode: () => 'default', getBlockName: id => { assert.ok(records[id], 'Read past the second controls owner');return records[id].name; }, getBlockAttributes: id => records[id].attributes, getBlockOrder: id => records[id].children, getBlock: () => { throw Error('Read a full block tree'); }, getBlocks: () => { throw Error('Read all descendant content'); } };
        assert.equal(findPatternOptions(selectors, 'pattern').id, 'collection');
        assert.deepEqual(plain(w.bcgovClarityEditorTools.componentTargets(selectors, 'heading')), { component: 'collection', pattern: 'pattern' });
        records.second = { name: 'core/group', attributes: { className: 'bc-comparison-cards' }, children: [] };
        records.pattern.children = ['collection', 'second', 'unvisited'];
        assert.deepEqual(plain(w.bcgovClarityEditorTools.componentTargets(selectors, 'pattern')), { component: 'pattern', pattern: 'pattern' });
    });

    await check('Link guidance reads only the actual card and skips ordinary text subtrees', () => {
        let reads = 0;
        const attributes = { leaf: {}, card: {}, pattern: { className: 'bc-pattern' } };
        const selectors = { getBlockParents: () => ['pattern', 'card'], getBlockAttributes: id => attributes[id], getBlock: id => {
            assert.equal(id, 'card', 'Scanned an ordinary block or its enclosing pattern');reads++;
            return { name: 'core/group', attributes: attributes.card, innerBlocks: [{ name: 'core/heading', attributes: { content: 'Linked title' }, innerBlocks: [] }] };
        } };
        const mock = { wp: { ...wp, hooks: { addFilter() {} }, element: { ...wp.element, createElement: element }, data: { useSelect: fn => fn(() => selectors) }, richText: { create: () => ({ formats: [[{ type: 'core/link', attributes: { url: '/destination/' } }]] }) } } };
        const { LinkGuidance } = evaluate('editor-tools', mock, ['LinkGuidance']);
        assert.equal(LinkGuidance({ clientId: 'leaf', isSelected: true }), null);assert.equal(reads, 0);
        attributes.card = { className: 'bc-image-card' };
        const linked = LinkGuidance({ clientId: 'leaf', isSelected: true });
        assert.ok(walk(linked).some(node => node.children?.includes('The card title links to its destination. Keep the description as plain text.')));assert.equal(reads, 1);
        attributes.leaf = { className: 'bc-navigation-sublinks' };reads = 0;
        assert.ok(LinkGuidance({ clientId: 'leaf', isSelected: true }));assert.equal(reads, 0);
    });

    await check('Pasted HTML tables become Data tables without converting saved native tables', () => {
        const { tableIssues } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['tableIssues']);
        const html = '<table class="source-table"><tbody><tr><td>First</td><td><a href="https://example.org/">Link</a></td></tr><tr><td>Second</td><td>Value</td></tr></tbody></table>';
        const blocks = wp.blocks.rawHandler({ HTML: html, mode: 'BLOCKS' });
        const table = descendants(blocks).find(block => block.name === 'core/table');
        assert.ok(table);
        assert.equal(table.attributes.metadata.bcDataTable, true);
        assert.ok(table.attributes.className.includes('bc-data-table'));
        assert.equal(table.attributes.head.length, 1);
        assert.equal(table.attributes.body.length, 2);
        assert.equal(table.attributes.body[0].cells[0].content, 'First');
        const pastedCell = w.document.createElement('div');
        pastedCell.innerHTML = table.attributes.body[0].cells[1].content;
        const links = pastedCell.querySelectorAll('a');
        assert.equal(links.length, 1);
        assert.equal(links[0].getAttribute('href'), 'https://example.org/');
        assert.equal(links[0].textContent, 'Link');
        assert.ok(tableIssues(table.attributes).includes('Enter a table title.'));
        assert.ok(tableIssues(table.attributes).includes('Give each column a heading.'));
        assert.ok(valid(wp.blocks.parse(wp.blocks.serialize(blocks))));
        const old = wp.blocks.createBlock('core/table', { body: [{ cells: [{ tag: 'td', content: 'Existing table' }] }] });
        const reloaded = wp.blocks.parse(wp.blocks.serialize([old]))[0];
        assert.ok(!reloaded.attributes.metadata?.bcDataTable, 'Opening saved content converts existing tables');
    });
    await check('Pasted explicit headers and merged-cell data retain their contents', () => {
        const convert = html => descendants(wp.blocks.rawHandler({ HTML: html, mode: 'BLOCKS' })).find(block => block.name === 'core/table').attributes;
        const headings = convert('<table><tbody><tr><th>Name</th><th>Value</th></tr><tr><td>A</td><td>B</td></tr></tbody></table>');
        assert.equal(headings.head[0].cells[0].content, 'Name');
        assert.equal(headings.body.length, 1);
        const merged = convert('<table><tbody><tr><td colspan="2">Keep this</td></tr><tr><td>A</td><td>B</td></tr></tbody></table>');
        assert.equal(Number(merged.body[0].cells[0].colspan), 2);
        assert.equal(merged.body[0].cells[0].content, 'Keep this');
    });
    await check('Table row and column actions preserve content and required headings', () => {
        const { editTableStructure } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['editTableStructure']);
        const a = { className: 'bc-data-table', caption: 'Keep the title', head: [{ cells: [{ content: 'Name', tag: 'th' }, { content: 'Value', tag: 'th' }] }], body: [{ cells: [{ content: 'A', tag: 'td' }, { content: '<strong>B</strong>', tag: 'td' }] }, { cells: [{ content: 'C', tag: 'td' }, { content: 'D', tag: 'td' }] }], foot: [{ cells: [{ content: 'Total', tag: 'td' }, { content: '2', tag: 'td' }] }] };
        const before = JSON.stringify(a), selected = { section: 'body', row: 0, column: 1 };
        for (const action of ['row-above', 'row-below', 'delete-row', 'column-before', 'column-after', 'delete-column']) {
            const result = editTableStructure(a, selected, action);
            assert.ok(result, action);
            const merged = { ...a, ...plain(result.patch) };
            assert.equal(merged.caption, 'Keep the title');
            assert.equal(merged.head.length, 1);
            assert.equal(merged.body.length, action === 'delete-row' ? 1 : action.startsWith('row-') ? 3 : 2);
            assert.equal(merged.head[0].cells.length, action === 'delete-column' ? 1 : action.startsWith('column-') ? 3 : 2);
            assert.ok(merged.head[0].cells.every(cell => cell.tag === 'th' && cell.scope === 'col'));
            assert.equal(JSON.stringify(a), before, 'Source attributes were mutated');
            const parsed = wp.blocks.parse(wp.blocks.serialize([wp.blocks.createBlock('core/table', merged)]));
            assert.ok(valid(parsed));
        }
        assert.equal(editTableStructure(a, { section: 'head', row: 0, column: 0 }, 'delete-row'), null);
        const one = { head: [{ cells: [{ content: 'Only', tag: 'th' }] }], body: [{ cells: [{ content: 'Keep', tag: 'td' }] }] };
        assert.equal(editTableStructure(one, { section: 'body', row: 0, column: 0 }, 'delete-column'), null);
        const complex = { ...a, body: [{ cells: [{ content: 'Merged', tag: 'td', colspan: 2 }] }] };
        assert.equal(editTableStructure(complex, selected, 'row-below'), null);
    });

    await check('Bulk table insertion adds twenty independent rows and validates its count', () => {
        const { editTableStructure } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['editTableStructure']);
        const a = { className: 'bc-data-table bc-data-table-row-headers', head: [{ cells: [{ content: 'Name', tag: 'th' }, { content: 'Value', tag: 'th' }] }], body: [{ cells: [{ content: 'First', tag: 'th' }, { content: 'One', tag: 'td' }] }, { cells: [{ content: 'Last', tag: 'th' }, { content: 'Two', tag: 'td' }] }], foot: [{ cells: [{ content: 'Total', tag: 'td' }, { content: '2', tag: 'td' }] }] };
        const selected = { section: 'body', row: 0, column: 0 };
        const result = editTableStructure(a, selected, 'row-below', 20);
        assert.equal(result.patch.body.length, 22);
        assert.equal(result.patch.body[0].cells[0].content, 'First');
        assert.equal(result.patch.body[21].cells[0].content, 'Last');
        assert.equal(result.patch.foot[0].cells[0].content, 'Total');
        assert.ok(result.patch.body.slice(1, 21).every(row => row.cells[0].tag === 'th' && row.cells[0].scope === 'row'));
        assert.notEqual(result.patch.body[1], result.patch.body[2]);
        assert.notEqual(result.patch.body[1].cells[0], result.patch.body[2].cells[0]);
        for (const count of [0, -1, 1.5, 101, '', 'bad']) assert.equal(editTableStructure(a, selected, 'row-below', count), null);
        assert.equal(a.body.length, 2);
    });
    await check('Explicit table Tab navigation follows cells and allows normal exit', () => {
        const { moveTableCell } = evaluate('pattern-components', { wp: { ...wp, hooks: { addFilter() {} }, domReady() {} }, bcgovClarityEditorTools: w.bcgovClarityEditorTools }, ['moveTableCell']);
        const root = w.document.createElement('div');root.innerHTML = '<table><thead><tr><th><div contenteditable="true" tabindex="-1">Header</div></th></tr></thead><tbody><tr><td><div contenteditable="true" tabindex="-1">First</div></td></tr><tr><td><div contenteditable="true" tabindex="-1">Last</div></td></tr></tbody></table>';
        w.document.body.append(root);
        try {
            const cells = root.querySelectorAll('[contenteditable]');let prevented = false;
            const event = (target, shiftKey = false) => ({ key: 'Tab', target, shiftKey, preventDefault() { prevented = true; }, stopPropagation() {} });
            cells[0].focus();assert.equal(moveTableCell(event(cells[0]), root), true);assert.equal(w.document.activeElement, cells[1]);assert.equal(prevented, true);
            assert.equal(moveTableCell(event(cells[1], true), root), true);assert.equal(w.document.activeElement, cells[0]);
            prevented = false;assert.equal(moveTableCell(event(cells[2]), root), false);assert.equal(prevented, false);
            assert.equal(moveTableCell(event(cells[0], true), root), false);
            assert.equal(moveTableCell({ ...event(cells[1]), ctrlKey: true }, root), false);
        } finally { root.remove(); }
    });

    await check('Table controls use the current editor registry and respect read-only settings', () => {
        let readOnly = false, writes = 0, state = 0;
        const base = { className: 'bc-data-table', caption: 'Title', head: [{ cells: [{ tag: 'th', content: 'A' }, { tag: 'th', content: 'B' }] }], body: [{ cells: [{ tag: 'td', content: 'Old text' }, { tag: 'td', content: 'Value' }] }] };
        let latest = { ...base, body: [{ cells: [{ tag: 'td', content: 'Latest cell edit' }, { tag: 'td', content: 'Value' }] }] };
        const selectors = { getSettings: () => ({ readOnly }), getBlockEditingMode: () => 'default', getBlockAttributes: () => latest };
        const registry = { select: () => selectors };
        const mock = { wp: { ...wp, hooks: { addFilter() {} }, domReady() {},
            element: { ...wp.element, createElement: element, useState: value => [state++ === 1 ? { section: 'body', row: 0, column: 0 } : value, () => {}], useRef: () => ({ current: null }), useEffect() {}, useMemo: fn => fn() },
            data: { ...wp.data, useRegistry: () => registry, useSelect: fn => fn(registry.select), select: () => { throw Error('Used the global editor instead of its registry'); } }
        }, bcgovClarityEditorTools: w.bcgovClarityEditorTools };
        const { TableEdit } = evaluate('pattern-components', mock, ['TableEdit']);
        const tree = TableEdit({ attributes: base, clientId: 'private-editor-table', isSelected: true, original: 'NativeTable', setAttributes: patch => { writes++; latest = { ...latest, ...plain(patch) }; } });
        const add = walk(tree).find(node => node.children?.includes('Insert column after'));
        assert.ok(add && !add.props.disabled);
        add.props.onClick();
        assert.equal(latest.body[0].cells[0].content, 'Latest cell edit');
        assert.equal(latest.head[0].cells.length, 3);
        readOnly = true;
        const before = writes;
        add.props.onClick();
        assert.equal(writes, before, 'A stale button edited a read-only table');
    });

    await check('Navigation card previews follow styles and guide state without saving preview flags', () => {
        let registration, meta = { _bc_navigation_cards: 'rows', _bc_guide_start: false };
        const mock = { wp: { ...wp, element: { ...wp.element, createElement: element },
            blocks: { ...wp.blocks, registerBlockType: (name, settings) => { registration = settings; } },
            blockEditor: { ...wp.blockEditor, useBlockProps: () => ({}) }, data: { ...wp.data, useSelect: fn => fn(() => ({ getCurrentPostId: () => 42, getEditedPostAttribute: () => meta })) } },
            bcgovClarityEditorTools: w.bcgovClarityEditorTools,
            bcgovClarityTemplateBlocks: { 'child-page-cards': w.bcgovClarityTemplateBlocks['child-page-cards'] } };
        const { NavigationCardsPreview } = evaluate('template-blocks', mock, ['NavigationCardsPreview']);
        const block = wp.blocks.createBlock('bcgov-clarity/child-page-cards');
        const saved = wp.blocks.serialize([block]);
        const tree = registration.edit({ attributes: Object.freeze({ ...block.attributes }), context: { postId: 42 }, isSelected: true });
        const renderer = walk(tree).find(node => node.type === NavigationCardsPreview);
        const preview = renderer.type(renderer.props);
        assert.ok(preview);
        assert.equal(preview.props.attributes.editorPreview, true);
        assert.equal(preview.props.attributes.previewStyle, 'rows');
        assert.equal(preview.props.attributes.previewGuide, 'no');
        assert.equal(preview.props.attributes.previewColumns, 3);
        meta = { _bc_navigation_cards: 'icons', _bc_guide_start: true, _bc_navigation_columns: 2 };
        const guide = NavigationCardsPreview({ attributes: block.attributes, context: { postId: 42 } });
        assert.equal(guide.props.attributes.previewStyle, 'icons');
        assert.equal(guide.props.attributes.previewGuide, 'yes');
        assert.equal(guide.props.attributes.previewColumns, 2);
        assert.equal(NavigationCardsPreview({ attributes: block.attributes, context: { postId: 99 } }).props.attributes.previewStyle, '');
        assert.equal(preview.props.urlQueryArgs.post_id, 42);
        assert.equal(block.attributes.editorPreview, false);
        assert.equal(wp.blocks.serialize([block]), saved);
        assert.ok(!saved.includes('editorPreview'));
        assert.ok(!saved.includes('previewGuide'));
        assert.ok(!saved.includes('previewColumns'));
    });

    await check('Navigation cards move, retain removal protection after saving and respect inherited movement locks', () => {
        const actions = wp.data.dispatch('core/block-editor'), editor = wp.data.select('core/block-editor');
        actions.updateSettings({ allowedBlockTypes: true, templateLock: false });
        const card = wp.blocks.createBlock('bcgov-clarity/child-page-cards');
        const opening = wp.blocks.createBlock('core/paragraph', { content: 'Opening' });
        const closing = wp.blocks.createBlock('core/paragraph', { content: 'Closing' });
        actions.resetBlocks([opening, card, closing]);
        assert.equal(editor.canRemoveBlock(card.clientId), false);
        assert.equal(editor.canMoveBlocks([card.clientId]), true);
        actions.moveBlocksUp([card.clientId]);
        assert.equal(editor.getBlockOrder()[0], card.clientId);
        const reloaded = wp.blocks.parse(wp.blocks.serialize(editor.getBlocks()));
        assert.equal(reloaded[0].attributes.lock.remove, true);
        assert.notEqual(reloaded[0].attributes.lock.move, true);
        actions.updateSettings({ templateLock: 'all' });
        assert.equal(editor.canMoveBlocks([card.clientId]), false, 'The block overrides the template movement lock');
        actions.updateSettings({ templateLock: false });
        const group = wp.blocks.createBlock('core/group', {}, [reloaded[0]]);
        actions.resetBlocks([group]);
        // Native locks do not propagate to containers. The published fallback and
        // recovery action cover deletion of an enclosing group.
        assert.equal(editor.canRemoveBlock(group.clientId), true);
        assert.equal(wp.blocks.getBlockType('bcgov-clarity/child-page-cards').supports.multiple, false);
        actions.resetBlocks([]);
        assert.equal(editor.canInsertBlockType('bcgov-clarity/child-page-cards'), true, 'Hidden inserter support prevents restoration');
    });
    await check('The native card lookup matches document order across nested groups and synced references', () => {
        const actions = wp.data.dispatch('core/block-editor'), editor = wp.data.select('core/block-editor');
        const mock = { wp: { ...wp, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} } } };
        const { navigationCardId } = evaluate('page-settings', mock, ['navigationCardId']);
        const name = 'bcgov-clarity/child-page-cards';
        const content = Array.from({ length: 500 }, () => wp.blocks.createBlock('core/paragraph'));
        const reference = wp.blocks.createBlock('core/block', { ref: 42 });
        const nested = wp.blocks.createBlock(name), other = wp.blocks.createBlock(name);
        actions.resetBlocks([...content, reference]);
        assert.equal(navigationCardId(editor), undefined);
        actions.resetBlocks([reference, wp.blocks.createBlock('core/group', {}, [nested]), other]);
        const previous = editor.getClientIdsWithDescendants().filter(id => editor.getBlockName(id) === name);
        assert.deepEqual(plain(editor.getBlocksByName(name)), plain(previous));
        assert.equal(navigationCardId(editor), nested.clientId);
        actions.resetBlocks([]);
    });

    await check('Topic conversion removes only navigation cards, preserves surrounding content and respects template locks', async () => {
        const actions = wp.data.dispatch('core/block-editor'), editor = wp.data.select('core/block-editor');
        const mock = { wp: { ...wp, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} } } };
        const { removeNavigationCards } = evaluate('page-settings', mock, ['removeNavigationCards']);
        const before = wp.blocks.createBlock('core/paragraph', { content: 'Keep before' }), after = wp.blocks.createBlock('core/paragraph', { content: 'Keep after' });
        const card = wp.blocks.createBlock('bcgov-clarity/child-page-cards');
        actions.updateSettings({ allowedBlockTypes: true, templateLock: false });
        actions.resetBlocks([before, wp.blocks.createBlock('core/group', {}, [card, after])]);
        assert.equal(editor.canRemoveBlock(card.clientId), false);
        await removeNavigationCards();
        assert.equal(editor.getBlock(card.clientId), null);
        assert.equal(editor.getBlock(before.clientId).attributes.content.toString(), 'Keep before');
        assert.equal(editor.getBlock(after.clientId).attributes.content.toString(), 'Keep after');
        assert.equal(editor.getBlocks()[1].name, 'core/group');
        await removeNavigationCards();
        const locked = wp.blocks.createBlock('bcgov-clarity/child-page-cards');
        actions.resetBlocks([locked]); actions.updateSettings({ templateLock: 'all' });
        await assert.rejects(removeNavigationCards(), /template.*block locks/);
        assert.ok(editor.getBlock(locked.clientId)); assert.equal(editor.getBlock(locked.clientId).attributes.lock.remove, true);
        actions.updateSettings({ templateLock: false }); actions.resetBlocks([]);
    });

    await check('Navigation starter keeps one protected cards block and recovery preserves existing content', async () => {
        const actions = wp.data.dispatch('core/block-editor'), editor = wp.data.select('core/block-editor');
        const mock = { wp: { ...wp, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} },
            element: { ...wp.element, createElement: element, useState: value => [value, () => {}] },
            data: { ...wp.data, useSelect: fn => fn(wp.data.select) } } };
        mock.bcgovClarityEditorTools = { IconGraphic: 'IconGraphic' };
        const { navigationStarterBlocks, NavigationCardsSetup, NavigationStarter } = evaluate('page-settings', mock, ['navigationStarterBlocks', 'NavigationCardsSetup', 'NavigationStarter']);
        const starter = navigationStarterBlocks(wp.blocks.parse(patterns.find(item => item.name === 'bcgov-clarity/page-topic').content));
        const cards = descendants(starter).filter(block => block.name === 'bcgov-clarity/child-page-cards');
        assert.equal(cards.length, 1);
        assert.equal(cards[0].attributes.lock.remove, true);
        const paragraph = wp.blocks.createBlock('core/paragraph', { content: 'Keep this introduction' });
        actions.resetBlocks([paragraph]);
        actions.updateSettings({ allowedBlockTypes: false });
        const blocked = walk(NavigationCardsSetup()).find(node => node.children?.includes('Add navigation cards'));
        assert.equal(blocked.props.disabled, true);
        await blocked.props.onClick();
        assert.equal(editor.getBlocks().length, 1);
        actions.updateSettings({ allowedBlockTypes: true });
        const tree = NavigationCardsSetup({ offerStarter: true });
        const controls = walk(tree);
        const starterIndex = controls.findIndex(node => node.type === NavigationStarter);
        const previewIndex = controls.findIndex(node => node.type === 'figure');
        assert.ok(starterIndex > 0 && starterIndex < previewIndex);
        const removable = walk(NavigationCardsSetup({ hasCards: true, onRemove() {} }));
        const removeIndex = removable.findIndex(node => node.children?.includes('Remove navigation cards'));
        assert.ok(removeIndex > 0 && removeIndex < removable.findIndex(node => node.type === 'figure'));
        const restore = walk(tree).find(node => node.children?.includes('Add navigation cards'));
        assert.ok(restore && !restore.props.disabled);
        await restore.props.onClick();
        await restore.props.onClick(); // Stale clicks must not duplicate the block.
        assert.equal(editor.getBlocks().length, 2);
        assert.equal(editor.getBlocks()[1].clientId, paragraph.clientId);
        assert.equal(editor.getBlocks()[1].attributes.content.toString(), 'Keep this introduction');
        assert.equal(editor.getBlocks()[0].attributes.lock.remove, true);
        let changed, columnChoice;
        const panel = walk(NavigationCardsSetup({ hasCards: true, style: 'icons', styles: { standard: 'Standard cards', plain: 'Plain cards', image: 'Image cards', icons: 'Icon cards', rows: 'Compact icon rows' }, onChange: (value, columns) => { changed = value; columnChoice = columns; } }));
        assert.equal(panel.some(node => node.children?.includes('Select navigation cards')), false);
        assert.equal(panel.some(node => node.children?.includes('Add navigation cards')), false);
        const choice = panel.find(node => node.props.label === 'Card layout');
        assert.equal(choice.props.value, 'icons-3');
        assert.equal(choice.props.options.length, 6);
        assert.ok(choice.props.options.some(option => option.label === 'Plain cards'));
        choice.props.onChange('image'); assert.equal(changed, 'image');
        choice.props.onChange('icons-2'); assert.equal(changed, 'icons'); assert.equal(columnChoice, 2);
        choice.props.onChange('icons-3'); assert.equal(changed, 'icons'); assert.equal(columnChoice, 3);
        assert.equal(walk(NavigationCardsSetup({ style: 'icons', columns: 2 })).find(node => node.props.label === 'Card layout').props.value, 'icons-2');
        for (const style of ['standard', 'plain', 'image', 'icons', 'rows']) assert.equal(walk(NavigationCardsSetup({ style })).some(node => node.props.label === 'Columns on wide screens'), false);
        assert.equal(walk(NavigationCardsSetup({ guide: true })).some(node => node.props.label === 'Card layout'), false);
        assert.equal(editor.getBlocks().find(block => block.name === 'core/paragraph').attributes.content.toString(), 'Keep this introduction');
    });

    await check('A card layout choice saves style and columns together and preserves other page settings', () => {
        let meta = { _bc_navigation_cards: 'plain', _bc_navigation_columns: 3, _bc_page_icon: 'heart', _bc_related_pages: [7, 8] }, writes = 0;
        const mock = { wp: { ...wp, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} }, data: {
            select: () => ({ getEditedPostAttribute: () => meta }),
            dispatch: () => ({ editPost: values => { meta = values.meta; writes++; } })
        } } };
        const { updateNavigationCardLayout } = evaluate('page-settings', mock, ['updateNavigationCardLayout']);
        updateNavigationCardLayout('icons', 2);
        assert.equal(writes, 1);
        assert.deepEqual(JSON.parse(JSON.stringify(meta)), { _bc_navigation_cards: 'icons', _bc_navigation_columns: 2, _bc_page_icon: 'heart', _bc_related_pages: [7, 8] });
        updateNavigationCardLayout('image');
        assert.equal(writes, 2); assert.equal(meta._bc_navigation_columns, 2); assert.equal(meta._bc_navigation_cards, 'image');
    });

    await check('Page views reuse only the current saved page target and preserve explicit new-tab clicks', () => {
        const url = w.location.origin + '/?page_id=42';
        const mock = { location: w.location, wp: { ...wp, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} }, data: {
            select: () => ({ getCurrentPostId: () => 42, getCurrentPostAttribute: () => url })
        } } };
        const { reusePageView } = evaluate('page-settings', mock, ['reusePageView'], { URL: w.URL });
        function link(href) { const node = w.document.createElement('a'); node.href = href; node.target = '_blank'; node.rel = 'noopener noreferrer nofollow'; return node; }
        const current = link(url);
        reusePageView({ target: current, button: 0 });
        assert.equal(current.target, 'wp-preview-42'); assert.equal(current.rel, 'nofollow');
        for (const modifier of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) {
            const node = link(url); reusePageView({ target: node, button: 0, [modifier]: true }); assert.equal(node.target, '_blank');
        }
        for (const href of [url + '&preview=true', w.location.origin + '/?page_id=43', 'https://other.example/']) {
            const node = link(href); reusePageView({ target: node, button: 0 }); assert.equal(node.target, '_blank'); assert.equal(node.rel, 'noopener noreferrer nofollow');
        }
        const middle = link(url); reusePageView({ target: middle, button: 1 }); assert.equal(middle.target, '_blank');
    });

    await check('Starter eligibility protects existing text, attributes and nested content', () => {
        const stub = { wp: { element: { createElement: element }, editor: { PluginDocumentSettingPanel: 'Panel' }, plugins: { registerPlugin() {} } } };
        const { editorIsEmpty } = evaluate('page-settings', stub, ['editorIsEmpty']);
        const fixtures = [
            { blocks: [], empty: true },
            { blocks: [{ name: 'core/paragraph', attributes: { content: '' }, innerBlocks: [] }], empty: true },
            { blocks: [{ name: 'core/paragraph', attributes: { content: 'Keep this' }, innerBlocks: [] }], empty: false },
            { blocks: [{ name: 'core/paragraph', attributes: { content: '', anchor: 'keep' }, innerBlocks: [] }], empty: false },
            { blocks: [{ name: 'core/group', attributes: {}, innerBlocks: [] }], empty: false },
            { blocks: [{ name: 'core/paragraph', attributes: {}, innerBlocks: [{ name: 'core/image' }] }], empty: false },
        ];
        for (const { blocks, empty } of fixtures) {
            const selectors = { getBlockOrder: id => id ? blocks[0].innerBlocks : blocks.map((block, index) => String(index + 1)), getBlockName: () => blocks[0].name, getBlockAttributes: () => blocks[0].attributes };
            assert.equal(editorIsEmpty(selectors), empty);
        }
    });

    await itemAndPreviewChecks();
    await patternControlChecks({ check, wp, patterns });
    await observerChecks();
    await check('Native runtime has no unhandled DOM errors', () => assert.deepEqual(native.errors, []));
} finally {
    fs.writeFileSync(path.join(directory, 'editor.json'), JSON.stringify({ tests: reports, performance: timings }, null, 2));
    w.close();
}
if (failed) process.exitCode = 1;

async function itemAndPreviewChecks() {
    function fixture(selection, onlyWhenSelected, search = '') {
        let reads = 0;
        const moves = [], selected = [];
        const names = { a: 'core/group', x: 'core/paragraph', b: 'core/group', c: 'core/group' };
        const editor = {
            isBlockSelected: () => selection === 'self', hasSelectedInnerBlock: () => selection === 'child', getBlockRootClientId: () => 'root',
            getBlockOrder: () => ['a', 'x', 'b', 'c'], getBlockName: id => names[id], getBlocks: () => { reads++; throw new Error('Unexpected full sibling-tree read'); },
            canMoveBlocks: () => true, canRemoveBlocks: () => true, canInsertBlockType: () => true,
        };
        const mock = { wp: {
            element: { createElement: element, Fragment: 'Fragment', useState: value => [typeof value === 'string' ? search : value, () => {}], useMemo: fn => fn(), useRef: () => ({ current: null }), useEffect() {} },
            i18n: { __: value => value }, hooks: { addFilter() {} }, components: { Button: 'Button', ComboboxControl: 'ComboboxControl' },
            data: { select: () => editor, useSelect: fn => fn(() => editor), dispatch: () => ({ moveBlocksToPosition: (...args) => moves.push(args), selectBlock: id => selected.push(id) }) },
        } };
        evaluate('editor-tools', mock);
        return { tree: mock.bcgovClarityEditorTools.ItemActions({ clientId: 'b', name: 'core/group', onlyWhenSelected, label: 'Item' }), moves, selected, reads, tools: mock.bcgovClarityEditorTools };
    }
    for (const selection of ['none', 'self', 'child']) for (const only of [false, true]) {
        await check(`Item action eligibility: ${selection}, selected-only=${only}`, () => {
            const current = fixture(selection, only);
            const visible = selection === 'self' || selection === 'child' && !only;
            assert.equal(Boolean(current.tree), visible);
            assert.equal(current.reads, 0);
            if (selection === 'self') {
                const moveUp = walk(current.tree).find(node => node.type === 'Button');
                moveUp.props.onClick();
                assert.deepEqual(plain(current.moves), [[['b'], 'root', 'root', 0]]);
                assert.deepEqual(current.selected, ['b']);
            }
        });
    }
    const options = [
        { value: 'it', label: 'IT support', keywords: 'computer' }, { value: 'email', label: 'Email', keywords: 'send message' },
        { value: 'signin', label: 'Sign in', keywords: 'user account' }, { value: 'cafe', label: 'Café', keywords: 'food' },
    ];
    for (const [query, expected] of [['it', ['it', 'email']], ['in', ['signin', 'email']], ['cafe', ['cafe', 'email']], ['send', ['email']]]) {
        await check('Icon keyword search and selected option: ' + query, () => {
            const tree = fixture('none', false, query).tools.IconPicker({ options, value: 'email' });
            const picker = walk(tree).find(node => node.type === 'ComboboxControl');
            assert.deepEqual(plain(picker.props.options.map(option => option.value)), expected);
        });
    }
    await check('Only preview mode subscribes to complete component children', () => {
        let preview = false, reads = 0;
        const blocks = {};
        const mock = { wp: { element: { createElement: element }, i18n: { __: value => value }, blockEditor: {},
            blocks: { registerBlockType: (name, settings) => { blocks[name] = settings; }, getSaveElement: (...args) => args },
            data: { useSelect: fn => fn(() => ({ getBlocks: () => { reads++; return ['child']; } })) },
        }, bcgovClarityEditorTools: { usePreview: () => preview } };
        evaluate('component-blocks', mock);
        const props = { name: 'bcgov-clarity/steps', clientId: 'steps', attributes: {} };
        blocks[props.name].edit(props);
        assert.equal(reads, 0);
        preview = true;
        assert.deepEqual(plain(blocks[props.name].edit(props)), [props.name, {}, ['child']]);
        assert.equal(reads, 1);
    });
}

async function observerChecks() {
    await check('Sidebar observer ignores unrelated edits, batches scans and restores native controls', async () => {
        const { watchNativePageSettings } = evaluate('page-settings', {
            wp, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w)
        }, ['watchNativePageSettings'], { document: w.document, MutationObserver: w.MutationObserver });
        w.document.body.innerHTML = '<div class="bc-page-location"></div><div class="bc-page-order"></div><div class="editor-sidebar__panel"><div class="editor-post-summary"><div class="editor-post-panel__row" id="parent-row"><span class="editor-post-panel__row-label">Parent</span></div><div class="editor-post-panel__row"><button class="editor-post-url__panel-toggle">URL</button></div></div></div><div id="unrelated"></div>';
        let scans = 0;
        const queryAll = w.document.querySelectorAll.bind(w.document);
        w.document.querySelectorAll = (selector, ...args) => { if (selector.includes('.editor-post-panel__row')) scans++; return queryAll(selector, ...args); };
        let cleanup;
        try {
            cleanup = watchNativePageSettings('page');
            assert.ok(w.document.getElementById('parent-row').hasAttribute('data-bc-duplicate-setting'));
            const inspector = w.document.createElement('div');
            inspector.className = 'editor-sidebar__panel';
            inspector.innerHTML = '<div role="tabpanel">' +
                '<div class="editor-post-summary"><div class="dataforms-layouts-panel__field-dropdown-anchor"><span class="dataforms-layouts-panel__field-label">Template</span></div></div>' +
                '<div class="components-panel__body" id="template-panel"><h2 class="components-panel__body-title"><button>Template: Navigation page</button></h2></div>' +
                '<div class="components-panel__body" id="page-setup"><h2 class="components-panel__body-title"><button>Page setup</button></h2></div></div>';
            w.document.body.append(inspector);
            await frames(w);
            assert.ok(inspector.querySelector('#template-panel').hasAttribute('data-bc-duplicate-setting'));
            assert.ok(inspector.querySelector('.dataforms-layouts-panel__field-dropdown-anchor').hasAttribute('data-bc-duplicate-setting'));
            assert.ok(!inspector.querySelector('#page-setup').hasAttribute('data-bc-duplicate-setting'));
            scans = 0;
            w.document.getElementById('unrelated').append(w.document.createElement('span'));
            await frames(w);
            assert.equal(scans, 0);
            for (let index = 0; index < 12; index++) w.document.getElementById('parent-row').append(w.document.createElement('span'));
            await frames(w);
            assert.equal(scans, 1);
            w.document.querySelector('.bc-page-location').remove();
            await frames(w);
            assert.ok(w.document.getElementById('parent-row').hasAttribute('data-bc-duplicate-setting'), 'Closing Page setup must not reveal a duplicate Parent control');
        } finally {
            cleanup?.();
            w.document.querySelectorAll = queryAll;
        }
        assert.equal(w.document.querySelector('[data-bc-duplicate-setting]'), null);
    });
    await check('Inspector matches translated fields, releases reused controls and preserves unrelated settings', async () => {
        const labels = { Parent: 'Parent traduit', Order: 'Ordre', Slug: 'Identifiant', Template: 'Modèle',
            'Template: %s': 'Choix %1$s (modèle)', 'Template options': 'Options du modèle' };
        const { watchNativePageSettings } = evaluate('page-settings', {
            wp: { ...wp, i18n: { __: text => labels[text] || text } },
            requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w)
        }, ['watchNativePageSettings'], { document: w.document, MutationObserver: w.MutationObserver });
        const doc = w.document;
        const field = name => '<div class="dataforms-layouts-panel__field-dropdown-anchor"><span class="dataforms-layouts-panel__field-label">' + name + '</span></div>';
        doc.body.innerHTML = '<div class="editor-sidebar__panel"><div role="tabpanel"><div class="editor-post-summary">' +
            ['Parent traduit', 'Ordre', 'Identifiant', 'Modèle', 'État'].map(field).join('') +
            '<div class="editor-post-panel__row" id="classic"><button aria-label="Options du modèle"></button></div></div>' +
            '<div class="components-panel__body" id="template"><h2 class="components-panel__body-title">Choix Page (modèle)</h2></div>' +
            '<div class="components-panel__body bc-page-sidebar-panel"><h2 class="components-panel__body-title">Modèle</h2></div>' +
            '<div class="editor-post-panel__row"><span class="editor-post-panel__row-label">Ordre</span></div></div></div>' +
            '<div class="editor-post-panel__row"><button class="editor-post-url__panel-toggle"></button></div>';
        const hidden = () => Array.from(doc.querySelectorAll('[data-bc-duplicate-setting]'), n => n.id || n.textContent);
        const stop = watchNativePageSettings('page');
        try {
            assert.deepEqual(hidden(), ['Parent traduit', 'Ordre', 'Identifiant', 'Modèle', 'classic', 'template']);
            doc.querySelector('.dataforms-layouts-panel__field-label').firstChild.data = 'Auteur';
            doc.querySelector('#classic button').setAttribute('aria-label', 'Autres paramètres');
            doc.querySelector('#template h2').textContent = 'Options du site';
            await frames(w);
            assert.deepEqual(hidden(), ['Ordre', 'Identifiant', 'Modèle']);
        } finally { stop(); }
        const stopOther = watchNativePageSettings('post');
        try { assert.deepEqual(hidden(), ['Identifiant']); }
        finally { stopOther(); }
        assert.deepEqual(hidden(), []);
    });
}

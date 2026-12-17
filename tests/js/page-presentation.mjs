import assert from 'node:assert/strict';
import { evaluate, element, walk } from './runtime.mjs';

export async function pagePresentationChecks(check, w, wp) {
    await check('Parent card settings agree on image and icon eligibility, with guide rows taking precedence', () => {
        const { pageUsesCardImages, pageUsesCardIcons } = evaluate('editor-tools', { wp: { ...wp, hooks: { addFilter() {} } } }, ['pageUsesCardImages', 'pageUsesCardIcons']);
        for (const [style, image, icon] of [['standard', false, false], ['image', true, false], ['icons', false, true], ['rows', false, true], ['short', false, true], ['directory', false, true]]) {
            const parent = { meta: { _bc_navigation_cards: style } };
            assert.equal(pageUsesCardImages(parent), image);
            assert.equal(pageUsesCardIcons(parent), icon);
            parent.meta._bc_guide_start = true;
            assert.equal(pageUsesCardImages(parent), false);
            assert.equal(pageUsesCardIcons(parent), true);
        }
        assert.equal(pageUsesCardImages(null), false);
        assert.equal(pageUsesCardIcons(null), false);
    });
    await check('Introduction counter counts Unicode characters, preserves pasted text and flags overlong values', () => {
        const { IntroductionControl, introductionLength } = evaluate('editor-tools', { wp: { ...wp, hooks: { addFilter() {} }, element: { ...wp.element, createElement: element } }, bcgovClarityIntroductionLimit: 250 }, ['IntroductionControl', 'introductionLength']);
        const text = 'é'.repeat(125) + '😀'.repeat(125);
        assert.equal(introductionLength(text), 250);
        const valid = IntroductionControl({ value: text, label: 'Introduction' });
        assert.match(valid.props.help, /250 \/ 250 characters/);
        assert.equal(valid.props['aria-invalid'], undefined);
        const overlong = IntroductionControl({ value: text + '\n', label: 'Introduction' });
        assert.match(overlong.props.help, /251 \/ 250 characters/);
        assert.equal(overlong.props['aria-invalid'], true);
        assert.equal(overlong.props.value, text + '\n');
        assert.equal(overlong.props.maxLength, undefined, 'Pasted text would be silently truncated');
        assert.match(overlong.props.className, /is-over-limit/);
        const setup = IntroductionControl({ value: text + 'x', forSetup: true });
        assert.match(setup.props.help, /to continue/);
        assert.equal(setup.props.forSetup, undefined);
    });
    await check('Icon search finds new choices through visual features and practical HR topics', () => {
        let query = '';
        const mock = { wp: { ...wp, hooks: { addFilter() {} }, element: { ...wp.element, createElement: element, useState: () => [query, () => {}], useEffect() {}, useMemo: fn => fn(), useRef: () => ({ current: null }) } } };
        const { IconPicker } = evaluate('editor-tools', mock, ['IconPicker']);
        for (const [term, key] of [['payroll', 'wallet'], ['palm heart', 'hand-holding-heart'], ['caregiving', 'hand-holding-heart'], ['orientation', 'compass'], ['commuting', 'bus-simple'], ['podium', 'ranking-star'], ['referrals', 'signs-post'], ['pram', 'baby-carriage'], ['overtime', 'business-time'], ['sign in', 'right-to-bracket'], ['mobility', 'wheelchair']]) {
            query = term;
            const tree = IconPicker({ options: w.bcgovClarityIconOptions, value: 'document' });
            const control = walk(tree).find(node => node.type === wp.components.ComboboxControl);
            assert.ok(control.props.options.some(option => option.value === key), term + ': ' + key);
        }
    });
}

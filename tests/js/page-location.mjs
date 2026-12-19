import assert from 'node:assert/strict';
import { evaluate, frames, plain, waitFor } from './runtime.mjs';

export async function pageLocationChecks(check, w, wp) {
    await check('Parent paths reuse decoded titles, follow moves and select the nearest guide', () => {
        let parses = 0;
        const mock = { wp: { ...wp, richText: { ...wp.richText, create: value => { parses++; return wp.richText.create(value); } } } };
        evaluate('page-location', mock);
        const paths = mock.bcgovClarityPagePaths;
        const resolve = paths.parentResolver(false);
        const records = {
            1: { id: 1, parent: 0, slug: 'benefits', title: { raw: 'Benefits' }, meta: { _bc_guide_start: true } },
            2: { id: 2, parent: 1, slug: 'leave-pay', title: { raw: 'Leave &amp; pay', rendered: 'Published title' }, meta: { _bc_guide_start: true } },
        };
        const core = { getEntityRecord: (type, name, id) => records[id] };
        const first = resolve(core, 2);
        assert.equal(first.ready, true);
        assert.equal(first.parent, records[2]);
        assert.equal(first.guide, records[2]);
        assert.deepEqual(plain(first.names), ['Benefits', 'Leave & pay']);
        assert.equal(paths.address('/site/%pagename%/', first.path, 'jury'), '/site/benefits/leave-pay/jury/');
        for (let i = 0; i < 50; i++) assert.equal(resolve(core, 2).names, first.names);
        assert.equal(parses, 2);
        assert.equal(paths.parentResolver(true)(core, 2).names[1], 'Published title');
        records[2] = { ...records[2], parent: 0, meta: {} };
        const moved = resolve(core, 2);
        assert.equal(moved.guide, null);
        assert.deepEqual(plain(moved.path), ['leave-pay']);
        assert.equal(paths.address('/%pagename%/', resolve(core, 0).path, 'top'), '/top/');
        assert.equal(paths.address('/%pagename%/', [''], 'child'), '');
        assert.equal(paths.title(undefined), 'Untitled page');
    });

    await check('A missing parent can recover, while cycles and excess depth never produce a ready path', () => {
        const mock = { wp };
        evaluate('page-location', mock);
        const resolve = mock.bcgovClarityPagePaths.parentResolver(false);
        let failed = false;
        const records = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [i + 1, { id: i + 1, parent: i, title: { raw: 'Page ' + i } }]));
        const core = { getEntityRecord: (type, name, id) => records[id], hasResolutionFailed: () => failed };
        assert.equal(resolve(core, 20).ready, true);
        assert.equal(resolve(core, 21).failed, true);
        records[1] = { ...records[1], parent: 2 };
        assert.equal(resolve(core, 2).failed, true);
        delete records[1];
        assert.equal(resolve(core, 2).loading, true);
        failed = true;
        const unavailable = resolve(core, 2);
        assert.equal(unavailable.failed, true);
        assert.equal(unavailable.missing, 1);
        records[1] = { id: 1, parent: 0, title: { raw: 'Found' } };
        assert.equal(resolve(core, 2).ready, true);
    });

    await check('Sibling choices discard stale requests, retry failures and refresh after a save', async () => {
        const calls = [];
        const mock = {
            wp, bcgovClarityPageSettings: { locationStatuses: ['publish', 'draft'] },
            bcgovClarityLoadPages: (query, signal) => new Promise((resolve, reject) => calls.push({ query, signal, resolve, reject })),
        };
        evaluate('page-order', mock, [], { AbortController });
        const root = wp.element.createRoot(w.document.createElement('div'));
        let list;
        function Probe(props) { list = mock.bcgovClarityUseSiblings(props); return null; }
        function render(parent, options = {}) {
            root.render(wp.element.createElement(Probe, { parent, enabled: true, id: 2, ...options }));
        }
        try {
            render(null);
            await waitFor(() => list, 'Sibling reader did not mount');
            assert.equal(calls.length, 0);
            render(0);
            await waitFor(() => calls.length === 1, 'Top-level order was not requested');
            assert.equal(calls[0].query.parent, 0);
            assert.equal(calls[0].query.status, 'publish,draft');
            render(1, { status: 'private' });
            await waitFor(() => calls.length === 2, 'New parent did not refresh the order');
            assert.equal(calls[0].signal.aborted, true);
            assert.equal(calls[1].query.status, 'publish,draft,private');
            calls[1].reject(new Error('Temporary failure'));
            await waitFor(() => list.failed, 'Failed order was not reported');
            list.retry();
            await waitFor(() => calls.length === 3, 'Retry did not request a fresh list');
            calls[2].resolve([{ id: 4 }, { id: 2 }, { id: 7 }]);
            await waitFor(() => list.ready, 'Retry did not recover');
            calls[0].resolve([{ id: 99 }]);
            await frames(w);
            assert.deepEqual(plain(list.pages).map(page => page.id), [4, 7]);
            assert.equal(list.currentAfter, 4);
            assert.equal(list.defaultAfter, 7);
            assert.ok(list.validAfter(0) && list.validAfter(4) && !list.validAfter(2) && !list.validAfter(99));
            render(1, { status: 'private', saving: true });
            await waitFor(() => !list.ready, 'Saving retained the old order');
            render(1, { status: 'private' });
            await waitFor(() => calls.length === 4, 'Saving did not refresh the order');
            assert.equal(list.ready, false);
        } finally { root.unmount(); }
        assert.equal(calls[3].signal.aborted, true);
    });

    await check('Ordinary saves skip hidden ordering controls and reopening reads current siblings', async () => {
        const parents = [];
        let model;
        const actions = { lockPostSaving() {}, unlockPostSaving() {} };
        const mock = {
            wp: { ...wp, data: { dispatch: () => actions } },
            bcgovClarityLoadPages: async ({ parent }) => {
                parents.push(parent);
                return [{ id: 10 + parents.length }, { id: 5 }];
            },
        };
        evaluate('page-order', mock, [], { AbortController });
        const root = wp.element.createRoot(w.document.createElement('div'));
        function Sidebar(props) {
            model = mock.bcgovClarityUsePageOrder(props);
            return props.open ? wp.element.createElement('div', { ref: model.controlsRef }) : null;
        }
        async function render(options = {}) {
            root.render(wp.element.createElement(Sidebar, { id: 5, parent: 2, savedParent: 2, status: 'publish', enabled: true, ...options }));
            await frames(w);
        }
        try {
            await render();
            await render({ saving: true });
            await render();
            assert.equal(parents.length, 0);
            await render({ open: true });
            await waitFor(() => model.ready && model.after === 11, 'Opening the panel did not load the saved position');
            await render({ open: true, saving: true });
            await render({ open: true });
            await waitFor(() => model.ready && model.after === 12, 'Open controls missed a refresh');
            await render();
            await waitFor(() => !model.ready, 'Closed controls retained stale choices');
            await render({ saving: true });
            await render();
            assert.equal(parents.length, 2);
            await render({ open: true });
            await waitFor(() => model.ready && model.after === 13, 'Reopening reused stale siblings');
            await render();
            await render({ position: { parent: 2, after: 14 } });
            await waitFor(() => model.ready && model.valid && model.after === 14, 'A pending reorder lost validation');
            assert.deepEqual(parents, [2, 2, 2, 2]);
        } finally { root.unmount(); }
    });

    await check('Only the sidebar sets a default position and locks saving for an invalid move', async () => {
        const edits = [];
        let locked = false, order;
        const actions = {
            editPost: values => edits.push(plain(values.bcgov_clarity_position)),
            lockPostSaving: () => { locked = true; }, unlockPostSaving: () => { locked = false; },
        };
        const mock = {
            wp: { ...wp, data: { dispatch: () => actions } },
            bcgovClarityLoadPages: async () => [{ id: 9 }, { id: 7 }],
        };
        evaluate('page-order', mock, [], { AbortController });
        const root = wp.element.createRoot(w.document.createElement('div'));
        function Sidebar(props) { order = mock.bcgovClarityUsePageOrder(props); return null; }
        function render(position) {
            root.render(wp.element.createElement(Sidebar, { id: 5, parent: 2, savedParent: 1, status: 'draft', position, enabled: true }));
        }
        try {
            render(null);
            await waitFor(() => edits.length && locked, 'New parent did not receive a default position');
            assert.deepEqual(edits, [{ parent: 2, after: 7 }]);
            render(edits[0]);
            await waitFor(() => !locked && order.ready, 'A valid pending move stayed locked');
            render({ parent: 2, after: 12 });
            await waitFor(() => locked && !order.valid, 'Missing sibling did not block saving');
            order.change(0);
            assert.deepEqual(edits[1], { parent: 2, after: 0 });
            render(edits[1]);
            await waitFor(() => !locked && order.after === 0, 'First position stayed locked');
        } finally { root.unmount(); }
    });
}

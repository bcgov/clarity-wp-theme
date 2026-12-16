(function (wp) {
    'use strict';
    var el = wp.element.createElement, field = 'bcgov_clarity_position', lock = 'bcgov-clarity-page-position';
    var empty = [];
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    function name(page) { return wp.richText.getTextContent(wp.richText.create({ html: String(page.title.raw || page.title.rendered || __('Untitled page')) })); }
    function usePageOrder(props) {
        var state = wp.element.useState({ status: 'loading', parent: -1, pages: [] }), data = state[0], setData = state[1];
        var attempts = wp.element.useState(0), attempt = attempts[0], setAttempt = attempts[1];
        wp.element.useEffect(function () {
            if (!props.enabled || props.saving) return;
            var active = true, controller = new AbortController();
            setData({ status: 'loading', parent: props.parent, pages: [] });
            var statuses = (window.bcgovClarityPageSettings || {}).locationStatuses || ['publish', 'draft', 'pending', 'future'];
            if (props.status === 'private' && statuses.indexOf('private') === -1) statuses = statuses.concat('private');
            window.bcgovClarityLoadPages({ parent: props.parent, status: statuses.join(','), _fields: 'id,parent,title,status,slug,menu_order' }, controller.signal).then(function (pages) {
                if (active) setData({ status: 'ready', parent: props.parent, pages: pages });
            }).catch(function () { if (active) setData({ status: 'error', parent: props.parent, pages: [] }); });
            return function () { active = false; controller.abort(); };
        }, [props.enabled, props.id, props.parent, props.status, props.saving, attempt]);
        var ready = props.enabled && !props.saving && data.status === 'ready' && data.parent === props.parent;
        var pages = data.parent === props.parent ? data.pages : empty;
        var siblings = wp.element.useMemo(function () { return pages.filter(function (page) { return page.id !== props.id; }); }, [pages, props.id]);
        var ownIndex = pages.findIndex(function (page) { return page.id === props.id; });
        var isNewParent = props.parent !== props.savedParent || props.status === 'auto-draft';
        var pending = props.position && props.position.parent === props.parent ? props.position : null;
        var currentAfter = ownIndex > 0 ? pages[ownIndex - 1].id : 0;
        var defaultAfter = siblings.length ? siblings[siblings.length - 1].id : 0;
        var after = pending ? pending.after : isNewParent ? defaultAfter : currentAfter;
        var valid = !after || siblings.some(function (page) { return page.id === after; });
        function edit(value, automatic) {
            var values = {}; values[field] = value;
            wp.data.dispatch('core/editor').editPost(values, automatic ? { undoIgnore: true } : {});
        }
        wp.element.useEffect(function () {
            if (!props.enabled || props.saving) return;
            if (props.position && props.position.parent !== props.parent) edit(null, true);
            if (ready && isNewParent && !pending) edit({ parent: props.parent, after: defaultAfter }, true);
        }, [props.enabled, props.saving, props.parent, props.position, ready, isNewParent, defaultAfter]);
        var blocked = props.enabled && !props.saving && ((isNewParent && (!ready || !pending)) || ready && !valid);
        wp.element.useEffect(function () {
            var actions = wp.data.dispatch('core/editor');
            if (blocked) actions.lockPostSaving(lock); else actions.unlockPostSaving(lock);
            return function () { actions.unlockPostSaving(lock); };
        }, [blocked]);
        return {
            ready: ready, failed: data.status === 'error' && data.parent === props.parent, siblings: siblings,
            after: after, valid: valid, retry: function () { setAttempt(attempt + 1); },
            change: function (id) { edit({ parent: props.parent, after: id }, false); }
        };
    }
    function PageOrderControls(props) {
        var model = props.model;
        var options = wp.element.useMemo(function () {
            var counts = Object.create(null), labels = (window.bcgovClarityPageSettings || {}).locationStatusLabels || {};
            var names = model.siblings.map(name);
            names.forEach(function (label) { counts[label] = (counts[label] || 0) + 1; });
            return model.siblings.map(function (page, index) {
                var label = names[index];
                if (counts[label] > 1) label += ' (' + page.slug + ')';
                if (page.status !== 'publish') label += ' (' + (labels[page.status] || page.status) + ')';
                return { value: String(page.id), label: label };
            });
        }, [model.siblings]);
        return el('div', { className: 'bc-page-order bc-page-sidebar-fields' },
            el(wp.components.SelectControl, {
                label: __('Position in this section'), value: model.after ? 'after' : 'first', disabled: !model.ready,
                __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                options: [{ value: 'first', label: __('First in this section') }].concat(options.length ? [{ value: 'after', label: __('After another page') }] : []),
                onChange: function (value) { model.change(value === 'first' ? 0 : model.siblings[model.siblings.length - 1].id); }
            }),
            !!model.after && el(wp.components.ComboboxControl, {
                label: __('After'), value: model.valid ? String(model.after) : null, options: options,
                disabled: !model.ready, allowReset: false, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                onChange: function (value) { if (value) model.change(Number(value)); }
            }),
            !model.ready && !model.failed && el('p', { role: 'status' }, __('Loading page order\u2026')),
            model.ready && !model.valid && el(wp.components.Notice, { status: 'error', isDismissible: false }, __('The selected page is no longer available. Choose another position.')),
            model.failed && el(wp.components.Notice, { status: 'error', isDismissible: false }, __('The page order could not be loaded.'), el(wp.components.Button, { variant: 'secondary', onClick: model.retry }, __('Try again')))
        );
    }
    window.bcgovClarityUsePageOrder = usePageOrder;
    window.bcgovClarityPageOrderControls = PageOrderControls;
})(window.wp);

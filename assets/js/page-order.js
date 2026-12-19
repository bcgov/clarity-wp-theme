(function (wp) {
    'use strict';
    var el = wp.element.createElement, field = 'bcgov_clarity_position', lock = 'bcgov-clarity-page-position';
    var empty = [];
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    // The wizard and sidebar read the same ordered list. Only the sidebar
    // applies changes to the editor and controls its saving lock.
    function useSiblings(props) {
        var state = wp.element.useState(null), data = state[0], setData = state[1];
        var attempts = wp.element.useState(0), attempt = attempts[0], setAttempt = attempts[1];
        var enabled = props.enabled && !props.saving && props.parent !== null;
        var statuses = (window.bcgovClarityPageSettings || {}).locationStatuses || ['publish', 'draft', 'pending', 'future'];
        if (props.status === 'private' && statuses.indexOf('private') === -1) statuses = statuses.concat('private');
        var status = statuses.join(',');
        var request = wp.element.useMemo(function () {
            return enabled ? { parent: props.parent, status: status, _fields: 'id,parent,title,status,slug,menu_order' } : null;
        }, [enabled, props.id, props.parent, props.status, status, attempt]);
        wp.element.useEffect(function () {
            if (!request) return;
            var controller = new AbortController();
            window.bcgovClarityLoadPages(request, controller.signal).then(function (pages) {
                if (!controller.signal.aborted) setData({ request: request, pages: pages });
            }).catch(function () {
                if (!controller.signal.aborted) setData({ request: request, failed: true });
            });
            return function () { controller.abort(); };
        }, [request]);
        // A previous selection must never supply the default position for a new one.
        var current = data && data.request === request ? data : null;
        var pages = current && current.pages || empty;
        var siblings = wp.element.useMemo(function () { return pages.filter(function (page) { return page.id !== props.id; }); }, [pages, props.id]);
        var ownIndex = pages.findIndex(function (page) { return page.id === props.id; });
        return {
            ready: !!current && !current.failed, failed: !!current && !!current.failed, pages: siblings,
            currentAfter: ownIndex > 0 ? pages[ownIndex - 1].id : 0,
            defaultAfter: siblings.length ? siblings[siblings.length - 1].id : 0,
            validAfter: function (after) { return !after || siblings.some(function (page) { return page.id === after; }); },
            retry: function () { setAttempt(attempt + 1); }
        };
    }
    function usePageOrder(props) {
        var mounted = wp.element.useState(false);
        var setMounted = mounted[1];
        var controlsRef = wp.element.useCallback(function (node) { setMounted(!!node); }, [setMounted]);
        var isNewParent = props.parent !== props.savedParent || props.status === 'auto-draft';
        var pending = props.position && props.position.parent === props.parent ? props.position : null;
        // Closed controls need no list for ordinary edits. Keep validating a move
        // even when the writer closes the panel before saving.
        var needsOrder = mounted[0] || isNewParent || !!pending;
        var list = useSiblings(Object.assign({}, props, { enabled: props.enabled && needsOrder }));
        var ready = list.ready, defaultAfter = list.defaultAfter;
        var after = pending ? pending.after : isNewParent ? defaultAfter : list.currentAfter;
        var valid = list.validAfter(after);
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
            controlsRef: controlsRef, ready: ready, failed: list.failed, siblings: list.pages,
            after: after, valid: valid, retry: list.retry,
            change: function (id) { edit({ parent: props.parent, after: id }, false); }
        };
    }
    function PageOrderControls(props) {
        var model = props.model;
        var options = wp.element.useMemo(function () {
            var counts = Object.create(null), labels = (window.bcgovClarityPageSettings || {}).locationStatusLabels || {};
            var names = model.siblings.map(function (page) { return window.bcgovClarityPagePaths.title(page); });
            names.forEach(function (label) { counts[label] = (counts[label] || 0) + 1; });
            return model.siblings.map(function (page, index) {
                var label = names[index];
                if (counts[label] > 1) label += ' (' + page.slug + ')';
                if (page.status !== 'publish') label += ' (' + (labels[page.status] || page.status) + ')';
                return { value: String(page.id), label: label };
            });
        }, [model.siblings]);
        return el('div', { ref: model.controlsRef, className: 'bc-page-order bc-page-sidebar-fields' },
            el(wp.components.SelectControl, {
                label: __('Position in this section'), value: model.after ? 'after' : 'first', disabled: !model.ready,
                __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                options: [{ value: 'first', label: __('First in this section') }].concat(options.length || model.after ? [{ value: 'after', label: __('After another page'), disabled: !options.length }] : []),
                onChange: function (value) { model.change(value === 'first' ? 0 : model.siblings[model.siblings.length - 1].id); }
            }),
            !!model.after && !!options.length && el(wp.components.ComboboxControl, {
                label: __('After'), value: model.valid ? String(model.after) : null, options: options,
                disabled: !model.ready, allowReset: false, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                onChange: function (value) { if (value) model.change(Number(value)); }
            }),
            !model.ready && !model.failed && el('p', { role: 'status' }, __('Loading page order\u2026')),
            model.ready && !model.valid && !model.error && el(wp.components.Notice, { status: 'error', isDismissible: false }, __('The selected page is no longer available. Choose another position.')),
            model.failed && el(wp.components.Notice, { status: 'error', isDismissible: false }, __('The page order could not be loaded.'), el(wp.components.Button, { variant: 'secondary', onClick: model.retry }, __('Try again')))
        );
    }
    window.bcgovClarityUseSiblings = useSiblings;
    window.bcgovClarityUsePageOrder = usePageOrder;
    window.bcgovClarityPageOrderControls = PageOrderControls;
})(window.wp);

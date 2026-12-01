(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    function title(page) {
        var value = page.title && (page.title.raw || page.title.rendered) || __('Untitled page');
        return wp.htmlEntities.decodeEntities(value.replace(/<[^>]*>/g, ''));
    }
    async function loadPages(query, signal) {
        var config = window.bcgovClarityPageSettings || {};
        async function load(number) {
            var response = await wp.apiFetch({ path: wp.url.addQueryArgs('/wp/v2/pages', Object.assign({
                context: 'edit', status: (config.locationStatuses || ['publish', 'draft', 'pending', 'future']).join(','),
                per_page: 100, bcgov_clarity_page_picker: true, _fields: 'id,parent,title,status'
            }, query, { page: number })), parse: false, signal: signal });
            if (!response.ok) throw new Error('Page request failed.');
            var pages = await response.json();
            if (!Array.isArray(pages)) throw new Error('Invalid page response.');
            return { pages: pages, total: Number(response.headers.get('X-WP-TotalPages') || 1) };
        }
        var first = await load(1), pages = first.pages;
        for (var number = 2; number <= first.total; number += 3) {
            if (signal.aborted) throw new Error('Page request cancelled.');
            var requests = [];
            for (var next = number; next <= Math.min(number + 2, first.total); next++) requests.push(load(next));
            var batches = await Promise.all(requests);
            batches.forEach(function (batch) { pages = pages.concat(batch.pages); });
        }
        var seen = {};
        return pages.filter(function (page) { if (seen[page.id]) return false; seen[page.id] = true; return true; });
    }
    function LocationList(props) {
        var limit = wp.element.useState(50), shown = limit[0], setShown = limit[1];
        var pages = props.groups[props.parent] || [];
        return el('ul', { className: 'bc-location-list' },
            pages.slice(0, shown).map(function (page) {
                return el(LocationRow, Object.assign({}, props, { key: page.id, page: page }));
            }),
            shown < pages.length && el('li', {}, el(wp.components.Button, {
                variant: 'secondary', onClick: function () { setShown(shown + 50); }
            }, __('Show more pages')))
        );
    }
    function LocationRow(props) {
        var expanded = wp.element.useState(false), open = expanded[0], setOpen = expanded[1];
        var page = props.page, children = props.groups[page.id] || [];
        var selected = page.id === props.selected;
        return el('li', {},
            el('div', { className: 'bc-location-row', style: { '--bc-location-depth': props.depth } },
                children.length ? el(wp.components.Button, {
                    className: 'bc-location-expand', 'aria-expanded': open,
                    label: (open ? __('Collapse') : __('Expand')) + ' ' + page.name,
                    onClick: function () { setOpen(!open); }
                }, el('span', { 'aria-hidden': true }, open ? '\u25be' : '\u25b8')) : el('span', { className: 'bc-location-spacer', 'aria-hidden': true }),
                el(wp.components.Button, {
                    className: 'bc-location-choice', 'aria-pressed': selected,
                    onClick: function () { props.choose(page.id); }
                }, el('span', {},
                    el('span', { className: 'bc-location-name' }, page.name),
                    page.status !== 'publish' && el('span', { className: 'bc-location-status' }, props.statusLabels[page.status] || page.status),
                    selected && el('span', { className: 'bc-location-status' }, __('Selected'))
                ))
            ),
            open && el(LocationList, Object.assign({}, props, { parent: page.id, depth: props.depth + 1 }))
        );
    }
    function PageLocation(props) {
        var modal = wp.element.useState(false), open = modal[0], setOpen = modal[1];
        var search = wp.element.useState(''), query = search[0], setQuery = search[1];
        var catalog = wp.element.useState({ state: 'idle', pages: [] }), data = catalog[0], setData = catalog[1];
        var retry = wp.element.useState(0), attempt = retry[0], setAttempt = retry[1];
        var searchField = wp.element.useRef(null);
        var config = window.bcgovClarityPageSettings || {};
        wp.element.useEffect(function () {
            if (!open) return;
            var active = true, controller = new AbortController();
            setData({ state: 'loading', pages: [] });
            async function read() {
                var pages = await loadPages({}, controller.signal);
                if (active) setData({ state: 'ready', pages: pages });
            }
            read().catch(function () {
                if (active) { controller.abort(); setData({ state: 'error', pages: [] }); }
            });
            return function () { active = false; controller.abort(); };
        }, [open, props.id, attempt]);
        var model = wp.element.useMemo(function () {
            var byId = {}, groups = {}, eligible = [];
            data.pages.forEach(function (page) { byId[page.id] = page; });
            data.pages.forEach(function (page) {
                var current = page.id, seen = {}, path = [];
                while (current) {
                    // Incomplete or cyclic branches cannot safely be offered as destinations.
                    if (current === props.id || seen[current] || !byId[current]) return;
                    seen[current] = true; path.unshift(title(byId[current])); current = byId[current].parent;
                }
                var item = { id: page.id, parent: page.parent, name: title(page), status: page.status, path: path.slice(0, -1).join(' \u203a ') };
                eligible.push(item);
                if (!groups[item.parent]) groups[item.parent] = [];
                groups[item.parent].push(item);
            });
            return { groups: groups, eligible: eligible };
        }, [data.pages, props.id]);
        var groups = model.groups, eligible = model.eligible;
        var terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        var matches = eligible.filter(function (page) {
            var text = (page.path + ' ' + page.name).toLocaleLowerCase();
            return terms.every(function (term) { return text.indexOf(term) !== -1; });
        });
        var resultLimit = wp.element.useState(50), shown = resultLimit[0], setShown = resultLimit[1];
        function choose(id) { props.onChange(id); setOpen(false); }
        return el('div', { className: 'bc-page-location' },
            el('strong', {}, __('Parent page')),
            el('div', { className: 'bc-location-current' }, props.parentId ? props.path || __('Loading location\u2026') : __('Top-level page')),
            el(wp.components.Button, { variant: 'secondary', onClick: function () { setQuery(''); setShown(50); setOpen(true); } }, __('Choose parent page')),
            open && el(wp.components.Modal, { title: __('Choose parent page'), className: 'bc-location-modal', onRequestClose: function () { setOpen(false); } },
                el('div', { ref: searchField }, el(wp.components.TextControl, {
                    label: __('Search pages'), value: query, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                    onChange: function (value) { setQuery(value); setShown(50); }
                })),
                el(wp.components.Button, { className: 'bc-location-choice bc-location-top', 'aria-pressed': props.parentId === 0, onClick: function () { choose(0); } }, __('Top-level page')),
                data.state === 'loading' && el('p', { role: 'status' }, __('Loading pages\u2026')),
                data.state === 'error' && el(wp.components.Notice, { status: 'error', isDismissible: false },
                    __('The page list could not be loaded.'),
                    el(wp.components.Button, { variant: 'secondary', onClick: function () {
                        var input = searchField.current && searchField.current.querySelector('input');
                        if (input) input.focus();
                        setAttempt(attempt + 1);
                    } }, __('Try again'))
                ),
                data.state === 'ready' && el('div', { className: 'bc-location-results' },
                    terms.length ? el(wp.element.Fragment, {},
                        el('p', { role: 'status', className: 'screen-reader-text' }, String(matches.length) + ' ' + __('matching pages')),
                        matches.length ? el('ul', { className: 'bc-location-list' }, matches.slice(0, shown).map(function (page) {
                            return el('li', { key: page.id }, el(wp.components.Button, {
                                className: 'bc-location-choice', 'aria-pressed': page.id === props.parentId,
                                onClick: function () { choose(page.id); }
                            }, el('span', {},
                                el('span', { className: 'bc-location-name' }, page.name),
                                el('span', { className: 'bc-location-path' }, page.path || __('Top-level page')),
                                page.status !== 'publish' && el('span', { className: 'bc-location-status' }, (config.locationStatusLabels || {})[page.status] || page.status)
                            )));
                        })) : el('p', {}, __('No pages match your search.')),
                        shown < matches.length && el(wp.components.Button, { variant: 'secondary', onClick: function () { setShown(shown + 50); } }, __('Show more pages'))
                    ) : eligible.length ? el(LocationList, { parent: 0, depth: 0, groups: groups, selected: props.parentId, choose: choose, statusLabels: config.locationStatusLabels || {} }) : el('p', {}, __('No other pages are available.'))
                )
            )
        );
    }
    window.bcgovClarityPageLocation = PageLocation;
    window.bcgovClarityLoadPages = loadPages;
})(window.wp);

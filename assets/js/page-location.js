(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    function title(page, renderedFirst) {
        var fields = page && page.title || {};
        var value = renderedFirst ? fields.rendered || fields.raw : fields.raw || fields.rendered;
        return value && wp.richText.getTextContent(wp.richText.create({ html: String(value) })) || __('Untitled page');
    }

    // Each editor surface keeps its own last path. Always read the current entity
    // records so useSelect can subscribe to new ancestors after a move.
    function parentResolver(renderedFirst) {
        var previous = [], path = [], names = [];
        return function (core, parentId) {
            var current = Number(parentId || 0), records = [], seen = new Set(), guide = null, missing = null;
            while (current && records.length < 20 && !seen.has(current)) {
                seen.add(current);
                var record = core.getEntityRecord('postType', 'page', current, window.bcgovClarityParentQuery);
                if (!record) { missing = current; break; }
                records.push(record);
                if (!guide && record.meta && record.meta._bc_guide_start) guide = record;
                current = Number(record.parent || 0);
            }
            if (previous.length !== records.length || records.some(function (record, i) { return record !== previous[i]; })) {
                previous = records;
                path = records.map(function (record) { return record.slug; }).reverse();
                names = records.map(function (record) { return title(record, renderedFirst); }).reverse();
            }
            var loading = missing !== null && !core.hasResolutionFailed('getEntityRecord', ['postType', 'page', missing, window.bcgovClarityParentQuery]);
            return {
                parent: records[0] || null, guide: guide, path: path, names: names, missing: missing,
                ready: current === 0, loading: loading, failed: current !== 0 && !loading
            };
        };
    }

    function address(pattern, path, slug) {
        if (!pattern || !path || !path.every(Boolean) || !slug) return '';
        return pattern.replace('%pagename%', path.concat(slug).join('/'));
    }
    // Share only matching, unfinished reads. Each panel can close independently.
    var pending = new Map();
    function loadPages(query, signal) {
        if (signal.aborted) return Promise.reject(new Error('Page request cancelled.'));
        var config = window.bcgovClarityPageSettings || {};
        var params = Object.assign({
            context: 'edit', status: (config.locationStatuses || ['publish', 'draft', 'pending', 'future']).join(','),
            per_page: 100, bcgov_clarity_page_picker: true, _fields: 'id,parent,title,status'
        }, query);
        var key = JSON.stringify(params, Object.keys(params).sort());
        var job = pending.get(key);
        if (!job) {
            job = { controller: new AbortController(), readers: 0 };
            pending.set(key, job);
            job.promise = fetchPages(params, job.controller.signal).catch(function (error) {
                job.controller.abort(); // Stop other batches when one fails.
                throw error;
            }).finally(function () {
                if (pending.get(key) === job) pending.delete(key);
            });
        }
        job.readers++;
        return new Promise(function (resolve, reject) {
            function cancel() {
                if (--job.readers === 0) {
                    if (pending.get(key) === job) pending.delete(key);
                    job.controller.abort();
                }
                reject(new Error('Page request cancelled.'));
            }
            signal.addEventListener('abort', cancel, { once: true });
            job.promise.then(resolve, reject).finally(function () { signal.removeEventListener('abort', cancel); });
        });
    }
    async function fetchPages(params, signal) {
        async function load(number) {
            var response = await wp.apiFetch({ path: wp.url.addQueryArgs('/wp/v2/pages', Object.assign({}, params, { page: number })), parse: false, signal: signal });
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
    function pickerModel(pages, id, related, selectedIds) {
        var byId = {}, names = {}, items = {}, groups = {}, eligible = [], required = {}, duplicates = Object.create(null);
        pages.forEach(function (page) { byId[page.id] = page; names[page.id] = title(page); });
        pages.forEach(function (page) {
            var current = page.id, seen = {}, path = [], incomplete = false;
            while (current) {
                if (seen[current] || !related && current === id) return;
                if (!byId[current]) { if (!related) return; incomplete = true; break; }
                seen[current] = true; path.unshift(names[current]); current = byId[current].parent;
            }
            var parentPath = path.slice(0, -1).join(' \u203a ');
            if (incomplete) parentPath = __('Parent page unavailable') + (parentPath ? ' \u203a ' + parentPath : '');
            var item = { id: page.id, parent: page.parent, name: names[page.id], status: page.status, slug: page.slug,
                path: parentPath, orphan: incomplete, selectable: !related || page.status === 'publish' && page.bcgov_clarity_protected === false && page.id !== id && selectedIds.indexOf(page.id) === -1 };
            item.searchName = item.name.toLocaleLowerCase();
            item.searchText = (item.path + ' ' + item.name + ' ' + (item.slug || '')).toLocaleLowerCase();
            items[page.id] = item;
            if (item.selectable) eligible.push(item);
            var key = item.name + '\n' + item.path;
            duplicates[key] = (duplicates[key] || 0) + 1;
        });
        eligible.forEach(function (item) {
            var current = item.id;
            while (current && items[current] && !required[current]) { required[current] = true; current = items[current].parent; }
        });
        Object.keys(required).forEach(function (key) {
            var item = items[key], parent = required[item.parent] ? item.parent : 0;
            item.detail = duplicates[item.name + '\n' + item.path] > 1 && item.slug ? '/' + item.slug + '/' : '';
            if (!groups[parent]) groups[parent] = [];
        });
        // Retain collection order rather than the numeric-key order of the lookup maps.
        pages.forEach(function (page) {
            if (required[page.id]) { var item = items[page.id]; groups[required[item.parent] ? item.parent : 0].push(item); }
        });
        return { groups: groups, eligible: eligible };
    }
    function searchPages(eligible, query) {
        var terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        if (!terms.length) return [];
        var matches = eligible.filter(function (page) { return terms.every(function (term) { return page.searchText.indexOf(term) !== -1; }); });
        var phrase = terms.join(' ');
        return matches.map(function (page, index) {
            var name = page.searchName;
            var rank = name === phrase ? 0 : name.indexOf(phrase) === 0 ? 1 : terms.every(function (term) { return name.indexOf(term) !== -1; }) ? 2 : 3;
            return { page: page, rank: rank, index: index };
        }).sort(function (a, b) { return a.rank - b.rank || a.index - b.index; }).map(function (match) { return match.page; });
    }
    function pageLabels(page, statusLabels, showPath) {
        return el('span', { className: 'bc-location-labels' },
            el('span', { className: 'bc-location-name' }, page.name),
            (showPath || page.orphan) && el('span', { className: 'bc-location-path' }, page.path || __('Top-level page')),
            page.detail && el('span', { className: 'bc-location-path' }, page.detail),
            page.status !== 'publish' && el('span', { className: 'bc-location-status' }, statusLabels[page.status] || page.status)
        );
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
                page.selectable ? el(wp.components.Button, {
                    className: 'bc-location-choice', 'aria-pressed': selected,
                    onClick: function () { props.choose(page.id); }
                }, pageLabels(page, props.statusLabels, false), selected && el('span', { className: 'bc-location-selected' }, __('Selected'))) :
                    el('span', { className: 'bc-location-branch' }, pageLabels(page, props.statusLabels, false))
            ),
            open && el(LocationList, Object.assign({}, props, { parent: page.id, depth: props.depth + 1 }))
        );
    }
    function PagePicker(props) {
        var related = props.mode === 'related', selectedIds = props.selectedIds || [];
        var search = wp.element.useState(''), query = search[0], setQuery = search[1];
        var catalog = wp.element.useState({ state: 'idle', pages: [] }), data = catalog[0], setData = catalog[1];
        var retry = wp.element.useState(0), attempt = retry[0], setAttempt = retry[1];
        var searchField = wp.element.useRef(null);
        var config = window.bcgovClarityPageSettings || {};
        wp.element.useEffect(function () {
            var active = true, controller = new AbortController();
            setData({ state: 'loading', pages: [] });
            async function read() {
                var pages = await loadPages({ _fields: 'id,parent,title,status,slug' + (related ? ',bcgov_clarity_protected' : '') }, controller.signal);
                if (active) setData({ state: 'ready', pages: pages });
            }
            read().catch(function () {
                if (active) { controller.abort(); setData({ state: 'error', pages: [] }); }
            });
            return function () { active = false; controller.abort(); };
        }, [props.id, related, attempt]);
        var model = wp.element.useMemo(function () {
            return pickerModel(data.pages, props.id, related, selectedIds);
        }, [data.pages, props.id, related, selectedIds.join(',')]);
        var groups = model.groups, eligible = model.eligible;
        var terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
        var matches = wp.element.useMemo(function () { return searchPages(eligible, query); }, [eligible, query]);
        var resultLimit = wp.element.useState(50), shown = resultLimit[0], setShown = resultLimit[1];
        function choose(id) { props.onSelect(id); }
        return el(wp.components.Modal, { title: related ? __('Add a related page') : __('Choose parent page'), className: 'bc-location-modal', onRequestClose: props.onClose },
                el('div', { ref: searchField }, el(wp.components.TextControl, {
                    label: __('Search pages'), value: query, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                    onChange: function (value) { setQuery(value); setShown(50); }
                })),
                related && el('p', { className: 'bc-page-sidebar-help' }, __('Only published pages without password protection can be added. Pages already linked are omitted.')),
                !related && el(wp.components.Button, { className: 'bc-location-choice bc-location-top', 'aria-pressed': props.parentId === 0, onClick: function () { choose(0); } }, el('span', { className: 'bc-location-labels' }, __('Top-level page')), props.parentId === 0 && el('span', { className: 'bc-location-selected' }, __('Selected'))),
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
                            }, pageLabels(page, config.locationStatusLabels || {}, true), page.id === props.parentId && el('span', { className: 'bc-location-selected' }, __('Selected'))));
                        })) : el('p', {}, related ? __('No eligible published pages match your search.') : __('No pages match your search.')),
                        shown < matches.length && el(wp.components.Button, { variant: 'secondary', onClick: function () { setShown(shown + 50); } }, __('Show more pages'))
                    ) : eligible.length ? el(LocationList, { parent: 0, depth: 0, groups: groups, selected: props.parentId, choose: choose, statusLabels: config.locationStatusLabels || {} }) : el('p', {}, __('No other pages are available.'))
                )
        );
    }
    function PageLocation(props) {
        var modal = wp.element.useState(false), open = modal[0], setOpen = modal[1];
        return el('div', { className: 'bc-page-location' },
            el('strong', {}, __('Parent page')),
            el('div', { className: 'bc-location-current' }, props.parentId ? props.path || __('Loading location\u2026') : __('Top-level page')),
            el(wp.components.Button, { variant: 'secondary', onClick: function () { setOpen(true); } }, __('Choose parent page')),
            open && el(PagePicker, { id: props.id, parentId: props.parentId, onClose: function () { setOpen(false); }, onSelect: function (id) { props.onChange(id); setOpen(false); } })
        );
    }
    window.bcgovClarityPagePaths = { title: title, parentResolver: parentResolver, address: address };
    window.bcgovClarityPageLocation = PageLocation;
    window.bcgovClarityPagePicker = PagePicker;
    window.bcgovClarityParentQuery = { context: 'edit', _fields: 'id,parent,title,slug,meta' };
    window.bcgovClarityLoadPages = loadPages;
})(window.wp);

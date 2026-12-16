(function (wp) {
    'use strict';
    var el = wp.element.createElement, config = window.bcgovClarityPageCreationConfig || {};
    var lock = 'bcgov-clarity-page-creation';
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    function clean(value) { return wp.url.cleanForSlug(String(value || '')); }
    function text(value) { return wp.richText.getTextContent(wp.richText.create({ html: String(value || '') })); }
    function title(page) { return text(page && page.title && (page.title.raw || page.title.rendered)) || __('Untitled page'); }
    function control(Component, props) { return el(Component, Object.assign({ __next40pxDefaultSize: true, __nextHasNoMarginBottom: true }, props)); }
    function notice(message, action) {
        return el(wp.components.Notice, { status: 'error', isDismissible: false }, message, action);
    }
    function useParentContext(parent) {
        return wp.data.useSelect(function (select) {
            var core = select('core'), id = parent || 0, seen = {}, path = [], names = [], first = null, guide = null;
            for (var depth = 0; id && depth < 20; depth++) {
                if (seen[id]) return { failed: true, path: [], names: [] };
                seen[id] = true;
                var page = core.getEntityRecord('postType', 'page', id, window.bcgovClarityParentQuery);
                if (!page) return { failed: core.hasResolutionFailed('getEntityRecord', ['postType', 'page', id, window.bcgovClarityParentQuery]), loading: !core.hasResolutionFailed('getEntityRecord', ['postType', 'page', id, window.bcgovClarityParentQuery]), missing: id, path: [], names: [] };
                if (!first) first = page;
                if (!guide && page.meta && page.meta._bc_guide_start) guide = page;
                path.unshift(page.slug); names.unshift(title(page)); id = Number(page.parent || 0);
            }
            return { failed: !!id, loading: false, path: path, names: names, parent: first, guide: guide };
        }, [parent]);
    }
    function useSiblings(enabled, parent, id) {
        var state = wp.element.useState({ status: 'idle', parent: null, pages: [] }), data = state[0], setData = state[1];
        var retry = wp.element.useState(0), attempt = retry[0], setAttempt = retry[1];
        wp.element.useEffect(function () {
            if (!enabled || parent === null) return;
            var active = true, controller = new AbortController();
            setData({ status: 'loading', parent: parent, pages: [] });
            window.bcgovClarityLoadPages({ parent: parent, _fields: 'id,parent,title,status,slug,menu_order' }, controller.signal).then(function (pages) {
                if (active) setData({ status: 'ready', parent: parent, pages: pages.filter(function (page) { return page.id !== id; }) });
            }).catch(function () { if (active) setData({ status: 'error', parent: parent, pages: [] }); });
            return function () { active = false; controller.abort(); };
        }, [enabled, parent, id, attempt]);
        return { ready: data.parent === parent && data.status === 'ready', failed: data.parent === parent && data.status === 'error', pages: data.parent === parent ? data.pages : [], retry: function () { setAttempt(attempt + 1); } };
    }
    function useTerms(open) {
        var state = wp.element.useState({ status: 'idle', lists: {} }), data = state[0], setData = state[1];
        var retry = wp.element.useState(0), attempt = retry[0], setAttempt = retry[1];
        wp.element.useEffect(function () {
            if (!open) return;
            var active = true, controller = new AbortController();
            setData({ status: 'loading', lists: {} });
            async function read(taxonomy) {
                var terms = [], count = 1;
                for (var page = 1; page <= count; page++) {
                    var response = await wp.apiFetch({ path: wp.url.addQueryArgs('/wp/v2/' + taxonomy.restBase, { per_page: 100, page: page, hide_empty: false, orderby: 'name', order: 'asc', _fields: 'id,name,parent' }), parse: false, signal: controller.signal });
                    if (!response.ok) throw new Error('Term request failed.');
                    var rows = await response.json();
                    if (!Array.isArray(rows)) throw new Error('Invalid term response.');
                    terms = terms.concat(rows); count = Number(response.headers.get('X-WP-TotalPages') || 1);
                }
                return [taxonomy.name, terms];
            }
            Promise.all((config.taxonomies || []).map(read)).then(function (entries) {
                var lists = {}; entries.forEach(function (entry) { lists[entry[0]] = entry[1]; });
                if (active) setData({ status: 'ready', lists: lists });
            }).catch(function () { if (active) { controller.abort(); setData({ status: 'error', lists: {} }); } });
            return function () { active = false; controller.abort(); };
        }, [open, attempt]);
        return { status: data.status, lists: data.lists, retry: function () { setAttempt(attempt + 1); } };
    }
    function Terms(props) {
        var byId = {}, labels = {};
        props.terms.forEach(function (term) { byId[term.id] = term; });
        props.terms.forEach(function (term) {
            var names = [text(term.name)], parent = term.parent, seen = {};
            while (parent && byId[parent] && !seen[parent]) { seen[parent] = true; names.unshift(text(byId[parent].name)); parent = byId[parent].parent; }
            labels[term.id] = names.join(' \u203a ');
        });
        var values = props.value.map(function (id) { return labels[id]; }).filter(Boolean);
        return el('div', { className: 'bc-page-creation-terms' }, el(wp.components.FormTokenField, {
            label: props.label + ' ' + __('(optional)'), value: values, suggestions: Object.keys(labels).map(function (id) { return labels[id]; }),
            tokenizeOnSpace: false, __experimentalShowHowTo: false, __experimentalExpandOnFocus: true,
            placeholder: __('Search existing options'),
            __experimentalValidateInput: function (value) { return Object.keys(labels).some(function (id) { return labels[id] === value; }); },
            onChange: function (tokens) {
                var ids = tokens.map(function (token) { var value = typeof token === 'string' ? token : token.value; return Number(Object.keys(labels).find(function (id) { return labels[id] === value; }) || 0); }).filter(Boolean);
                // Keep unresolved saved selections; typing cannot create new taxonomy terms.
                props.onChange(ids.concat(props.value.filter(function (id) { return !labels[id]; })));
            }
        }), el('p', { className: 'bc-page-sidebar-help' }, __('Choose from existing options. Typing searches the list.')));
    }
    function Creation(props) {
        var stepHeading = wp.element.useRef(null), scrollBody = wp.element.useRef(null);
        var initial = wp.element.useRef(null), decided = wp.element.useRef(false), started = wp.element.useRef(false), leaving = wp.element.useRef(false);
        var opened = wp.element.useState(false), open = opened[0], setOpen = opened[1];
        var form = wp.element.useState(null), draft = form[0], setDraft = form[1];
        var stepState = wp.element.useState(1), step = stepState[0], setStep = stepState[1];
        var phaseState = wp.element.useState('editing'), phase = phaseState[0], setPhase = phaseState[1];
        var errors = wp.element.useState(''), error = errors[0], setError = errors[1];
        var validation = wp.element.useState(false), showErrors = validation[0], setShowErrors = validation[1];
        var changes = wp.element.useState(false), dirty = changes[0], setDirty = changes[1];
        var picker = wp.element.useState(false), chooseParent = picker[0], setChooseParent = picker[1];
        var nestedPicker = wp.element.useRef(false); nestedPicker.current = chooseParent;
        var fields = wp.element.useRef(null), busy = phase === 'waiting' || phase === 'saving';
        var welcome = wp.data.useSelect(function (select) { return !!select('core/preferences').get('core/edit-post', 'welcomeGuide'); }, []);
        var welcomeSeen = wp.element.useRef(false), welcomeCompleted = wp.element.useRef(false);
        if (welcome && !open) welcomeSeen.current = true;
        var transition = wp.element.useState(0), welcomeTick = transition[0], setWelcomeTick = transition[1];
        var parent = draft ? draft.parent : null, context = useParentContext(parent);
        var siblings = useSiblings(open, parent, Number(props.data.id)), terms = useTerms(open);
        var settings = window.bcgovClarityPageSettings || {};
        wp.element.useEffect(function () {
            if (welcome || decided.current || !props.data.id || !props.data.status) return;
            // Let the previous modal's dismissal effects finish before registering another modal.
            var timer = window.setTimeout(function () {
                if (document.body.classList.contains('modal-open') || document.querySelector('.edit-post-welcome-guide, .editor-welcome-guide')) { setWelcomeTick(function (value) { return value + 1; }); return; }
                decided.current = true;
                if (props.data.type !== 'page' || props.data.status !== 'auto-draft' || !props.data.empty || props.data.title.trim() || props.data.excerpt.trim() || window.bcPageWorkflow) return;
                if (['default', 'bc-topic-landing'].indexOf(props.data.template) === -1 || Number(props.data.id) === Number(settings.homeId)) return;
                var selected = {};
                (config.taxonomies || []).forEach(function (taxonomy) { selected[taxonomy.name] = (wp.data.select('core/editor').getEditedPostAttribute(taxonomy.restBase) || []).slice(); });
                initial.current = Number(props.data.id);
                welcomeCompleted.current = welcomeSeen.current;
                setDraft({ title: '', excerpt: '', family: props.data.template === 'bc-topic-landing' ? 'navigation' : 'topic', guide: false, parent: null, after: null,
                    slug: '', slugManual: false, icon: '', cardStyle: props.data.meta._bc_navigation_cards || 'standard', columns: Number(props.data.meta._bc_navigation_columns) === 2 ? 2 : 3, mode: props.data.meta._bc_navigation_panels || 'both',
                    hubSection: true, menu: props.data.meta._bc_menu_visibility || 'branch', media: props.data.mediaId || 0, imageUrl: '', terms: selected });
                setOpen(true);
            }, 100);
            return function () { window.clearTimeout(timer); };
        }, [props.data.id, props.data.status, props.data.title, props.data.excerpt, props.data.empty, welcome, welcomeTick]);
        wp.element.useEffect(function () {
            // A sibling modal's automatic dismissal can toggle a completed welcome guide back on.
            if (open && welcome && welcomeCompleted.current) wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        }, [open, welcome]);
        wp.element.useEffect(function () {
            if (!open) return;
            var actions = wp.data.dispatch('core/editor');
            actions.lockPostAutosaving(lock);
            if (phase === 'waiting' || phase === 'saving') actions.unlockPostSaving(lock); else actions.lockPostSaving(lock);
            return function () { actions.unlockPostAutosaving(lock); actions.unlockPostSaving(lock); };
        }, [open, phase]);
        wp.element.useEffect(function () {
            if (open && Number(props.data.id) !== initial.current) setOpen(false);
        }, [open, props.data.id]);
        wp.element.useEffect(function () {
            if (!open || !dirty) return;
            function warn(event) { if (!leaving.current) { event.preventDefault(); event.returnValue = ''; } }
            window.addEventListener('beforeunload', warn);
            return function () { window.removeEventListener('beforeunload', warn); };
        }, [open, dirty]);
        wp.element.useEffect(function () {
            if (siblings.ready && draft && draft.after === null) setDraft(function (current) {
                return current && current.parent === parent && current.after === null ? Object.assign({}, current, { after: siblings.pages.length ? siblings.pages[siblings.pages.length - 1].id : 0 }) : current;
            });
        }, [siblings.ready, parent, draft && draft.after]);
        wp.element.useEffect(function () {
            if (open && !chooseParent && fields.current && phase !== 'saving' && phase !== 'waiting') {
                var input = step === 3 ? stepHeading.current : fields.current.querySelector('input,textarea,select,button');
                if (input) input.focus();
                if (scrollBody.current) scrollBody.current.scrollTop = 0;
            }
        }, [open, step, chooseParent]);
        wp.element.useEffect(function () {
            if (phase !== 'waiting' || started.current) return;
            if (props.ordering.failed) return;
            if (props.ordering.ready && !props.ordering.valid) { siblings.retry(); setError(__('The selected position is no longer available. Choose another page.')); setPhase('error'); return; }
            if (!draft || props.data.parentId !== draft.parent || !props.ordering.ready || props.data.saveLocked || props.data.saving) return;
            var pending = props.data.position;
            if (!pending || pending.parent !== draft.parent || pending.after !== draft.after) return;
            started.current = true; setPhase('saving');
            (async function () {
                try {
                    if (draft.family === 'navigation') await window.bcgovClarityEnsureNavigationCards();
                    await wp.data.dispatch('core/editor').savePost();
                    if (!wp.data.select('core/editor').didPostSaveRequestSucceed()) {
                        var failure = wp.data.select('core').getLastEntitySaveError('postType', 'page', initial.current);
                        throw new Error(failure && failure.message || __('The draft could not be saved. Try again.'));
                    }
                    setOpen(false);
                    wp.data.dispatch('core/notices').createSuccessNotice(__('Draft created.'), { type: 'snackbar' });
                    window.setTimeout(function () {
                        var frame = document.querySelector('iframe[name="editor-canvas"]'), doc = frame && frame.contentDocument || document;
                        var input = doc.querySelector('.editor-post-title__input'); if (input) input.focus();
                if (scrollBody.current) scrollBody.current.scrollTop = 0;
                    }, 0);
                } catch (failure) { setError(failure.message || __('The draft could not be saved. Try again.')); setPhase('error'); started.current = false; }
            })();
        }, [phase, props.ordering.ready, props.ordering.failed, props.ordering.valid, props.data.parentId, props.data.position, props.data.saveLocked, props.data.saving, draft]);
        wp.element.useEffect(function () {
            if (phase !== 'waiting' || !props.ordering.failed) return;
            var timer = window.setTimeout(function () { setError(__('The page order could not be loaded. Try again.')); setPhase('error'); }, 300);
            return function () { window.clearTimeout(timer); };
        }, [phase, props.ordering.failed]);
        wp.element.useEffect(function () {
            if (phase !== 'waiting') return;
            var timer = window.setTimeout(function () { setError(__('WordPress is not ready to save this page. Try again.')); setPhase('error'); }, 30000);
            return function () { window.clearTimeout(timer); };
        }, [phase]);
        if (!open || !draft) return null;
        function change(values) { setDraft(function (current) { return Object.assign({}, current, values); }); setDirty(true); setError(''); }
        function optional(label) { return label + ' ' + __('(optional)'); }
        function valid(number) {
            if (number === 1) return !!draft.title.trim() && window.bcgovClarityEditorTools.introductionLength(draft.excerpt) <= window.bcgovClarityEditorTools.introductionLimit();
            if (number === 2) return parent !== null && !!clean(draft.slug) && !context.loading && !context.failed && siblings.ready && draft.after !== null && (!draft.after || siblings.pages.some(function (page) { return page.id === draft.after; }));
            return icons.some(function (icon) { return icon.value === draft.icon; });
        }
        function go(number) {
            if (busy) return;
            if (number > step && !valid(step)) {
                setShowErrors(true);
                var input = fields.current && fields.current.querySelector(step === 1 && !draft.title.trim() ? 'input' : '[aria-invalid="true"]');
                if (input) input.focus();
                return;
            }
            if (number === 3 && !valid(2)) { setStep(2); setShowErrors(true); return; }
            if (scrollBody.current) scrollBody.current.scrollTop = 0;
            setStep(number); setShowErrors(false); setError('');
        }
        function cancel() {
            if (busy) return;
            leaving.current = true;
            wp.data.dispatch('core/editor').unlockPostAutosaving(lock); wp.data.dispatch('core/editor').unlockPostSaving(lock);
            window.location.assign(config.pagesUrl);
        }
        function finish() {
            if (busy) return;
            if (!valid(1)) { setStep(1); setShowErrors(true); return; }
            if (!valid(2)) { setStep(2); setShowErrors(true); return; }
            if (!valid(3)) { setStep(3); setShowErrors(true); var input = fields.current && fields.current.querySelector('.bc-page-creation-icon-field button'); if (input) input.focus(); return; }
            started.current = false; setError('');
            var editor = wp.data.select('core/editor'), meta = Object.assign({}, editor.getEditedPostAttribute('meta'));
            if (draft.family === 'navigation') { meta._bc_navigation_cards = draft.cardStyle; meta._bc_navigation_columns = draft.columns; }
            meta._bc_page_icon = draft.icon; meta._bc_guide_start = draft.family === 'navigation' && draft.guide;
            meta._bc_navigation_panels = draft.mode;
            if (nested) { meta._bc_hub_section_menu = draft.hubSection; }
            if (props.data.canManage) meta._bc_menu_visibility = draft.menu;
            var values = { title: draft.title.trim(), excerpt: draft.excerpt, template: draft.family === 'navigation' ? 'bc-topic-landing' : '', parent: parent,
                slug: clean(draft.slug), status: 'draft', meta: meta, featured_media: draft.media, bcgov_clarity_position: { parent: parent, after: draft.after } };
            (config.taxonomies || []).forEach(function (taxonomy) { values[taxonomy.restBase] = draft.terms[taxonomy.name] || []; });
            props.markPath();
            if (parent !== props.data.parentId) wp.data.dispatch('core/editor').lockPostSaving('bcgov-clarity-page-position');
            if (phase === 'error') props.ordering.retry();
            wp.data.dispatch('core/editor').editPost(values); setPhase('waiting');
        }
        var parentName = parent === null ? __('Not selected') : context.names.length ? context.names.join(' \u203a ') : __('Top-level page');
        var address = parent !== null && !context.failed && !context.loading && context.path.every(Boolean) && clean(draft.slug) && settings.pagePath ? settings.pagePath.replace('%pagename%', context.path.concat(clean(draft.slug)).join('/')) : '';
        var overview = draft.family === 'navigation' && draft.guide, chapter = !!context.guide && !overview;
        var navigation = draft.family === 'navigation' && !overview && !chapter;
        var nested = navigation && parent > 0 && parent !== Number(settings.homeId);
        var icons = window.bcgovClarityIconOptions || [];
        function selectedTerms(name) {
            var selected = draft.terms[name] || [];
            return (terms.lists[name] || []).filter(function (term) { return selected.indexOf(term.id) !== -1; }).map(function (term) { return text(term.name); }).join(', ');
        }
        function headingPreview() {
            var applies = selectedTerms('bc_applicability');
            return el('aside', { className: 'bc-page-creation-field', 'aria-label': __('Heading preview') },
                el('h3', {}, __('Heading preview')),
                el('div', { className: 'bc-page-creation-preview' + (draft.family === 'navigation' && !overview ? ' bc-page-creation-preview-navigation' : '') },
                    el('div', { className: 'bc-page-creation-preview-title' }, draft.title.trim() || __('Page title')),
                    draft.excerpt.trim() && el('p', {}, draft.excerpt),
                    applies && el('dl', { className: 'bc-page-creation-preview-labels' },
                        el('div', {}, el('dt', {}, __('Applies to')), el('dd', {}, applies))
                    )
                )
            );
        }
        var contents = step === 1 ? el('div', { className: 'bc-page-creation-fields' },
            el('div', { className: 'bc-page-creation-grid' }, el('div', { className: 'bc-page-creation-fields' },
                control(wp.components.TextControl, { label: __('Page title (required)'), value: draft.title, onChange: function (value) { change(Object.assign({ title: value }, draft.slugManual ? {} : { slug: clean(value) })); }, 'aria-invalid': showErrors && !draft.title.trim() }),
                showErrors && !draft.title.trim() && el('p', { role: 'alert', className: 'bc-page-creation-error' }, __('Enter a page title.')),
                el(window.bcgovClarityEditorTools.IntroductionControl, { label: __('Short introduction (optional)'), value: draft.excerpt, forSetup: true, onChange: function (value) { change({ excerpt: value }); } }),
                control(wp.components.SelectControl, { label: __('Page type (required)'), value: draft.family, options: [{ label: __('Topic page'), value: 'topic' }, { label: __('Navigation page'), value: 'navigation' }], onChange: function (value) { change({ family: value }); } }),
                draft.family === 'navigation' && control(wp.components.CheckboxControl, { label: __('This page starts a guide'), help: __('Its child pages are chapters in one connected guide.'), checked: draft.guide, onChange: function (value) { change({ guide: value }); } })
            ), headingPreview()),
            draft.family === 'navigation' && !draft.guide && el('section', { className: 'bc-page-creation-grid bc-page-creation-navigation', 'aria-label': __('Navigation cards') },
                el('div', { className: 'bc-page-creation-field' }, el('h3', {}, __('Navigation cards')), window.bcgovClarityNavigationCardFields({ style: draft.cardStyle, columns: draft.columns, hidePreview: true, styles: (window.bcgovClarityNavigationOptions || {}).styles, onChange: function (value, columns) { change(Object.assign({ cardStyle: value }, columns ? { columns: columns } : {})); } })),
                el('div', { className: 'bc-page-creation-card-preview' }, el(window.bcgovClarityNavigationCardPreview, { style: draft.cardStyle, columns: draft.columns, label: ((window.bcgovClarityNavigationOptions || {}).styles || {})[draft.cardStyle] || draft.cardStyle }))
            )
        ) : step === 2 ? el('div', { className: 'bc-page-creation-fields' },
            el('div', { className: 'bc-page-creation-field' }, el('h3', {}, __('Parent page (required)')), el('div', {}, parentName),
                context.loading && el('p', { role: 'status' }, __('Loading parent information\u2026')),
                context.failed && notice(__('Parent information could not be loaded. Choose another parent or try again.'), context.missing && el(wp.components.Button, { variant: 'secondary', onClick: function () { wp.data.dispatch('core').invalidateResolution('getEntityRecord', ['postType', 'page', context.missing, window.bcgovClarityParentQuery]); } }, __('Try again'))),
                el(wp.components.Button, { variant: 'secondary', onClick: function () { setChooseParent(true); } }, __('Choose parent page')),
                showErrors && parent === null && el('p', { role: 'alert', className: 'bc-page-creation-error' }, __('Choose a parent page or Top-level page.'))
            ),
            parent !== null && el(window.bcgovClarityPageOrderControls, { model: { ready: siblings.ready, failed: siblings.failed, siblings: siblings.pages, after: draft.after || 0,
                valid: draft.after === null || !draft.after || siblings.pages.some(function (page) { return page.id === draft.after; }), retry: siblings.retry, change: function (id) { change({ after: id }); } } }),
            control(wp.components.TextControl, { label: __('Page path (required)'), help: __('1–4 short words, joined with hyphens.'), value: draft.slug, onChange: function (value) { change({ slug: value, slugManual: true }); }, onBlur: function () { change({ slug: clean(draft.slug) }); }, 'aria-invalid': showErrors && !clean(draft.slug) }),
            showErrors && !clean(draft.slug) && el('p', { role: 'alert', className: 'bc-page-creation-error' }, __('Enter a page path.')),
            address && el('div', { className: 'bc-page-creation-address', 'aria-label': __('Full address') }, el('strong', {}, __('Full address')), el('p', {}, address)),
            !settings.pagePath && el('p', {}, __('WordPress assigns the full address when the draft is saved.'))
        ) : el('div', { className: 'bc-page-creation-grid' },
            el('div', { className: 'bc-page-creation-fields' },
                el('div', { className: 'bc-page-creation-field bc-page-creation-icon-field' }, el(window.bcgovClarityEditorTools.PageIconPicker, { label: __('Page icon (required)'), help: __('Used in icon navigation and guide contents.'), value: draft.icon, options: icons, onChange: function (value) { change({ icon: value }); } })
                ),
                showErrors && !valid(3) && el('p', { role: 'alert', className: 'bc-page-creation-error' }, __('Choose a page icon.')),
                navigation && (nested ? control(wp.components.CheckboxControl, {
                    label: __('Show section navigation'),
                    help: __('The menu appears when it adds links beyond the breadcrumbs and cards.'),
                    checked: draft.hubSection, onChange: function (value) { change({ hubSection: value }); }
                }) : el('p', { className: 'bc-page-sidebar-help' }, __('Top-level navigation pages use cards only. Choose a parent other than Home to show section navigation.'))),
                el('details', { className: 'bc-page-creation-optional' },
                    el('summary', {}, __('Optional page settings')),
                    el('div', { className: 'bc-page-creation-fields' },
                        el('div', { className: 'bc-page-creation-field' }, el('h3', {}, optional(__('Page image'))),
                            el('p', { className: 'bc-page-sidebar-help' }, __('Used when a parent links to this page with Image cards. This image is optional.')),
                            draft.imageUrl && el('img', { src: draft.imageUrl, alt: '', className: 'bc-page-image-preview', style: { maxWidth: '100%', height: 'auto' } }),
                            el(wp.blockEditor.MediaUploadCheck, {}, el(wp.blockEditor.MediaUpload, { allowedTypes: ['image'], value: draft.media, onSelect: function (image) { change({ media: image.id, imageUrl: image.url }); }, render: function (upload) { return el(wp.components.Button, { variant: 'secondary', onClick: upload.open }, draft.media ? __('Change image') : __('Choose image')); } })),
                            !!draft.media && el(wp.components.Button, { variant: 'tertiary', onClick: function () { change({ media: 0, imageUrl: '' }); } }, __('Remove image'))
                        ),
                        terms.status === 'loading' && el('p', { role: 'status' }, __('Loading audience options\u2026')),
                        terms.status === 'error' && notice(__('Audience options could not be loaded.'), el(wp.components.Button, { variant: 'secondary', onClick: terms.retry }, __('Try again'))),
                        (config.taxonomies || []).map(function (taxonomy) { return (terms.lists[taxonomy.name] || []).length ? el(Terms, { key: taxonomy.name, label: taxonomy.label, terms: terms.lists[taxonomy.name], value: draft.terms[taxonomy.name] || [], onChange: function (ids) { var next = Object.assign({}, draft.terms); next[taxonomy.name] = ids; change({ terms: next }); } }) : null; }),
                        props.data.canManage && control(wp.components.SelectControl, { label: __('Site menu'), help: __('This changes the site menu only. Pages stay published and accessible through other links.'), value: draft.menu, options: [{ label: __('Show page and subpages'), value: 'branch' }, { label: __('Show page only'), value: 'page' }, { label: __('Hide page and subpages'), value: 'hidden' }], onChange: function (value) { change({ menu: value }); } }),
                        draft.family === 'topic' && el('div', { className: 'bc-page-creation-field' }, el('h3', {}, optional(__('Page navigation'))),
                            control(wp.components.CheckboxControl, { label: __('Show On this page'), checked: ['both', 'page'].indexOf(draft.mode) !== -1, onChange: function (value) { var section = ['both', 'section'].indexOf(draft.mode) !== -1; change({ mode: value ? section ? 'both' : 'page' : section ? 'section' : 'none' }); } }),
                            !chapter && control(wp.components.CheckboxControl, { label: __('Show section navigation'), checked: ['both', 'section'].indexOf(draft.mode) !== -1, onChange: function (value) { var page = ['both', 'page'].indexOf(draft.mode) !== -1; change({ mode: value ? page ? 'both' : 'section' : page ? 'page' : 'none' }); } })
                        )
                    )
                )
            ),
            el('div', { className: 'bc-page-creation-fields' }, headingPreview(),
                chapter && el('p', { className: 'bc-page-sidebar-help' }, __('Part of guide:') + ' ' + title(context.guide)), el('aside', { className: 'bc-page-creation-summary' }, el('h3', {}, __('Check your page setup')),
                el('dl', {}, [[__('Page type'), draft.family === 'topic' ? __('Topic page') : overview ? __('Navigation page — Guide overview') : __('Navigation page')], [__('Parent page'), parentName], [__('Position'), draft.after ? __('After') + ' ' + title(siblings.pages.find(function (page) { return page.id === draft.after; })) : __('First in this section')], [__('Full address'), address || __('Assigned when saved')]].map(function (entry) { return el('div', { key: entry[0] }, el('dt', {}, entry[0]), el('dd', {}, entry[1])); }))
            ))
        );
        return el(wp.components.Modal, { title: __('Create a page'), className: 'bc-page-creation', isDismissible: !busy, shouldCloseOnEsc: !busy, onRequestClose: function (event) {
            // Only a user event may cancel this form; automatic modal-stack requests retain it.
            if (event && !nestedPicker.current) cancel();
        }, shouldCloseOnClickOutside: false },
            el('nav', { className: 'bc-page-creation-steps', 'aria-label': __('Page setup steps') }, [__('Page basics'), __('Location and path'), __('Finish setup')].map(function (name, index) {
                return el(wp.components.Button, { key: name, disabled: busy, 'aria-current': step === index + 1 ? 'step' : undefined, onClick: function () { go(index + 1); } }, (index + 1) + '. ' + name);
            })),
            el('div', { role: 'status', className: 'screen-reader-text' }, [__('Page basics'), __('Location and path'), __('Finish setup')][step - 1]),
            el('h2', { ref: stepHeading, tabIndex: -1 }, [__('Page basics'), __('Location and path'), __('Finish setup')][step - 1]),
            el('div', { ref: scrollBody, className: 'bc-page-creation-body' }, el('fieldset', { ref: fields, disabled: busy, style: { border: 0, padding: 0, margin: 0, minWidth: 0 } }, contents)),
            error && notice(error),
            busy && el('p', { role: 'status', className: 'bc-page-creation-status' }, el(wp.components.Spinner), phase === 'saving' ? __('Saving draft\u2026') : __('Preparing page order\u2026')),
            el('footer', { className: 'bc-page-creation-actions' },
                el(wp.components.Button, { variant: 'tertiary', disabled: busy, onClick: cancel }, __('Cancel')),
                step > 1 && el(wp.components.Button, { variant: 'secondary', disabled: busy, onClick: function () { go(step - 1); } }, __('Back')),
                el('span', {}, __('Step') + ' ' + step + ' ' + __('of') + ' 3'),
                el(wp.components.Button, { variant: 'primary', className: 'bc-page-creation-next', disabled: busy || step > 1 && parent !== null && (context.loading || !siblings.ready || draft.after === null), onClick: function () { if (step === 3) finish(); else go(step + 1); } }, step === 3 ? phase === 'error' ? __('Try saving again') : __('Create draft') : step === 1 ? __('Next: location and path') : __('Next: finish setup'))
            ),
            chooseParent && el(window.bcgovClarityPagePicker, { id: Number(props.data.id), parentId: parent, onClose: function (event) { if (event) setChooseParent(false); }, onSelect: function (id) { if (id !== parent) change({ parent: id, after: null }); setChooseParent(false); } })
        );
    }
    window.bcgovClarityPageCreation = Creation;
})(window.wp);

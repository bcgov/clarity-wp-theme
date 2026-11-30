(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    var Panel = wp.editor.PluginDocumentSettingPanel || wp.editPost.PluginDocumentSettingPanel;
    function pageTitle(page, id) {
        return page ? wp.htmlEntities.decodeEntities(page.title.rendered || page.title.raw || 'Untitled page') : 'Page ' + id + ' (unavailable)';
    }
    function RelatedPages(props) {
        var ids = props.meta._bc_related_pages || [];
        var filter = wp.element.useState(''), input = filter[0], setInput = filter[1];
        var debounced = wp.element.useState(''), search = debounced[0], setSearch = debounced[1];
        wp.element.useEffect(function () {
            var timer = setTimeout(function () { setSearch(input); }, 300);
            return function () { clearTimeout(timer); };
        }, [input]);
        var data = wp.data.useSelect(function (select) {
            var core = select('core');
            var query = { context: 'edit', status: 'publish', per_page: 20, search: search, orderby: 'title', order: 'asc', _fields: 'id,title,password' };
            return {
                matches: core.getEntityRecords('postType', 'page', query),
                failed: core.hasResolutionFailed('getEntityRecords', ['postType', 'page', query]),
                selected: ids.map(function (id) { return core.getEntityRecord('postType', 'page', id, { context: 'edit', _fields: 'id,title,status' }); })
            };
        }, [search, props.id, ids.join(',')]);
        var matches = (data.matches || []).filter(function (page) { return page.id !== props.id && ids.indexOf(page.id) === -1 && !page.password; });
        var options = matches.map(function (page) {
            var label = pageTitle(page, page.id);
            if (matches.filter(function (other) { return pageTitle(other, other.id) === label; }).length > 1) { label += ' (page ' + page.id + ')'; }
            return { value: String(page.id), label: label };
        });
        function move(index, offset) {
            var next = ids.slice(), other = index + offset;
            if (other < 0 || other >= next.length) { return; }
            next[index] = ids[other]; next[other] = ids[index]; props.update('_bc_related_pages', next);
        }
        return el(Panel, { name: 'bcgov-clarity-related-pages', title: 'Related pages', className: 'bc-page-sidebar-panel bc-page-related-panel' },
            el('p', {}, 'Choose pages to show as cards below page feedback. Cards use each page’s current title and Page introduction (excerpt).'),
            el(wp.components.ComboboxControl, {
                label: 'Add a related page', value: null, options: options, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
                onFilterValueChange: setInput,
                onChange: function (value) {
                    var id = Number(value);
                    if (id && ids.indexOf(id) === -1) { props.update('_bc_related_pages', ids.concat(id)); setInput(''); setSearch(''); }
                },
                help: data.failed ? 'The page list could not be loaded. Reload the editor and try again.' : !data.matches ? 'Loading pages…' : 'Type to search published pages. Password-protected pages are excluded.'
            }),
            ids.length ? el('ol', { className: 'bc-editor-related-list' }, ids.map(function (id, index) {
                var page = data.selected[index], title = pageTitle(page, id);
                return el('li', { key: id },
                    el('strong', {}, (index + 1) + '. ' + title),
                    page && page.status !== 'publish' && el('p', {}, 'This page is unpublished. Its card is hidden from visitors.'),
                    el('div', { className: 'bc-editor-related-actions' },
                        el(wp.components.Button, { variant: 'tertiary', disabled: index === 0, label: 'Move ' + title + ' up', onClick: function () { move(index, -1); } }, 'Move up'),
                        el(wp.components.Button, { variant: 'tertiary', disabled: index === ids.length - 1, label: 'Move ' + title + ' down', onClick: function () { move(index, 1); } }, 'Move down'),
                        el(wp.components.Button, { variant: 'tertiary', label: 'Unselect ' + title, onClick: function () { props.update('_bc_related_pages', ids.filter(function (value) { return value !== id; })); } }, 'Unselect')
                    )
                );
            })) : el('p', {}, 'No related pages selected. The section stays hidden until you choose a page.')
        );
    }
    function navigationPageIsEmpty(blocks) {
        if (!Array.isArray(blocks)) return false;
        if (!blocks.length) return true;
        if (blocks.length !== 1 || blocks[0].name !== 'core/paragraph' || (blocks[0].innerBlocks || []).length) return false;
        var attributes = blocks[0].attributes || {}, content = attributes.content;
        content = content && typeof content.toHTMLString === 'function' ? content.toHTMLString() : (content == null ? '' : String(content));
        if (content.replace(/[\s\u00a0\u200b\ufeff]/g, '')) return false;
        return Object.keys(attributes).every(function (key) {
            var value = attributes[key];
            return key === 'content' || value == null || value === '' || (key === 'dropCap' && value === false) || (typeof value === 'object' && !Object.keys(value).length);
        });
    }
    function navigationStarterBlocks(blocks) {
        // The Navigation page template already supplies the automatic cards.
        return blocks.filter(function (block) { return block.name !== 'bcgov-clarity/child-page-cards'; }).map(function (block) {
            return wp.blocks.cloneBlock(block, {}, navigationStarterBlocks(block.innerBlocks || []));
        });
    }
    function invalidNavigationStarter(blocks, allowed) {
        return blocks.some(function (block) {
            return block.isValid === false || block.name === 'core/pattern' || block.name === 'core/missing' || (Array.isArray(allowed) && allowed.indexOf(block.name) === -1) || invalidNavigationStarter(block.innerBlocks || [], allowed);
        });
    }
    function NavigationStarter() {
        var message = wp.element.useState(''), error = message[0], setError = message[1];
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor'), blocks = select('core/block-editor');
            var settings = blocks.getSettings() || {}, current = blocks.getBlocks();
            return {
                type: editor.getCurrentPostType(), template: editor.getEditedPostAttribute('template'),
                starter: settings.bcgovClarityNavigationStarter, empty: navigationPageIsEmpty(current),
                canInsert: blocks.canInsertBlockType('core/group') && (!current.length || blocks.canRemoveBlock(current[0].clientId))
            };
        }, []);
        if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1 || !data.starter || !data.starter.content || data.template !== data.starter.template || !data.empty) return null;
        async function insertStarter() {
            var editor = wp.data.select('core/editor'), blocks = wp.data.select('core/block-editor');
            var current = blocks.getBlocks(), settings = blocks.getSettings() || {}, starter = settings.bcgovClarityNavigationStarter;
            if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(editor.getCurrentPostType()) === -1 || !starter || !starter.content || editor.getEditedPostAttribute('template') !== starter.template || !navigationPageIsEmpty(current)) return;
            if (!blocks.canInsertBlockType('core/group') || (current.length && !blocks.canRemoveBlock(current[0].clientId))) return;
            setError('');
            try {
                var content = navigationStarterBlocks(wp.blocks.parse(starter.content));
                if (!content.length || !content.some(function (block) { return (block.innerBlocks || []).length; }) || invalidNavigationStarter(content, settings.allowedBlockTypes)) throw new Error('Starter content is unavailable.');
                var actions = wp.data.dispatch('core/block-editor');
                if (current.length) {
                    await actions.replaceBlocks(current.map(function (block) { return block.clientId; }), content);
                } else {
                    await actions.insertBlocks(content, 0);
                }
            } catch (failure) {
                setError('The starter could not be inserted. Reload the editor and try again.');
            }
        }
        return el(Panel, { name: 'bcgov-clarity-navigation-starter', title: 'Navigation page setup', className: 'bc-page-sidebar-panel' },
            el('div', { className: 'bc-page-sidebar-fields' },
                el('p', {}, 'Add optional related links below the automatic child-page cards.'),
                error && el(wp.components.Notice, { status: 'error', isDismissible: false }, error),
                el(wp.components.Button, { variant: 'secondary', disabled: !data.canInsert, onClick: insertStarter }, 'Insert navigation page starter'),
                !data.canInsert && el('p', { className: 'bc-page-sidebar-help' }, 'The page’s editing permissions or block locks prevent inserting this starter.')
            )
        );
    }

    function PageSettings() {
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor'), core = select('core');
            var parentId = Number(editor.getEditedPostAttribute('parent') || 0), parent = null, guide = null, seen = {}, current = parentId, contextLoading = false, contextFailed = false;
            for (var depth = 0; current && depth < 20 && !seen[current]; depth++) {
                seen[current] = true;
                var record = core.getEntityRecord('postType', 'page', current);
                if (!record) { contextFailed = !!core.hasResolutionFailed('getEntityRecord', ['postType', 'page', current]); contextLoading = !contextFailed; break; }
                if (!parent) parent = record;
                if (record.meta && record.meta._bc_guide_start) { guide = record; break; }
                current = Number(record.parent || 0);
            }
            var mediaId = Number(editor.getEditedPostAttribute('featured_media') || 0);
            return {
                id: window.bcPageWorkflow && window.bcPageWorkflow.page ? window.bcPageWorkflow.page.source_id : editor.getCurrentPostId(),
                type: editor.getCurrentPostType(), template: editor.getEditedPostAttribute('template') || 'default',
                meta: editor.getEditedPostAttribute('meta') || {}, excerpt: editor.getEditedPostAttribute('excerpt') || '',
                slug: editor.getEditedPostAttribute('slug') || '', savedSlug: editor.getCurrentPostAttribute('slug') || '',
                contextLoading: contextLoading, contextFailed: contextFailed, savedParent: Number(editor.getCurrentPostAttribute('parent') || 0), parentId: parentId, parent: parent, guide: guide,
                status: editor.getCurrentPostAttribute('status'), savedGuide: !!(editor.getCurrentPostAttribute('meta') || {})._bc_guide_start, permalink: editor.getPermalinkParts(),
                mediaId: mediaId, media: mediaId ? core.getMedia(mediaId) : null,
                canManage: core.canUser('update', 'settings')
            };
        }, []);
        wp.element.useEffect(function () {
            if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1) return;
            document.body.classList.add('bc-clarity-page-editor');
            var actions = wp.data.dispatch('core/editor');
            if (actions.removeEditorPanel) {
                ['post-excerpt', 'featured-image', 'discussion-panel'].forEach(function (name) { actions.removeEditorPanel(name); });
            }
            function markDuplicateRows() {
                var templateLabel = wp.i18n.__('Template options');
                document.querySelectorAll('.editor-post-panel__row').forEach(function (row) {
                    var duplicate = !!row.querySelector('.editor-post-url__panel-toggle');
                    row.querySelectorAll('button[aria-label]').forEach(function (button) {
                        if (button.getAttribute('aria-label') === templateLabel) duplicate = true;
                    });
                    if (duplicate) row.setAttribute('data-bc-duplicate-setting', 'true');
                });
            }
            markDuplicateRows();
            var observer = new MutationObserver(markDuplicateRows);
            observer.observe(document.body, { childList: true, subtree: true });
            return function () {
                observer.disconnect();
                document.body.classList.remove('bc-clarity-page-editor');
                document.querySelectorAll('[data-bc-duplicate-setting]').forEach(function (row) { row.removeAttribute('data-bc-duplicate-setting'); });
            };
        }, [data.type]);
        if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1) return null;
        var config = window.bcgovClarityPageSettings || {}, layouts = window.bcgovClarityPageLayouts || {};
        var layout = layouts[data.template] || '', managed = !!layout, overview = !!data.meta._bc_guide_start;
        var standardAssignment = ['default', 'bc-topic-landing', 'bc-long-reference'].indexOf(data.template) !== -1;
        var family = standardAssignment ? (overview || data.template === 'bc-topic-landing' ? 'navigation' : 'topic') : 'existing';
        var home = Number(data.id) === Number(config.homeId) && !!config.homeId;
        var chapter = managed && !overview && !!data.guide;
        var nestedHub = managed && family === 'navigation' && !overview && data.parentId && data.parentId !== Number(config.homeId);
        var mode = data.meta._bc_navigation_panels || 'both';
        var options = window.bcgovClarityNavigationOptions || {}, unavailable = !!window.bcgovClarityNavigationOptions && !options.ready;
        var parentLayout = data.parent ? layouts[data.parent.template || 'default'] || '' : '';
        var parentMeta = data.parent && data.parent.meta || {};
        var parentIcons = !!parentLayout && !!parentMeta._bc_guide_start || !parentLayout && ['icons', 'panels', 'rows'].indexOf(parentMeta._bc_navigation_cards) !== -1;
        var parentImage = !parentLayout && parentMeta._bc_navigation_cards === 'image';
        var titleStyle = data.meta._bc_title_style || (window.bcgovClarityLegacyTemplates || {})[data.template] || 'plain';
        function edit(values) { wp.data.dispatch('core/editor').editPost(values); }
        function update(key, value) {
            var next = Object.assign({}, data.meta); next[key] = value; edit({ meta: next });
        }
        function panel(name, title, children, initialOpen) {
            return el(Panel, { name: name, title: title, initialOpen: !!initialOpen, className: 'bc-page-sidebar-panel' }, el('div', { className: 'bc-page-sidebar-fields' }, children));
        }
        function select(props) { return el(wp.components.SelectControl, Object.assign({ __next40pxDefaultSize: true, __nextHasNoMarginBottom: true }, props)); }
        function help(text) { return el('p', { className: 'bc-page-sidebar-help' }, text); }
        function purpose(value) {
            if (value === 'existing') return;
            var next = Object.assign({}, data.meta);
            if (value === 'topic') next._bc_guide_start = false;
            edit({ template: value === 'navigation' ? 'bc-topic-landing' : '', meta: next });
        }
        function guide(value) {
            var next = Object.assign({}, data.meta); next._bc_guide_start = value;
            var values = { meta: next };
            if (standardAssignment) values.template = 'bc-topic-landing';
            edit(values);
        }
        function pageIndex(value) {
            var section = ['both', 'section'].indexOf(mode) !== -1;
            update('_bc_navigation_panels', value ? (section ? 'both' : 'page') : (section ? 'section' : 'none'));
        }
        function sectionIndex(value) {
            var page = ['both', 'page'].indexOf(mode) !== -1;
            update('_bc_navigation_panels', value ? (page ? 'both' : 'section') : (page ? 'page' : 'none'));
        }
        var clean = wp.url && wp.url.cleanForSlug ? wp.url.cleanForSlug : function (value) { return value.trim(); };
        var proposedSlug = clean(data.slug || data.permalink && data.permalink.postName || '');
        var address = data.permalink ? data.permalink.prefix + proposedSlug + data.permalink.suffix : '';
        var parentChanged = data.parentId !== data.savedParent;
        var addressChanged = parentChanged || data.slug !== data.savedSlug;
        var purposeOptions = [{ label: 'Topic page', value: 'topic' }, { label: 'Navigation page', value: 'navigation' }];
        if (!standardAssignment) purposeOptions.unshift({ label: 'Keep existing layout', value: 'existing' });
        var reading = null;
        if (!home && (!managed || family === 'topic' || nestedHub || chapter)) {
            reading = panel('bcgov-clarity-reading-navigation', 'Reading navigation', el(wp.element.Fragment, {},
                unavailable && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'The active workflow integration does not support these settings.'),
                (!managed || family === 'topic') && el(wp.components.ToggleControl, { label: 'Show a contents list for this page', __nextHasNoMarginBottom: true, checked: ['both', 'page'].indexOf(mode) !== -1, disabled: unavailable, onChange: pageIndex, help: 'Links to this page’s H2 headings. Appears when there are at least two.' }),
                data.contextLoading ? help('Loading section information…') : data.contextFailed ? help('Section information could not be loaded. Reload the editor to try again.') : chapter ? help('Guide contents and Previous/Next links are supplied automatically for this chapter.') : el(wp.components.ToggleControl, { label: 'Show links to other pages in this section', __nextHasNoMarginBottom: true, checked: nestedHub ? !!data.meta._bc_hub_section_menu : ['both', 'section'].indexOf(mode) !== -1, disabled: unavailable, onChange: nestedHub ? function (value) { update('_bc_hub_section_menu', value); } : sectionIndex, help: data.parent ? 'Adds a menu for the pages under “' + pageTitle(data.parent, data.parentId) + '”.' : 'Adds a menu for the other pages in this section.' })
            ));
        }
        var showImage = !home && (managed && overview || !managed && titleStyle.indexOf('image-') === 0 || parentImage);
        var media = showImage && panel('bcgov-clarity-page-image', managed && overview ? 'Guide image (optional)' : 'Page image (optional)', el(wp.element.Fragment, {},
            help(managed && overview ? 'The framed introduction works with or without an image.' : 'Used by a title or listing that displays images.'),
            data.media && el('img', { className: 'bc-page-image-preview', src: data.media.source_url, alt: '' }),
            el(wp.blockEditor.MediaUploadCheck, {}, el(wp.blockEditor.MediaUpload, { allowedTypes: ['image'], value: data.mediaId, onSelect: function (image) { edit({ featured_media: image.id }); }, render: function (control) { return el(wp.components.Button, { variant: 'secondary', onClick: control.open }, data.mediaId ? 'Change image' : 'Choose image'); } })),
            !!data.mediaId && el(wp.components.Button, { variant: 'tertiary', onClick: function () { edit({ featured_media: 0 }); } }, 'Remove image')
        ));
        return el(wp.element.Fragment, {},
            panel('bcgov-clarity-page-setup', 'Page setup', home ? help('Home page: uses the site’s shared home layout.') : el(wp.element.Fragment, {},
                select({ label: 'Page purpose', value: family, options: purposeOptions, onChange: purpose, help: family === 'navigation' ? 'Help readers find pages in this section.' : family === 'topic' ? 'Explain a topic or help someone complete a task.' : 'Your existing layout is retained. Choose a purpose to adopt a standard layout.' }),
                (family === 'navigation' || !managed && overview) && el(wp.components.ToggleControl, { label: 'This page starts a guide', __nextHasNoMarginBottom: true, checked: overview, onChange: guide, help: 'A guide connects chapters into one ordered reading sequence. Readers move between them using Previous and Next.' }),
                data.savedGuide && !overview && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Saving this change ends the guide sequence. Existing chapter pages and content stay in place.'),
                overview ? help('Guide overview: framed introduction and compact chapter rows.') : managed && help(family === 'navigation' ? 'Compact blue title area and automatic child-page cards.' : 'Blue title on white with the yellow rule.'),
                chapter && help('Part of “' + pageTitle(data.guide, data.guide.id) + '”, a connected guide.'),
                !managed && help('This page retains a customized or earlier template. Its presentation can differ from the standard layout.'),
                !managed && select({ label: 'Existing title appearance', value: titleStyle, options: [{ label: 'Plain', value: 'plain' }, { label: 'Compact image', value: 'image-compact' }, { label: 'Taller image', value: 'image-tall' }, { label: 'Compact solid colour', value: 'solid-compact' }, { label: 'Taller solid colour', value: 'solid-tall' }], onChange: function (value) { update('_bc_title_style', value); } })
            ), true),
            panel('bcgov-clarity-page-address', 'Page address', home ? help(config.siteUrl || 'The site home address.') : el(wp.element.Fragment, {},
                el('div', {}, el('strong', {}, parentChanged ? 'Containing path (before location change)' : 'Containing path'), el('div', { className: 'bc-page-address' }, data.permalink ? data.permalink.prefix : 'Save a draft to confirm the containing path.')),
                el(wp.components.TextControl, { label: 'This page’s name in the address', value: data.slug, placeholder: data.permalink && data.permalink.postName || '', __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, onChange: function (value) { edit({ slug: value }); }, help: 'Aim for 1–4 descriptive words, joined with hyphens. Avoid repeating the containing path.' }),
                el('div', {}, el('strong', {}, parentChanged ? 'Address before location change' : 'Full address'), el('div', { className: 'bc-page-address' }, address || 'Save a draft to confirm the full address.')),
                parentChanged && help('Save the page to confirm its address in the new location.'),
                data.status === 'publish' && addressChanged && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Changing a published address can break existing links. Arrange a redirect before updating.'),
                help('WordPress confirms the address and any uniqueness suffix when the page is saved.')
            ), true),
            panel('bcgov-clarity-page-introduction', 'Short introduction', el(wp.components.TextareaControl, { label: 'Introduction', value: data.excerpt, rows: 4, __nextHasNoMarginBottom: true, help: 'Shown below the title and in navigation cards. You can finish it while drafting.', onChange: function (value) { edit({ excerpt: value }); } }), true),
            family === 'navigation' && !overview && !home && el(NavigationStarter),
            reading,
            media,
            !home && parentIcons && panel('bcgov-clarity-page-icon', 'Page icon (optional)', el(window.bcgovClarityEditorTools.IconPicker, { label: 'Icon in the parent’s listing', value: data.meta._bc_page_icon || 'document', options: options.icons || [], disabled: unavailable, onChange: function (value) { update('_bc_page_icon', value); }, help: 'The default document icon is used if you leave this unchanged.' })),
            !managed && panel('bcgov-clarity-legacy-cards', 'Existing navigation presentation', select({ label: 'Automatic child-page cards', value: data.meta._bc_navigation_cards || 'standard', options: Object.keys(options.styles || {}).map(function (key) { return { value: key, label: options.styles[key] }; }), disabled: unavailable, onChange: function (value) { update('_bc_navigation_cards', value); } })),
            data.canManage && panel('bcgov-clarity-site-menu', 'Site menu (administrator)', select({ label: 'Visibility in the site menu', value: data.meta._bc_menu_visibility || 'branch', options: [{ label: 'Show page and subpages', value: 'branch' }, { label: 'Show page only', value: 'page' }, { label: 'Hide page and subpages', value: 'hidden' }], help: 'Controls menu links. This setting does not restrict access to the page.', onChange: function (value) { update('_bc_menu_visibility', value); } })),
            el(RelatedPages, { id: data.id, meta: data.meta, update: update })
        );
    }
    wp.plugins.registerPlugin('bcgov-clarity-page-settings', { render: PageSettings, icon: 'admin-page' });
})(window.wp);

(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    var Panel = wp.editor.PluginDocumentSettingPanel || wp.editPost.PluginDocumentSettingPanel;
    var explicitPaths = new Set();
    function pageTitle(page, id) {
        return page ? wp.richText.getTextContent(wp.richText.create({ html: String(page.title.rendered || page.title.raw || 'Untitled page') })) : 'Page ' + id + ' (unavailable)';
    }
    function RelatedPages(props) {
        var ids = props.meta._bc_related_pages || [];
        var modal = wp.element.useState(false), open = modal[0], setOpen = modal[1];
        var announcement = wp.element.useState(''), message = announcement[0], setMessage = announcement[1];
        var list = wp.element.useRef(null), addButton = wp.element.useRef(null), focusAfterRemoval = wp.element.useRef(null);
        var data = wp.data.useSelect(function (select) {
            var core = select('core');
            function record(id) { return core.getEntityRecord('postType', 'page', id, { context: 'edit', _fields: 'id,parent,title,status,slug,password' }); }
            function failed(id) { return core.hasResolutionFailed('getEntityRecord', ['postType', 'page', id, { context: 'edit', _fields: 'id,parent,title,status,slug,password' }]); }
            return ids.map(function (id) {
                var page = record(id), current = page ? Number(page.parent || 0) : 0, seen = {}, path = [];
                if (!page) return { page: null, failed: failed(id), path: '' };
                while (current) {
                    if (seen[current]) return { page: page, path: 'Parent page unavailable' };
                    seen[current] = true;
                    var parent = record(current);
                    if (!parent) return { page: page, path: failed(current) ? 'Parent page unavailable' : 'Loading location\u2026' };
                    path.unshift(pageTitle(parent, parent.id)); current = Number(parent.parent || 0);
                }
                return { page: page, path: path.join(' \u203a ') || 'Top-level page' };
            });
        }, [ids.join(',')]);
        wp.element.useEffect(function () {
            if (focusAfterRemoval.current === null) return;
            var row = list.current && list.current.querySelector('[data-related-id="' + focusAfterRemoval.current + '"]');
            var button = row ? row.querySelector('.bc-related-remove') : addButton.current;
            if (button) button.focus();
            focusAfterRemoval.current = null;
        }, [ids.join(',')]);
        function move(index, offset) {
            var next = ids.slice(), other = index + offset;
            if (other < 0 || other >= next.length) return;
            next[index] = ids[other]; next[other] = ids[index]; props.update('_bc_related_pages', next);
            setMessage('Page moved to position ' + (other + 1) + '.');
        }
        function remove(id, index) {
            focusAfterRemoval.current = ids[index + 1] || ids[index - 1] || 0;
            props.update('_bc_related_pages', ids.filter(function (value) { return value !== id; }));
            setMessage('Related page removed.');
        }
        return el(Panel, { name: 'bcgov-clarity-related-pages', title: 'Related pages', className: 'bc-page-sidebar-panel bc-page-related-panel' },
            el(wp.components.Button, { ref: addButton, variant: 'secondary', onClick: function () { setOpen(true); } }, 'Add a related page'),
            open && el(window.bcgovClarityPagePicker, { mode: 'related', id: Number(props.id), selectedIds: ids,
                onClose: function () { setOpen(false); }, onSelect: function (id) {
                    if (id !== Number(props.id) && ids.indexOf(id) === -1) props.update('_bc_related_pages', ids.concat(id));
                    setOpen(false);
                }
            }),
            el('div', { role: 'status', className: 'screen-reader-text' }, message),
            ids.length ? el('ol', { ref: list, className: 'bc-editor-related-list' }, ids.map(function (id, index) {
                var entry = data[index], page = entry.page, title = page ? pageTitle(page, id) : entry.failed ? 'Unavailable page' : 'Loading page\u2026';
                var ambiguous = page && data.some(function (other, otherIndex) { return otherIndex !== index && other.page && other.path === entry.path && pageTitle(other.page, other.page.id) === title; });
                return el('li', { key: id, 'data-related-id': id },
                    el('strong', {}, (index + 1) + '. ' + title),
                    entry.path && el('div', { className: 'bc-related-path' }, entry.path),
                    ambiguous && page.slug && el('div', { className: 'bc-related-path' }, '/' + page.slug + '/'),
                    page && (page.status !== 'publish' || page.password) && el('p', {}, page.password ? 'This page is password protected. Its card is hidden from visitors.' : 'This page is unpublished. Its card is hidden from visitors.'),
                    el('div', { className: 'bc-editor-related-actions' },
                        el(wp.components.Button, { variant: 'tertiary', disabled: index === 0, label: 'Move ' + title + ' up', onClick: function () { move(index, -1); } }, 'Move up'),
                        el(wp.components.Button, { variant: 'tertiary', disabled: index === ids.length - 1, label: 'Move ' + title + ' down', onClick: function () { move(index, 1); } }, 'Move down'),
                        el(wp.components.Button, { className: 'bc-related-remove', variant: 'tertiary', label: 'Remove ' + title, onClick: function () { remove(id, index); } }, 'Remove')
                    )
                );
            })) : null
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
        return blocks.map(function (block) {
            var attributes = block.name === 'bcgov-clarity/child-page-cards' ? { automatic: false, lock: { remove: true } } : {};
            return wp.blocks.cloneBlock(block, attributes, navigationStarterBlocks(block.innerBlocks || []));
        });
    }
    function navigationCardId(editor) {
        return editor.getClientIdsWithDescendants().find(function (id) { return editor.getBlockName(id) === 'bcgov-clarity/child-page-cards'; });
    }
    function NavigationCardsSetup(props) {
        props = props || {};
        var message = wp.element.useState(''), error = message[0], setError = message[1];
        var data = wp.data.useSelect(function (select) {
            var blocks = select('core/block-editor');
            return { id: navigationCardId(blocks), canInsert: blocks.canInsertBlockType('bcgov-clarity/child-page-cards') };
        }, []);
        async function restore() {
            var blocks = wp.data.select('core/block-editor');
            if (navigationCardId(blocks) || !blocks.canInsertBlockType('bcgov-clarity/child-page-cards')) return;
            setError('');
            try {
                await wp.data.dispatch('core/block-editor').insertBlocks(wp.blocks.createBlock('bcgov-clarity/child-page-cards', { lock: { remove: true } }), blocks.getBlockOrder().length);
                if (!navigationCardId(wp.data.select('core/block-editor'))) throw new Error('Insertion was blocked.');
            } catch (failure) {
                setError('Navigation cards could not be restored. Reload the editor and try again.');
            }
        }
        var style = props.style || 'standard';
        return el(Panel, { name: 'bcgov-clarity-navigation-cards', title: 'Navigation cards', className: 'bc-page-sidebar-panel', initialOpen: true }, el('div', { className: 'bc-page-sidebar-fields' },
            props.guide ? el('p', { className: 'bc-page-sidebar-help' }, 'Guide chapters use compact icon rows in reading order.') : el(wp.components.SelectControl, {
                label: 'Child-page links', value: style, options: Object.keys(props.styles || {}).map(function (value) { return { label: props.styles[value], value: value }; }),
                disabled: !!props.unavailable, onChange: props.onChange, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true
            }),
            !props.guide && style === 'icons' && el(wp.components.SelectControl, {
                label: 'Columns on wide screens', value: Number(props.columns) === 2 ? 2 : 3,
                options: [{ label: '2 columns', value: 2 }, { label: '3 columns', value: 3 }], disabled: !!props.unavailable,
                help: 'Cards adapt to the available space and stack on narrow screens.',
                onChange: function (value) { props.onColumnsChange(Number(value)); }, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true
            }),
            !props.guide && el('p', { className: 'bc-page-sidebar-help' }, 'Icon layouts use each child page’s Page icon. Grandchild links stay as text. Plain cards can show each child page’s optional image.'),
            el('p', { className: 'bc-page-sidebar-help' }, data.id ? 'Move the Navigation cards block in the page to place content above or below it.' : 'Restore the Navigation cards block to choose where the generated links appear within the page.'),
            error && el(wp.components.Notice, { status: 'error', isDismissible: false }, error),
            !data.id && !data.canInsert && el('p', { className: 'bc-page-sidebar-help' }, 'Your editing permissions or block locks prevent restoring navigation cards.'),
            !data.id && el(wp.components.Button, { variant: 'secondary', disabled: !data.canInsert, onClick: restore }, 'Restore navigation cards')
        ));
    }
    function invalidNavigationStarter(blocks, allowed) {
        return blocks.some(function (block) {
            return block.isValid === false || block.name === 'core/pattern' || block.name === 'core/missing' || (Array.isArray(allowed) && allowed.indexOf(block.name) === -1) || invalidNavigationStarter(block.innerBlocks || [], allowed);
        });
    }
    function editorIsEmpty(editor) {
        var ids = editor.getBlockOrder();
        return !ids.length || ids.length === 1 && editor.getBlockName(ids[0]) === 'core/paragraph' && !editor.getBlockOrder(ids[0]).length && navigationPageIsEmpty([{ name: 'core/paragraph', attributes: editor.getBlockAttributes(ids[0]) }]);
    }
    function NavigationStarter() {
        var message = wp.element.useState(''), error = message[0], setError = message[1];
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor'), blocks = select('core/block-editor');
            var settings = blocks.getSettings() || {}, order = blocks.getBlockOrder();
            return {
                type: editor.getCurrentPostType(), template: editor.getEditedPostAttribute('template'),
                starter: settings.bcgovClarityNavigationStarter, empty: editorIsEmpty(blocks),
                canInsert: blocks.canInsertBlockType('core/group') && (!order.length || blocks.canRemoveBlock(order[0]))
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
                error && el(wp.components.Notice, { status: 'error', isDismissible: false }, error),
                el(wp.components.Button, { variant: 'secondary', disabled: !data.canInsert, onClick: insertStarter }, 'Insert navigation page starter'),
                !data.canInsert && el('p', { className: 'bc-page-sidebar-help' }, 'The page’s editing permissions or block locks prevent inserting this starter.')
            )
        );
    }

    // Native entity records are immutable; reuse derived paths while their sources match.
    function memoParentPaths() {
        var previous = null, paths = null;
        return function (records) {
            if (!previous || records.length !== previous.length || records.some(function (record, i) { return record !== previous[i]; })) {
                previous = records.slice();
                paths = { slugs: records.map(function (record) { return record.slug; }), names: records.map(function (record) { return pageTitle(record, record.id); }) };
            }
            return paths;
        };
    }
    function PageSettings() {
        var parentPaths = wp.element.useMemo(memoParentPaths, []);
        var slugEdit = wp.element.useState(null), slugEditedId = slugEdit[0], setSlugEditedId = slugEdit[1];
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor'), core = select('core');
            var parentId = Number(editor.getEditedPostAttribute('parent') || 0), parent = null, guide = null, seen = {}, current = parentId, parentRecords = [], contextLoading = false, contextFailed = false;
            for (var depth = 0; current && depth < 20 && !seen[current]; depth++) {
                seen[current] = true;
                var record = core.getEntityRecord('postType', 'page', current);
                if (!record) { contextFailed = !!core.hasResolutionFailed('getEntityRecord', ['postType', 'page', current]); contextLoading = !contextFailed; break; }
                if (!parent) parent = record;
                parentRecords.unshift(record);
                if (!guide && record.meta && record.meta._bc_guide_start) guide = record;
                current = Number(record.parent || 0);
            }
            var paths = parentPaths(parentRecords);
            var mediaId = Number(editor.getEditedPostAttribute('featured_media') || 0);
            return {
                id: window.bcPageWorkflow && window.bcPageWorkflow.page ? window.bcPageWorkflow.page.source_id : editor.getCurrentPostId(),
                type: editor.getCurrentPostType(), template: editor.getEditedPostAttribute('template') || 'default',
                meta: editor.getEditedPostAttribute('meta') || {}, excerpt: editor.getEditedPostAttribute('excerpt') || '',
                slug: editor.getEditedPostAttribute('slug') || '', savedSlug: editor.getCurrentPostAttribute('slug') || '',
                title: editor.getEditedPostAttribute('title') || '', link: editor.getCurrentPostAttribute('link') || '',
                position: editor.getEditedPostAttribute('bcgov_clarity_position') || null, saving: editor.isSavingPost() && !editor.isAutosavingPost(),
                empty: editor.getCurrentPostAttribute('status') === 'auto-draft' && editorIsEmpty(select('core/block-editor')), saveLocked: editor.isPostSavingLocked(),
                parentPath: paths.slugs, parentNames: paths.names, pathReady: current === 0,
                contextLoading: contextLoading, contextFailed: contextFailed, savedParent: Number(editor.getCurrentPostAttribute('parent') || 0), parentId: parentId, parent: parent, guide: guide,
                status: editor.getCurrentPostAttribute('status'), savedGuide: !!(editor.getCurrentPostAttribute('meta') || {})._bc_guide_start,
                mediaId: mediaId, media: mediaId ? core.getMedia(mediaId) : null,
                canManage: core.canUser('update', 'pages', editor.getCurrentPostId())
            };
        }, [parentPaths]);
        var ordering = window.bcgovClarityUsePageOrder({
            enabled: data.type === 'page' && Number(data.id) !== Number((window.bcgovClarityPageSettings || {}).homeId),
            id: Number(data.id), parent: data.parentId, savedParent: data.savedParent, status: data.status, position: data.position, saving: data.saving
        });
        var clean = wp.url && wp.url.cleanForSlug ? wp.url.cleanForSlug : function (value) { return value.trim(); };
        // Keep a new page's suggestion in the native slug field so the first draft saves it.
        var suggestSlug = data.status === 'auto-draft' && slugEditedId !== data.id && !explicitPaths.has(data.id) && (!data.savedSlug || data.savedSlug === 'auto-draft');
        var pageName = suggestSlug ? clean(data.title) : data.slug;
        wp.element.useEffect(function () {
            if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) !== -1 && suggestSlug && data.slug !== pageName) {
                wp.data.dispatch('core/editor').editPost({ slug: pageName });
            }
        }, [data.id, data.type, suggestSlug, data.slug, pageName]);
        wp.element.useEffect(function () {
            if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1) return;
            document.body.classList.add('bc-clarity-page-editor');
            var actions = wp.data.dispatch('core/editor');
            if (actions.removeEditorPanel) {
                ['post-excerpt', 'featured-image', 'discussion-panel'].forEach(function (name) { actions.removeEditorPanel(name); });
            }
            var frame = null;
            var watched = '.editor-post-panel__row, .bc-page-location, .bc-page-order';
            function markDuplicateRows() {
                frame = null;
                var templateLabel = wp.i18n.__('Template options');
                var hasLocation = !!document.querySelector('.bc-page-location'), hasOrder = !!document.querySelector('.bc-page-order');
                document.querySelectorAll('.editor-post-panel__row').forEach(function (row) {
                    var duplicate = !!row.querySelector('.editor-post-url__panel-toggle');
                    var label = row.querySelector('.editor-post-panel__row-label');
                    if (hasLocation && (row.querySelector('.editor-post-parent__panel-toggle') || label && label.textContent.trim() === wp.i18n.__('Parent'))) duplicate = true;
                    if (hasOrder && (row.querySelector('.editor-post-order__panel-toggle') || label && label.textContent.trim() === wp.i18n.__('Order'))) duplicate = true;
                    row.querySelectorAll('button[aria-label]').forEach(function (button) { if (button.getAttribute('aria-label') === templateLabel) duplicate = true; });
                    if (duplicate) row.setAttribute('data-bc-duplicate-setting', 'true');
                    else row.removeAttribute('data-bc-duplicate-setting');
                });
            }
            markDuplicateRows();
            var observer = new MutationObserver(function (records) {
                if (frame !== null) return;
                var relevant = records.some(function (record) {
                    if (record.target.nodeType === 1 && record.target.closest('.editor-post-panel__row')) return true;
                    return Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(function (node) { return node.nodeType === 1 && (node.matches(watched) || node.querySelector(watched)); });
                });
                if (relevant) frame = window.requestAnimationFrame(markDuplicateRows);
            });
            observer.observe(document.body, { childList: true, subtree: true });
            return function () {
                observer.disconnect();
                if (frame !== null) window.cancelAnimationFrame(frame);
                document.body.classList.remove('bc-clarity-page-editor');
                document.querySelectorAll('[data-bc-duplicate-setting]').forEach(function (row) { row.removeAttribute('data-bc-duplicate-setting'); });
            };
        }, [data.type]);
        // Core owns the canvas styles, including updates when page purpose changes.
        var navigationWidth = (window.bcgovClarityPageLayouts || {})[data.template] === 'navigation' && !data.meta._bc_guide_start;
        wp.element.useEffect(function () {
            if (!navigationWidth || (window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1) return;
            var store = wp.data.select('core/editor'), actions = wp.data.dispatch('core/editor');
            var styles = (store.getEditorSettings().styles || []).filter(function (style) { return !style.bcgovClarityNavigationWidth; });
            styles.push({ bcgovClarityNavigationWidth: true, css: 'body { --bc-reading-width: var(--wp--style--global--content-size, 64rem); --bc-component-reading-width: 100%; }' });
            actions.updateEditorSettings({ styles: styles });
            return function () {
                actions.updateEditorSettings({ styles: (store.getEditorSettings().styles || []).filter(function (style) { return !style.bcgovClarityNavigationWidth; }) });
            };
        }, [data.type, navigationWidth]);
        if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1) return null;
        var config = window.bcgovClarityPageSettings || {}, layouts = window.bcgovClarityPageLayouts || {};
        var layout = layouts[data.template] || '', managed = !!layout, overview = !!data.meta._bc_guide_start;
        var standardAssignment = ['default', 'bc-topic-landing'].indexOf(data.template) !== -1;
        var family = standardAssignment ? (overview || data.template === 'bc-topic-landing' ? 'navigation' : 'topic') : 'existing';
        var home = Number(data.id) === Number(config.homeId) && !!config.homeId;
        var chapter = managed && !overview && !!data.guide;
        var nestedHub = managed && family === 'navigation' && !overview && data.parentId && data.parentId !== Number(config.homeId);
        var hubNavigator = managed && nestedHub;
        var mode = data.meta._bc_navigation_panels || 'both';
        var options = window.bcgovClarityNavigationOptions || {}, unavailable = !!window.bcgovClarityNavigationOptions && !options.ready;
        var parentMeta = data.parent && data.parent.meta || {};
        var parentImage = !parentMeta._bc_guide_start && parentMeta._bc_navigation_cards === 'image';
        var titleStyle = data.meta._bc_title_style || 'plain';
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
        var proposedSlug = clean(pageName);
        var parentChanged = data.parentId !== data.savedParent;
        var address = '';
        if (config.pagePath && proposedSlug) {
            if (data.pathReady && data.parentPath.every(Boolean)) {
                address = config.pagePath.replace('%pagename%', data.parentPath.concat(proposedSlug).join('/'));
            }
        } else if (!config.pagePath) {
            address = data.link;
        }
        var addressChanged = !!config.pagePath && (parentChanged || data.slug !== data.savedSlug);
        var purposeOptions = [{ label: 'Topic page', value: 'topic' }, { label: 'Navigation page', value: 'navigation' }];
        if (!standardAssignment) purposeOptions.unshift({ label: 'Keep existing layout', value: 'existing' });
        var reading = null;
        if (!home && !(managed && overview) && (!managed || family === 'topic' || nestedHub || chapter)) {
            reading = panel('bcgov-clarity-reading-navigation', 'Reading navigation', el(wp.element.Fragment, {},
                unavailable && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'The active workflow integration does not support these settings.'),
                !overview && (!managed || family === 'topic') && el(wp.components.ToggleControl, { label: 'Show a contents list for this page', __nextHasNoMarginBottom: true, checked: ['both', 'page'].indexOf(mode) !== -1, disabled: unavailable, onChange: pageIndex }),
                data.contextLoading ? help('Loading section information…') : data.contextFailed ? help('Section information could not be loaded. Reload the editor to try again.') : !chapter && el(wp.components.ToggleControl, { label: 'Show section pages', __nextHasNoMarginBottom: true, checked: hubNavigator ? !!data.meta._bc_hub_section_menu : ['both', 'section'].indexOf(mode) !== -1, disabled: unavailable, onChange: hubNavigator ? function (value) { update('_bc_hub_section_menu', value); } : sectionIndex })
            ));
        }
        var showImage = (home || !managed) && titleStyle.indexOf('image-') === 0 || parentImage;
        var media = showImage && panel('bcgov-clarity-page-image', 'Page image (optional)', el(wp.element.Fragment, {},
            data.media && el('img', { className: 'bc-page-image-preview', src: data.media.source_url, alt: '' }),
            el(wp.blockEditor.MediaUploadCheck, {}, el(wp.blockEditor.MediaUpload, { allowedTypes: ['image'], value: data.mediaId, onSelect: function (image) { edit({ featured_media: image.id }); }, render: function (control) { return el(wp.components.Button, { variant: 'secondary', onClick: control.open }, data.mediaId ? 'Change image' : 'Choose image'); } })),
            !!data.mediaId && el(wp.components.Button, { variant: 'tertiary', onClick: function () { edit({ featured_media: 0 }); } }, 'Remove image')
        ));
        return el(wp.element.Fragment, {},
            panel('bcgov-clarity-page-introduction', 'Short introduction', el(window.bcgovClarityEditorTools.IntroductionControl, { label: 'Introduction', value: data.excerpt, onChange: function (value) { edit({ excerpt: value }); } }), true),
            panel('bcgov-clarity-page-setup', 'Page setup', el(wp.element.Fragment, {},
                home ? el('div', {}, el('strong', {}, 'Page purpose'), el('div', {}, 'Home page')) : el(wp.element.Fragment, {},
                select({ label: 'Page purpose', value: family, options: purposeOptions, onChange: purpose }),
                (family === 'navigation' || !managed && overview) && el(wp.components.ToggleControl, { label: 'This page starts a guide', __nextHasNoMarginBottom: true, checked: overview, onChange: guide }),
                data.savedGuide && !overview && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Saving this change ends the guide sequence. Existing chapter pages and content stay in place.'),
                chapter && el('div', {}, el('strong', {}, 'Guide'), el('div', {}, pageTitle(data.guide, data.guide.id)))
                ),
                home ? el('div', { className: 'bc-page-address' }, config.siteUrl) : el(wp.element.Fragment, {},
                data.type === 'page' && el(window.bcgovClarityPageLocation, { id: Number(data.id), parentId: data.parentId, path: data.contextFailed ? 'Parent page unavailable' : data.pathReady ? data.parentNames.join(' \u203a ') : '', onChange: function (id) {
                    if (id === data.parentId) return;
                    wp.data.dispatch('core/editor').lockPostSaving('bcgov-clarity-page-position');
                    edit({ parent: id, bcgov_clarity_position: null });
                } }),
                data.type === 'page' && el(window.bcgovClarityPageOrderControls, { model: ordering }),
                el(wp.components.TextControl, { label: 'Page path', value: pageName, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, onChange: function (value) { explicitPaths.add(data.id); setSlugEditedId(data.id); edit({ slug: value }); } }),
                address && el('div', { className: 'bc-page-address', 'aria-label': 'Full address' }, address),
                data.status === 'publish' && addressChanged && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Changing this address may require a redirect.')
                ),
                data.canManage && select({ label: 'Visibility in the site menu', value: data.meta._bc_menu_visibility || 'branch', options: [{ label: 'Show page and subpages', value: 'branch' }, { label: 'Show page only', value: 'page' }, { label: 'Hide page and subpages', value: 'hidden' }], onChange: function (value) { update('_bc_menu_visibility', value); } })
            ), true),
            family === 'navigation' && !overview && !home && el(NavigationStarter),
            !home && (family === 'navigation' || !managed) && el(NavigationCardsSetup, { guide: overview, style: data.meta._bc_navigation_cards, columns: data.meta._bc_navigation_columns, styles: options.styles, unavailable: unavailable, onChange: function (value) { update('_bc_navigation_cards', value); }, onColumnsChange: function (value) { update('_bc_navigation_columns', value); } }),
            reading,
            (home || !managed) && panel('bcgov-clarity-title-presentation', 'Page title', select({ label: 'Presentation', value: titleStyle, options: Object.keys(window.bcgovClarityTitleSettings.styles).filter(Boolean).map(function (value) { return { label: window.bcgovClarityTitleSettings.styles[value], value: value }; }), onChange: function (value) { update('_bc_title_style', value); } })),
            media,
            !home && panel('bcgov-clarity-page-icon', 'Page icon (optional)', el(window.bcgovClarityEditorTools.IconPicker, { label: 'Page icon', help: 'Shown beside this page when its parent uses an icon navigation layout, or when this page is a guide chapter. Standard and Plain cards do not show it.', value: data.meta._bc_page_icon || 'document', options: options.icons || [], disabled: unavailable, onChange: function (value) { update('_bc_page_icon', value); } })),
            el(RelatedPages, { id: data.id, meta: data.meta, update: update }),
            window.bcgovClarityPageCreation && el(window.bcgovClarityPageCreation, { data: data, ordering: ordering, markPath: function () { explicitPaths.add(data.id); setSlugEditedId(data.id); } })
        );
    }
    wp.plugins.registerPlugin('bcgov-clarity-page-settings', { render: PageSettings, icon: 'admin-page' });
})(window.wp);

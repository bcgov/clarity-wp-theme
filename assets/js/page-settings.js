(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    var Panel = wp.editor.PluginDocumentSettingPanel || wp.editPost.PluginDocumentSettingPanel;
    var explicitPaths = new Set();
    function pageTitle(page) { return window.bcgovClarityPagePaths.title(page, true); }
    function RelatedPages(props) {
        var ids = props.meta._bc_related_pages || [], limit = (window.bcgovClarityPageSettings || {}).relatedLimit || 3;
        var picker = wp.element.useState(false), picking = picker[0], setPicking = picker[1];
        var manager = wp.element.useState(false), managing = manager[0], setManaging = manager[1];
        var announcement = wp.element.useState(''), message = announcement[0], setMessage = announcement[1];
        var list = wp.element.useRef(null), summary = wp.element.useRef(null), managerButton = wp.element.useRef(null), managerAdd = wp.element.useRef(null), focusAfterRemoval = wp.element.useRef(null);
        var data = wp.data.useSelect(function (select) {
            var core = select('core');
            var targetQuery = { context: 'edit', _fields: 'id,parent,title,status,slug,bcgov_clarity_protected' };
            var ancestorQuery = { context: 'edit', _fields: 'id,parent,title' };
            function record(id, query) { return core.getEntityRecord('postType', 'page', id, query); }
            function failed(id, query) { return core.hasResolutionFailed('getEntityRecord', ['postType', 'page', id, query]); }
            return ids.map(function (id) {
                var page = record(id, targetQuery), current = page ? Number(page.parent || 0) : 0, seen = {}, path = [];
                if (!page) return { page: null, failed: failed(id, targetQuery), path: '' };
                while (current) {
                    if (seen[current]) return { page: page, path: 'Parent page unavailable' };
                    seen[current] = true;
                    var parent = record(current, ancestorQuery);
                    if (!parent) return { page: page, path: failed(current, ancestorQuery) ? 'Parent page unavailable' : 'Loading location\u2026' };
                    path.unshift(pageTitle(parent)); current = Number(parent.parent || 0);
                }
                return { page: page, path: path.join(' \u203a ') || 'Top-level page' };
            });
        }, [ids.join(',')]);
        wp.element.useEffect(function () {
            if (focusAfterRemoval.current === null) return;
            var activeList = managing ? list.current : summary.current;
            var row = activeList && activeList.querySelector('[data-related-id="' + focusAfterRemoval.current + '"]');
            var button = row ? row.querySelector('.bc-related-remove') : managing ? managerAdd.current : managerButton.current;
            if (button) button.focus();
            focusAfterRemoval.current = null;
        }, [ids.join(','), managing]);
        function closeManager() { setManaging(false); }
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
        function entry(index) {
            var value = data[index], page = value.page;
            return { value: value, page: page, title: page ? pageTitle(page) : value.failed ? 'Unavailable page' : 'Loading page\u2026' };
        }
        function editableList() {
            return ids.length ? el('ol', { ref: list, className: 'bc-editor-related-list' }, ids.map(function (id, index) {
                var item = entry(index), value = item.value, page = item.page, title = item.title;
                var ambiguous = page && data.some(function (other, otherIndex) { return otherIndex !== index && other.page && other.path === value.path && pageTitle(other.page) === title; });
                return el('li', { key: id, 'data-related-id': id },
                    el('div', { className: 'bc-related-copy' },
                        el('strong', {}, (index + 1) + '. ' + title),
                        value.path && el('div', { className: 'bc-related-path' }, value.path),
                        ambiguous && page.slug && el('div', { className: 'bc-related-path' }, '/' + page.slug + '/'),
                        page && (page.status !== 'publish' || page.bcgov_clarity_protected) && el('p', {}, page.bcgov_clarity_protected ? 'Password protected: hidden from visitors.' : 'Unpublished: hidden from visitors.')
                    ),
                    el('div', { className: 'bc-editor-related-actions' },
                        el(wp.components.Button, { variant: 'tertiary', disabled: index === 0, label: 'Move up: ' + title, onClick: function () { move(index, -1); } }, 'Move up'),
                        el(wp.components.Button, { variant: 'tertiary', disabled: index === ids.length - 1, label: 'Move down: ' + title, onClick: function () { move(index, 1); } }, 'Move down'),
                        el(wp.components.Button, { className: 'bc-related-remove', variant: 'tertiary', label: 'Remove link: ' + title, onClick: function () { remove(id, index); } }, 'Remove link')
                    )
                );
            })) : el('p', {}, 'No related pages selected.');
        }
        function status() { return el('div', { role: 'status', className: 'screen-reader-text' }, message); }
        var hidden = data.filter(function (value) { return value.page && (value.page.status !== 'publish' || value.page.bcgov_clarity_protected); }).length;
        return el(Panel, { name: 'bcgov-clarity-related-pages', title: 'Related pages' + (ids.length ? ' (' + ids.length + ')' : ''), className: 'bc-page-sidebar-panel bc-page-related-panel' },
            !managing && status(),
            !ids.length ? el('p', {}, 'No related pages selected.') : el('ol', { ref: summary, className: 'bc-related-preview' }, ids.map(function (id, index) {
                var item = entry(index);
                return el('li', { key: id, 'data-related-id': id }, el('div', { className: 'bc-related-summary-row' }, el('span', {}, item.title),
                    el(wp.components.Button, { icon: 'no-alt', label: 'Remove link: ' + item.title, className: 'bc-related-remove', size: 'small', variant: 'tertiary', onClick: function () { remove(id, index); } })
                ),
                    item.page && (item.page.status !== 'publish' || item.page.bcgov_clarity_protected) && el('span', { className: 'bc-related-path' }, ' — Hidden from visitors')
                );
            })),
            ids.length > limit && el('p', { className: 'bc-page-sidebar-help' }, 'Existing links have been kept. Remove links until fewer than ' + limit + ' remain before adding another.'),
            hidden > 0 && el('p', { className: 'bc-page-sidebar-help' }, hidden + ' selected ' + (hidden === 1 ? 'page is' : 'pages are') + ' hidden from visitors.'),
            el(wp.components.Button, { ref: managerButton, variant: 'secondary', onClick: function () { setManaging(true); } }, 'Manage related pages'),
            managing && el(wp.components.Modal, { title: 'Manage related pages', className: 'bc-related-manager', onRequestClose: function (event) { if (event && !picking) closeManager(); } },
                el('p', { className: 'bc-page-sidebar-help' }, 'Move or remove links. Save the page to keep these changes.'),
                el(wp.components.Button, { ref: managerAdd, variant: 'secondary', disabled: ids.length >= limit, onClick: function () { setPicking(true); } }, 'Add a related page'),
                ids.length >= limit && el('p', { className: 'bc-page-sidebar-help' }, 'Remove a link before adding another.'),
                status(), editableList(),
                el('div', { className: 'bc-related-manager-actions' }, el(wp.components.Button, { variant: 'primary', onClick: closeManager }, 'Done'))
            ),
            picking && el(window.bcgovClarityPagePicker, { mode: 'related', id: Number(props.id), selectedIds: ids,
                onClose: function (event) { if (event) setPicking(false); }, onSelect: function (id) {
                    if (ids.length < limit && id !== Number(props.id) && ids.indexOf(id) === -1) { props.update('_bc_related_pages', ids.concat(id)); setMessage('Related page added.'); }
                    setPicking(false);
                }
            })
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
        return editor.getBlocksByName('bcgov-clarity/child-page-cards')[0];
    }
    function reusePageView(event) {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        var link = event.target.closest && event.target.closest('a[href]'), editor = wp.data.select('core/editor');
        if (!link || !editor || !editor.getCurrentPostId()) return;
        var saved = editor.getCurrentPostAttribute('link');
        if (!saved) return;
        var destination = new URL(link.href, window.location.href), current = new URL(saved, window.location.href);
        destination.hash = ''; current.hash = '';
        if (destination.origin !== window.location.origin || destination.href !== current.href) return;
        // Match WordPress's native preview target so repeated views reuse that tab.
        link.target = 'wp-preview-' + editor.getCurrentPostId();
        link.rel = link.rel.split(/\s+/).filter(function (value) { return value && value !== 'noopener' && value !== 'noreferrer'; }).join(' ');
    }
    async function ensureNavigationCards() {
        var blocks = wp.data.select('core/block-editor'), existing = navigationCardId(blocks);
        if (existing) return existing;
        if (!blocks.canInsertBlockType('bcgov-clarity/child-page-cards')) throw new Error('Your editing permissions or block locks prevent adding navigation cards.');
        await wp.data.dispatch('core/block-editor').insertBlocks(wp.blocks.createBlock('bcgov-clarity/child-page-cards', { lock: { remove: true } }), 0, undefined, false);
        var id = navigationCardId(wp.data.select('core/block-editor'));
        if (!id) throw new Error('Navigation cards could not be added. Check the page’s block locks.');
        return id;
    }
    async function removeNavigationCards() {
        var blocks = wp.data.select('core/block-editor'), actions = wp.data.dispatch('core/block-editor');
        var ids = blocks.getBlocksByName('bcgov-clarity/child-page-cards');
        for (var id of ids) {
            var block = blocks.getBlock(id);
            if (!block) continue;
            if (blocks.getTemplateLock(blocks.getBlockRootClientId(id)) || blocks.getBlockEditingMode(id) !== 'default') continue;
            var lock = block.attributes.lock || {};
            actions.updateBlockAttributes(id, { lock: Object.assign({}, lock, { remove: false }) });
            if (blocks.canRemoveBlock(id)) await actions.removeBlocks([id], false);
            else actions.updateBlockAttributes(id, { lock: lock });
        }
        if (ids.some(function (id) { return !!blocks.getBlock(id); })) throw new Error('The template’s block locks prevent removing navigation cards.');
    }
    function usesPageIcons(style) {
        return ['icons', 'rows', 'short', 'directory'].includes(style);
    }
    function navigationCardPreview(props) {
        var style = props.style, isRow = style === 'rows' || style === 'directory';
        var columns = isRow ? 1 : style === 'image' || style === 'short' ? 3 : style === 'icons' ? (Number(props.columns) === 2 ? 2 : 3) : 2;
        var descriptions = { standard: 'Pale-blue cards with text links.', plain: 'Cards without images.', image: 'Short images; three columns on wide screens.', icons: 'Page icons beside summaries.', rows: 'Stacked links with page icons.', short: 'Show up to 4 links. For longer lists, show 3 and a button to reveal the rest.', directory: 'Show all links beside each topic on wide screens.' };
        var icon = (window.bcgovClarityIconOptions || []).find(function (item) { return item.value === 'document'; });
        return el('figure', { className: 'bc-card-layout-preview' },
            el('figcaption', {}, 'Layout preview'),
            el('div', { className: 'bc-card-layout-art bc-card-layout-art--' + style, role: 'img', 'aria-label': props.label + '. ' + (descriptions[style] || '') + ' Example content.', style: { '--bc-preview-columns': columns } },
                Array.from({ length: isRow ? 2 : columns }, function (_, index) {
                    return el('div', { key: index, className: 'bc-card-preview-item', 'aria-hidden': true },
                        style === 'image' && el('div', { className: 'bc-card-preview-image' }, el('svg', { viewBox: '0 0 80 28', 'aria-hidden': true }, el('circle', { cx: 58, cy: 8, r: 4, fill: 'currentColor' }), el('path', { d: 'M8 26L27 7L43 23L53 14L69 26Z', fill: 'currentColor' }))),
                        el('div', { className: 'bc-card-preview-summary' },
                            usesPageIcons(style) && el(window.bcgovClarityEditorTools.IconGraphic, { icon: icon, size: 20 }),
                            el('div', { className: 'bc-card-preview-copy' }, el('strong', {}, 'Page'), el('span', { className: 'bc-card-preview-line' }), el('span', { className: 'bc-card-preview-line bc-card-preview-line--short' }))
                        ),
                        style !== 'rows' && el('div', { className: 'bc-card-preview-links' }, style === 'directory' || style === 'short' ? 'Links' : 'Link →')
                    );
                })
            ),
            el('p', { className: 'bc-page-sidebar-help' }, descriptions[style] || '')
        );
    }
    function navigationCardFields(props) {
        var style = props.style || 'standard', options = [];
        Object.keys(props.styles || {}).forEach(function (value) {
            if (value === 'icons') {
                [2, 3].forEach(function (columns) { options.push({ label: props.styles[value] + ' (' + columns + ' columns)', value: 'icons-' + columns }); });
            } else options.push({ label: props.styles[value], value: value });
        });
        return el(wp.element.Fragment, {},
            props.guide ? el('p', { className: 'bc-page-sidebar-help' }, 'Guide chapters use compact icon rows in reading order.') : el(wp.components.SelectControl, {
                label: 'Card layout', value: style === 'icons' ? 'icons-' + (Number(props.columns) === 2 ? 2 : 3) : style, options: options,
                help: props.hidePreview ? 'Column counts apply on wide screens. Cards stack on narrow screens.' : undefined, disabled: !!props.unavailable,
                onChange: function (value) { var icon = /^icons-([23])$/.exec(value); props.onChange(icon ? 'icons' : value, icon ? Number(icon[1]) : undefined); },
                __next40pxDefaultSize: true, __nextHasNoMarginBottom: true
            }),
            props.actions,
            !props.guide && !props.hidePreview && navigationCardPreview({ style: style, columns: props.columns, label: (props.styles || {})[style] || style }),
            el('p', { className: 'bc-page-sidebar-help' }, 'Child pages supply the titles' + (style === 'image' ? ', introductions and images.' : props.guide || usesPageIcons(style) ? ', introductions and icons.' : ' and introductions.'))
        );
    }
    function updateNavigationCardLayout(style, columns) {
        var meta = Object.assign({}, wp.data.select('core/editor').getEditedPostAttribute('meta'), { _bc_navigation_cards: style });
        if (columns) meta._bc_navigation_columns = columns;
        wp.data.dispatch('core/editor').editPost({ meta: meta });
    }
    function NavigationCardsSetup(props) {
        props = props || {};
        var message = wp.element.useState(''), error = message[0], setError = message[1];
        var canInsert = wp.data.useSelect(function (select) {
            return !props.hasCards && select('core/block-editor').canInsertBlockType('bcgov-clarity/child-page-cards');
        }, [props.hasCards]);
        async function addCards() {
            var blocks = wp.data.select('core/block-editor');
            if (navigationCardId(blocks) || !blocks.canInsertBlockType('bcgov-clarity/child-page-cards')) return;
            setError('');
            try {
                await ensureNavigationCards();
                wp.data.dispatch('core/notices').createSuccessNotice('Navigation cards added.', { type: 'snackbar' });
            } catch (failure) { setError(failure.message); }
        }
        var actions = el(wp.element.Fragment, {},
            error && el(wp.components.Notice, { status: 'error', isDismissible: false }, error),
            !props.hasCards && !canInsert && el('p', { className: 'bc-page-sidebar-help' }, 'Your editing permissions or block locks prevent adding navigation cards.'),
            !props.hasCards && el(wp.components.Button, { variant: 'secondary', disabled: !canInsert, onClick: addCards }, 'Add navigation cards'),
            props.offerStarter && el(NavigationStarter),
            props.onRemove && el(wp.components.Button, { variant: 'secondary', isDestructive: true, onClick: props.onRemove }, 'Remove navigation cards')
        );
        return navigationCardFields(Object.assign({}, props, { actions: actions }));
    }
    function NavigationCardInspector(props) {
        var values = wp.data.useSelect(function (select) {
            var editor = select('core/editor'), id = props.context && props.context.postId;
            if (!editor || Number(editor.getCurrentPostId()) !== Number(id)) return null;
            var type = editor.getCurrentPostType();
            if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(type) === -1) return null;
            return editor.getEditedPostAttribute('meta') || {};
        }, [props.context && props.context.postId]);
        if (!values || values._bc_guide_start) return null;
        var options = window.bcgovClarityNavigationOptions || {};
        return el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Navigation cards', initialOpen: true }, el('div', { className: 'bc-page-sidebar-fields' }, navigationCardFields({
            style: values._bc_navigation_cards, columns: values._bc_navigation_columns, guide: !!values._bc_guide_start,
            styles: options.styles, unavailable: !!window.bcgovClarityNavigationOptions && !options.ready,
            onChange: updateNavigationCardLayout
        }))));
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
        return el(wp.element.Fragment, {},
            error && el(wp.components.Notice, { status: 'error', isDismissible: false }, error),
            el(wp.components.Button, { variant: 'secondary', disabled: !data.canInsert, onClick: insertStarter }, 'Insert navigation page starter'),
            !data.canInsert && el('p', { className: 'bc-page-sidebar-help' }, 'The page’s editing permissions or block locks prevent inserting this starter.')
        );
    }

    // Keep the native term trees, filters and capability checks. Only these two
    // page taxonomies move into the shared panel. Other plugins keep their panels.
    var audienceTaxonomies = ['bc_audience', 'bc_applicability'];
    function groupAudience(type) {
        return type === 'page' && !!wp.editor.PostTaxonomies && !!wp.data.dispatch('core/editor').removeEditorPanel;
    }
    function AudienceSettings() {
        var links = wp.data.useSelect(function (select) { return (select('core/editor').getCurrentPost() || {})._links; }, []);
        if (!links || !audienceTaxonomies.some(function (slug) { return links['wp:action-assign-' + slug]; })) return null;
        function field(control, taxonomy) {
            if (audienceTaxonomies.indexOf(taxonomy.slug) === -1 || !links['wp:action-assign-' + taxonomy.rest_base]) return null;
            return el('div', { className: 'bc-audience-field' }, el('strong', {}, taxonomy.labels.menu_name), control);
        }
        return el(Panel, { name: 'bcgov-clarity-audience', title: 'Audience and applicability', className: 'bc-page-sidebar-panel' },
            el('div', { className: 'bc-page-sidebar-fields' }, el(wp.editor.PostTaxonomies, { taxonomyWrapper: field }))
        );
    }

    function pageAddress(data, pattern, proposedSlug, changed, clean) {
        // A draft link can be a temporary ID URL. For published pages the link
        // returned by WordPress takes precedence over a locally assembled path.
        var saved = !changed && data.link && (data.status === 'publish' || data.status === 'private');
        var preview = pattern && window.bcgovClarityPagePaths.address(pattern, data.pathReady && data.parentPath, proposedSlug);
        var address = saved || !pattern ? data.link : preview;
        if (!address) return null;
        var differences = [];
        if (data.type === 'page' && address === preview) {
            data.parentPath.forEach(function (segment, index) {
                var name = data.parentNames[index];
                if (clean(name) !== segment) differences.push(el('li', { key: index }, name, ' uses ', el('strong', {}, segment)));
            });
        }
        return el('div', {},
            el('strong', {}, saved ? 'Saved address' : pattern ? 'Address preview' : 'Page address'),
            el('div', { className: 'bc-page-address' }, address),
            differences.length > 0 && el('details', { className: 'bc-parent-paths' },
                el('summary', {}, 'Why the address looks different'),
                el('p', {}, 'Renaming a parent page keeps its saved path.'),
                el('ul', {}, differences)
            )
        );
    }

    // Keep WordPress-specific markup in one place. Never hide controls by a
    // translated label alone outside the document summary or template panel.
    function watchNativePageSettings(type) {
        var page = type === 'page';
        var row = '.editor-post-panel__row';
        var field = '.dataforms-layouts-panel__field-dropdown-anchor';
        var panel = '.editor-sidebar__panel [role="tabpanel"] > .components-panel__body';
        var title = '.components-panel__body-title';
        var candidates = '.editor-sidebar__panel ' + row + ', .editor-post-summary ' + field + ', ' + panel + ' > ' + title;
        var marked = new Set(), frame = null;

        function scan() {
            frame = null;
            var next = new Set();
            var translate = wp.i18n.__;
            var labels = [translate('Slug')];
            if (page) labels.push(translate('Parent'), translate('Order'), translate('Template'));
            var templateOptions = translate('Template options');
            var parts = translate('Template: %s').split(/%(?:1\$)?s/);
            document.querySelectorAll(candidates).forEach(function (node) {
                if (node.closest('.bc-page-sidebar-panel, .block-editor-block-inspector')) return;
                if (node.matches(title)) {
                    if (!page) return;
                    var text = node.textContent.trim();
                    if (text === translate('Template') || (parts.length === 2 && text.startsWith(parts[0]) && text.endsWith(parts[1]))) {
                        next.add(node.parentElement);
                    }
                    return;
                }
                if (node.matches(row)) {
                    if (node.querySelector('.editor-post-url__panel-toggle') ||
                        (page && node.querySelector('.editor-post-parent__panel-toggle, .editor-post-order__panel-toggle')) ||
                        (page && Array.from(node.querySelectorAll('button[aria-label]')).some(function (button) {
                            return button.getAttribute('aria-label') === templateOptions;
                        }))) {
                        next.add(node);
                        return;
                    }
                    if (!node.closest('.editor-post-summary')) return;
                }
                var label = node.querySelector(node.matches(row) ? '.editor-post-panel__row-label' : '.dataforms-layouts-panel__field-label');
                if (label && labels.indexOf(label.textContent.trim()) !== -1) next.add(node);
            });
            marked.forEach(function (node) {
                if (!next.has(node)) node.removeAttribute('data-bc-duplicate-setting');
            });
            next.forEach(function (node) {
                if (!marked.has(node)) node.setAttribute('data-bc-duplicate-setting', 'true');
            });
            marked = next;
        }

        function affectsSettings(record) {
            var target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
            if (target && target.closest(candidates)) return true;
            // Removed nodes no longer match selectors that include their ancestors.
            if (record.removedNodes.length && target && target.closest('.editor-sidebar__panel')) return true;
            return Array.from(record.addedNodes).some(function (node) {
                return node.nodeType === 1 && (node.matches(candidates) || node.querySelector(candidates));
            });
        }
        scan();
        var observer = new MutationObserver(function (records) {
            if (frame === null && (records.some(affectsSettings) || Array.from(marked).some(function (node) { return !node.isConnected; }))) {
                frame = window.requestAnimationFrame(scan);
            }
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributeFilter: ['aria-label'] });
        return function () {
            observer.disconnect();
            if (frame !== null) window.cancelAnimationFrame(frame);
            marked.forEach(function (node) { node.removeAttribute('data-bc-duplicate-setting'); });
        };
    }

    function PageSettings() {
        var resolveParent = wp.element.useMemo(function () { return window.bcgovClarityPagePaths.parentResolver(true); }, []);
        var slugEdit = wp.element.useState(null), slugEditedId = slugEdit[0], setSlugEditedId = slugEdit[1];
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor'), core = select('core');
            var parentId = Number(editor.getEditedPostAttribute('parent') || 0);
            var context = resolveParent(core, parentId);
            var mediaId = Number(editor.getEditedPostAttribute('featured_media') || 0);
            return {
                id: window.bcPageWorkflow && window.bcPageWorkflow.page ? window.bcPageWorkflow.page.source_id : editor.getCurrentPostId(),
                type: editor.getCurrentPostType(), template: editor.getEditedPostAttribute('template') || 'default',
                meta: editor.getEditedPostAttribute('meta') || {}, excerpt: editor.getEditedPostAttribute('excerpt') || '',
                slug: editor.getEditedPostAttribute('slug') || '', savedSlug: editor.getCurrentPostAttribute('slug') || '',
                title: editor.getEditedPostAttribute('title') || '', link: editor.getCurrentPostAttribute('link') || '',
                position: editor.getEditedPostAttribute('bcgov_clarity_position') || null, saving: editor.isSavingPost() && !editor.isAutosavingPost(),
                hasNavigationCards: !!navigationCardId(select('core/block-editor')),
                empty: editor.getCurrentPostAttribute('status') === 'auto-draft' && editorIsEmpty(select('core/block-editor')), saveLocked: editor.isPostSavingLocked(),
                parentPath: context.path, parentNames: context.names, pathReady: context.ready,
                contextLoading: context.loading, contextFailed: context.failed, savedParent: Number(editor.getCurrentPostAttribute('parent') || 0), parentId: parentId, parent: context.parent, guide: context.guide,
                status: editor.getCurrentPostAttribute('status'), savedGuide: !!(editor.getCurrentPostAttribute('meta') || {})._bc_guide_start,
                mediaId: mediaId, media: mediaId ? core.getMedia(mediaId) : null,
                canManage: core.canUser('update', 'pages', editor.getCurrentPostId())
            };
        }, [resolveParent]);
        wp.element.useEffect(function () {
            if ((window.bcgovClarityPageEditorTypes || ['page']).indexOf(data.type) === -1) return;
            document.addEventListener('click', reusePageView, true);
            return function () { document.removeEventListener('click', reusePageView, true); };
        }, [data.type]);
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
                if (groupAudience(data.type)) {
                    audienceTaxonomies.forEach(function (slug) { actions.removeEditorPanel('taxonomy-panel-' + slug); });
                }
                ['post-excerpt', 'featured-image', 'discussion-panel'].forEach(function (name) { actions.removeEditorPanel(name); });
            }
            var stopWatching = watchNativePageSettings(data.type);
            return function () {
                stopWatching();
                document.body.classList.remove('bc-clarity-page-editor');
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
        var navigation = managed && !home && family === 'navigation' && !overview && !chapter;
        var hubNavigator = navigation && data.parentId > 0 && data.parentId !== Number(config.homeId);
        var mode = data.meta._bc_navigation_panels || 'both';
        var options = window.bcgovClarityNavigationOptions || {}, unavailable = !!window.bcgovClarityNavigationOptions && !options.ready;
        var parentImage = window.bcgovClarityEditorTools.pageUsesCardImages(data.parent);
        var relevantIcon = !!data.guide || window.bcgovClarityEditorTools.pageUsesCardIcons(data.parent);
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
        function removeCards() {
            removeNavigationCards().catch(function (failure) { wp.data.dispatch('core/notices').createErrorNotice(failure.message, { type: 'snackbar' }); });
        }
        function purpose(value) {
            if (value === 'existing') return;
            var next = Object.assign({}, data.meta);
            if (value === 'topic') next._bc_guide_start = false;
            edit({ template: value === 'navigation' ? 'bc-topic-landing' : '', meta: next });
            if (value === 'navigation') ensureNavigationCards().catch(function (failure) { wp.data.dispatch('core/notices').createErrorNotice(failure.message, { type: 'snackbar' }); });
            if (value === 'topic') removeCards();
        }
        function guide(value) {
            var next = Object.assign({}, data.meta); next._bc_guide_start = value;
            var values = { meta: next };
            if (standardAssignment) values.template = 'bc-topic-landing';
            edit(values);
            if (value) ensureNavigationCards().catch(function (failure) { wp.data.dispatch('core/notices').createErrorNotice(failure.message, { type: 'snackbar' }); });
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
        var addressChanged = !!config.pagePath && (parentChanged || data.slug !== data.savedSlug);
        var purposeOptions = [{ label: 'Topic page', value: 'topic' }, { label: 'Navigation page', value: 'navigation' }];
        if (!standardAssignment) purposeOptions.unshift({ label: 'Keep existing layout', value: 'existing' });
        var reading = null;
        var showReading = !home && !(managed && overview) && (!managed || family === 'topic' || hubNavigator || chapter);
        if (showReading || navigation || data.canManage) {
            reading = panel('bcgov-clarity-reading-navigation', 'Page navigation', el(wp.element.Fragment, {},
                navigation && !hubNavigator && help('Top-level navigation pages use cards only. Choose a parent other than Home to show section navigation.'),
                unavailable && showReading && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'The active workflow integration does not support these settings.'),
                showReading && !overview && (!managed || family === 'topic') && el(wp.components.ToggleControl, { label: 'Show On this page', help: 'Appears when the page has at least two Heading 2 sections.', __nextHasNoMarginBottom: true, checked: ['both', 'page'].indexOf(mode) !== -1, disabled: unavailable, onChange: pageIndex }),
                showReading && (data.contextLoading ? help('Loading section information…') : data.contextFailed ? help('Section information could not be loaded. Reload the editor to try again.') : !chapter && el(wp.components.ToggleControl, { label: 'Show section navigation', help: hubNavigator ? 'The menu appears when it adds links beyond the breadcrumbs and cards.' : undefined, __nextHasNoMarginBottom: true, checked: hubNavigator ? !!data.meta._bc_hub_section_menu : ['both', 'section'].indexOf(mode) !== -1, disabled: unavailable, onChange: hubNavigator ? function (value) { update('_bc_hub_section_menu', value); } : sectionIndex })),
                data.canManage && select({ label: 'Site menu', help: 'This changes the site menu only. Pages stay published and accessible through other links.', value: data.meta._bc_menu_visibility || 'branch', options: [{ label: 'Show page and subpages', value: 'branch' }, { label: 'Show page only', value: 'page' }, { label: 'Hide page and subpages', value: 'hidden' }], onChange: function (value) { update('_bc_menu_visibility', value); } })
            ), hubNavigator);
        }
        var media = el('div', { className: 'bc-page-sidebar-fields' },
            data.media && el('img', { className: 'bc-page-image-preview', src: data.media.source_url, alt: '' }),
            el(wp.blockEditor.MediaUploadCheck, {}, el(wp.blockEditor.MediaUpload, { allowedTypes: ['image'], value: data.mediaId, onSelect: function (image) { edit({ featured_media: image.id }); }, render: function (control) { return el(wp.components.Button, { variant: 'secondary', onClick: control.open }, data.mediaId ? 'Change image' : 'Choose image'); } })),
            !!data.mediaId && el(wp.components.Button, { variant: 'tertiary', onClick: function () { edit({ featured_media: 0 }); } }, 'Remove image'),
            help(parentImage ? 'The parent page uses this image on its card.' : 'Optional for image cards or a title with an image.')
        );
        var icon = !home && el(window.bcgovClarityEditorTools.PageIconPicker, {
            sidebar: true, help: relevantIcon ? 'Shown in the parent’s icon cards or guide.' : 'Saved for icon cards and guides.',
            value: data.meta._bc_page_icon || 'document', options: options.icons || [], disabled: unavailable,
            onChange: function (value) { update('_bc_page_icon', value); }
        });
        var cards = !home && !overview && (family === 'navigation' || family === 'existing' || data.hasNavigationCards);
        return el(wp.element.Fragment, {},
            panel('bcgov-clarity-page-introduction', 'Short introduction', el(window.bcgovClarityEditorTools.IntroductionControl, { label: 'Introduction', hideLabelFromVision: true, value: data.excerpt, onChange: function (value) { edit({ excerpt: value }); } }), true),
            panel('bcgov-clarity-page-setup', 'Page setup', home ? el(wp.element.Fragment, {},
                el('strong', {}, 'Home page'), el('div', { className: 'bc-page-address' }, config.siteUrl)
            ) : el(wp.element.Fragment, {},
                select({ label: 'Page type', value: family, options: purposeOptions, onChange: purpose }),
                (family === 'navigation' || !managed && overview) && el(wp.components.ToggleControl, { label: 'This page starts a guide', __nextHasNoMarginBottom: true, checked: overview, onChange: guide }),
                data.savedGuide && !overview && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Saving this change ends the guide sequence. Existing chapter pages and content stay in place.'),
                chapter && el('div', {}, el('strong', {}, 'Guide'), el('div', {}, pageTitle(data.guide))),
                cards && el(NavigationCardsSetup, {
                    hasCards: data.hasNavigationCards, style: data.meta._bc_navigation_cards, columns: data.meta._bc_navigation_columns,
                    styles: options.styles, unavailable: unavailable, onChange: updateNavigationCardLayout,
                    offerStarter: family === 'navigation' && !data.hasNavigationCards,
                    onRemove: family === 'topic' && data.hasNavigationCards ? removeCards : null
                })
            ), true),
            panel('bcgov-clarity-page-image', home ? 'Page image (optional)' : 'Page icon and image', el(wp.element.Fragment, {},
                parentImage ? media : icon, parentImage ? icon : media
            )),
            !home && panel('bcgov-clarity-location', 'Location and path', el(wp.element.Fragment, {},
                data.type === 'page' && el(window.bcgovClarityPageLocation, { id: Number(data.id), parentId: data.parentId, path: data.contextFailed ? 'Parent page unavailable' : data.pathReady ? data.parentNames.join(' \u203a ') : '', onChange: function (id) {
                    if (id === data.parentId) return;
                    wp.data.dispatch('core/editor').lockPostSaving('bcgov-clarity-page-position');
                    edit({ parent: id, bcgov_clarity_position: null });
                } }),
                data.type === 'page' && el(window.bcgovClarityPageOrderControls, { model: ordering }),
                pageAddress(data, config.pagePath, proposedSlug, addressChanged, clean),
                el('details', { className: 'bc-page-address-settings' }, el('summary', {}, 'Change address'),
                    el(wp.components.TextControl, { label: 'Page path', value: pageName, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, onChange: function (value) { explicitPaths.add(data.id); setSlugEditedId(data.id); edit({ slug: value }); } })
                ),
                data.status === 'publish' && addressChanged && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Changing this address may require a redirect.')
            )),
            reading,
            (home || !managed) && panel('bcgov-clarity-title-presentation', 'Page title', select({ label: 'Presentation', value: titleStyle, options: Object.keys(window.bcgovClarityTitleSettings.styles).filter(Boolean).map(function (value) { return { label: window.bcgovClarityTitleSettings.styles[value], value: value }; }), onChange: function (value) { update('_bc_title_style', value); } })),
            groupAudience(data.type) && el(AudienceSettings),
            el(RelatedPages, { id: data.id, meta: data.meta, update: update }),
            window.bcgovClarityPageCreation && el(window.bcgovClarityPageCreation, { data: data, ordering: ordering, markPath: function () { explicitPaths.add(data.id); setSlugEditedId(data.id); } })
        );
    }
    window.bcgovClarityNavigationCardFields = navigationCardFields;
    window.bcgovClarityEnsureNavigationCards = ensureNavigationCards;
    window.bcgovClarityNavigationCardPreview = navigationCardPreview;
    window.bcgovClarityNavigationCardInspector = NavigationCardInspector;
    wp.plugins.registerPlugin('bcgov-clarity-page-settings', { render: PageSettings, icon: 'admin-page' });
})(window.wp);

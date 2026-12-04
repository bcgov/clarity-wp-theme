(function (wp) {
    'use strict';
    var el = wp.element.createElement, __ = wp.i18n.__;
    var store = 'core/block-editor';
    function headingLevel(value, maxLevel) { return [2, 3, 4, 5, 6].indexOf(Number(value)) !== -1 && Number(value) <= (maxLevel || 6) ? Number(value) : 3; }
    function HeadingLevelControl(props) {
        return el(wp.components.SelectControl, {
            label: __('Heading level', 'bcgov-clarity'), value: headingLevel(props.value, props.maxLevel),
            options: [2, 3, 4, 5, 6].filter(function (level) { return level <= (props.maxLevel || 6); }).map(function (level) { return { label: 'H' + level, value: level }; }),
            __next40pxDefaultSize: true, __nextHasNoMarginBottom: true,
            onChange: function (value) { props.onChange(headingLevel(value, props.maxLevel)); }
        });
    }
    function HeadingControls(props) {
        return el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: __('Heading', 'bcgov-clarity') }, el(HeadingLevelControl, props)));
    }
    function noticeIcon(classes) {
        var names = String(classes || '').split(/\s+/);
        if (names.indexOf('bc-notice') === -1) return '';
        var types = { 'bc-notice-error': 'error', 'bc-notice-success': 'check', 'bc-notice-warning': 'warning' };
        for (var name in types) { if (names.indexOf(name) !== -1) return types[name]; }
        return 'info';
    }
    function iconSearchText(value) {
        var text = String(value || '').toLowerCase();
        if (text.normalize) text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return text.replace(/[-_/,]+/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function IconGraphic(props) {
        var icon = props.icon;
        if (!icon || !icon.paths) return null;
        return el('svg', { viewBox: icon.viewBox || '0 0 24 24', width: props.size || 32, height: props.size || 32, fill: icon.fill || 'none', stroke: icon.stroke || 'currentColor', overflow: 'visible', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false', 'data-fa-icon': icon.name, dangerouslySetInnerHTML: { __html: icon.paths } });
    }
    function IconPicker(props) {
        var state = wp.element.useState(''), search = state[0], setSearch = state[1];
        var host = wp.element.useRef(null);
        // Older core pickers expose aria-owns; also supply the ARIA 1.2 controls link.
        wp.element.useEffect(function () {
            var injected = null;
            function syncControls() {
                var input = host.current && host.current.querySelector('[role="combobox"]');
                if (!input) { return; }
                var owned = input.getAttribute('aria-owns'), controls = input.getAttribute('aria-controls');
                if (owned && (!controls || controls === injected)) {
                    if (controls !== owned) { input.setAttribute('aria-controls', owned); }
                    injected = owned;
                } else if (!owned && injected && controls === injected) {
                    input.removeAttribute('aria-controls'); injected = null;
                }
            }
            var observer = new MutationObserver(syncControls);
            observer.observe(host.current, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-owns', 'aria-expanded'] });
            syncControls(); return function () { observer.disconnect(); };
        }, []);
        var indexed = wp.element.useMemo(function () {
            return (props.options || []).map(function (option) { return { option: option, words: iconSearchText([option.label, option.value, option.name, option.group, option.keywords].join(' ')).split(' ') }; });
        }, [props.options]);
        var terms = iconSearchText(search).split(' ').filter(Boolean);
        var options = indexed.filter(function (entry) {
            var words = entry.words;
            return terms.every(function (term) {
                // Keep IT, sign in, in person and go to from matching word fragments.
                var whole = term === 'it' || term === 'in' || term === 'to';
                return words.some(function (word) { return whole ? word === term : word.indexOf(term) === 0; });
            });
        }).map(function (entry) {
            var option = entry.option;
            // Core filters labels again. Supply the matched term internally while
            // the custom row keeps the familiar label visible.
            return search && option.label.toLowerCase().indexOf(search.toLowerCase()) === -1 ? Object.assign({}, option, { label: option.label + ' (' + search + ')', displayLabel: option.label }) : option;
        });
        var selected = (props.options || []).find(function (option) { return option.value === props.value; });
        if (selected && !options.some(function (option) { return option.value === selected.value; })) options.push(selected);
        function clearSearchOnBlur(event) { if (!event.currentTarget.contains(event.relatedTarget)) setSearch(''); }
        // Core comboboxes in older WordPress releases do not honour disabled.
        if (props.disabled) {
            return el('div', { className: 'bc-editor-icon-control', ref: host }, el(wp.components.SelectControl, {
                label: props.label || __('Icon', 'bcgov-clarity'), value: props.value, options: props.options || [], disabled: true,
                __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, help: props.help
            }));
        }
        return el('div', { className: 'bc-editor-icon-control', ref: host, onBlur: clearSearchOnBlur, onKeyDownCapture: function (event) { if (event.key === 'Escape') setSearch(''); } }, el(wp.components.ComboboxControl, {
            label: props.label || __('Icon', 'bcgov-clarity'), value: props.value, options: options, allowReset: false,
            __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, disabled: props.disabled,
            onFilterValueChange: setSearch,
            onChange: function (value) { if (value) { props.onChange(value); setSearch(''); } },
            __experimentalRenderItem: function (args) {
                return el('span', { className: 'bc-editor-icon-option' },
                    el(IconGraphic, { icon: args.item, size: 20 }),
                    el('span', {}, args.item.displayLabel || args.item.label));
            },
            help: props.help || __('Type to search the shared icon library.', 'bcgov-clarity')
        }));
    }
    function usePreview() {
        return wp.data.useSelect(function (select) {
            var settings = select(store).getSettings();
            return settings.isPreviewMode !== undefined ? settings.isPreviewMode : settings.__unstableIsPreviewMode;
        }, []);
    }
    function hasClass(block, name) { return (' ' + ((block.attributes || {}).className || '') + ' ').indexOf(' ' + name + ' ') !== -1; }
    function group(name, children) { return wp.blocks.createBlock('core/group', { className: name, layout: { type: 'default' } }, children); }
    function heading() { return wp.blocks.createBlock('core/heading', { level: 3, placeholder: __('Heading', 'bcgov-clarity') }); }
    function paragraph() { return wp.blocks.createBlock('core/paragraph', { placeholder: __('Add your content…', 'bcgov-clarity') }); }
    function icon() { return wp.blocks.createBlock('bcgov-clarity/icon', { icon: 'info' }); }
    function panel() { return wp.blocks.createBlock('core/details', { className: 'bc-accordion-item', summary: '' }, [paragraph()]); }
    function step(presentation, markers) { return wp.blocks.createBlock('bcgov-clarity/step', {}, (presentation === 'roadmap' || markers === 'icons' ? [icon()] : []).concat([heading(), paragraph()])); }
    function resource() { return wp.blocks.createBlock('bcgov-clarity/resource-panel', { title: '' }, [paragraph()]); }
    function copy(block) {
        return wp.blocks.cloneBlock(block, { anchor: undefined }, block.innerBlocks.map(copy));
    }
    function focusNew(block) {
        var target = block;
        function find(b) {
            if (b.name === 'core/heading' || b.name === 'core/paragraph' || b.name === 'core/details' || b.name === 'bcgov-clarity/resource-panel' || b.name === 'bcgov-clarity/audience-panel') { return b; }
            for (var i = 0; i < b.innerBlocks.length; i++) { var found = find(b.innerBlocks[i]); if (found) { return found; } }
            return null;
        }
        target = find(block) || target;
        wp.data.dispatch(store).selectBlock(target.clientId, 0);
    }
    function Appender(props) {
        var allowed = wp.data.useSelect(function (select) { return select(store).canInsertBlockType(props.name, props.clientId); }, [props.name, props.clientId]);
        return el('div', { className: 'bc-editor-add', onClick: function (event) { event.stopPropagation(); } },
            el(wp.components.Button, {
                variant: 'secondary', disabled: !allowed,
                onMouseDown: function (event) { event.preventDefault(); },
                onClick: async function () {
                    var editor = wp.data.select(store), block = props.create();
                    if (!editor.canInsertBlockType(block.name, props.clientId)) { return; }
                    await wp.data.dispatch(store).insertBlocks([block], editor.getBlockOrder(props.clientId).length, props.clientId, false);
                    if (wp.data.select(store).getBlock(block.clientId)) { focusNew(block); }
                }
            }, props.label)
        );
    }
    function ItemActions(props) {
        var confirmation = wp.element.useState(false), confirming = confirmation[0], setConfirming = confirmation[1];
        var data = wp.data.useSelect(function (select) {
            var editor = select(store);
            if (!editor.isBlockSelected(props.clientId) && (props.onlyWhenSelected || !editor.hasSelectedInnerBlock(props.clientId, true))) return null;
            var root = editor.getBlockRootClientId(props.clientId), order = editor.getBlockOrder(root);
            return { root: root, order: order, siblings: order.filter(function (id) { return editor.getBlockName(id) === props.name; }), selected: true, move: editor.canMoveBlocks([props.clientId], root), remove: editor.canRemoveBlocks([props.clientId]), insert: editor.canInsertBlockType(props.name, root) };
        }, [props.clientId, props.name, props.onlyWhenSelected]);
        if (!data) { return null; }
        var index = data.order.indexOf(props.clientId), siblingIndex = data.siblings.indexOf(props.clientId), dispatch = wp.data.dispatch(store);
        function move(offset) { var target = data.siblings[siblingIndex + offset]; if (!target) { return; } dispatch.moveBlocksToPosition([props.clientId], data.root, data.root, data.order.indexOf(target)); dispatch.selectBlock(props.clientId); }
        return el('div', { className: 'bc-editor-item-actions', role: 'group', 'aria-label': props.label, onClick: function (event) { event.stopPropagation(); } },
            props.showLabel && el('span', { className: 'bc-editor-action-label' }, props.label),
            el(wp.components.Button, { variant: 'tertiary', disabled: !data.move || siblingIndex <= 0, onClick: function () { move(-1); } }, __('Move up', 'bcgov-clarity')),
            el(wp.components.Button, { variant: 'tertiary', disabled: !data.move || siblingIndex === data.siblings.length - 1, onClick: function () { move(1); } }, __('Move down', 'bcgov-clarity')),
            el(wp.components.Button, { variant: 'tertiary', disabled: !data.insert, onClick: async function () { var block = copy(wp.data.select(store).getBlock(props.clientId)); await dispatch.insertBlocks([block], index + 1, data.root, false); if (wp.data.select(store).getBlock(block.clientId)) { focusNew(block); } } }, __('Duplicate', 'bcgov-clarity')),
            el(wp.components.Button, { variant: 'tertiary', isDestructive: true, disabled: !data.remove, onClick: function () { setConfirming(true); } }, __('Remove…', 'bcgov-clarity')),
            confirming && el(wp.components.Modal, {
                title: __('Remove this item?', 'bcgov-clarity'), focusOnMount: 'firstContentElement',
                onRequestClose: function () { setConfirming(false); }, shouldCloseOnClickOutside: false
            },
                el('p', {}, __('This removes the selected item and all content inside it. You can restore it with Undo.', 'bcgov-clarity')),
                el('div', { className: 'bc-editor-confirm-actions' },
                    el(wp.components.Button, { variant: 'secondary', onClick: function () { setConfirming(false); } }, __('Keep item', 'bcgov-clarity')),
                    el(wp.components.Button, { variant: 'primary', isDestructive: true, onClick: async function () {
                        if (!wp.data.select(store).canRemoveBlocks([props.clientId])) { setConfirming(false); return; }
                        var next = data.order[index + 1] || data.order[index - 1] || data.root;
                        await dispatch.removeBlocks([props.clientId], false);
                        if (next) { dispatch.selectBlock(next); }
                        wp.data.dispatch('core/notices').createNotice('success', __('Item removed. Use Undo to restore it.', 'bcgov-clarity'), { type: 'snackbar' });
                    } }, __('Remove item', 'bcgov-clarity'))
                )
            )
        );
    }
    function itemFactory(kind, clientId) {
        if (kind === 'accordion') { return panel; }
        if (kind === 'comparisons') { return function () {
            return wp.blocks.createBlock('core/group', { className: 'bc-comparison-card', tagName: 'section', layout: { type: 'default' } }, [
                group('bc-comparison-header', [icon(), heading()]),
                group('bc-comparison-body', [paragraph(), wp.blocks.createBlock('core/heading', { level: 4, content: __('Requirements', 'bcgov-clarity') }), wp.blocks.createBlock('core/list', {}, [wp.blocks.createBlock('core/list-item', { content: '' })])])
            ]);
        }; }
        if (kind === 'tiles') { return function () { return group('bc-quick-tile', [icon(), paragraph()]); }; }
        if (kind === 'links') { return function () { return group('bc-quick-link-row', [icon(), paragraph()]); }; }
        if (kind === 'icons') { return function () { return group('bc-icon-text', [icon(), group('bc-icon-text-body', [heading(), paragraph()])]); }; }
        if (kind === 'images') { return function () { return group('bc-image-card', [wp.blocks.createBlock('core/image'), group('bc-image-card-body', [heading(), paragraph()])]); }; }
        if (kind === 'related') { return function () { return wp.blocks.createBlock('core/column', {}, [group('bc-component-card', [heading(), paragraph()])]); }; }
        if (kind === 'navImages' || kind === 'navIcons' || kind === 'navPanels') { return function () {
            var visual = kind === 'navImages' ? wp.blocks.createBlock('core/image') : icon();
            var content = [heading(), paragraph(), kind === 'navPanels' ? paragraph() : wp.blocks.createBlock('core/list', {className:'bc-navigation-sublinks'}, [wp.blocks.createBlock('core/list-item',{content:''})])];
            return group('bc-navigation-manual-card', [visual, group('bc-navigation-manual-body',content)]);
        }; }
        if (kind === 'linkRows') { return function () { return group('bc-link-row', [icon(), group('bc-link-row-body', [heading(), paragraph()])]); }; }
        if (kind === 'features') { return function () { return group('bc-feature-item', [icon(), group('bc-feature-body', [heading(), paragraph(), wp.blocks.createBlock('core/list', { className: 'bc-checklist' }, [wp.blocks.createBlock('core/list-item', { content: '' })])])]); }; }
        return function () {
            var existing = wp.data.select(store).getBlocks(clientId), lists = existing.some(function (b) { return b.innerBlocks.some(function (c) { return c.name === 'core/list'; }); });
            return group('bc-text-column', [heading(), lists ? wp.blocks.createBlock('core/list', {}, [wp.blocks.createBlock('core/list-item', { content: '' })]) : paragraph()]);
        };
    }
    function collection(block, parent) {
        var classes = { 'bc-accordion-group': ['accordion', 'Add accordion panel'], 'bc-quick-tiles': ['tiles', 'Add card'], 'bc-quick-links-list': ['links', 'Add link'], 'bc-icon-list': ['icons', 'Add summary'], 'bc-image-card-grid': ['images', 'Add card'], 'bc-three-column-grid': ['columns', 'Add column'], 'bc-link-rows': ['linkRows', 'Add link'], 'bc-feature-list': ['features', 'Add checklist'], 'bc-navigation-image-grid': ['navImages', 'Add card'], 'bc-navigation-icons-grid': ['navIcons', 'Add card'], 'bc-navigation-panels-grid': ['navPanels', 'Add panel'], 'bc-comparison-cards': ['comparisons', 'Add card'] };
        if (block.name === 'core/group') { for (var name in classes) { if (hasClass(block, name)) { return classes[name]; } } }
        if (block.name === 'core/columns' && parent && hasClass(parent, 'bc-component-related')) { return ['related', 'Add card']; }
        return null;
    }
    function LinkGuidance(props) {
        var hint = wp.data.useSelect(function (select) {
            if (!props.isSelected) return '';
            var editor = select(store), chain = [props.clientId].concat(editor.getBlockParents(props.clientId).slice().reverse());
            function contains(block, name) { return hasClass(block, name) || block.innerBlocks.some(function (child) { return contains(child, name); }); }
            for (var i = 0; i < chain.length; i++) {
                var attributes = editor.getBlockAttributes(chain[i]);
                if (!attributes) continue;
                var summary = { attributes: attributes };
                if (['bc-navigation-sublinks', 'bc-quick-links-list', 'bc-task-links'].some(function (name) { return hasClass(summary, name); })) return 'multiple';
                if (!['bc-image-card', 'bc-navigation-manual-card', 'bc-quick-tile', 'bc-link-row'].some(function (name) { return hasClass(summary, name); })) continue;
                // Only an actual card needs a content scan; ancestors need metadata.
                var card = editor.getBlock(chain[i]);
                if (!card) continue;
                if (contains(card, 'bc-navigation-sublinks')) return 'multiple';
                var title = null;
                function find(block) { if (title) return; if (block.name === 'core/heading' || (hasClass(card, 'bc-quick-tile') && block.name === 'core/paragraph')) { title = block; return; } block.innerBlocks.forEach(find); }
                find(card);
                var content = title && title.attributes.content || '';
                var rich = wp.richText.create({ html: typeof content.toHTMLString === 'function' ? content.toHTMLString() : String(content) });
                var linked = rich.formats.some(function (formats) { return formats && formats.some(function (format) { return format.type === 'core/link' && format.attributes && format.attributes.url && format.attributes.url !== '#'; }); });
                return linked ? 'single' : 'missing';
            }
            return '';
        }, [props.clientId, props.isSelected]);
        if (!hint) return null;
        var messages = {
            multiple: __('Link each list item. The heading can optionally link to an overview page.', 'bcgov-clarity'),
            single: __('The card title links to its destination. Keep the description as plain text.', 'bcgov-clarity'),
            missing: __('Add link: select the card title and use the toolbar’s link button.', 'bcgov-clarity')
        };
        return el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: __('Links', 'bcgov-clarity') }, el('p', {}, messages[hint])));
    }
    function PatternControls(props) {
        var data = wp.data.useSelect(function (select) {
            var editor = select(store), root = editor.getBlockRootClientId(props.clientId), grandparent = root && editor.getBlockRootClientId(root);
            return { name: editor.getBlockName(props.clientId), parentName: root && editor.getBlockName(root), parentAttributes: root && editor.getBlockAttributes(root), grandparentName: grandparent && editor.getBlockName(grandparent), grandparentAttributes: grandparent && editor.getBlockAttributes(grandparent) };
        }, [props.clientId]);
        if (!data.name) return null;
        var parent = data.parentName ? { name: data.parentName, attributes: data.parentAttributes } : null;
        var grandparent = data.grandparentName ? { name: data.grandparentName, attributes: data.grandparentAttributes } : null;
        var config = collection(props, parent), parentConfig = parent && collection(parent, grandparent);
        return el(wp.element.Fragment, {},
            config && el(Appender, { clientId: props.clientId, name: config[0] === 'accordion' ? 'core/details' : config[0] === 'related' ? 'core/column' : 'core/group', label: __(config[1], 'bcgov-clarity'), create: itemFactory(config[0], props.clientId) }),
            parentConfig && el(wp.blockEditor.BlockControls, {}, el(wp.components.ToolbarGroup, {},
                el(wp.components.Dropdown, {
                    renderToggle: function (toggle) { return el(wp.components.ToolbarButton, { onClick: toggle.onToggle, 'aria-expanded': toggle.isOpen, label: __('Item actions', 'bcgov-clarity') }, __('Item actions', 'bcgov-clarity')); },
                    renderContent: function () { return el('div', { className: 'bc-editor-item-menu' }, el(ItemActions, { clientId: props.clientId, name: props.name, label: __('Item controls', 'bcgov-clarity') })); }
                })
            ))
        );
    }
    function AccordionEdit(props) {
        var state = wp.data.useSelect(function (select) {
            var editor = select(store);
            return { owned: hasClass(props, 'bc-accordion-item') || editor.getBlockParents(props.clientId).some(function (id) { var attributes = editor.getBlockAttributes(id); return attributes && hasClass({ attributes: attributes }, 'bc-accordion-group'); }), disabled: editor.getBlockEditingMode(props.clientId) === 'disabled' };
        }, [props.clientId, props.attributes.className]);
        if (!state.owned || state.disabled) { return el(props.original, props); }
        return el(PanelEdit, props);
    }
    function PanelEdit(props) {
        var blockProps = wp.blockEditor.useBlockProps({ className: 'bc-editor-accordion-panel' });
        async function editContent() {
            var editor = wp.data.select(store), children = editor.getBlocks(props.clientId), first = children[0];
            if (!first && editor.canInsertBlockType('core/paragraph', props.clientId)) {
                first = paragraph();
                await wp.data.dispatch(store).insertBlocks([first], 0, props.clientId, false);
            }
            if (first && wp.data.select(store).getBlock(first.clientId)) { focusNew(first); }
        }
        return el(wp.element.Fragment, {},
            el(wp.blockEditor.BlockControls, {}, el(wp.components.ToolbarGroup, {},
                el(wp.components.ToolbarButton, { onClick: editContent, label: __('Edit panel content', 'bcgov-clarity') }, __('Edit panel content', 'bcgov-clarity'))
            )),
            el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: __('Accordion panel', 'bcgov-clarity') },
                el(wp.components.ToggleControl, { label: __('Open when the page loads', 'bcgov-clarity'), checked: !!props.attributes.showContent, onChange: function (value) { props.setAttributes({ showContent: value }); }, help: __('Panels stay open in the editor so you can edit their content.', 'bcgov-clarity') }),
                wp.blocks.getBlockType('core/details').attributes.name && el(wp.components.TextControl, { label: __('Exclusive group name (optional)', 'bcgov-clarity'), value: props.attributes.name || '', onChange: function (value) { props.setAttributes({ name: value || undefined }); }, help: __('Panels with the same name allow only one open at a time. Leave blank to use Expand all.', 'bcgov-clarity') })
            )),
            el('div', blockProps,
                el('span', { className: 'bc-editor-field-label' }, __('Panel heading', 'bcgov-clarity')),
                el(wp.blockEditor.RichText, { tagName: 'div', className: 'bc-editor-accordion-heading', identifier: 'summary', 'aria-label': __('Panel heading', 'bcgov-clarity'), value: props.attributes.summary, placeholder: __('Enter a panel heading…', 'bcgov-clarity'), onChange: function (summary) { props.setAttributes({ summary: summary }); } }),
                el('div', { className: 'bc-editor-accordion-content', role: 'group', 'aria-label': __('Panel content', 'bcgov-clarity') },
                    el(wp.blockEditor.InnerBlocks, { renderAppender: wp.blockEditor.InnerBlocks.ButtonBlockAppender })
                ),
                el(ItemActions, { clientId: props.clientId, name: 'core/details', label: __('Panel controls', 'bcgov-clarity') })
            )
        );
    }
    function AccordionControlsEdit() {
        return el('div', wp.blockEditor.useBlockProps({ className: 'bc-editor-generated' }), __('Expand all and Collapse all appear on the published page. Panels stay open while editing.', 'bcgov-clarity'));
    }
    wp.hooks.addFilter('editor.BlockEdit', 'bcgov-clarity/editor-tools', function (BlockEdit) {
        return function (props) {
            var preview = usePreview();
            if (preview) { return el(BlockEdit, props); }
            if (props.name === 'core/details') { return el(AccordionEdit, Object.assign({}, props, { original: BlockEdit })); }
            if (props.name === 'core/group' || props.name === 'core/columns' || props.name === 'core/column') {
                return el(wp.element.Fragment, {}, el(BlockEdit, props), el(PatternControls, props), el(LinkGuidance, props));
            }
            if (props.name === 'bcgov-clarity/accordion-controls') {
                return el(AccordionControlsEdit);
            }
            return el(wp.element.Fragment, {}, el(BlockEdit, props), el(LinkGuidance, props));
        };
    });
    // Resolve controls owners, not incidental Groups around individual text blocks.
    function componentTargets(editor, clientId) {
        var result = { component: null, pattern: null };
        var chain = [clientId].concat(editor.getBlockParents(clientId).slice().reverse());
        var owners = ['bcgov-clarity/steps', 'bcgov-clarity/resource-tabs', 'bcgov-clarity/audience-tabs', 'bcgov-clarity/content-sections', 'bcgov-clarity/featured-update', 'bcgov-clarity/agenda'];
        var groupOwners = ['bc-accordion-group', 'bc-quick-links-list', 'bc-icon-list', 'bc-three-column-grid', 'bc-navigation-manual', 'bc-comparison-cards', 'bc-comparison-card', 'bc-component-support', 'bc-media-feature', 'bc-image-card-grid', 'bc-quick-tiles', 'bc-link-rows', 'bc-feature-list', 'bc-component-related', 'bc-notice', 'bc-component-callout', 'bc-task-panel', 'bc-quick-actions', 'bc-banner-frame'];
        function owner(block) {
            return owners.indexOf(block.name) !== -1 || (block.name === 'core/group' && groupOwners.some(function (name) { return hasClass(block, name); })) || (block.name === 'core/table' && (hasClass(block, 'bc-data-table') || (block.attributes.metadata || {}).bcDataTable));
        }
        function boundary(block) { return ['core/block', 'core/template-part', 'core/post-content', 'core/query', 'core/navigation'].indexOf(block.name) !== -1; }
        function editable(block) { return !editor.getBlockEditingMode || editor.getBlockEditingMode(block.clientId) === 'default'; }
        if ((editor.getSettings() || {}).readOnly) { return result; }
        function summary(id) {
            var name = editor.getBlockName(id);
            return name ? { clientId: id, name: name, attributes: editor.getBlockAttributes(id) || {} } : null;
        }
        for (var i = 0; i < chain.length; i++) {
            var block = summary(chain[i]);
            if (!block || boundary(block) || !editable(block)) { break; }
            if (!result.component && owner(block)) { result.component = block.clientId; }
            if (hasClass(block, 'bc-pattern')) { result.pattern = block.clientId; break; }
        }
        // A pattern heading is a sibling of its component. Resolve only one owner.
        if (!result.component && result.pattern) {
            var candidates = [];
            function walk(parent) {
                var ids = editor.getBlockOrder(parent);
                for (var index = 0; index < ids.length && candidates.length < 2; index++) {
                    var block = summary(ids[index]);
                    if (!block || boundary(block) || !editable(block)) continue;
                    if (owner(block)) candidates.push(block.clientId);
                    else if (!editor.areInnerBlocksControlled || !editor.areInnerBlocksControlled(block.clientId)) walk(block.clientId);
                }
            }
            walk(result.pattern);
            result.component = candidates.length === 1 ? candidates[0] : result.pattern;
        }
        return result;
    }
    function selectComponent(clientId, openSettings) {
        var editor = wp.data.select(store), name = editor.getBlockName(clientId);
        if (!name || (editor.getBlockEditingMode && editor.getBlockEditingMode(clientId) !== 'default')) { return; }
        wp.data.dispatch(store).selectBlock(clientId);
        if (openSettings === false) { return; }
        // WordPress 6.6+ shares the Block sidebar across the post and site editors.
        var sidebar = wp.data.dispatch('core/interface');
        if (sidebar && sidebar.enableComplementaryArea) { sidebar.enableComplementaryArea('core', 'edit-post/block'); }
    }
    // Font Awesome Free 6.7.2 by Fonticons, Inc. (copyright 2024).
    // Object group (regular) and sliders (solid), adapted as inline SVGs.
    // Icons: CC BY 4.0, https://fontawesome.com/license/free.
    // Full attribution and license: licenses/font-awesome-free.txt.
    var selectPatternIcon = el('svg', { viewBox: '0 0 576 512', width: 20, height: 20, fill: 'currentColor', 'aria-hidden': true, focusable: 'false' },
        el('path', { d: 'M48 115.8C38.2 107 32 94.2 32 80c0-26.5 21.5-48 48-48c14.2 0 27 6.2 35.8 16l344.4 0c8.8-9.8 21.6-16 35.8-16c26.5 0 48 21.5 48 48c0 14.2-6.2 27-16 35.8l0 280.4c9.8 8.8 16 21.6 16 35.8c0 26.5-21.5 48-48 48c-14.2 0-27-6.2-35.8-16l-344.4 0c-8.8 9.8-21.6 16-35.8 16c-26.5 0-48-21.5-48-48c0-14.2 6.2-27 16-35.8l0-280.4zM125.3 96c-4.8 13.6-15.6 24.4-29.3 29.3l0 261.5c13.6 4.8 24.4 15.6 29.3 29.3l325.5 0c4.8-13.6 15.6-24.4 29.3-29.3l0-261.5c-13.6-4.8-24.4-15.6-29.3-29.3L125.3 96zm2.7 64c0-17.7 14.3-32 32-32l128 0c17.7 0 32 14.3 32 32l0 96c0 17.7-14.3 32-32 32l-128 0c-17.7 0-32-14.3-32-32l0-96zM256 320l32 0c35.3 0 64-28.7 64-64l0-32 64 0c17.7 0 32 14.3 32 32l0 96c0 17.7-14.3 32-32 32l-128 0c-17.7 0-32-14.3-32-32l0-32z' })
    );
    var componentSettingsIcon = el('svg', { viewBox: '0 0 512 512', width: 20, height: 20, fill: 'currentColor', 'aria-hidden': true, focusable: 'false' },
        el('path', { d: 'M0 416c0 17.7 14.3 32 32 32l54.7 0c12.3 28.3 40.5 48 73.3 48s61-19.7 73.3-48L480 448c17.7 0 32-14.3 32-32s-14.3-32-32-32l-246.7 0c-12.3-28.3-40.5-48-73.3-48s-61 19.7-73.3 48L32 384c-17.7 0-32 14.3-32 32zm128 0a32 32 0 1 1 64 0 32 32 0 1 1 -64 0zM320 256a32 32 0 1 1 64 0 32 32 0 1 1 -64 0zm32-80c-32.8 0-61 19.7-73.3 48L32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l246.7 0c12.3 28.3 40.5 48 73.3 48s61-19.7 73.3-48l54.7 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-54.7 0c-12.3-28.3-40.5-48-73.3-48zM192 128a32 32 0 1 1 0-64 32 32 0 1 1 0 64zm73.3-64C253 35.7 224.8 16 192 16s-61 19.7-73.3 48L32 64C14.3 64 0 78.3 0 96s14.3 32 32 32l86.7 0c12.3 28.3 40.5 48 73.3 48s61-19.7 73.3-48L480 128c17.7 0 32-14.3 32-32s-14.3-32-32-32L265.3 64z' })
    );
    function ComponentShortcut(props) {
        var preview = usePreview();
        var targets = wp.data.useSelect(function (select) {
            return props.isSelected ? componentTargets(select(store), props.clientId) : { component: null, pattern: null };
        }, [props.isSelected, props.clientId]);
        if (preview || !targets.component) { return null; }
        return el(wp.blockEditor.BlockControls, { group: 'other' },
            el(wp.components.ToolbarGroup, { className: 'bc-editor-component-shortcuts' },
                el(wp.components.ToolbarButton, { className: 'bc-editor-component-settings', icon: componentSettingsIcon, iconSize: 20, label: __('Component settings', 'bcgov-clarity'), 'aria-label': __('Component settings', 'bcgov-clarity'), showTooltip: true, onClick: function () { selectComponent(targets.component); } },
                    [el('span', { key: 'label', className: 'bc-editor-component-settings-label' }, __('Component settings', 'bcgov-clarity'))]
                ),
                targets.pattern && targets.pattern !== props.clientId && el(wp.components.ToolbarButton, { icon: selectPatternIcon, iconSize: 20, label: __('Select entire pattern', 'bcgov-clarity'), 'aria-label': __('Select entire pattern', 'bcgov-clarity'), showTooltip: true, onClick: function () { selectComponent(targets.pattern, false); } })
            )
        );
    }
    wp.hooks.addFilter('editor.BlockEdit', 'bcgov-clarity/component-shortcut', function (BlockEdit) {
        return function (props) {
            return el(wp.element.Fragment, {}, el(BlockEdit, props), el(ComponentShortcut, props));
        };
    }, 99);
    window.bcgovClarityEditorTools = { componentTargets: componentTargets, selectComponent: selectComponent, IconPicker: IconPicker, IconGraphic: IconGraphic, Appender: Appender, ItemActions: ItemActions, step: step, resource: resource, usePreview: usePreview, headingLevel: headingLevel, HeadingLevelControl: HeadingLevelControl, HeadingControls: HeadingControls, noticeIcon: noticeIcon };
})(window.wp);

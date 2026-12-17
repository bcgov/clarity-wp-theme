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
    function iconIndex(options) {
        return (options || []).map(function (option) { return { option: option, words: iconSearchText([option.label, option.value, option.name, option.group, option.keywords].join(' ')).split(' ') }; });
    }
    function iconWordsMatch(words, terms) {
        return terms.every(function (term) {
            var whole = term === 'it' || term === 'in' || term === 'to';
            return words.some(function (word) { return whole ? word === term : word.indexOf(term) === 0; });
        });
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
            return iconIndex(props.options);
        }, [props.options]);
        var terms = iconSearchText(search).split(' ').filter(Boolean);
        var options = indexed.filter(function (entry) {
            return iconWordsMatch(entry.words, terms);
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
    function PageIconPicker(props) {
        var dialog = wp.element.useState(false), open = dialog[0], setOpen = dialog[1];
        var filter = wp.element.useState(''), search = filter[0], setSearch = filter[1];
        var field = wp.element.useRef(null);
        var selected = (props.options || []).find(function (icon) { return icon.value === props.value; });
        var indexed = wp.element.useMemo(function () {
            return iconIndex(props.options);
        }, [props.options]);
        var terms = iconSearchText(search).split(' ').filter(Boolean);
        var choices = indexed.filter(function (item) {
            return iconWordsMatch(item.words, terms);
        });
        wp.element.useEffect(function () { if (open && field.current) { var input = field.current.querySelector('input'); if (input) input.focus(); } }, [open]);
        function show() { setSearch(''); setOpen(true); }
        var label = selected ? 'Page icon: ' + selected.label : 'Choose page icon';
        if (props.sidebar) label = selected ? selected.label : 'Choose icon';
        return el('div', { className: 'bc-page-icon-control', role: props.sidebar ? undefined : 'group', 'aria-label': props.sidebar ? undefined : props.label || 'Page icon' },
            !props.sidebar && el('p', { className: 'bc-page-icon-label' }, props.label || 'Page icon'),
            el(wp.components.Button, {
                variant: 'secondary', className: 'bc-page-icon-trigger', disabled: !!props.disabled, onClick: show,
                'aria-haspopup': 'dialog', 'aria-label': props.sidebar && selected ? label + ', Change icon' : undefined
            }, selected && el(IconGraphic, { icon: selected, size: 24 }), el('span', {}, label),
                props.sidebar && selected && el('span', { className: 'bc-page-icon-change' }, 'Change')
            ),
            props.help && el('p', { className: 'bc-page-sidebar-help' }, props.help),
            open && el(wp.components.Modal, { title: 'Choose a page icon', className: 'bc-page-icon-modal', onRequestClose: function (event) { if (event) setOpen(false); } },
                el('div', { ref: field }, el(wp.components.TextControl, { label: 'Search icons', placeholder: 'Search by appearance or topic', value: search, onChange: setSearch, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true })),
                el('p', { role: 'status', className: 'bc-page-sidebar-help' }, choices.length + ' icons'),
                el('div', { className: 'bc-page-icon-grid' }, choices.map(function (item) {
                    var icon = item.option, current = icon.value === props.value;
                    return el(wp.components.Button, { key: icon.value, className: 'bc-page-icon-choice', 'aria-pressed': current, onClick: function () { props.onChange(icon.value); setOpen(false); } },
                        el(IconGraphic, { icon: icon, size: 32 }), el('span', {}, icon.label), current && el('small', {}, 'Selected')
                    );
                })),
                !choices.length && el('p', {}, 'No icons match. Try another word.'),
                el(wp.components.Button, { variant: 'tertiary', onClick: function () { setOpen(false); } }, 'Cancel')
            )
        );
    }
    function usePreview() {
        return wp.data.useSelect(function (select) {
            var settings = select(store).getSettings();
            return settings.isPreviewMode !== undefined ? settings.isPreviewMode : settings.__unstableIsPreviewMode;
        }, []);
    }
    function hasClass(block, name) { return (' ' + ((block.attributes || {}).className || '') + ' ').indexOf(' ' + name + ' ') !== -1; }
    function introductionLimit() { return window.bcgovClarityIntroductionLimit || 250; }
    function introductionLength(value) { return Array.from(String(value || '')).length; }
    function pageUsesCardImages(page) {
        var meta = page && page.meta || {};
        return !meta._bc_guide_start && meta._bc_navigation_cards === 'image';
    }
    function pageUsesCardIcons(page) {
        var meta = page && page.meta || {};
        return !!meta._bc_guide_start || ['icons', 'rows', 'short', 'directory'].indexOf(meta._bc_navigation_cards) !== -1;
    }
    function IntroductionControl(props) {
        var count = introductionLength(props.value), limit = introductionLimit();
        var help = wp.i18n.sprintf(__('%1$d / %2$d characters. Shown below the title and in navigation cards.', 'bcgov-clarity'), count, limit);
        if (count > limit) help += ' ' + (props.forSetup ? __('Shorten this introduction to continue. Your text has been kept.', 'bcgov-clarity') : __('Shorten this introduction before saving changes to it. Your text has been kept.', 'bcgov-clarity'));
        var attributes = Object.assign({}, props); delete attributes.forSetup;
        return el(wp.components.TextareaControl, Object.assign(attributes, { rows: 2, className: ((props.className || '') + ' bc-introduction-control' + (count > limit ? ' is-over-limit' : '')).trim(), help: help, 'aria-invalid': count > limit || undefined, __nextHasNoMarginBottom: true }));
    }
    // Sample values are render-only props in native read-only previews. No store writes.
    function emptyPreviewField(value) {
        var html = value && typeof value.toHTMLString === 'function' ? value.toHTMLString() : String(value || '');
        if (!html) return true;
        return !wp.richText.getTextContent(wp.richText.create({ html: html })).replace(/[\u200b\ufeff]/g, '').trim();
    }
    function previewAttributes(name, attributes, index) {
        var a = Object.assign({}, attributes), prompt = String(a.placeholder || '').toLowerCase();
        if (a.metadata && a.metadata.bindings) return a;
        if (name === 'core/heading' && emptyPreviewField(a.content)) {
            var label = ['Column heading', 'Card heading', 'Step heading', 'Process heading', 'Checklist heading', 'Summary heading', 'Tab group heading', 'Comparison heading', 'Option heading', 'Subheading', 'Link group heading', 'Link heading', 'Contact heading', 'Banner heading', 'Agenda heading', 'Session heading'].find(function (item) { return prompt === item.toLowerCase(); });
            a.content = label || __('Section heading', 'bcgov-clarity');
        }
        if (name === 'core/paragraph' && emptyPreviewField(a.content)) {
            a.content = hasClass({ attributes: a }, 'bc-callout-main-point') ? __('Main point or short summary', 'bcgov-clarity') : /link|document title/.test(prompt) ? __('Descriptive link text', 'bcgov-clarity') : __('Supporting text describes this item and the information it contains.', 'bcgov-clarity');
        }
        if (name === 'core/list-item' && emptyPreviewField(a.content)) a.content = __('An item in this list', 'bcgov-clarity');
        if (name === 'core/button' && emptyPreviewField(a.text)) a.text = __('Descriptive link text', 'bcgov-clarity');
        if (name === 'core/details') {
            if (emptyPreviewField(a.summary)) a.summary = __('Panel heading', 'bcgov-clarity');
            a.showContent = true;
        }
        if (name === 'core/table') {
            ['head', 'body', 'foot'].forEach(function (section) {
                if (!a[section]) return;
                a[section] = a[section].map(function (row) { return Object.assign({}, row, { cells: row.cells.map(function (cell, column) {
                    return Object.assign({}, cell, { content: emptyPreviewField(cell.content) ? section === 'head' ? wp.i18n.sprintf(__('Column %d', 'bcgov-clarity'), column + 1) : __('Example value', 'bcgov-clarity') : cell.content });
                }) }); });
            });
            if (emptyPreviewField(a.caption)) a.caption = __('Table title', 'bcgov-clarity');
        }
        if (['bcgov-clarity/resource-panel', 'bcgov-clarity/audience-panel'].indexOf(name) !== -1 && emptyPreviewField(a.title)) a.title = wp.i18n.sprintf(__('Tab %d', 'bcgov-clarity'), (index || 0) + 1);
        if (name === 'bcgov-clarity/labelled-row' && emptyPreviewField(a.label)) a.label = wp.i18n.sprintf(__('Label %d', 'bcgov-clarity'), (index || 0) + 1);
        if (name === 'bcgov-clarity/event-day' && emptyPreviewField(a.date)) a.date = __('Event date', 'bcgov-clarity');
        if (name === 'bcgov-clarity/featured-update') {
            if (emptyPreviewField(a.title)) a.title = __('Update heading', 'bcgov-clarity');
            if (emptyPreviewField(a.description)) a.description = __('A short description of this update and what readers will find.', 'bcgov-clarity');
        }
        return a;
    }
    // Private client-only renderer, used only in cloned read-only previews.
    function previewIcon(attributes) {
        var name = 'bcgov-clarity/preview-icon';
        if (!wp.blocks.getBlockType(name)) wp.blocks.registerBlockType(name, {
            apiVersion: 3, title: __('Pattern preview icon', 'bcgov-clarity'), category: 'bcgov-clarity-components',
            attributes: { icon: { type: 'string', default: 'info' }, className: { type: 'string' } },
            supports: { inserter: false, reusable: false, html: false }, edit: function () { return null; },
            save: function (props) {
                var options = window.bcgovClarityIconOptions || [], a = props.attributes;
                var chosen = options.find(function (item) { return item.value === a.icon; }) || options.find(function (item) { return item.value === 'info'; });
                return el('div', { className: 'wp-block-bcgov-clarity-icon bc-component-icon' + (a.className ? ' ' + a.className : ''), 'aria-hidden': true }, el(IconGraphic, { icon: chosen }));
            }
        });
        return wp.blocks.createBlock(name, { icon: attributes.icon, className: attributes.className });
    }
    function previewBlocks(blocks) {
        return blocks.map(function (block, index) {
            if (block.name === 'bcgov-clarity/icon') return previewIcon(block.attributes);
            return wp.blocks.cloneBlock(block, previewAttributes(block.name, block.attributes, index), previewBlocks(block.innerBlocks || []));
        });
    }
    var staticPreviewNames = ['core/group', 'core/columns', 'core/column', 'core/heading', 'core/paragraph', 'core/list', 'core/list-item', 'core/image', 'core/buttons', 'core/button', 'core/details', 'core/table', 'bcgov-clarity/icon', 'bcgov-clarity/steps', 'bcgov-clarity/step', 'bcgov-clarity/resource-tabs', 'bcgov-clarity/resource-panel', 'bcgov-clarity/audience-tabs', 'bcgov-clarity/audience-panel', 'bcgov-clarity/accordion-controls', 'bcgov-clarity/agenda', 'bcgov-clarity/event-day', 'bcgov-clarity/event', 'bcgov-clarity/labelled-list', 'bcgov-clarity/labelled-row'];
    function staticPreviewTree(blocks) {
        return blocks.every(function (block) { return staticPreviewNames.indexOf(block.name) !== -1 && !(block.attributes && block.attributes.metadata && block.attributes.metadata.bindings) && staticPreviewTree(block.innerBlocks || []); });
    }
    function PatternPreview(props) {
        var data = wp.data.useSelect(function (select) {
            var editor = select(store), parents = editor.getBlockParents(props.clientId), ids = [props.clientId].concat(parents);
            if (!ids.some(function (id) { var attributes = editor.getBlockAttributes(id); return attributes && (hasClass({ attributes: attributes }, 'bc-pattern') || hasClass({ attributes: attributes }, 'bc-data-table')); })) return null;
            return { root: !parents.length, children: !parents.length ? editor.getBlocks(props.clientId) : null };
        }, [props.clientId]);
        if (!data) return el(props.original, props);
        var attributes = previewAttributes(props.name, props.attributes);
        if (data.root && staticPreviewTree(data.children)) return wp.blocks.getSaveElement(props.name, attributes, previewBlocks(data.children));
        return el(props.original, Object.assign({}, props, { attributes: attributes }));
    }
    function group(name, children) { return wp.blocks.createBlock('core/group', { className: name, layout: { type: 'default' } }, children); }
    function heading(prompt) { return wp.blocks.createBlock('core/heading', { level: 3, placeholder: prompt || __('Heading', 'bcgov-clarity') }); }
    function paragraph(prompt) { return wp.blocks.createBlock('core/paragraph', { placeholder: prompt || __('Add your content…', 'bcgov-clarity') }); }
    function icon(name) { return wp.blocks.createBlock('bcgov-clarity/icon', { icon: name || 'info' }); }
    function panel() { return wp.blocks.createBlock('core/details', { className: 'bc-accordion-item', summary: '' }, [paragraph(__('Add accordion body text', 'bcgov-clarity'))]); }
    function step(presentation, markers) { return wp.blocks.createBlock('bcgov-clarity/step', {}, (presentation === 'roadmap' || markers === 'icons' ? [icon()] : []).concat([heading(__('Step heading', 'bcgov-clarity')), paragraph(__('Add step instructions', 'bcgov-clarity'))])); }
    function resource() { return wp.blocks.createBlock('bcgov-clarity/resource-panel', { title: '' }, [paragraph(__('Add tab content', 'bcgov-clarity'))]); }
    function copy(block) {
        var attributes = { anchor: undefined };
        if (Object.prototype.hasOwnProperty.call(block.attributes, 'titleAnchor')) attributes.titleAnchor = undefined;
        return wp.blocks.cloneBlock(block, attributes, block.innerBlocks.map(copy));
    }
    function focusNew(block, registry) {
        var target = block;
        function find(b) {
            if (b.name === 'core/heading' || b.name === 'core/paragraph' || b.name === 'core/details' || b.name === 'bcgov-clarity/resource-panel' || b.name === 'bcgov-clarity/audience-panel' || b.name === 'bcgov-clarity/labelled-row') { return b; }
            for (var i = 0; i < b.innerBlocks.length; i++) { var found = find(b.innerBlocks[i]); if (found) { return found; } }
            return null;
        }
        target = find(block) || target;
        (registry || wp.data).dispatch(store).selectBlock(target.clientId, 0);
    }
    function canEditItems(editor, clientId) {
        return !(editor.getSettings && (editor.getSettings() || {}).readOnly) && (!editor.getBlockEditingMode || editor.getBlockEditingMode(clientId) === 'default');
    }
    function matchesItem(editor, clientId, name, className) {
        return editor.getBlockName(clientId) === name && (!className || hasClass({ attributes: editor.getBlockAttributes(clientId) }, className));
    }
    function selectedCollectionItem(editor, parent, name, className) {
        var selected = editor.getSelectedBlockClientId();
        if (!selected) return null;
        var parents = editor.getBlockParents(selected);
        if (parents.indexOf(parent) === -1) return null;
        var chain = [selected].concat(parents.slice().reverse());
        for (var i = 0; i < chain.length && chain[i] !== parent; i++) {
            var id = chain[i], type = editor.getBlockName(id);
            if (['core/block', 'core/template-part', 'core/post-content', 'core/query', 'core/navigation'].indexOf(type) !== -1 || !canEditItems(editor, id)) return null;
            if (editor.getBlockRootClientId(id) === parent) return matchesItem(editor, id, name, className) ? id : null;
        }
        return null;
    }
    function collectionControlText(props) {
        if (props.controlKind === 'columns') return [__('Column controls', 'bcgov-clarity'), __('Column %1$d of %2$d', 'bcgov-clarity'), __('Duplicate column', 'bcgov-clarity'), __('Remove column…', 'bcgov-clarity')];
        if (['comparisons', 'tiles', 'images', 'related', 'navImages', 'navIcons'].indexOf(props.controlKind) !== -1) return [__('Card controls', 'bcgov-clarity'), __('Card %1$d of %2$d', 'bcgov-clarity'), __('Duplicate card', 'bcgov-clarity'), __('Remove card…', 'bcgov-clarity')];
        if (props.name === 'bcgov-clarity/labelled-row') return [__('Row controls', 'bcgov-clarity'), __('Row %1$d of %2$d', 'bcgov-clarity'), __('Duplicate row', 'bcgov-clarity'), __('Remove row…', 'bcgov-clarity')];
        if (props.name === 'bcgov-clarity/step') return [__('Step controls', 'bcgov-clarity'), __('Step %1$d of %2$d', 'bcgov-clarity')];
        if (props.name === 'bcgov-clarity/resource-panel' || props.name === 'bcgov-clarity/audience-panel') return [__('Tab controls', 'bcgov-clarity'), __('Tab %1$d of %2$d', 'bcgov-clarity')];
        if (props.name === 'bcgov-clarity/content-section') return [__('Section controls', 'bcgov-clarity'), __('Section %1$d of %2$d', 'bcgov-clarity')];
        return [__('Item controls', 'bcgov-clarity'), __('Item %1$d of %2$d', 'bcgov-clarity')];
    }
    function Appender(props) {
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var data = wp.data.useSelect(function (select) {
            var editor = select(store), editable = canEditItems(editor, props.clientId);
            return { allowed: editable && editor.canInsertBlockType(props.name, props.clientId), item: editable ? selectedCollectionItem(editor, props.clientId, props.name, props.itemClass) : null };
        }, [props.name, props.clientId, props.itemClass]);
        var labels = collectionControlText(props);
        return el('div', { className: 'bc-editor-add', 'data-bc-collection-controls': props.clientId, onClick: function (event) { event.stopPropagation(); } },
            el(wp.components.Button, {
                variant: 'secondary', disabled: !data.allowed,
                onMouseDown: function (event) { event.preventDefault(); },
                onClick: async function () {
                    var editor = registry.select(store);
                    if (!canEditItems(editor, props.clientId) || !editor.canInsertBlockType(props.name, props.clientId)) return;
                    var block = props.create(editor);
                    if (!editor.canInsertBlockType(block.name, props.clientId)) { return; }
                    await registry.dispatch(store).insertBlocks([block], editor.getBlockOrder(props.clientId).length, props.clientId, false);
                    if (registry.select(store).getBlock(block.clientId)) { focusNew(block, registry); }
                }
            }, props.label),
            data.item ? el(ItemActions, { key: data.item, clientId: data.item, name: props.name, itemClass: props.itemClass, label: labels[0], positionLabel: labels[1], duplicateLabel: labels[2], removeLabel: labels[3], showLabel: true }) : null
        );
    }
    function ItemActions(props) {
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var host = wp.element.useRef(null);
        var confirmation = wp.element.useState(false), confirming = confirmation[0], setConfirming = confirmation[1];
        var data = wp.data.useSelect(function (select) {
            var editor = select(store);
            if (!editor.isBlockSelected(props.clientId) && (props.onlyWhenSelected || !editor.hasSelectedInnerBlock(props.clientId, true))) return null;
            if (!matchesItem(editor, props.clientId, props.name, props.itemClass)) return null;
            var root = editor.getBlockRootClientId(props.clientId), order = editor.getBlockOrder(root);
            var editable = canEditItems(editor, props.clientId) && canEditItems(editor, root);
            return { root: root, order: order, siblings: order.filter(function (id) { return matchesItem(editor, id, props.name, props.itemClass); }), selected: true, move: editable && editor.canMoveBlocks([props.clientId], root), remove: editable && editor.canRemoveBlocks([props.clientId]), insert: editable && editor.canInsertBlockType(props.name, root) };
        }, [props.clientId, props.name, props.itemClass, props.onlyWhenSelected]);
        wp.element.useEffect(function () {
            var node = host.current;
            if (!node) return;
            // Older editors listen to native events before React's delegated handlers.
            function contain(event) { event.stopPropagation(); }
            function mouseDown(event) { event.preventDefault(); event.stopPropagation(); }
            function keyDown(event) { if (!event.ctrlKey && !event.metaKey && ['Enter', ' ', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(event.key) !== -1) event.stopPropagation(); }
            node.addEventListener('focusin', contain); node.addEventListener('pointerdown', contain);
            node.addEventListener('mousedown', mouseDown); node.addEventListener('keydown', keyDown);
            return function () {
                node.removeEventListener('focusin', contain); node.removeEventListener('pointerdown', contain);
                node.removeEventListener('mousedown', mouseDown); node.removeEventListener('keydown', keyDown);
            };
        }, [!!data]);
        if (!data) { return null; }
        var siblingIndex = data.siblings.indexOf(props.clientId), dispatch = registry.dispatch(store);
        function current() {
            var editor = registry.select(store), root = editor.getBlockRootClientId(props.clientId);
            if (!matchesItem(editor, props.clientId, props.name, props.itemClass) || !canEditItems(editor, props.clientId) || !canEditItems(editor, root)) return null;
            return { editor: editor, root: root, order: editor.getBlockOrder(root) };
        }
        function move(offset) {
            var latest = current();
            if (!latest || !latest.editor.canMoveBlocks([props.clientId], latest.root)) return;
            var siblings = latest.order.filter(function (id) { return matchesItem(latest.editor, id, props.name, props.itemClass); });
            var target = siblings[siblings.indexOf(props.clientId) + offset];
            if (!target) return;
            dispatch.moveBlocksToPosition([props.clientId], latest.root, latest.root, latest.order.indexOf(target)); dispatch.selectBlock(props.clientId);
        }
        // Keep the selected item while interacting with controls outside its block.
        return el('div', { ref: host, className: 'bc-editor-item-actions', role: 'group', 'aria-label': props.label,
            onFocus: function (event) { event.stopPropagation(); },
            onClick: function (event) { event.stopPropagation(); }
        },
            props.showLabel && el('span', { className: 'bc-editor-action-label' }, props.positionLabel ? wp.i18n.sprintf(props.positionLabel, siblingIndex + 1, data.siblings.length) : props.label),
            el(wp.components.Button, { variant: 'tertiary', disabled: !data.move || siblingIndex <= 0, onClick: function () { move(-1); } }, __('Move up', 'bcgov-clarity')),
            el(wp.components.Button, { variant: 'tertiary', disabled: !data.move || siblingIndex === data.siblings.length - 1, onClick: function () { move(1); } }, __('Move down', 'bcgov-clarity')),
            el(wp.components.Button, { variant: 'tertiary', disabled: !data.insert, onClick: async function () {
                var latest = current();
                if (!latest || !latest.editor.canInsertBlockType(props.name, latest.root)) return;
                var source = latest.editor.getBlock(props.clientId);
                if (!source) return;
                var block = copy(source);
                await dispatch.insertBlocks([block], latest.order.indexOf(props.clientId) + 1, latest.root, false);
                if (registry.select(store).getBlock(block.clientId)) focusNew(block, registry);
            } }, props.duplicateLabel || __('Duplicate', 'bcgov-clarity')),
            el(wp.components.Button, { variant: 'tertiary', isDestructive: true, disabled: !data.remove, onClick: function () { setConfirming(true); } }, props.removeLabel || __('Remove…', 'bcgov-clarity')),
            confirming && el(wp.components.Modal, {
                title: __('Remove this item?', 'bcgov-clarity'), focusOnMount: 'firstContentElement',
                onRequestClose: function () { setConfirming(false); }, shouldCloseOnClickOutside: false
            },
                el('p', {}, __('This removes the selected item and all content inside it. You can restore it with Undo.', 'bcgov-clarity')),
                el('div', { className: 'bc-editor-confirm-actions' },
                    el(wp.components.Button, { variant: 'secondary', onClick: function () { setConfirming(false); } }, __('Keep item', 'bcgov-clarity')),
                    el(wp.components.Button, { variant: 'primary', isDestructive: true, onClick: async function () {
                        var latest = current();
                        if (!latest || !latest.editor.canRemoveBlocks([props.clientId])) { setConfirming(false); return; }
                        var index = latest.order.indexOf(props.clientId), next = latest.order[index + 1] || latest.order[index - 1] || latest.root;
                        await dispatch.removeBlocks([props.clientId], false);
                        setConfirming(false);
                        if (registry.select(store).getBlock(props.clientId)) return;
                        if (next) { dispatch.selectBlock(next); }
                        registry.dispatch('core/notices').createNotice('success', __('Item removed. Use Undo to restore it.', 'bcgov-clarity'), { type: 'snackbar' });
                    } }, __('Remove item', 'bcgov-clarity'))
                )
            )
        );
    }
    function itemFactory(kind, clientId, registry) {
        if (kind === 'accordion') { return panel; }
        if (kind === 'comparisons') { return function () {
            return wp.blocks.createBlock('core/group', { className: 'bc-comparison-card', tagName: 'section', layout: { type: 'default' } }, [
                group('bc-comparison-header', [icon(), heading()]),
                group('bc-comparison-body', [paragraph(), wp.blocks.createBlock('core/heading', { level: 4, placeholder: __('Subheading', 'bcgov-clarity') }), wp.blocks.createBlock('core/list', {}, [wp.blocks.createBlock('core/list-item', { content: '' })])])
            ]);
        }; }
        if (kind === 'tiles') { return function () { return group('bc-quick-tile', [icon(), paragraph()]); }; }
        if (kind === 'links') { return function () { return group('bc-quick-link-row', [icon('arrow-right'), paragraph(__('Link text', 'bcgov-clarity'))]); }; }
        if (kind === 'icons') { return function () { return group('bc-icon-text', [icon(), group('bc-icon-text-body', [heading(__('Summary heading', 'bcgov-clarity')), paragraph(__('Add summary text', 'bcgov-clarity'))])]); }; }
        if (kind === 'images') { return function () { return group('bc-image-card', [wp.blocks.createBlock('core/image'), group('bc-image-card-body', [heading(__('Card heading', 'bcgov-clarity')), paragraph(__('Add card description', 'bcgov-clarity'))])]); }; }
        if (kind === 'related') { return function () { return wp.blocks.createBlock('core/column', {}, [group('bc-component-card', [heading(), paragraph()])]); }; }
        if (kind === 'navImages' || kind === 'navIcons' || kind === 'navPanels') { return function () {
            var visual = kind === 'navImages' ? wp.blocks.createBlock('core/image') : icon();
            var content = [heading(), paragraph(), kind === 'navPanels' ? paragraph() : wp.blocks.createBlock('core/list', {className:'bc-navigation-sublinks'}, [wp.blocks.createBlock('core/list-item',{content:''})])];
            return group('bc-navigation-manual-card', [visual, group('bc-navigation-manual-body',content)]);
        }; }
        if (kind === 'linkRows') { return function () { return group('bc-link-row', [icon(), group('bc-link-row-body', [heading(), paragraph()])]); }; }
        if (kind === 'features') { return function () { return group('bc-feature-item', [icon('clipboard'), group('bc-feature-body', [heading(__('Checklist heading', 'bcgov-clarity')), paragraph(__('Add checklist introduction', 'bcgov-clarity')), wp.blocks.createBlock('core/list', { className: 'bc-checklist' }, [wp.blocks.createBlock('core/list-item', { content: '' })])])]); }; }
        if (kind === 'contact') { return function () { return group('bc-contact-method', [icon(), paragraph()]); }; }
        return function () {
            var existing = (registry || wp.data).select(store).getBlocks(clientId), lists = existing.some(function (b) { return b.innerBlocks.some(function (c) { return c.name === 'core/list'; }); });
            return group('bc-text-column', [heading(__('Column heading', 'bcgov-clarity')), lists ? wp.blocks.createBlock('core/list', {}, [wp.blocks.createBlock('core/list-item', { content: '' })]) : paragraph(__('Add column text', 'bcgov-clarity'))]);
        };
    }
    function collection(block, parent) {
        // Factory, Add label, native item type, and optional item class.
        var classes = {
            'bc-accordion-group': ['accordion', 'Add accordion panel', 'core/details'],
            'bc-quick-tiles': ['tiles', 'Add card', 'core/group', 'bc-quick-tile'],
            'bc-quick-links-list': ['links', 'Add link', 'core/group', 'bc-quick-link-row'],
            'bc-icon-list': ['icons', 'Add summary', 'core/group', 'bc-icon-text'],
            'bc-image-card-grid': ['images', 'Add card', 'core/group', 'bc-image-card'],
            'bc-three-column-grid': ['columns', 'Add column', 'core/group', 'bc-text-column'],
            'bc-link-rows': ['linkRows', 'Add link', 'core/group', 'bc-link-row'],
            'bc-feature-list': ['features', 'Add checklist', 'core/group', 'bc-feature-item'],
            'bc-navigation-image-grid': ['navImages', 'Add card', 'core/group', 'bc-navigation-manual-card'],
            'bc-navigation-icons-grid': ['navIcons', 'Add card', 'core/group', 'bc-navigation-manual-card'],
            'bc-navigation-panels-grid': ['navPanels', 'Add panel', 'core/group', 'bc-navigation-manual-card'],
            'bc-comparison-cards': ['comparisons', 'Add card', 'core/group', 'bc-comparison-card'],
            'bc-contact-details': ['contact', 'Add contact method', 'core/group', 'bc-contact-method']
        };
        if (block.name === 'core/group') { for (var name in classes) { if (hasClass(block, name)) { return classes[name]; } } }
        if (block.name === 'core/columns' && parent && hasClass(parent, 'bc-component-related')) { return ['related', 'Add card', 'core/column']; }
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
                if (!['bc-image-card', 'bc-navigation-manual-card', 'bc-quick-tile', 'bc-link-row', 'bc-component-card'].some(function (name) { return hasClass(summary, name); })) continue;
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
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var data = wp.data.useSelect(function (select) {
            var editor = select(store), root = editor.getBlockRootClientId(props.clientId);
            return { name: editor.getBlockName(props.clientId), parentName: root && editor.getBlockName(root), parentAttributes: root && editor.getBlockAttributes(root) };
        }, [props.clientId]);
        if (!data.name) return null;
        var parent = data.parentName ? { name: data.parentName, attributes: data.parentAttributes } : null;
        var config = collection(props, parent);
        return config ? el(Appender, { clientId: props.clientId, name: config[2], itemClass: config[3], controlKind: config[0], label: __(config[1], 'bcgov-clarity'), create: itemFactory(config[0], props.clientId, registry) }) : null;
    }
    function collectionItemTarget(editor, clientId) {
        var visited = Object.create(null), summaries = Object.create(null);
        function summary(id) {
            if (!id) return null;
            if (!summaries[id]) {
                var name = editor.getBlockName(id);
                summaries[id] = name ? { clientId: id, name: name, attributes: editor.getBlockAttributes(id) || {} } : null;
            }
            return summaries[id];
        }
        function boundary(block) { return ['core/block', 'core/template-part', 'core/post-content', 'core/query', 'core/navigation'].indexOf(block.name) !== -1; }
        for (var item = summary(clientId); item && !visited[item.clientId]; item = summary(editor.getBlockRootClientId(item.clientId))) {
            visited[item.clientId] = true;
            if (boundary(item) || !canEditItems(editor, item.clientId)) return null;
            var parent = summary(editor.getBlockRootClientId(item.clientId));
            if (!parent || boundary(parent) || !canEditItems(editor, parent.clientId)) return null;
            var grandparent = parent.name === 'core/columns' ? summary(editor.getBlockRootClientId(parent.clientId)) : null;
            var config = collection(parent, grandparent);
            if (config && item.name === config[2] && (!config[3] || hasClass(item, config[3]))) return { clientId: item.clientId, name: config[2], itemClass: config[3] };
        }
        return null;
    }
    function CollectionItemToolbar(props) {
        var target = wp.data.useSelect(function (select) {
            if (!props.isSelected) return null;
            var editor = select(store), settings = editor.getSettings();
            if (settings.isPreviewMode !== undefined ? settings.isPreviewMode : settings.__unstableIsPreviewMode) return null;
            return collectionItemTarget(editor, props.clientId);
        }, [props.clientId, props.isSelected]);
        if (!target) return null;
        return el(wp.blockEditor.BlockControls, { group: 'other' }, el(wp.components.ToolbarGroup, {},
            el(wp.components.Dropdown, {
                renderToggle: function (toggle) { return el(wp.components.ToolbarButton, { onClick: toggle.onToggle, 'aria-expanded': toggle.isOpen, label: __('Item actions', 'bcgov-clarity') }, __('Item actions', 'bcgov-clarity')); },
                renderContent: function () { return el('div', { className: 'bc-editor-item-menu' }, el(ItemActions, Object.assign({}, target, { label: __('Item controls', 'bcgov-clarity') }))); }
            })
        ));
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
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var blockProps = wp.blockEditor.useBlockProps({ className: 'bc-editor-accordion-panel' });
        async function editContent() {
            var editor = registry.select(store), children = editor.getBlocks(props.clientId), first = children[0];
            if (!first && editor.canInsertBlockType('core/paragraph', props.clientId)) {
                first = paragraph();
                await registry.dispatch(store).insertBlocks([first], 0, props.clientId, false);
            }
            if (first && registry.select(store).getBlock(first.clientId)) { focusNew(first, registry); }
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
                el(wp.blockEditor.RichText, { tagName: 'div', className: 'bc-editor-accordion-heading', identifier: 'summary', 'aria-label': __('Panel heading', 'bcgov-clarity'), value: props.attributes.summary, placeholder: __('Accordion panel heading', 'bcgov-clarity'), onChange: function (summary) { props.setAttributes({ summary: summary }); } }),
                el('div', { className: 'bc-editor-accordion-content', role: 'group', 'aria-label': __('Panel content', 'bcgov-clarity') },
                    el(wp.blockEditor.InnerBlocks, { renderAppender: wp.blockEditor.InnerBlocks.ButtonBlockAppender })
                ),
                el(ItemActions, { clientId: props.clientId, name: 'core/details', label: __('Panel controls', 'bcgov-clarity') })
            )
        );
    }
    function isLinkListItem(editor, clientId) {
        var parents = editor.getBlockParents(clientId).slice().reverse();
        for (var i = 0; i < parents.length; i++) {
            var name = editor.getBlockName(parents[i]);
            if (name === 'core/block') return false;
            if (name !== 'core/list') continue;
            var block = { attributes: editor.getBlockAttributes(parents[i]) };
            if (hasClass(block, 'bc-task-links') || hasClass(block, 'bc-navigation-sublinks')) return true;
        }
        return false;
    }
    function LinkListItemEdit(props) {
        var link = wp.data.useSelect(function (select) { return !props.attributes.placeholder && isLinkListItem(select(store), props.clientId); }, [props.clientId, props.attributes.placeholder]);
        var attributes = link && !props.attributes.placeholder ? Object.assign({}, props.attributes, { placeholder: __('Link text', 'bcgov-clarity') }) : props.attributes;
        return el(props.original, Object.assign({}, props, { attributes: attributes }));
    }
    function AccordionControlsEdit() {
        return el('div', wp.blockEditor.useBlockProps({ className: 'bc-editor-generated' }), __('Expand all and Collapse all appear on the published page. Panels stay open while editing.', 'bcgov-clarity'));
    }
    wp.hooks.addFilter('editor.BlockEdit', 'bcgov-clarity/editor-tools', function (BlockEdit) {
        return function (props) {
            var preview = usePreview();
            if (preview) { return el(PatternPreview, Object.assign({}, props, { original: BlockEdit })); }
            if (props.name === 'core/details') { return el(AccordionEdit, Object.assign({}, props, { original: BlockEdit })); }
            if (props.name === 'core/group' || props.name === 'core/columns' || props.name === 'core/column') {
                return el(wp.element.Fragment, {}, el(BlockEdit, props), el(PatternControls, props), props.isSelected && el(LinkGuidance, props));
            }
            if (props.name === 'bcgov-clarity/accordion-controls') {
                return el(AccordionControlsEdit);
            }
            return el(wp.element.Fragment, {}, props.name === 'core/list-item' ? el(LinkListItemEdit, Object.assign({}, props, { original: BlockEdit })) : el(BlockEdit, props), props.isSelected && el(LinkGuidance, props));
        };
    });
    // Resolve controls owners, not incidental Groups around individual text blocks.
    function componentTargets(editor, clientId) {
        var result = { component: null, pattern: null };
        var chain = [clientId].concat(editor.getBlockParents(clientId).slice().reverse());
        var owners = ['bcgov-clarity/steps', 'bcgov-clarity/resource-tabs', 'bcgov-clarity/audience-tabs', 'bcgov-clarity/content-sections', 'bcgov-clarity/featured-update', 'bcgov-clarity/agenda', 'bcgov-clarity/labelled-list'];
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
    function selectComponent(clientId, openSettings, registry) {
        registry = registry || wp.data;
        var editor = registry.select(store), name = editor.getBlockName(clientId);
        if (!name || (editor.getBlockEditingMode && editor.getBlockEditingMode(clientId) !== 'default')) { return; }
        registry.dispatch(store).selectBlock(clientId);
        if (openSettings === false) { return; }
        // WordPress 6.6+ shares the Block sidebar across the post and site editors.
        var sidebar = registry.dispatch('core/interface');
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
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var preview = usePreview();
        var targets = wp.data.useSelect(function (select) {
            return props.isSelected ? componentTargets(select(store), props.clientId) : { component: null, pattern: null };
        }, [props.isSelected, props.clientId]);
        if (preview || !targets.component) { return null; }
        return el(wp.blockEditor.BlockControls, { group: 'other' },
            el(wp.components.ToolbarGroup, { className: 'bc-editor-component-shortcuts' },
                el(wp.components.ToolbarButton, { className: 'bc-editor-component-settings', icon: componentSettingsIcon, iconSize: 20, label: __('Component settings', 'bcgov-clarity'), 'aria-label': __('Component settings', 'bcgov-clarity'), showTooltip: true, onClick: function () { selectComponent(targets.component, true, registry); } },
                    [el('span', { key: 'label', className: 'bc-editor-component-settings-label' }, __('Component settings', 'bcgov-clarity'))]
                ),
                targets.pattern && targets.pattern !== props.clientId && el(wp.components.ToolbarButton, { icon: selectPatternIcon, iconSize: 20, label: __('Select entire pattern', 'bcgov-clarity'), 'aria-label': __('Select entire pattern', 'bcgov-clarity'), showTooltip: true, onClick: function () { selectComponent(targets.pattern, false, registry); } })
            )
        );
    }
    wp.hooks.addFilter('editor.BlockEdit', 'bcgov-clarity/component-shortcut', function (BlockEdit) {
        return function (props) {
            return el(wp.element.Fragment, {}, el(BlockEdit, props), el(ComponentShortcut, props), el(CollectionItemToolbar, props));
        };
    }, 99);
    window.bcgovClarityEditorTools = { componentTargets: componentTargets, selectComponent: selectComponent, IconPicker: IconPicker, PageIconPicker: PageIconPicker, IconGraphic: IconGraphic, IntroductionControl: IntroductionControl, pageUsesCardImages: pageUsesCardImages, pageUsesCardIcons: pageUsesCardIcons, introductionLength: introductionLength, introductionLimit: introductionLimit, Appender: Appender, ItemActions: ItemActions, step: step, resource: resource, usePreview: usePreview, headingLevel: headingLevel, HeadingLevelControl: HeadingLevelControl, HeadingControls: HeadingControls, noticeIcon: noticeIcon };
})(window.wp);

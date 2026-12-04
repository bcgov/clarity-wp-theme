(function (wp) {
    'use strict';
    var el = wp.element.createElement, be = wp.blockEditor, store = 'core/block-editor', tools = window.bcgovClarityEditorTools;
    var parentName = 'bcgov-clarity/content-sections', childName = 'bcgov-clarity/content-section';
    var choices = [{ label: 'Accordion', value: 'accordion' }, { label: 'Tabs', value: 'tabs' }, { label: 'Icon summaries', value: 'icons' }];
    function has(block, name) { return (' ' + (block.attributes.className || '') + ' ').indexOf(' ' + name + ' ') !== -1; }
    function rich(value) { return value == null ? '' : (typeof value.toHTMLString === 'function' ? value.toHTMLString() : String(value)); }
    function section() { return wp.blocks.createBlock(childName, {}, [wp.blocks.createBlock('core/paragraph')]); }
    wp.blocks.registerBlockType(parentName, {
        apiVersion: 3, title: 'Content sections', category: 'bcgov-clarity-components', icon: 'index-card',
        attributes: { anchor: { type: 'string', default: '' }, presentation: { type: 'string', enum: ['accordion', 'tabs', 'icons'], default: 'accordion' }, label: { type: 'string', default: 'Content sections' } },
        providesContext: { 'bcgov-clarity/sections-presentation': 'presentation' }, supports: { html: false, anchor: true },
        edit: function (props) {
            var a = props.attributes, preview = tools.usePreview();
            var inner = be.useInnerBlocksProps(be.useBlockProps({ className: 'bc-content-sections-editor bc-content-sections-' + a.presentation }), {
                allowedBlocks: [childName], template: [[childName], [childName]], renderAppender: preview ? false : function () { return el(tools.Appender, { clientId: props.clientId, name: childName, label: 'Add section', create: section }); }
            });
            return el(wp.element.Fragment, {}, !preview && el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Content sections' },
                el(wp.components.SelectControl, { label: 'Display as', value: a.presentation, options: choices, onChange: function (value) { props.setAttributes({ presentation: value }); } }),
                a.presentation === 'tabs' && el(wp.components.TextControl, { label: 'Tab group label', value: a.label, onChange: function (value) { props.setAttributes({ label: value }); } })
            )), el('div', inner));
        }, save: function () { return el(be.InnerBlocks.Content); }
    });
    wp.blocks.registerBlockType(childName, {
        apiVersion: 3, title: 'Content section', category: 'bcgov-clarity-components', icon: 'excerpt-view', parent: [parentName],
        attributes: { anchor: { type: 'string', default: '' }, title: { type: 'string', default: '' }, headingLevel: { type: 'number', enum: [2, 3, 4, 5, 6], default: 3 }, icon: { type: 'string', default: 'info' }, titleAnchor: { type: 'string', default: '' }, open: { type: 'boolean', default: false } },
        usesContext: ['bcgov-clarity/sections-presentation'], supports: { html: false, anchor: true, reusable: false },
        edit: function (props) {
            var a = props.attributes, preview = tools.usePreview(), mode = props.context['bcgov-clarity/sections-presentation'] || 'accordion';
            var chosen = (window.bcgovClarityIconOptions || []).find(function (item) { return item.value === a.icon; });
            var inner = be.useInnerBlocksProps({ className: 'bc-content-section-editor-body' }, { template: [['core/paragraph']], renderAppender: preview ? false : be.InnerBlocks.ButtonBlockAppender });
            return el(wp.element.Fragment, {}, !preview && el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Content section' },
                el(tools.HeadingLevelControl, { value: a.headingLevel, onChange: function (value) { props.setAttributes({ headingLevel: value }); } }),
                mode === 'icons' && el(tools.IconPicker, { value: a.icon, options: window.bcgovClarityIconOptions || [], onChange: function (value) { props.setAttributes({ icon: value }); } }),
                mode === 'accordion' && el(wp.components.ToggleControl, { label: 'Open initially', checked: a.open, onChange: function (value) { props.setAttributes({ open: value }); } })
            )), el('section', be.useBlockProps({ className: 'bc-content-section-editor' }),
                mode === 'icons' && el('div', { className: 'bc-component-icon' }, el(tools.IconGraphic, { icon: chosen })),
                el(be.RichText, { tagName: 'h' + tools.headingLevel(a.headingLevel), value: a.title, placeholder: 'Section title', 'aria-label': 'Section title', onChange: function (value) { props.setAttributes({ title: value }); } }),
                el('div', inner), !preview && el(tools.ItemActions, { clientId: props.clientId, name: childName, label: 'Section controls' })
            ));
        }, save: function () { return el(be.InnerBlocks.Content); }
    });
    // Conversion is explicit. A presentation change on the resulting block changes one attribute only.
    function source(block) {
        if (!block) return null;
        var mode = has(block, 'bc-accordion-group') ? 'accordion' : has(block, 'bc-icon-list') ? 'icons' : ['bcgov-clarity/audience-tabs', 'bcgov-clarity/resource-tabs'].indexOf(block.name) !== -1 ? 'tabs' : '';
        if (!mode) return null;
        var prefix = [], suffix = [], items = [], ended = false;
        for (var i = 0; i < block.innerBlocks.length; i++) {
            var item = block.innerBlocks[i], a = item.attributes, model = null;
            if (item.name === 'bcgov-clarity/accordion-controls') continue;
            if (mode === 'accordion' && item.name === 'core/details') {
                model = { attrs: { title: rich(a.summary), open: !!a.showContent, anchor: a.anchor }, body: item.innerBlocks };
            } else if (mode === 'tabs' && ['bcgov-clarity/audience-panel', 'bcgov-clarity/resource-panel'].indexOf(item.name) !== -1) {
                model = { attrs: { title: rich(a.title), headingLevel: a.headingLevel || 3, anchor: a.anchor }, body: item.innerBlocks };
            } else if (mode === 'icons' && item.name === 'core/group' && has(item, 'bc-icon-text')) {
                var icons = item.innerBlocks.filter(function (b) { return b.name === 'bcgov-clarity/icon'; });
                var bodies = item.innerBlocks.filter(function (b) { return b.name === 'core/group' && has(b, 'bc-icon-text-body'); });
                if (icons.length > 1 || bodies.length !== 1 || icons.length + bodies.length !== item.innerBlocks.length) return null;
                var body = bodies[0], heading = body.innerBlocks[0];
                if (!heading || heading.name !== 'core/heading' || body.attributes.anchor) return null;
                model = { attrs: { title: rich(heading.attributes.content), headingLevel: heading.attributes.level || 3, titleAnchor: heading.attributes.anchor, anchor: a.anchor, icon: icons[0] ? icons[0].attributes.icon : 'info' }, body: body.innerBlocks.slice(1) };
            }
            if (model) {
                if (ended || (a.lock && (a.lock.move || a.lock.remove))) return null;
                model.attrs.metadata = a.metadata;
                items.push(model);
            } else {
                if (items.length) { ended = true; suffix.push(item); } else prefix.push(item);
            }
        }
        if (!items.length) return null;
        return { block: block, mode: mode, items: items, prefix: prefix, suffix: suffix };
    }
    function conversion(block, mode) {
        var model = source(block);
        if (!model) return null;
        var a = block.attributes;
        var attrs = { presentation: mode, label: a.label || 'Content sections' };
        var items = model.items.map(function (item) { return wp.blocks.createBlock(childName, item.attrs, item.body); });
        var converted = wp.blocks.createBlock(parentName, attrs, items);
        if (block.name === 'core/group') {
            var wrapper = Object.assign({}, a, { className: (a.className || '').split(/\s+/).filter(function (c) { return ['bc-accordion-group', 'bc-icon-list', 'bc-icon-columns'].indexOf(c) === -1; }).join(' ') });
            return wp.blocks.createBlock('core/group', wrapper, model.prefix.concat([converted], model.suffix));
        }
        converted.attributes = Object.assign({}, a, converted.attributes, { className: a.className, anchor: a.anchor });
        return converted;
    }
    function findSource(block) {
        if (source(block)) return block;
        if (!block || block.name !== 'core/group' || !has(block, 'bc-pattern')) return null;
        var matches = [];
        function walk(list) { list.forEach(function (b) { if (source(b)) matches.push(b); else if (b.name === 'core/group') walk(b.innerBlocks); }); }
        walk(block.innerBlocks);
        return matches.length === 1 ? matches[0] : null;
    }
    function ConversionControl(props) {
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var data = wp.data.useSelect(function (select) {
            if (!props.isSelected) return null;
            var editor = select(store), selected = editor.getBlock(props.clientId), target = findSource(selected);
            return target ? { target: target, allowed: editor.canRemoveBlocks([target.clientId]) && editor.canInsertBlockType(parentName, editor.getBlockRootClientId(target.clientId)) } : null;
        }, [props.clientId, props.isSelected]);
        if (!props.isSelected || !data) return null;
        return el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Content layout' }, el(wp.components.SelectControl, {
            label: 'Display as', value: source(data.target).mode, options: choices, disabled: !data.allowed,
            onChange: function (value) {
                var editor = registry.select(store), latest = editor.getBlock(data.target.clientId), next = conversion(latest, value);
                if (!next || !editor.canRemoveBlocks([latest.clientId]) || !editor.canInsertBlockType(parentName, editor.getBlockRootClientId(latest.clientId))) return;
                registry.dispatch(store).replaceBlocks([latest.clientId], [next]);
            }
        })));
    }
    wp.hooks.addFilter('editor.BlockEdit', 'bcgov-clarity/section-conversion', function (BlockEdit) {
        return function (props) { return el(wp.element.Fragment, {}, el(BlockEdit, props), props.isSelected && ['core/group', 'bcgov-clarity/audience-tabs', 'bcgov-clarity/resource-tabs'].indexOf(props.name) !== -1 && el(ConversionControl, props)); };
    });
    window.bcgovClaritySectionLayouts = { source: source, convert: conversion };
})(window.wp);

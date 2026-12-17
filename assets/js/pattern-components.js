(function (wp) {
    'use strict';
    var el = wp.element.createElement, be = wp.blockEditor, store = 'core/block-editor', tools = window.bcgovClarityEditorTools;
    function has(a, name) { return (' ' + (a.className || '') + ' ').indexOf(' ' + name + ' ') !== -1; }
    function classes(a, remove, add) { return (a.className || '').split(/\s+/).filter(function (c) { return c && remove.indexOf(c) < 0; }).concat(add || []).join(' '); }
    function html(value) { return value == null ? '' : (typeof value.toHTMLString === 'function' ? value.toHTMLString() : String(value)); }
    function plainText(value) { return wp.richText.getTextContent(wp.richText.create({ html: html(value) })); }
    function text(value) { return plainText(value).replace(/[\u00a0\u200b]/g, ' ').trim(); }
    function escaped(value) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function para(content, className) { return wp.blocks.createBlock('core/paragraph', { placeholder: content || 'Add your content…', className: className }); }
    function heading(content, level) { return wp.blocks.createBlock('core/heading', { level: level || 3, placeholder: content || 'Heading' }); }
    function group(className, inner) { return wp.blocks.createBlock('core/group', { className: className, layout: { type: 'default' } }, inner); }
    function session(level) { return wp.blocks.createBlock('bcgov-clarity/event', {}, [heading('Session title', level || 4), para('Add the time and location.', 'bc-event-time'), para('Describe this session and add a link to its heading if needed.')]); }
    function day(level) { level = tools.headingLevel(level, 5); return wp.blocks.createBlock('bcgov-clarity/event-day', { date: '', headingLevel: level }, [session(level + 1)]); }

    function Featured(props) {
        var a = props.attributes, preview = tools.usePreview(), media = wp.data.useSelect(function (select) { return a.imageId ? select('core').getMedia(a.imageId) : null; }, [a.imageId]);
        var selectedVisual = a.visual, fallback = a.fallback;
        var picture = media && media.source_url, visual = selectedVisual === 'photo' && picture ? 'photo' : (selectedVisual === 'photo' ? fallback : selectedVisual);
        var chosenIcon = (window.bcgovClarityIconOptions || []).find(function (option) { return option.value === a.icon; });
        var image = visual === 'icon' ? el(tools.IconGraphic, { icon: chosenIcon, size: 96 }) : visual === 'photo' ? el('img', { src: picture, alt: a.imageAlt }) : null;
        var blockProps = be.useBlockProps({ className: 'bc-featured-update' });
        return el(wp.element.Fragment, {}, !preview && el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Featured update' },
            el(tools.HeadingLevelControl, { value: a.headingLevel, onChange: function (value) { props.setAttributes({ headingLevel: value }); } }),
            el(wp.components.TextControl, { label: 'Link destination', type: 'url', value: a.url, onChange: function (value) { props.setAttributes({ url: value }); }, help: 'The title becomes the link. Add a complete web address or a site-relative address.' }),
            el(wp.components.SelectControl, { label: 'Visual', value: selectedVisual, options: [{ label: 'Icon', value: 'icon' }, { label: 'Text only', value: 'none' }, { label: 'Photo', value: 'photo' }, { label: 'Solid colour', value: 'solid' }], onChange: function (value) { props.setAttributes({ visual: value }); } }),
            (selectedVisual === 'icon' || (selectedVisual === 'photo' && fallback === 'icon')) && el(tools.IconPicker, { value: a.icon, options: window.bcgovClarityIconOptions || [], onChange: function (value) { props.setAttributes({ icon: value }); } }),
            a.visual === 'photo' && el(wp.element.Fragment, {},
                el(be.MediaUploadCheck, {}, el(be.MediaUpload, { allowedTypes: ['image'], value: a.imageId, onSelect: function (value) { props.setAttributes({ imageId: value.id, imageAlt: value.alt || '' }); }, render: function (open) { return el(wp.components.Button, { variant: 'secondary', onClick: open.open }, a.imageId ? 'Replace image' : 'Choose image'); } })),
                a.imageId > 0 && el(wp.components.Button, { variant: 'tertiary', onClick: function () { props.setAttributes({ imageId: 0 }); } }, 'Remove image'),
                el(wp.components.TextControl, { label: 'Image alt text', value: a.imageAlt, onChange: function (value) { props.setAttributes({ imageAlt: value }); }, help: 'Describe information the image adds. Leave blank for a decorative image.' }),
                el(wp.components.SelectControl, { label: 'When the photo is unavailable', value: fallback, options: [{ label: 'Icon', value: 'icon' }, { label: 'Solid colour', value: 'solid' }], onChange: function (value) { props.setAttributes({ fallback: value }); } })
            ),
            el(wp.components.ToggleControl, { label: 'Show date', checked: a.showDate, onChange: function (value) { props.setAttributes({ showDate: value }); }, help: 'Enter a relevant date in the card. No author name is displayed.' })
        )), el('div', blockProps,
            visual !== 'none' && el('div', { className: 'bc-featured-visual bc-featured-visual-' + visual }, image),
            el('div', { className: 'bc-featured-copy' },
                preview ? el('h' + tools.headingLevel(a.headingLevel), { className: 'bc-featured-title' }, a.url ? el('a', { href: a.url }, text(a.title)) : text(a.title)) : el(be.RichText, { tagName: 'h' + tools.headingLevel(a.headingLevel), className: 'bc-featured-title', value: a.title, allowedFormats: [], role: 'textbox', 'aria-label': 'Update title', placeholder: 'Update title', onChange: function (value) { props.setAttributes({ title: value }); } }),
                a.showDate && (preview ? el('p', { className: 'bc-featured-date' }, text(a.date)) : el(be.RichText, { tagName: 'p', className: 'bc-featured-date', value: a.date, allowedFormats: [], role: 'textbox', 'aria-label': 'Update date', placeholder: 'Add a date', onChange: function (value) { props.setAttributes({ date: value }); } })),
                preview ? el(be.RichText.Content, { tagName: 'p', value: a.description }) : el(be.RichText, { tagName: 'p', value: a.description, role: 'textbox', 'aria-label': 'Update description', placeholder: 'Explain what people will find.', onChange: function (value) { props.setAttributes({ description: value }); } })
            )
        ));
    }
    wp.blocks.registerBlockType('bcgov-clarity/featured-update', {
        apiVersion: 3, title: 'Featured update', category: 'bcgov-clarity-components', icon: 'megaphone', description: "One linked update with an icon, photo, colour block or text. Included with this site's theme.",
        attributes: { headingLevel: { type: 'number', enum: [2, 3, 4, 5, 6], default: 3 }, title: { type: 'string', default: '' }, description: { type: 'string', default: '' }, url: { type: 'string', default: '' }, date: { type: 'string', default: '' }, showDate: { type: 'boolean', default: false }, visual: { type: 'string', enum: ['none', 'photo', 'solid', 'icon'], default: 'none' }, fallback: { type: 'string', enum: ['solid', 'icon'], default: 'icon' }, icon: { type: 'string', default: 'document' }, imageId: { type: 'number', default: 0 }, imageAlt: { type: 'string', default: '' } },
        example: { attributes: { title: 'New resources to help you get started', description: 'Find practical tools and guidance for your next task.', visual: 'icon', icon: 'document' } },
        supports: { html: false, anchor: true }, edit: Featured, save: function () { return null; }
    });
    var detailTemplate = [['core/paragraph', { placeholder: 'Add details' }]];
    var rowTemplate = ['bcgov-clarity/labelled-row', {}, detailTemplate];
    wp.blocks.registerBlockType('bcgov-clarity/labelled-list', {
        apiVersion: 3, title: 'Labelled list', category: 'bcgov-clarity-components', icon: 'editor-ul',
        description: "Pair each label with an explanation, links or a list. Included with this site's theme.",
        keywords: ['description', 'definition', 'details'],
        supports: { html: false }, allowedBlocks: ['bcgov-clarity/labelled-row'],
        styles: [{ name: 'default', label: 'Automatic', isDefault: true }, { name: 'stacked', label: 'Stacked' }],
        edit: function (props) {
            var preview = tools.usePreview();
            var inner = be.useInnerBlocksProps(be.useBlockProps({ className: 'bc-labelled-list' }), {
                allowedBlocks: ['bcgov-clarity/labelled-row'], template: [rowTemplate, rowTemplate],
                renderAppender: preview ? false : function () {
                    return el(tools.Appender, {
                        clientId: props.clientId, name: 'bcgov-clarity/labelled-row', label: 'Add row',
                        create: function () { return wp.blocks.createBlocksFromInnerBlocksTemplate([rowTemplate])[0]; }
                    });
                }
            });
            return el('div', inner);
        },
        save: function () {
            return el('dl', be.useBlockProps.save({ className: 'bc-labelled-list' }), el(be.InnerBlocks.Content));
        }
    });
    wp.blocks.registerBlockType('bcgov-clarity/labelled-row', {
        apiVersion: 3, title: 'Labelled row', category: 'bcgov-clarity-components', icon: 'editor-ul',
        description: "One label and its details. Included with this site's theme.",
        supports: { html: false }, parent: ['bcgov-clarity/labelled-list'], allowedBlocks: ['core/paragraph', 'core/list'],
        attributes: { label: { type: 'string', source: 'html', selector: 'dt', default: '' } },
        edit: function (props) {
            var preview = tools.usePreview(), block = be.useBlockProps({ className: 'bc-labelled-row' });
            var details = be.useInnerBlocksProps({ className: 'bc-labelled-details' }, {
                allowedBlocks: ['core/paragraph', 'core/list'], template: detailTemplate,
                renderAppender: preview ? false : undefined
            });
            return el('div', block,
                preview ? el(be.RichText.Content, { tagName: 'div', className: 'bc-labelled-term', value: props.attributes.label }) :
                    el(be.RichText, {
                        tagName: 'div', className: 'bc-labelled-term', value: props.attributes.label,
                        allowedFormats: [], role: 'textbox', 'aria-label': 'Row label', placeholder: 'Add a label',
                        onChange: function (value) { props.setAttributes({ label: value }); }
                    }),
                el('div', details)
            );
        },
        save: function (props) {
            return el('div', be.useBlockProps.save({ className: 'bc-labelled-row' }),
                el(be.RichText.Content, { tagName: 'dt', className: 'bc-labelled-term', value: props.attributes.label }),
                el('dd', { className: 'bc-labelled-details' }, el(be.InnerBlocks.Content))
            );
        }
    });

    wp.blocks.registerBlockType('bcgov-clarity/agenda', {
        description: "Event sessions grouped under editable dates. Included with this site's theme.",
        apiVersion: 3, title: 'Event agenda', category: 'bcgov-clarity-components', icon: 'calendar', supports: { html: false, anchor: true },
        edit: function (props) {
            var preview = tools.usePreview(), inner = be.useInnerBlocksProps(be.useBlockProps({ className: 'bc-agenda' }), { allowedBlocks: ['bcgov-clarity/event-day'], template: [['bcgov-clarity/event-day', { date: '' }, [['bcgov-clarity/event', {}, [['core/heading', { level: 4, placeholder: 'Session title' }], ['core/paragraph', { placeholder: 'Add the time and location.', className: 'bc-event-time' }]]]]]], renderAppender: preview ? false : function () { return el(tools.Appender, { clientId: props.clientId, name: 'bcgov-clarity/event-day', label: 'Add date group', create: function (editor) { var first = editor.getBlocks(props.clientId).find(function (block) { return block.name === 'bcgov-clarity/event-day'; }); return day(first && first.attributes.headingLevel); } }); } });
            return el('div', inner);
        },
        save: function () { return el('div', be.useBlockProps.save({ className: 'bc-agenda' }), el(be.InnerBlocks.Content)); }
    });
    wp.blocks.registerBlockType('bcgov-clarity/event-day', {
        description: "One date group containing event sessions. Included with this site's theme.",
        apiVersion: 3, title: 'Event date', category: 'bcgov-clarity-components', icon: 'calendar', parent: ['bcgov-clarity/agenda'], supports: { html: false, anchor: true }, attributes: { headingLevel: { type: 'number', enum: [2, 3, 4, 5], default: 3 }, date: { type: 'string', source: 'html', selector: '.bc-event-date', default: '' } },
        edit: function (props) {
            var preview = tools.usePreview(), inner = be.useInnerBlocksProps({ className: 'bc-event-sessions' }, { allowedBlocks: ['bcgov-clarity/event'], renderAppender: preview ? false : function () { return el(tools.Appender, { clientId: props.clientId, name: 'bcgov-clarity/event', label: 'Add session', create: function () { return session(tools.headingLevel(props.attributes.headingLevel, 5) + 1); } }); } });
            return el(wp.element.Fragment, {}, !preview && el(tools.HeadingControls, { value: props.attributes.headingLevel, maxLevel: 5, onChange: function (value) { props.setAttributes({ headingLevel: value }); } }), el('section', be.useBlockProps({ className: 'bc-event-day' }),
                preview ? el(be.RichText.Content, { tagName: 'h' + tools.headingLevel(props.attributes.headingLevel, 5), className: 'bc-event-date', value: props.attributes.date }) : el(be.RichText, { tagName: 'h' + tools.headingLevel(props.attributes.headingLevel, 5), className: 'bc-event-date', value: props.attributes.date, allowedFormats: [], role: 'textbox', 'aria-label': 'Event date', placeholder: 'Add a date', onChange: function (value) { props.setAttributes({ date: value }); } }),
                el('div', inner), !preview && el(tools.ItemActions, { clientId: props.clientId, name: 'bcgov-clarity/event-day', label: 'Date group controls', onlyWhenSelected: true, showLabel: true })
            ));
        },
        save: function (props) { return el('section', be.useBlockProps.save({ className: 'bc-event-day' }), el(be.RichText.Content, { tagName: 'h' + tools.headingLevel(props.attributes.headingLevel, 5), className: 'bc-event-date', value: props.attributes.date }), el('div', { className: 'bc-event-sessions' }, el(be.InnerBlocks.Content))); }
    });
    wp.blocks.registerBlockType('bcgov-clarity/event', {
        description: "One event session with its heading and supporting details. Included with this site's theme.",
        apiVersion: 3, title: 'Event session', category: 'bcgov-clarity-components', icon: 'clock', parent: ['bcgov-clarity/event-day'], supports: { html: false, anchor: true },
        edit: function (props) {
            var preview = tools.usePreview(), inner = be.useInnerBlocksProps(be.useBlockProps({ className: 'bc-event-session' }), { template: [['core/heading', { level: 4, placeholder: 'Session title' }], ['core/paragraph', { placeholder: 'Add the time and location.', className: 'bc-event-time' }], ['core/paragraph', { placeholder: 'Describe this session.' }]], allowedBlocks: ['core/heading', 'core/paragraph', 'core/image', 'core/list', 'core/buttons'], renderAppender: preview ? false : be.InnerBlocks.ButtonBlockAppender });
            return el('div', inner, inner.children, !preview && el(tools.ItemActions, { clientId: props.clientId, name: 'bcgov-clarity/event', label: 'Session controls', showLabel: true }));
        },
        save: function () { return el('div', be.useBlockProps.save({ className: 'bc-event-session' }), el(be.InnerBlocks.Content)); }
    });

    function findPatternOptions(editor, parent) {
        var ids = editor.getBlockOrder(parent);
        for (var i = 0; i < ids.length; i++) {
            var id = ids[i], name = editor.getBlockName(id), attributes = name === 'core/group' ? editor.getBlockAttributes(id) : null;
            if (attributes && ['bc-quick-links-list', 'bc-media-feature', 'bc-icon-list', 'bc-three-column-grid', 'bc-navigation-manual', 'bc-comparison-cards'].some(function (className) { return has(attributes, className); })) return { id: id, attributes: attributes };
            if (!editor.areInnerBlocksControlled || !editor.areInnerBlocksControlled(id)) {
                var found = findPatternOptions(editor, id);
                if (found) return found;
            }
        }
        return null;
    }
    function GroupOptions(props) {
        var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
        var target = wp.data.useSelect(function (select) {
            if (!props.isSelected || !has(props.attributes, 'bc-pattern')) return null;
            return findPatternOptions(select(store), props.clientId);
        }, [props.clientId, props.isSelected, props.attributes.className]);
        var a = target ? target.attributes : props.attributes, options = [];
        function change(patch) { if (target) registry.dispatch(store).updateBlockAttributes(target.id,patch); else props.setAttributes(patch); }
        if (has(a, 'bc-comparison-card')) {
            var tones = ['blue', 'green', 'red', 'yellow', 'grey'];
            var selectedTone = tones.find(function (tone) { return has(a, 'bc-comparison-tone-' + tone); }) || 'blue';
            options.push(el(wp.components.SelectControl, { key: 'comparison-tone', label: 'Header colour', value: selectedTone, options: [{ label: 'Blue — information', value: 'blue' }, { label: 'Green — positive', value: 'green' }, { label: 'Red — negative or avoid', value: 'red' }, { label: 'Yellow — caution', value: 'yellow' }, { label: 'Grey — neutral', value: 'grey' }], onChange: function (value) { if (tones.indexOf(value) === -1) return; change({ className: classes(a, tones.map(function (tone) { return 'bc-comparison-tone-' + tone; }), value === 'blue' ? [] : ['bc-comparison-tone-' + value]) }); } }));
        }
        if (has(a, 'bc-comparison-cards')) {
            options.push(el(wp.components.ToggleControl, { key: 'comparison-icons', label: 'Show icons', checked: has(a, 'bc-comparison-icons'), onChange: async function (value) {
                change({ className: classes(a, ['bc-comparison-icons'], value ? ['bc-comparison-icons'] : []) });
                if (!value) return;
                var editor = registry.select(store), id = target ? target.id : props.clientId;
                var headers = editor.getBlocks(id).map(function (card) { return card.innerBlocks.find(function (b) { return b.name === 'core/group' && has(b.attributes, 'bc-comparison-header'); }); }).filter(Boolean);
                for (var i = 0; i < headers.length; i++) {
                    var header = headers[i];
                    if (!header.innerBlocks.some(function (b) { return b.name === 'bcgov-clarity/icon'; }) && editor.canInsertBlockType('bcgov-clarity/icon', header.clientId)) {
                        await registry.dispatch(store).insertBlocks([wp.blocks.createBlock('bcgov-clarity/icon', {icon:'info'})], 0, header.clientId, false);
                    }
                }
            }, help: 'Choose an icon to change it. Turning icons off keeps them for later. Keep headings clear so the meaning is also available in text.' }));
        }
        if (has(a, 'bc-quick-links-list')) {
            options.push(el(wp.components.SelectControl, { key: 'link-columns', label: 'Columns', value: has(a, 'bc-quick-links-two-column') ? '2' : '1', options: [{ label: 'One column', value: '1' }, { label: 'Two columns', value: '2' }], onChange: function (value) { change({ className: classes(a, ['bc-quick-links-two-column'], value === '2' ? ['bc-quick-links-two-column'] : []) }); }, help: 'Links return to one column in narrow spaces. Read across each row, then down.' }));
        }
        if (has(a, 'bc-navigation-manual')) {
            options.push(el(wp.components.SelectControl, {key:'navigation-columns',label:'Columns',value:has(a,'bc-navigation-columns-3')?'3':has(a,'bc-navigation-columns-auto')?'auto':'2',options:[{label:'Two columns',value:'2'},{label:'Three columns',value:'3'},{label:'Fit available space',value:'auto'}],onChange:function(value){change({className:classes(a,['bc-navigation-columns-3','bc-navigation-columns-auto'],value==='2'?[]:['bc-navigation-columns-'+value])});},help:'Cards stack in narrow spaces.'}));
        }
        if (has(a, 'bc-icon-list')) {
            options.push(el(wp.components.SelectControl, { key: 'icons', label: 'Layout', value: has(a, 'bc-icon-columns') ? 'columns' : 'list', options: [{ label: 'List', value: 'list' }, { label: 'Two columns', value: 'columns' }], onChange: function (value) { change({ className: classes(a, ['bc-icon-columns'], value === 'columns' ? ['bc-icon-columns'] : []) }); } }));
        }
        if (has(a, 'bc-three-column-grid')) {
            options.push(el(wp.components.SelectControl, { key: 'columns', label: 'Columns', value: has(a, 'bc-text-columns-2') ? '2' : has(a, 'bc-text-columns-3') ? '3' : 'auto', options: [{ label: 'Fit available space', value: 'auto' }, { label: 'Two columns', value: '2' }, { label: 'Three columns', value: '3' }], onChange: function (value) { change({ className: classes(a, ['bc-text-columns-2', 'bc-text-columns-3'], value === 'auto' ? [] : ['bc-text-columns-' + value]) }); }, help: 'Columns stack in narrow spaces.' }));
            options.push(el(wp.components.ToggleControl, { key: 'rules', label: 'Show separators above items', checked: has(a, 'bc-text-ruled'), onChange: function (value) { change({ className: classes(a, ['bc-text-ruled'], value ? ['bc-text-ruled'] : []) }); } }));
        }
        if (has(a, 'bc-media-feature')) {
            options.push(el(wp.components.SelectControl, { key: 'images', label: 'Images', value: has(a, 'bc-media-overlap') ? 'overlap' : 'single', options: [{ label: 'Overlapping images', value: 'overlap' }, { label: 'One image', value: 'single' }], onChange: function (value) { change({ className: classes(a, ['bc-media-overlap', 'bc-media-single'], [value === 'overlap' ? 'bc-media-overlap' : 'bc-media-single']) }); }, help: 'One image shows the first image. The second is retained for switching back to overlapping images.' }));
        }
        return props.isSelected && options.length ? el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Pattern layout' }, options)) : null;
    }
    // Core table rows are immutable. Weak keys let obsolete rows be collected.
    var normalizedTableRows = new WeakMap(), tableRowFacts = new WeakMap();
    function normalizeTableRow(row, section, rowHeaders) {
        var signature = section + (rowHeaders ? ':row-headings' : ''), cached = normalizedTableRows.get(row);
        if (cached && cached.signature === signature) return cached.row;
        var cells = null;
        for (var i = 0; i < row.cells.length; i++) {
            var cell = row.cells[i], header = section === 'head' || (section === 'body' && rowHeaders && i === 0);
            var tag = header ? 'th' : 'td', scope = header ? (section === 'head' ? 'col' : 'row') : undefined;
            if (cell.tag !== tag || cell.scope !== scope) {
                if (!cells) cells = row.cells.slice();
                cells[i] = Object.assign({}, cell, { tag: tag, scope: scope });
            }
        }
        var normalized = cells ? Object.assign({}, row, { cells: cells }) : row;
        var entry = { signature: signature, row: normalized };
        normalizedTableRows.set(row, entry); normalizedTableRows.set(normalized, entry);
        return normalized;
    }
    function normalizeTable(a, sections) {
        var rowHeaders = has(a, 'bc-data-table-row-headers'), result = {};
        (sections || ['head', 'body', 'foot']).forEach(function (section) {
            var rows = a[section] || [], next = null;
            rows.forEach(function (row, index) {
                var normalized = normalizeTableRow(row, section, rowHeaders);
                if (normalized !== row) { if (!next) next = rows.slice(); next[index] = normalized; }
            });
            result[section] = next || rows;
        });
        return result;
    }
    function inspectTableRow(row) {
        var facts = tableRowFacts.get(row);
        if (!facts) {
            facts = { width: row.cells.length, merged: row.cells.some(function (cell) { return Number(cell.colspan || 1) !== 1 || Number(cell.rowspan || 1) !== 1; }) };
            tableRowFacts.set(row, facts);
        }
        return facts;
    }
    function tableIssues(a) {
        var errors = [], width = a.head && a.head[0] ? a.head[0].cells.length : 0;
        if (!text(a.caption)) errors.push('Enter a table title.');
        if (!a.head || a.head.length !== 1 || !width) errors.push('Add one column-heading row.');
        else {
            var headings = inspectTableRow(a.head[0]);
            if (headings.emptyHeading === undefined) headings.emptyHeading = a.head[0].cells.some(function (cell) { return !text(cell.content); });
            if (headings.emptyHeading) errors.push('Give each column a heading.');
        }
        ['head', 'body', 'foot'].forEach(function (section) { (a[section] || []).forEach(function (row) {
            var facts = inspectTableRow(row);
            if (width && facts.width !== width) errors.push('Give every row the same number of cells as the heading row.');
            if (facts.merged) errors.push('Use a simple table without merged cells.');
        }); });
        if (has(a, 'bc-data-table-row-headers') && (a.body || []).some(function (row) {
            var facts = inspectTableRow(row);
            if (facts.emptyRowHeading === undefined) facts.emptyRowHeading = !row.cells[0] || !text(row.cells[0].content);
            return facts.emptyRowHeading;
        })) errors.push('Give each row a row heading.');
        return errors.filter(function (value, i, all) { return all.indexOf(value) === i; });
    }
    function tableStructureEditable(a) {
        var first = (a.head || [])[0] || (a.body || [])[0] || (a.foot || [])[0], width = first && first.cells.length;
        return !!width && (a.head || []).length <= 1 && ['head', 'body', 'foot'].every(function (section) {
            return (a[section] || []).every(function (row) { var facts = inspectTableRow(row); return facts.width === width && !facts.merged; });
        });
    }
    function editTableStructure(a, selected, action, count) {
        if (!selected || !tableStructureEditable(a) || ['head', 'body', 'foot'].indexOf(selected.section) < 0) return null;
        var rows = a[selected.section] || [], row = rows[selected.row];
        if (!row || !row.cells[selected.column]) return null;
        var width = row.cells.length, next = Object.assign({}, a), target = Object.assign({}, selected);
        if (action === 'row-above' || action === 'row-below') {
            if (selected.section === 'head' && action === 'row-above') return null;
            count = count === undefined ? 1 : Number(count);
            if (!Number.isInteger(count) || count < 1 || count > 100) return null;
            var section = selected.section === 'head' ? 'body' : selected.section;
            var position = selected.section === 'head' ? 0 : selected.row + (action === 'row-below' ? 1 : 0);
            var inserted = Array.from({ length: count }, function () { return { cells: Array.from({ length: width }, function () { return { content: '', tag: 'td' }; }) }; });
            next[section] = (a[section] || []).slice();
            next[section].splice.apply(next[section], [position, 0].concat(inserted));
            target.section = section; target.row = position;
        } else if (action === 'delete-row') {
            if (selected.section === 'head') return null;
            next[selected.section] = rows.slice();
            next[selected.section].splice(selected.row, 1);
            target.row = Math.max(0, Math.min(selected.row, next[selected.section].length - 1));
            if (!next[selected.section].length) { target.section = 'head'; target.row = 0; }
        } else if (['column-before', 'column-after', 'delete-column'].indexOf(action) !== -1) {
            if (action === 'delete-column' && width <= 1) return null;
            var column = selected.column + (action === 'column-after' ? 1 : 0);
            ['head', 'body', 'foot'].forEach(function (section) { next[section] = (a[section] || []).map(function (item) {
                var cells = item.cells.slice();
                if (action === 'delete-column') cells.splice(selected.column, 1);
                else cells.splice(column, 0, { content: '', tag: section === 'head' ? 'th' : 'td' });
                return Object.assign({}, item, { cells: cells });
            }); });
            target.column = action === 'delete-column' ? Math.min(selected.column, width - 2) : column;
        } else return null;
        return { patch: normalizeTable(next), selected: target };
    }
    // WordPress table-action icons, @wordpress/icons (Gutenberg wp/6.6), GPL-2.0-or-later.
    var tableActionPaths = {"row-above":{"viewBox":"-2 -2 24 24","paths":[{"d":"M6.656 6.464h2.88v2.88h1.408v-2.88h2.88V5.12h-2.88V2.24H9.536v2.88h-2.88zM0 17.92V0h20.48v17.92H0zm7.68-2.56h5.12v-3.84H7.68v3.84zm-6.4 0H6.4v-3.84H1.28v3.84zM19.2 1.28H1.28v9.024H19.2V1.28zm0 10.24h-5.12v3.84h5.12v-3.84zM6.656 6.464h2.88v2.88h1.408v-2.88h2.88V5.12h-2.88V2.24H9.536v2.88h-2.88zM0 17.92V0h20.48v17.92H0zm7.68-2.56h5.12v-3.84H7.68v3.84zm-6.4 0H6.4v-3.84H1.28v3.84zM19.2 1.28H1.28v9.024H19.2V1.28zm0 10.24h-5.12v3.84h5.12v-3.84z"}]},"row-below":{"viewBox":"-2 -2 24 24","paths":[{"d":"M13.824 10.176h-2.88v-2.88H9.536v2.88h-2.88v1.344h2.88v2.88h1.408v-2.88h2.88zM0 17.92V0h20.48v17.92H0zM6.4 1.28H1.28v3.84H6.4V1.28zm6.4 0H7.68v3.84h5.12V1.28zm6.4 0h-5.12v3.84h5.12V1.28zm0 5.056H1.28v9.024H19.2V6.336z"}]},"delete-row":{"viewBox":"-2 -2 24 24","paths":[{"d":"M17.728 11.456L14.592 8.32l3.2-3.2-1.536-1.536-3.2 3.2L9.92 3.648 8.384 5.12l3.2 3.2-3.264 3.264 1.536 1.536 3.264-3.264 3.136 3.136 1.472-1.536zM0 17.92V0h20.48v17.92H0zm19.2-6.4h-.448l-1.28-1.28H19.2V6.4h-1.792l1.28-1.28h.512V1.28H1.28v3.84h6.208l1.28 1.28H1.28v3.84h7.424l-1.28 1.28H1.28v3.84H19.2v-3.84z"}]},"column-before":{"viewBox":"-2 -2 24 24","paths":[{"d":"M6.4 3.776v3.648H2.752v1.792H6.4v3.648h1.728V9.216h3.712V7.424H8.128V3.776zM0 17.92V0h20.48v17.92H0zM12.8 1.28H1.28v14.08H12.8V1.28zm6.4 0h-5.12v3.84h5.12V1.28zm0 5.12h-5.12v3.84h5.12V6.4zm0 5.12h-5.12v3.84h5.12v-3.84z"}]},"column-after":{"viewBox":"-2 -2 24 24","paths":[{"d":"M14.08 12.864V9.216h3.648V7.424H14.08V3.776h-1.728v3.648H8.64v1.792h3.712v3.648zM0 17.92V0h20.48v17.92H0zM6.4 1.28H1.28v3.84H6.4V1.28zm0 5.12H1.28v3.84H6.4V6.4zm0 5.12H1.28v3.84H6.4v-3.84zM19.2 1.28H7.68v14.08H19.2V1.28z"}]},"delete-column":{"viewBox":"-2 -2 24 24","paths":[{"d":"M6.4 9.98L7.68 8.7v-.256L6.4 7.164V9.98zm6.4-1.532l1.28-1.28V9.92L12.8 8.64v-.192zm7.68 9.472V0H0v17.92h20.48zm-1.28-2.56h-5.12v-1.024l-.256.256-1.024-1.024v1.792H7.68v-1.792l-1.024 1.024-.256-.256v1.024H1.28V1.28H6.4v2.368l.704-.704.576.576V1.216h5.12V3.52l.96-.96.32.32V1.216h5.12V15.36zm-5.76-2.112l-3.136-3.136-3.264 3.264-1.536-1.536 3.264-3.264L5.632 5.44l1.536-1.536 3.136 3.136 3.2-3.2 1.536 1.536-3.2 3.2 3.136 3.136-1.536 1.536z"}]}};
    function tableActionIcon(action) {
        var icon = tableActionPaths[action];
        return icon && el('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: icon.viewBox, width: 24, height: 24, fill: 'currentColor', 'aria-hidden': true, focusable: false },
            icon.paths.map(function (path, index) { return el('path', Object.assign({ key: index }, path)); })
        );
    }
    function moveTableCell(event, root) {
        if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey || event.isComposing || !root) return false;
        var cell = event.target.closest && event.target.closest('td, th');
        var table = cell && cell.closest('table');
        if (!table || !root.contains(table)) return false;
        var row = cell.parentElement, offset = event.shiftKey ? -1 : 1;
        var next = row.cells[cell.cellIndex + offset], index = row.rowIndex;
        while (!next) {
            row = table.rows[index += offset];
            if (!row) return false; // Normal keyboard exit at either boundary.
            next = row.cells[event.shiftKey ? row.cells.length - 1 : 0];
        }
        var editable = next.querySelector('[contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]');
        if (!editable && next.isContentEditable) editable = next;
        if (!editable) return false;
        event.preventDefault(); event.stopPropagation();
        editable.focus();
        var document = editable.ownerDocument, selection = document.getSelection(), range = document.createRange();
        range.selectNodeContents(editable); range.collapse(!event.shiftKey);
        if (selection) { selection.removeAllRanges(); selection.addRange(range); }
        return true;
    }
    function TableEdit(props) {
        var a = props.attributes, managed = has(a, 'bc-data-table') || !!(a.metadata && a.metadata.bcDataTable), warning = wp.element.useState(''), message = warning[0], setMessage = warning[1];
        var selectedState = wp.element.useState(null), selected = selectedState[0], setSelected = selectedState[1];
        var rowCountState = wp.element.useState('1'), rowCount = rowCountState[0], setRowCount = rowCountState[1];
        var countValid = Number.isInteger(Number(rowCount)) && Number(rowCount) >= 1 && Number(rowCount) <= 100;
        var registry = wp.data.useRegistry();
        var root = wp.element.useRef(null), focusCell = wp.element.useRef(false);
        var readOnly = wp.data.useSelect(function (select) {
            var editor = select(store);
            return !!(editor.getSettings() || {}).readOnly || editor.getBlockEditingMode(props.clientId) === 'disabled';
        }, [props.clientId]);
        // Raw HTML can carry its source class; the managed marker must stay visible.
        wp.element.useEffect(function () {
            if (managed && !has(a, 'bc-data-table') && !readOnly) props.setAttributes({ className: classes(a, ['is-style-stripes'], ['bc-data-table']) });
        }, [managed, a.className, readOnly]);
        wp.element.useEffect(function () {
            if (!focusCell.current || !root.current || !selected) return;
            focusCell.current = false;
            var section = root.current.querySelector({ head: 'thead', body: 'tbody', foot: 'tfoot' }[selected.section]);
            var row = section && section.rows[selected.row], cell = row && row.cells[selected.column];
            if (cell) (cell.querySelector('[contenteditable="true"]') || cell).focus();
        }, [a.head, a.body, a.foot, selected]);
        function rememberCell(event) {
            var cell = event.target.closest && event.target.closest('td, th');
            if (!cell || !root.current || !root.current.contains(cell)) return;
            var row = cell.parentElement, section = row.parentElement.tagName.toLowerCase();
            var next = { section: { thead: 'head', tbody: 'body', tfoot: 'foot' }[section], row: row.sectionRowIndex, column: cell.cellIndex };
            if (!next.section) return;
            setSelected(function (old) { return old && old.section === next.section && old.row === next.row && old.column === next.column ? old : next; });
        }
        function structure(action) {
            var editor = registry.select(store);
            if ((editor.getSettings() || {}).readOnly || editor.getBlockEditingMode(props.clientId) === 'disabled') return;
            var result = editTableStructure(editor.getBlockAttributes(props.clientId) || a, selected, action, rowCount);
            if (!result) return;
            change(result.patch); focusCell.current = true; setSelected(result.selected);
        }

        function prepare(patch, base) {
            if (!patch || !managed) return patch || {};
            patch = Object.assign({}, patch);
            if (patch.head && !patch.head.length && (base.head || []).length) { setMessage('The heading row is required for this Data table. Edit the headings instead of turning them off.'); return {}; }
            var next = Object.assign({}, base, patch);
            if (!has(next, 'bc-data-table')) { patch.className = next.className = classes(next, [], ['bc-data-table']); }
            if (!next.metadata || !next.metadata.bcDataTable) { patch.metadata = Object.assign({}, next.metadata || {}, { bcDataTable: true }); }
            // Caption and presentation edits do not need any row normalization.
            var sections = ['head', 'body', 'foot'].filter(function (section) { return Object.prototype.hasOwnProperty.call(patch, section); });
            var normalized = normalizeTable(next, sections);
            return Object.assign({}, patch, normalized);
        }
        function change(patch) {
            // Resolve native updater functions against the latest attributes before adding safeguards.
            var current = registry.select(store).getBlockAttributes(props.clientId) || a;
            props.setAttributes(prepare(typeof patch === 'function' ? patch(current) : patch, current));
        }
        var rowHeaders = has(a, 'bc-data-table-row-headers');
        var errors = wp.element.useMemo(function () { return managed && props.isSelected ? tableIssues(a) : []; }, [managed, props.isSelected, a.caption, a.head, a.body, a.foot, rowHeaders]);
        var simple = wp.element.useMemo(function () { return managed && props.isSelected ? tableStructureEditable(a) : false; }, [managed, props.isSelected, a.head, a.body, a.foot]);
        var panel = props.isSelected && el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Table headings', initialOpen: true },
            managed ? el(wp.element.Fragment, {},
                el(wp.components.ToggleControl, { label: 'First column contains row headings', checked: has(a, 'bc-data-table-row-headers'), onChange: function (value) { var next = Object.assign({}, a, { className: classes(a, ['bc-data-table-row-headers'], value ? ['bc-data-table-row-headers'] : []) }); props.setAttributes(Object.assign({ className: next.className }, normalizeTable(next))); } }),
                (!a.head || !a.head.length) && el(wp.components.Button, { variant: 'secondary', onClick: function () { var width = a.body && a.body[0] ? a.body[0].cells.length : 2; change({ head: [{ cells: Array.from({ length: width }, function () { return { content: '', tag: 'th', scope: 'col' }; }) }] }); } }, 'Add heading row'),
                el('p', {}, 'Column headings stay enabled. Drafts can be saved while you work.'),
                errors.length > 0 && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Before publishing: ' + errors.join(' ')),
                message && el(wp.components.Notice, { status: 'info', isDismissible: true, onRemove: function () { setMessage(''); } }, message)
            ) : el(wp.element.Fragment, {}, el('p', {}, 'This table uses the standard WordPress editor. Check its headings and caption before publishing.'), el(wp.components.Button, { variant: 'secondary', onClick: function () { var next = Object.assign({}, a, { className: classes(a, [], ['bc-data-table']) }); var rows = normalizeTable(next); if (!rows.head.length) { var width = rows.body[0] ? rows.body[0].cells.length : 2; rows.head = [{ cells: Array.from({ length: width }, function () { return { content: '', tag: 'th', scope: 'col' }; }) }]; } props.setAttributes(Object.assign({ className: next.className, metadata: Object.assign({}, a.metadata || {}, { name: 'Data table', bcDataTable: true }) }, rows)); } }, 'Use Data table checks'), el('p', {}, 'Adds a heading row if needed and keeps all existing data. A title and headings are required before publication.'))
        ));
        var selectedRow = selected && (a[selected.section] || [])[selected.row], structureReady = !readOnly && simple && selectedRow && selectedRow.cells[selected.column];
        var tableEditing = managed && props.isSelected && el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Table editing', initialOpen: true },
            el(wp.components.TextControl, { label: 'Rows to insert', type: 'number', min: 1, max: 100, value: rowCount, disabled: readOnly, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, onChange: setRowCount }),
            el('div', { className: 'bc-table-edit-actions' }, [
                ['row-above', 'Insert row before'], ['row-below', 'Insert row after'], ['delete-row', 'Delete row'],
                ['column-before', 'Insert column before'], ['column-after', 'Insert column after'], ['delete-column', 'Delete column']
            ].map(function (item) { return el(wp.components.Button, { key: item[0], variant: 'tertiary', className: 'bc-table-edit-command', icon: tableActionIcon(item[0]),
                disabled: !structureReady || (item[0].indexOf('row-') === 0 && !countValid) || (selected.section === 'head' && ['row-above', 'delete-row'].indexOf(item[0]) !== -1) || (item[0] === 'delete-column' && selectedRow.cells.length <= 1), onClick: function () { structure(item[0]); }
            }, item[1]); })),
            el('p', { role: 'status', className: 'bc-table-selection' }, selected ? (selected.section === 'head' ? 'Heading' : selected.section === 'foot' ? 'Footer' : 'Data') + ' row ' + (selected.row + 1) + ', column ' + (selected.column + 1) + '.' : 'Select a table cell to enable these controls.'),
            !countValid && el('p', {}, 'Enter a whole number from 1 to 100 for rows to insert.'),
            !simple && el('p', {}, 'These controls need even rows and no merged cells. The table toolbar remains available.')
        ));
        return el('div', { ref: root, className: 'bc-editor-table-edit', onFocusCapture: rememberCell, onClickCapture: rememberCell, onKeyDownCapture: function (event) {
            var editor = registry.select(store);
            if (managed && !(editor.getSettings() || {}).readOnly && editor.getBlockEditingMode(props.clientId) !== 'disabled') moveTableCell(event, root.current);
        } },
            props.isSelected && tableEditing,
            managed && (props.isSelected || !text(a.caption)) && el('div', { className: 'bc-editor-table-title' }, el(wp.components.TextControl, { label: 'Table title (required)', value: plainText(a.caption), onChange: function (value) { change({ caption: escaped(value) }); } })),
            el(props.original, Object.assign({}, props, { setAttributes: change })), props.isSelected && panel
        );
    }
    wp.hooks.addFilter('editor.BlockEdit', 'bcgov-clarity/pattern-families', function (BlockEdit) {
        return function (props) {
            if (tools.usePreview()) return el(BlockEdit, props);
            if (props.name === 'core/table') return el(TableEdit, Object.assign({}, props, { original: BlockEdit }));
            return el(wp.element.Fragment, {}, el(BlockEdit, props), props.name === 'core/group' && el(GroupOptions, props));
        };
    });
    wp.domReady(function () {
        wp.blocks.registerBlockVariation('bcgov-clarity/featured-update', { name: 'bcgov-clarity-featured-icon', title: 'Featured update', isDefault: true, attributes: { visual: 'icon', icon: 'document' }, scope: ['inserter'] });
        wp.blocks.registerBlockVariation('core/table', { name: 'bcgov-clarity-data-table', title: 'Data table', description: "A simple data table with required headings, a title and publication checks. Included with this site's theme.", attributes: { metadata: { name: 'Data table', bcDataTable: true }, className: 'bc-reference-table bc-data-table', hasFixedLayout: false, caption: '', head: [{ cells: [{ content: '', tag: 'th', scope: 'col' }, { content: '', tag: 'th', scope: 'col' }] }], body: [{ cells: [{ content: '', tag: 'td' }, { content: '', tag: 'td' }] }] }, isActive: function (a) { return has(a, 'bc-data-table'); }, scope: ['inserter'] });
    });
})(window.wp);

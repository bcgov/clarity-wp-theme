(function (wp) {
    'use strict';
    var el = wp.element.createElement, be = wp.blockEditor, store = 'core/block-editor', tools = window.bcgovClarityEditorTools;
    function has(a, name) { return (' ' + (a.className || '') + ' ').indexOf(' ' + name + ' ') !== -1; }
    function classes(a, remove, add) { return (a.className || '').split(/\s+/).filter(function (c) { return c && remove.indexOf(c) < 0; }).concat(add || []).join(' '); }
    function html(value) { return value == null ? '' : (typeof value.toHTMLString === 'function' ? value.toHTMLString() : String(value)); }
    function plainText(value) { return wp.richText.getTextContent(wp.richText.create({ html: html(value) })); }
    function text(value) { return plainText(value).replace(/[\u00a0\u200b]/g, ' ').trim(); }
    function escaped(value) { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function para(content, className) { return wp.blocks.createBlock('core/paragraph', { content: content || '', className: className }); }
    function heading(content, level) { return wp.blocks.createBlock('core/heading', { level: level || 3, content: content || '' }); }
    function group(className, inner) { return wp.blocks.createBlock('core/group', { className: className, layout: { type: 'default' } }, inner); }
    function session(level) { return wp.blocks.createBlock('bcgov-clarity/event', {}, [heading('Session title', level || 4), para('Add the time and location.', 'bc-event-time'), para('Describe this session and add a link to its heading if needed.')]); }
    function day(level) { level = tools.headingLevel(level, 5); return wp.blocks.createBlock('bcgov-clarity/event-day', { date: 'Add a date', headingLevel: level }, [session(level + 1)]); }

    function Featured(props) {
        var a = props.attributes, preview = tools.usePreview(), media = wp.data.useSelect(function (select) { return a.imageId ? select('core').getMedia(a.imageId) : null; }, [a.imageId]);
        var selectedVisual = a.visual === 'graphic' ? 'icon' : a.visual, fallback = a.fallback === 'graphic' ? 'icon' : a.fallback;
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
        attributes: { headingLevel: { type: 'number', enum: [2, 3, 4, 5, 6], default: 3 }, title: { type: 'string', default: '' }, description: { type: 'string', default: '' }, url: { type: 'string', default: '' }, date: { type: 'string', default: '' }, showDate: { type: 'boolean', default: false }, visual: { type: 'string', enum: ['none', 'photo', 'solid', 'graphic', 'icon'], default: 'none' }, fallback: { type: 'string', enum: ['solid', 'graphic', 'icon'], default: 'graphic' }, icon: { type: 'string', default: 'document' }, imageId: { type: 'number', default: 0 }, imageAlt: { type: 'string', default: '' } },
        example: { attributes: { title: 'New resources to help you get started', description: 'Find practical tools and guidance for your next task.', visual: 'icon', icon: 'document' } },
        supports: { html: false, anchor: true }, edit: Featured, save: function () { return null; }
    });
    wp.blocks.registerBlockType('bcgov-clarity/agenda', {
        description: "Event sessions grouped under editable dates. Included with this site's theme.",
        apiVersion: 3, title: 'Event agenda', category: 'bcgov-clarity-components', icon: 'calendar', supports: { html: false, anchor: true },
        edit: function (props) {
            var preview = tools.usePreview(), inner = be.useInnerBlocksProps(be.useBlockProps({ className: 'bc-agenda' }), { allowedBlocks: ['bcgov-clarity/event-day'], template: [['bcgov-clarity/event-day', { date: 'Add a date' }, [['bcgov-clarity/event', {}, [['core/heading', { level: 4, content: 'Session title' }], ['core/paragraph', { content: 'Add the time and location.', className: 'bc-event-time' }]]]]]], renderAppender: preview ? false : function () { return el(tools.Appender, { clientId: props.clientId, name: 'bcgov-clarity/event-day', label: 'Add date group', create: function () { var first = wp.data.select(store).getBlocks(props.clientId).find(function (block) { return block.name === 'bcgov-clarity/event-day'; }); return day(first && first.attributes.headingLevel); } }); } });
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

    function GroupOptions(props) {
        var target = wp.data.useSelect(function (select) {
            if (!props.isSelected || !has(props.attributes, 'bc-pattern')) return null;
            var found = null;
            function walk(blocks) { for (var i = 0; i < blocks.length && !found; i++) { var b = blocks[i]; if (b.name === 'core/group' && ['bc-quick-links-list','bc-media-feature','bc-icon-list','bc-three-column-grid','bc-navigation-manual','bc-comparison-cards'].some(function (name) { return has(b.attributes,name); })) found = {id:b.clientId,attributes:b.attributes}; else walk(b.innerBlocks); } }
            walk(select(store).getBlocks(props.clientId)); return found;
        }, [props.clientId,props.isSelected,props.attributes.className]);
        var a = target ? target.attributes : props.attributes, options = [];
        function change(patch) { if (target) wp.data.dispatch(store).updateBlockAttributes(target.id,patch); else props.setAttributes(patch); }
        if (has(a, 'bc-comparison-card')) {
            var tones = ['blue', 'green', 'red', 'yellow', 'grey'];
            var selectedTone = tones.find(function (tone) { return has(a, 'bc-comparison-tone-' + tone); }) || 'blue';
            options.push(el(wp.components.SelectControl, { key: 'comparison-tone', label: 'Header colour', value: selectedTone, options: [{ label: 'Blue — information', value: 'blue' }, { label: 'Green — positive', value: 'green' }, { label: 'Red — negative or avoid', value: 'red' }, { label: 'Yellow — caution', value: 'yellow' }, { label: 'Grey — neutral', value: 'grey' }], onChange: function (value) { if (tones.indexOf(value) === -1) return; change({ className: classes(a, tones.map(function (tone) { return 'bc-comparison-tone-' + tone; }), value === 'blue' ? [] : ['bc-comparison-tone-' + value]) }); } }));
        }
        if (has(a, 'bc-comparison-cards')) {
            options.push(el(wp.components.ToggleControl, { key: 'comparison-icons', label: 'Show icons', checked: has(a, 'bc-comparison-icons'), onChange: async function (value) {
                change({ className: classes(a, ['bc-comparison-icons'], value ? ['bc-comparison-icons'] : []) });
                if (!value) return;
                var editor = wp.data.select(store), id = target ? target.id : props.clientId;
                var headers = editor.getBlocks(id).map(function (card) { return card.innerBlocks.find(function (b) { return b.name === 'core/group' && has(b.attributes, 'bc-comparison-header'); }); }).filter(Boolean);
                for (var i = 0; i < headers.length; i++) {
                    var header = headers[i];
                    if (!header.innerBlocks.some(function (b) { return b.name === 'bcgov-clarity/icon'; }) && editor.canInsertBlockType('bcgov-clarity/icon', header.clientId)) {
                        await wp.data.dispatch(store).insertBlocks([wp.blocks.createBlock('bcgov-clarity/icon', {icon:'info'})], 0, header.clientId, false);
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
    function normalizeTable(a) {
        var rowHeaders = has(a, 'bc-data-table-row-headers'), result = {};
        ['head', 'body', 'foot'].forEach(function (section) {
            result[section] = (a[section] || []).map(function (row) { return Object.assign({}, row, { cells: row.cells.map(function (cell, i) {
                var header = section === 'head' || (section === 'body' && rowHeaders && i === 0);
                return Object.assign({}, cell, { tag: header ? 'th' : 'td', scope: header ? (section === 'head' ? 'col' : 'row') : undefined });
            }) }); });
        });
        return result;
    }
    function tableIssues(a) {
        var errors = [], width = a.head && a.head[0] ? a.head[0].cells.length : 0;
        if (!text(a.caption)) errors.push('Enter a table title.');
        if (!a.head || a.head.length !== 1 || !width) errors.push('Add one column-heading row.');
        else if (a.head[0].cells.some(function (cell) { return !text(cell.content); })) errors.push('Give each column a heading.');
        ['head', 'body', 'foot'].forEach(function (section) { (a[section] || []).forEach(function (row) {
            if (width && row.cells.length !== width) errors.push('Give every row the same number of cells as the heading row.');
            if (row.cells.some(function (c) { return Number(c.colspan || 1) !== 1 || Number(c.rowspan || 1) !== 1; })) errors.push('Use a simple table without merged cells.');
        }); });
        if (has(a, 'bc-data-table-row-headers') && (a.body || []).some(function (row) { return !row.cells[0] || !text(row.cells[0].content); })) errors.push('Give each row a row heading.');
        return errors.filter(function (value, i, all) { return all.indexOf(value) === i; });
    }
    function tableStructureEditable(a) {
        var rows = [].concat(a.head || [], a.body || [], a.foot || []), width = rows[0] && rows[0].cells.length;
        return !!width && (a.head || []).length <= 1 && rows.every(function (row) {
            return row.cells.length === width && row.cells.every(function (cell) { return Number(cell.colspan || 1) === 1 && Number(cell.rowspan || 1) === 1; });
        });
    }
    function editTableStructure(a, selected, action) {
        if (!selected || !tableStructureEditable(a) || ['head', 'body', 'foot'].indexOf(selected.section) < 0) return null;
        var rows = a[selected.section] || [], row = rows[selected.row];
        if (!row || !row.cells[selected.column]) return null;
        var width = row.cells.length, next = Object.assign({}, a), target = Object.assign({}, selected);
        ['head', 'body', 'foot'].forEach(function (section) { next[section] = (a[section] || []).map(function (item) { return Object.assign({}, item, { cells: item.cells.slice() }); }); });
        if (action === 'row-above' || action === 'row-below') {
            if (selected.section === 'head' && action === 'row-above') return null;
            var section = selected.section === 'head' ? 'body' : selected.section;
            var position = selected.section === 'head' ? 0 : selected.row + (action === 'row-below' ? 1 : 0);
            next[section].splice(position, 0, { cells: Array.from({ length: width }, function () { return { content: '', tag: 'td' }; }) });
            target.section = section; target.row = position;
        } else if (action === 'delete-row') {
            if (selected.section === 'head') return null;
            next[selected.section].splice(selected.row, 1);
            target.row = Math.max(0, Math.min(selected.row, next[selected.section].length - 1));
            if (!next[selected.section].length) { target.section = 'head'; target.row = 0; }
        } else if (['column-before', 'column-after', 'delete-column'].indexOf(action) !== -1) {
            if (action === 'delete-column' && width <= 1) return null;
            var column = selected.column + (action === 'column-after' ? 1 : 0);
            ['head', 'body', 'foot'].forEach(function (section) { next[section].forEach(function (item) {
                if (action === 'delete-column') item.cells.splice(selected.column, 1);
                else item.cells.splice(column, 0, { content: '', tag: section === 'head' ? 'th' : 'td' });
            }); });
            target.column = action === 'delete-column' ? Math.min(selected.column, width - 2) : column;
        } else return null;
        return { patch: normalizeTable(next), selected: target };
    }
    function TableEdit(props) {
        var a = props.attributes, managed = has(a, 'bc-data-table') || !!(a.metadata && a.metadata.bcDataTable), warning = wp.element.useState(''), message = warning[0], setMessage = warning[1];
        var selectedState = wp.element.useState(null), selected = selectedState[0], setSelected = selectedState[1];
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
            var result = editTableStructure(editor.getBlockAttributes(props.clientId) || a, selected, action);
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
            var normalized = normalizeTable(next);
            // Preserve granular native cell edits; normalize only sections explicitly replaced.
            ['head', 'body', 'foot'].forEach(function (section) { if (!Object.prototype.hasOwnProperty.call(patch, section)) delete normalized[section]; });
            return Object.assign({}, patch, normalized);
        }
        function change(patch) {
            // Resolve native updater functions against the latest attributes before adding safeguards.
            var current = registry.select(store).getBlockAttributes(props.clientId) || a;
            props.setAttributes(prepare(typeof patch === 'function' ? patch(current) : patch, current));
        }
        var errors = managed ? tableIssues(a) : [], panel = el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Table headings', initialOpen: true },
            managed ? el(wp.element.Fragment, {},
                el(wp.components.ToggleControl, { label: 'First column contains row headings', checked: has(a, 'bc-data-table-row-headers'), onChange: function (value) { var next = Object.assign({}, a, { className: classes(a, ['bc-data-table-row-headers'], value ? ['bc-data-table-row-headers'] : []) }); props.setAttributes(Object.assign({ className: next.className }, normalizeTable(next))); } }),
                (!a.head || !a.head.length) && el(wp.components.Button, { variant: 'secondary', onClick: function () { var width = a.body && a.body[0] ? a.body[0].cells.length : 2; change({ head: [{ cells: Array.from({ length: width }, function () { return { content: '', tag: 'th', scope: 'col' }; }) }] }); } }, 'Add heading row'),
                el('p', {}, 'Column headings stay enabled. Use the table toolbar to add or remove rows and columns. Drafts can be saved while you work.'),
                errors.length > 0 && el(wp.components.Notice, { status: 'warning', isDismissible: false }, 'Before publishing: ' + errors.join(' ')),
                message && el(wp.components.Notice, { status: 'info', isDismissible: true, onRemove: function () { setMessage(''); } }, message)
            ) : el(wp.element.Fragment, {}, el('p', {}, 'This table uses the standard WordPress editor. Check its headings and caption before publishing.'), el(wp.components.Button, { variant: 'secondary', onClick: function () { var next = Object.assign({}, a, { className: classes(a, [], ['bc-data-table']) }); var rows = normalizeTable(next); if (!rows.head.length) { var width = rows.body[0] ? rows.body[0].cells.length : 2; rows.head = [{ cells: Array.from({ length: width }, function () { return { content: '', tag: 'th', scope: 'col' }; }) }]; } props.setAttributes(Object.assign({ className: next.className, metadata: Object.assign({}, a.metadata || {}, { name: 'Data table', bcDataTable: true }) }, rows)); } }, 'Use Data table checks'), el('p', {}, 'Adds a heading row if needed and keeps all existing data. A title and headings are required before publication.'))
        ));
        var selectedRow = selected && (a[selected.section] || [])[selected.row], structureReady = !readOnly && tableStructureEditable(a) && selectedRow && selectedRow.cells[selected.column];
        var tableEditing = managed && el(be.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Table editing', initialOpen: true },
            el('p', {}, 'Click a cell to edit its text. Tab moves to the next cell; Shift+Tab moves back.'),
            el('p', { role: 'status' }, selected ? 'Selected: ' + (selected.section === 'head' ? 'heading' : selected.section === 'foot' ? 'footer' : 'data') + ' row ' + (selected.row + 1) + ', column ' + (selected.column + 1) + '.' : 'Choose a cell in the table to enable the row and column buttons.'),
            !tableStructureEditable(a) && el('p', {}, 'These controls need a simple table with even rows and no merged cells. The existing table toolbar remains available.'),
            el('div', { className: 'bc-table-edit-actions' }, [
                ['row-above', 'Add row above'], ['row-below', 'Add row below'], ['delete-row', 'Delete row'],
                ['column-before', 'Add column before'], ['column-after', 'Add column after'], ['delete-column', 'Delete column']
            ].map(function (item) { return el(wp.components.Button, { key: item[0], variant: 'secondary', isDestructive: item[0].indexOf('delete-') === 0,
                disabled: !structureReady || (selected.section === 'head' && ['row-above', 'delete-row'].indexOf(item[0]) !== -1) || (item[0] === 'delete-column' && selectedRow.cells.length <= 1), onClick: function () { structure(item[0]); }
            }, item[1]); }))
        ));
        return el('div', { ref: root, className: 'bc-editor-table-edit', onFocusCapture: rememberCell, onClickCapture: rememberCell },
            managed && (props.isSelected || !text(a.caption)) && el('div', { className: 'bc-editor-table-title' }, el(wp.components.TextControl, { label: 'Table title (required)', value: plainText(a.caption), onChange: function (value) { change({ caption: escaped(value) }); } })),
            el(props.original, Object.assign({}, props, { setAttributes: change })), props.isSelected && el(wp.element.Fragment, {}, panel, tableEditing)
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

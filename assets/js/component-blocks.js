(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    var __ = wp.i18n.__;
    var useBlockProps = wp.blockEditor.useBlockProps;
    var useInnerBlocksProps = wp.blockEditor.useInnerBlocksProps;
    var tools = window.bcgovClarityEditorTools;
    function editable(edit) {
        return function (props) {
            var preview = tools.usePreview();
            var blocks = wp.data.useSelect(function (select) { return preview ? select('core/block-editor').getBlocks(props.clientId) : null; }, [props.clientId, preview]);
            return preview ? wp.blocks.getSaveElement(props.name, props.attributes, blocks) : el(edit, props);
        };
    }

    wp.blocks.registerBlockType('bcgov-clarity/steps', {
        apiVersion: 3,
        title: __('Steps', 'bcgov-clarity'),
        description: __("An ordered process with editable headings, paragraphs and lists. Included with this site's theme.", 'bcgov-clarity'),
        category: 'bcgov-clarity-components',
        icon: 'editor-ol',
        attributes: { presentation: { type: 'string', enum: ['simple', 'connected', 'cards', 'roadmap'], default: 'connected' }, markers: { type: 'string', enum: ['', 'numbers', 'icons'], default: '' } },
        supports: { html: false },
        edit: editable(function (props) {
            var registry = wp.data.useRegistry ? wp.data.useRegistry() : wp.data;
            var presentation = props.attributes.presentation;
            var markers = props.attributes.markers || 'numbers';
            var blockProps = useBlockProps({ className: 'bc-steps bc-steps-' + presentation + (props.attributes.markers ? ' bc-steps-' + markers : ''), role: 'list' });
            var innerProps = useInnerBlocksProps(blockProps, {
                allowedBlocks: ['bcgov-clarity/step'],
                template: [['bcgov-clarity/step'], ['bcgov-clarity/step'], ['bcgov-clarity/step']],
                orientation: presentation === 'roadmap' ? 'horizontal' : 'vertical',
                renderAppender: function () { return el(tools.Appender, { clientId: props.clientId, name: 'bcgov-clarity/step', label: __('Add step', 'bcgov-clarity'), create: function () { return tools.step(presentation, markers); } }); }
            });
            return el(wp.element.Fragment, {},
                el(wp.blockEditor.InspectorControls, {},
                    el(wp.components.PanelBody, { title: __('Steps', 'bcgov-clarity') },
                        el(wp.components.SelectControl, {
                            label: __('Layout', 'bcgov-clarity'), value: presentation,
                            options: [
                                { label: __('Simple steps', 'bcgov-clarity'), value: 'simple' },
                                { label: __('Connected steps', 'bcgov-clarity'), value: 'connected' },
                                { label: __('Boxed steps', 'bcgov-clarity'), value: 'cards' },
                                { label: __('Horizontal steps', 'bcgov-clarity'), value: 'roadmap' }
                            ],
                            onChange: function (value) { props.setAttributes({ presentation: value }); },
                            help: presentation === 'roadmap' ? __('Six or more steps stack vertically.', 'bcgov-clarity') : undefined
                        }),
                        el(wp.components.SelectControl, {
                            label: __('Markers', 'bcgov-clarity'), value: markers,
                            options: [{ label: __('Numbers', 'bcgov-clarity'), value: 'numbers' }, { label: __('Icons', 'bcgov-clarity'), value: 'icons' }],
                            onChange: function (value) {
                                if (value === 'icons') {
                                    registry.select('core/block-editor').getBlocks(props.clientId).forEach(function (block) {
                                        if (!block.innerBlocks.some(function (child) { return child.name === 'bcgov-clarity/icon'; }) && registry.select('core/block-editor').canInsertBlockType('bcgov-clarity/icon', block.clientId)) {
                                            registry.dispatch('core/block-editor').insertBlocks([wp.blocks.createBlock('bcgov-clarity/icon', { icon: 'clipboard' })], 0, block.clientId, false);
                                        }
                                    });
                                }
                                props.setAttributes({ markers: value });
                            },
                            help: __('The content and order stay the same when you change markers. Select each icon to change it.', 'bcgov-clarity')
                        })
                    )
                ),
                el('ol', innerProps)
            );
        }),
        save: function (props) {
            return el('ol', useBlockProps.save({ className: 'bc-steps bc-steps-' + props.attributes.presentation + (props.attributes.markers ? ' bc-steps-' + props.attributes.markers : ''), role: 'list' }), el(wp.blockEditor.InnerBlocks.Content));
        }
    });

    wp.blocks.registerBlockType('bcgov-clarity/step', {
        description: __("One editable step in an ordered process. Included with this site's theme.", 'bcgov-clarity'),
        apiVersion: 3,
        title: __('Step', 'bcgov-clarity'),
        category: 'bcgov-clarity-components',
        icon: 'editor-ol',
        parent: ['bcgov-clarity/steps'],
        supports: { html: false, reusable: false },
        edit: editable(function (attributes) {
            var props = useInnerBlocksProps(useBlockProps({ className: 'bc-step' }), {
                template: [
                    ['core/heading', { level: 3, placeholder: __('Step heading', 'bcgov-clarity') }],
                    ['core/paragraph', { placeholder: __('Explain what to do and why.', 'bcgov-clarity') }]
                ],
                renderAppender: wp.blockEditor.InnerBlocks.ButtonBlockAppender
            });
            return el('li', props, props.children, el(tools.ItemActions, { clientId: attributes.clientId, name: 'bcgov-clarity/step', label: __('Step controls', 'bcgov-clarity') }));
        }),
        save: function () {
            return el('li', useBlockProps.save({ className: 'bc-step' }), el(wp.blockEditor.InnerBlocks.Content));
        }
    });

    wp.blocks.registerBlockType('bcgov-clarity/resource-tabs', {
        apiVersion: 3,
        title: __('Resource tabs', 'bcgov-clarity'),
        description: __("Groups of related resources, with tabs on the published page. Included with this site's theme.", 'bcgov-clarity'),
        category: 'bcgov-clarity-components', icon: 'index-card',
        attributes: { label: { type: 'string', default: 'Resource categories' } },
        supports: { html: false, anchor: true },
        edit: editable(function (props) {
            var inner = useInnerBlocksProps(useBlockProps({ className: 'bc-resource-tabs' }), {
                allowedBlocks: ['bcgov-clarity/resource-panel'],
                template: [['bcgov-clarity/resource-panel', { title: 'Getting started' }], ['bcgov-clarity/resource-panel', { title: 'Guidance and tools' }]],
                renderAppender: function () { return el(tools.Appender, { clientId: props.clientId, name: 'bcgov-clarity/resource-panel', label: __('Add tab', 'bcgov-clarity'), create: tools.resource }); }
            });
            return el(wp.element.Fragment, {},
                el(wp.blockEditor.InspectorControls, {},
                    el(wp.components.PanelBody, { title: __('Resource tabs', 'bcgov-clarity') },
                        el(wp.components.TextControl, {
                            label: __('Tab group label', 'bcgov-clarity'), value: props.attributes.label,
                            onChange: function (value) { props.setAttributes({ label: value }); },
                            help: __('Describe this set of resource categories.', 'bcgov-clarity')
                        }),
                        el('p', {}, __('Edit each group heading to name its tab. All groups stay visible here; preview the page to try the tabs. Use the controls beneath a selected group to move, duplicate or remove it.', 'bcgov-clarity'))
                    )
                ),
                el('div', inner)
            );
        }),
        save: function (props) {
            return el('div', useBlockProps.save({ className: 'bc-resource-tabs', 'data-tab-label': props.attributes.label }), el(wp.blockEditor.InnerBlocks.Content));
        }
    });

    wp.blocks.registerBlockType('bcgov-clarity/resource-panel', {
        description: __("One named group of resources within resource tabs. Included with this site's theme.", 'bcgov-clarity'),
        apiVersion: 3, title: __('Resource group', 'bcgov-clarity'), category: 'bcgov-clarity-components', icon: 'screenoptions',
        parent: ['bcgov-clarity/resource-tabs'],
        attributes: { headingLevel: { type: 'number', enum: [2, 3, 4, 5, 6], default: 3 }, title: { type: 'string', source: 'html', selector: '.bc-tab-panel-title', default: 'Resource group' } },
        supports: { html: false, anchor: true, reusable: false },
        edit: editable(function (props) {
            return el(wp.element.Fragment, {}, el(tools.HeadingControls, { value: props.attributes.headingLevel, onChange: function (value) { props.setAttributes({ headingLevel: value }); } }), el('section', useBlockProps({ className: 'bc-tab-panel' }),
                el(wp.blockEditor.RichText, {
                    tagName: 'h' + tools.headingLevel(props.attributes.headingLevel), className: 'bc-tab-panel-title', value: props.attributes.title,
                    identifier: 'title', 'aria-label': __('Resource group name', 'bcgov-clarity'),
                    allowedFormats: [], placeholder: __('Resource group name', 'bcgov-clarity'),
                    onChange: function (title) { props.setAttributes({ title: title }); }
                }),
                el('div', { className: 'bc-tab-panel-content' }, el(wp.blockEditor.InnerBlocks, {
                    template: [['core/paragraph', { placeholder: __('Add resources for this group.', 'bcgov-clarity') }]],
                    renderAppender: wp.blockEditor.InnerBlocks.ButtonBlockAppender
                })),
                el(tools.ItemActions, { clientId: props.clientId, name: 'bcgov-clarity/resource-panel', label: __('Resource group controls', 'bcgov-clarity') })
            ));
        }),
        save: function (props) {
            return el('section', useBlockProps.save({ className: 'bc-tab-panel' }),
                el(wp.blockEditor.RichText.Content, { tagName: 'h' + tools.headingLevel(props.attributes.headingLevel), className: 'bc-tab-panel-title', value: props.attributes.title }),
                el('div', { className: 'bc-tab-panel-content' }, el(wp.blockEditor.InnerBlocks.Content))
            );
        }
    });
    wp.blocks.registerBlockType('bcgov-clarity/audience-tabs', {
        apiVersion: 3,
        title: __('Audience tabs', 'bcgov-clarity'),
        description: __("Labelled tabs containing editable text, blocks and patterns. Included with this site's theme.", 'bcgov-clarity'),
        category: 'bcgov-clarity-components', icon: 'index-card',
        keywords: [__('audience', 'bcgov-clarity'), __('tabs', 'bcgov-clarity'), __('content', 'bcgov-clarity')],
        attributes: { label: { type: 'string', default: 'Audience guidance' }, presentation: { type: 'string', enum: ['underlined', 'framed'], default: 'underlined' } },
        supports: { html: false, anchor: true },
        edit: editable(function (props) {
            var inner = useInnerBlocksProps(useBlockProps({ className: 'bc-audience-tabs bc-audience-tabs-' + props.attributes.presentation }), {
                allowedBlocks: ['bcgov-clarity/audience-panel'],
                template: [['bcgov-clarity/audience-panel', { title: 'Audience one' }], ['bcgov-clarity/audience-panel', { title: 'Audience two' }]],
                renderAppender: function () { return el(tools.Appender, { clientId: props.clientId, name: 'bcgov-clarity/audience-panel', label: __('Add tab', 'bcgov-clarity'), create: function () { return wp.blocks.createBlock('bcgov-clarity/audience-panel', { title: '' }, [wp.blocks.createBlock('core/paragraph', { placeholder: __('Add content or insert a pattern for this audience.', 'bcgov-clarity') })]); } }); }
            });
            return el(wp.element.Fragment, {},
                el(wp.blockEditor.InspectorControls, {},
                    el(wp.components.PanelBody, { title: __('Audience tabs', 'bcgov-clarity') },
                        el(wp.components.SelectControl, {
                            label: __('Tab appearance', 'bcgov-clarity'), value: props.attributes.presentation,
                            options: [{ label: __('Underlined', 'bcgov-clarity'), value: 'underlined' }, { label: __('Framed', 'bcgov-clarity'), value: 'framed' }],
                            onChange: function (value) { props.setAttributes({ presentation: value }); }
                        }),
                        el(wp.components.TextControl, {
                            label: __('Tab group label', 'bcgov-clarity'), value: props.attributes.label,
                            onChange: function (value) { props.setAttributes({ label: value }); },
                            help: __('Describe this set of tabs for people using assistive technology.', 'bcgov-clarity')
                        }),
                        el('p', {}, __('All tabs stay open while editing. Edit each Tab label and add blocks or patterns beneath it. Preview the page to try switching tabs.', 'bcgov-clarity'))
                    )
                ),
                el('div', inner)
            );
        }),
        save: function (props) {
            return el('div', useBlockProps.save({ className: 'bc-audience-tabs bc-audience-tabs-' + props.attributes.presentation, 'data-tab-label': props.attributes.label }), el(wp.blockEditor.InnerBlocks.Content));
        }
    });

    wp.blocks.registerBlockType('bcgov-clarity/audience-panel', {
        description: __("One named audience tab with editable content. Included with this site's theme.", 'bcgov-clarity'),
        apiVersion: 3, title: __('Audience tab', 'bcgov-clarity'), category: 'bcgov-clarity-components', icon: 'excerpt-view',
        parent: ['bcgov-clarity/audience-tabs'],
        attributes: { headingLevel: { type: 'number', enum: [2, 3, 4, 5, 6], default: 3 }, title: { type: 'string', source: 'html', selector: '.bc-audience-panel-title', default: '' } },
        supports: { html: false, anchor: true, reusable: false },
        edit: editable(function (props) {
            return el(wp.element.Fragment, {}, el(tools.HeadingControls, { value: props.attributes.headingLevel, onChange: function (value) { props.setAttributes({ headingLevel: value }); } }), el('section', useBlockProps({ className: 'bc-audience-panel' }),
                el('div', { className: 'bc-audience-editor-header' },
                    el('span', { className: 'bc-audience-editor-label', 'aria-hidden': true }, __('Tab label', 'bcgov-clarity')),
                    el(wp.blockEditor.RichText, {
                        tagName: 'h' + tools.headingLevel(props.attributes.headingLevel), className: 'bc-audience-panel-title', value: props.attributes.title,
                        identifier: 'title', 'aria-label': __('Tab label', 'bcgov-clarity'),
                        allowedFormats: [], placeholder: __('Name this tab', 'bcgov-clarity'),
                        onChange: function (title) { props.setAttributes({ title: title }); }
                    }),
                    el(tools.ItemActions, { clientId: props.clientId, name: 'bcgov-clarity/audience-panel', label: __('Tab controls', 'bcgov-clarity') })
                ),
                el('div', { className: 'bc-audience-panel-content bc-pattern-flow' }, el(wp.blockEditor.InnerBlocks, {
                    template: [['core/paragraph', { placeholder: __('Add content or insert a pattern for this audience.', 'bcgov-clarity') }]],
                    templateLock: false, renderAppender: wp.blockEditor.InnerBlocks.ButtonBlockAppender
                }))
            ));
        }),
        save: function (props) {
            return el('section', useBlockProps.save({ className: 'bc-audience-panel' }),
                el(wp.blockEditor.RichText.Content, { tagName: 'h' + tools.headingLevel(props.attributes.headingLevel), className: 'bc-audience-panel-title', value: props.attributes.title }),
                el('div', { className: 'bc-audience-panel-content bc-pattern-flow' }, el(wp.blockEditor.InnerBlocks.Content))
            );
        }
    });
})(window.wp);

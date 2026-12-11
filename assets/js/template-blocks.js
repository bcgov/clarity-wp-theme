(function (wp) {
    'use strict';
    var el = wp.element.createElement;
    var ServerSideRender = wp.serverSideRender.default || wp.serverSideRender;
    var IconPicker = window.bcgovClarityEditorTools.IconPicker;
    var IconGraphic = window.bcgovClarityEditorTools.IconGraphic;
    function NavigationCardsPreview(props) {
        var postId = props.context && props.context.postId;
        var state = wp.data.useSelect(function (select) {
            var editor = select('core/editor');
            if (!editor || Number(editor.getCurrentPostId()) !== Number(postId)) return { style: '', guide: '', columns: 0 };
            var meta = editor.getEditedPostAttribute('meta') || {}, style = meta._bc_navigation_cards || 'standard';
            return { style: style, guide: meta._bc_guide_start ? 'yes' : 'no', columns: Number(meta._bc_navigation_columns) === 2 ? 2 : 3 };
        }, [postId]);
        // Keep pending preview responses attached to their original page and layout.
        return el(ServerSideRender, { key: (postId || 0) + ':' + state.style + ':' + state.guide + ':' + state.columns, block: 'bcgov-clarity/child-page-cards', attributes: Object.assign({}, props.attributes, { editorPreview: true, previewStyle: state.style, previewGuide: state.guide, previewColumns: state.columns }), urlQueryArgs: postId ? { post_id: postId } : {}, httpMethod: 'POST' });
    }
    function TitleBlock(props) {
        var a = props.attributes, config = window.bcgovClarityTitleSettings;
        var data = wp.data.useSelect(function (select) {
            var editor = select('core/editor');
            var template = editor && editor.getCurrentPostType && editor.getCurrentPostType() === 'wp_template' ? editor.getEditedPostAttribute('slug') || editor.getCurrentPostId() : '';
            var context = props.context || {};
            var id = (!context.postType || context.postType === 'page') && Number(context.postId) > 0 ? Number(context.postId) : 0;
            if (!id && String(template).split('//').pop() === 'front-page') { id = config.homeId; }
            var page = id ? select('core').getEntityRecord('postType', 'page', id) : null;
            var image = a.imageId ? select('core').getMedia(a.imageId) : null;
            return { id: id, image: image, style: a.presentation || page && page.meta && page.meta._bc_title_style || 'plain' };
        }, [props.context && props.context.postId, a.presentation, a.imageId]);
        var options = [{ label: 'Use page setting', value: '' }].concat(Object.keys(config.styles).filter(Boolean).map(function (value) { return { label: config.styles[value], value: value }; }));
        return el(wp.element.Fragment, {},
            !a.layout && el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Page title' },
                el(wp.components.SelectControl, { label: 'Presentation', value: a.presentation || '', options: options, __next40pxDefaultSize: true, __nextHasNoMarginBottom: true, onChange: function (value) { props.setAttributes({ presentation: value }); } }),
                data.style.indexOf('image-') === 0 && el(wp.element.Fragment, {},
                    data.image && el('img', { className: 'bc-page-image-preview', src: data.image.source_url, alt: '' }),
                    el(wp.blockEditor.MediaUploadCheck, {}, el(wp.blockEditor.MediaUpload, { allowedTypes: ['image'], value: a.imageId || 0, onSelect: function (image) { props.setAttributes({ imageId: image.id }); }, render: function (control) { return el(wp.components.Button, { variant: 'secondary', onClick: control.open }, a.imageId ? 'Change title image' : 'Choose title image'); } })),
                    !!a.imageId && el(wp.components.Button, { variant: 'tertiary', onClick: function () { props.setAttributes({ imageId: 0 }); } }, 'Use page image')
                )
            )),
            el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: 'Page information' },
                el(wp.components.ToggleControl, { label: 'Show Last updated', checked: !!a.showUpdated, __nextHasNoMarginBottom: true, onChange: function (value) { props.setAttributes({ showUpdated: value }); } }),
                el(wp.components.ToggleControl, { label: 'Show audience and applicability', checked: a.showAudience !== false, __nextHasNoMarginBottom: true, onChange: function (value) { props.setAttributes({ showAudience: value }); } })
            )),
            el(wp.blockEditor.InspectorControls, {}, el(wp.components.PanelBody, { title: 'About this block', initialOpen: false },
                el('p', {}, a.layout ? 'The template supplies the title treatment. Edit the title and Short introduction on the page.' : 'Uses the page title and Short introduction. Presentation can inherit the page setting; a selected title image overrides its Page image.')
            )),
            el('div', wp.blockEditor.useBlockProps(), el(ServerSideRender, { block: 'bcgov-clarity/page-title', attributes: a, urlQueryArgs: data.id ? { post_id: data.id } : {}, httpMethod: 'POST' }))
        );
    }
    Object.keys(window.bcgovClarityTemplateBlocks || {}).forEach(function (slug) {
        var settings = window.bcgovClarityTemplateBlocks[slug];
        wp.blocks.registerBlockType('bcgov-clarity/' + slug, {
            apiVersion: 3,
            title: settings.title,
            description: settings.description,
            icon: settings.icon,
            category: settings.category || 'theme',
            usesContext: ['postId', 'postType'],
            attributes: settings.attributes || {},
            supports: settings.supports || { html: false },
            edit: function (props) {
                if (slug === 'page-title') { return el(TitleBlock, props); }
                var postId = props.context && props.context.postId;
                var controls = null;
                if (slug === 'page-information') {
                    controls = el(wp.blockEditor.InspectorControls, {},
                        el(wp.components.PanelBody, { title: 'Page information' },
                            el(wp.components.ToggleControl, {
                                label: 'Show Last updated', checked: !!props.attributes.showUpdated,
                                help: 'Uses the page’s saved modification date.',
                                onChange: function (value) { props.setAttributes({ showUpdated: value }); }
                            }),
                            el(wp.components.ToggleControl, {
                                label: 'Show audience and applicability', checked: props.attributes.showAudience !== false,
                                help: 'Only explicitly selected page terms appear.',
                                onChange: function (value) { props.setAttributes({ showAudience: value }); }
                            })
                        )
                    );
                }
                var fixedNoticeIcon = '';
                if (slug === 'icon') {
                    fixedNoticeIcon = wp.data.useSelect(function (select) {
                        var editor = select('core/block-editor'), parent = editor.getBlock(editor.getBlockRootClientId(props.clientId));
                        return window.bcgovClarityEditorTools.noticeIcon(parent && parent.name === 'core/group' && parent.attributes.className);
                    }, [props.clientId]);
                    var picker = function (close) { return el(IconPicker, {
                        value: props.attributes.icon, options: settings.iconOptions,
                        onChange: function (value) { props.setAttributes({ icon: value }); if (close) { close(); } }
                    }); };
                    controls = !fixedNoticeIcon && el(wp.element.Fragment, {}, el(wp.blockEditor.InspectorControls, {},
                        el(wp.components.PanelBody, { title: 'Icon' },
                            picker()
                        )
                    ), el(wp.blockEditor.BlockControls, {}, el(wp.components.ToolbarGroup, {},
                        el(wp.components.Dropdown, {
                            renderToggle: function (toggle) { return el(wp.components.ToolbarButton, { onClick: toggle.onToggle, 'aria-expanded': toggle.isOpen, label: 'Change icon' }, 'Change icon'); },
                            renderContent: function (dropdown) { return el('div', { className: 'bc-editor-icon-picker' }, picker(dropdown.onClose)); }
                        })
                    )));
                }
                if (slug === 'topic-navigation' || slug === 'page-contents') {
                    var topic = slug === 'topic-navigation';
                    controls = el(wp.blockEditor.InspectorControls, {},
                        el(wp.components.PanelBody, { title: 'Navigation layout' },
                            el(wp.components.SelectControl, {
                                label: 'Presentation',
                                value: props.attributes.presentation,
                                options: topic ? [
                                    { label: 'Topic sidebar', value: 'sidebar' },
                                    { label: 'Browse topic disclosure', value: 'disclosure' }
                                ] : [
                                    { label: 'Inline list', value: 'inline' },
                                    { label: 'Sticky index', value: 'sticky' }
                                ],
                                onChange: function (value) { props.setAttributes({ presentation: value }); }
                            })
                        )
                    );
                }
                var sources = {
                    'child-page-cards': 'Generated from child pages. Edit their titles and Short introduction on those pages.',
                    'page-introduction': 'Edit Short introduction in the page settings.',
                    'last-updated': 'Uses this page’s last saved modification date.',
                    'page-information': 'Uses Written for and Applies to terms from this page.',
                    'page-contents': 'Generated from this page’s Heading 2 sections.',
                    'topic-navigation': 'Generated from published pages and their Page setup settings.',
                    'guide-contents': 'Generated from chapters. Use Parent page and Position in this section to arrange them.',
                    'reading-navigation': 'Uses this page’s Heading 2 sections. Section pages and Guide contents appear by the page title.',
                    'section-menu': 'Section pages or Guide contents for the current page.',
                    'guide-navigation': 'Previous and next links follow the guide’s chapter order.',
                    'breadcrumbs': 'Uses this page’s title and published parent pages.',
                    'footer-feedback': 'Uses the page feedback plugin settings.'
                };
                if (slug === 'child-page-cards' && window.bcgovClarityNavigationCardInspector) {
                    controls = el(window.bcgovClarityNavigationCardInspector, props);
                } else if (sources[slug]) {
                    controls = el(wp.element.Fragment, {}, controls, el(wp.blockEditor.InspectorControls, {},
                        el(wp.components.PanelBody, { title: 'About this block', initialOpen: false }, el('p', {}, sources[slug]))
                    ));
                }
                var preview;
                if (slug === 'icon') {
                    var options = settings.iconOptions || [];
                    var selected = options.find(function (icon) { return icon.value === (fixedNoticeIcon || props.attributes.icon); }) || options.find(function (icon) { return icon.value === 'info'; });
                    preview = el('div', { className: 'bc-component-icon', 'aria-hidden': true }, el(IconGraphic, { icon: selected }));
                } else if (slug === 'child-page-cards') {
                    preview = el(NavigationCardsPreview, props);
                } else {
                    preview = el(ServerSideRender, {
                        block: 'bcgov-clarity/' + slug,
                        attributes: props.attributes,
                        urlQueryArgs: postId ? { post_id: postId } : {},
                        httpMethod: 'POST'
                    });
                }
                return el(wp.element.Fragment, {}, controls,
                    el('div', wp.blockEditor.useBlockProps(), preview)
                );
            },
            save: function () { return null; }
        });
    });
})(window.wp);

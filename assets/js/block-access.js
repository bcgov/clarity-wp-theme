(function (wp) {
    'use strict';
    var config = window.bcgovClarityBlockAccess || {};
    wp.hooks.addFilter('blocks.registerBlockType', 'bcgov-clarity/contextual-components', function (settings, name) {
        if (name === 'bcgov-clarity/child-page-cards') return Object.assign({}, settings, { supports: Object.assign({}, settings.supports, { inserter: false }) });
        if (name === 'bcgov-clarity/icon') {
            return Object.assign({}, settings, { parent: ['core/group', 'bcgov-clarity/step', 'bcgov-clarity/resource-panel', 'bcgov-clarity/audience-panel', 'bcgov-clarity/content-section'] });
        }
        if (name === 'bcgov-clarity/accordion-controls') return Object.assign({}, settings, { parent: ['core/group'] });
        return settings;
    });
    function applyDefaults() {
        var dataTable = (wp.blocks.getBlockVariations('core/table') || []).find(function (v) { return v.name === 'bcgov-clarity-data-table'; });
        if (dataTable) {
            wp.blocks.unregisterBlockVariation('core/table', dataTable.name);
            wp.blocks.registerBlockVariation('core/table', Object.assign({}, dataTable, { isDefault: true }));
        }
        wp.blocks.registerBlockVariation('core/details', {
            name: 'bcgov-clarity-accordion-panel', title: 'Accordion panel', isDefault: true,
            attributes: { className: 'bc-accordion-item', summary: '' },
            innerBlocks: [['core/paragraph']], scope: ['inserter'],
            isActive: function (a) { return (' ' + (a.className || '') + ' ').indexOf(' bc-accordion-item ') !== -1; }
        });
        if (!config.technical) {
            (wp.blocks.getBlockVariations('core/embed') || []).forEach(function (v) {
                if (['youtube', 'vimeo', 'wordpress'].indexOf(v.name) !== -1) return;
                var scopes = (v.scope || ['block', 'inserter']).filter(function (scope) { return scope !== 'inserter'; });
                wp.blocks.unregisterBlockVariation('core/embed', v.name);
                wp.blocks.registerBlockVariation('core/embed', Object.assign({}, v, { scope: scopes }));
            });
        }
    }
    wp.domReady(function () {
        var unsubscribe;
        function ready() {
            var table = (wp.blocks.getBlockVariations('core/table') || []).some(function (v) { return v.name === 'bcgov-clarity-data-table'; });
            if (!table || !wp.blocks.getBlockType('core/details') || !wp.blocks.getBlockType('core/embed')) return false;
            if (unsubscribe) unsubscribe();
            // Registrations may notify subscribers before their variation list is complete.
            Promise.resolve().then(applyDefaults);
            return true;
        }
        if (!ready()) unsubscribe = wp.data.subscribe(ready);
    });
})(window.wp);

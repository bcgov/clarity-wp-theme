(function (wp) {
    'use strict';
    function importedTable(block, node) {
        if (!block || block.name !== 'core/table') return block;
        var a = block.attributes, head = a.head || [], body = a.body || [], foot = a.foot || [];
        if (!head.length && body.length && body[0].cells.every(function (cell) { return cell.tag === 'th'; })) {
            head = [body[0]]; body = body.slice(1);
        }
        var width = (head[0] || body[0] || foot[0] || { cells: [] }).cells.length;
        if (!head.length && width) head = [{ cells: Array.from({ length: width }, function () { return { content: '', tag: 'th', scope: 'col' }; }) }];
        var rowHeaders = body.length > 0 && body.every(function (row) { return row.cells[0] && row.cells[0].tag === 'th'; });
        function rows(items, header, bodySection) {
            return items.map(function (row) { return Object.assign({}, row, { cells: row.cells.map(function (cell, index) {
                var rowHeading = bodySection && rowHeaders && index === 0;
                return Object.assign({}, cell, { tag: header || rowHeading ? 'th' : 'td', scope: header ? 'col' : rowHeading ? 'row' : undefined });
            }) }); });
        }
        var className = (a.className || node.getAttribute('class') || '').split(/\s+/).filter(function (name) { return name && ['is-style-stripes', 'bc-data-table', 'bc-reference-table'].indexOf(name) < 0; }).concat(['bc-reference-table', 'bc-data-table']).join(' ');
        if (rowHeaders && className.indexOf('bc-data-table-row-headers') === -1) className += ' bc-data-table-row-headers';
        // The native raw handler copies the source class back after this transform.
        node.setAttribute('class', className);
        return wp.blocks.cloneBlock(block, { className: className, hasFixedLayout: false, head: rows(head, true), body: rows(body, false, true), foot: rows(foot, false), metadata: Object.assign({}, a.metadata || {}, { name: (a.metadata || {}).name || 'Data table', bcDataTable: true }) });
    }
    wp.hooks.addFilter('blocks.registerBlockType', 'bcgov-clarity/pasted-data-tables', function (settings, name) {
        if (name !== 'core/table' || !settings.transforms) return settings;
        return Object.assign({}, settings, { transforms: Object.assign({}, settings.transforms, { from: (settings.transforms.from || []).map(function (transform) {
            if (transform.type !== 'raw' || typeof transform.transform !== 'function') return transform;
            return Object.assign({}, transform, { transform: function (node, handler) { return importedTable(transform.transform(node, handler), node); } });
        }) }) });
    });
})(window.wp);

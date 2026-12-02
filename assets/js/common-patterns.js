(function (wp) {
    'use strict';
    var label = (window.bcgovClarityCommonPatterns || {}).label;
    if (!label) return;
    var roots = '.block-editor-inserter__category-tablist, .block-editor-block-patterns-explorer__sidebar__categories-list, .block-editor-inserter__mobile-tab-navigation';
    var queued = false, bound = new WeakSet();
    function buttons(parent) {
        return Array.from(parent.children).filter(function (item) { return item.tagName === 'BUTTON' && !item.disabled && !item.hidden; });
    }
    function pin() {
        document.querySelectorAll(roots).forEach(function (root) {
            var choices = Array.from(root.querySelectorAll('button'));
            var common = choices.find(function (button) { return button.textContent.trim() === label; });
            var all = choices.find(function (button) { return /allPatterns/.test(button.id) || button.textContent.trim() === wp.i18n._x('All', 'patterns'); });
            if (!common || !all || common.parentElement !== all.parentElement) return;
            var parent = common.parentElement;
            if (all.nextElementSibling !== common) { parent.insertBefore(common, all.nextSibling); }
            // Native tabs retain click/Enter/Space activation. Arrow focus follows DOM order.
            if (parent.getAttribute('role') === 'tablist' && !bound.has(parent)) {
                bound.add(parent);
                parent.addEventListener('keydown', function (event) {
                    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                    var keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
                    if (keys.indexOf(event.key) === -1) return;
                    var items = buttons(parent), current = items.indexOf(event.target);
                    if (current === -1 || !items.length) return;
                    var index = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
                    event.preventDefault(); event.stopPropagation(); items[index].focus();
                }, true);
            }
        });
    }
    function schedule() {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(function () { queued = false; pin(); });
    }
    wp.domReady(function () {
        pin();
        var observer = new MutationObserver(function (records) {
            var relevant = records.some(function (record) {
                if (record.target.nodeType === 1 && record.target.closest(roots)) return true;
                return Array.from(record.addedNodes).some(function (node) { return node.nodeType === 1 && (node.matches(roots) || node.querySelector(roots)); });
            });
            if (relevant) schedule();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    });
})(window.wp);

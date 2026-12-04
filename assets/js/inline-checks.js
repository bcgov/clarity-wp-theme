(function (wp) {
    'use strict';
    var excluded = '.bc-editor-add,.bc-editor-item-actions,.block-list-appender,.block-editor-block-toolbar,.block-editor-block-preview__container,.components-popover';
    var headingSelector = 'h1,h2,h3,h4,h5,h6';
    function __(text) { return wp.i18n.__(text, 'bcgov-clarity'); }
    function clean(value) { return String(value || '').replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ').trim(); }
    function visibleText(node) {
        if (node.getAttribute('data-empty') === 'true') return '';
        if (!node.querySelector('[data-rich-text-placeholder]')) return clean(node.textContent);
        var copy = node.cloneNode(true);
        copy.querySelectorAll('[data-rich-text-placeholder]').forEach(function (item) { item.remove(); });
        return clean(copy.textContent);
    }
    function isHeading(node) {
        if (node.closest(excluded)) return false;
        var section = node.closest('.bc-content-section-editor');
        if (section) {
            var mode = section.closest('.bc-content-sections-accordion,.bc-content-sections-tabs,.bc-content-sections-icons');
            var body = section.querySelector('.bc-content-section-editor-body');
            // Converted accordion titles are summary labels on the published page.
            if (mode && mode.classList.contains('bc-content-sections-accordion') && body && !body.contains(node)) return false;
        }
        return !!visibleText(node);
    }
    // Text checks use the canvas. These attributes also change issues without text edits.
    var inputBlockNames = ['bcgov-clarity/featured-update', 'bcgov-clarity/content-sections'];
    function checkInputs(editor) {
        var inputs = {};
        editor.getBlocksByName(inputBlockNames).forEach(function (id) {
            var attributes = editor.getBlockAttributes(id);
            if (!attributes) return;
            if (editor.getBlockName(id) === 'bcgov-clarity/content-sections') inputs[id] = attributes.presentation || 'accordion';
            else if (clean(attributes.url) === '#') inputs[id] = '#';
        });
        return inputs;
    }
    function issues(root, inputs) {
        var result = new Map(), previous = 1;
        function add(node, kind, message) {
            var heading = node.closest(headingSelector);
            var target = heading && root.contains(heading) ? heading : node;
            if (!result.has(target)) result.set(target, { target: target, kinds: new Set(), messages: [] });
            var item = result.get(target); item.kinds.add(kind);
            if (item.messages.indexOf(message) === -1) item.messages.push(message);
        }
        root.querySelectorAll(headingSelector).forEach(function (node) {
            if (!isHeading(node)) return;
            var level = Number(node.tagName.slice(1));
            if (level > previous + 1) add(node, 'heading', wp.i18n.sprintf(__('Heading %1$d follows Heading %2$d. Check for a missing heading level.'), level, previous));
            previous = level;
        });
        root.querySelectorAll('a[href]').forEach(function (node) {
            if (node.closest(excluded) || clean(node.getAttribute('href')) !== '#') return;
            var label = visibleText(node);
            add(node, 'link', label ? wp.i18n.sprintf(__('“%s” links to #. Add a destination or confirm that it should go to the top of the page.'), label) : __('This link points to #. Add a destination or confirm that it should go to the top of the page.'));
        });
        // Featured update stores its destination separately from the editable title.
        root.querySelectorAll('[data-type="bcgov-clarity/featured-update"]').forEach(function (node) {
            if (inputs && inputs[node.getAttribute('data-block')] === '#') {
                var title = node.querySelector('.bc-featured-title');
                if (title) add(title, 'link', __('This update links to #. Add its destination in Component settings.'));
            }
        });
        return Array.from(result.values());
    }
    function textRects(node) {
        var range = node.ownerDocument.createRange(); range.selectNodeContents(node);
        var rects = Array.from(range.getClientRects()).filter(function (rect) { return rect.width && rect.height; });
        return rects.length ? rects : Array.from(node.getClientRects()).filter(function (rect) { return rect.width && rect.height; });
    }
    function viewport(doc) {
        var win = doc.defaultView, bounds = { left: 0, top: 0, right: win.innerWidth, bottom: win.innerHeight };
        var frame = win.frameElement;
        if (frame) {
            var outer = frame.getBoundingClientRect(), parent = frame.ownerDocument.defaultView;
            var clip = { left: 0, top: 0, right: parent.innerWidth, bottom: parent.innerHeight };
            for (var node = frame.parentElement; node; node = node.parentElement) {
                var css = parent.getComputedStyle(node);
                if (!/(auto|scroll|hidden|clip)/.test(css.overflow + css.overflowY + css.overflowX)) continue;
                var rect = node.getBoundingClientRect();
                clip.left = Math.max(clip.left, rect.left); clip.top = Math.max(clip.top, rect.top);
                clip.right = Math.min(clip.right, rect.right); clip.bottom = Math.min(clip.bottom, rect.bottom);
            }
            var scale = outer.width / frame.offsetWidth || 1;
            bounds.left = Math.max(0, (clip.left - outer.left) / scale); bounds.top = Math.max(0, (clip.top - outer.top) / scale);
            bounds.right = Math.min(bounds.right, (clip.right - outer.left) / scale); bounds.bottom = Math.min(bounds.bottom, (clip.bottom - outer.top) / scale);
        }
        return bounds;
    }
    function attach(doc, root, getInputs) {
        var win = doc.defaultView, destroyed = false, timer = null, frame = null, composing = false, active = null, hideTimer = null, found = [], buttons = new Map();
        var layer = doc.createElement('div'); layer.className = 'bc-inline-checks'; layer.setAttribute('data-bc-inline-ui', 'true');
        var tooltip = doc.createElement('div'); tooltip.className = 'bc-inline-check-tooltip'; var suffix = 0; while (doc.getElementById('bc-inline-check-tooltip-' + suffix)) suffix++; tooltip.id = 'bc-inline-check-tooltip-' + suffix; tooltip.setAttribute('role', 'tooltip'); tooltip.hidden = true; layer.appendChild(tooltip);
        doc.body.appendChild(layer);
        var style = null;
        if (window.bcgovClarityInlineChecksStyle && !doc.getElementById('bcgov-clarity-inline-checks-css')) {
            layer.hidden = true;
            style = doc.createElement('link'); style.addEventListener('load', function () { if (!destroyed) { layer.hidden = false; schedulePosition(); } }); style.rel = 'stylesheet'; style.href = window.bcgovClarityInlineChecksStyle; style.setAttribute('data-bc-inline-check-style', 'true'); doc.head.appendChild(style);
        }
        function hide() {
            active = null; tooltip.hidden = true;
            layer.querySelectorAll('.bc-inline-check-highlight').forEach(function (node) { node.remove(); });
            buttons.forEach(function (item) { item.button.removeAttribute('aria-describedby'); });
        }
        function placeTooltip() {
            if (!active || tooltip.hidden) return;
            var origin = layer.getBoundingClientRect(), visible = viewport(doc), button = active.button.getBoundingClientRect();
            var box = tooltip.getBoundingClientRect();
            var x = Math.min(Math.max(visible.left + 4, button.left), Math.max(visible.left + 4, visible.right - box.width - 4));
            var y = button.bottom + 4;
            if (y + box.height > visible.bottom - 4 && button.top - box.height - 4 >= visible.top) y = button.top - box.height - 4;
            tooltip.style.left = (x - origin.left) + 'px'; tooltip.style.top = (y - origin.top) + 'px';
            layer.querySelectorAll('.bc-inline-check-highlight').forEach(function (node) { node.remove(); });
            active.targets.forEach(function (target) { textRects(target).forEach(function (rect) {
                var highlight = doc.createElement('div'); highlight.className = 'bc-inline-check-highlight';
                highlight.style.cssText = 'left:' + (rect.left - origin.left) + 'px;top:' + (rect.top - origin.top) + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px;'; layer.appendChild(highlight);
            }); });
        }
        function show(item) {
            if (hideTimer !== null) { win.clearTimeout(hideTimer); hideTimer = null; }
            active = item; tooltip.textContent = item.messages.join('\n'); tooltip.hidden = false;
            item.button.setAttribute('aria-describedby', tooltip.id); placeTooltip();
        }
        function laterHide() { if (hideTimer !== null) win.clearTimeout(hideTimer); hideTimer = win.setTimeout(function () { hideTimer = null; if (active && (doc.activeElement === active.button || active.button.matches(':hover') || tooltip.matches(':hover'))) return; hide(); }, 100); }
        tooltip.addEventListener('mouseenter', function () { if (hideTimer !== null) win.clearTimeout(hideTimer); }); tooltip.addEventListener('mouseleave', laterHide);
        function position() {
            frame = null; if (destroyed) return;
            var origin = layer.getBoundingClientRect(), groups = [];
            found.forEach(function (issue) {
                if (!issue.target.isConnected) return;
                var rects = textRects(issue.target); if (!rects.length) return;
                var rect = rects[0], block = issue.target.closest('[data-block]') || issue.target;
                var left = Math.max(0, block.getBoundingClientRect().left - origin.left - 28), top = rect.top - origin.top + (rect.height - 24) / 2;
                var group = groups.find(function (item) { return Math.abs(item.left - left) < 20 && Math.abs(item.top - top) < 20; });
                if (!group) { group = { key: issue.target, targets: [], messages: [], kinds: new Set(), left: left, top: top }; groups.push(group); }
                group.targets.push(issue.target); issue.kinds.forEach(function (kind) { group.kinds.add(kind); });
                issue.messages.forEach(function (message) { if (group.messages.indexOf(message) === -1) group.messages.push(message); });
            });
            var retained = new Set();
            groups.forEach(function (group) {
                var item = buttons.get(group.key);
                if (!item) {
                    var button = doc.createElement('button'); button.type = 'button'; button.className = 'bc-inline-check-button';
                    var symbol = doc.createElement('span'); symbol.textContent = '!'; symbol.setAttribute('aria-hidden', 'true'); button.appendChild(symbol); layer.appendChild(button);
                    item = { button: button }; buttons.set(group.key, item);
                    button.addEventListener('mouseenter', function () { show(item); }); button.addEventListener('mouseleave', laterHide);
                    button.addEventListener('focus', function () { show(item); }); button.addEventListener('blur', laterHide);
                    button.addEventListener('mousedown', function (event) { event.preventDefault(); });
                    button.addEventListener('click', function () { if (active === item && !tooltip.hidden) hide(); else show(item); });
                }
                Object.assign(item, group); retained.add(group.key);
                if (active === item && !tooltip.hidden) tooltip.textContent = item.messages.join('\n');
                item.button.style.left = group.left + 'px'; item.button.style.top = group.top + 'px';
                item.button.dataset.bcCheck = Array.from(group.kinds).join(' ');
                item.button.setAttribute('aria-label', group.messages.length > 1 ? wp.i18n.sprintf(__('%d editing suggestions'), group.messages.length) : group.kinds.has('heading') ? __('Check heading level') : __('Check link destination'));
            });
            buttons.forEach(function (item, key) { if (!retained.has(key)) { if (active === item) hide(); item.button.remove(); buttons.delete(key); } });
            placeTooltip();
        }
        function schedulePosition() { if (!destroyed && frame === null) frame = win.requestAnimationFrame(position); }
        function scan() { timer = null; if (destroyed || composing) return; found = issues(root, getInputs()); schedulePosition(); }
        function schedule() { if (timer !== null) win.clearTimeout(timer); timer = win.setTimeout(scan, 150); }
        var observer = new win.MutationObserver(function (records) {
            if (records.some(function (record) { var target = record.target.nodeType === 1 ? record.target : record.target.parentElement; return target && !target.closest(excluded); })) schedule();
        });
        observer.observe(root, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['href', 'open'] });
        var resize = win.ResizeObserver ? new win.ResizeObserver(schedulePosition) : null; if (resize) resize.observe(root);
        function startComposition() { composing = true; }
        function endComposition() { composing = false; schedule(); }
        function escape(event) { if (event.key === 'Escape' && active) { hide(); event.preventDefault(); event.stopPropagation(); } }
        doc.addEventListener('scroll', schedulePosition, true); win.addEventListener('resize', schedulePosition); doc.addEventListener('keydown', escape, true);
        root.addEventListener('compositionstart', startComposition); root.addEventListener('compositionend', endComposition);
        schedule();
        return { root: root, doc: doc, schedule: schedule, position: schedulePosition, destroy: function () {
            destroyed = true; observer.disconnect(); if (resize) resize.disconnect(); if (timer !== null) win.clearTimeout(timer); if (frame !== null) win.cancelAnimationFrame(frame); if (hideTimer !== null) win.clearTimeout(hideTimer);
            doc.removeEventListener('scroll', schedulePosition, true); win.removeEventListener('resize', schedulePosition); doc.removeEventListener('keydown', escape, true);
            root.removeEventListener('compositionstart', startComposition); root.removeEventListener('compositionend', endComposition); layer.remove(); if (style) style.remove();
        } };
    }
    function InlineChecks() {
        var inputs = wp.data.useSelect(function (select) { return checkInputs(select('core/block-editor')); }, []);
        var state = wp.element.useRef({ inputs: inputs, controller: null }); state.current.inputs = inputs;
        wp.element.useEffect(function () {
            var current = state.current, queued = null, canvas = null, watched = null, canvasObserver = null;
            function mount() {
                queued = null;
                var next = document.querySelector('iframe[name="editor-canvas"]'), doc;
                try { doc = next ? next.contentDocument : document; } catch (error) { return; }
                if (next !== canvas) { if (canvas) canvas.removeEventListener('load', schedule); canvas = next; if (canvas) canvas.addEventListener('load', schedule); }
                if (doc !== watched && doc && doc.body) {
                    if (canvasObserver) canvasObserver.disconnect(); watched = doc;
                    if (doc !== document) { canvasObserver = new doc.defaultView.MutationObserver(function () { if (!current.controller || !current.controller.root.isConnected) schedule(); }); canvasObserver.observe(doc.body, { childList: true, subtree: true }); }
                }
                var root = doc && doc.querySelector('.editor-styles-wrapper .block-editor-block-list__layout, .block-editor-block-list__layout');
                if (current.controller && (current.controller.root !== root || !root || !root.isConnected)) { current.controller.destroy(); current.controller = null; }
                if (root && !current.controller) current.controller = attach(doc, root, function () { return current.inputs; });
            }
            function schedule() { if (queued === null) queued = window.requestAnimationFrame(mount); }
            var observer = new MutationObserver(function (records) {
                if (!current.controller || !current.controller.root.isConnected || records.some(function (record) { return Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(function (node) { return node.nodeType === 1 && (node.matches('iframe[name="editor-canvas"]') || node.querySelector('iframe[name="editor-canvas"]')); }); })) schedule();
            });
            function reposition() { if (current.controller) current.controller.position(); }
            observer.observe(document.body, { childList: true, subtree: true }); document.addEventListener('scroll', reposition, true); window.addEventListener('resize', reposition); mount();
            return function () { observer.disconnect(); if (canvasObserver) canvasObserver.disconnect(); if (queued !== null) window.cancelAnimationFrame(queued); if (canvas) canvas.removeEventListener('load', schedule); document.removeEventListener('scroll', reposition, true); window.removeEventListener('resize', reposition); if (current.controller) current.controller.destroy(); current.controller = null; };
        }, []);
        wp.element.useEffect(function () { if (state.current.controller) state.current.controller.schedule(); }, [inputs]);
        return null;
    }
        wp.plugins.registerPlugin('bcgov-clarity-inline-checks', { render: InlineChecks });
})(window.wp);

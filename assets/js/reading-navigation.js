(function () {
    'use strict';

    var desktop = window.matchMedia('(min-width: 901px)');
    var controllers = [], queued = false;
    function targetFor(hash) {
        try { return document.getElementById(decodeURIComponent(hash.replace(/^#/, ''))); }
        catch (error) { return null; }
    }
    function focusVisible(element) {
        if (!element) { return; }
        element.focus({ preventScroll: true });
        var rect = element.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) { element.scrollIntoView({ block: 'nearest' }); }
    }
    var sizingNeeded = true;
    function resizeNavigation() {
        sizingNeeded = true;
        schedule();
    }
    function schedule() {
        if (!controllers.length || queued) { return; }
        queued = true;
        window.requestAnimationFrame(function () {
            queued = false;
            var resize = sizingNeeded;
            sizingNeeded = false;
            controllers.forEach(function (controller) { controller.track(resize); });
        });
    }

    // Enhance the standard layouts in place, including templates saved before the split.
    // The original title disclosure remains usable if scripts are unavailable.
    function sectionRail(details, trigger, sync) {
        var title = details.closest('.bc-layout-title');
        var shell = title && title.closest('.bc-page-shell');
        var layout = shell && shell.querySelector(':scope > .bc-reading-layout');
        if (!layout || !trigger || !trigger.closest('.bc-title-navigation-control')) { return; }
        var wrapper = title.closest('.bc-reading-title');
        if (!wrapper && title.parentElement === shell && layout.classList.contains('bc-navigation-reading-layout')) {
            wrapper = document.createElement('div');
            wrapper.className = 'bc-reading-title';
            layout.prepend(wrapper);
            wrapper.appendChild(title);
        }
        if (!wrapper || wrapper.parentElement !== layout) { return; }
        var side = document.createElement('div');
        side.className = 'bc-section-rail';
        var control = trigger.closest('.bc-title-navigation-control');
        var panel = details.closest('.bc-title-navigation-panel');
        var guide = !!control.querySelector('.bc-guide-position');
        if (guide) { side.classList.add('bc-chapter-rail'); }
        var label = trigger.textContent.trim();
        var mobileOpen = false, collapsed = false, wide = false;
        layout.classList.add('has-section-rail');
        side.append(control, panel);
        function update() {
            var name = details.open ? trigger.dataset.hideLabel : trigger.dataset.showLabel;
            trigger.setAttribute('aria-label', wide ? name : label);
            trigger.title = wide ? name : '';
            layout.classList.toggle('is-section-collapsed', wide && !details.open);
            if (!details.open || !wide) { side.style.marginBlockStart = ''; }
            sync();
        }
        function placeSection() {
            var focused = side.contains(document.activeElement) && document.activeElement;
            wide = desktop.matches;
            if (wide) { layout.prepend(side); } else { wrapper.after(side); }
            details.open = wide ? !collapsed : mobileOpen;
            update();
            if (focused) { focusVisible(details.open ? focused : trigger); }
        }
        function toggle(open) {
            var buttonRect = trigger.getBoundingClientRect();
            var marker = wide && Array.from(layout.querySelectorAll('.bc-reading-body :is(h2,h3,p,li)')).find(function (node) {
                return node.getBoundingClientRect().bottom > buttonRect.bottom;
            });
            var before = marker && marker.getBoundingClientRect().top;
            if (wide) { collapsed = !open; } else { mobileOpen = open; }
            details.open = open;
            update();
            if (marker && window.scrollY && side.getBoundingClientRect().top < 0) {
                window.scrollBy({ top: marker.getBoundingClientRect().top - before, behavior: 'instant' });
            }
            // Bring the tree into view on reopening, then let it travel with the article.
            if (wide && open) {
                side.style.marginBlockStart = Math.max(0, buttonRect.top - wrapper.getBoundingClientRect().top) + 'px';
            }
        }
        controllers.push({ track: function () {
            if (!wide || !side.style.marginBlockStart) { return; }
            var top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bc-sticky-offset')) || 24;
            var limit = Math.max(0, top - wrapper.getBoundingClientRect().top);
            if (limit < parseFloat(side.style.marginBlockStart)) { side.style.marginBlockStart = limit + 'px'; }
        } });
        desktop.addEventListener('change', placeSection);
        placeSection();
        return toggle;
    }

    document.querySelectorAll('[data-reading-section-disclosure]').forEach(function (details) {
        var summary = details.querySelector('summary');
        var trigger = Array.from(document.querySelectorAll('[data-reading-section-trigger]')).find(function (button) { return button.dataset.readingSectionTrigger === details.id; });
        function sync() {
            if (trigger) { trigger.setAttribute('aria-expanded', String(details.open)); }
            resizeNavigation();
        }
        var toggleRail;
        function setOpen(open) {
            if (toggleRail) { toggleRail(open); }
            else { details.open = open; sync(); }
        }
        function close() {
            setOpen(false);
            focusVisible(trigger || summary);
        }
        if (trigger && summary) {
            trigger.hidden = false;
            summary.hidden = true;
            details.classList.add('is-title-navigation-enhanced');
            toggleRail = sectionRail(details, trigger, sync);
            trigger.addEventListener('click', function () { setOpen(!details.open); });
            trigger.addEventListener('keydown', function (event) {
                if (event.key === 'Escape' && details.open) { event.preventDefault(); close(); }
            });
        }
        details.addEventListener('toggle', sync);
        details.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && details.open) { event.preventDefault(); event.stopPropagation(); close(); }
        });
        details.querySelectorAll('[data-bc-branch-toggle]').forEach(function (button) {
            var panel = document.getElementById(button.getAttribute('aria-controls'));
            if (!panel) { return; }
            function expand(open) {
                panel.hidden = !open;
                button.setAttribute('aria-expanded', String(open));
                button.setAttribute('aria-label', open ? button.dataset.hideLabel : button.dataset.showLabel);
            }
            expand(button.dataset.bcOpen === 'true');
            button.hidden = false;
            button.addEventListener('click', function () { expand(button.getAttribute('aria-expanded') !== 'true'); });
        });
        function sectionHash() {
            if (targetFor(window.location.hash) === summary) {
                setOpen(true);
                sync();
                focusVisible(trigger || summary);
            }
        }
        window.addEventListener('hashchange', sectionHash);
        sync(); sectionHash();
    });

    document.querySelectorAll('[data-bc-reading-navigation]').forEach(function (host) {
        var layout = host.closest('.bc-reading-layout');
        var pagePane = host.querySelector('.bc-reading-page-pane');
        if (!pagePane) { host.hidden = true; return; }
        var pageDetails = pagePane.querySelector('details');
        var pageLabel = pagePane.querySelector('[data-reading-page-title]');
        var isDesktop = false, placed = false, pageMobileOpen = false, active = null;
        var entries = Array.from(pagePane.querySelectorAll('a[href^="#"]')).map(function (link) {
            return { link: link, target: targetFor(link.hash) };
        }).filter(function (entry) { return entry.target; });

        function sizeNavigation() {
            if (!isDesktop || !layout) { return; }
            var title = layout.querySelector('.bc-reading-title'), body = layout.querySelector('.bc-reading-body');
            if (title && body) {
                var intro = title.querySelector('.bc-page-introduction');
                var rail = host.closest('.bc-reading-rail');
                if (rail) {
                    var inset = Math.round((intro || title.querySelector('h1') || title).getBoundingClientRect()[intro ? 'top' : 'bottom'] - title.getBoundingClientRect().top) + 'px';
                    if (rail.style.getPropertyValue('--bc-index-inset') !== inset) { rail.style.setProperty('--bc-index-inset', inset); }
                }
                var gap = parseFloat(getComputedStyle(layout).rowGap) || 0;
                var value = Math.ceil(Math.max(180, title.getBoundingClientRect().height + body.getBoundingClientRect().height + gap)) + 'px';
                if (host.style.getPropertyValue('--bc-reading-content-height') !== value) { host.style.setProperty('--bc-reading-content-height', value); }
            }
        }
        pageDetails.addEventListener('toggle', function () {
            if (!isDesktop) { pageMobileOpen = pageDetails.open; }
            schedule();
        });
        function place() {
            var focused = document.activeElement, focusPage = pagePane.contains(focused);
            if (placed && !isDesktop) { pageMobileOpen = pageDetails.open; }
            isDesktop = desktop.matches; placed = true;
            host.classList.toggle('is-desktop-navigation', isDesktop);
            if (pageLabel) { pageLabel.hidden = !isDesktop; }
            if (focusPage) { pageMobileOpen = true; }
            pageDetails.open = isDesktop || pageMobileOpen;
            if (focusPage && isDesktop && focused.tagName === 'SUMMARY') { focusVisible(pagePane.querySelector('a')); }
            resizeNavigation();
        }
        pagePane.addEventListener('click', function (event) {
            var link = event.target.closest('a[href^="#"]');
            if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
            var target = targetFor(link.hash);
            if (!target) { return; }
            if (!isDesktop) { pageDetails.open = false; pageMobileOpen = false; }
            window.requestAnimationFrame(function () {
                if (!target.hasAttribute('tabindex')) {
                    target.setAttribute('tabindex', '-1');
                    target.addEventListener('blur', function () { target.removeAttribute('tabindex'); }, { once: true });
                }
                target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'start' });
            });
        });
        pagePane.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !isDesktop) { pageDetails.open = false; pageMobileOpen = false; focusVisible(pageDetails.querySelector('summary')); }
        });

        var ordered = false;
        function sectionAtScroll(offset, padding, resize) {
            // Read live geometry so a returning header or a shifting paragraph
            // cannot leave a stored scroll position out of date.
            var previousTop = -Infinity, previousMargin;
            function reached(index, checkOrder) {
                var target = entries[index].target;
                var rect = target.getBoundingClientRect();
                var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
                if (checkOrder) {
                    if (!rect.height || rect.top < previousTop || (index && margin !== previousMargin)) { ordered = false; }
                    previousTop = rect.top;
                    previousMargin = margin;
                }
                return rect.top <= Math.max(offset + 16, padding + margin + 2);
            }
            if (resize || !ordered) {
                // Hidden headings, columns and custom margins can break visual
                // order. Keep the last matching link in document order there.
                ordered = true;
                var current = 0;
                for (var i = 0; i < entries.length; i++) {
                    if (reached(i, true)) { current = i; }
                }
                return current;
            }

            // The first link stays current until the second heading passes.
            // Usually the current and next headings still bracket the reader.
            var low = 0, high = entries.length;
            if (active > 0 && !reached(active)) {
                high = active;
            } else if (active + 1 < high && reached(active + 1)) {
                low = active + 1;
            } else {
                return active;
            }
            // A jump can skip many sections in either direction.
            while (high - low > 1) {
                var middle = Math.floor((low + high) / 2);
                if (reached(middle)) { low = middle; } else { high = middle; }
            }
            return low;
        }

        function track(resize) {
            if (!isDesktop && !pageDetails.open) { ordered = false; return; }
            if (resize) { sizeNavigation(); }
            if (!entries.length) { return; }
            var rootStyle = getComputedStyle(document.documentElement);
            var offset = parseFloat(rootStyle.getPropertyValue('--bc-sticky-offset')) || 24;
            var padding = parseFloat(rootStyle.scrollPaddingTop) || 0;
            var current = sectionAtScroll(offset, padding, resize);
            var last = entries.length - 1, scroller = document.scrollingElement || document.documentElement;
            if (Math.ceil(window.scrollY + window.innerHeight) >= scroller.scrollHeight - 2 && entries[last].target.getBoundingClientRect().top < window.innerHeight) { current = last; }
            if (active !== current) {
                if (active === null) { entries.forEach(function (entry) { entry.link.removeAttribute('aria-current'); }); }
                else { entries[active].link.removeAttribute('aria-current'); }
                entries[current].link.setAttribute('aria-current', 'location');
                active = current;
            }
            if (isDesktop && !pagePane.contains(document.activeElement)) {
                var rect = entries[current].link.getBoundingClientRect(), bounds = pageDetails.getBoundingClientRect();
                if (rect.bottom > bounds.bottom) { pageDetails.scrollTop += rect.bottom - bounds.bottom; }
                else if (rect.top < bounds.top) { pageDetails.scrollTop -= bounds.top - rect.top; }
            }
        }
        if (desktop.addEventListener) { desktop.addEventListener('change', place); }
        else { desktop.addListener(place); }
        controllers.push({ track: track }); place();
        // A tab switch can move headings without changing the article height.
        var body = layout && layout.querySelector('.bc-reading-body');
        if (body && window.MutationObserver) {
            new MutationObserver(resizeNavigation).observe(body, {
                subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'open', 'class', 'style']
            });
        }
        if (window.ResizeObserver && layout) {
            var observer = new ResizeObserver(resizeNavigation);
            layout.querySelectorAll('.bc-reading-title, .bc-reading-body').forEach(function (element) { observer.observe(element); });
        }
    });
    window.addEventListener('bc-header-change', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', resizeNavigation); window.addEventListener('hashchange', schedule); window.addEventListener('load', resizeNavigation);
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(resizeNavigation); }
    schedule();
})();

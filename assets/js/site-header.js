(function () {
    'use strict';

    var brand = document.querySelector('.bc-site-header');
    var header = brand && (brand.closest('header') || brand.closest('.wp-block-template-part'));
    if (!header || !header.querySelector('[data-bc-mega]')) { return; }

    var root = document.documentElement;
    var admin = document.getElementById('wpadminbar');
    var previous = Math.max(0, window.scrollY);
    var travel = 0, direction = 0, scheduled = false, hidden = false;
    var height = 0, adminOffset = -1, offset = -1;
    header.classList.add('bc-returning-header');

    function protectedHeader() {
        return header.contains(document.activeElement) || !!header.querySelector('[aria-expanded="true"], details[open]');
    }
    function update(forceVisible) {
        scheduled = false;
        var y = Math.max(0, window.scrollY);
        var delta = y - previous;
        var nextDirection = Math.sign(delta);
        if (nextDirection && nextDirection !== direction) { travel = 0; direction = nextDirection; }
        travel += Math.abs(delta);
        previous = y;
        var nextAdmin = admin ? Math.max(0, admin.getBoundingClientRect().bottom) : 0;
        if (nextAdmin !== adminOffset) {
            adminOffset = nextAdmin;
            root.style.setProperty('--bc-admin-offset', adminOffset + 'px');
        }
        height = header.offsetHeight;
        // Very short screens or unusually tall custom headers keep normal page scrolling.
        var staticHeader = height + adminOffset > window.innerHeight * 0.7;
        header.classList.toggle('is-header-static', staticHeader);
        if (forceVisible || staticHeader || y < height || protectedHeader()) { hidden = false; travel = 0; }
        else if (travel >= 24) { hidden = direction > 0; travel = 0; }
        header.classList.toggle('is-header-hidden', hidden);
        var nextOffset = adminOffset + (hidden || staticHeader ? 0 : height);
        if (nextOffset !== offset) {
            offset = nextOffset;
            root.style.setProperty('--bc-header-offset', offset + 'px');
            // Let the reading rail update even when the header changes without a scroll.
            window.dispatchEvent(new Event('bc-header-change'));
        }
    }
    function schedule() {
        if (!scheduled) { scheduled = true; window.requestAnimationFrame(function () { update(false); }); }
    }
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', function () { update(true); });
    header.addEventListener('focusin', function () { update(true); });
    header.addEventListener('focusout', schedule);
    // Reveal before native same-page anchor scrolling computes its destination.
    document.addEventListener('click', function (event) {
        var link = event.target.closest && event.target.closest('a[href]');
        if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return; }
        if (link.hash && link.origin === window.location.origin && link.pathname === window.location.pathname && link.search === window.location.search) { update(true); }
    }, true);
    window.addEventListener('hashchange', function () {
        var target;
        try { target = document.getElementById(decodeURIComponent(window.location.hash.slice(1))); }
        catch (error) { return; }
        if (!target) { return; }
        update(true);
        // History and scripted hash changes also need the newly visible offset.
        window.requestAnimationFrame(function () { target.scrollIntoView({ block: 'start', behavior: 'instant' }); });
    });
    if (window.ResizeObserver) { new ResizeObserver(schedule).observe(header); }
    if (window.MutationObserver) {
        new MutationObserver(schedule).observe(header, { subtree: true, attributes: true, attributeFilter: ['aria-expanded', 'open'] });
    }
    update(true);
})();

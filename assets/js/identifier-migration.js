(function () {
    'use strict';
    var config = window.bcgovClarityIdentifierMigration, __ = window.wp.i18n.__, sprintf = window.wp.i18n.sprintf;
    var scan = document.getElementById('bcgov-clarity-scan'), restore = document.getElementById('bcgov-clarity-restore-scan');
    if (!config || !scan || !restore) return;
    var status = document.getElementById('bcgov-clarity-update-status'), results = document.getElementById('bcgov-clarity-update-results');
    var confirm = document.getElementById('bcgov-clarity-update-confirm'), apply = document.getElementById('bcgov-clarity-update-apply');
    var job = null, busy = false;
    function label(value) { return __(value, 'bcgov-clarity'); }
    function controls() {
        scan.disabled = restore.disabled = busy;
        confirm.disabled = busy || !job || job.state !== 'ready' || !job.matched;
        apply.disabled = confirm.disabled || !confirm.checked;
        apply.textContent = job && job.mode === 'restore' ? label('Restore unchanged records') : label('Update saved identifiers');
    }
    function node(tag, text) { var el = document.createElement(tag); if (text !== undefined) el.textContent = text; return el; }
    function render() {
        results.replaceChildren();
        var title = node('h2', job.mode === 'restore' ? label('Restore preview') : label('Update preview'));
        title.tabIndex = -1; results.appendChild(title);
        results.appendChild(node('p', sprintf(label('%d matching records; %d updated or restored; %d skipped.'), job.matched, job.changed, job.skipped)));
        if (job.mode === 'restore') results.appendChild(node('p', label('Restoring brings back the previous technical names. Use this when reverting the theme; records edited after conversion will be skipped.')));
        if (job.preview.length) {
            var table = node('table'); table.className = 'widefat striped';
            var head = node('thead'), row = node('tr');
            [label('Record'), label('Type'), label('Status')].forEach(function (text) { var cell = node('th', text); cell.scope = 'col'; row.appendChild(cell); });
            head.appendChild(row); table.appendChild(head);
            var body = node('tbody');
            job.preview.forEach(function (item) { var row = node('tr'); [item.title, item.type, item.status].forEach(function (text) { row.appendChild(node('td', text)); }); body.appendChild(row); });
            table.appendChild(body); results.appendChild(table);
            if (job.matched > job.preview.length) results.appendChild(node('p', label('The preview lists the first 100 matching records. The update includes every record counted above.')));
        }
        if (job.issues.length) { var list = node('ul'); job.issues.forEach(function (issue) { list.appendChild(node('li', issue)); }); results.appendChild(list); }
        controls(); title.focus();
    }
    async function request(operation, extra) {
        var data = new URLSearchParams({ action: 'bcgov_clarity_identifiers', nonce: config.nonce, operation: operation });
        if (job) { data.set('token', job.token); data.set('version', String(job.version)); }
        Object.keys(extra || {}).forEach(function (key) { data.set(key, String(extra[key])); });
        var response = await fetch(config.url, { method: 'POST', credentials: 'same-origin', body: data });
        var payload;
        try { payload = await response.json(); } catch (error) { throw new Error(label('The server response could not be read. Start a new scan; completed changes retain their private backups.')); }
        if (!response.ok || !payload.success) throw new Error(payload.data && payload.data.message || label('The request failed. Start a new scan to check the current state.'));
        job = payload.data;
    }
    async function start(mode) {
        busy = true; job = null; confirm.checked = false; results.replaceChildren(); controls();
        status.textContent = label('Scanning saved records…');
        try {
            await request('begin', { mode: mode });
            while (job.state === 'scanning') {
                await request('scan');
                status.textContent = sprintf(label('Scanning: %d records checked.'), job.checked);
            }
            status.textContent = job.state === 'limited' ? label('The scan exceeded the supported size. No content was changed.') : label('Scan complete. Review the results before continuing.');
            render();
        } catch (error) { status.textContent = error.message; job = null; }
        finally { busy = false; controls(); }
    }
    scan.addEventListener('click', function () { start('convert'); });
    restore.addEventListener('click', function () { start('restore'); });
    confirm.addEventListener('change', controls);
    apply.addEventListener('click', async function () {
        if (busy || !job || job.state !== 'ready' || !confirm.checked) return;
        busy = true; controls(); status.textContent = label('Updating saved records…');
        try {
            await request('start', { confirmed: '1' });
            while (job.state === 'applying') { await request('apply'); status.textContent = sprintf(label('Progress: %d of %d matching records processed.'), job.index, job.matched); }
            status.textContent = label('Finished. Review any skipped records, clear hosting caches and check the affected pages.');
            render();
        } catch (error) { status.textContent = error.message; job = null; }
        finally { busy = false; confirm.checked = false; controls(); }
    });
    controls();
})();

import assert from 'node:assert/strict';

// Run only against the disposable Playground fixtures. Measure editor state and
// page-order work separately because the editor can be usable during a refresh.
export async function openEditor(page, id) {
    await page.goto('/wp-admin/post.php?post=' + id + '&action=edit', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id &&
        window.bcgovClarityUsePageOrder && wp.data.select('core/block-editor').getBlocks().length > 0, id, { timeout: 90000 });
    await page.evaluate(() => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        wp.data.dispatch('core/preferences').set('core', 'welcomeGuide', false);
        window.siblingStats = { count: 0, pending: 0, failed: 0, end: 0 };
        wp.apiFetch.use(async (options, next) => {
            if (!options.path?.includes('bcgov_clarity_page_picker')) return next(options);
            const stats = window.siblingStats;
            stats.count++;
            stats.pending++;
            try {
                const response = await next(options);
                if (response.ok === false) stats.failed++;
                return response;
            } catch (error) {
                stats.failed++;
                throw error;
            } finally {
                stats.pending--;
                stats.end = performance.now();
            }
        });
    });
    await page.waitForFunction(() => wp.data.select('core/editor').getCurrentPostAttribute('status') === 'draft' ||
        !!document.querySelector('.editor-post-publish-button'));
    await page.waitForTimeout(2000);
    await page.waitForFunction(() => !window.siblingStats.pending && !wp.data.select('core/editor').isSavingPost());
}

export async function saveSample(page, kind, index) {
    const value = 'Sample ' + kind + ' ' + index + ' ' + Date.now();
    await page.evaluate(({ kind, value }) => {
        const edit = wp.data.dispatch('core/editor'), editor = wp.data.select('core/editor');
        if (kind === 'metadata') edit.editPost({ excerpt: value });
        else if (kind === 'move') {
            const parent = editor.getCurrentPostAttribute('parent') === 10001 ? 10002 : 10001;
            edit.editPost({ parent, bcgov_clarity_position: { parent, after: 0 } });
        } else {
            const block = wp.data.select('core/block-editor').getBlocks().find(item => item.name === 'core/paragraph');
            wp.data.dispatch('core/block-editor').updateBlockAttributes(block.clientId, { content: value });
        }
    }, { kind, value });
    await page.waitForFunction(() => {
        const editor = wp.data.select('core/editor');
        return editor.isEditedPostDirty() && !editor.isPostSavingLocked() && !editor.isSavingPost() && !window.siblingStats.pending;
    }, null, { timeout: 60000 });
    if (kind === 'draft') await page.locator('.editor-post-save-draft').waitFor();
    const sample = await page.evaluate(async kind => {
        const editor = wp.data.select('core/editor'), auto = kind === 'autosave';
        const parent = editor.getEditedPostAttribute('parent');
        const button = document.querySelector(kind === 'draft' ? '.editor-post-save-draft' : '.editor-post-publish-button');
        if (!auto && (!button || button.disabled || button.getAttribute('aria-disabled') === 'true')) throw Error('Save control unavailable for ' + kind);
        const stats = window.siblingStats = { count: 0, pending: 0, failed: 0, end: 0 };
        const start = performance.now();
        const done = new Promise((resolve, reject) => {
            let started = false;
            const timer = setTimeout(() => { unsubscribe(); reject(Error('Save did not complete')); }, 90000);
            const unsubscribe = wp.data.subscribe(() => {
                if (editor.isSavingPost()) started = true;
                else if (started) {
                    clearTimeout(timer);
                    unsubscribe();
                    resolve(performance.now());
                }
            });
        });
        if (auto) wp.data.dispatch('core/editor').autosave();
        else button.click();
        const saved = await done;
        const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await frames();
        const ready = performance.now();
        // Give React effects time to start. Do not add this observation interval to the timing.
        await new Promise(resolve => setTimeout(resolve, 250));
        while (stats.pending || (stats.end && performance.now() - stats.end < 150)) {
            if (performance.now() - start > 120000) throw Error('Page order did not settle');
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        if (stats.failed || editor.didPostSaveRequestFail() || (!auto && editor.isEditedPostDirty()) ||
            (kind === 'move' && editor.getCurrentPostAttribute('parent') !== parent)) throw Error('Save verification failed for ' + kind);
        return { savedMs: Math.round(saved - start), readyMs: Math.round(ready - start),
            orderEndMs: Math.round(Math.max(stats.end, ready) - start), siblingCalls: stats.count };
    }, kind);
    assert.ok(sample.savedMs > 0);
    return sample;
}

export async function runSaveChecks(baseURL, fixture, directory) {
    const { chromium } = await import('@playwright/test');
    const fs = await import('node:fs/promises');
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
    try {
        const page = await browser.newPage({ baseURL });
        page.setDefaultTimeout(90000);
        await page.route(/^https?:\/\//, route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
        await page.goto('/wp-login.php?redirect_to=' + encodeURIComponent(baseURL + '/?page_id=' + fixture.short));
        await page.locator('#loginform').evaluate(form => {
            form.elements.namedItem('log').value = 'save-test-editor';
            form.elements.namedItem('pwd').value = 'disposable-local-test';
        });
        await page.getByRole('button', { name: 'Log In', exact: true }).click();
        await page.locator('#wpadminbar').waitFor();
        const samples = [];
        for (const [field, cases] of Object.entries({
            wide: ['wide'], short: ['short', 'metadata', 'autosave'], long: ['long'], draft: ['draft'], move: ['move'],
        })) {
            await openEditor(page, fixture[field]);
            for (const kind of cases) {
                for (let index = 0; index <= 3; index++) {
                    const sample = await saveSample(page, kind, index);
                    samples.push({ kind, warmup: index === 0, ...sample });
                    console.log(kind, index, sample);
                    await fs.writeFile(directory + '/saves.json', JSON.stringify({ fixture, chromium: browser.version(), samples }, null, 2));
                    if (kind !== 'move') assert.equal(sample.siblingCalls, 0, 'Closed location panel refreshed siblings');
                }
            }
        }
    } finally { await browser.close(); }
}

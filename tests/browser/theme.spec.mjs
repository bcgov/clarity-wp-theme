import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const directory = process.env.CLARITY_BROWSER_RESULTS;
const fixtures = JSON.parse(await fs.readFile(path.join(directory, 'fixtures.json')));
const topicURL = `/?page_id=${fixtures.topic}`;
test.beforeAll(async ({ browser }) => {
    await fs.writeFile(path.join(directory, 'browser-runtime.json'), JSON.stringify({ chromium: browser.version(), profile: process.env.CLARITY_BROWSER_PROFILE, executableOverride: !!process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }, null, 2));
});
test.beforeEach(async ({ context }) => {
    await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin === process.env.CLARITY_BROWSER_URL ? route.continue() : route.abort());
});
async function topic(page) {
    await page.goto(topicURL);
    await expect(page.locator('.bc-returning-header')).toBeVisible();
}
async function assertAxe(page, name, scope) {
    let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    if (scope) builder = builder.include(scope);
    const report = await builder.analyze();
    await fs.writeFile(path.join(directory, `axe-${name}.json`), JSON.stringify(report, null, 2));
    expect(report.violations.map(issue => ({ id: issue.id, impact: issue.impact, nodes: issue.nodes.map(node => node.target) }))).toEqual([]);
}
async function login(page) {
    const destination = new URL(topicURL, process.env.CLARITY_BROWSER_URL).href;
    await page.goto('/wp-login.php?redirect_to=' + encodeURIComponent(destination));
    await page.getByLabel('Username or Email Address').fill('test-admin');
    await page.getByLabel('Password', { exact: true }).fill('disposable-local-test');
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await expect(page.locator('#wpadminbar')).toBeVisible();
}
async function editor(page) {
    await login(page);
    await page.addLocatorHandler(page.getByRole('dialog', { name: /Welcome/ }), async dialog => {
        await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    }, { noWaitAfter: true });
    await page.goto(`/wp-admin/post.php?post=${fixtures.editor}&action=edit`);
    await page.waitForFunction(() => window.wp?.data?.select('core/editor')?.getCurrentPostId());
}
async function canvas(page) {
    await expect.poll(async () => await page.locator('iframe[name="editor-canvas"], .block-editor-block-list__layout').count()).toBeGreaterThan(0);
    const iframe = page.locator('iframe[name="editor-canvas"]');
    if (await iframe.count()) return page.frameLocator('iframe[name="editor-canvas"]');
    return page;
}
async function setPattern(page, name) {
    const content = fixtures.patterns.find(pattern => pattern.name === 'bcgov-clarity/' + name)?.content;
    expect(content, 'Missing real registered pattern ' + name).toBeTruthy();
    await page.evaluate(content => wp.data.dispatch('core/block-editor').resetBlocks(wp.blocks.parse(content)), content);
    return canvas(page);
}
async function introduction(page) {
    const panel = page.getByRole('button', { name: 'Short introduction', exact: true });
    await expect(panel).toBeVisible();
    if (await panel.getAttribute('aria-expanded') !== 'true') await panel.click();
    return page.getByLabel('Introduction', { exact: true });
}

test('Header and Browse topics return together, with scroll hysteresis and keyboard access', async ({ page }) => {
    await topic(page);
    const header = page.locator('.bc-returning-header');
    await page.evaluate(() => scrollTo(0, 1400));
    await expect(header).toHaveClass(/is-header-hidden/);
    await page.evaluate(() => scrollBy(0, -8));
    await expect(header).toHaveClass(/is-header-hidden/);
    await page.evaluate(() => scrollBy(0, -30));
    await expect(header).not.toHaveClass(/is-header-hidden/);
    await expect.poll(async () => (await header.boundingBox()).y).toBeGreaterThanOrEqual(0);
    await expect(header.locator('.bc-site-header')).toBeVisible();
    await expect(header.getByRole('button', { name: 'Browse topics', exact: true })).toBeVisible();
    await page.evaluate(() => scrollBy(0, 100));
    await expect(header).toHaveClass(/is-header-hidden/);
    await header.locator('input[type="search"]').focus();
    await expect(header).not.toHaveClass(/is-header-hidden/);
    await page.evaluate(() => scrollBy(0, 100));
    await expect(header).not.toHaveClass(/is-header-hidden/);
    await header.getByRole('button', { name: 'Browse topics', exact: true }).click();
    await expect(header.locator('.bc-mega')).toHaveClass(/has-open-panel/);
    await page.evaluate(() => scrollBy(0, 100));
    await expect(header).not.toHaveClass(/is-header-hidden/);
    await page.keyboard.press('Escape');
    await expect(header.locator('.bc-mega')).not.toHaveClass(/has-open-panel/);
});

test('Upward anchor navigation and reading rail stay below the returned header', async ({ page }) => {
    await topic(page);
    await page.evaluate(() => scrollTo(0, 2200));
    await expect(page.locator('.bc-returning-header')).toHaveClass(/is-header-hidden/);
    const anchor = page.locator('.bc-reading-page-pane a[href="#section-2"]');
    await anchor.click();
    await expect(page.locator('#section-2')).toBeFocused();
    await expect.poll(async () => {
        const header = await page.locator('.bc-returning-header').boundingBox();
        const target = await page.locator('#section-2').boundingBox();
        return target.y - (header.y + header.height);
    }).toBeGreaterThanOrEqual(0);
    await expect.poll(async () => {
        const header = await page.locator('.bc-returning-header').boundingBox();
        const rail = await page.locator('.bc-reading-rail').boundingBox();
        return rail.y - (header.y + header.height);
    }).toBeGreaterThanOrEqual(0);
    await page.evaluate(() => { scrollTo(0, 2200); });
    await expect(page.locator('.bc-returning-header')).toHaveClass(/is-header-hidden/);
    await page.evaluate(() => { location.hash = 'section-1'; });
    await expect.poll(async () => {
        const header = await page.locator('.bc-returning-header').boundingBox();
        const target = await page.locator('#section-1').boundingBox();
        return target.y - (header.y + header.height);
    }).toBeGreaterThanOrEqual(0);
});

test('Mobile menu, reduced motion, short screens and no-JavaScript fallback', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await topic(page);
    const header = page.locator('.bc-returning-header');
    await page.evaluate(() => scrollTo(0, 1000));
    await expect(header).toHaveClass(/is-header-hidden/);
    await page.evaluate(() => scrollBy(0, -30));
    await expect(header).not.toHaveClass(/is-header-hidden/);
    expect(await header.evaluate(node => getComputedStyle(node).transitionDuration)).toBe('0s');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(header.locator('.bc-mega')).toHaveClass(/is-mobile-open/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await assertAxe(page, 'mobile-menu');
    await page.setViewportSize({ width: 390, height: 220 });
    await expect(header).toHaveClass(/is-header-static/);
    await context.close();
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const fallback = await plain.newPage(); await fallback.goto(topicURL);
    await expect(fallback.locator('.bc-returning-header')).toHaveCount(0);
    await fallback.locator('[data-bc-mega-fallback] summary').click();
    await expect(fallback.locator('[data-bc-mega-fallback] a').first()).toBeVisible();
    await plain.close();
});

test('Public topic and navigation pages pass automated accessibility checks', async ({ page }) => {
    await topic(page); await assertAxe(page, 'topic');
    await page.goto(`/?page_id=${fixtures.root}`);
    await expect(page.locator('.bc-navigation-card')).toHaveCount(2);
    const cards = await page.locator('.bc-navigation-card').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
    expect(Math.abs(cards[0] - cards[1])).toBeLessThan(2);
    await assertAxe(page, 'navigation');
});

test('Real editor adds, duplicates, reorders and removes a card without losing content', async ({ page }) => {
    await editor(page);
    const surface = await setPattern(page, 'comparison-cards');
    const collection = surface.locator('.bc-comparison-cards[data-block]');
    await expect(collection).toBeVisible();
    const id = await collection.getAttribute('data-block');
    await page.evaluate(id => wp.data.dispatch('core/block-editor').selectBlock(id), id);
    const footer = surface.locator(`[data-bc-collection-controls="${id}"]`);
    const count = () => page.evaluate(id => wp.data.select('core/block-editor').getBlockOrder(id).length, id);
    const initial = await count();
    await expect(footer).toHaveText('Add card');
    await footer.getByRole('button', { name: 'Add card', exact: true }).click();
    await expect.poll(count).toBe(initial + 1);
    await surface.locator('.bc-comparison-card[data-block] [contenteditable=true]').first().click();
    await expect(footer.locator('.bc-editor-item-actions')).toBeVisible();
    const itemScope = await page.locator('iframe[name="editor-canvas"]').count() ? ['iframe[name="editor-canvas"]', '.bc-editor-item-actions'] : '.bc-editor-item-actions';
    await assertAxe(page, 'editor-item-controls', itemScope);
    const before = await page.evaluate(id => wp.data.select('core/block-editor').getBlockOrder(id), id);
    await footer.getByRole('button', { name: /^Duplicate/ }).click();
    await expect.poll(count).toBe(initial + 2);
    const after = await page.evaluate(id => wp.data.select('core/block-editor').getBlockOrder(id), id);
    const copied = after.find(item => !before.includes(item));
    const position = after.indexOf(copied);
    const copyPosition = () => page.evaluate(([id, copied]) => wp.data.select('core/block-editor').getBlockOrder(id).indexOf(copied), [id, copied]);
    await footer.getByRole('button', { name: 'Move down', exact: true }).click();
    await expect.poll(copyPosition).toBe(position + 1);
    await footer.getByRole('button', { name: 'Move up', exact: true }).click();
    await expect.poll(copyPosition).toBe(position);
    await footer.getByRole('button', { name: /^Remove/ }).click();
    await page.getByRole('button', { name: 'Keep item', exact: true }).click();
    expect(await count()).toBe(initial + 2);
    await footer.getByRole('button', { name: /^Remove/ }).click();
    await page.getByRole('button', { name: 'Remove item', exact: true }).click();
    await expect.poll(count).toBe(initial + 1);
    const errors = await page.evaluate(() => wp.data.select('core/block-editor').getBlocks().filter(block => !block.isValid).length);
    expect(errors).toBe(0);
});

test('Real editor inserts twenty table rows once and navigates cells with Tab', async ({ page }) => {
    await editor(page);
    const surface = await setPattern(page, 'reference-table');
    const table = surface.locator('.bc-editor-table-edit'); await expect(table).toBeVisible();
    const cell = table.locator('tbody tr').first().locator('td,th').nth(1);
    await cell.click(); await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.type('Retained cell value');
    await page.getByRole('tab', { name: 'Block', exact: true }).click();
    const count = () => table.locator('tbody tr').count();
    const initial = await count();
    await page.getByLabel('Rows to insert', { exact: true }).fill('20');
    await page.getByRole('button', { name: 'Insert row after', exact: true }).click();
    await expect.poll(count).toBe(initial + 20);
    await expect(table).toContainText('Retained cell value');
    const first = table.locator('tbody tr').first().locator('td,th').first();
    await first.click(); await page.keyboard.press('Tab');
    expect(await table.locator('tbody tr').first().locator('td,th').nth(1).evaluate(node => node.contains(node.ownerDocument.activeElement))).toBe(true);
    await page.keyboard.press('Shift+Tab');
    expect(await first.evaluate(node => node.contains(node.ownerDocument.activeElement))).toBe(true);
});

test('Page introduction saves and generated navigation links cannot leave the editor', async ({ page }) => {
    await editor(page);
    await page.getByRole('tab', { name: 'Page', exact: true }).click();
    const intro = await introduction(page);
    await intro.fill('Introduction saved by a browser test.');
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.reload();
    await page.waitForFunction(() => window.wp?.data?.select('core/editor')?.getCurrentPostId());
    await page.getByRole('tab', { name: 'Page', exact: true }).click();
    await expect(await introduction(page)).toHaveValue('Introduction saved by a browser test.');
    await page.goto(`/wp-admin/post.php?post=${fixtures.root}&action=edit`);
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, fixtures.root);
    await page.evaluate(() => wp.data.dispatch('core/block-editor').resetBlocks([wp.blocks.createBlock('bcgov-clarity/child-page-cards', { automatic: false, layout: 'navigation' })]));
    const surface = await canvas(page);
    await expect(surface.locator('.bc-navigation-card').first()).toBeVisible();
    const address = page.url();
    await surface.locator('.bc-navigation-card').first().click();
    expect(page.url()).toBe(address);
    expect(await surface.locator('.bc-navigation-card a[href]').count()).toBe(0);
});

test('Logged-in navigation clears the admin bar and supports enlarged text and print', async ({ page }) => {
    await login(page); await topic(page);
    await page.evaluate(() => scrollTo(0, 1400));
    await expect(page.locator('.bc-returning-header')).toHaveClass(/is-header-hidden/);
    await page.evaluate(() => scrollBy(0, -40));
    await expect(page.locator('.bc-returning-header')).not.toHaveClass(/is-header-hidden/);
    await expect.poll(async () => {
        const header = await page.locator('.bc-returning-header').boundingBox();
        const bar = await page.locator('#wpadminbar').boundingBox();
        return header.y - (bar.y + bar.height);
    }).toBeGreaterThanOrEqual(0);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('.bc-returning-header').evaluate(node => getComputedStyle(node).position)).toBe('static');
});

test('Optional content review handles unsaved component content, stale results and saving', async ({ page }) => {
    await editor(page);
    let requests = 0;
    page.on('request', request => { if (request.url().includes('/content-review')) requests++; });
    await page.evaluate(() => {
        const blocks = [
            wp.blocks.createBlock('core/heading', { level: 4, content: 'Skipped section level' }),
            wp.blocks.createBlock('core/paragraph', { content: '[Add service detail] <a href="#">Choose a service</a>' }),
            wp.blocks.createBlock('bcgov-clarity/content-sections', { presentation: 'tabs' }, [
                wp.blocks.createBlock('bcgov-clarity/content-section', { headingLevel: 6, title: 'Component section' }, [wp.blocks.createBlock('core/paragraph', { content: 'Actual component body.' })]),
            ]),
        ];
        wp.data.dispatch('core/block-editor').resetBlocks(blocks);
    });
    await page.getByRole('tab', { name: 'Page', exact: true }).click();
    await page.getByRole('button', { name: 'Review content', exact: true }).click();
    const panel = page.locator('.bc-content-review-panel');
    await expect(panel).toBeVisible(); expect(requests).toBe(0);
    await panel.getByRole('button', { name: 'Run review', exact: true }).click();
    await expect(panel).toContainText('Heading 4 follows Heading 1.');
    await expect(panel).toContainText('Heading 6 follows Heading 4.');
    await expect(panel).toContainText('Check this link: its destination is #.');
    await expect(panel).toContainText('Check for unfinished sample text.');
    expect(requests).toBe(1);
    await expect(panel).not.toContainText('Content has changed. Run the review again.');
    await page.evaluate(() => {
        const editor = wp.data.select('core/block-editor');
        wp.data.dispatch('core/block-editor').updateBlockAttributes(editor.getBlockOrder()[0], { content: 'Changed after review' });
    });
    await expect(panel).toContainText('Content has changed. Run the review again.');
    expect(requests).toBe(1);
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    expect(await page.evaluate(() => wp.data.select('core/editor').didPostSaveRequestSucceed())).toBe(true);
    await assertAxe(page, 'content-review-panel', '.bc-content-review-panel');
    const inertRequests = [];
    page.on('request', request => { if (request.url().includes('inert-review.invalid')) inertRequests.push(request.url()); });
    await page.evaluate(() => window.bcgovClarityContentReview.analyze('<img src="https://inert-review.invalid/image.png"><script>window.reviewExecuted=true</script>', { title: 'Example' }));
    expect(inertRequests).toEqual([]);
    expect(await page.evaluate(() => window.reviewExecuted)).toBeUndefined();
});

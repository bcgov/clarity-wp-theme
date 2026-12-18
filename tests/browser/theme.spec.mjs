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
async function login(page, username = 'test-admin') {
    const destination = new URL(topicURL, process.env.CLARITY_BROWSER_URL).href;
    await page.goto('/wp-login.php?redirect_to=' + encodeURIComponent(destination));
    // Set both fixture credentials together so a late focus change cannot redirect typing.
    await page.locator('#loginform').evaluate((form, name) => {
        form.elements.namedItem('log').value = name;
        form.elements.namedItem('pwd').value = 'disposable-local-test';
    }, username);
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await expect(page.locator('#wpadminbar')).toBeVisible();
}
async function editor(page) {
    await login(page);
    await page.addLocatorHandler(page.getByRole('dialog', { name: /Welcome/ }), async dialog => {
        await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    }, { noWaitAfter: true });
    await page.goto(`/wp-admin/post.php?post=${fixtures.editor}&action=edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.wp?.data?.select('core/editor')?.getCurrentPostId());
    await page.evaluate(() => wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false));
    const surface = await canvas(page);
    await expect(surface.locator('.is-root-container')).toBeVisible();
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
async function openPageSettings(page) {
    const settings = page.getByRole('button', { name: 'Settings', exact: true });
    await expect(settings).toBeVisible();
    if (await settings.getAttribute('aria-pressed') !== 'true' && await settings.getAttribute('aria-expanded') !== 'true') await settings.click();
    const tab = page.getByRole('tab', { name: 'Page', exact: true });
    await expect(tab).toBeVisible();
    if (await tab.getAttribute('aria-selected') !== 'true') await tab.click();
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
    await fallback.locator("[data-reading-section-disclosure] summary").click();
    await expect(fallback.locator(".bc-section-overview")).toBeVisible();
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
    const editableCell = await cell.locator('[contenteditable=true]').count() ? cell.locator('[contenteditable=true]').first() : cell;
    await editableCell.fill('Retained cell value');
    await page.getByRole('tab', { name: 'Block', exact: true }).click();
    const count = () => table.locator('tbody tr').count();
    const initial = await count();
    await page.getByLabel('Rows to insert', { exact: true }).fill('20');
    await page.getByRole('button', { name: 'Insert row after', exact: true }).click();
    await expect.poll(count).toBe(initial + 20);
    await expect(table).toContainText('Retained cell value');
    const first = table.locator('tbody tr').first().locator('td,th').first();
    const firstEditable = await first.locator('[contenteditable=true]').count() ? first.locator('[contenteditable=true]').first() : first;
    await firstEditable.click(); await expect(firstEditable).toBeFocused(); await page.keyboard.press('Tab');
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
    await page.goto(`/wp-admin/post.php?post=${fixtures.root}&action=edit`, { waitUntil: 'domcontentloaded' });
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

test('Automatic gutter indicators flag skipped headings and # links without becoming page content', async ({ page }) => {
    await editor(page);
    const ids = await page.evaluate(() => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        const blocks = [wp.blocks.createBlock('core/heading', { level: 2, content: 'Section title' }), wp.blocks.createBlock('core/heading', { level: 4, content: 'Skipped level' }), wp.blocks.createBlock('core/paragraph', { content: '<a href="#">Missing destination</a> and <a href="#real-section">A real anchor</a>' })];
        wp.data.dispatch('core/block-editor').resetBlocks(blocks); return blocks.map(block => block.clientId);
    });
    const surface = await canvas(page), markers = surface.locator('.bc-inline-check-button');
    await expect(markers).toHaveCount(2);
    const marker = surface.getByRole('button', { name: 'Check heading level', exact: true });
    await expect(marker).toBeVisible();
    const heading = surface.locator(`h4[data-block="${ids[1]}"]`);
    const markerBox = await marker.boundingBox(), headingBox = await heading.boundingBox();
    expect(markerBox.width).toBe(24); expect(markerBox.height).toBe(24);
    expect(markerBox.x + markerBox.width).toBeLessThanOrEqual(headingBox.x + 1);
    await marker.hover();
    const tooltip = surface.getByRole('tooltip');
    await expect(tooltip).toContainText('Heading 4 follows Heading 2');
    await marker.focus(); await page.keyboard.press('Escape'); await expect(tooltip).toBeHidden();
    await page.keyboard.press('Tab');
    const scope = await page.locator('iframe[name="editor-canvas"]').count() ? ['iframe[name="editor-canvas"]', '.bc-inline-checks'] : '.bc-inline-checks';
    await assertAxe(page, 'inline-indicators', scope);
    const content = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
    expect(content).not.toContain('bc-inline-check'); expect(content).not.toContain('Check heading level');
    await page.evaluate(ids => { wp.data.dispatch('core/block-editor').updateBlockAttributes(ids[1], { level: 3 }); wp.data.dispatch('core/block-editor').updateBlockAttributes(ids[2], { content: '<a href="#real-section">A real anchor</a>' }); }, ids);
    await expect(markers).toHaveCount(0);
    const stored = await page.evaluate(() => {
        const section = wp.blocks.createBlock('bcgov-clarity/content-sections', { presentation: 'accordion' }, [wp.blocks.createBlock('bcgov-clarity/content-section', { title: 'Section label', headingLevel: 4 }, [wp.blocks.createBlock('core/paragraph', { content: 'Body copy' })])]);
        const update = wp.blocks.createBlock('bcgov-clarity/featured-update', { title: 'Latest update', url: '#' });
        wp.data.dispatch('core/block-editor').resetBlocks([wp.blocks.createBlock('core/heading', { level: 2, content: 'Section title' }), section, update]);
        return { section: section.clientId, update: update.clientId };
    });
    await expect(surface.getByRole('button', { name: 'Check link destination', exact: true })).toHaveCount(1);
    await expect(surface.getByRole('button', { name: 'Check heading level', exact: true })).toHaveCount(0);
    await page.evaluate(({ section, update }) => {
        wp.data.dispatch('core/block-editor').updateBlockAttributes(update, { url: '/destination' });
        wp.data.dispatch('core/block-editor').updateBlockAttributes(section, { presentation: 'tabs' });
    }, stored);
    await expect(surface.getByRole('button', { name: 'Check link destination', exact: true })).toHaveCount(0);
    await expect(surface.getByRole('button', { name: 'Check heading level', exact: true })).toHaveCount(1);
    await page.evaluate(({ section }) => wp.data.dispatch('core/block-editor').updateBlockAttributes(section, { presentation: 'accordion' }), stored);
    await expect(markers).toHaveCount(0);
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.reload(); await page.waitForFunction(() => window.wp?.data?.select('core/editor')?.getCurrentPostId());
    expect(await page.evaluate(() => wp.data.select('core/editor').getEditedPostContent())).not.toContain('bc-inline-check');
});

test('Accordion prompts remain editable and stay out of published text', async ({ page }) => {
    await editor(page); const surface = await setPattern(page, 'accordion-group');
    await expect(surface.locator('.bc-accordion-group h2')).toHaveCount(0);
    await surface.locator('.bc-editor-accordion-heading[contenteditable=true]').first().fill('Eligibility');
    const paragraph = surface.locator('.bc-editor-accordion-content p[contenteditable=true]').first();
    await expect(paragraph).toBeVisible();
    const paragraphID = await paragraph.getAttribute('data-block');
    expect(await page.evaluate(id => wp.data.select('core/block-editor').getBlockAttributes(id).placeholder, paragraphID)).toBe('Add accordion body text');
    expect(await paragraph.evaluate(node => node.textContent.replace(/[\u200b\ufeff]/g, '').trim())).toBe('');
    const saved = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
    expect(saved).not.toContain('<p>Add accordion body text'); expect(saved).toContain('<summary></summary>');
    expect(saved).not.toContain('<summary>Examples</summary>');
    await paragraph.fill('Real accordion information.');
    expect(await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()))).toContain('<p>Real accordion information.</p>');
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.evaluate(async () => { wp.data.dispatch('core/editor').editPost({ status: 'publish' }); await wp.data.dispatch('core/editor').savePost(); });
    const response = await page.request.get(`/?page_id=${fixtures.editor}`); const publicHTML = await response.text();
    expect(publicHTML).toContain('Real accordion information.'); expect(publicHTML).not.toBe('Add accordion body text'); expect(publicHTML).not.toContain('bc-inline-checks');
});

test('Flexible callout and compact links show neutral empty fields without publishing prompts', async ({ page }) => {
    await editor(page);
    const surface = await setPattern(page, 'callout-box');
    const lead = surface.locator('p.bc-callout-main-point[contenteditable=true]');
    await expect(lead).toBeVisible();
    expect(await lead.evaluate(node => getComputedStyle(node).fontSize)).toBe('18px');
    expect(await lead.evaluate(node => getComputedStyle(node).fontWeight)).toBe('700');
    await expect(surface.locator('.bc-component-callout h2, .bc-component-callout h3, .bc-component-callout h4')).toHaveCount(0);
    await expect(surface.locator('.bc-inline-check-button')).toHaveCount(0);
    await lead.fill('Bookings open on Monday.');
    await surface.locator('.bc-component-callout p[contenteditable=true]').nth(1).fill('Choose any available appointment.');
    await page.evaluate(async () => { wp.data.dispatch('core/editor').editPost({ status: 'publish' }); await wp.data.dispatch('core/editor').savePost(); });
    const html = await (await page.request.get(`/?page_id=${fixtures.editor}`)).text();
    expect(html).toContain('Bookings open on Monday.'); expect(html).not.toContain('Summarize main point');
    expect(html).not.toContain('Add supporting information'); expect(html).not.toMatch(/<h[1-6][^>]*>Bookings open on Monday\./);
    await setPattern(page, 'quick-access-links');
    const rows = surface.locator('.bc-quick-link-row[data-block]'); await expect(rows).toHaveCount(4);
    const prompts = await page.evaluate(() => {
        const flatten = list => list.flatMap(block => [block, ...flatten(block.innerBlocks || [])]);
        return flatten(wp.data.select('core/block-editor').getBlocks()).filter(block => block.name === 'core/paragraph').map(block => ({ text: String(block.attributes.content || ''), prompt: block.attributes.placeholder }));
    });
    expect(prompts.every(field => field.text === '')).toBe(true);
    expect(prompts.map(field => field.prompt)).toEqual(['Internal page link text', 'External website link text', 'Restricted-access link text (include who can access it)', 'Document title (file type and size)']);
    await rows.first().locator('p[contenteditable=true]').fill('Community services');
    expect(await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()))).toContain('<p>Community services</p>');
});

test('Real pattern inserter previews show filled examples and insert empty prompts', async ({ page }) => {
    await editor(page);
    const existing = await page.evaluate(() => {
        const flatten = list => list.flatMap(block => [block, ...flatten(block.innerBlocks || [])]);
        return flatten(wp.data.select('core/block-editor').getBlocks()).map(block => ({ id: block.clientId, content: String(block.attributes.content || '') }));
    });
    await page.evaluate(() => { wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false); });
    const patternsTab = page.getByRole('tab', { name: 'Patterns', exact: true });
    await expect(async () => {
        if (!(await patternsTab.isVisible())) await page.getByRole('button', { name: /Block Inserter|Toggle block inserter/i }).first().click();
        await expect(patternsTab).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 15000 });
    await patternsTab.click();
    await page.getByRole('tab', { name: 'Common patterns', exact: true }).click();
    // Common patterns includes Checklist: before you start, which has empty source fields.
    const checklist = page.getByRole('option', { name: 'Checklist: before you start', exact: true });
    await expect(checklist).toBeVisible();
    const frame = checklist.locator('iframe').contentFrame();
    await expect(frame.locator('h2')).toContainText('Section heading');
    await expect(frame.locator('li').first()).toContainText('An item in this list');
    await expect(frame.locator('.bc-component-icon svg')).toHaveCount(1);
    expect(await frame.locator('.bc-before-start-body').evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThan(200);
    const size = await checklist.locator('iframe').boundingBox(); expect(size.height).toBeGreaterThan(30);
    await checklist.click();
    const inserted = await page.evaluate(existing => {
        const ids = new Set(existing.map(block => block.id));
        const flatten = list => list.flatMap(block => [block, ...flatten(block.innerBlocks || [])]);
        return flatten(wp.data.select('core/block-editor').getBlocks()).filter(block => !ids.has(block.clientId) && ['core/heading', 'core/paragraph', 'core/list-item'].includes(block.name)).map(block => ({ content: String(block.attributes.content || ''), placeholder: block.attributes.placeholder }));
    }, existing);
    const retained = await page.evaluate(existing => existing.filter(block => block.content).every(block => String(wp.data.select('core/block-editor').getBlockAttributes(block.id)?.content || '') === block.content), existing);
    expect(retained).toBe(true);
    expect(inserted.filter(field => field.placeholder === 'Checklist heading').length).toBeGreaterThan(0);
    expect(inserted.every(field => !field.content.includes('An item in this list') && !field.content.includes('Supporting text describes'))).toBe(true);
    expect(inserted.filter(field => field.placeholder).every(field => field.content === '')).toBe(true);
    expect(await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()))).not.toContain('preview-icon');
});

test('Link lists and card sublinks show native Link text hints; ordinary lists stay unchanged', async ({ page }) => {
    await editor(page);
    await page.evaluate(() => wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false));
    for (const name of ['task-links-panel', 'navigation-icons', 'navigation-image']) {
        const surface = await setPattern(page, name);
        const selector = { 'task-links-panel': '.bc-task-panel[data-block]', 'navigation-icons': '.bc-navigation-icons-grid[data-block]', 'navigation-image': '.bc-navigation-image-grid[data-block]' }[name];
        const container = surface.locator(selector); await expect(container).toBeVisible();
        const list = container.locator('.bc-task-links, .bc-navigation-sublinks').first();
        await expect(list).toBeVisible();
        const hint = list.locator('[data-rich-text-placeholder]').first();
        await expect(hint).toHaveAttribute('data-rich-text-placeholder', 'Link text');
        const before = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
        const first = list.locator('[contenteditable=true]').first();
        await first.click(); await first.focus(); await expect(first).toBeFocused();
        await first.fill('Community resources');
        await expect.poll(() => page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()))).toContain('Community resources');
        await page.keyboard.press('Enter');
        await expect(list.locator('li').nth(1).locator('[data-rich-text-placeholder]')).toHaveAttribute('data-rich-text-placeholder', 'Link text');
        const saved = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
        expect(saved).toContain('Community resources');
        expect(before).not.toContain('<li>Link text'); expect(saved).not.toContain('<li>Link text');
    }
    const surface = await setPattern(page, 'three-column-lists');
    const columns = surface.locator('.bc-three-column-grid[data-block]'); await expect(columns).toBeVisible();
    await expect(columns.locator('.wp-block-list [data-rich-text-placeholder]').first()).toHaveAttribute('data-rich-text-placeholder', 'List');
});

test('Ordinary prose and heading patterns share the start edge with wider patterns in the editor', async ({ page }) => {
    await editor(page);
    const ids = await page.evaluate(({ smallContent, wideContent }) => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        wp.data.dispatch('core/editor').editPost({ template: '' });
        const prose = [wp.blocks.createBlock('core/heading', { content: 'Ordinary heading' }), wp.blocks.createBlock('core/paragraph', { content: 'Ordinary paragraph' })];
        const small = wp.blocks.parse(smallContent);
        const wide = wp.blocks.parse(wideContent);
        wp.data.dispatch('core/block-editor').resetBlocks([...prose, ...small, ...wide]);
        return [...prose, small[0], wide[0]].map(block => block.clientId);
    }, { smallContent: fixtures.patterns.find(pattern => pattern.name === 'bcgov-clarity/heading-and-paragraph').content, wideContent: fixtures.patterns.find(pattern => pattern.name === 'bcgov-clarity/quick-access-links').content });
    const surface = await canvas(page);
    for (const width of [1400, 1000]) {
        await page.setViewportSize({ width, height: 900 });
        const boxes = [];
        for (const id of ids) boxes.push(await surface.locator(`[data-block="${id}"]`).boundingBox());
        for (const box of boxes) expect(Math.abs(box.x - boxes.at(-1).x)).toBeLessThanOrEqual(1);
        for (const id of ids.slice(0, 3)) await expect.poll(async () => (await surface.locator(`[data-block="${id}"]`).boundingBox()).width).toBeLessThanOrEqual(833);
    }
});

test('Navigation appearance switches live between card layouts and saves the choice', async ({ page }) => {
    await editor(page);
    await page.goto(`/wp-admin/post.php?post=${fixtures.root}&action=edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, fixtures.root);
    await page.evaluate(() => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        wp.data.dispatch('core/block-editor').resetBlocks([wp.blocks.createBlock('bcgov-clarity/child-page-cards', { layout: 'navigation' })]);
    });
    await openPageSettings(page);
    const cardsPanel = page.getByRole('button', { name: 'Page setup', exact: true });
    if (await cardsPanel.getAttribute('aria-expanded') !== 'true') await cardsPanel.click();
    await expect(page.getByRole('button', { name: 'Navigation appearance', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Select navigation cards', exact: true })).toHaveCount(0);
    const choice = page.getByLabel('Card layout', { exact: true });
    const surface = await canvas(page);
    await expect(choice.locator('option')).toHaveCount(8);
    await expect(choice.locator('option', { hasText: 'Icon panels' })).toHaveCount(0);
    await expect(choice.locator('option[value="image"]')).toHaveText('Image cards');
    for (const style of ['rows', 'icons', 'plain', 'image', 'standard', 'short', 'directory', 'rows']) {
        await choice.selectOption(style === 'icons' ? 'icons-3' : style);
        await expect(page.locator('.bc-card-layout-art--' + style)).toHaveCount(1);
        if (style === 'icons') await page.locator('.bc-card-layout-preview').screenshot({ path: path.join(directory, 'card-layout-example.png') });
        await expect(surface.locator(`.bc-navigation-style-${style} .bc-navigation-card`).first()).toBeVisible();
        expect(await surface.locator('.bc-navigation-card a[href]').count()).toBe(0);
        if (['rows', 'icons', 'short', 'directory'].includes(style)) await expect(surface.locator('.bc-navigation-card-icon svg').first()).toBeVisible();
    }
    const serialized = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
    expect(serialized).not.toContain('previewStyle'); expect(serialized).not.toContain('editorPreview'); expect(serialized).not.toContain('bc-card-preview');
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.goto(`/?page_id=${fixtures.root}`);
    await expect(page.locator('.bc-navigation-style-rows .bc-navigation-card-icon svg').first()).toBeVisible();
    await assertAxe(page, 'icon-navigation', '.bc-navigation-cards-frame');
});

test('Toolbar New opens page setup from the dashboard and the front end', async ({ page }) => {
    await editor(page);
    for (const url of ['/wp-admin/', topicURL]) {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        const shortcut = page.locator('#wp-admin-bar-new-content > .ab-item');
        await expect(shortcut).toHaveAttribute('href', /post-new\.php\?post_type=page$/);
        await expect(page.locator('#wp-admin-bar-new-post > .ab-item')).toHaveAttribute('href', /post-new\.php$/);
        await shortcut.click();
        await expect(page.getByRole('dialog', { name: 'Create a page', exact: true })).toBeVisible();
    }
});

test('Navigation setup keeps the heading preview and aligns its card preview with explicit column choices', async ({ page }) => {
    await editor(page);
    await page.goto('/wp-admin/post-new.php?post_type=page');
    const setup = page.getByRole('dialog', { name: 'Create a page', exact: true });
    const title = 'Navigation page with a descriptive section title', intro = 'A'.repeat(250);
    await setup.getByLabel('Page title (required)', { exact: true }).fill(title);
    await setup.getByLabel('Short introduction (optional)', { exact: true }).fill(intro);
    const heading = setup.getByRole('complementary', { name: 'Heading preview', exact: true });
    const original = await heading.elementHandle();
    await setup.getByLabel('Page type (required)', { exact: true }).selectOption('navigation');
    expect(await original.evaluate(node => node.isConnected)).toBe(true);
    await expect(heading.locator('.bc-page-creation-preview-title')).toHaveText(title);
    await expect(heading.locator('.bc-page-creation-preview > p')).toHaveText(intro);
    await expect(heading).toHaveCount(1);
    const section = setup.getByRole('region', { name: 'Navigation cards', exact: true });
    const layout = section.getByLabel('Card layout', { exact: true }), preview = section.locator('.bc-card-layout-preview');
    await expect(layout.locator('option')).toHaveCount(8);
    for (const columns of [2, 3]) await expect(layout.locator('option[value="icons-' + columns + '"]')).toHaveText('Icon cards (' + columns + ' columns)');
    await expect(setup.getByLabel('Columns on wide screens', { exact: true })).toHaveCount(0);
    for (const size of [{ width: 1440, height: 900 }, { width: 1024, height: 720 }, { width: 1280, height: 600 }]) {
        await page.setViewportSize(size);
        for (const value of ['standard', 'plain', 'image', 'icons-2', 'icons-3', 'rows', 'short', 'directory']) {
            await section.scrollIntoViewIfNeeded(); await layout.focus(); await layout.selectOption(value);
            await expect(layout).toBeFocused();
            const style = value.startsWith('icons-') ? 'icons' : value;
            await expect(setup.locator('.bc-card-layout-preview')).toHaveCount(1);
            await expect(preview.locator('.bc-card-layout-art--' + style)).toBeVisible();
            if (style === 'icons') await expect(preview.locator('.bc-card-preview-item')).toHaveCount(Number(value.slice(-1)));
            const controlBox = await layout.boundingBox(), previewBox = await preview.boundingBox();
            expect(previewBox.x).toBeGreaterThan(controlBox.x + controlBox.width);
            await expect(layout).toBeInViewport({ ratio: 1 }); await expect(preview).toBeInViewport({ ratio: 1 });
            await expect(setup.getByRole('button', { name: 'Next: location and path', exact: true })).toBeInViewport({ ratio: 1 });
            expect(await setup.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
            await expect(heading.locator('.bc-page-creation-preview-title')).toHaveText(title);
            await expect(heading.locator('.bc-page-creation-preview > p')).toHaveText(intro);
        }
    }
    await layout.selectOption('icons-2');
    await setup.getByLabel('This page starts a guide', { exact: true }).check();
    await expect(section).toHaveCount(0); await expect(heading).toHaveCount(1);
    await setup.getByLabel('This page starts a guide', { exact: true }).uncheck();
    await expect(layout).toHaveValue('icons-2');
    await page.setViewportSize({ width: 1440, height: 900 });
    await section.scrollIntoViewIfNeeded();
    const sectionBox = await section.boundingBox(), previewBox = await preview.boundingBox();
    expect(Math.abs(sectionBox.y - previewBox.y)).toBeLessThanOrEqual(5);
    await page.screenshot({ path: path.join(directory, 'setup-navigation-settings.png') });
    await assertAxe(page, 'setup-heading-and-navigation', '.bc-page-creation');
    await setup.locator('.bc-page-creation-body').evaluate(node => { node.scrollTop = 0; });
    await expect(heading).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: path.join(directory, 'setup-heading-preserved.png') });
    await page.setViewportSize({ width: 640, height: 450 });
    await layout.scrollIntoViewIfNeeded();
    const controlBox = await layout.boundingBox(), narrowBox = await preview.boundingBox();
    expect(narrowBox.y).toBeGreaterThan(controlBox.y + controlBox.height);
    await preview.scrollIntoViewIfNeeded(); await expect(preview).toBeInViewport({ ratio: 1 });
    expect(await setup.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
    await expect(setup.getByRole('button', { name: 'Next: location and path', exact: true })).toBeInViewport({ ratio: 1 });
});

test('Introduction controls keep overlong pasted text and enforce 250 characters in setup and saving', async ({ page }) => {
    await editor(page);
    await page.evaluate(() => wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false));
    await openPageSettings(page);
    const intro = await introduction(page);
    await intro.fill('A'.repeat(251));
    await expect(intro).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByText(/251 \/ 250 characters/)).toBeVisible();
    const error = await page.evaluate(async id => {
        try { await wp.apiFetch({ path: '/wp/v2/pages/' + id, method: 'POST', data: { excerpt: 'A'.repeat(251) } }); }
        catch (error) { return error.code; }
    }, fixtures.editor);
    expect(error).toBe('bcgov_clarity_introduction_too_long');
    await expect(intro).toHaveValue('A'.repeat(251));
    await intro.fill('A'.repeat(250));
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    expect(await page.evaluate(async id => (await wp.apiFetch({ path: '/wp/v2/pages/' + id + '?context=edit' })).excerpt.raw, fixtures.editor)).toBe('A'.repeat(250));
    await page.goto('/wp-admin/post-new.php?post_type=page');
    const setup = page.getByRole('dialog', { name: 'Create a page', exact: true });
    await expect(setup).toBeVisible();
    await setup.getByLabel('Page title (required)', { exact: true }).fill('New page');
    const short = setup.getByLabel('Short introduction (optional)', { exact: true });
    await short.fill('B'.repeat(251));
    await expect(setup.locator('.bc-introduction-control .components-base-control__help')).toHaveCSS('color', 'rgb(179, 45, 46)');
    await expect(short).toHaveCSS('border-color', 'rgb(179, 45, 46)');
    await setup.getByRole('button', { name: 'Next: location and path', exact: true }).click();
    await expect(short).toBeFocused();
    await expect(setup.locator('.bc-introduction-control .components-base-control__help')).toContainText('to continue');
    await expect(short).toBeVisible(); await expect(short).toHaveValue('B'.repeat(251));
    await short.fill('B'.repeat(250));
    await expect(setup.locator('.bc-introduction-control .components-base-control__help')).not.toHaveCSS('color', 'rgb(179, 45, 46)');
    await setup.getByRole('button', { name: 'Next: location and path', exact: true }).click();
    await expect(setup.getByRole('button', { name: 'Choose parent page', exact: true })).toBeVisible();
});

test('Every navigation card layout matches heights within each row with uneven copy and sublinks', async ({ page }) => {
    await editor(page);
    await page.evaluate(async ids => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        await wp.apiFetch({ path: '/wp/v2/pages/' + ids.topic, method: 'POST', data: { excerpt: 'A longer introduction explains what people can find here and how this section helps them. It supplies enough detail to wrap across several lines while another card uses a very short description.' } });
        await wp.apiFetch({ path: '/wp/v2/pages/' + ids.other, method: 'POST', data: { excerpt: 'Short introduction.' } });
        await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Zebra chapter', parent: ids.root, status: 'publish', excerpt: 'Another destination.' } });
        await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Nested chapter', parent: ids.topic, status: 'publish', excerpt: 'Details within a chapter.' } });
        await wp.apiFetch({ path: '/wp/v2/pages/' + ids.root, method: 'POST', data: { template: 'bc-topic-landing', meta: { _bc_guide_start: false, _bc_navigation_cards: 'standard' }, content: '<!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /-->' } });
    }, fixtures);
    await page.setViewportSize({ width: 1800, height: 1000 });
    await page.goto(`/wp-admin/post.php?post=${fixtures.root}&action=edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, fixtures.root);
    await openPageSettings(page);
    const panel = page.getByRole('button', { name: 'Page setup', exact: true });
    if (await panel.getAttribute('aria-expanded') !== 'true') await panel.click();
    const surface = await canvas(page), choice = page.getByLabel('Card layout', { exact: true });
    for (const style of ['standard', 'plain', 'image', 'icons', 'rows']) {
        await choice.selectOption(style === 'icons' ? 'icons-3' : style);
        const cards = surface.locator(`.bc-navigation-style-${style} .bc-navigation-card`);
        await expect(cards).toHaveCount(3);
        const boxes = await cards.evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return { top: Math.round(r.top), height: r.height }; }));
        const rows = new Map();
        for (const box of boxes) { if (!rows.has(box.top)) rows.set(box.top, []); rows.get(box.top).push(box.height); }
        if (style !== 'rows') expect([...rows.values()].some(heights => heights.length > 1)).toBe(true);
        for (const heights of rows.values()) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
        expect(await cards.locator('a[href]').count()).toBe(0);
        await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
        const publicPage = await page.context().newPage();
        try {
            await publicPage.goto(`/?page_id=${fixtures.root}`);
            const publicCards = publicPage.locator(`.bc-navigation-style-${style} .bc-navigation-card`);
            await expect(publicCards).toHaveCount(3);
            const rows = await publicCards.evaluateAll(nodes => {
                const rows = {};
                for (const node of nodes) { const r = node.getBoundingClientRect(), key = Math.round(r.top); (rows[key] ||= []).push(r.height); }
                return Object.values(rows);
            });
            for (const heights of rows) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
        } finally { await publicPage.close(); }
    }
});

test('An established navigation page switches to a guide and back with the existing movable block', async ({ page }) => {
    await editor(page);
    const guidePages = await page.evaluate(async () => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        const create = data => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { status: 'publish', ...data } });
        const root = await create({ title: 'Guide transition fixture', template: 'bc-topic-landing', meta: { _bc_guide_start: false, _bc_navigation_cards: 'image' }, content: '<!-- wp:paragraph --><p>Keep opening context.</p><!-- /wp:paragraph --><!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /--><!-- wp:paragraph --><p>Keep closing context.</p><!-- /wp:paragraph -->' });
        const first = await create({ title: 'Chapter one', parent: root.id });
        await create({ title: 'Chapter two', parent: root.id });
        await create({ title: 'Chapter three', parent: root.id });
        await create({ title: 'Nested chapter', parent: first.id });
        return { root: root.id, topic: first.id };
    });
    await page.goto(`/wp-admin/post.php?post=${guidePages.root}&action=edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, guidePages.root);
    await openPageSettings(page);
    const setup = page.getByRole('button', { name: 'Page setup', exact: true });
    if (await setup.getAttribute('aria-expanded') !== 'true') await setup.click();
    const surface = await canvas(page), toggle = page.getByLabel('This page starts a guide', { exact: true });
    const before = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
    await expect(surface.locator('.bc-navigation-style-image .bc-navigation-card')).toHaveCount(3);
    await toggle.check();
    await expect(surface.locator('.bc-navigation-style-rows .bc-navigation-card')).toHaveCount(4);
    await expect(surface.locator('.bc-grandchild-links')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Navigation cards', exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Card layout', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()))).toBe(before);
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    const publicPage = await page.context().newPage();
    try {
        await publicPage.goto(`/?page_id=${guidePages.root}`);
        await expect(publicPage.locator('.bc-navigation-style-rows .bc-navigation-card')).toHaveCount(4);
        await expect(publicPage.locator('.bc-layout-title-guide')).toBeVisible();
        await publicPage.goto(`/?page_id=${guidePages.topic}`);
        await expect(publicPage.locator('.bc-guide-position')).toContainText('Chapter 1 of 4');
    } finally { await publicPage.close(); }
    await toggle.uncheck();
    await expandPanel(page, 'Page setup');
    await expect(surface.locator('.bc-navigation-style-image .bc-navigation-card')).toHaveCount(3);
    await expect(page.getByLabel('Card layout', { exact: true })).toHaveValue('image');
    expect(await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()))).toBe(before);
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.reload();
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, guidePages.root);
    await expect((await canvas(page)).locator('.bc-navigation-style-image .bc-navigation-card')).toHaveCount(3);
});

test('Icon cards offer two or three columns with live previews, saved preferences and responsive stacking', async ({ page }) => {
    await editor(page);
    const root = await page.evaluate(async () => {
        wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false);
        const create = data => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { status: 'publish', ...data } });
        const parent = await create({ title: 'Icon columns fixture', template: 'bc-topic-landing', meta: { _bc_navigation_cards: 'icons' }, content: '<!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /-->' });
        for (let index = 1; index <= 4; index++) await create({ title: 'Destination ' + index, parent: parent.id, excerpt: index === 1 ? 'A longer introduction gives people enough detail to understand the destination. Its extra text wraps over more lines than the shorter descriptions in neighbouring cards.' : 'Short description.' });
        return parent.id;
    });
    await page.setViewportSize({ width: 1800, height: 1000 });
    await page.goto(`/wp-admin/post.php?post=${root}&action=edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, root);
    await page.evaluate(async () => { wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    await openPageSettings(page);
    const panel = page.getByRole('button', { name: 'Page setup', exact: true });
    if (await panel.getAttribute('aria-expanded') !== 'true') await panel.click();
    const choice = page.getByLabel('Card layout', { exact: true }), surface = await canvas(page);
    await expect(choice).toHaveValue('icons-3');
    for (const columns of [3, 2]) {
        await choice.selectOption('icons-' + columns);
        const grid = surface.locator(`.bc-navigation-columns-${columns} .bc-navigation-cards`);
        await expect(grid.locator('.bc-navigation-card')).toHaveCount(4);
        expect(await grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(/\s+/).length)).toBe(columns);
        const rows = await grid.locator('.bc-navigation-card').evaluateAll(nodes => {
            const rows = {};
            for (const node of nodes) { const r = node.getBoundingClientRect(); (rows[Math.round(r.top)] ||= []).push(r.height); }
            return Object.values(rows);
        });
        for (const heights of rows) expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
        const content = await page.evaluate(() => wp.blocks.serialize(wp.data.select('core/block-editor').getBlocks()));
        expect(content).not.toContain('previewColumns');
        await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
        const publicPage = await page.context().newPage();
        try {
            await publicPage.goto(`/?page_id=${root}`);
            for (const [width, expected] of [[1800, columns], [1000, 2], [600, 1]]) {
                await publicPage.setViewportSize({ width, height: 1000 });
                const grid = publicPage.locator(`.bc-navigation-columns-${columns} .bc-navigation-cards`);
                await expect.poll(() => grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(/\s+/).length)).toBe(expected);
            }
        } finally { await publicPage.close(); }
    }
    await page.reload();
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, root);
    await page.evaluate(async () => { wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false); await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); });
    await openPageSettings(page);
    if (await panel.getAttribute('aria-expanded') !== 'true') await panel.click();
    await expect(page.getByLabel('Card layout', { exact: true })).toHaveValue('icons-2');
});


test('Navigation prose and callouts use the body width while Topic pages retain their reading measure', async ({ page }) => {
    await editor(page);
    const navigation = await page.evaluate(async () => {
        const content = '<!-- wp:paragraph --><p>Use the available width for this navigation page introduction.</p><!-- /wp:paragraph --><!-- wp:group {"className":"bc-component-callout","layout":{"type":"default"}} --><div class="wp-block-group bc-component-callout"><!-- wp:paragraph --><p>Use the callout container width for this note.</p><!-- /wp:paragraph --></div><!-- /wp:group -->';
        const page = await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Navigation width fixture', status: 'publish', template: 'bc-topic-landing', content } });
        return page.id;
    });
    for (const width of [1400, 600]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/?page_id=${navigation}`);
        const measurements = await page.locator('.bc-topic-content').evaluate(body => {
            const paragraph = body.querySelector(':scope > p'), callout = body.querySelector('.bc-component-callout'), text = callout.querySelector('p');
            const style = getComputedStyle(callout);
            return { body: body.clientWidth, prose: paragraph.getBoundingClientRect().width, callout: callout.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), text: text.getBoundingClientRect().width, overflow: document.documentElement.scrollWidth - innerWidth };
        });
        expect(Math.abs(measurements.body - measurements.prose)).toBeLessThan(2);
        expect(Math.abs(measurements.callout - measurements.text)).toBeLessThan(2);
        expect(measurements.overflow).toBeLessThanOrEqual(1);
    }
    await page.setViewportSize({ width: 1800, height: 1000 });
    await topic(page);
    await expect(page.locator('.bc-detail-body > p').first()).toHaveCSS('max-width', '832px');
    await editor(page);
    const surface = await setPattern(page, 'callout-paragraph');
    await page.evaluate(() => {
        const p = wp.blocks.createBlock('core/paragraph', { content: 'Ordinary text across the available content width.' });
        wp.data.dispatch('core/block-editor').insertBlocks(p, 0);
        wp.data.dispatch('core/editor').editPost({ template: 'bc-topic-landing' });
    });
    const rootParagraph = surface.locator('.is-root-container > [data-type="core/paragraph"]').first();
    await expect(rootParagraph).toHaveCSS('max-width', '1024px');
    await expect(surface.locator('.bc-component-callout p').first()).toHaveCSS('max-width', '100%');
    await page.evaluate(() => wp.data.dispatch('core/editor').editPost({ template: 'default' }));
    await expect(rootParagraph).toHaveCSS('max-width', '832px');
    expect(await surface.locator('.bc-component-callout').evaluate(node => getComputedStyle(node).getPropertyValue('--bc-component-reading-width').trim())).toBe('');
    expect(await page.evaluate(() => wp.data.select('core/editor').getEditorSettings().styles.filter(style => style.bcgovClarityNavigationWidth).length)).toBe(0);
});

async function expandPanel(page, name) {
    const button = page.getByRole('button', { name, exact: true });
    await expect(button).toBeVisible();
    if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
    return button;
}
async function editFixture(page, id) {
    await page.goto(`/wp-admin/post.php?post=${id}&action=edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, id);
    await page.evaluate(() => wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false));
    await openPageSettings(page);
}

async function startImageChild(page, title) {
    await editor(page);
    await page.evaluate(() => wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false));
    await openPageSettings(page);
    const parent = await page.evaluate(async title => (await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title, status: 'publish', template: 'bc-topic-landing', meta: { _bc_navigation_cards: 'image' } } })).id, title);
    await page.goto('/wp-admin/post-new.php?post_type=page', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.wp?.data?.select('core/editor')?.getCurrentPostId());
    await page.evaluate(() => wp.data.dispatch('core/preferences').set('core/edit-post', 'welcomeGuide', false));
    const setup = page.getByRole('dialog', { name: 'Create a page', exact: true });
    await setup.getByLabel('Page title (required)', { exact: true }).fill('Setup image child');
    await setup.getByLabel('Page type (required)', { exact: true }).selectOption('navigation');
    await setup.getByLabel('Card layout', { exact: true }).selectOption('icons-2');
    return { setup, parent, title };
}

async function finishLocation(page, { setup, title }) {
    await setup.getByRole('button', { name: 'Next: location and path', exact: true }).click();
    await setup.getByRole('button', { name: 'Choose parent page', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Choose parent page', exact: true });
    await picker.getByLabel('Search pages', { exact: true }).fill(title);
    await picker.locator('.bc-location-choice').filter({ hasText: title }).click();
    const next = setup.getByRole('button', { name: 'Next: finish setup', exact: true });
    await expect(next).toBeEnabled();
    await setup.locator('.bc-page-creation-body').evaluate(node => { node.scrollTop = node.scrollHeight; });
    await next.click();
    await expect.poll(() => setup.locator('.bc-page-creation-body').evaluate(node => node.scrollTop)).toBe(0);
    await expect(setup.getByRole('heading', { name: 'Finish setup', exact: true })).toBeFocused();
    await expect(setup.getByRole('checkbox', { name: 'Show section navigation', exact: true })).toBeChecked();
    const optional = setup.locator('.bc-page-creation-optional');
    return optional;
}

async function openRequiredIconPicker(page, setup) {
    await setup.getByRole('button', { name: 'Create draft', exact: true }).click();
    await expect(setup.getByText('Choose a page icon.', { exact: true })).toBeVisible();
    await setup.getByRole('button', { name: 'Choose page icon', exact: true }).click();
    const icons = page.getByRole('dialog', { name: 'Choose a page icon', exact: true });
    await expect(icons.getByLabel('Search icons', { exact: true })).toBeFocused();
    return icons;
}

async function chooseDocumentIcon(page, setup) {
    const icons = await openRequiredIconPicker(page, setup);
    await icons.getByLabel('Search icons', { exact: true }).fill('Document');
    await icons.getByRole('button', { name: 'Document', exact: true }).click();
    await expect(icons).toHaveCount(0);
    await expect(setup.getByRole('button', { name: 'Page icon: Document', exact: true })).toBeFocused();
}

test('Setup keeps actions visible on short screens and restores the selected layout after guide mode', async ({ page }) => {
    const child = await startImageChild(page, 'Short screen fixture');
    const { setup } = child;
    await setup.getByLabel('This page starts a guide', { exact: true }).check();
    await expect(setup.getByLabel('Card layout', { exact: true })).toHaveCount(0);
    await expect(setup.getByRole('heading', { name: 'Navigation cards', exact: true })).toHaveCount(0);
    await expect(setup.locator('.bc-card-layout-preview')).toHaveCount(0);
    await setup.getByLabel('This page starts a guide', { exact: true }).uncheck();
    await expect(setup.getByLabel('Card layout', { exact: true })).toHaveValue('icons-2');
    const optional = await finishLocation(page, child);
    await expect(optional).not.toHaveAttribute('open', '');
    await expect(setup.getByRole('button', { name: 'Choose image', exact: true })).not.toBeVisible();
    await expect(optional.getByRole('button', { name: 'Choose image', exact: true, includeHidden: true })).toHaveCount(1);
    await chooseDocumentIcon(page, setup);
    for (const size of [{ width: 1280, height: 720 }, { width: 640, height: 450 }]) {
        await page.setViewportSize(size);
        for (const open of [false, true]) {
            if (await optional.evaluate(node => node.open) !== open) await optional.locator('summary').click();
            const button = setup.getByRole('button', { name: 'Create draft', exact: true });
            await expect(button).toBeInViewport({ ratio: 1 });
            expect(await setup.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
        }
    }
    await setup.getByRole('button', { name: 'Choose image', exact: true }).scrollIntoViewIfNeeded();
    await expect(setup.getByRole('button', { name: 'Choose image', exact: true })).toBeInViewport({ ratio: 0.95 });
    await expect(setup.getByRole('button', { name: 'Create draft', exact: true })).toBeInViewport({ ratio: 1 });
    await setup.locator('.bc-page-creation-body').evaluate(node => { node.scrollTop = node.scrollHeight; });
    await setup.getByRole('button', { name: '3. Finish setup', exact: true }).click();
    await expect.poll(() => setup.locator('.bc-page-creation-body').evaluate(node => node.scrollTop)).toBe(0);
    await expect(setup.getByRole('button', { name: 'Page icon: Document', exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(directory, 'setup-short-screen.png') });
    await expect(setup.getByRole('button', { name: 'Choose image', exact: true })).toHaveCount(1);
});

test('Page icon picker exposes selection and returns focus to setup', async ({ page }) => {
    const child = await startImageChild(page, 'Icon picker fixture');
    const { setup } = child;
    await finishLocation(page, child);
    const icons = await openRequiredIconPicker(page, setup);
    expect(await icons.locator('.bc-page-icon-choice').count()).toBeGreaterThan(30);
    expect(await icons.locator('.bc-page-icon-choice').first().evaluate(node => getComputedStyle(node.parentElement).gridTemplateColumns.split(/\s+/).length)).toBeGreaterThan(2);
    await page.screenshot({ path: path.join(directory, 'page-icon-catalogue.png') });
    await assertAxe(page, 'page-icon-grid', '.bc-page-icon-modal');
    await icons.getByLabel('Search icons', { exact: true }).fill('payroll');
    const moneyLabel = await page.evaluate(() => bcgovClarityIconOptions.find(icon => icon.value === 'wallet').label);
    await expect(icons.getByRole('button', { name: moneyLabel, exact: true })).toBeVisible();
    await icons.getByLabel('Search icons', { exact: true }).fill('Document');
    await icons.getByRole('button', { name: 'Document', exact: true }).click();
    await expect(icons).toHaveCount(0);
    await expect(setup.getByRole('button', { name: 'Page icon: Document', exact: true })).toBeFocused();
    await setup.getByRole('button', { name: 'Page icon: Document', exact: true }).click();
    const selectedIcon = icons.getByRole('button', { name: 'Document Selected', exact: true });
    await selectedIcon.hover();
    await expect(selectedIcon).toHaveCSS('background-color', 'rgb(237, 245, 252)');
    await expect(selectedIcon).toHaveCSS('color', 'rgb(0, 51, 102)');
    await selectedIcon.focus();
    await expect(selectedIcon).toHaveCSS('background-color', 'rgb(237, 245, 252)');
    await expect(selectedIcon).toHaveCSS('color', 'rgb(0, 51, 102)');
    await assertAxe(page, 'selected-page-icon', '.bc-page-icon-modal');
    await page.screenshot({ path: path.join(directory, 'selected-page-icon.png') });
    await page.keyboard.press('Escape');
    await expect(setup).toBeVisible();
});

test('Creating and publishing a child preserves movable card order and section links', async ({ page }) => {
    const child = await startImageChild(page, 'Plain cards setup fixture');
    const { setup, parent } = child;
    await finishLocation(page, child);
    await chooseDocumentIcon(page, setup);
    await page.setViewportSize({ width: 1280, height: 720 });
    await setup.getByRole('button', { name: 'Create draft', exact: true }).click();
    await expect(setup).toHaveCount(0);
    expect(await page.evaluate(() => wp.data.select('core/block-editor').getBlocks()[0].name)).toBe('bcgov-clarity/child-page-cards');
    const created = await page.evaluate(async () => {
        const editor = wp.data.select('core/editor'), id = editor.getCurrentPostId(), actions = wp.data.dispatch('core/block-editor');
        await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Generated child destination', parent: id, status: 'publish' } });
        await actions.insertBlocks(wp.blocks.createBlock('core/paragraph', { content: 'Before the movable cards.' }), 0);
        await actions.insertBlocks(wp.blocks.createBlock('core/paragraph', { content: 'After the movable cards.' }), wp.data.select('core/block-editor').getBlockOrder().length);
        wp.data.dispatch('core/editor').editPost({ status: 'publish' });
        await wp.data.dispatch('core/editor').savePost();
        return id;
    });
    expect(await page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('meta')._bc_navigation_cards)).toBe('icons');
    expect(await page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('meta')._bc_navigation_columns)).toBe(2);
    await expect.poll(() => page.evaluate(() => wp.data.select('core/editor').getEditedPostAttribute('parent'))).toBe(parent);
    const published = await page.context().newPage();
    try {
        await published.goto('/?page_id=' + created);
        await expect(published.locator('.bc-navigation-cards-frame')).toHaveCount(1);
        const menu = published.locator('.bc-section-rail, .bc-section-toggle, .bc-section-menu');
        await expect(menu).toHaveCount(0);
        await expect(published.locator('.bc-breadcrumbs').getByRole('link', { name: 'Plain cards setup fixture' })).toBeVisible();
        await expect(published.locator('.bc-navigation-card').getByRole('link', { name: 'Generated child destination', exact: true })).toBeVisible();
        const order = await published.locator('main').evaluate(node => {
            const before = Array.from(node.querySelectorAll('p')).find(p => p.textContent === 'Before the movable cards.');
            const after = Array.from(node.querySelectorAll('p')).find(p => p.textContent === 'After the movable cards.');
            const cards = node.querySelector('.bc-navigation-cards-frame');
            return !!(before.compareDocumentPosition(cards) & Node.DOCUMENT_POSITION_FOLLOWING) && !!(cards.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING);
        });
        expect(order).toBe(true);
        await published.setViewportSize({ width: 390, height: 844 });
        await expect(menu).toHaveCount(0);
        await page.evaluate(parent => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Another destination', parent, status: 'publish' } }), parent);
        await published.reload();
        const side = published.locator('.bc-section-rail');
        await expect(side.locator('.bc-section-toggle')).toBeVisible();
        await published.setViewportSize({ width: 1400, height: 900 });
        await expect(side.getByRole('link', { name: 'Another destination' })).toBeVisible();
        await expect(side.locator('[aria-current="page"]')).toHaveText('Setup image child');
        await expect(side.getByText('Generated child destination')).toHaveCount(0);
    } finally { await published.close(); }
});

test('Published children of image cards expose the image control in the sidebar', async ({ page }) => {
    await editor(page);
    const id = await page.evaluate(async () => {
        const create = data => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { ...data, status: 'publish' } });
        const parent = await create({ title: 'Sidebar image parent', template: 'bc-topic-landing', meta: { _bc_navigation_cards: 'image' } });
        return (await create({ title: 'Sidebar image child', parent: parent.id, template: 'bc-topic-landing' })).id;
    });
    await editFixture(page, id);
    await expandPanel(page, 'Page icon and image');
    await expect(page.getByRole('button', { name: 'Choose image', exact: true })).toBeVisible();
});

test('View page reuses the page preview tab across clicks and an editor reload', async ({ page, context }) => {
    await editor(page);
    await editFixture(page, fixtures.topic);
    const view = page.getByRole('link', { name: /^View page(?:\s*\(opens in a new tab\))?$/i }).first();
    if (!await view.count()) throw new Error('View links: ' + JSON.stringify(await page.locator('a[href]').evaluateAll(nodes => nodes.map(n => ({ text: n.textContent, label: n.getAttribute('aria-label'), href: n.getAttribute('href') })).filter(n => /view|preview/i.test(n.text + n.label)))));
    const opened = context.waitForEvent('page');
    await view.click();
    const preview = await opened;
    await preview.waitForLoadState('domcontentloaded');
    expect(await preview.evaluate(() => window.name)).toBe('wp-preview-' + fixtures.topic);
    const count = context.pages().length;
    for (const reload of [false, true]) {
        if (reload) { await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => wp?.data?.select('core/editor')?.getCurrentPostId()); }
        const loaded = preview.waitForEvent('domcontentloaded');
        await view.click(); await loaded;
        expect(context.pages().length).toBe(count);
    }
    await preview.close();
    const reopened = context.waitForEvent('page'); await view.click();
    const replacement = await reopened; await replacement.waitForLoadState('domcontentloaded');
    expect(await replacement.evaluate(() => window.name)).toBe('wp-preview-' + fixtures.topic);
    await replacement.close();
});

test('Moved page address follows the saved parent paths even when the titles changed', async ({ page }) => {
    await editor(page);
    const { id, parent } = await page.evaluate(async () => {
        const create = (title, parent = 0) => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title, parent, status: 'publish' } });
        const root = await create('Navigation page fixture');
        const middle = await create('Long reference fixture', root.id);
        const guide = await create('Writer guide fixture', middle.id);
        await create('Before you start fixture', guide.id);
        const child = await create('Step by step fixture');
        for (const [record, title] of [[root, 'Pay and benefits'], [middle, 'Benefits'], [guide, 'From writer brief to finished pages']]) {
            await wp.apiFetch({ path: '/wp/v2/pages/' + record.id, method: 'POST', data: { title } });
        }
        return { id: child.id, parent: guide.id };
    });
    await editFixture(page, id);
    await expandPanel(page, 'Location and path');
    await page.getByRole('button', { name: 'Choose parent page', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Choose parent page' });
    await picker.getByLabel('Search pages', { exact: true }).fill('From writer brief to finished pages');
    await picker.locator('.bc-location-choice').filter({ hasText: 'From writer brief to finished pages' }).first().click();
    const trail = page.locator('.bc-location-current');
    const address = page.locator('.bc-page-sidebar-panel .bc-page-address');
    await expect(trail).toHaveText('Pay and benefits › Benefits › From writer brief to finished pages');
    await page.waitForFunction(() => !wp.data.select('core/editor').isPostSavingLocked());
    const panel = page.locator('.bc-page-sidebar-panel').filter({ has: trail });
    await expect(panel.getByText('Address preview', { exact: true })).toBeVisible();
    const preview = await address.textContent();
    await page.evaluate(() => wp.data.dispatch('core/editor').savePost());
    const saved = await page.evaluate(id => wp.apiFetch({ path: '/wp/v2/pages/' + id + '?context=edit' }), id);
    expect(saved.link).toBe(preview);
    expect(saved.link).toContain('/navigation-page-fixture/long-reference-fixture/writer-guide-fixture/step-by-step-fixture');
    await expect(panel.getByText('Saved address', { exact: true })).toBeVisible();
    expect(saved.parent).toBe(parent);
    await expect(address).toHaveText(saved.link);
    await editFixture(page, id);
    await expandPanel(page, 'Location and path');
    await expect(trail).toHaveText('Pay and benefits › Benefits › From writer brief to finished pages');
    await expect(address).toHaveText(saved.link);
    await panel.getByText('Why the address looks different').click();
    await expect(panel.locator('.bc-parent-paths li')).toHaveText([
        'Pay and benefits uses navigation-page-fixture', 'Benefits uses long-reference-fixture',
        'From writer brief to finished pages uses writer-guide-fixture',
    ]);
});

test('Short lists match heights, disclose extra links by keyboard and switch to responsive Rows', async ({ page }) => {
    await editor(page);
    const id = await page.evaluate(async () => {
        const create = data => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { status: 'publish', ...data } });
        const root = await create({ title: 'Leave and time off', template: 'bc-topic-landing', meta: { _bc_navigation_cards: 'short' }, content: '<!-- wp:bcgov-clarity/child-page-cards /-->' });
        for (const [index, title] of ['Vacation', 'Leave without pay', 'Medical appointments'].entries()) {
            const topic = await create({ title, parent: root.id, menu_order: index, excerpt: index ? 'Find out what to do before you request time away from work.' : 'Plan a vacation.' });
            for (let n = 1; n <= [4, 5, 0][index]; n++) await create({ title: title + ' link ' + n, parent: topic.id });
        }
        return root.id;
    });
    const viewer = await page.context().newPage();
    await viewer.setViewportSize({ width: 1600, height: 960 });
    await viewer.goto('/?page_id=' + id);
    const cards = viewer.locator('.bc-navigation-card'), first = cards.nth(0), second = cards.nth(1);
    await expect(cards).toHaveCount(3);
    await expect(first.locator('li:visible')).toHaveCount(4);
    await expect(viewer.locator('.bc-card-more')).toHaveCount(1);
    await expect(second.locator('li:visible')).toHaveCount(3);
    await viewer.evaluate(() => document.fonts.ready);
    const rects = await cards.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(new Set(rects.map(rect => rect.y)).size).toBe(1);
    expect(new Set(rects.map(rect => rect.height)).size).toBe(1);
    const toggle = second.locator('summary');
    await expect(toggle).toHaveAccessibleName(/Show 2 more/);
    await toggle.press('Enter');
    await expect(toggle).toHaveAccessibleName(/Show fewer/);
    await expect(second.locator('li:visible')).toHaveCount(5);
    await viewer.keyboard.press('Tab');
    await expect(second.locator('li a').nth(3)).toBeFocused();
    await toggle.press('Space');
    await expect(second.locator('li:visible')).toHaveCount(3);
    await assertAxe(viewer, 'short-lists', '.bc-navigation-cards-frame');
    await viewer.setViewportSize({ width: 390, height: 844 });
    expect((await cards.last().boundingBox()).height).toBeLessThan((await first.boundingBox()).height);
    await page.evaluate(id => wp.apiFetch({ path: '/wp/v2/pages/' + id, method: 'POST', data: { meta: { _bc_navigation_cards: 'directory' } } }), id);
    await viewer.reload();
    await expect(viewer.locator('.bc-navigation-style-directory')).toBeVisible();
    await expect(second.locator('li:visible')).toHaveCount(5);
    await expect(viewer.locator('.bc-card-more')).toHaveCount(0);
    const links = second.locator('ul'), summary = second.locator('.bc-topic-card-summary');
    expect((await links.boundingBox()).y).toBeGreaterThan((await summary.boundingBox()).y);
    expect(await viewer.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await viewer.setViewportSize({ width: 1600, height: 960 });
    expect((await links.boundingBox()).x).toBeGreaterThan((await summary.boundingBox()).x);
    await expect(links).toHaveCSS('column-count', '2');
    await assertAxe(viewer, 'directory-rows', '.bc-navigation-cards-frame');
});

test('Page controls stay in place and Navigation cards settings work in both editor tabs', async ({ page }) => {
    await editor(page);
    const id = await page.evaluate(async () => (await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Settings workflow fixture', status: 'publish', template: 'bc-topic-landing', content: '<!-- wp:paragraph --><p>Keep this content.</p><!-- /wp:paragraph -->' } })).id);
    await editFixture(page, id);
    const setup = await expandPanel(page, 'Page setup');
    await page.getByLabel('Page type', { exact: true }).selectOption('topic');
    await expect(page.getByRole('button', { name: 'Navigation cards', exact: true })).toHaveCount(0);
    await page.getByLabel('Page type', { exact: true }).selectOption('navigation');
    const setupPanel = page.locator('.bc-page-sidebar-panel').filter({ has: setup });
    await expect(setupPanel.getByLabel('Card layout', { exact: true })).toBeVisible();
    await expect(setupPanel.locator('.bc-card-layout-preview')).toBeVisible();
    await expect(setupPanel.locator('.bc-page-order')).toHaveCount(0);
    await expandPanel(page, 'Location and path');
    await expect(page.getByLabel('Page path', { exact: true })).not.toBeVisible();
    await page.getByText('Change address', { exact: true }).click();
    await page.getByLabel('Page path', { exact: true }).fill('settings-workflow-renamed');
    await expect(page.locator('.bc-page-sidebar-panel .components-notice__content').filter({ hasText: 'Changing this address may require a redirect.' })).toBeVisible();
    const visibleParents = () => page.locator('.editor-post-panel__row').filter({ has: page.locator('.editor-post-panel__row-label', { hasText: /^Parent$/ }) }).evaluateAll(rows => rows.filter(row => getComputedStyle(row).display !== 'none').length);
    expect(await visibleParents()).toBe(0);
    await page.getByRole('button', { name: 'Location and path', exact: true }).click(); expect(await visibleParents()).toBe(0);
    await expandPanel(page, 'Page navigation');
    await expect(page.getByLabel('Site menu', { exact: true })).toBeVisible();
    await expect(page.getByText('This changes the site menu only. Pages stay published and accessible through other links.', { exact: true })).toBeVisible();
    await expandPanel(page, 'Page setup');
    await expect(page.getByRole('button', { name: 'Add navigation cards', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => wp.data.select('core/block-editor').getBlocks()[0].name)).toBe('bcgov-clarity/child-page-cards');
    await expandPanel(page, 'Page setup');
    await page.getByLabel('Page type', { exact: true }).selectOption('topic');
    await expect.poll(() => page.evaluate(() => wp.data.select('core/block-editor').getBlocks().filter(block => block.name === 'bcgov-clarity/child-page-cards').length)).toBe(0);
    expect(await page.evaluate(() => wp.data.select('core/block-editor').getBlocks()[0].attributes.content)).toBe('Keep this content.');
    await page.getByLabel('Page type', { exact: true }).selectOption('navigation');
    await expect(page.getByLabel('Card layout', { exact: true })).toBeVisible();
    await page.evaluate(() => { const e = wp.data.select('core/block-editor'); wp.data.dispatch('core/block-editor').selectBlock(e.getBlocks().find(b => b.name === 'bcgov-clarity/child-page-cards').clientId); });
    await page.getByRole('tab', { name: 'Block', exact: true }).click();
    await page.getByLabel('Card layout', { exact: true }).selectOption('icons-2');
    await openPageSettings(page);
    await expect(page.getByLabel('Card layout', { exact: true })).toHaveValue('icons-2');
    await expect(page.getByLabel('Columns on wide screens', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => wp.data.select('core/block-editor').getBlocks().find(block => block.name === 'core/paragraph').attributes.content)).toBe('Keep this content.');
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => window.wp?.data?.select('core/editor')?.getCurrentPostId() === id, id);
    await openPageSettings(page); await expandPanel(page, 'Page setup');
    await expect(page.getByLabel('Card layout', { exact: true })).toHaveValue('icons-2');
    await expect(page.getByLabel('Columns on wide screens', { exact: true })).toHaveCount(0);
});

test('Related-page management lists every selection, enforces three and works at one or zero links', async ({ page }) => {
    await editor(page);
    const fixture = await page.evaluate(async () => {
        const related = [];
        await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Protected related fixture', status: 'publish', password: 'test-only' } });
        for (let i = 1; i <= 4; i++) related.push((await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Related fixture ' + i, status: 'publish' } })).id);
        const page = await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Related management fixture', status: 'publish', meta: { _bc_related_pages: related.slice(0, 3) } } });
        return { id: page.id, related };
    });
    await editFixture(page, fixture.id);
    await expandPanel(page, 'Related pages (3)');
    await expect(page.locator('.bc-related-preview > li')).toHaveCount(3);
    await expect(page.getByText('3 / 3 related pages.', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Add a related page', exact: true })).toHaveCount(0);
    const manage = page.getByRole('button', { name: 'Manage related pages', exact: true });
    await manage.click();
    const modal = page.getByRole('dialog', { name: 'Manage related pages', exact: true });
    await expect(modal.locator('.bc-editor-related-list > li')).toHaveCount(3);
    await expect(modal.getByRole('button', { name: 'Add a related page', exact: true })).toBeDisabled();
    await assertAxe(page, 'related-manager', '.bc-related-manager');
    await expect(modal.getByRole('button', { name: 'Move up: Related fixture 1', exact: true })).toBeDisabled();
    await modal.getByRole('button', { name: 'Move down: Related fixture 1', exact: true }).click();
    await expect(modal.getByRole('status')).toHaveText('Page moved to position 2.');
    await modal.getByRole('button', { name: 'Remove link: Related fixture 1', exact: true }).click();
    await expect(modal.getByRole('button', { name: 'Remove link: Related fixture 3', exact: true })).toBeFocused();
    await modal.getByRole('button', { name: 'Add a related page', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Add a related page', exact: true });
    await expect(picker.getByText('Only published pages without password protection can be added. Pages already linked are omitted.', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(picker).toHaveCount(0); await expect(modal).toBeVisible();
    await expect(modal.getByRole('button', { name: 'Add a related page', exact: true })).toBeFocused();
    await modal.getByRole('button', { name: 'Add a related page', exact: true }).click();
    await picker.getByLabel('Search pages', { exact: true }).fill('Protected related fixture');
    await expect(picker.getByText('No eligible published pages match your search.', { exact: true })).toBeVisible();
    await picker.getByLabel('Search pages', { exact: true }).fill('Related fixture 4');
    await picker.locator('.bc-location-choice').filter({ hasText: 'Related fixture 4' }).click();
    await expect(modal.locator('.bc-editor-related-list > li')).toHaveCount(3);
    await expect(modal.getByRole('button', { name: 'Add a related page', exact: true })).toBeDisabled();
    await modal.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(manage).toBeFocused();
    await expect(page.locator('.bc-related-preview > li')).toHaveCount(3);
    await page.evaluate(async () => { await wp.data.dispatch('core/editor').savePost(); });
    expect(await page.evaluate(async id => (await wp.apiFetch({ path: '/wp/v2/pages/' + id + '?context=edit' })).meta._bc_related_pages, fixture.id)).toEqual([fixture.related[1], fixture.related[2], fixture.related[3]]);
    await manage.click();
    for (const number of [2, 3]) await modal.getByRole('button', { name: 'Remove link: Related fixture ' + number, exact: true }).click();
    await modal.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.locator('.bc-related-preview > li')).toHaveCount(1);
    await page.locator('.bc-page-related-panel').getByRole('button', { name: 'Remove link: Related fixture 4', exact: true }).click();
    await expect(manage).toBeFocused();
    await manage.click();
    await expect(modal.getByText('No related pages selected.', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape'); await expect(manage).toBeFocused();
});

test('Plain cards omit stored images and Image cards stay short in responsive three-column navigation', async ({ page }) => {
    await editor(page);
    const parent = await page.evaluate(async image => {
        const parent = await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Image layout fixture', status: 'publish', template: 'bc-topic-landing', meta: { _bc_navigation_cards: 'plain' } } });
        for (let i = 1; i <= 3; i++) await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Image destination ' + i, status: 'publish', parent: parent.id, featured_media: image, excerpt: 'A short description.' } });
        return parent.id;
    }, fixtures.image);
    await page.setViewportSize({ width: 1800, height: 1000 });
    await page.goto(`/?page_id=${parent}`);
    await expect(page.locator('.bc-navigation-style-plain .bc-navigation-card')).toHaveCount(3);
    await expect(page.locator('.bc-navigation-card-image')).toHaveCount(0);
    await editFixture(page, parent);
    await page.evaluate(async id => { await wp.apiFetch({ path: '/wp/v2/pages/' + id, method: 'POST', data: { meta: { _bc_navigation_cards: 'image' } } }); }, parent);
    await page.goto(`/?page_id=${parent}`);
    await expect(page.locator('.bc-navigation-style-image .bc-navigation-card-image')).toHaveCount(3);
    for (const [width, columns] of [[1800, 3], [1000, 2], [600, 1]]) {
        await page.setViewportSize({ width, height: 1000 });
        const grid = page.locator('.bc-navigation-style-image .bc-navigation-cards');
        await expect.poll(() => grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(/\s+/).length)).toBe(columns);
        const heights = await page.locator('.bc-navigation-card-image').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
        for (const height of heights) expect(height).toBeLessThanOrEqual(145);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await assertAxe(page, 'image-navigation', '.bc-navigation-cards-frame');
});

test('Single-link cards and icon rows expose their whole surface without capturing other destinations', async ({ page, context }) => {
    test.setTimeout(240000);
    await editor(page);
    const ids = await page.evaluate(async imageId => {
        const create = data => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { status: 'publish', ...data } });
        const parent = await create({ title: 'Card surface fixture', template: 'bc-topic-landing', content: '<!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /-->' });
        const single = await create({ title: 'Single card destination', parent: parent.id, featured_media: imageId, excerpt: 'Click this description or the surrounding card.' });
        const multi = await create({ title: 'Card with another destination', parent: parent.id, excerpt: 'Multiple destinations remain separate.' });
        const grandchild = await create({ title: 'Separate grandchild destination', parent: multi.id });
        const group = (className, innerBlocks) => wp.blocks.createBlock('core/group', { className }, innerBlocks);
        const heading = text => wp.blocks.createBlock('core/heading', { level: 3, content: '<a href="' + single.link + '">' + text + '</a>' });
        const paragraph = text => wp.blocks.createBlock('core/paragraph', { content: text });
        const icon = () => wp.blocks.createBlock('bcgov-clarity/icon', { icon: 'document' });
        const media = await wp.apiFetch({ path: '/wp/v2/media/' + imageId });
        const row = group('bc-link-row', [icon(), group('bc-link-row-body', [heading('Single row destination'), paragraph('A clickable row description.')])]);
        const mixed = group('bc-link-row', [icon(), group('bc-link-row-body', [heading('Multiple row destinations'), paragraph('<a href="' + grandchild.link + '">A separate row link</a>')])]);
        const controlled = group('bc-link-row', [icon(), group('bc-link-row-body', [heading('Row with a control'), wp.blocks.createBlock('core/details', { summary: 'Independent action' }, [paragraph('Control content')])])]);
        const tile = group('bc-quick-tile', [icon(), paragraph('<a href="' + single.link + '">Single tile destination</a>'), paragraph('A clickable tile description.')]);
        const image = group('bc-image-card', [wp.blocks.createBlock('core/image', { id: imageId, url: media.source_url, alt: '' }), group('bc-image-card-body', [heading('Single image destination'), paragraph('A clickable image-card description.')])]);
        const manual = group('bc-navigation-manual-card', [icon(), group('bc-navigation-manual-body', [heading('Single manual destination'), paragraph('A clickable manual-card description.')])]);
        const textCard = group('bc-component-card', [heading('Single text-card destination'), paragraph('A clickable text-card description.')]);
        const contentBox = group('bc-component-card bc-outlined-text-card', [heading('Boxed content link'), paragraph('Ordinary boxed content.')]);
        const manualPage = await create({ title: 'Manual card surfaces', content: wp.blocks.serialize([group('bc-link-rows', [row, mixed, controlled]), tile, image, group('bc-navigation-manual bc-navigation-icons-grid', [manual]), textCard, contentBox]) });
        return { parent: parent.id, parentLink: parent.link, single: single.id, singleLink: single.link, multi: multi.id, grandchild: grandchild.id, grandchildLink: grandchild.link, manual: manualPage.id, manualLink: manualPage.link };
    }, fixtures.image);
    const live = await context.newPage();
    async function checkSurface(card) {
        await card.scrollIntoViewIfNeeded();
        const hits = await card.evaluate(node => {
            const r = node.getBoundingClientRect(), points = [[r.left + 10, r.top + 10], [r.right - 10, r.bottom - 10]];
            for (const child of node.querySelectorAll('p, img, .bc-component-icon, .bc-navigation-card-icon')) {
                const box = child.getBoundingClientRect();
                if (box.width && box.height) points.push([box.left + box.width / 2, box.top + box.height / 2]);
            }
            return points.map(([x, y]) => document.elementFromPoint(x, y)?.closest('a[href]')?.href || null);
        });
        expect(hits.length).toBeGreaterThan(2); expect(hits.every(href => href === ids.singleLink)).toBe(true);
        await expect(card.locator('a[href]')).toHaveCount(1);
    }
    try {
        for (const style of ['standard', 'plain', 'image', 'icons', 'rows']) {
            await page.evaluate(async ({ id, style }) => wp.apiFetch({ path: '/wp/v2/pages/' + id, method: 'POST', data: { meta: { _bc_navigation_cards: style } } }), { id: ids.parent, style });
            await live.goto('/?page_id=' + ids.parent);
            const single = live.locator('.bc-navigation-card').filter({ has: live.getByRole('link', { name: 'Single card destination', exact: true }) });
            await expect(single).toHaveClass(/bc-single-link-card/); await checkSurface(single);
            const box = await single.boundingBox();
            await single.click({ position: { x: box.width - 10, y: box.height - 10 } });
            await expect(live).toHaveURL(ids.singleLink);
            await live.goto('/?page_id=' + ids.parent);
            const multi = live.locator('.bc-navigation-card').filter({ has: live.getByRole('link', { name: 'Card with another destination', exact: true }) });
            await expect(multi).not.toHaveClass(/bc-single-link-card/);
            await multi.click({ position: { x: 5, y: 8 } }); await expect(live).toHaveURL(ids.parentLink);
            await multi.getByRole('link', { name: 'Separate grandchild destination', exact: true }).click();
            await expect(live).toHaveURL(ids.grandchildLink);
        }
        await live.goto('/?page_id=' + ids.manual);
        for (const title of ['Single row destination', 'Single tile destination', 'Single image destination', 'Single manual destination', 'Single text-card destination']) {
            const card = live.locator('.bc-single-link-card').filter({ has: live.getByRole('link', { name: title, exact: true }) });
            await checkSurface(card);
            await card.locator('a[href]').focus(); await live.keyboard.press('Enter');
            await expect(live).toHaveURL(ids.singleLink);
            await live.goto('/?page_id=' + ids.manual);
        }
        await expect(live.locator('.bc-link-row').filter({ hasText: 'Multiple row destinations' })).not.toHaveClass(/bc-single-link-card/);
        await expect(live.locator('.bc-outlined-text-card')).not.toHaveClass(/bc-single-link-card/);
        const controlled = live.locator('.bc-link-row').filter({ hasText: 'Row with a control' });
        await expect(controlled).not.toHaveClass(/bc-single-link-card/);
        await controlled.locator('summary').click(); await expect(controlled.locator('details')).toHaveAttribute('open', ''); await expect(live).toHaveURL(ids.manualLink);
        await assertAxe(live, 'single-link-surfaces', 'main');
    } finally { await live.close(); }
});

test('Topic pages can remove older locked navigation cards without losing text or child pages', async ({ page }) => {
    await editor(page);
    const ids = await page.evaluate(async () => {
        const parent = await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Older Topic with cards', status: 'publish', content: '<!-- wp:paragraph --><p>Keep this authored text.</p><!-- /wp:paragraph --><!-- wp:bcgov-clarity/child-page-cards {"lock":{"remove":true}} /-->' } });
        const child = await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Keep this child page', status: 'publish', parent: parent.id } });
        return { parent: parent.id, child: child.id };
    });
    await editFixture(page, ids.parent); await expandPanel(page, 'Page setup');
    await page.getByRole('button', { name: 'Remove navigation cards', exact: true }).click();
    await expect.poll(() => page.evaluate(() => wp.data.select('core/block-editor').getBlocks().length)).toBe(1);
    expect(await page.evaluate(() => wp.data.select('core/block-editor').getBlocks()[0].attributes.content)).toBe('Keep this authored text.');
    await page.evaluate(async () => wp.data.dispatch('core/editor').savePost());
    const record = await page.evaluate(async id => wp.apiFetch({ path: '/wp/v2/pages/' + id }), ids.child);
    expect(record.status).toBe('publish'); expect(record.parent).toBe(ids.parent);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(id => wp?.data?.select('core/editor')?.getCurrentPostId() === id, ids.parent);
    expect(await page.evaluate(() => wp.data.select('core/block-editor').getBlocks().some(b => b.name === 'bcgov-clarity/child-page-cards'))).toBe(false);
});

test('Reading layout widens with a round toggle and moves menus below the intro on mobile', async ({ page }) => {
    await topic(page);
    const button = page.locator('.bc-section-rail .bc-section-toggle');
    const paragraph = page.locator('.bc-detail-body > p').first();
    const before = await paragraph.boundingBox();
    await expect(page.locator('.bc-article-date time')).toHaveCount(1);
    await expect(page.locator('.bc-reading-rail [aria-current="location"]')).toHaveCSS('font-weight', '700');
    await button.click();
    await expect(button).toHaveAccessibleName('Show section menu');
    const box = await button.boundingBox(), after = await paragraph.boundingBox();
    expect(box.width).toBe(box.height);
    expect(after.x - box.x - box.width).toBeGreaterThanOrEqual(24);
    expect(after.width).toBeGreaterThan(before.width);
    await page.evaluate(() => scrollTo(0, 1800));
    await expect(page.locator('.bc-returning-header')).toHaveClass(/is-header-hidden/);
    await expect(button).toBeInViewport();
    await button.click();
    await expect(page.locator('.bc-section-overview')).toBeInViewport();
    await page.setViewportSize({ width: 320, height: 740 });
    await page.evaluate(() => scrollTo(0, 0));
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    const intro = await page.locator('.bc-page-introduction').boundingBox();
    expect((await button.boundingBox()).y).toBeGreaterThanOrEqual(intro.y + intro.height);
    await page.locator('.bc-reading-page-disclosure > summary').click();
    await page.locator('.bc-reading-page-pane a[href="#section-4"]').click();
    await expect(page.locator('#section-4')).toBeFocused();
    await expect(page.locator('.bc-reading-page-disclosure > summary')).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Reading layout keeps section context without duplicating cards and separates guide chapters', async ({ page }) => {
    const side = page.locator('.bc-section-rail');
    await page.goto('/?page_id=' + fixtures.hub);
    await expect(side.locator('[aria-current="page"]')).toHaveText('Local events');
    await expect(side.getByText('Markets')).toHaveCount(0);
    await expect(page.locator('.bc-navigation-card')).toContainText('Markets');
    const banner = await page.locator('.bc-layout-title-navigation').boundingBox();
    expect(banner.x).toBeGreaterThan((await side.boundingBox()).x);
    await page.goto('/?page_id=' + fixtures.deep);
    await expect(side.locator('.bc-section-overview')).toHaveText('Garden resources');
    await expect(side.locator('[aria-current="page"]')).toBeVisible();
    await page.goto('/?page_id=' + fixtures.guide);
    await expect(side).toHaveCount(0);
    await page.goto('/?page_id=' + fixtures.chapter);
    await expect(side.locator('ol a')).toHaveCount(3);
    await expect(side.locator('ol [aria-current="page"]')).toHaveText('Plant seeds');
});

test('Section links, divider and collapse control scroll away together, including after reopening', async ({ page }) => {
    await page.goto('/?page_id=' + fixtures.chapter);
    const side = page.locator('.bc-section-rail'), toggle = side.locator('.bc-section-toggle');
    const index = page.locator('.bc-reading-rail');
    expect((await index.boundingBox()).y).toBeGreaterThan((await page.locator('h1').boundingBox()).y + 40);
    await page.evaluate(() => scrollTo(0, 1400));
    await expect(side).not.toBeInViewport();
    await expect(toggle).not.toBeInViewport();
    await expect(index).toBeInViewport();
    await page.evaluate(() => scrollTo(0, 0));
    await toggle.click();
    await page.evaluate(() => scrollTo(0, 1300));
    await expect(toggle).toBeInViewport();
    await toggle.click();
    await expect(side.locator('ol')).toBeInViewport();
    await expect(toggle).toBeInViewport();
    await page.evaluate(() => scrollBy(0, 950));
    await expect(side).not.toBeInViewport();
    await page.evaluate(() => scrollTo(0, 0));
    await expect(toggle).toBeInViewport();
});

test('Labelled list rows stay editable and publish as a responsive description list', async ({ page }) => {
    await editor(page);
    const surface = await setPattern(page, 'labelled-list');
    const list = surface.locator('.bc-labelled-list[data-block]');
    const labels = list.locator('.bc-labelled-term[contenteditable=true]');
    const footer = list.locator('[data-bc-collection-controls]');
    await expect(labels).toHaveCount(2);
    await labels.first().fill('Group A');
    await list.locator('.bc-labelled-details p[contenteditable=true]').first().fill('First explanation.');
    await labels.last().fill('Group B');
    await list.locator('.bc-labelled-details p[contenteditable=true]').last().fill('Second explanation.');
    await page.evaluate(() => {
        const store = wp.data.select('core/block-editor'), actions = wp.data.dispatch('core/block-editor');
        const list = store.getBlocks()[0].innerBlocks[1];
        const row = list.innerBlocks[1], create = wp.blocks.createBlock;
        actions.insertBlocks([
            create('core/paragraph', { content: '<a href="/source/">Read the source</a>' }),
            create('core/list', {}, [create('core/list-item', { content: 'A requirement' })])
        ], 1, row.clientId, false);
    });
    await footer.getByRole('button', { name: 'Add row' }).click();
    await expect(labels).toHaveCount(3);
    await labels.last().fill('Group C');
    await list.locator('.bc-labelled-details p[contenteditable=true]').last().fill('Third explanation.');
    await footer.getByRole('button', { name: 'Duplicate row' }).click();
    await expect(labels).toHaveCount(4);
    await expect(labels.last()).toHaveText('Group C');
    await footer.getByRole('button', { name: /^Remove row/ }).click();
    await page.getByRole('button', { name: 'Remove item', exact: true }).click();
    await expect(labels).toHaveCount(3);
    await labels.last().click();
    await footer.getByRole('button', { name: 'Move up' }).click();
    await expect(labels.nth(1)).toHaveText('Group C');
    const id = await page.evaluate(async () => {
        const store = wp.data.select('core/block-editor'), actions = wp.data.dispatch('core/block-editor');
        const [heading] = store.getBlocks()[0].innerBlocks;
        actions.updateBlockAttributes(heading.clientId, { content: 'Compare groups' });
        const content = wp.blocks.serialize(store.getBlocks());
        const saved = await wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { title: 'Labelled list example', status: 'publish', content } });
        return saved.id;
    });
    await page.goto('/wp-admin/post.php?post=' + id + '&action=edit', { waitUntil: 'domcontentloaded' });
    const reopened = await canvas(page);
    await expect(reopened.locator('.bc-labelled-term[contenteditable=true]')).toHaveText(['Group A', 'Group C', 'Group B']);
    expect(await page.evaluate(() => {
        const valid = blocks => blocks.every(block => block.isValid && block.name !== 'core/missing' && valid(block.innerBlocks));
        return valid(wp.data.select('core/block-editor').getBlocks());
    })).toBe(true);
    await page.goto('/?page_id=' + id);
    const live = page.locator('dl.bc-labelled-list');
    await expect(live.locator('dt')).toHaveText(['Group A', 'Group C', 'Group B']);
    await expect(live.locator('dd').nth(1)).toHaveText('Third explanation.');
    const moved = live.locator('dd').last();
    await expect(moved.locator('li')).toHaveText('A requirement');
    await expect(moved.locator('a')).toHaveAttribute('href', '/source/');
    await expect(live.locator('h2, h3, button')).toHaveCount(0);
    const term = live.locator('dt').first(), details = live.locator('dd').first();
    expect((await details.boundingBox()).x).toBeGreaterThan((await term.boundingBox()).x);
    await assertAxe(page, 'labelled-list', 'dl.bc-labelled-list');
    await live.evaluate(node => node.classList.add('is-style-stacked'));
    expect((await details.boundingBox()).x).toBe((await term.boundingBox()).x);
    await live.evaluate(node => node.classList.remove('is-style-stacked'));
    await page.setViewportSize({ width: 375, height: 812 });
    expect((await details.boundingBox()).x).toBe((await term.boundingBox()).x);
    expect((await details.boundingBox()).y).toBeGreaterThan((await term.boundingBox()).y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Section menus underline links only on hover or keyboard focus', async ({ page }) => {
    await page.goto('/?page_id=' + fixtures.deep);
    const side = page.locator('.bc-section-rail');
    const parent = side.getByRole('link', { name: 'Local events', exact: true });
    const toggle = side.getByRole('button', { name: /pages in Local events/ });
    for (const width of [1400, 390]) {
        await page.setViewportSize({ width, height: 900 });
        if (width === 390) await side.locator('.bc-section-toggle').click();
        await expect(side.locator('.bc-section-overview a')).toHaveCSS('text-decoration-line', 'none');
        await expect(parent).toHaveCSS('text-decoration-line', 'none');
        await expect(side.getByRole('link', { name: 'Winter market' })).toHaveCSS('text-decoration-line', 'none');
        await expect(side.locator('[aria-current="page"]')).toHaveCSS('text-decoration-line', 'none');
        await expect(side.locator('[aria-current="page"]')).toHaveCSS('font-weight', '700');
        await parent.hover();
        await expect(parent).toHaveCSS('text-decoration-line', 'underline');
        await page.mouse.move(0, 0);
        await expect(parent).toHaveCSS('text-decoration-line', 'none');
        await toggle.focus();
        await page.keyboard.press('Shift+Tab');
        await expect(parent).toBeFocused();
        await expect(parent).toHaveCSS('text-decoration-line', 'underline');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(parent).toHaveCSS('text-decoration-line', 'none');
        await toggle.click();
    }
});

test('Browse topics ends at three levels and local navigation still reaches level four', async ({ page }) => {
    await page.goto('/?page_id=' + fixtures.deep);
    const side = page.locator('.bc-section-rail');
    const child = side.getByRole('link', { name: 'Winter market' });
    await expect(child).toBeVisible();
    await side.getByRole('button', { name: 'Hide pages in Markets' }).click();
    await expect(child).toBeHidden();
    await expect(side.getByRole('link', { name: 'Markets' })).toBeVisible();
    await page.getByRole('button', { name: 'Browse topics', exact: true }).click();
    const menu = page.locator('.bc-mega');
    await menu.getByRole('button', { name: 'Garden resources' }).click();
    await menu.getByRole('button', { name: 'Local events' }).click();
    await expect(menu.locator('.bc-mega-description').filter({ hasText: 'Find local events.' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Markets', exact: true })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Markets' })).toHaveCount(0);
});

test('Navigation introductions fill the banner with and without section navigation', async ({ page }) => {
    await page.setViewportSize({ width: 1650, height: 900 });
    for (const id of [fixtures.root, fixtures.hub]) {
        await page.goto('/?page_id=' + id);
        const intro = page.locator('.bc-layout-title-navigation .bc-page-introduction');
        const gap = await intro.evaluate(node => {
            const header = node.parentElement, style = getComputedStyle(header);
            return header.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - node.querySelector('p').getBoundingClientRect().width;
        });
        expect(Math.abs(gap)).toBeLessThan(2);
    }
});

test('Navigation setup explains top-level pages and remembers a nested sidebar opt-out', async ({ page }) => {
    await editor(page);
    await page.goto('/wp-admin/post-new.php?post_type=page');
    const setup = page.getByRole('dialog', { name: 'Create a page', exact: true });
    await setup.getByLabel('Page title (required)', { exact: true }).fill('Navigation choices');
    await setup.getByLabel('Page type (required)', { exact: true }).selectOption('navigation');
    await setup.getByRole('button', { name: 'Next: location and path', exact: true }).click();
    const pick = setup.getByRole('button', { name: 'Choose parent page', exact: true });
    await pick.click();
    const picker = page.getByRole('dialog', { name: 'Choose parent page', exact: true });
    await picker.locator('.bc-location-top').click();
    const next = setup.getByRole('button', { name: 'Next: finish setup', exact: true });
    await next.click();
    const back = setup.getByRole('button', { name: '2. Location and path' });
    const sidebar = setup.getByRole('checkbox', { name: 'Show section navigation', exact: true });
    await expect(setup.getByText(/Top-level navigation pages use cards only/)).toBeVisible();
    await expect(sidebar).toHaveCount(0);
    await setup.locator('.bc-page-creation-optional summary').click();
    expect(await setup.evaluate(root => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) if (walker.currentNode.textContent.trim() === '0') return true;
        return false;
    })).toBe(false);
    await back.click();
    await pick.click();
    await picker.getByLabel('Search pages', { exact: true }).fill('Community programs');
    await picker.locator('.bc-location-choice').filter({ hasText: 'Community programs' }).first().click();
    await next.click();
    await expect(sidebar).toBeChecked();
    await sidebar.uncheck();
    await back.click();
    await next.click();
    await expect(sidebar).not.toBeChecked();
    await setup.getByRole('button', { name: 'Choose page icon', exact: true }).click();
    const icons = page.getByRole('dialog', { name: 'Choose a page icon', exact: true });
    await icons.getByLabel('Search icons', { exact: true }).fill('Document');
    await icons.getByRole('button', { name: 'Document', exact: true }).click();
    await setup.getByRole('button', { name: 'Create draft', exact: true }).click();
    await expect(setup).toHaveCount(0);
    const id = await page.evaluate(() => wp.data.select('core/editor').getCurrentPostId());
    await editFixture(page, id);
    await expandPanel(page, 'Page navigation');
    await expect(page.getByLabel('Show section navigation', { exact: true })).not.toBeChecked();
});

test('Heading preview keeps applicability and omits the selected audience', async ({ page }) => {
    await editor(page);
    await page.evaluate(async () => {
        for (const [name, term] of [['bc_audience', 'Sample readers'], ['bc_applicability', 'Sample group']]) {
            await wp.apiFetch({ path: '/wp/v2/' + name, method: 'POST', data: { name: term } });
        }
    });
    await page.goto('/wp-admin/post-new.php?post_type=page');
    const setup = page.getByRole('dialog', { name: 'Create a page', exact: true });
    await setup.getByLabel('Page title (required)', { exact: true }).fill('Test audience preview');
    await setup.getByRole('button', { name: 'Next: location and path', exact: true }).click();
    await setup.getByRole('button', { name: 'Choose parent page', exact: true }).click();
    await page.locator('.bc-location-top').click();
    await setup.getByRole('button', { name: 'Next: finish setup', exact: true }).click();
    await setup.locator('.bc-page-creation-optional summary').click();
    for (const [label, term] of [['Written for', 'Sample readers'], ['Applies to', 'Sample group']]) {
        const field = setup.locator('.bc-page-creation-terms').filter({ hasText: label });
        await field.locator('input').click();
        await field.getByText(term, { exact: true }).first().click();
        await expect(field.locator('.components-form-token-field__token-text')).toContainText(term);
    }
    const preview = setup.locator('.bc-page-creation-preview');
    await expect(preview).toContainText('Sample group');
    await expect(preview).not.toContainText('Written for');
    await expect(preview).not.toContainText('Sample readers');
});

test('Numbered step headings line up with numbers on desktop and clear them on mobile', async ({ page }) => {
    await topic(page);
    const pattern = fixtures.patterns.find(entry => entry.slug === 'bcgov-clarity/numbered-step-cards');
    await page.locator('.bc-detail-body').evaluate((body, content) => {
        body.innerHTML = content;
        body.querySelector('h3').textContent = 'Record your leave';
    }, pattern.content);
    const card = page.locator('.bc-steps-cards .bc-step').first();
    const position = () => card.evaluate(node => {
        const title = node.querySelector('h3').getBoundingClientRect();
        return { start: title.top - node.getBoundingClientRect().top, height: title.height, marker: parseFloat(getComputedStyle(node, '::before').height) };
    });
    const wide = await position();
    expect(Math.abs(wide.start + wide.height / 2 - wide.marker / 2)).toBeLessThan(3);
    await page.setViewportSize({ width: 390, height: 800 });
    const mobile = await position();
    expect(mobile.start).toBeGreaterThan(mobile.marker);
});

test('Navigation sidebar blends into the page and retains the current page highlight', async ({ page }) => {
    await page.goto('/?page_id=' + fixtures.hub);
    const side = page.locator('.bc-section-rail');
    await expect(side.locator('.bc-section-popup')).toBeVisible();
    await expect(side.locator('.bc-section-popup')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(side.locator('[aria-current="page"]')).toHaveCSS('font-weight', '700');
    expect(await side.locator('[aria-current="page"]').evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
    await expect(page.locator('.bc-navigation-card').first()).toBeVisible();
});

test('An Editor can save page settings without template administration access', async ({ page }) => {
    await login(page, 'test-editor');
    await page.addLocatorHandler(page.getByRole('dialog', { name: /Welcome/ }), async dialog => {
        await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    }, { noWaitAfter: true });
    await editFixture(page, fixtures.editorPage);
    await expandPanel(page, 'Page setup');
    await expect(page.getByLabel('Page type', { exact: true })).toHaveValue('navigation');
    await expect(page.locator('.editor-sidebar .editor-template-actions-panel__action:visible')).toHaveCount(0);
    const intro = await introduction(page);
    await intro.fill('Saved by an editor.');
    await page.evaluate(() => wp.data.dispatch('core/editor').savePost());
    await editFixture(page, fixtures.editorPage);
    await expect(await introduction(page)).toHaveValue('Saved by an editor.');
});

for (const dataForm of [false, true]) {
    test('Clarity page type replaces native template controls in ' + (dataForm ? 'DataForm' : 'classic') + ' inspector', async ({ page }) => {
        test.skip(dataForm && parseInt(fixtures.wordpress, 10) < 7, 'DataForm inspector is unavailable on the minimum version.');
        await login(page);
        await page.addInitScript(enabled => {
            Object.defineProperty(window, '__experimentalDataFormInspector', { configurable: true, get: () => enabled, set() {} });
        }, dataForm);
        await editFixture(page, fixtures.hub);
        await expandPanel(page, 'Page setup');
        await expect(page.getByLabel('Page type', { exact: true })).toHaveValue('navigation');
        const sidebar = page.locator('.editor-sidebar');
        if (dataForm) {
            for (const name of ['Slug', 'Parent', 'Template']) {
                const field = sidebar.locator('.dataforms-layouts-panel__field-label').filter({ hasText: new RegExp('^' + name + '$') });
                await expect(field).toHaveCount(1);
                await expect(field).toBeHidden();
            }
            await expect(sidebar.locator('.dataforms-layouts-panel__field-label').filter({ hasText: /^Status$/ })).toBeVisible();
            const title = sidebar.locator('.components-panel__body-title').filter({ hasText: /^Template:/ });
            await expect(title).toHaveCount(1);
            await expect(title).toBeHidden();
        } else {
            await expect(sidebar.locator('[aria-label="Template options"]')).toBeHidden();
            await expect(sidebar.locator('.editor-post-parent__panel-toggle')).toBeHidden();
            await expect(sidebar.locator('.editor-post-url__panel-toggle')).toBeHidden();
        }
        await expect(sidebar.locator('.editor-template-actions-panel__action:visible')).toHaveCount(0);
    });
}

test('A closed mobile page index skips heading reads and refreshes when reopened', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await topic(page);
    const index = page.locator('.bc-reading-page-disclosure');
    await expect(index).toHaveJSProperty('open', false);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('.bc-returning-header')).toHaveClass(/is-header-hidden/);
    const reads = await page.evaluate(async () => {
        const heading = document.getElementById('section-1');
        const rect = heading.getBoundingClientRect;
        let count = 0;
        heading.getBoundingClientRect = function () { count++; return rect.call(this); };
        try {
            window.dispatchEvent(new Event('scroll'));
            await new Promise(resolve => requestAnimationFrame(resolve));
            return count;
        } finally { delete heading.getBoundingClientRect; }
    });
    expect(reads).toBe(0);
    await index.evaluate(node => { node.open = true; });
    await expect(index.locator('a[aria-current="location"]')).toHaveAttribute('href', '#section-10');
    await page.setViewportSize({ width: 1400, height: 900 });
    await expect(page.locator('.bc-reading-navigation')).toHaveClass(/is-desktop-navigation/);
    await expect.poll(() => page.locator('.bc-reading-navigation').evaluate(node => node.style.getPropertyValue('--bc-reading-content-height'))).toMatch(/^\d+px$/);
});

test('Page setup recovers when the only sibling disappears during save', async ({ page }) => {
    await editor(page);
    const fixture = await page.evaluate(async () => {
        const create = data => wp.apiFetch({ path: '/wp/v2/pages', method: 'POST', data: { status: 'publish', ...data } });
        const parent = await create({ title: 'Order recovery fixture' });
        const sibling = await create({ title: 'Disappearing sibling', parent: parent.id });
        return { parent: parent.id, sibling: sibling.id };
    });
    await page.goto('/wp-admin/post-new.php?post_type=page');
    const setup = page.getByRole('dialog', { name: 'Create a page', exact: true });
    await setup.getByLabel('Page title (required)', { exact: true }).fill('Retained draft');
    await setup.getByRole('button', { name: 'Next: location and path' }).click();
    await setup.getByRole('button', { name: 'Choose parent page' }).click();
    const picker = page.getByRole('dialog', { name: 'Choose parent page', exact: true });
    await picker.getByLabel('Search pages', { exact: true }).fill('Order recovery fixture');
    await picker.locator('.bc-location-choice').filter({ hasText: 'Order recovery fixture' }).first().click();
    const next = setup.getByRole('button', { name: 'Next: finish setup' });
    await next.click();
    await setup.getByRole('button', { name: 'Choose page icon' }).click();
    const icons = page.getByRole('dialog', { name: 'Choose a page icon', exact: true });
    await icons.getByLabel('Search icons', { exact: true }).fill('Document');
    await icons.getByRole('button', { name: 'Document', exact: true }).click();
    // Remove the selected neighbour after the editor has loaded its own list.
    await page.evaluate(id => {
        let removed = false;
        wp.apiFetch.use(async (options, proceed) => {
            if (!removed && options.data?.bcgov_clarity_position?.after === id) {
                removed = true;
                await wp.apiFetch({ path: '/wp/v2/pages/' + id, method: 'DELETE' });
            }
            return proceed(options);
        });
    }, fixture.sibling);
    await setup.getByRole('button', { name: 'Create draft', exact: true }).click();
    const position = setup.getByLabel('Position in this section', { exact: true });
    await expect(position).toBeEnabled();
    await expect(setup.getByText(/no longer available/)).toBeVisible();
    await position.selectOption('first');
    await next.click();
    await setup.getByRole('button', { name: 'Try saving again', exact: true }).click();
    await expect(setup).toHaveCount(0);
    const saved = await page.evaluate(() => wp.apiFetch({ path: '/wp/v2/pages/' + wp.data.select('core/editor').getCurrentPostId() + '?context=edit' }));
    expect(saved.parent).toBe(fixture.parent);
    expect(saved.title.raw).toBe('Retained draft');
    expect(saved.status).toBe('draft');
});

test('Desktop page index checks nearby headings and follows jumps and layout changes', async ({ page }) => {
    await topic(page);
    const current = page.locator('.bc-reading-page-pane a[aria-current="location"]');
    const jump = number => page.evaluate(n => {
        const target = document.getElementById('section-' + n);
        window.scrollBy({ top: target.getBoundingClientRect().top + 10, behavior: 'instant' });
    }, number);
    await page.evaluate(() => document.fonts.ready);
    await jump(6);
    await expect(current).toHaveAttribute('href', '#section-6');
    const reads = await page.evaluate(async () => {
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
        await frame(); await frame();
        const headings = Array.from(document.querySelectorAll('h2[id^="section-"]'));
        let count = 0;
        for (const heading of headings) {
            const rect = heading.getBoundingClientRect.bind(heading);
            heading.getBoundingClientRect = () => { count++; return rect(); };
        }
        try {
            for (let i = 0; i < 5; i++) {
                window.dispatchEvent(new Event('scroll'));
                await frame();
            }
            return count;
        } finally {
            for (const heading of headings) delete heading.getBoundingClientRect;
        }
    });
    expect(reads).toBeGreaterThan(0);
    expect(reads).toBeLessThanOrEqual(10);
    await jump(2);
    await expect(current).toHaveAttribute('href', '#section-2');
    // Move a later heading above the current one without resizing the article.
    const moved = page.locator('#section-9');
    await moved.evaluate(node => { node.style.transform = 'translateY(-' + (node.getBoundingClientRect().top + 20) + 'px)'; });
    await expect(current).toHaveAttribute('href', '#section-9');
    await jump(4);
    await expect(current).toHaveAttribute('href', '#section-9');
    await moved.evaluate(node => { node.style.transform = ''; });
    await expect(current).toHaveAttribute('href', '#section-4');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(current).toHaveAttribute('href', '#section-10');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(current).toHaveAttribute('href', '#section-1');
});

test('Page sidebar groups native audience fields and shows the current icon once', async ({ page }) => {
    await editor(page);
    const fixture = await page.evaluate(async () => {
        const create = (name, data) => wp.apiFetch({ path: '/wp/v2/' + name, method: 'POST', data });
        const audience = await create('bc_audience', { name: 'Sidebar readers' });
        const group = await create('bc_applicability', { name: 'Sidebar group' });
        const post = await create('pages', { title: 'Grouped settings', status: 'draft', meta: { _bc_page_icon: 'book' } });
        return { id: post.id, audience: audience.id, group: group.id };
    });
    await editFixture(page, fixture.id);
    const audience = page.locator('.bc-page-sidebar-panel').filter({ hasText: 'Audience and applicability' });
    await expandPanel(page, 'Audience and applicability');
    await expect(page.getByRole('button', { name: /^(Written for|Applies to)$/ })).toHaveCount(0);
    await expect(audience.locator('.bc-audience-field > strong')).toHaveText(['Written for', 'Applies to']);
    const readers = audience.getByRole('checkbox', { name: 'Sidebar readers' });
    const group = audience.getByRole('checkbox', { name: 'Sidebar group' });
    await readers.check();
    await group.check();
    await expandPanel(page, 'Page icon and image');
    const icon = page.locator('.bc-page-sidebar-panel .bc-page-icon-trigger');
    await expect(icon).toHaveAccessibleName('Book / learning, Change icon');
    await expect(icon).not.toContainText('Page icon');
    await expect(page.locator('.bc-page-sidebar-panel .bc-page-icon-label')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Choose image', exact: true })).toBeVisible();
    await icon.click();
    const picker = page.getByRole('dialog', { name: 'Choose a page icon', exact: true });
    await picker.getByRole('button', { name: 'Document', exact: true }).click();
    await expect(icon).toHaveAccessibleName('Document, Change icon');
    await page.evaluate(() => wp.data.dispatch('core/editor').savePost());
    const saved = await page.evaluate(id => wp.apiFetch({ path: '/wp/v2/pages/' + id + '?context=edit' }), fixture.id);
    expect(saved.bc_audience).toEqual([fixture.audience]);
    expect(saved.bc_applicability).toEqual([fixture.group]);
    expect(saved.meta._bc_page_icon).toBe('document');
    await editFixture(page, fixture.id);
    await expandPanel(page, 'Audience and applicability');
    await expect(readers).toBeChecked();
    await expect(group).toBeChecked();
});

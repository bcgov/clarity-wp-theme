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

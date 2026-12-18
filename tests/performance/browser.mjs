import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { instrument } from '../js/runtime.mjs';
import { root } from '../paths.mjs';

// Replay only the captured HTML and local theme assets. No network or live site.
async function topic(browser, file, expected) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('requestfailed', request => {
        if (request.url().includes('/themes/bcgov-clarity/assets/')) errors.push(request.url());
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/topic') return route.fulfill({ body: html, contentType: 'text/html' });
        const match = url.pathname.match(/^\/wp-content\/themes\/bcgov-clarity\/(assets\/[\w./-]+)$/);
        if (!match || match[1].includes('..')) return route.abort();
        return route.fulfill({ path: path.join(root, match[1]), headers: { 'access-control-allow-origin': '*' } });
    });
    const html = await fs.readFile(file, 'utf8');
    const origin = new URL(html.match(/https?:\/\/[^'"]+?\/wp-content\/themes\/bcgov-clarity\/assets\//)[0]).origin;
    await page.goto(origin + '/topic');
    await page.waitForSelector('[data-bc-reading-navigation] [aria-current="location"]', { timeout: 6000 });
    const result = await page.evaluate(async () => {
        const data = JSON.parse(document.querySelector('[data-bc-mega-data]').textContent);
        const total = node => node.children.reduce((n, child) => n + 1 + total(child), 0);
        const headings = [...document.querySelectorAll('h2[id^="leave-"]')];
        let reads = 0;
        for (const heading of headings) {
            const original = heading.getBoundingClientRect.bind(heading);
            heading.getBoundingClientRect = () => { reads++; return original(); };
        }
        const pause = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await pause();
        reads = 0;
        const positions = [];
        for (const n of [3, 10, 20, 40, 60, 75, 51, 18, 4, 1, 36, 70]) {
            const top = headings[n - 1].getBoundingClientRect().top + scrollY;
            reads--; // Exclude the test's own measurement.
            scrollTo({ top: top - 10, behavior: 'instant' });
            await pause();
            const active = document.querySelectorAll('[data-bc-reading-navigation] [aria-current="location"]');
            if (active.length !== 1 || active[0].hash !== '#leave-' + n) throw Error('Incorrect index at ' + n + ': ' + active[0]?.hash);
            positions.push(n);
        }
        const scrollReads = reads;
        const click = selector => document.querySelector(selector).click();
        click('button.bc-mega-top');
        click('[data-node-id="10085"]');
        const start = performance.now();
        click('[data-node-id="10086"]');
        const links = document.querySelectorAll('.bc-mega-column:last-child .bc-mega-page');
        if (!links.length || !links[0].getBoundingClientRect().height) throw Error('Third level unavailable');
        return { nodes: total(data.sections[0]), headings: headings.length, positions, scrollReads,
            thirdLevelLinks: links.length, branchMs: Math.round((performance.now() - start) * 10) / 10 };
    });
    assert.equal(result.nodes, expected);
    assert.equal(result.headings, 80);
    assert.equal(result.thirdLevelLinks, 2 + (expected - 40) / 4);
    assert.deepEqual(errors, []);
    await page.close();
    return result;
}

async function picker(browser, directory, size, related) {
    const file = path.join(directory, size + (related ? '-related' : '-parent') + '.json');
    const { batches, ms, queries } = JSON.parse(await fs.readFile(file, 'utf8'));
    const page = await browser.newPage();
    await page.addScriptTag({ path: path.join(directory, 'picker-deps.js') });
    await page.addScriptTag({ content: instrument('page-location', ['pickerModel', 'searchPages']) });
    const result = await page.evaluate(async ({ batches, related }) => {
        window.bcgovClarityPageSettings = { locationStatuses: ['publish', 'draft', 'pending', 'future', 'private'] };
        let requests = 0, pending = 0, concurrent = 0;
        window.wp.apiFetch = async ({ path }) => {
            const params = new URL(path, 'http://localhost').searchParams;
            if (params.get('per_page') !== '100' || params.get('bcgov_clarity_page_picker') !== 'true' ||
                params.get('context') !== 'edit' || params.get('_fields') !== fields ||
                params.get('status') !== 'publish,draft,pending,future,private') throw Error('Unexpected picker query');
            requests++;
            concurrent = Math.max(concurrent, ++pending);
            await Promise.resolve();
            pending--;
            return new Response(batches[Number(params.get('page')) - 1], { headers: { 'X-WP-TotalPages': batches.length } });
        };
        const fields = 'id,parent,title,status,slug' + (related ? ',bcgov_clarity_protected' : '');
        const pages = await window.bcgovClarityLoadPages({ _fields: fields }, new AbortController().signal);
        const { pickerModel, searchPages } = window.__clarityTest;
        const modelTimes = [], searchTimes = [];
        for (let i = 0; i < 4; i++) {
            const start = performance.now();
            const { eligible } = pickerModel(pages, 10084, related, []);
            const built = performance.now();
            const matches = searchPages(eligible, 'employee services');
            const end = performance.now();
            if (eligible.length !== pages.length - 1 || !matches.some(item => item.id === 10000 + pages.length)) throw Error('Incomplete picker');
            if (i) { modelTimes.push(built - start); searchTimes.push(end - built); }
        }
        const median = times => Math.round(times.sort((a, b) => a - b)[1] * 10) / 10;
        return { requests, concurrent, records: pages.length, modelMs: median(modelTimes), searchMs: median(searchTimes) };
    }, { batches, related });
    assert.equal(result.records, size);
    assert.equal(result.requests, Math.ceil(size / 100));
    assert.ok(result.concurrent <= 3);
    await page.close();
    return { ...result, jsonBytes: batches.reduce((n, batch) => n + Buffer.byteLength(batch), 0), dispatchMs: ms, dispatchQueries: queries };
}

export async function replay(directory, scenarios) {
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
    try {
        const report = { chromium: browser.version(), topics: {}, pickers: {} };
        for (const [size, shape, promote] of scenarios) {
            const key = size + '-' + shape;
            report.topics[key] = await topic(browser, path.join(directory, key + '-topic-1.html'), 40 + promote);
            if (!promote) {
                report.pickers[size] = { parent: await picker(browser, directory, size, false), related: await picker(browser, directory, size, true) };
            }
        }
        return report;
    } finally { await browser.close(); }
}

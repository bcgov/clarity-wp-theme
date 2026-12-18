import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { replay } from './browser.mjs';

function median(numbers) {
    return numbers.slice().sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
}

export async function report(directory, profile, scenarios, targets, samples) {
    const rows = [];
    const read = file => fs.readFile(path.join(directory, file), 'utf8');
    for (const [size, shape] of scenarios) {
        for (const [type, target] of Object.entries(targets)) {
            const key = [size, shape, type].join('-');
            const html = await read(key + '-1.html');
            const runs = [];
            for (let i = 1; i <= samples; i++) {
                const entry = JSON.parse(await read(key + '-' + i + '.json'));
                assert.equal(entry.wordpress, profile.wordpress);
                assert.ok(entry.php.startsWith(profile.php + '.'));
                assert.equal(entry.page, target, key);
                assert.equal(entry.blocks['bcgov-clarity/mega-menu'].bytes > 0, type !== 'control', key);
                runs.push(entry);
            }
            assert.equal(Buffer.byteLength(html), runs[0].bytes, key);
            assert.ok(html.includes('data-reading-section-disclosure'), key);
            if (type === 'cards') {
                assert.equal(html.match(/class="bc-topic-card bc-navigation-card"/g)?.length, 12);
                assert.equal(html.match(/class="bc-grandchild-links"/g)?.length, 12);
            }
            if (type === 'chapter') assert.ok(html.includes('Chapter 4 of 8'), key);
            if (type === 'topic' || type === 'control') assert.ok(html.includes('id="leave-80"'), key);
            const measure = fn => median(runs.map(fn));
            const block = name => measure(run => run.blocks['bcgov-clarity/' + name].ms);
            rows.push({
                key, ms: measure(run => run.ms), queries: measure(run => run.queries),
                peakMiB: +(measure(run => run.peakBytes) / 1048576).toFixed(1),
                htmlBytes: runs[0].bytes, gzipBytes: gzipSync(html).length,
                menuBytes: runs[0].blocks['bcgov-clarity/mega-menu'].bytes,
                menuMs: block('mega-menu'), titleMs: block('page-title'), cardsMs: block('child-page-cards'),
                collections: runs[0].collections, lists: runs[0].lists, timings: runs.map(run => run.ms),
            });
        }
    }
    const { theme, wordpress, php } = JSON.parse(await read('100-deep-topic-1.json'));
    const browser = await replay(directory, scenarios);
    const summary = { theme, wordpress, php, node: process.version, samples, rows, ...browser };
    const file = path.join(directory, 'summary.json');
    await fs.writeFile(file, JSON.stringify(summary, null, 2) + '\n');
    console.table(rows, ['key', 'ms', 'queries', 'peakMiB', 'htmlBytes', 'menuMs', 'cardsMs']);
    console.log('Results saved to', file);
}

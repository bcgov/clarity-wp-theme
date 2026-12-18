import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';
import os from 'node:os';
import { unzipSync } from 'fflate';
import postcss from 'postcss';
import { JSDOM } from 'jsdom';
import { parseDocument } from 'yaml';
import { root } from './paths.mjs';
import { toolchainError } from './toolchain.mjs';
import { packageTheme } from '../tools/package-theme.mjs';

function files(directory, extension) {
    return fs.readdirSync(path.join(root, directory), { recursive: true })
        .filter(name => name.endsWith(extension)).map(name => path.join(root, directory, name));
}

test('Distributable archives are repeatable and contain runtime files without development tooling', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-archive-'));
    try {
        const first = await packageTheme(root, path.join(directory, 'first.zip'));
        const second = await packageTheme(root, path.join(directory, 'second.zip'));
        assert.equal(first.sha256, second.sha256);
        const files = Object.keys(unzipSync(fs.readFileSync(path.join(directory, 'first.zip'))));
        for (const name of ['style.css', 'functions.php', 'theme.json', 'assets/js/site-header.js', 'parts/header.html', 'LICENSE.txt']) assert.ok(files.includes('bcgov-clarity/' + name), name);
        assert.ok(!files.some(name => /\/(?:node_modules|tests|test-results|\.git|dist)\//.test(name)));
        assert.ok(!files.includes('bcgov-clarity/package.json'));
        await assert.rejects(packageTheme(root, path.join(directory, 'unsafe.zip'), '../other'), /Theme directory/);
    } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('Packaging skips retired files without deleting them or changing historical packages', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-retired-'));
    const source = path.join(directory, 'theme'), zip = path.join(directory, 'theme.zip');
    try {
        const manifest = await packageTheme(root, zip);
        const retired = JSON.parse(fs.readFileSync(path.join(root, 'tools/retired-theme-files.json'), 'utf8'));
        assert.ok(retired.includes('patterns/banner-solid-compact.php'));
        for (const file of [...manifest.files, 'tools/retired-theme-files.json', ...retired]) {
            const target = path.join(source, file);
            fs.mkdirSync(path.dirname(target), { recursive: true });
            if (retired.includes(file)) fs.writeFileSync(target, 'Old file');
            else fs.copyFileSync(path.join(root, file), target);
        }
        const current = await packageTheme(source, zip);
        assert.deepEqual(current.excluded, retired);
        assert.equal(current.sha256, manifest.sha256);
        assert.ok(current.files.includes('patterns/labelled-list.php'));
        for (const file of retired) assert.equal(fs.readFileSync(path.join(source, file), 'utf8'), 'Old file');
        fs.unlinkSync(path.join(source, 'tools/retired-theme-files.json'));
        const historical = await packageTheme(source, zip);
        assert.ok(retired.every(file => historical.files.includes(file)));
    } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('Every theme and test script parses', () => {
    const scripts = [...files('assets/js', '.js'), ...files('tests', '.mjs'), ...files('tools', '.mjs')];
    for (const file of scripts) {
        if (file.endsWith('.mjs')) {
            const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
            assert.equal(result.status, 0, result.stderr || String(result.error || file));
        } else {
            new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
        }
    }
    assert.ok(scripts.length > 0);
});

test('Every theme stylesheet parses', () => {
    for (const file of [path.join(root, 'style.css'), ...files('assets/css', '.css')]) {
        postcss.parse(fs.readFileSync(file, 'utf8'), { from: file });
    }
});

test('Numbered step markers stay hidden under every layout rule, including container queries', () => {
    const rules = [];
    for (const name of ['components', 'pattern-components', 'editor']) {
        postcss.parse(fs.readFileSync(path.join(root, 'assets/css', name + '.css'), 'utf8')).walkRules(rule => {
            if (!rule.selector.includes('.bc-steps') || rule.selector.includes('::')) return;
            for (const declaration of rule.nodes) {
                if (declaration.prop === 'display') rules.push({ selector: rule.selector, display: declaration.value });
            }
        });
    }
    const dom = new JSDOM('');
    try {
        const document = dom.window.document;
        for (const layout of ['simple', 'connected', 'cards', 'roadmap']) {
            for (const marker of ['', 'numbers', 'icons']) {
                for (const editor of [false, true]) {
                    document.body.className = editor ? 'editor-styles-wrapper' : '';
                    const icon = '<div class="bc-component-icon"></div>';
                    const markerBlock = editor ? '<div class="wp-block-bcgov-clarity-icon" data-marker>' + icon + '</div>' : '<div class="bc-component-icon" data-marker></div>';
                    document.body.innerHTML = '<ol class="bc-steps bc-steps-' + layout + (marker ? ' bc-steps-' + marker : '') + '"><li class="bc-step">' + markerBlock + '<div class="step-content"><div class="bc-component-icon" data-content-icon></div></div></li></ol>';
                    const target = document.querySelector('[data-marker]');
                    // Check every conditional rule too: no wide-screen override may
                    // force stored markers visible when the selected mode is Numbers.
                    const matching = rules.filter(rule => target.matches(rule.selector));
                    const description = `${layout}/${marker || 'default numbers'}/${editor ? 'editor' : 'published'}`;
                    if (marker === 'icons') {
                        assert.ok(!matching.some(rule => rule.display === 'none'), description + ' hides icon markers');
                    } else {
                        assert.ok(matching.some(rule => rule.display === 'none'), description + ' does not hide stored markers');
                        assert.deepEqual(matching.filter(rule => rule.display !== 'none'), [], description + ' forces markers visible');
                    }
                    const contentIcon = document.querySelector('[data-content-icon]');
                    assert.ok(!rules.some(rule => rule.display === 'none' && contentIcon.matches(rule.selector)), description + ' hides an icon inside content');
                }
            }
        }
    } finally { dom.window.close(); }
});

test('Plain text and Heading and paragraph share compact heading and paragraph spacing', () => {
    const rules = [];
    postcss.parse(fs.readFileSync(path.join(root, 'assets/css/page-framework.css'), 'utf8')).walkRules(rule => {
        for (const declaration of rule.nodes) {
            if (declaration.prop === 'margin-block-start') rules.push({ selector: rule.selector, value: declaration.value });
        }
    });
    const dom = new JSDOM('');
    try {
        const document = dom.window.document;
        const contexts = [
            ['wp-block-post-content is-layout-flow', false],
            ['bc-detail-body is-layout-flow', false],
            ['is-root-container', false],
            ['wp-block-group is-layout-flow', false],
            ['wp-block-group is-layout-constrained', false],
            ['wp-block-group bc-heading-paragraph is-layout-flow', true],
        ];
        for (const level of [2, 3, 4, 5, 6]) {
            for (const [classes, pattern] of contexts) {
                const content = `<div class="${classes}"><h${level}>Heading</h${level}><p>First paragraph</p><p>Second paragraph</p></div>`;
                document.body.innerHTML = pattern ? '<div class="bc-pattern">' + content + '</div>' : content;
                const [first, second] = document.querySelectorAll('p');
                assert.ok(rules.some(rule => rule.value === '.75rem' && first.matches(rule.selector)), classes + '/h' + level + ' lacks the shared heading gap');
                assert.ok(rules.some(rule => rule.value === '1rem' && second.matches(rule.selector)), classes + '/h' + level + ' lacks the shared paragraph gap');
            }
        }
        for (const classes of ['wp-block-group is-layout-flex', 'wp-block-group is-layout-grid', 'wp-block-group bc-notice is-layout-flow', 'wp-block-group bc-component-card is-layout-flow']) {
            document.body.innerHTML = `<div class="${classes}"><h2>Heading</h2><p>Text</p></div>`;
            const paragraph = document.querySelector('p');
            assert.deepEqual(rules.filter(rule => paragraph.matches(rule.selector) && ['.75rem', '1rem'].includes(rule.value)), [], classes + ' receives article text spacing');
        }
    } finally { dom.window.close(); }
});

test('Ordinary headings retain H2/H3 sizes and distinguish Clarity H4 with compact line height', () => {
    const theme = JSON.parse(fs.readFileSync(path.join(root, 'theme.json')));
    const sizes = Object.fromEntries(theme.settings.typography.fontSizes.map(size => [size.slug, size.size]));
    assert.equal(theme.styles.elements.h2.typography.fontSize, '2rem');
    assert.equal(sizes['heading-three'], '1.75rem');
    assert.equal(theme.styles.elements.h4.typography.fontSize, '1.375rem');
    assert.equal(theme.styles.elements.heading.typography.lineHeight, '1.25');
});

test('Theme JSON, test profiles and dependency lock parse', () => {
    for (const name of ['theme.json', 'theme-sources.json', 'package.json', 'package-lock.json', 'tests/profiles.json']) {
        JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
    }
    const profiles = JSON.parse(fs.readFileSync(path.join(root, 'tests/profiles.json')));
    assert.ok(profiles.minimum && profiles.development);
    for (const profile of Object.values(profiles)) {
        assert.match(profile.wordpress, /^\d+\.\d+\.\d+$/);
        assert.match(profile.php, /^\d+\.\d+$/);
    }
});

test('CI runs the same profiles and keeps pull-request permissions read-only', () => {
    const doc = parseDocument(fs.readFileSync(path.join(root, '.github/workflows/theme-tests.yml'), 'utf8'));
    assert.equal(doc.errors.length, 0);
    const ci = doc.toJS();
    assert.ok(Object.hasOwn(ci.on, 'pull_request'));
    assert.ok(!Object.hasOwn(ci.on, 'pull_request_target'));
    assert.equal(ci.permissions.contents, 'read');
    const configured = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'tests/profiles.json'))));
    assert.deepEqual([...ci.jobs.regression.strategy.matrix.profile].sort(), configured.sort());
    assert.ok(ci.jobs.regression.steps.some(step => step.run === 'npm test -- --profile=${{ matrix.profile }}'));
    for (const command of ['npm run test:package -- --profile=${{ matrix.profile }}', 'npm run test:browser -- --profile=${{ matrix.profile }}', 'npm run audit:dependencies']) {
        assert.ok(ci.jobs.regression.steps.some(step => step.run === command), 'Missing CI check: ' + command);
    }
    assert.ok(ci.jobs.regression.steps.some(step => step.with?.['fetch-depth'] === 0), 'Upgrade tests need the genuine baseline history');
    for (const step of ci.jobs.regression.steps.filter(step => step.uses)) {
        assert.match(step.uses, /^[\w/-]+@[a-f0-9]{40}$/);
    }
});


test('Toolchain check accepts supported releases and explains incompatible versions', () => {
    for (const [node, npm] of [
        ['v20.9.0', 'npm/10.1.0'], ['v24.0.0', 'npm/11.16.0'],
        ['v24.17.9', 'npm/11.16.0'], ['v24.18.0', 'npm/11.15.9'],
        ['v26.14.0', 'npm/12.2.3'],
    ]) {
        assert.match(toolchainError(node, npm), /require Node.js >=24.18.0 <25 and npm >=11.16.0/);
    }
    assert.equal(toolchainError('v24.18.0', 'npm/11.16.0 node/v24.18.0'), '');
    assert.equal(toolchainError('v24.22.3', 'npm/11.19.1'), '');
    assert.equal(toolchainError('v24.23.0'), '');
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
    const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json')));
    assert.deepEqual(pkg.engines, { node: '>=24.18.0 <25', npm: '>=11.16.0' });
    assert.deepEqual(lock.packages[''].engines, pkg.engines);
    assert.match(fs.readFileSync(path.join(root, '.npmrc'), 'utf8'), /^engine-strict=true$/m);
});

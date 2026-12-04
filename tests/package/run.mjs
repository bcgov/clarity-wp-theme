import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unzipSync } from 'fflate';
import { root, results } from '../paths.mjs';
import { cli, run, runtimeArguments, selectedProfiles } from '../process.mjs';
import { packageTheme } from '../../tools/package-theme.mjs';

const profiles = await selectedProfiles();
const baseline = JSON.parse(await fs.readFile(path.join(root, 'tests/upgrade-baseline.json')));
const current = JSON.parse(await fs.readFile(path.join(root, 'package.json'))).version;
const source = await fs.mkdtemp(path.join(os.tmpdir(), 'clarity-package-'));
const packages = path.join(source, 'packages');
await fs.mkdir(packages);
try {
    try { await run('git', ['archive', '--format=zip', `--output=${path.join(source, 'baseline.zip')}`, baseline.ref]); }
    catch (error) { throw new Error('Upgrade baseline unavailable. Fetch repository history (git fetch --unshallow, or git fetch origin) before running package tests.', { cause: error }); }
    const oldRoot = path.join(source, 'baseline');
    for (const [name, bytes] of Object.entries(unzipSync(new Uint8Array(await fs.readFile(path.join(source, 'baseline.zip')))))) {
        if (name.endsWith('/')) continue;
        const target = path.resolve(oldRoot, name);
        if (!target.startsWith(oldRoot + path.sep)) throw new Error('Unsafe baseline archive path');
        await fs.mkdir(path.dirname(target), { recursive: true }); await fs.writeFile(target, bytes);
    }
    const oldPackage = await packageTheme(oldRoot, path.join(packages, 'baseline.zip'));
    assert.equal(oldPackage.version, baseline.version);
    const manifest = await packageTheme(root, path.join(packages, 'current.zip'));
    assert.equal(manifest.version, current);
    assert.ok(manifest.files.some(name => name.endsWith('.woff2')), 'Package must include local fonts');
    assert.ok(!manifest.files.some(name => /^(?:tests|node_modules|test-results|dist)\//.test(name)));
    await fs.writeFile(path.join(packages, 'versions.json'), JSON.stringify({ current, baseline: baseline.version }));
    for (const [name, profile] of profiles) {
        const directory = path.join(results, 'package', name);
        await fs.rm(directory, { recursive: true, force: true }); await fs.mkdir(directory, { recursive: true });
        await fs.writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2));
        const stages = ['install-current', 'verify-fresh', 'install-baseline', 'seed-and-upgrade', 'verify-upgrade', 'rollback', 'verify-rollback'];
        const blueprint = { steps: [
            { step: 'runWpInstallationWizard', options: { adminUsername: 'test-admin', adminPassword: 'disposable-local-test' } },
            ...stages.map(stage => ({ step: 'runPHP', code: `<?php $stage = '${stage}'; require '/theme-tests/package/lifecycle.php';` })),
        ] };
        const blueprintPath = path.join(directory, 'blueprint.json'); await fs.writeFile(blueprintPath, JSON.stringify(blueprint));
        await run(process.execPath, [cli, 'run-blueprint', ...runtimeArguments(profile), '--mount-dir', packages, '/theme-packages', '--mount-dir', path.join(root, 'tests'), '/theme-tests', '--mount-dir', directory, '/test-results', `--blueprint=${blueprintPath}`], { log: path.join(directory, 'wordpress.log') });
        const report = JSON.parse(await fs.readFile(path.join(directory, 'lifecycle.json')));
        assert.equal(report.wordpress, profile.wordpress); assert.ok(report.php.startsWith(profile.php + '.'));
        assert.deepEqual(report.stages, stages);
        assert.ok(report.tests.length >= 10);
        for (const result of report.tests) console.log(`${result.passed ? 'PASS' : 'FAIL'} package (${name}): ${result.name}${result.error ? ': ' + result.error : ''}`);
        assert.ok(report.tests.every(result => result.passed), 'Package lifecycle assertions failed');
    }
} finally { await fs.rm(source, { recursive: true, force: true }); }

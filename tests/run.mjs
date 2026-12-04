import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { root, results } from './paths.mjs';
import { toolchainError } from './toolchain.mjs';

const incompatible = toolchainError(process.version, process.env.npm_config_user_agent);
if (incompatible) {
    console.error(incompatible);
    process.exit(1);
}

const require = createRequire(import.meta.url);
const profiles = JSON.parse(await fs.readFile(path.join(root, 'tests/profiles.json'), 'utf8'));
const args = process.argv.slice(2);
const usage = 'Usage: npm test -- [--profile=minimum|development|all]';
if (args.includes('--help')) {
    console.log(usage);
    process.exit(0);
}
if (args.length > 1 || (args.length && !/^--profile=/.test(args[0]))) {
    throw new Error(usage);
}
const selected = args[0]?.slice('--profile='.length) || 'all';
if (selected !== 'all' && !Object.hasOwn(profiles, selected)) throw new Error(usage);

// Use Node directly: no POSIX shell, globally installed PHP, Docker or existing site.
async function run(script, commandArgs, options = {}) {
    const log = options.log ? await fs.open(options.log, 'w') : null;
    try {
        const child = spawn(process.execPath, [script, ...commandArgs], {
            cwd: root,
            env: { ...process.env, ...options.env },
            stdio: log ? ['ignore', log.fd, log.fd] : 'inherit',
            shell: false,
            timeout: 12 * 60 * 1000,
            killSignal: 'SIGTERM',
        });
        const code = await new Promise((resolve, reject) => {
            child.on('error', reject);
            child.on('exit', (status, signal) => signal ? reject(new Error(`Test process ended: ${signal}`)) : resolve(status));
        });
        if (code !== 0) {
            if (options.log) console.error(await fs.readFile(options.log, 'utf8'));
            throw new Error(`Test process failed (${code}): ${path.basename(script)}`);
        }
    } finally {
        await log?.close();
    }
}

await fs.mkdir(results, { recursive: true });
await run(path.join(root, 'tests/static.test.mjs'), []);
let failed = false;
for (const [name, profile] of Object.entries(profiles)) {
    if (selected !== 'all' && selected !== name) continue;
    const directory = path.join(results, name);
    // Fresh reports prevent a failed boot from reusing earlier success results.
    await fs.rm(directory, { recursive: true, force: true });
    await fs.mkdir(directory, { recursive: true });
    const blueprint = {
        steps: [
            { step: 'runWpInstallationWizard', options: { adminUsername: 'test-admin', adminPassword: 'disposable-local-test' } },
            { step: 'activateTheme', themeFolderName: 'bcgov-clarity' },
            { step: 'runPHP', code: "<?php require '/theme-tests/php/integration.php';" },
        ],
    };
    const blueprintPath = path.join(directory, 'blueprint.json');
    await fs.writeFile(blueprintPath, JSON.stringify(blueprint));
    console.log(`\nTesting ${name}: WordPress ${profile.wordpress}, PHP ${profile.php}`);
    try {
        const cli = path.join(path.dirname(require.resolve('@wp-playground/cli/package.json')), 'wp-playground.js');
        await run(cli, [
            'run-blueprint', `--wp=https://wordpress.org/wordpress-${profile.wordpress}.zip`, `--php=${profile.php}`,
            '--define-bool', 'DISABLE_WP_CRON', 'true',
            '--mount-dir', root, '/wordpress/wp-content/themes/bcgov-clarity',
            '--mount-dir', path.join(root, 'tests'), '/theme-tests',
            '--mount-dir', directory, '/test-results',
            `--blueprint=${blueprintPath}`,
        ], { log: path.join(directory, 'wordpress.log') });
        const report = JSON.parse(await fs.readFile(path.join(directory, 'php.json'), 'utf8'));
        if (report.wordpress !== profile.wordpress || !report.php.startsWith(profile.php + '.')) {
            throw new Error(`Unexpected test runtime: ${report.wordpress} / ${report.php}`);
        }
        for (const result of report.tests) console.log(`${result.passed ? 'PASS' : 'FAIL'} PHP: ${result.name}${result.error ? ` — ${result.error}` : ''}`);
        if (report.tests.some(test => !test.passed) || !report.tests.length) throw new Error('PHP regression checks failed');
        await run(path.join(root, 'tests/js/editor.test.mjs'), [], { env: { CLARITY_TEST_PROFILE: name } });
        console.log(`Completed ${name}; reports: test-results/${name}/`);
    } catch (error) {
        failed = true;
        console.error(`${name}: ${error.message}`);
        await fs.writeFile(path.join(directory, 'runner-error.txt'), error.stack || error.message);
    }
}
if (failed) process.exitCode = 1;

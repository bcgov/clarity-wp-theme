import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { root, results } from '../paths.mjs';
import { cli, run, selectedProfiles, runtimeArguments } from '../process.mjs';

async function freePort() {
    const server = net.createServer();
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const port = server.address().port;
    await new Promise(resolve => server.close(resolve));
    return port;
}
const saves = process.argv[2] === '--saves';
if (saves) process.argv.splice(2, 1);
let failed = false;
for (const [name, profile] of await selectedProfiles()) {
    const directory = path.join(results, saves ? 'saves' : 'browser', name);
    await fs.rm(directory, { recursive: true, force: true }); await fs.mkdir(directory, { recursive: true });
    const blueprintPath = path.join(directory, 'blueprint.json');
    await fs.writeFile(blueprintPath, JSON.stringify({ steps: [
        { step: 'runWpInstallationWizard', options: { adminUsername: 'test-admin', adminPassword: 'disposable-local-test' } },
        { step: 'activateTheme', themeFolderName: 'bcgov-clarity' },
        { step: 'runPHP', code: saves ? "<?php define('CLARITY_BENCHMARK', true); require '/theme-tests/performance/save-fixture.php';" : "<?php require '/theme-tests/browser/fixtures.php';" },
    ] }));
    const port = await freePort(), baseURL = `http://127.0.0.1:${port}`;
    const log = await fs.open(path.join(directory, 'wordpress.log'), 'w');
    const server = spawn(process.execPath, [cli, 'server', ...runtimeArguments(profile), `--port=${port}`, '--workers=6', '--internal-cookie-store=false', '--mount-dir', root, '/wordpress/wp-content/themes/bcgov-clarity', '--mount-dir', path.join(root, 'tests'), '/theme-tests', '--mount-dir', directory, '/test-results', `--blueprint=${blueprintPath}`], { cwd: root, shell: false, stdio: ['ignore', log.fd, log.fd] });
    let serverError, serverExit;
    server.once('error', error => { serverError = error; });
    server.once('exit', code => { serverExit = code; });
    try {
        const deadline = Date.now() + 10 * 60 * 1000;
        while (true) {
            if (serverError) throw serverError;
            if (serverExit !== undefined) throw new Error(`Browser WordPress server exited ${serverExit}`);
            try {
                await fs.access(path.join(directory, 'fixtures.json'));
                const response = await fetch(baseURL, { signal: AbortSignal.timeout(2000) });
                if (response.ok) break;
            } catch { /* Wait for the disposable server and fixture blueprint. */ }
            if (Date.now() > deadline) throw new Error('Browser WordPress server did not become ready.');
            await new Promise(resolve => setTimeout(resolve, 300));
        }
        const fixture = JSON.parse(await fs.readFile(path.join(directory, 'fixtures.json')));
        if (fixture.wordpress !== profile.wordpress || !fixture.php.startsWith(profile.php + '.')) throw new Error('Unexpected browser WordPress/PHP runtime');
        if (saves) {
            const { runSaveChecks } = await import('../performance/save-browser.mjs');
            await runSaveChecks(baseURL, fixture, directory);
            continue;
        }
        const playwright = path.join(path.dirname(createRequire(import.meta.url).resolve('@playwright/test/package.json')), 'cli.js');
        await run(process.execPath, [playwright, 'test', '--config=tests/browser/playwright.config.mjs'], { timeout: 25 * 60 * 1000, env: { CLARITY_BROWSER_PROFILE: name, CLARITY_BROWSER_URL: baseURL, CLARITY_BROWSER_RESULTS: directory } });
    } catch (error) {
        failed = true; console.error(error);
        console.error((await fs.readFile(path.join(directory, 'wordpress.log'), 'utf8')).slice(-5000));
        await fs.writeFile(path.join(directory, 'runner-error.txt'), error.stack || String(error));
    } finally {
        if (server.exitCode === null && !serverError) {
            server.kill('SIGTERM');
            await Promise.race([new Promise(resolve => server.once('exit', resolve)), new Promise(resolve => setTimeout(resolve, 3000))]);
            if (server.exitCode === null) server.kill('SIGKILL');
        }
        await log.close();
    }
}
if (failed) process.exitCode = 1;

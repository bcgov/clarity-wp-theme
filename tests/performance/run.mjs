import { report } from './report.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { root, results } from '../paths.mjs';
import { cli, run, runtimeArguments, selectedProfiles } from '../process.mjs';

const scenarios = [
    [100, 'deep', 0], [1000, 'deep', 0], [5000, 'deep', 0],
    [5000, 'medium', 460], [5000, 'wide', 4900],
];
const targets = { topic: 10084, cards: 10002, chapter: 10007, control: 10084 };
const samples = 3;
for (const [name, profile] of await selectedProfiles()) {
    const directory = path.join(results, 'performance', name);
    await fs.rm(directory, { recursive: true, force: true });
    await fs.mkdir(directory, { recursive: true });
    const steps = [
        { step: 'runWpInstallationWizard', options: { adminUsername: 'test-admin', adminPassword: 'disposable-local-test' } },
        { step: 'activateTheme', themeFolderName: 'bcgov-clarity' },
    ];
    function php(file, vars) {
        const setup = Object.entries(vars).map(([key, value]) => '$' + key + '=' + JSON.stringify(value) + ';').join('');
        steps.push({ step: 'runPHP', code: `<?php define('CLARITY_BENCHMARK', true); ${setup} require '/theme-tests/performance/${file}.php';` });
    }
    let previous = 0;
    for (const [size, shape, promote] of scenarios) {
        php('seed', { previous, size, promote });
        previous = size;
        if (!promote) {
            for (const related of [false, true]) php('picker', { size, related, label: size + (related ? '-related' : '-parent') });
        }
        for (let i = 0; i <= samples; i++) {
            for (const [type, target] of Object.entries(targets)) {
                php('request', { target, skipMenu: type === 'control', label: `${size}-${shape}-${type}-${i}`, capture: i === 1 });
            }
        }
    }
    const blueprint = path.join(directory, 'blueprint.json');
    await fs.writeFile(blueprint, JSON.stringify({ steps }));
    console.log('Measuring', name, directory);
    await run(process.execPath, [cli, 'run-blueprint', ...runtimeArguments(profile),
        '--mount-dir', root, '/wordpress/wp-content/themes/bcgov-clarity',
        '--mount-dir', path.join(root, 'tests'), '/theme-tests',
        '--mount-dir', directory, '/test-results', '--blueprint=' + blueprint,
    ], { log: path.join(directory, 'wordpress.log') });
    await report(directory, profile, scenarios, targets, samples);
}

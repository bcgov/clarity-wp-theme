import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { root } from './paths.mjs';
import { toolchainError } from './toolchain.mjs';

export const cli = path.join(path.dirname(createRequire(import.meta.url).resolve('@wp-playground/cli/package.json')), 'wp-playground.js');
export async function selectedProfiles() {
    const error = toolchainError(process.version, process.env.npm_config_user_agent);
    if (error) throw new Error(error);
    const profiles = JSON.parse(await fs.readFile(path.join(root, 'tests/profiles.json'), 'utf8'));
    const args = process.argv.slice(2);
    if (args.length > 1 || (args.length && !/^--profile=(minimum|development|all)$/.test(args[0]))) throw new Error('Use --profile=minimum|development|all');
    const selected = args[0]?.slice(10) || 'all';
    return Object.entries(profiles).filter(([name]) => selected === 'all' || selected === name);
}
export async function run(command, args, options = {}) {
    const file = options.log ? await fs.open(options.log, 'w') : null;
    try {
        const child = spawn(command, args, { cwd: root, env: { ...process.env, ...options.env }, shell: false, stdio: file ? ['ignore', file.fd, file.fd] : 'inherit', timeout: options.timeout ?? 12 * 60 * 1000 });
        const code = await new Promise((resolve, reject) => {
            child.once('error', reject);
            child.once('exit', (status, signal) => signal ? reject(new Error(`Process ended: ${signal}`)) : resolve(status));
        });
        if (code !== 0) {
            if (options.log) console.error(await fs.readFile(options.log, 'utf8'));
            throw new Error(`${path.basename(command)} exited ${code}`);
        }
    } finally { await file?.close(); }
}
export function runtimeArguments(profile) {
    return [`--wp=https://wordpress.org/wordpress-${profile.wordpress}.zip`, `--php=${profile.php}`, '--define-bool', 'DISABLE_WP_CRON', 'true'];
}

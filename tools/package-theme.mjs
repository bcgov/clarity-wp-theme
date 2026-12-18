import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import { root } from '../tests/paths.mjs';

const directories = ['assets', 'inc', 'licenses', 'parts', 'patterns', 'templates', 'docs'];
const required = ['functions.php', 'style.css', 'theme.json', 'theme-sources.json', 'README.txt', 'LICENSE.txt', 'THIRD-PARTY-NOTICES.txt'];
export async function packageTheme(source, destination, slug = 'bcgov-clarity') {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Theme directory must use lowercase letters, numbers and single hyphens.');
    // Use the source release's own list. Older upgrade fixtures still need their original files.
    const list = path.join(source, 'tools', 'retired-theme-files.json');
    const retired = new Set(JSON.parse(await fs.readFile(list, 'utf8').catch(error => {
        if (error.code === 'ENOENT' && path.resolve(source) !== root) return '[]';
        throw error;
    })));
    const excluded = [];
    const entries = {};
    const names = [];
    async function collect(relative) {
        const location = path.join(source, relative);
        const stat = await fs.lstat(location);
        if (stat.isSymbolicLink()) throw new Error(`Theme packages cannot contain symlinks: ${relative}`);
        if (stat.isDirectory()) {
            for (const name of (await fs.readdir(location)).sort()) await collect(path.join(relative, name));
        } else if (stat.isFile()) {
            const portable = relative.split(path.sep).join('/');
            if (retired.has(portable)) {
                excluded.push(portable);
                return;
            }
            names.push(portable);
            entries[`${slug}/${portable}`] = [new Uint8Array(await fs.readFile(location)), { mtime: new Date(2020, 0, 1) }];
        } else { throw new Error(`Unsupported package entry: ${relative}`); }
    }
    for (const name of required) await collect(name);
    for (const name of directories) await collect(name);
    const style = await fs.readFile(path.join(source, 'style.css'), 'utf8');
    const version = style.match(/^Version:\s*(\S+)/m)?.[1];
    if (!version) throw new Error('Missing theme version.');
    const archive = zipSync(entries, { level: 6 });
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await fs.writeFile(destination, archive);
    const manifest = { version, slug, sha256: createHash('sha256').update(archive).digest('hex'), bytes: archive.length, files: names.sort(), excluded: excluded.sort() };
    await fs.writeFile(destination + '.json', JSON.stringify(manifest, null, 2) + '\n');
    return manifest;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2);
    if (args.length > 1 || (args.length && !args[0].startsWith('--slug='))) throw new Error('Usage: npm run build:theme -- [--slug=existing-theme-directory]');
    const slug = args[0]?.slice(7) || 'bcgov-clarity';
    const { version } = JSON.parse(await fs.readFile(path.join(root, 'package.json')));
    const destination = path.join(root, 'dist', `${slug}-${version}.zip`);
    const report = await packageTheme(root, destination, slug);
    if (report.excluded.length) console.warn('Retired files omitted from the ZIP and left on disk\n' + report.excluded.join('\n'));
    console.log(`${destination}\n${report.files.length} files; SHA-256 ${report.sha256}`);
}

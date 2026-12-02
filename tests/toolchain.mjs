/** Match the minimum versions required by the locked Playground packages. */
export function toolchainError(nodeVersion, userAgent = '') {
    const node = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(nodeVersion || '');
    const npm = /(?:^|\s)npm\/(\d+)\.(\d+)\.(\d+)(?:\s|$)/.exec(userAgent);
    const nodeOK = node && Number(node[1]) === 24 && Number(node[2]) >= 18;
    // A direct Node invocation may have no npm user agent; npm ci enforces its engine.
    const npmOK = !npm || Number(npm[1]) > 11 || Number(npm[1]) === 11 && Number(npm[2]) >= 16;
    if (nodeOK && npmOK) return '';
    return 'Clarity tests require Node.js >=24.18.0 <25 and npm >=11.16.0.\n' +
        'Detected Node.js ' + (nodeVersion || 'unknown') + (npm ? ', npm ' + npm.slice(1).join('.') : '') + '.\n' +
        'Install a current Node.js 24.x release from https://nodejs.org/en/download, reopen your terminal, then run npm ci and npm test.';
}

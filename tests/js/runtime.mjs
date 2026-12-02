import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { root } from '../paths.mjs';

export const source = name => fs.readFileSync(path.join(root, 'assets/js', name + '.js'), 'utf8');
export const element = (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) });
export const walk = node => node && typeof node === 'object' ? [node, ...(node.children || []).flatMap(walk)] : [];
export const plain = value => JSON.parse(JSON.stringify(value));

// Expose lexical functions in a test-only copy; production scripts gain no test API.
export function instrument(name, functions) {
    const code = source(name);
    const marker = '})(window.wp);';
    assert.equal(code.split(marker).length, 2, `${name}: expected one module boundary`);
    return code.replace(marker, `window.__clarityTest = { ${functions.join(', ')} };\n${marker}`);
}

export function evaluate(name, window, functions = [], globals = {}) {
    vm.runInNewContext(functions.length ? instrument(name, functions) : source(name), { window, ...globals }, { filename: name + '.js' });
    return window.__clarityTest;
}

export async function waitFor(predicate, message, timeout = 3000) {
    const deadline = Date.now() + timeout;
    while (!predicate()) {
        assert.ok(Date.now() < deadline, message);
        await new Promise(resolve => setTimeout(resolve, 10));
    }
}

export async function frames(window) {
    await new Promise(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)));
}

export async function runtime(directory) {
    const errors = [];
    const console = new VirtualConsole();
    // JSDOM cannot parse all modern WordPress CSS; layout is outside this suite.
    console.on('jsdomError', error => { if (error.type !== 'css parsing') errors.push(error.message); });
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {
        runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://clarity-tests.example/', virtualConsole: console,
    });
    const window = dom.window;
    Object.assign(window, {
        TextEncoder, TextDecoder, Response,
        fetch: async () => new Response('{}'),
        matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
        ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
        IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
        requestIdleCallback: callback => setTimeout(() => callback({ timeRemaining: () => 50 }), 0),
        cancelIdleCallback: clearTimeout,
        scrollTo() {},
    });
    window.HTMLElement.prototype.scrollTo = function () {};
    window.Element.prototype.scrollIntoView = function () {};
    const scripts = JSON.parse(fs.readFileSync(path.join(directory, 'scripts.json'), 'utf8'));
    assert.ok(scripts.some(script => script.name === 'wp-blocks'), 'WordPress block scripts were not exported');
    for (const script of scripts) {
        assert.equal(typeof script.code, 'string', `Invalid script export: ${script.name}`);
        vm.runInContext(script.code, dom.getInternalVMContext(), { filename: script.name + '.js' });
    }
    await new Promise(resolve => window.wp.domReady(resolve));
    return { dom, window, wp: window.wp, errors };
}

import path from 'node:path';
import { defineConfig } from '@playwright/test';
if (!process.env.CLARITY_BROWSER_URL || !process.env.CLARITY_BROWSER_RESULTS) throw new Error('Use npm run test:browser to start a disposable site.');
export default defineConfig({
    testDir: '.', testMatch: '*.spec.mjs', fullyParallel: false, workers: 1, retries: 0, timeout: 120000,
    expect: { timeout: 10000 },
    outputDir: path.join(process.env.CLARITY_BROWSER_RESULTS, 'artifacts'),
    reporter: [['list'], ['json', { outputFile: path.join(process.env.CLARITY_BROWSER_RESULTS, 'playwright.json') }]],
    use: { baseURL: process.env.CLARITY_BROWSER_URL, viewport: { width: 1400, height: 900 }, actionTimeout: 15000, navigationTimeout: 30000, screenshot: 'only-on-failure', trace: 'retain-on-failure',
        launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
    },
});

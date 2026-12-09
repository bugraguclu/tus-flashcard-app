import { defineConfig, devices } from '@playwright/test';

// Screen tests (`npm run test:e2e`) drive the finished web export in a real browser. They
// cover the eight flows a learner cannot lose: first run, studying, undo, adding a card,
// searching, deck options, import and export. Build first with `npm run build:web`, or point
// E2E_DIST at another export folder.
const PORT = Number(process.env.E2E_PORT || 4391);

export default defineConfig({
    testDir: 'e2e',
    timeout: 60_000,
    expect: { timeout: 10_000 },
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['list'], ['github']] : 'list',
    outputDir: 'outputs/e2e-results',
    use: {
        ...devices['iPhone 13'],
        // Chromium stands in for Safari here; the iPhone viewport, touch and locale are what matter.
        defaultBrowserType: 'chromium',
        baseURL: `http://127.0.0.1:${PORT}`,
        locale: 'tr-TR',
        timezoneId: 'Europe/Istanbul',
        reducedMotion: 'reduce',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    webServer: {
        command: 'node e2e/server.mjs',
        url: `http://127.0.0.1:${PORT}/`,
        reuseExistingServer: !process.env.CI,
        env: { E2E_PORT: String(PORT) },
    },
});

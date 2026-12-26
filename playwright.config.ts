import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Screen tests (`npm run test:e2e`) drive the finished web export in a real browser. They
// cover the flows a learner cannot lose: first run, studying, undo, adding a card,
// searching, deck options, import and export. Build first with `npm run build:web`, or point
// E2E_DIST at another export folder.
const PORT = Number(process.env.E2E_PORT || 4391);
// The account flows need a second export that names an account server (`npm run build:e2e-account`)
// and that server itself; without the export they are left out of the run. The page's own address
// is written into the export (e2e/server.mjs passes its account calls on), so a run on another port
// (E2E_ACCOUNT_PORT, when a second checkout is testing too) needs its export built with that port.
const ACCOUNT_DIST = process.env.E2E_ACCOUNT_DIST || 'outputs/e2e-account-dist';
const ACCOUNT_PORT = Number(process.env.E2E_ACCOUNT_PORT || 4492);
const ACCOUNT_API_PORT = ACCOUNT_PORT - 1;
const withAccount = existsSync(`${ACCOUNT_DIST}/index.html`);
if (process.env.CI && !withAccount) throw new Error(`No account export at ${ACCOUNT_DIST}. Run \`npm run build:e2e-account\` first.`);
const accountData = mkdtempSync(path.join(tmpdir(), 'tusankim-e2e-account-'));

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
    projects: [
        { name: 'screens', testIgnore: '**/account*.spec.ts' },
        ...(withAccount ? [{
            name: 'account',
            testMatch: '**/account*.spec.ts',
            use: { baseURL: `http://127.0.0.1:${ACCOUNT_PORT}` },
        }] : []),
    ],
    webServer: [
        {
            command: 'node e2e/server.mjs',
            url: `http://127.0.0.1:${PORT}/`,
            reuseExistingServer: !process.env.CI,
            env: { E2E_PORT: String(PORT) },
        },
        ...(withAccount ? [
            {
                command: 'node e2e/server.mjs',
                url: `http://127.0.0.1:${ACCOUNT_PORT}/`,
                reuseExistingServer: false,
                env: { E2E_PORT: String(ACCOUNT_PORT), E2E_DIST: ACCOUNT_DIST, E2E_API_PORT: String(ACCOUNT_API_PORT) },
            },
            {
                command: 'node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON server/account/main.ts',
                url: `http://127.0.0.1:${ACCOUNT_API_PORT}/v1/health`,
                reuseExistingServer: false,
                env: {
                    ACCOUNT_DEV: '1',
                    ACCOUNT_PORT: String(ACCOUNT_API_PORT),
                    ACCOUNT_DATABASE: path.join(accountData, 'accounts.sqlite'),
                    ACCOUNT_SYNC_DIR: path.join(accountData, 'sync'),
                },
            },
        ] : []),
    ],
});

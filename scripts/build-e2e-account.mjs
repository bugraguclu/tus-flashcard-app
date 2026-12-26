// The web export the account screen tests drive (`e2e/account.spec.ts`): the same app, built to
// call its account server at the address Playwright serves it from (playwright.config.ts).
// Metro keeps EXPO_PUBLIC_* values in its cache, so this build gets a cache folder of its own;
// sharing one would hand this address to the next ordinary build. E2E_ACCOUNT_PORT moves the
// address when two checkouts test at once, and each port keeps its own cache for the same reason.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const port = Number(process.env.E2E_ACCOUNT_PORT || 4492);
const cache = path.resolve('outputs/e2e-account-cache', String(port));
mkdirSync(cache, { recursive: true });
const result = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'outputs/e2e-account-dist'], {
    stdio: 'inherit',
    env: { ...process.env, TMPDIR: cache, EXPO_PUBLIC_ACCOUNT_API_URL: `http://127.0.0.1:${port}` },
});
process.exit(result.status ?? 1);

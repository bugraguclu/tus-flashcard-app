// Times what a learner waits for, from the tap to the frame that shows the result, in a finished
// web export: `node scripts/response-times/measure.mjs <package.apkg> <export folder> [more folders]`.
// Several exports take turns, so a busy computer slows them alike. docs/YANIT_SURELERI.md says how to read it.
import { spawn } from 'node:child_process';
import { chromium, devices } from '@playwright/test';

const [pack, ...exports] = process.argv.slice(2);
if (!pack || exports.length === 0) {
    console.error('Usage: node scripts/response-times/measure.mjs <package.apkg> <export folder> [more folders]');
    process.exit(1);
}
const ROUNDS = Number(process.env.ROUNDS || 5);
const CPU = Number(process.env.CPU || 1);
const DECK = process.env.DECK || 'Hız Dahiliye';
const QUERY = process.env.QUERY || 'Soru 4321';

/** Runs in the page: starts a watch that ends on the frame where `test` first finds its text. */
function installProbe() {
    const shown = (element) => {
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0 || box.bottom < 0 || box.top > innerHeight) return false;
        return element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const matches = (spec) => {
        const pattern = new RegExp(spec.pattern);
        for (const element of document.querySelectorAll(spec.selector)) {
            const text = spec.attribute ? element.getAttribute(spec.attribute) : element.textContent;
            if (text && pattern.test(text) && shown(element)) return true;
        }
        return false;
    };
    const solid = (element) => {
        let opacity = 1;
        for (let node = element; node instanceof Element; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
        return opacity;
    };
    let tappedAt = 0;
    addEventListener('click', (event) => { tappedAt = event.timeStamp; }, true);
    addEventListener('input', (event) => { tappedAt = event.timeStamp; }, true);
    window.__watch = (spec) => new Promise((resolve) => {
        tappedAt = 0;
        const startedAt = performance.now();
        const waits = [];
        const frame = () => {
            const now = performance.now();
            const spinner = [...document.querySelectorAll('[role="progressbar"]:not([aria-valuenow])')].some((item) => shown(item) && solid(item) > 0.3);
            if (tappedAt && spinner) waits.push(now - tappedAt);
            if ((tappedAt || spec.fromStart) && matches(spec)) {
                requestAnimationFrame(() => resolve({
                    ms: performance.now() - (tappedAt || startedAt),
                    spinnerAt: waits[0] ?? null,
                    spinnerFor: waits.length ? now - tappedAt - waits[0] : 0,
                }));
            } else if (now - startedAt > 30_000) resolve({ ms: NaN, spinnerAt: null, spinnerFor: 0 });
            else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    });
}

const visible = (locator) => locator.locator('visible=true').first();
const label = (pattern, selector = '[aria-label]') => ({ selector, attribute: 'aria-label', pattern });
const text = (pattern, selector = 'div, span') => ({ selector, pattern });

async function timed(page, spec, act) {
    const watch = page.evaluate((value) => window.__watch(value), spec);
    await act();
    return watch;
}

async function round(page) {
    const result = {};
    const back = async () => { await page.goBack(); await page.waitForTimeout(350); };
    const step = async (name, spec, act) => { result[name] = await timed(page, spec, act); };
    const press = (name) => () => visible(page.getByLabel(name)).click();

    await page.goto('/decks');
    result['Açılış (deste listesi)'] = { ms: await page.evaluate((spec) => window.__watch({ ...spec, fromStart: true }).then(() => performance.now()), label('destesini çalış')), spinnerAt: null, spinnerFor: 0 };
    await page.waitForTimeout(600);
    await step('Deste menüsünü aç', text('^Deste seçenekleri$'), press(`${DECK} deste menüsü`));
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[aria-modal="true"]'));
    await step('Desteyi çalışmaya başla', text('^Cevabı göster', '[role="button"]'), press(`${DECK} destesini çalış`));
    await page.waitForTimeout(400);
    await step('Cevabı göster', label('^İyi,'), () => visible(page.getByRole('button', { name: 'Cevabı göster' })).click());
    await page.waitForTimeout(700);
    await step('Not ver, sonraki kart', text('^Cevabı göster', '[role="button"]'), () => visible(page.getByRole('button', { name: /^İyi,/ })).click());
    await page.waitForTimeout(400);
    await step('Geri al', label('^İyi,|^Cevabı göster'), press(/^Geri al/)).catch(() => undefined);
    await page.goto('/decks'); await visible(page.getByLabel(`${DECK} destesini çalış`)).waitFor(); await page.waitForTimeout(600);
    await step('Kartlarım ekranını aç', text('^Son: '), press('Kartlarımı aç'));
    await page.waitForTimeout(400);
    await step('Kart ara', text('^\\d{1,2} kart$'), () => visible(page.getByPlaceholder('Kartlarda ara')).fill(QUERY));
    await page.waitForTimeout(300);
    await back();
    await step('İstatistikleri aç', text('^En uzun seri'), press('İstatistikleri aç'));
    await page.waitForTimeout(400); await back();
    await step('Ayarları aç', { ...label('^Ayarlarda ara'), selector: 'input' }, press('Ayarları aç'));
    await page.waitForTimeout(300); await back();
    await step('Kronometreyi aç', label('^Kronometreyi başlat'), press(/^Kronometreyi aç/));
    await page.waitForTimeout(300);
    await step('Çalışma takvimini aç', label('\\d{4}: '), press('Çalışma Takvimi'));
    await page.waitForTimeout(300);
    return result;
}

const browser = await chromium.launch();
const servers = [];
const runs = [];
try {
    for (const [index, folder] of exports.entries()) {
        const port = 4620 + index;
        const server = spawn('node', ['e2e/server.mjs'], { env: { ...process.env, E2E_DIST: folder, E2E_PORT: String(port) }, stdio: ['ignore', 'pipe', 'inherit'] });
        servers.push(server);
        await new Promise((resolve, reject) => {
            server.stdout.once('data', resolve);
            server.once('exit', () => reject(new Error(`The server for ${folder} did not start.`)));
        });
        const context = await browser.newContext({
            ...devices['iPhone 13'], defaultBrowserType: undefined, baseURL: `http://127.0.0.1:${port}`,
            locale: 'tr-TR', timezoneId: 'Europe/Istanbul', reducedMotion: 'reduce', serviceWorkers: 'block',
        });
        const page = await context.newPage();
        page.setDefaultTimeout(60_000);
        await page.addInitScript(installProbe);
        await page.goto('/');
        await visible(page.getByRole('button', { name: 'Şimdilik geç' })).click();
        await visible(page.getByLabel('Anatomi destesini çalış')).waitFor();
        await page.waitForTimeout(800);
        await page.goto('/import');
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), visible(page.getByRole('button', { name: 'Dosya seç' })).click()]);
        await chooser.setFiles(pack);
        const started = Date.now();
        await visible(page.getByRole('button', { name: 'İçe aktar', exact: true })).click();
        await visible(page.getByText('İçe aktarma günlüğü')).waitFor({ timeout: 180_000 });
        console.error(`${folder}: import ${Date.now() - started} ms`);
        await page.waitForTimeout(2500);
        const session = await context.newCDPSession(page);
        await session.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        runs.push({ folder, page, samples: {} });
    }
    for (let i = 0; i < ROUNDS; i += 1) {
        for (const run of runs) {
            try {
                for (const [name, value] of Object.entries(await round(run.page))) (run.samples[name] ??= []).push(value);
            } catch (error) { console.error(`${run.folder} round ${i + 1}: ${String(error).split('\n').slice(0, 4).join(' ')}`); }
        }
    }
} finally {
    await browser.close();
    for (const server of servers) server.kill();
}
// A busy computer only ever adds time, so the fastest round is closest to what the app itself takes.
const table = {};
for (const run of runs) {
    for (const [name, samples] of Object.entries(run.samples)) {
        const sorted = [...samples].sort((a, b) => a.ms - b.ms);
        const middle = sorted[Math.floor(sorted.length / 2)];
        const flashes = samples.filter((item) => item.spinnerAt !== null).length;
        (table[name] ??= {})[run.folder.split('/').pop()] = `en az ${Math.round(sorted[0].ms)} / orta ${Math.round(middle.ms)} ms${flashes ? `, gösterge ${flashes}/${samples.length} (${Math.round(Math.min(...samples.filter((s) => s.spinnerAt !== null).map((s) => s.spinnerFor)))}+ ms)` : ''}`;
    }
}
console.table(table);

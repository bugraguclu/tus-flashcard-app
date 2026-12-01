// Run after `npm run build`. Uses an existing Playwright install; no dependency installation.
// Set PLAYWRIGHT_MODULE_PATH (ESM entry) or PLAYWRIGHT_MODULE when installed elsewhere.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const website = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(website, 'dist');
const output = path.resolve(process.argv[2] ?? path.join(website, '../output/visual-protection-2026-12-01'));
const playwright = process.env.PLAYWRIGHT_MODULE_PATH
  ? await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href)
  : createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const snapshots = {};
for (const file of ['index.html', 'destek/index.html', 'calisma-plani/index.html', 'tus-calisma-rehberi/index.html']) {
  snapshots[file] = await fs.readFile(path.join(dist, file));
}
const server = http.createServer(async (request, response) => {
  try {
    let rel = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.resolve(dist, '.' + rel);
    assert(file.startsWith(dist + path.sep));
    response.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
    response.end(await fs.readFile(file));
  } catch { response.writeHead(404).end(); }
});
await fs.mkdir(output, { recursive: true });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const report = {
  startedAt: new Date().toISOString(),
  scope: 'Built site, Chromium and WebKit at 390/1440px. Cancelable DOM event dispatch checks cancellation; native pointer clicks check navigation and demo actions. OS screenshots, browser-native menu rendering, physical iOS long-press menus and system clipboard contents are not measured.',
  scriptSha256: sha(await fs.readFile(fileURLToPath(import.meta.url))),
  buildSha256: Object.fromEntries(Object.entries(snapshots).map(([name, value]) => [name, sha(value)])),
  results: [],
};
async function probe(locator, type) {
  return locator.evaluate((node, type) => {
    const event = type === 'contextmenu'
      ? new MouseEvent(type, { bubbles: true, cancelable: true, button: 2 })
      : new Event(type, { bubbles: true, cancelable: true });
    return { returned: node.dispatchEvent(event), prevented: event.defaultPrevented };
  }, type);
}
async function mediaChecks(page) {
  await page.goto(origin + '/destek/', { waitUntil: 'networkidle' });
  const logo = page.locator('.brand img');
  const logoEvents = {};
  for (const type of ['contextmenu', 'dragstart']) {
    logoEvents[type] = await probe(logo, type);
    assert.deepEqual(logoEvents[type], { returned: false, prevented: true }, `Logo ${type}`);
  }
  // Inject after page initialization to verify delegation covers late-loaded viewer screenshots.
  await page.evaluate(() => {
    const fixture = document.createElement('section');
    fixture.id = 'visual-verification';
    fixture.innerHTML = '<p id="visual-text">Seçilebilir örnek metin</p><label>Deneme alanı<input id="visual-input" value="Alan metni"></label><a id="visual-link" href="#visual-text">Metne dön</a><img id="visual-image" src="/images/app-mark.png" alt="Dinamik ekran görüntüsü"><picture id="visual-picture"><img src="/images/app-mark.png" alt="Dinamik picture görseli"></picture><video id="visual-video"></video><canvas id="visual-canvas"></canvas><div data-allow-media-copy><img id="visual-allowed" src="/images/app-mark.png" alt="İzin verilen görsel"></div><img id="visual-allowed-self" data-allow-media-copy src="/images/app-mark.png" alt="Kendi izinli görsel">';
    document.querySelector('main').append(fixture);
  });
  const media = [];
  for (const id of ['visual-image', 'visual-picture', 'visual-video', 'visual-canvas']) {
    const locator = page.locator('#' + id);
    const events = {};
    for (const type of ['contextmenu', 'dragstart']) {
      events[type] = await probe(locator, type);
      assert.deepEqual(events[type], { returned: false, prevented: true }, `${id} ${type}`);
    }
    const css = await locator.evaluate((node) => {
      const style = getComputedStyle(node);
      return { userSelect: style.userSelect || style.webkitUserSelect, callout: style.getPropertyValue('-webkit-touch-callout'), drag: style.getPropertyValue('-webkit-user-drag') };
    });
    assert.equal(css.userSelect, 'none', `${id} user-select`);
    assert.equal(css.drag, 'none', `${id} drag CSS`);
    // Chromium ignores Safari's touch-callout property; WebKit exposes it.
    if (css.callout) assert.equal(css.callout, 'none', `${id} callout CSS`);
    media.push({ id, events, css });
  }
  const allowed = [];
  for (const id of ['visual-allowed', 'visual-allowed-self']) {
    const locator = page.locator('#' + id);
    for (const type of ['contextmenu', 'dragstart']) assert.deepEqual(await probe(locator, type), { returned: true, prevented: false }, `${id} ${type}`);
    const css = await locator.evaluate((node) => {
      const style = getComputedStyle(node);
      return { userSelect: style.userSelect || style.webkitUserSelect, drag: style.getPropertyValue('-webkit-user-drag'), callout: style.getPropertyValue('-webkit-touch-callout') };
    });
    assert.notEqual(css.userSelect, 'none', `${id}: selectable exception`);
    assert.notEqual(css.drag, 'none', `${id}: drag exception`);
    if (css.callout) assert.notEqual(css.callout, 'none', `${id}: callout exception`);
    allowed.push({ id, css });
  }
  for (const id of ['visual-text', 'visual-input', 'visual-link']) {
    const locator = page.locator('#' + id);
    for (const type of ['contextmenu', 'copy', 'cut']) assert.deepEqual(await probe(locator, type), { returned: true, prevented: false }, `${id}: ${type} must remain available`);
  }
  const text = page.locator('#visual-text');
  await text.click({ clickCount: 3 });
  assert((await page.evaluate(() => getSelection()?.toString())).includes('Seçilebilir örnek metin'), 'Native pointer text selection');
  await page.locator('#visual-input').fill('Düzenlenebilir alan');
  assert.equal(await page.locator('#visual-input').inputValue(), 'Düzenlenebilir alan');
  const shortcuts = await text.evaluate((node) => ['c', 'u', 's', 'p', 'F12'].map((key) => {
    const event = new KeyboardEvent('keydown', { key, ctrlKey: key !== 'F12', bubbles: true, cancelable: true });
    node.dispatchEvent(event);
    return { key, prevented: event.defaultPrevented };
  }));
  assert(shortcuts.every((entry) => !entry.prevented), 'Browser keyboard shortcuts must remain available');
  await page.locator('#visual-link').click();
  assert(new URL(page.url()).hash === '#visual-text', 'Ordinary link navigation');
  await logo.click();
  await page.waitForURL(origin + '/');
  return { logoEvents, dynamicMedia: media, allowed, nativeTextSelection: true, formEditing: true, ordinaryLinkAndLogoNavigation: true, shortcuts };
}
async function plannerChecks(page) {
  const checks = [];
  for (const mode of ['clipboard-api', 'legacy-copy']) {
    await page.goto(origin + '/calisma-plani/', { waitUntil: 'networkidle' });
    // Install once in this document; init scripts would accumulate across both modes.
    // The product reads navigator.clipboard when the copy button is clicked.
    await page.evaluate((mode) => {
      window.__visualCopy = { text: [], events: [] };
      if (mode === 'clipboard-api') Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__visualCopy.text.push(text); } } });
      else Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      document.addEventListener('copy', (event) => {
        window.__visualCopy.events.push({ prevented: event.defaultPrevented, selected: getSelection()?.toString() || document.activeElement?.value || '' });
      });
    }, mode);
    const button = page.locator('button[command="--copy"][commandfor="plan-copy-source"]');
    await button.click();
    await page.waitForFunction(() => document.querySelector('button[commandfor="plan-copy-source"]')?.hasAttribute('data-copied'));
    const state = await page.evaluate(() => ({ ...window.__visualCopy, expected: document.querySelector('#plan-copy-source').textContent.trim() }));
    assert(state.expected.length > 20, 'Real generated plan summary');
    if (mode === 'clipboard-api') assert.deepEqual(state.text, [state.expected], 'Copy button passes full plan summary');
    else {
      assert(state.events.length >= 1, 'Legacy copy event fires');
      assert(state.events.every((event) => !event.prevented), 'Legacy copy is not blocked');
      assert(state.events.some((event) => event.selected.trim() === state.expected), 'Legacy copy selects full plan summary');
    }
    checks.push({ mode, payloadLength: state.expected.length, calls: state.text.length, copyEvents: state.events.length, passed: true });
  }
  return checks;
}
async function demoChecks(page) {
  const checks = [];
  for (const mode of ['home', 'tablet']) {
    await page.goto(origin + (mode === 'home' ? '/' : '/tus-calisma-rehberi/'), { waitUntil: 'networkidle' });
    const root = page.locator(mode === 'home' ? '[data-live-demo]' : '[data-demo-simulator]');
    const study = root.locator(mode === 'home' ? '[data-demo-study="tus-cards"]' : '[data-demo-study="tus-deneme"]');
    await study.click();
    const body = root.locator(mode === 'home' ? '[data-demo-body]' : '[data-demo-card-body]');
    await root.locator('[data-demo-reveal]').click();
    const before = await body.textContent();
    assert(before.trim().length > 10, 'Demo answer content');
    await root.locator('[data-demo-grade="good"]').click();
    const undo = root.locator(mode === 'home' ? '[data-home-undo]' : '[data-demo-undo]');
    await undo.click();
    await root.locator('[data-demo-reveal]').click();
    assert.equal(await body.textContent(), before, 'Undo restores previous card');
    if (mode === 'tablet') {
      await root.locator('[data-demo-back]').click();
      const row = root.locator('[data-deck-row]:visible').filter({ has: page.locator('[data-demo-study]') }).first();
      assert.deepEqual(await probe(row, 'dragstart'), { returned: true, prevented: false }, 'Deck row dragstart remains unblocked');
      await row.locator('[data-demo-study]').click({ button: 'right' });
      const dialog = root.locator('[data-deck-movement-dialog]');
      await dialog.waitFor({ state: 'visible' });
      assert(await dialog.getByRole('button', { name: 'Desteyi taşı', exact: true }).isVisible(), 'Existing deck context menu');
      await dialog.getByRole('button', { name: 'Kapat', exact: true }).click();
      // A protected TUS row retains its own long-press feedback; we do not move a deck.
      const rowButton = row.locator('[data-demo-study]');
      await rowButton.scrollIntoViewIfNeeded();
      const bounds = await rowButton.boundingBox();
      await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      await page.mouse.down();
      try { await dialog.getByRole('heading', { name: 'Bu deste taşınamaz', exact: true }).waitFor({ state: 'visible' }); }
      finally { await page.mouse.up(); }
      await dialog.getByRole('button', { name: 'Tamam', exact: true }).click();
    }
    checks.push({ mode, revealGradeUndo: true, deckContextAndLongPress: mode === 'tablet' });
  }
  return checks;
}
let failure;
try {
  for (const engine of ['chromium', 'webkit']) {
    const executablePath = process.env[`${engine.toUpperCase()}_EXECUTABLE_PATH`];
    const browser = await playwright[engine].launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    try {
      for (const width of [390, 1440]) {
        console.log(`Checking visual protection: ${engine}, ${width}px`);
        const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          const media = await mediaChecks(page);
          const planner = await plannerChecks(page);
          const demo = await demoChecks(page);
          assert.deepEqual(errors, [], 'No JavaScript page errors');
          report.results.push({ engine, width, passed: true, media, planner, demo, pageErrors: errors });
        } catch (error) {
          await page.screenshot({ path: path.join(output, `failure-${engine}-${width}.png`), fullPage: true });
          report.results.push({ engine, width, passed: false, error: error.stack, pageErrors: errors });
          throw error;
        } finally { await page.close(); }
      }
    } finally { await browser.close(); }
  }
  for (const [file, value] of Object.entries(snapshots)) assert.deepEqual(await fs.readFile(path.join(dist, file)), value, 'Build changed during verification');
} catch (error) { failure = error; }
finally {
  report.finishedAt = new Date().toISOString();
  report.passed = !failure;
  await fs.writeFile(path.join(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
  await new Promise((resolve) => server.close(resolve));
}
if (failure) throw failure;
console.log(`${report.results.length} browser/width pairs passed; ${path.join(output, 'verification.json')}`);

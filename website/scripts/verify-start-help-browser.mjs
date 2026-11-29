// Checks the transfer of authored decisions to the built site, not semantic truth.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { marked } from 'marked';

const website = fileURLToPath(new URL('../', import.meta.url));
const root = path.resolve(website, '..');
const dist = path.join(website, 'dist');
const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : 'playwright');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const normalize = (value) => value.replace(/\s+/g, ' ').trim();
const rows = (await fs.readFile(path.join(root, 'docs/claims/start-help-reviewed.jsonl'), 'utf8'))
  .trim().split('\n').map(JSON.parse).filter((row) => row.language === 'tr');
const glossaryRows = (await fs.readFile(path.join(root, 'docs/claims/start-help-corrections.jsonl'), 'utf8'))
  .trim().split('\n').map(JSON.parse).filter((row) => row.file === 'docs/user-guide/tr/21-glossary.md');
assert.equal(glossaryRows.length, 3);
const pages = [
  ['welcome', '01-welcome.md', '/yardim/tusankim-nedir/'],
  ['concepts', '02-key-concepts.md', '/yardim/temel-kavramlar/'],
  ['quick-start', '03-quick-start.md', '/yardim/hizli-baslangic/'],
];
const files = {};
for (const [, source, route] of pages) {
  for (const file of [`docs/user-guide/tr/${source}`, `website/dist${route}index.html`]) {
    files[file] = sha(await fs.readFile(path.join(root, file)));
  }
}
for (const file of ['docs/user-guide/tr/21-glossary.md', 'website/dist/yardim/sozluk/index.html']) {
  files[file] = sha(await fs.readFile(path.join(root, file)));
}
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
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
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const startedAt = new Date().toISOString();
const results = [];
try {
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch({ headless: true });
    try {
      for (const width of [320, 390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 1000 } });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const checked = [];
        for (const [topic, source, route] of pages) {
          const units = rows.filter((row) => row.topic === topic);
          assert(units.length > 0);
          await page.goto(origin + route);
          for (const detail of await page.locator('[data-help-detail]').all()) {
            await detail.locator('summary').click();
            await detail.locator('.help-detail-body').waitFor({ state: 'visible' });
          }
          const body = normalize((await page.locator('.help-detail-list, .help-related').allInnerTexts()).join(' '));
          const matched = [];
          for (const row of units) {
            // A single table row needs inline parsing; it has no header/separator.
            const markup = row.text.trim().startsWith('|')
              ? row.text.trim().replace(/^\||\|$/g, '').split('|').map((cell) => marked.parseInline(cell.trim())).join(' ')
              : await marked.parse(row.text);
            const expected = normalize(await page.evaluate((html) => {
              const div = document.createElement('div'); div.innerHTML = html;
              return div.textContent;
            }, markup));
            assert(body.includes(expected), `${row.id}: reviewed text missing: ${expected}`);
            matched.push({ id: row.id, textSha256: sha(expected) });
          }
          const links = await page.locator('.help-prose a, .help-related a').evaluateAll((nodes) => [...new Set(nodes.map((n) => n.getAttribute('href')))]);
          const localLinks = [];
          for (const href of links) {
            const url = new URL(href, origin + route);
            if (url.origin !== origin) continue;
            const response = await page.request.get(url.href);
            assert.equal(response.status(), 200, href);
            if (url.hash) assert((await response.text()).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), href);
            localLinks.push(href);
          }
          const overflow = await page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth);
          assert(overflow <= 1, `${route}: ${overflow}px overflow`);
          const anchors = [...(await fs.readFile(path.join(root, `docs/user-guide/tr/${source}`), 'utf8')).matchAll(/<a id="([^"]+)"><\/a>/g)].map((m) => m[1]);
          for (const id of anchors) {
            await page.evaluate((anchor) => { location.hash = anchor; }, id);
            await page.waitForFunction((anchor) => document.getElementById(anchor)?.closest('details')?.open, id);
          }
          checked.push({ route, matched, localLinks, anchors, overflowPx: overflow });
        }
        await page.goto(origin + '/yardim/sozluk/');
        for (const detail of await page.locator('[data-help-detail]').all()) await detail.locator('summary').click();
        const glossary = normalize((await page.locator('.help-prose').allInnerTexts()).join(' '));
        for (const row of glossaryRows) {
          const html = row.after.trim().replace(/^\||\|$/g, '').split('|').map((cell) => marked.parseInline(cell.trim())).join(' ');
          const expected = normalize(await page.evaluate((markup) => {
            const div = document.createElement('div'); div.innerHTML = markup;
            return div.textContent;
          }, html));
          assert(glossary.includes(expected), `${row.id}: glossary correction missing`);
        }
        assert.deepEqual(errors, []);
        assert.equal(checked.reduce((sum, row) => sum + row.matched.length, 0), 113);
        results.push({ engine, width, pages: checked, glossaryScopePassed: true, pageErrors: errors });
        await page.close();
      }
    } finally { await browser.close(); }
  }
  await fs.writeFile(path.join(root, 'docs/claims/browser-start-help-verification.json'), JSON.stringify({
    startedAt, finishedAt: new Date().toISOString(),
    scope: 'Local Turkish copy transfer, links and anchors. English remains a project document. No semantic, native-device, learning-effect or backup-restoration certification.',
    files, results,
  }, null, 2) + '\n');
  console.log(`${results.length} views; ${results.reduce((sum, row) => sum + row.pages.reduce((n, p) => n + p.matched.length, 0), 0)} reviewed help-unit comparisons passed.`);
} finally { await new Promise((resolve) => server.close(resolve)); }

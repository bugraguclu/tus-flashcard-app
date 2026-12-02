// Verify reviewed help units reach the browser; no semantic or iPhone certification.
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
const target = path.join(root, 'docs/claims/browser-fsrs-help-verification.json');
const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : 'playwright');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const normalize = (value) => value.replace(/\s+/g, ' ').trim();
const hashes = {};
for (const file of ['docs/user-guide/tr/07-fsrs.md', 'website/src/data/help-intros.ts', 'website/dist/yardim/fsrs/index.html', 'website/dist/yardim/sozluk/index.html']) {
  hashes[file] = sha(await fs.readFile(path.join(root, file)));
}
const units = (await fs.readFile(path.join(root, 'docs/claims/fsrs-help-reviewed.jsonl'), 'utf8')).trim().split('\n').map(JSON.parse).filter((row) => row.file === 'docs/user-guide/tr/07-fsrs.md');
const anchors = [...(await fs.readFile(path.join(root, 'docs/user-guide/tr/07-fsrs.md'), 'utf8')).matchAll(/<a id="([^"]+)"><\/a>/g)].map((m) => m[1]);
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
        await page.goto(origin + '/yardim/fsrs/');
        const details = page.locator('[data-help-detail]');
        assert.equal(await details.count(), 3);
        for (const detail of await details.all()) {
          await detail.locator('summary').click();
          await detail.locator('.help-detail-body').waitFor({ state: 'visible' });
        }
        const body = normalize((await page.locator('.help-detail-list, .help-related').allInnerTexts()).join(' '));
        const matched = [];
        for (const row of units) {
          const html = await marked.parse(row.text);
          const expected = normalize(await page.evaluate((markup) => {
            const div = document.createElement('div'); div.innerHTML = markup;
            return div.textContent;
          }, html));
          assert(body.includes(expected), `${row.id}: reviewed text missing: ${expected}`);
          matched.push({ id: row.id, textSha256: sha(expected) });
        }
        assert.equal(matched.length, 59);
        assert((await page.locator('.help-intro').innerText()).includes('gerçekleşecek hatırlamayı garanti etmemektedir'));
        const links = await page.locator('.help-prose a, .help-related a').evaluateAll((nodes) => [...new Set(nodes.map((n) => n.getAttribute('href')))]);
        const localLinks = [];
        for (const href of links) {
          const url = new URL(href, origin + '/yardim/fsrs/');
          if (url.origin !== origin) continue;
          const response = await page.request.get(url.href);
          assert.equal(response.status(), 200, href);
          if (url.hash) assert((await response.text()).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), href);
          localLinks.push(href);
        }
        const overflow = await page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth);
        assert(overflow <= 1, `${overflow}px overflow`);
        for (const id of anchors) {
          await page.goto(`${origin}/yardim/fsrs/#${id}`);
          await page.waitForFunction((anchor) => document.getElementById(anchor)?.closest('details')?.open, id);
        }
        await page.goto(origin + '/yardim/sozluk/');
        for (const detail of await page.locator('[data-help-detail]').all()) await detail.locator('summary').click();
        assert((await page.locator('.help-prose').allInnerTexts()).join(' ').includes('hatırlanabilirliği kararlılık ve geçen süreden hesaplar'));
        assert.deepEqual(errors, []);
        results.push({ engine, width, matched, localLinks, anchors, overflowPx: overflow, pageErrors: errors, glossaryScopePassed: true });
        await page.close();
      }
    } finally { await browser.close(); }
  }
  await fs.writeFile(target, JSON.stringify({ startedAt, finishedAt: new Date().toISOString(), scope: 'Local Turkish help copy transfer, links and anchors; English is a project document, not a published route. No semantic, native or learning-effect certification.', files: hashes, results }, null, 2) + '\n');
  console.log(`${results.length} views; ${results.reduce((sum, row) => sum + row.matched.length, 0)} reviewed help-unit comparisons passed.`);
} finally { await new Promise((resolve) => server.close(resolve)); }

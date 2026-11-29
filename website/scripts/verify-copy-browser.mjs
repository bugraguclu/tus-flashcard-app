// Verify that reviewed FAQ/About copy reaches actual rendered pages and FAQ schema.
// This checks content transfer, links and interactions; it does not decide truth.
import assert from 'node:assert/strict';
import { SOCIAL } from '../src/config.ts';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const website = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(website, 'dist');
const target = path.resolve(process.argv[2] ?? path.join(website, '../docs/claims/browser-copy-verification.json'));
const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : 'playwright');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const snapshots = {};
for (const file of ['src/config.ts', 'src/data/faqs.json', 'src/data/founder.json', 'dist/sss/index.html', 'dist/kurucu/index.html', 'dist/yardim/index.html', 'dist/yardim/hizli-baslangic/index.html', 'dist/destek/index.html']) {
  snapshots[file] = await fs.readFile(path.join(website, file), 'utf8');
}
const faqs = JSON.parse(snapshots['src/data/faqs.json']);
const founder = JSON.parse(snapshots['src/data/founder.json']);
const plain = (value) => value.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const normalize = (value) => value.replace(/\s+/g, ' ').trim();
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
      for (const width of [320, 375, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 1000 } });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(origin + '/sss/');
        const details = page.locator('[data-faq-item]');
        assert.equal(await details.count(), faqs.items.length);
        const schema = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => {
          const flatten = (value) => Array.isArray(value) ? value.flatMap(flatten) : [value, ...(value['@graph'] ?? []).flatMap(flatten)];
          return nodes.flatMap((node) => flatten(JSON.parse(node.textContent))).find((value) => value['@type'] === 'FAQPage');
        });
        const checks = [];
        for (const item of faqs.items) {
          const detail = details.filter({ has: page.locator('summary', { hasText: item.q }) });
          assert.equal(await detail.count(), 1, item.q);
          if (!(await detail.evaluate((node) => node.open))) await detail.locator('summary').click();
          const answer = detail.locator('.faq-answer');
          await answer.waitFor({ state: 'visible' });
          assert.equal(normalize(await answer.innerText()), normalize(plain(item.a)), item.q);
          const entry = schema.mainEntity.find((value) => value.name === item.q);
          assert.equal(entry?.acceptedAnswer?.text, plain(item.a), `${item.q}: schema`);
          const overflow = await page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth);
          assert(overflow <= 1, `${item.q}: ${overflow}px overflow`);
          checks.push({ question: item.q, renderedAnswerSha256: sha(normalize(await answer.innerText())), schemaAnswerSha256: sha(entry.acceptedAnswer.text), overflowPx: overflow });
        }
        const links = await page.locator('.faq-answer a').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
        const brokenLinks = [];
        for (const href of new Set(links)) {
          const url = new URL(href, origin);
          if (url.origin !== origin) continue;
          const response = await page.request.get(url.href);
          if (response.status() !== 200) brokenLinks.push(href);
          if (url.hash && response.ok()) {
            const html = await response.text();
            if (!html.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`)) brokenLinks.push(href);
          }
        }
        assert.deepEqual(brokenLinks, []);
        await page.locator('#faq-q').fill('kimliği ve türü');
        assert.equal(await page.locator('[data-faq-item]:visible').count(), faqs.items.length);
        const suggestion = page.locator('[data-search-results] [role="option"]');
        assert.equal(await suggestion.count(), 1);
        assert.equal(normalize(await suggestion.locator('strong').innerText()), faqs.items[7].q);
        await page.locator('#faq-q').press('ArrowDown');
        await page.locator('#faq-q').press('Enter');
        const chosen = page.locator('[data-faq-item][open] summary:focus');
        assert.equal(await chosen.innerText(), faqs.items[7].q);
        await chosen.press('Enter');
        assert.equal(await page.locator('[data-faq-item] summary:focus').innerText(), faqs.items[7].q);
        assert.equal(await page.locator('[data-faq-item] summary:focus').evaluate((node) => node.parentElement.open), false);
        await page.locator('#faq-clear').click();
        assert.equal(await page.locator('[data-faq-item]:visible').count(), faqs.items.length);
        await page.locator('#faq-q').fill('kart');
        assert.equal(await page.locator('[data-search-results] [role="option"]').count(), 8);
        await page.locator('#faq-q').press('ArrowUp');
        assert.equal(await page.locator('#faq-q').getAttribute('aria-activedescendant'), 'faq-q-option-7');
        await page.locator('#faq-q').press('Tab');
        assert.equal(await page.locator('#faq-q').getAttribute('aria-activedescendant'), 'faq-q-option-0');
        await page.locator('#faq-q').press('Shift+Tab');
        assert.equal(await page.locator('#faq-q').getAttribute('aria-activedescendant'), 'faq-q-option-7');
        assert.equal(await page.locator('#faq-q').evaluate((node) => getComputedStyle(node).outlineStyle), 'none');
        await page.screenshot({ path: path.join(path.dirname(target), `faq-${engine}-${width}.png`) });
        await page.locator('#faq-q').press('Escape');
        assert.equal(await page.locator('#faq-q').getAttribute('aria-expanded'), 'false');
        await page.locator('#faq-q').press('Tab');
        // WebKit follows macOS's native preference and may skip buttons on plain Tab.
        assert.equal(await page.locator('#faq-q').evaluate((node) => node === document.activeElement), false);
        await page.locator('#faq-clear').click();
        assert.equal(await page.locator('#faq-q').evaluate((node) => node === document.activeElement), true);
        await page.locator('#faq-q').fill('zzzxxyy');
        assert.equal(await page.locator('[data-search-empty]').isVisible(), true);
        await page.locator('h1').click();
        assert.equal(await page.locator('#faq-q').getAttribute('aria-expanded'), 'false');

        await page.goto(origin + '/yardim/');
        assert.equal(await page.locator('h1').innerText(), 'Sıkça sorulan sorular');
        assert.equal(await page.locator('[data-faq-item]').count(), faqs.items.length);
        assert.equal(await page.evaluate(() => scrollY), 0);
        await page.locator('#help-filter').fill('yedekler ve bakım');
        assert.equal(await page.locator('#help-results [role="option"]').count(), 1);
        assert.equal(await page.locator('[data-help-browse]').first().isVisible(), true);
        await page.screenshot({ path: path.join(path.dirname(target), `guide-search-${engine}-${width}.png`) });
        await page.locator('#help-filter').press('ArrowDown');
        await page.locator('#help-filter').press('Enter');
        await page.waitForURL(origin + '/yardim/yedekler/');

        await page.goto(origin + '/yardim/hizli-baslangic/');
        const images = page.locator('[data-help-steps] img');
        assert.equal(await images.count(), 3);
        for (const image of await images.all()) {
          await image.scrollIntoViewIfNeeded();
          await image.evaluate((node) => node.decode());
          assert.equal(await image.getAttribute('loading'), 'lazy');
          assert.equal(await image.evaluate((node) => node.naturalWidth), 402);
          assert.equal(await image.evaluate((node) => node.naturalHeight), 786);
          assert((await image.getAttribute('alt')).length > 20);
        }
        assert.equal(await page.locator('.help-related').count(), 1);
        assert.equal(await page.locator('.help-contact').count(), 1);
        const relatedLinks = await page.locator('.help-related a').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
        assert.equal(new Set(relatedLinks).size, relatedLinks.length);
        assert.equal(await page.locator('#ilgili-konular').count(), 1);
        await page.locator('[data-help-steps]').scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(path.dirname(target), `quick-start-${engine}-${width}.png`) });
        assert(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1));

        await page.goto(origin + '/destek/');
        assert.equal(await page.locator('h1').innerText(), 'Bize Ulaşın');
        assert.equal(await page.locator('.support-contact').count(), 1);
        assert((await page.locator('.support-contact').innerText()).includes('Pazartesi–Cuma 09:00–18:00'));
        assert.equal(await page.locator('.support-contact a[href="mailto:destek@tusankim.com"]').count(), 1);
        assert.deepEqual(await page.locator('.support-contact nav a').evaluateAll((nodes) => nodes.map((node) => node.href)), SOCIAL.map((account) => account.url));
        assert(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1));
        await page.screenshot({ path: path.join(path.dirname(target), `support-${engine}-${width}.png`) });
        await page.goto(origin + '/kurucu/');
        const paragraphs = await page.locator('.about-letter > p').allTextContents();
        assert.deepEqual(paragraphs, founder.letterParagraphs);
        const pillars = await page.locator('.principles-list > div > p').allTextContents();
        assert.deepEqual(pillars, founder.editorialPillars.map((item) => item.body));
        const aboutOverflowPx = await page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth);
        assert(aboutOverflowPx <= 1);
        assert.deepEqual(errors, []);
        results.push({ engine, width, faqChecks: checks, internalAnswerLinks: [...new Set(links)].length, brokenLinks, suggestionsAndClearPassed: true, helpAndSupportPassed: true, aboutParagraphs: paragraphs.length, aboutPillars: pillars.length, aboutOverflowPx, pageErrors: errors });
        await page.close();
      }
    } finally { await browser.close(); }
  }
  for (const [file, raw] of Object.entries(snapshots)) assert.equal(await fs.readFile(path.join(website, file), 'utf8'), raw, 'Copy/build changed during verification');
  const report = { startedAt, finishedAt: new Date().toISOString(), scope: '22 expanded FAQ answers and matching schema, internal answer links/fragments, filter/clear, four About paragraphs and four pillars. Chromium/WebKit at three widths. Content transfer only; clinical/legal truth, email delivery and physical devices not certified.', scriptSha256: sha(await fs.readFile(fileURLToPath(import.meta.url))), sourceSha256: Object.fromEntries(Object.entries(snapshots).map(([name, raw]) => [name, sha(raw)])), results };
  await fs.writeFile(target, JSON.stringify(report, null, 2) + '\n');
  console.log(`${results.length} browser/width pairs, ${results.reduce((n, r) => n + r.faqChecks.length, 0)} expanded FAQ/schema checks passed; ${target}`);
} finally { await new Promise((resolve) => server.close(resolve)); }

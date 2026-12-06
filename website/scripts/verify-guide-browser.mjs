// Verify guide copy/schema transfer and interaction; this does not decide truth.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const website = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(website, 'dist');
const target = path.join(website, '../docs/claims/browser-guide-verification.json');
const playwright = await import(process.env.PLAYWRIGHT_MODULE_PATH
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE_PATH).href : 'playwright');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const normalize = (value) => value.replace(/\s+/g, ' ').trim();
const files = ['src/data/studyGuide.ts', 'src/components/guide/GuideFsrsAndWorkflow.astro',
  'src/components/guide/GuideFaqAndSources.astro', 'dist/tus-calisma-rehberi/index.html', 'dist/arama-index.json'];
const hashes = {};
for (const file of files) hashes[file] = sha(await fs.readFile(path.join(website, file)));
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
const scopeChecks = ['15 konu alt destesinde', 'tarihsel AI ön değerlendirmesidir', 'kişisel net artışını göstermez',
  'FSRS-6’yı açarsan', 'uygulama günlük yeni kart sınırı uygulamaz', 'modelde hatırlama olasılığının %90’a indiği süredir',
  'gelecekteki hatırlamayı garanti etmez', 'süre tek başına öğrenme sonucunu ölçmez', '%85 (0,85) — Daha düşük hedef örneği'];
try {
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch({ headless: true });
    try {
      for (const width of [320, 390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 1000 } });
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(origin + '/tus-calisma-rehberi/');
        const schemas = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => {
          const flatten = (value) => Array.isArray(value) ? value.flatMap(flatten) : [value, ...(value['@graph'] ?? []).flatMap(flatten)];
          return nodes.flatMap((node) => flatten(JSON.parse(node.textContent)));
        });
        const faq = schemas.find((value) => value['@type'] === 'FAQPage');
        const howTo = schemas.find((value) => value['@type'] === 'HowTo');
        assert.equal(faq.mainEntity.length, 8);
        assert.equal(howTo.step.length, 4);
        const toggle = page.locator('[data-faq-toggle-all]');
        await toggle.click();
        const answers = [];
        const details = page.locator('#guide-faq-list details');
        assert.equal(await details.count(), 8);
        for (const [index, item] of faq.mainEntity.entries()) {
          const detail = details.nth(index);
          const answer = detail.locator('.faq-answer');
          await answer.waitFor({ state: 'visible' });
          assert.equal(normalize(await detail.locator('summary').innerText()), item.name);
          assert.equal(normalize(await answer.innerText()), normalize(item.acceptedAnswer.text));
          answers.push({ question: item.name, answerSha256: sha(normalize(await answer.innerText())) });
        }
        assert(answers[0].question.includes('kaç ay'));
        assert(faq.mainEntity[0].acceptedAnswer.text.includes('herkes için sürdürülebilirlik kanıtı değildir'));
        const workflow = [];
        for (const step of howTo.step) {
          const heading = page.getByRole('heading', { name: step.name, exact: true });
          assert.equal(await heading.count(), 1);
          const text = normalize(await heading.locator('..').innerText());
          assert(text.includes(normalize(step.text)));
          workflow.push({ name: step.name, textSha256: sha(normalize(step.text)) });
        }
        const mainText = normalize(await page.locator('main').innerText());
        for (const scope of scopeChecks) assert(mainText.includes(scope), scope);
        for (const unsupported of ['sağlam net zemini kur', 'hiçbirinin bitmemesine yol açar', 'En Çok Zorlanılan', '15 alt branşa']) {
          assert(!mainText.includes(unsupported), unsupported);
        }
        const sourceLinks = await page.locator('#kaynaklar a[href^="https://"]').evaluateAll((nodes) => nodes.map((node) => node.href));
        for (const url of ['https://doi.org/10.1177/1529100612453266', 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6', 'https://github.com/open-spaced-repetition/srs-benchmark']) {
          assert(sourceLinks.includes(url), url);
        }
        const links = await page.locator('main a[href^="#"]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
        for (const href of new Set(links)) assert.equal(await page.locator(`[id="${decodeURIComponent(href.slice(1))}"]`).count(), 1, href);
        const search = await (await page.request.get(origin + '/arama-index.json')).json();
        const entry = search.find((item) => item.url === '/tus-calisma-rehberi/#zorluklar');
        assert.equal(entry.title, 'TUS Çalışması için 7 Başlık ve Örnek Öneriler');
        const overflow = await page.evaluate(() => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth);
        assert(overflow <= 1, `${overflow}px overflow`);
        await toggle.click();
        assert.equal(await page.locator('#guide-faq-list details[open]').count(), 0);
        assert.deepEqual(errors, []);
        results.push({ engine, width, answers, workflow, scopeChecks, sourceLinks, localAnchorCount: new Set(links).size, overflowPx: overflow, pageErrors: errors, expandCollapsePassed: true, searchTitle: entry.title });
        await page.close();
      }
    } finally { await browser.close(); }
  }
  const report = { startedAt, finishedAt: new Date().toISOString(), scope: 'Local guide content/schema transfer and interaction only; no TUS effectiveness, source availability, physical iPhone or semantic truth certification.', files: hashes, results };
  await fs.writeFile(target, JSON.stringify(report, null, 2) + '\n');
  console.log(`Guide: ${results.length} views; ${results.reduce((sum, item) => sum + item.answers.length, 0)} FAQ/schema and ${results.reduce((sum, item) => sum + item.workflow.length, 0)} workflow/schema comparisons passed.`);
} finally { await new Promise((resolve) => server.close(resolve)); }

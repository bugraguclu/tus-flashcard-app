// Builds the marked screenshots for the Anki import steps on /yardim/anki-ile-kullanma/.
//
//   node scripts/help-screenshots/anki-import.mjs <out dir> <sample.apkg> <anki-export.jpg>
//
// <out dir> is normally website/public/images/yardim/anki-aktarma. <sample.apkg> comes from
// scripts/readme-screenshots/sample_deck.py. <anki-export.jpg> is a 2x capture of Anki's
// File › Export… window (desktop Anki, light theme, .apkg selected, the three Include boxes ticked,
// window 667×602 pt); the red boxes for it are given in window points below. The app screens are
// taken from the live web app at 402×786 pt and the tap target is boxed in red. Playwright is not a
// project dependency: set PLAYWRIGHT_MODULE and, if needed, CHROME_PATH as for readme-screenshots.
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
const base = 'https://tusankim.vercel.app/uygulama';
const [outDir, apkg, ankiJpg] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const DPR = 2;

async function rectOf(loc, pad = 6) {
  const r = await loc.boundingBox();
  return { x: (r.x - pad) * DPR, y: (r.y - pad) * DPR, w: (r.width + pad * 2) * DPR, h: (r.height + pad * 2) * DPR };
}

// Draws red rounded boxes (with numbers when there are several) and saves a webp.
async function mark(pngBuffer, marks, file, crop) {
  const page = await b.newPage();
  const src = 'data:image/png;base64,' + pngBuffer.toString('base64');
  const data = await page.evaluate(async ({ src, marks, crop }) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = crop || { x: 0, y: 0, w: img.width, h: img.height };
    const cv = document.createElement('canvas'); cv.width = c.w; cv.height = c.h;
    const g = cv.getContext('2d');
    g.drawImage(img, -c.x, -c.y);
    const RED = '#E0262B';
    marks.forEach((m, i) => {
      let x = Math.max(5, m.x - c.x), y = Math.max(5, m.y - c.y); const w = Math.min(m.w - (x - (m.x - c.x)), c.w - 5 - x), h = Math.min(m.h - (y - (m.y - c.y)), c.h - 5 - y);
      g.lineWidth = 7; g.strokeStyle = RED;
      g.beginPath(); g.roundRect(x, y, w, h, 22); g.stroke();
      if (marks.length > 1) {
        const r = 26, cx = Math.max(r + 4, x), cy = Math.max(r + 4, y);
        g.fillStyle = RED; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
        g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
        g.fillStyle = '#fff'; g.font = '700 30px -apple-system, system-ui, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), cx, cy + 1);
      }
    });
    return cv.toDataURL('image/webp', 0.88);
  }, { src, marks, crop });
  fs.writeFileSync(path.join(outDir, file), Buffer.from(data.split(',')[1], 'base64'));
  await page.close();
  console.log('wrote', file);
}

// Keeps only the useful band of a 402 pt phone screenshot (pixel rows y..y+h at DPR 2).
const top = (y, h) => ({ x: 0, y, w: 402 * DPR, h });

async function fresh() {
  const c = await b.newContext({ viewport: { width: 402, height: 786 }, deviceScaleFactor: DPR, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' });
  const p = await c.newPage();
  await p.goto(base + '/decks', { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '*{animation-duration:1ms!important;transition-duration:1ms!important;caret-color:transparent!important}' });
  await p.waitForTimeout(2500);
  return { c, p };
}

// Path A: first run, welcome screen.
{
  const { c, p } = await fresh();
  const row = p.getByLabel(/Anki’den deste getir/);
  await mark(await p.screenshot(), [await rectOf(row, 2)], 'app-1-hosgeldiniz.webp', top(540, 860));
  await row.click();
  await p.waitForURL(/\/import/); await p.waitForTimeout(1500);
  const choose = p.getByLabel('Dosya seç');
  await mark(await p.screenshot(), [await rectOf(choose)], 'app-2-dosya-sec.webp', top(0, 440));
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), choose.click()]);
  await fc.setFiles(apkg);
  await p.getByLabel('İçe aktar', { exact: true }).waitFor(); await p.waitForTimeout(1500);
  const go = p.getByLabel('İçe aktar', { exact: true });
  await mark(await p.screenshot(), [await rectOf(go)], 'app-3-ice-aktar.webp', top(0, 1150));
  await go.click();
  await p.getByText('İçe aktarma günlüğü').waitFor(); await p.waitForTimeout(1500);
  await mark(await p.screenshot(), [await rectOf(p.getByLabel('Tamamlandı'))], 'app-4-tamamlandi.webp', top(0, 1000));
  await c.close();
}

// Path B: someone who already uses the app: Desteler › ••• › İçe aktar.
{
  const { c, p } = await fresh();
  await p.getByLabel('Şimdilik geç').click(); await p.waitForTimeout(1500);
  const more = p.getByLabel('Diğer seçenekler').first();
  const moreRect = await rectOf(more, 4);
  await more.click(); await p.waitForTimeout(1200);
  const item = p.getByRole('menuitem', { name: 'İçe aktar' }).or(p.getByLabel('İçe aktar', { exact: true })).first();
  await mark(await p.screenshot(), [moreRect, await rectOf(item, 0)], 'app-1b-desteler-menusu.webp', top(0, 820));
  await c.close();
}

// Anki export dialog (zoomed window capture, 1.721 px per point).
{
  const k = 1148 / 667, P = (x, y, w, h, pad = 7) => ({ x: x * k - pad, y: y * k - pad, w: w * k + pad * 2, h: h * k + pad * 2 });
  const marks = [P(134, 200, 504, 32), P(24, 276, 220, 66), P(557, 377, 81, 32)];
  const page = await b.newPage();
  const png = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    cv.getContext('2d').drawImage(img, 0, 0); return cv.toDataURL('image/png');
  }, 'data:image/jpeg;base64,' + fs.readFileSync(ankiJpg).toString('base64'));
  await page.close();
  await mark(Buffer.from(png.split(',')[1], 'base64'), marks, 'anki-1-disa-aktar.webp', { x: 8, y: 308, w: 1132, h: 417 });
}
await b.close();

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { getHelpArticles } from '../src/lib/helpDocs.ts';
import { REHBER_PART_1 } from '../src/data/rehber/part1.ts';
import { REHBER_PART_2 } from '../src/data/rehber/part2.ts';
import { REHBER_PART_3 } from '../src/data/rehber/part3.ts';
import { REHBER_PART_4 } from '../src/data/rehber/part4.ts';
import { REHBER_PART_5 } from '../src/data/rehber/part5.ts';
import { REHBER_PART_6 } from '../src/data/rehber/part6.ts';
import { REHBER_PART_7 } from '../src/data/rehber/part7.ts';

// Technical derivatives of the existing brand assets; no generated imagery.
const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = path.join(root, 'public');
// Marka kaynakları: docs/BRAND.md. Sembol ve App Store ikonu uygulamayla ortak (assets/).
const mark = await fs.readFile(path.join(root, '../assets/app-mark.png'));
const appIcon = await fs.readFile(path.join(root, '../assets/icon-appstore.png'));
const lockup = await fs.readFile(path.join(publicDir, 'images/logo-yatay.svg'));
const favicon = await fs.readFile(path.join(publicDir, 'favicon.svg'));
const png = (input, size) => sharp(input).resize(size, size).png({ palette: true, colours: 256 }).toBuffer();
await fs.writeFile(path.join(publicDir, 'images/app-mark.png'), await png(mark, 128));
await fs.writeFile(path.join(publicDir, 'favicon-32.png'), await png(favicon, 32));
await fs.writeFile(path.join(publicDir, 'favicon.png'), await png(favicon, 48));
// iOS ana ekranı köşeleri kendisi yuvarlar: kare, zemini dolu App Store ikonu
await sharp(appIcon).resize(180, 180).png({ palette: true, colours: 256 })
  .toFile(path.join(publicDir, 'apple-touch-icon.png'));
// site.webmanifest: Android'in ana ekran ve sekme ikonları
for (const size of [192, 512]) {
  await sharp(appIcon).resize(size, size).png({ palette: true, colours: 256 })
    .toFile(path.join(publicDir, `icons/icon-${size}.png`));
}

const icons = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(favicon, size) })));
const ico = Buffer.alloc(6 + icons.length * 16);
ico.writeUInt16LE(1, 2);
ico.writeUInt16LE(icons.length, 4);
let offset = ico.length;
icons.forEach(({ size, data }, index) => {
  const entry = 6 + index * 16;
  ico[entry] = size;
  ico[entry + 1] = size;
  ico.writeUInt16LE(1, entry + 4);
  ico.writeUInt16LE(32, entry + 6);
  ico.writeUInt32LE(data.length, entry + 8);
  ico.writeUInt32LE(offset, entry + 12);
  offset += data.length;
});
await fs.writeFile(path.join(publicDir, 'favicon.ico'), Buffer.concat([ico, ...icons.map(({ data }) => data)]));

const covers = {
  home: ['9.575 TUS kartı.', 'Unutmadan önce tekrar'],
  'puan-hesapla': ['TUS puan ve', 'hedef net hesaplayıcı'],
  'tus-calisma-rehberi': ['TUS’a nasıl çalışılır?', '2027 çalışma rehberi'],
  'calisma-plani': ['TUS çalışma planı', 've tempo hesaplayıcı'],
  yardim: ['Yardım Merkezi'],
  sss: ['Sıkça sorulan sorular'],
  ozellikler: ['TusAnkim’de neler var?'],
  'hizli-baslangic': ['Hızlı başlangıç:', 'Anki destelerini 7 adımda getir'],
  fiyatlar: ['Fiyatlar: Ücretsiz, Gold', 've Çalışma Kartları'],
  hakkimizda: ['Neden TusAnkim’i kurduk?'],
  destek: ['Nasıl yardımcı olabiliriz?'],
  gizlilik: ['Gizlilik politikası ve KVKK'],
  'kullanim-kosullari': ['Kullanım koşulları'],
  rehber: ['TUS yazıları'],
  'tus-cikmis-sorular-ve-analiz': ['TUS çıkmış sorular:', 'hangi branştan kaç soru çıktı?'],
  'tus-taban-puanlari-ve-kontenjan': ['2025–2026 TUS taban', 'puanları ve kontenjanlar'],
  'tus-spot-bilgiler': ['TUS spot bilgiler', 'nasıl kalıcı çalışılır?'],
  'tus-icin-ankimobile-alternatifi': ['TUS için iPhone’da', 'AnkiMobile alternatifi var mı?'],
};
const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function fitTitle(title) {
  const fontSize = 62;
  const lines = [];
  let line = '';
  for (const word of title.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    const { info } = await sharp({ text: { text: escape(candidate), font: `Arial Bold ${fontSize}`, rgba: true } })
      .png().toBuffer({ resolveWithObject: true });
    if (line && info.width > 1040) { lines.push(line); line = word; }
    else line = candidate;
  }
  if (line) lines.push(line);
  if (lines.length > 3) throw new Error(`Social cover title exceeds three lines: ${title}`);
  return lines;
}
for (const article of getHelpArticles()) {
  const title = article.slug === 'sss' ? 'Sorun giderme' : article.title;
  covers[`yardim/${article.slug}`] = await fitTitle(title);
}
for (const article of [...REHBER_PART_1, ...REHBER_PART_2, ...REHBER_PART_3, ...REHBER_PART_4, ...REHBER_PART_5, ...REHBER_PART_6, ...REHBER_PART_7]) {
  covers[`rehber/${article.slug}`] = await fitTitle(article.seoTitle.replace(/\s*\|\s*TusAnkim$/, ''));
}
// Kapakta yatay logo: 72 px yükseklik, metinle aynı sol hizada (x = 80)
const lockupPng = await sharp(lockup, { density: 300 }).resize({ height: 72 }).png().toBuffer();
const lockupWidth = (await sharp(lockupPng).metadata()).width;
const lockupData = lockupPng.toString('base64');
const manifest = {};
for (const [slug, lines] of Object.entries(covers)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="#ffffff"/>
    <image href="data:image/png;base64,${lockupData}" x="80" y="60" width="${lockupWidth}" height="72"/>
    ${lines.map((line, index) => `<text x="80" y="${(lines.length > 2 ? 242 : 280) + index * 82}" font-family="Arial, sans-serif" font-size="62" font-weight="600" letter-spacing="-1.5" fill="#24292c">${escape(line)}</text>`).join('')}
    <path d="M80 506H1120" stroke="#dde1e4"/>
    <text x="80" y="565" font-family="Arial, sans-serif" font-size="24" fill="#0e7469">TUS için aralıklı tekrar</text>
    <text x="1120" y="565" text-anchor="end" font-family="Arial, sans-serif" font-size="24" fill="#596166">tusankim.com</text>
  </svg>`;
  const output = path.join(publicDir, `images/og/${slug}.png`);
  await fs.mkdir(path.dirname(output), { recursive: true });
  const data = await sharp(Buffer.from(svg)).png({ palette: true, colours: 256 }).toBuffer();
  await fs.writeFile(output, data);
  manifest[`/images/og/${slug}.png`] = { title: lines.join(' '), sha256: createHash('sha256').update(data).digest('hex') };
}
await fs.writeFile(path.join(publicDir, 'images/og/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Brand assets built: optimized mark, favicon package and ${Object.keys(covers).length} PNG covers.`);

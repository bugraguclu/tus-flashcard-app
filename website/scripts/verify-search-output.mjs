import { PUBLIC_DEMO_QIDS, WITHHELD_DEMO_QIDS } from './demo-review.mjs';
import fs from 'node:fs';
import path from 'node:path';

// Group 3 checks exercise the generated HTML/JSON, rather than source-code spelling.
export function verifySearchOutput({ dist, htmlFiles, check }) {
  const read = (file) => fs.readFileSync(path.join(dist, file), 'utf8');
  const markup = (html) => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const decode = (value) => value.replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code) =>
    String.fromCodePoint(code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : Number(code)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
  const schemas = (html, file) => [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .flatMap((match) => {
      try { return [JSON.parse(match[1])]; }
      catch { check(false, `${file}: invalid JSON-LD`); return []; }
    });
  const byType = (list, type) => list.find((schema) => schema['@type'] === type);
  const dated = (schema, file) => {
    for (const key of ['datePublished', 'dateModified']) {
      check(/^\d{4}-\d{2}-\d{2}$/.test(schema?.[key] ?? ''), `${file}: missing ${key} from content history (fetch full git history)`);
    }
    if (schema?.datePublished && schema?.dateModified) {
      check(schema.datePublished <= schema.dateModified, `${file}: publication follows modification`);
    }
  };
  const localResource = (url, file) => {
    try {
      const parsed = new URL(url);
      check(parsed.origin === 'https://tusankim.com', `${file}: non-canonical asset URL ${url}`);
      check(fs.existsSync(path.join(dist, parsed.pathname)), `${file}: missing asset ${url}`);
    } catch { check(false, `${file}: missing/invalid asset URL`); }
  };

  for (const file of htmlFiles) {
    const rel = path.relative(dist, file);
    const html = fs.readFileSync(file, 'utf8');
    const list = schemas(html, rel);
    if (rel === '404.html') {
      check(/name="robots" content="noindex,nofollow"/.test(html), '404: missing noindex');
      check(!/property="og:|name="twitter:|rel="canonical"/.test(html), '404: canonical/social metadata returned');
      check(list.length === 0, '404: structured data returned');
      continue;
    }
    const title = decode(html.match(/<title>([^<]+)<\/title>/)?.[1] ?? '');
    const description = decode(html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? '');
    check(title.length > 0 && title.length <= 58, `${rel}: title has ${title.length} characters (maximum 58)`);
    check(description.length >= 90 && description.length <= 160, `${rel}: description has ${description.length} characters (90–160)`);
    if (['index.html', 'tus-calisma-rehberi/index.html', 'puan-hesapla/index.html', 'yardim/temel-kavramlar/index.html'].includes(rel)) {
      check(description.length >= 120 && description.length <= 155, `${rel}: targeted description must be 120–155 characters`);
    }
    check(Boolean(byType(list, 'BreadcrumbList')), `${rel}: missing BreadcrumbList`);
    if (rel.startsWith('yardim/') && rel !== 'yardim/index.html') {
      const article = byType(list, 'TechArticle');
      check(Boolean(article?.author?.['@id'] && article?.publisher?.['@id']), `${rel}: article needs author and publisher`);
      dated(article, rel);
    }
  }

  const home = read('index.html');
  const homeMarkup = markup(home);
  const elements = (homeMarkup.match(/<[a-z][a-z0-9-]*(?=[\s>])/gi) || []).length;
  const bytes = Buffer.byteLength(home);
  check(elements < 1300, `home: ${elements} elements exceeds the 1,300 element budget`);
  // The landing page (hero, proof, demo, study pace, references, tools, access, usage, FAQ)
  // shares a 72 KB static HTML budget (about 13 KB gzipped).
  check(bytes < 72000, `home: ${bytes} bytes exceeds the 72 KB HTML budget`);
  check(!/\bdata-cards=|\bdata-fsrs=/.test(home), 'home: bulk demo/simulation JSON was embedded again');
  check(home.includes('data-cards-url="/data/demo-cards.json"'), 'home: missing external demo data URL');
  check(home.includes('data-demo-retry'), 'home: external demo failure needs a retry action');
  check(home.includes('href="/sss/"'), 'home: missing link to full FAQ');
  for (const id of ['ekosistem', 'fsrs', 'kronometre', 'anki', 'neden-tusankim', 'fiyatlandirma', 'kullanim']) {
    check(homeMarkup.includes(`id="${id}"`), `home: missing requested product section #${id}`);
  }
  for (const file of htmlFiles) {
    const visible = markup(fs.readFileSync(file, 'utf8'));
    check(!/href="https?:\/\/(?:wa\.me|api\.whatsapp\.com)\//i.test(visible), `${path.relative(dist, file)}: disabled WhatsApp link was rendered`);
    check(!visible.includes('id="whatsapp-heading"'), `${path.relative(dist, file)}: disabled WhatsApp support was rendered`);
  }

  const app = byType(schemas(home, 'home'), 'SoftwareApplication');
  check(Boolean(app?.publisher?.['@id'] && app?.featureList?.length && app?.softwareHelp?.url), 'home: incomplete application metadata');
  localResource(app?.screenshot, 'home screenshot');
  check(app?.offers?.price === 0 && app?.offers?.priceCurrency === 'TRY', 'home: current free beta offer must be 0 TRY');
  const launchNote = decode(homeMarkup.replace(/<[^>]+>/g, ' ')).match(/Planlanan lansman:[^.]+\.[^.]+\./)?.[0];
  check(/beta/i.test(app?.offers?.name ?? ''), 'home: current offer must explicitly name beta access');
  check(Boolean(launchNote) === /Planlanan lansman:/.test(app?.offers?.description ?? ''), 'home: launch pricing visibility differs between page and schema');
  if (launchNote) check(app.offers.description.includes(launchNote), 'home: visible planned pricing differs from schema');

  const faqs = JSON.parse(fs.readFileSync(path.join(dist, '../src/data/faqs.json'), 'utf8'));
  const faqHtml = read('sss/index.html');
  const faq = byType(schemas(faqHtml, 'sss'), 'FAQPage');
  check(faq?.mainEntity?.length === faqs.items.length, 'sss: full FAQ schema lost questions');
  for (const [index, item] of faqs.items.entries()) {
    const answer = item.a.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    check(faq?.mainEntity?.[index]?.name === item.q && faq.mainEntity[index]?.acceptedAnswer?.text === answer,
      `sss: FAQ schema changed question or answer ${index}`);
  }
  check(faqs.items[7]?.a.includes('kimliği ve türü aynı kalmışsa') && faqs.items[7]?.a.includes('Tam paket güncellemesinde'), 'sss: catalogue update identity/type qualification lost');
  check(faqs.items[8]?.a.includes('FSRS-6’yı açtığında'), 'sss: FSRS activation qualification lost');
  check(faqs.items[13]?.a.includes('uyumlu bir tarayıcıyla') && faqs.items[13]?.a.includes('Android sürümü sunmuyoruz'), 'sss: preview compatibility or Android release scope lost');
  check(!byType(schemas(home, 'home'), 'FAQPage'), 'home: full FAQ schema must remain on /sss/');
  for (const tab of faqs.tabs) {
    check(faqs.items.filter((item) => item.cat === tab.key && homeMarkup.includes(item.q)).length <= 2,
      `home: more than two FAQ questions duplicated from ${tab.key}`);
  }

  const demo = JSON.parse(read('data/demo-cards.json'));
  const sourceDemo = JSON.parse(fs.readFileSync(path.join(dist, '../src/data/generated/demo-cards.json'), 'utf8'));
  check(demo.length === 11 && new Set(demo.map((card) => card.ders)).size === 11, 'demo: expected all 11 subjects');
  for (const [index, card] of demo.entries()) {
    check(JSON.stringify(card.parts) === JSON.stringify(sourceDemo[index]?.parts) && card.extra === sourceDemo[index]?.extra
      && Boolean(card.editorialCorrection) === Boolean(sourceDemo[index]?.editorialCorrection),
      `demo: card ${index} content changed in transit`);
  }
  check(!/Cloze-AnKingMaster|<img|<script|"reaId"/i.test(JSON.stringify(demo)), 'demo: unsafe content in external JSON');
  const tablet = read('kart-denemesi/index.html');
  check(tablet.includes('data-decks-url="/data/demo-decks.json"') && tablet.includes('data-demo-retry'), 'tablet demo: cards must load from /data/demo-decks.json with a retry action');
  check(!tablet.includes('data-demo-payload'), 'tablet demo: card JSON was embedded in the page again');
  const deckDemo = JSON.parse(read('data/demo-decks.json'));
  check(deckDemo.cards.length === PUBLIC_DEMO_QIDS.size && new Set(deckDemo.cards.map((card) => card.qid)).size === PUBLIC_DEMO_QIDS.size && new Set(deckDemo.cards.map((card) => card.deckId)).size === 11, 'tablet demo: expected the frozen public samples across 11 decks');
  check(deckDemo.cards.every((card) => PUBLIC_DEMO_QIDS.has(card.qid) && !WITHHELD_DEMO_QIDS.has(card.qid)), 'tablet demo: a withheld or unreviewed card was published');
  const brafExample = deckDemo.cards.find((card) => card.qid === '2026/1-T095');
  check(brafExample?.parts.some((part) => part.type === 'text' && part.value.includes('BRAF inhibitörlerine örnekler'))
    && !JSON.stringify(brafExample.parts).includes('inhibitörleri (2)'), 'tablet demo: BRAF examples must not imply only two inhibitors exist');
  check(brafExample?.extra.includes('2018') && brafExample.extra.includes('enkorafenib'), 'tablet demo: encorafenib approval context was lost');
  const demoText = (card) => (card?.parts ?? []).map((part) => part.type === 'cloze' ? part.answer : part.value).join('');
  for (const [label, cards] of [['home', demo], ['tablet', deckDemo.cards]]) {
    const s2 = cards.find((card) => card.qid === '2026/2-T005');
    check(/Erişkinde.*tipik/s.test(demoText(s2)) && demoText(s2).includes('bireysel değişkenlik'), `${label}: S2 must retain its adult/typical scope`);
  }
  const posteriorTibial = deckDemo.cards.find((card) => card.qid === '2026/1-T001');
  check(demoText(posteriorTibial).includes('Medial longitudinal') && !/\ben önemli\b/u.test(demoText(posteriorTibial)), 'tablet demo: unsupported muscle ranking returned');
  const shoulder = deckDemo.cards.find((card) => card.qid === '2025/2-T002');
  check(!shoulder?.extra.includes('Özellikle trapezoid') && shoulder?.extra.includes('her AC yaralanmasında'), 'tablet demo: CC injury qualification missing');
  const poiseuille = deckDemo.cards.find((card) => card.qid === '2026/1-T028');
  check(demoText(poiseuille).includes('(π · r⁴)') && poiseuille?.extra.includes('laminer'), 'tablet demo: exponent or Poiseuille model assumptions lost');
  check(deckDemo.cards.find((card) => card.qid === '2026/2-T025')?.extra.includes('pulmoner vasküler empedans'), 'tablet demo: P2 mechanism qualification missing');
  const alport = deckDemo.cards.find((card) => card.qid === '2026/2-T041');
  check(demoText(alport).includes('Seçilmiş X’e bağlı') && demoText(alport).includes('boyanması kaybolabilir') && alport?.extra.includes('normal kalır'), 'tablet demo: Alport skin staining must not be universal');
  const vernal = deckDemo.cards.find((card) => card.qid === '2025/1-T032');
  check(demoText(vernal).includes('sistemik alerji testleri') && vernal?.extra.includes('lokal IgE üretimini dışlamaz'), 'tablet demo: systemic/local VKC sensitization distinction lost');
  const bite = deckDemo.cards.find((card) => card.qid === '2024/2-T054');
  check(/endikasyonu.*erişkinde.*oral/s.test(demoText(bite)) && bite?.extra.includes('Her ısırıkta profilaksi gerekmez'), 'tablet demo: bite antibiotic indication and scope lost');
  for (const [label, cards] of [['home', demo], ['tablet', deckDemo.cards]]) {
    check(cards.find((card) => card.qid === '2026/2-T033')?.extra.includes('Çok basamaklı'), `${label}: pyrimidine pathway must not imply a single reaction`);
    check(cards.find((card) => card.qid === '2026/2-T050')?.extra.includes('suş ve test koşullarına'), `${label}: C. perfringens laboratory qualification missing`);
    const gcnis = cards.find((card) => card.qid === '2026/2-T067');
    check(demoText(gcnis).includes('tümörlerine örnekler') && gcnis?.extra.includes('grubun tamamı değildir'), `${label}: GCNIS examples must not be an exhaustive list`);
  }
  const wells = deckDemo.cards.find((card) => card.qid === '2024/2-T068');
  check(demoText(wells).includes('son 4 haftada') && demoText(wells).includes('3 günden uzun') && demoText(wells).includes('son 6 ayda') && wells?.extra.includes('alternatif görüntüleme') && !wells?.extra.includes('yüksek risk'), 'tablet demo: two-level Wells criteria and imaging exceptions lost');
  const aih = deckDemo.cards.find((card) => card.qid === '2024/1-T065');
  check(demoText(aih).includes('tarihsel serolojik') && demoText(aih).includes('ANA ve/veya ASMA') && aih?.extra.includes('EASL 2025') && aih?.extra.includes('önermemektedir'), 'tablet demo: AIH historical classification and adult guidance lost');
  const xla = deckDemo.cards.find((card) => card.qid === '2026/2-K037');
  check(demoText(xla).includes('şüphe uyandıran') && demoText(xla).includes('B hücre sayısı') && xla?.extra.includes('tek başına kesin tanı koydurmaz'), 'tablet demo: XLA findings must not be individually diagnostic');
  const prolactinoma = deckDemo.cards.find((card) => card.qid === '2025/2-K097');
  check(demoText(prolactinoma).includes('tercih edilen medikal tedavi') && prolactinoma?.extra.includes('cerrahi de ilk seçenek'), 'tablet demo: prolactinoma treatment choice qualification lost');
  const eoe = deckDemo.cards.find((card) => card.qid === '2026/2-K075');
  check(demoText(eoe).includes('düşünülebilecek') && eoe?.extra.includes('biyopside en az 15') && eoe?.extra.includes('yanıtsızlık tanı şartı değildir'), 'tablet demo: EoE diagnostic requirements lost');
  const ercp = deckDemo.cards.find((card) => card.qid === '2026/2-K080');
  check(demoText(ercp).includes('Pankreatik kanala kontrast') && demoText(ercp).includes('Genişlememiş ekstrahepatik') && ercp?.extra.includes('olası risk') && ercp?.extra.includes('Kontrendikasyon yoksa') && ercp?.extra.includes('seçilmiş yüksek riskli'), 'tablet demo: ERCP risk and prophylaxis scope lost');
  const palm = deckDemo.cards.find((card) => card.qid === '2026/1-K094');
  check(demoText(palm).includes('gebelikle ilişkili olmayan') && demoText(palm).includes('FIGO 2018') && palm?.extra.includes('Birden fazla kategori'), 'tablet demo: PALM-COEIN population/version scope lost');
  for (const [label, cards] of [['home', demo], ['tablet', deckDemo.cards]]) {
    const hcg = cards.find((card) => card.qid === '2026/2-K095');
    check(hcg?.extra.includes('%99') && hcg.extra.includes('Eşik çalışmaya') && hcg.extra.includes('acil değerlendirme'), `${label}: hCG study threshold or clinical review scope lost`);
  }
  for (const [label, cards] of [['home', demo], ['tablet', deckDemo.cards]]) {
    const sequestration = cards.find((card) => card.qid === '2026/2-K083');
    check(demoText(sequestration).includes('Sistemik arterden, sıklıkla') && demoText(sequestration).includes('yol açabilir') && sequestration?.extra.includes('belirtisiz'), `${label}: sequestration arterial supply and clinical variation lost`);
  }
  const editedQids = new Set(['2026/2-T005', '2025/2-T002', '2026/1-T001', '2026/2-T025', '2026/1-T028', '2026/1-T095', '2026/2-T033', '2026/2-T041', '2025/1-T032', '2026/2-T050', '2024/2-T054', '2026/2-T067', '2024/2-T068', '2024/1-T065', '2026/2-K037', '2025/2-K097', '2026/2-K075', '2026/2-K080', '2026/2-K083', '2026/2-K095', '2026/1-K094']);
  for (const qid of ['2026/2-T094', '2026/2-K004', '2026/1-K035']) editedQids.add(qid);
  for (const [label, cards] of [['home', demo], ['tablet', deckDemo.cards]]) {
    const antibiotic = cards.find((card) => card.qid === '2026/2-T094');
    check(demoText(antibiotic).includes('sınıflarına örnekler') && antibiotic?.extra.includes('sınırlı değildir') && antibiotic?.extra.includes('Proteus'), `${label}: antibiotic spectrum exceptions lost`);
    const silicosis = cards.find((card) => card.qid === '2026/2-K004');
    check(demoText(silicosis).includes('tüberküloz riski artar') && silicosis?.extra.includes('akut ve hızlanmış') && silicosis?.extra.includes('fungal süperenfeksiyon'), `${label}: silicosis infection scope lost`);
  }
  const stauffer = deckDemo.cards.find((card) => card.qid === '2026/1-K035');
  check(stauffer?.extra.includes('görülebilir') && stauffer?.extra.includes('düzelebilir') && stauffer?.extra.includes('kalıcı veya tekrarlayan'), 'tablet demo: Stauffer findings and postoperative qualification lost');
  check(deckDemo.cards.every((card) => Boolean(card.editorialCorrection) === editedQids.has(card.qid)), 'tablet demo: editorial provenance flags differ from reviewed examples');
  check(demo.every((card) => Boolean(card.editorialCorrection) === editedQids.has(card.qid)), 'home demo: editorial provenance flags differ from reviewed examples');
  check(!/Cloze-AnKingMaster|<img|<script|"reaId"|\[sound:/i.test(JSON.stringify(deckDemo)), 'tablet demo: unsafe content in external JSON');

  const calculator = byType(schemas(read('puan-hesapla/index.html'), 'calculator'), 'WebApplication');
  check(Boolean(calculator?.author?.['@id'] && calculator?.publisher?.['@id']), 'calculator: missing author/publisher');
  dated(calculator, 'calculator');

  const guideHtml = read('tus-calisma-rehberi/index.html');
  const guideMarkup = markup(guideHtml);
  const guideSchemas = schemas(guideHtml, 'tus-calisma-rehberi');
  const guideArticle = byType(guideSchemas, 'Article');
  const guideHowTo = byType(guideSchemas, 'HowTo');
  const guideFaq = byType(guideSchemas, 'FAQPage');
  check(Boolean(guideArticle?.author?.['@id'] && guideArticle?.publisher?.['@id'] && guideArticle?.speakable), 'tus-calisma-rehberi: incomplete Article/Speakable schema');
  check(Boolean(guideHowTo?.step?.length >= 4), 'tus-calisma-rehberi: missing 4+ step HowTo schema');
  check(Boolean(guideFaq?.mainEntity?.length >= 8), 'tus-calisma-rehberi: missing 8+ question FAQPage schema');
  const plain = (value) => decode(value.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const faqList = guideMarkup.match(/id="guide-faq-list"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/section>/)?.[1] ?? '';
  const visibleFaqs = [...faqList.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<div[^>]*>\s*<p>([\s\S]*?)<\/p>/g)];
  check(visibleFaqs.length === 8 && guideFaq?.mainEntity?.length === visibleFaqs.length, 'guide: visible/schema FAQ count differs');
  for (const [index, match] of visibleFaqs.entries()) {
    const entity = guideFaq?.mainEntity?.[index];
    check(entity?.name === plain(match[1]) && entity?.acceptedAnswer?.text === plain(match[2]), `guide: FAQ ${index} differs between visible answer and schema`);
  }
  const guideText = plain(guideMarkup);
  for (const scope of ['FSRS-6’yı açarsan', 'uygulama günlük yeni kart sınırı uygulamaz', 'tarihsel AI ön değerlendirmesidir', '15 konu alt destesinde', 'süre tek başına öğrenme sonucunu ölçmez', 'kişisel net artışını göstermez', 'herkes için sürdürülebilirlik kanıtı değildir']) {
    check(guideText.includes(scope), `guide: reviewed claim scope lost: ${scope}`);
  }
  const searchEntries = JSON.parse(read('arama-index.json'));
  const struggleEntry = searchEntries.find((entry) => entry.url === '/tus-calisma-rehberi/#zorluklar');
  check(struggleEntry?.title === 'TUS Çalışması için 7 Başlık ve Örnek Öneriler', 'guide: unmeasured most-common claim returned to search');
  dated(guideArticle, 'tus-calisma-rehberi');

  const fsrsHelp = plain(markup(read('yardim/fsrs/index.html')));
  for (const scope of ['Adım alanı boşsa', 'FSRS gün içi aralık da seçebilir', 'hata her zaman azalmaz', 'dört ondalıkta aynı', 'optimizasyon verisine eklenmez', 'gerçekleşecek hatırlamayı garanti etmez']) {
    check(fsrsHelp.includes(scope), `FSRS help: reviewed scope lost: ${scope}`);
  }
  for (const oldClaim of ['FSRS yalnızca gün ölçeğindeki aralıkları seçer', 'geçmişinizi eskilerinden daha iyi tahmin ediyor', 'optimizasyon bunları hemen kullanır']) {
    check(!fsrsHelp.includes(oldClaim), `FSRS help: contradicted claim returned: ${oldClaim}`);
  }
  for (const [file, scopes] of [
    ['yardim/tusankim-nedir/index.html', ['tam olarak ne zaman unutacağınızı ölçmez', 'isteğe bağlı hesap', 'Deneme ve Soru', 'bütün uygulama verilerini kapsamaz']],
    ['yardim/temel-kavramlar/index.html', ['vadesi gelecekte olsa da', 'Zor ve Kolay düğmelerini gizle', 'FSRS açma/kapama ise koleksiyon genelindedir']],
    ['yardim/hizli-baslangic/index.html', ['Hesapsız devam et', 'webde paket indirmesi internet gerektirebilir', 'sabitlenmemiş alanlar boşalır', 'her gün kesin teslim garantisi yoktur']],
  ]) {
    const text = plain(markup(read(file)));
    for (const scope of scopes) check(text.includes(scope), `${file}: reviewed start-help scope lost: ${scope}`);
  }

  const refs = read('referanslar/index.html');
  const dataset = byType(schemas(refs, 'references'), 'Dataset');
  check(dataset?.temporalCoverage === '2024/2026', 'references: missing 2024–2026 coverage');
  check(dataset?.distribution?.['@type'] === 'DataDownload' && dataset?.distribution?.encodingFormat === 'application/json', 'references: missing JSON distribution');
  localResource(dataset?.distribution?.contentUrl, 'references distribution');
  check(markup(refs).includes('href="/data/references.json"'), 'references: JSON download must be visible');
  for (const [file, type] of [['destek/index.html', 'ContactPage'], ['gizlilik/index.html', 'WebPage'], ['kullanim-kosullari/index.html', 'WebPage']]) {
    const page = byType(schemas(read(file), file), type);
    check(Boolean(page?.url && page?.isPartOf), `${file}: missing ${type} identity`);
  }
  console.log(`[verify-search] Home: ${bytes.toLocaleString('en-US')} HTML bytes, ${elements} elements; Group 3 metadata/schema checks executed.`);
}

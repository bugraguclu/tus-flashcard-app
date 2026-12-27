import { PAGES, link } from '../data/pages';
import { HELP_INTROS } from '../data/help-intros';
import type { HelpArticle } from './helpDocs';
import type { RehberArticle } from '../data/rehber/types';
import faqs from '../data/faqs.json';
import { guideSearchWords } from './guideSearch';

export const websiteFaqAnchor = (question: string) => 'soru-' + guideSearchWords(question).join('-');

export interface WebsiteSearchEntry {
  type: 'Sayfa' | 'Kılavuz' | 'TUS Ders' | 'Rehber' | 'SSS';
  title: string;
  sub: string;
  url: string;
  terms: string;
}

const EXTRA_PAGE_TERMS: Record<string, string> = {
  home: 'tusankim 9575 kart fsrs-6 aralıklı tekrar kronometre ücretsiz iphone web',
  'calisma-rehberi': 'tus çalışma rehberi 2027 plan tempo fsrs-6 11 branş zorluklar unutma tekrar borcu nöbet intörn deneme platosu %5 kesinti',
  'calisma-plani': 'çalışma planı tempo hesaplayıcı fsrs-6 günlük kart sınav tarihi takvim ics stajyer intörn mezun',
  puan: 'puan hesapla hedef net temel klinik %5 kesinti 45 baraj',
  rehber: 'rehber yazıları tus çalışma planı fsrs-6 puan kesintisi 2027 tarihler kaç kart anki uyumlu intörn son 1 ay',
  'taban-puanlari': 'taban puanları kontenjan yerleştirme ösym 2026 2025 uzmanlık dalı doluluk min max puan',
  'cikmis-sorular': 'çıkmış sorular soru dağılımı analiz son 6 tus 1195 soru branş konu kapsamı',
  'spot-bilgiler': 'spot bilgiler aktif tekrar pdf demo kart 106 alt deste',
  'ankimobile-alternatifi': 'ankimobile alternatifi iphone anki ücretsiz apkg colpkg fsrs-6 karşılaştırma',
  ozellikler: 'özellikler 5 şıklı soru çoktan seçmeli soru tipi şık klasik kart fsrs-6 kronometre çalışma takvimi anki apkg colpkg içe aktarma puan hesaplayıcı çevrimdışı',
  fiyatlar: 'fiyat fiyatlandırma ücretsiz 0 tl gold 100 tl aylık çalışma kartları 2000 tl tek seferlik reklam limit erişim',
  hakkimizda: 'hakkımızda tusankim kart koleksiyonu referans değerlendirme',
  yardim: 'kılavuz rehber kurulum kullanım anki apkg colpkg fsrs kronometre yedek',
  sss: 'sıkça sorulan sorular ücretsiz fiyat erişim android senkronizasyon 5 şıklı soru çoktan seçmeli',
  destek: 'destek iletişim e-posta kart düzeltme teknik bildirim',
  gizlilik: 'gizlilik kvkk yerel offline çerez veri koruma',
  kosullar: 'kullanım koşulları lisans telif ücretsiz fiyat bağımsız',
};

/** Every question of the FAQ, for the page that shows them all: a hit opens it in place. */
export const websiteFaqEntries = (): WebsiteSearchEntry[] => faqs.items.map((item) => ({
  type: 'SSS',
  title: item.q,
  sub: faqs.tabs.find((tab) => tab.key === item.cat)!.label,
  url: `#${websiteFaqAnchor(item.q)}`,
  terms: `${item.q} ${item.a}`,
}));

/** TUS Yazıları, found by their answers and keywords too, not only by their titles. */
export const websiteArticleEntries = (articles: readonly RehberArticle[]): WebsiteSearchEntry[] => articles.map((article) => ({
  type: 'Rehber',
  title: article.questionH1,
  sub: article.category,
  url: `/rehber/${article.slug}/`,
  terms: [article.questionH1, article.seoTitle, article.keywords, article.category, article.directAnswer, ...(article.faq ?? []).map((item) => item.q)]
    .join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'),
}));

export function websitePageEntries(ids?: readonly string[]): WebsiteSearchEntry[] {
  return PAGES.filter((page) => page.published && (!ids || ids.includes(page.id))).map((page) => ({
    type: 'Sayfa',
    title: page.title,
    sub: page.footerLabel || page.navLabel,
    url: link(page.path),
    terms: [page.title, page.navLabel, page.footerLabel, page.id, EXTRA_PAGE_TERMS[page.id]].filter(Boolean).join(' '),
  }));
}

export function websiteGuideEntries(articles: readonly HelpArticle[]): WebsiteSearchEntry[] {
  return articles.map((article) => ({
    type: 'Kılavuz',
    title: article.slug === 'sss' ? 'Sorun giderme' : article.title,
    sub: HELP_INTROS[article.slug].intro,
    url: article.webPath,
    terms: [article.title, HELP_INTROS[article.slug].intro, article.summary, article.category, ...article.headings.map((heading) => heading.text)].join(' '),
  }));
}

import type { WebsiteSearchEntry } from '../lib/websiteSearchIndex';
import catalog from './generated/catalog.json';
import refSummary from './generated/references-summary.json';
import examsData from './exams.json';
import {
  DEFAULT_PLANNER_INPUT,
  MEGA_DECK_CARDS,
  PLANNER_PRESETS,
  formatDurationTr,
  runPlanner,
} from '../lib/studyPlanner';
import { num, pct } from '../lib/format';

const totalCards = num(catalog.totals.cards);
const megaCards = num(MEGA_DECK_CARDS);
const refBySubject = new Map(refSummary.bySubject.map((s) => [s.ders, s]));
const destekPct = (ders: string) => {
  const row = refBySubject.get(ders);
  if (!row) throw new Error(`Missing subject in references-summary.json: ${ders}`);
  return pct(row.destekOran);
};

const runPreset = (id: 'stajyer' | 'intorn' | 'mezun' | 'son4ay') => {
  const preset = PLANNER_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Missing preset in PLANNER_PRESETS: ${id}`);
  return runPlanner({ ...DEFAULT_PLANNER_INPUT, ...preset.patch });
};

const stajyerSim = runPreset('stajyer');
const intornSim = runPreset('intorn');
const mezunSim = runPreset('mezun');
const sim270_60 = runPlanner({
  ...DEFAULT_PLANNER_INPUT,
  days: 270,
  newPerDay: mezunSim.activePace,
  studyDaysPerWeek: 7,
  bufferDays: 0,
});
const [exam1, exam2] = examsData.exams;
if (!exam1 || !exam2) throw new Error('Missing 2027 exams in exams.json');

export const GUIDE_META = {
  title: 'TUS Çalışma Rehberi 2027: Plan ve FSRS-6 | TusAnkiM',
  description:
    '2027 TUS çalışma rehberi: FSRS-6 tempo planı, 11 branş stratejisi, puan ağırlıkları, sınav takvimi ve 7 çalışma başlığı için örnek öneriler.',
  kicker: 'Kapsamlı TUS Çalışma Rehberi · 2027',
  h1: 'TUS Çalışma Rehberi: plan, 11 branş stratejisi ve FSRS-6',
  lead:
    'Sınava kaç gün kaldığına göre gerçekçi günlük tempo kur, 2027 ÖSYM takvimine göre son 30 gün tamponunu ayarla, 11 branşta puan ağırlıklarını doğru yönet ve TUS hazırlığında ele aldığımız 7 çalışma başlığı için önerileri kendi düzenine uyarla.',
} as const;

export interface GuideTocItem {
  id: string;
  label: string;
}

export const GUIDE_TOC: GuideTocItem[] = [
  { id: 'hizli-ozet', label: 'Hızlı Özet' },
  { id: 'tempo-ve-profiller', label: 'Çalışma Temposu' },
  { id: 'tus-takvimi', label: '2027 Takvimi' },
  { id: 'brans-stratejisi', label: '11 Branş' },
  { id: 'puan-ve-mevzuat', label: 'Puan & Mevzuat' },
  { id: 'fsrs-ve-hacim', label: 'FSRS-6 & Rutin' },
  { id: 'zorluklar', label: '7 Zorluk ve Çözüm' },
  { id: 'rehber-sss', label: 'Sık Sorulanlar' },
  { id: 'kaynaklar', label: 'Kaynaklar' },
];

export interface BranchStudyNote {
  /** Matches `references-summary.json` `bySubject[].ders` exactly. */
  ders: string;
  /** Matches `catalog.json` `courses[].id` exactly. */
  catalogId: string;
  group: 'Temel' | 'Klinik';
  /** Question count in the project’s 2026/2 archive classification; not ÖSYM’s official subject grouping. */
  examQuestionsLabel: string;
  /** Concise study guidance grounded in exam format & catalog coverage. */
  focus: string;
  priorityTag: 'Yüksek kart tabanı' | 'Dengeli çekirdek' | 'Atlas / vaka desteği';
}

export const BRANCH_STUDY_NOTES: BranchStudyNote[] = [
  {
    ders: 'Anatomi',
    catalogId: 'bka-anatomi',
    group: 'Temel',
    examQuestionsLabel: '13 soru',
    priorityTag: 'Atlas / vaka desteği',
    focus: 'Baş-boyun, nöroanatomi ve komşuluklar için kartları görsel atlas ve Görsel Gizleme ile destekle.',
  },
  {
    ders: 'Fizyoloji-Histoloji-Embriyoloji',
    catalogId: 'bka-fhe',
    group: 'Temel',
    examQuestionsLabel: '15 soru',
    priorityTag: 'Dengeli çekirdek',
    focus: 'Hücre/doku histolojisi ve temel fizyoloji mekanizmalarını Dahiliye ve Farmakolojiye köprü kurarak çalış.',
  },
  {
    ders: 'Biyokimya',
    catalogId: 'bka-biyokimya',
    group: 'Temel',
    examQuestionsLabel: '18 soru',
    priorityTag: 'Yüksek kart tabanı',
    focus: 'Enzim eksiklikleri, hız kısıtlayıcı basamaklar ve vitamin-kofaktörler için kısa hatırlama kartları kullanmayı deneyebilirsin.',
  },
  {
    ders: 'Mikrobiyoloji',
    catalogId: 'bka-mikrobiyoloji',
    group: 'Temel',
    examQuestionsLabel: '18 soru',
    priorityTag: 'Yüksek kart tabanı',
    focus: 'Etken–virülans–tanı–ilk tercih tedavi eşleştirmelerini bakteriyoloji ve virolojide günlük küçük bloklarla taze tut.',
  },
  {
    ders: 'Patoloji',
    catalogId: 'bka-patoloji',
    group: 'Temel',
    examQuestionsLabel: '18 soru',
    priorityTag: 'Dengeli çekirdek',
    focus: 'Genel patoloji + sistem morfolojisi; histopatolojik ayırt edicileri klinik vaka bağlantısıyla çalış.',
  },
  {
    ders: 'Farmakoloji',
    catalogId: 'bka-farmakoloji',
    group: 'Temel',
    examQuestionsLabel: '18 soru',
    priorityTag: 'Yüksek kart tabanı',
    focus: 'Etki mekanizması, majör yan etki ve kontrendikasyonları kartlarla çalışıp soru çözümüyle pekiştirebilirsin.',
  },
  {
    ders: 'Dahiliye',
    catalogId: 'bka-dahiliye',
    group: 'Klinik',
    examQuestionsLabel: '24 soru',
    priorityTag: 'Dengeli çekirdek',
    focus: 'Hematoloji, kardiyoloji ve endokrinolojide tanı kriteri + ilk basamak yaklaşımı çıkmış vaka analiziyle birleştir.',
  },
  {
    ders: 'Pediatri',
    catalogId: 'bka-pediatri',
    group: 'Klinik',
    examQuestionsLabel: '25 soru',
    priorityTag: 'Yüksek kart tabanı',
    focus: 'Yenidoğan, aşı takvimi, döküntülü hastalıklar ve metabolizma; yüksek soru ağırlığı nedeniyle erken tura al.',
  },
  {
    ders: 'Genel Cerrahi',
    catalogId: 'bka-genel-cerrahi',
    group: 'Klinik',
    examQuestionsLabel: '20 soru',
    priorityTag: 'Atlas / vaka desteği',
    focus: 'Algoritma ve acil cerrahi yönetimini çalışırken kart tekrarını travma/GİS vaka soruları ile tamamlamayı deneyebilirsin.',
  },
  {
    ders: 'Kadın Doğum',
    catalogId: 'bka-kadin-dogum',
    group: 'Klinik',
    examQuestionsLabel: '10 soru',
    priorityTag: 'Dengeli çekirdek',
    focus: 'Obstetri ve jinekolojik onkolojide evreleme ile acil gebelik yönetimini soru çözümüyle birlikte çalışabilirsin.',
  },
  {
    ders: 'Küçük Stajlar',
    catalogId: 'bka-kucuk-stajlar',
    group: 'Klinik',
    examQuestionsLabel: '21 soru',
    priorityTag: 'Atlas / vaka desteği',
    focus: 'Pakette nöroloji, göz, dermatoloji, KBB ve psikiyatri gibi başlıklar 15 konu alt destesinde yer alır; bunları küçük parçalara bölerek çalışabilirsin.',
  },
];

export interface StruggleItem {
  number: string;
  tag: string;
  tone: 'teal' | 'warm';
  title: string;
  why: string;
  steps: string[];
  links: { label: string; href: string }[];
}

export const TUS_STRUGGLES: StruggleItem[] = [
  {
    number: '01',
    tag: 'Kalıcılık ve Unutma',
    tone: 'teal',
    title: '“Okuduğumu unutuyorum”: 11 branşı aynı gün taze tutamamak',
    why:
      'TUS farklı alanları aynı gün iki testte ölçer. Uzun bir hazırlıkta daha önce çalışılan konuları hatırlamakta zorlanabilirsin; bunun için tekrar ve soru çözümüne zaman ayırmayı deneyebilirsin.',
    steps: [
      'Konu okumasını bitirdiğin gün o alt destenin boşluk doldurma (Cloze) kartlarını aç; beyne pasif aşinalık yerine aktif geri çağırma yaptır.',
      'FSRS-6’yı açarsan varsayılan %90 hedef hatırlamayla başlayabilirsin. Kısa öğrenme adımları ayrı ayarlanır; günlük aralıklar FSRS ile hesaplanır.',
      'İlerlemeyi yalnız okunan sayfa sayısıyla değil, İstatistikler ekranındaki Genç (<21g) ve Olgun (≥21g) hatırlama oranlarıyla takip et.',
    ],
    links: [
      { label: 'FSRS-6 rehberi', href: '/yardim/fsrs/' },
      { label: 'İstatistikleri okuma', href: '/yardim/istatistikler/' },
    ],
  },
  {
    number: '02',
    tag: 'Tekrar Borcu / Kuyruk Krizi',
    tone: 'warm',
    title: 'Günlük tekrarların ayırabildiğin süreyi aşması',
    why:
      `Başlangıç heyecanıyla günde 100+ yeni kart açmak, ${megaCards}+ kartlık bitmeyen mega destelere girmek, hedef hatırlamayı %95 üzerine çekmek veya birkaç gün üst üste tekrar atlamak tekrar yükünü artırabilir; artış miktarı kişisel geçmişine ve ayarlarına bağlıdır.`,
    steps: [
      'Kuyruk normalleşene kadar yeni kart açmaya ara ver; yalnız vadesi gelen tekrarları çalış. TusAnkiM’de yeni kart günlük sınırı uygulanmaz; arayı kendin yönetirsin.',
      'Hedef hatırlamayı değiştirirken iş yükünü ve unutmayı birlikte değerlendir; %85 ve %90 seçeneklerini planlayıcıda karşılaştır. Her aday için en iyi olduğu gösterilmiş tek bir oran yoktur.',
      'Birikmiş kartları örneğin 100 kartlık Filtrelenmiş Deste oturumlarına bölebilir, sıralama seçeneklerini ihtiyacına göre karşılaştırabilirsin. 100 kart örnek bir sınırdır; daha hızlı toparlanma garantisi değildir.',
      'Kolay günler gelecekteki aralık dağılımını etkiler; mevcut borcu silmez. Sülük eşiği ayarlanabilir (varsayılan 8); sık unutulan kartları sadeleştirmeyi deneyebilirsin.',
    ],
    links: [
      { label: 'Filtrelenmiş deste rehberi', href: '/yardim/filtrelenmis-deste/' },
      { label: 'Deste seçenekleri ve sınırlar', href: '/yardim/deste-secenekleri/' },
    ],
  },
  {
    number: '03',
    tag: 'Temel – Klinik Dengesi',
    tone: 'teal',
    title: 'Klinik hedefleyip Temel Bilimleri ihmal etmek (veya tam tersi)',
    why:
      'Klinik alan hedeflerken Temel Bilimleri de planına kat. 2026/2 kılavuzunda Klinik ağırlıklı puan, %40 Temel + %60 Klinik standart puanla hesaplanır; netten nihai puana dönüşüm dönemin aday dağılımına bağlıdır.',
    steps: [
      'Temel ve Klinik çalışmalarını Kronometre’de ders bazlı kaydet; Çalışma Takvimi ve analiz ekranından haftalık Temel/Klinik dağılımını kontrol et.',
      `Farmakoloji (${destekPct('Farmakoloji')}), Biyokimya (${destekPct('Biyokimya')}), Mikrobiyoloji (${destekPct('Mikrobiyoloji')}) ve Pediatri (${destekPct('Pediatri')}) için gösterilen çözüm desteği oranları tarihsel AI ön değerlendirmesidir; kişisel net artışını göstermez. Ders sırasını kendi eksiklerine göre seç.`,
      `Anatomi (${destekPct('Anatomi')}), Küçük Stajlar (${destekPct('Küçük Stajlar')}) ve Genel Cerrahi (${destekPct('Genel Cerrahi')}) gibi derslerde kart tekrarının yanına görsel atlas ve klinik vaka sorusu ekle.`,
    ],
    links: [
      { label: 'Puan ağırlıklarını hesapla', href: '/puan-hesapla/' },
      { label: 'Kronometre ve takvim', href: '/yardim/kronometre/' },
    ],
  },
  {
    number: '04',
    tag: 'İntörnlük, Nöbet ve Tükenmişlik',
    tone: 'warm',
    title: 'Nöbet ve ağır staj haftalarında “ya hep ya hiç” kopuşu',
    why:
      'Nöbet, sınav haftası veya hastalık planladığın süreyi azaltabilir. Programına esneklik ve dinlenme payı eklemeyi deneyebilirsin.',
    steps: [
      'Çalışma Planı aracında haftada 5 veya 6 aktif yeni-kart günü seç; nöbet ve dinlenme günlerini yeni kartsız yalnızca tekrar günü olarak ayır.',
      'İstersen Kronometre’de örnek olarak 50 dk çalışma / 10 dk mola blokları dene; süreleri ihtiyacına göre değiştir.',
      'Yoğun günlerde zamanın ve enerjin uygunsa 15–20 dakikalık kısa bir tekrar bloğu deneyebilirsin; süre örnektir. Dinlenme ihtiyacına ve programına göre ara verebilirsin.',
    ],
    links: [
      { label: 'Haftada 5–6 gün planı kur', href: '/calisma-plani/' },
      { label: 'Ayarlar ve hatırlatmalar', href: '/yardim/ayarlar/' },
    ],
  },
  {
    number: '05',
    tag: 'Kaynak Dağınıklığı ve Pasif Okuma',
    tone: 'teal',
    title: 'Kaynak sayısını ve okuma–hatırlama dengesini planlamak',
    why:
      'Aynı ders için çok sayıda kaynak kullanmak her birine ayırabildiğin süreyi azaltabilir. Genel öğrenme araştırmalarında yeniden okuma ve alt çizmenin yararı bağlama bağlıdır; bunlara kendini test etme alıştırmaları eklemeyi deneyebilirsin.',
    steps: [
      `Her branş için tek bir ana konu kaynağı ve tek bir bitirilebilir kart çekirdeği (ör. ${totalCards} kartlık BKA TUS paketi) seç.`,
      `Son 6 TUS verisindeki ${pct(refSummary.overall.konuKapsamiOran)} konu kapsamı ile ${pct(refSummary.overall.destekOran)} çözüm desteği arasındaki farkı hatırla: konuyu görmek yetmez, soru kökünün ölçtüğü ayırt edici bilgiyi aktif çağırmak gerekir.`,
      'Kendi notlarında eksikliğini gördüğün noktaları uzun paragraflar yerine tek bilgi ölçen kısa kartlara dönüştür; yanlış cevapta Zor değil her zaman Tekrar seç.',
    ],
    links: [
      { label: 'Çalışma ekranı ve değerlendirme', href: '/yardim/calisma-ekrani/' },
      { label: 'Kendi kartını ekleme', href: '/yardim/kart-ekleme/' },
    ],
  },
  {
    number: '06',
    tag: 'Deneme Platosu (55–65 Bandı)',
    tone: 'warm',
    title: 'Deneme netlerinin aynı aralıkta takılı kalması',
    why:
      'Deneme sonuçların ilerlemiyorsa yanlışlarının nedenini incelemeyi deneyebilirsin. 55–65 bandı örnek bir aralıktır; adaylar için ölçülmüş ortak bir plato değildir.',
    steps: [
      'Her denemeden sonra yanlış ve boşları 3 sınıfa ayır: (A) Hiç görmediğim bilgi, (B) Çalıştım ama iki şıkta karıştırdığım/unuttuğum bilgi, (C) Soru kökü dikkatsizliği.',
      '(B) grubu için deneyebileceğin bir yöntem: karıştırdığın iki hastalık veya ilacı kıyaslayan tek cümlelik kişisel kartlar yaz ve “deneme-yanlis” etiketiyle topla.',
      'Kartlarım arama ekranında bu etiketi veya en sık hata yaptığın dersin alt destesini filtreleyip 7–10 gün sonra tekrar test et.',
    ],
    links: [
      { label: 'Kartlarım ve arama filtreleri', href: '/yardim/kartlarim-ve-arama/' },
      { label: 'Son 6 TUS referans kanıtları', href: '/referanslar/' },
    ],
  },
  {
    number: '07',
    tag: 'Son 30–60 Gün Paniği',
    tone: 'teal',
    title: 'Sınav yaklaşırken yeni kaynak açmak ve olgun bilgiyi kaybetmek',
    why:
      'Sınav yaklaşırken yeni kaynak eklemek mevcut tekrarlarına ayırabildiğin süreyi azaltabilir. Örneğin son 14–30 günü tekrar ve denemeye ayırmayı planlayabilirsin; bu süre evrensel bir kural değildir.',
    steps: [
      'İlk turu sınavdan en az 14–30 gün önce bitirecek şekilde tampon (buffer) bırak; bu dönemde yeni kart açmayı durdur.',
      'Son 2–3 haftada zamanlamayı bozmadan hedefli tekrar için Filtrelenmiş Deste › Önizleme modunu ve Özel Çalışma seçeneklerini kullan.',
      'Çıkmış son 6–10 TUS sorularını süre tutarak (Kronometre › Deneme oturumu) çöz; sınava son 48 saat kala ağır yeni konu yerine dinlenme ve kısa hafıza tazelemesine geç.',
    ],
    links: [
      { label: 'Tampon günlü planını hesapla', href: '/calisma-plani/' },
      { label: 'Önizleme ve özel çalışma', href: '/yardim/filtrelenmis-deste/' },
    ],
  },
];

export interface WorkflowStep {
  step: string;
  name: string;
  summary: string;
  detail: string;
  href: string;
  linkLabel: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: '01',
    name: 'Sınav tarihine göre gerçekçi tempo ve tampon belirle',
    summary: 'Kart, konu ve soru sürelerini kendi zaman bütçene göre ayır.',
    detail:
      'Sınava kalan güne, seçtiğin derslere ve haftada kaç gün yeni kart açabileceğine göre günlük yeni kart hızını belirle; sınavdan önceki son 14–30 günü yeni kartsız tekrar ve deneme tamponu olarak koru.',
    href: '/calisma-plani/',
    linkLabel: 'FSRS-6 planlayıcıyı aç',
  },
  {
    step: '02',
    name: 'Her gün önce vadesi gelen tekrarları bitir, sonra yeni kart aç',
    summary: 'FSRS-6’yı açarsan varsayılan %90 hedef hatırlamayla başlayabilirsin.',
    detail:
      'Cevabı açmadan önce aklından üret; hatırlamadıysan Zor yerine Tekrar seç. Yoğun günlerde yeni kart açmaya ara verebilirsin; uygulama günlük yeni kart sınırı uygulamaz.',
    href: '/yardim/calisma-ekrani/',
    linkLabel: 'Çalışma ekranı rehberi',
  },
  {
    step: '03',
    name: 'Konu, soru ve deneme süreni Kronometre ile aynı takvimde topla',
    summary: 'Kart dışı emeğini ve Temel/Klinik dengeni ölçülebilir hâle getir.',
    detail:
      'Konu okuma, çıkmış soru çözme ve deneme sürelerini Kronometre’de ders bazlı kaydet; Çalışma Takvimi kart tekrarlarınla oturumlarını çift saymadan bir araya getirir.',
    href: '/yardim/kronometre/',
    linkLabel: 'Kronometre rehberi',
  },
  {
    step: '04',
    name: 'Deneme yanlışlarını etiketli karta çevir ve son ayda filtrele',
    summary: 'Deneme yanlışlarını ayır ve benzer hataların tekrarını izle.',
    detail:
      'Her denemede iki şık arasında kaldığın ayrımları kısa kişisel kartlara dök. Sınav öncesi son haftalarda Filtrelenmiş Deste’nin Önizleme moduyla zamanlamayı bozmadan bu eksikleri tara.',
    href: '/yardim/filtrelenmis-deste/',
    linkLabel: 'Filtrelenmiş deste rehberi',
  },
];

export interface GuideFaq {
  q: string;
  a: string;
}

export const GUIDE_FAQS: GuideFaq[] = [
  {
    q: 'TUS’a çalışmaya nereden ve kaç ay önce başlanmalı?',
    a: `Tek bir standart süre yoktur. Planlayıcıdaki örnek profiller; 12 ayda günde ~${stajyerSim.activePace}–40, 9 ayda haftada ${intornSim.input.studyDaysPerWeek} gün ~${intornSim.activePace}–60 veya 6 ayda günde ~${mezunSim.activePace} yeni kart temposunu karşılaştırır. ${totalCards} kartın ilk tur süresi simülasyon varsayımlarına bağlıdır; bu profiller belirli bir sınıf veya çalışma durumundaki herkes için sürdürülebilirlik kanıtı değildir. Son 14–30 günü tekrar tamponu olarak ayırmak da bir öneridir; konu ve soru çalışması için kendi zaman bütçeni ayrıca değerlendir.`,
  },
  {
    q: 'TUS için günde kaç saat ve kaç kart çalışmak sürdürülebilirdir?',
    a: `${totalCards} kartlık BKA TUS çekirdeği için %${mezunSim.input.retention} FSRS-6 hedef hatırlama simülasyonunda günde ${mezunSim.activePace} yeni kart açıldığında ilk tur ${mezunSim.target.finishDay ?? mezunSim.input.days}. günde tamamlanır; ${mezunSim.input.days} günlük pencerede ortalama ${num(mezunSim.target.avgCards)} kart (~${formatDurationTr(mezunSim.target.avgMinutes)}/gün), 270 günlük pencerede ortalama ${num(sim270_60.target.avgCards)} kart (~${formatDurationTr(sim270_60.target.avgMinutes)}/gün) ve 270. günde ${num(sim270_60.target.endDayCards)} kart (~${formatDurationTr(sim270_60.target.endDayMinutes)}/gün) olur. Bunlar simülasyon varsayımlarıdır; kişisel süre ve öğrenme sonucu ölçümü değildir. Konu, soru ve deneme için gereken süre kişiye göre değişir.`,
  },
  {
    q: 'TUS kaç soru, kaç dakika ve puanı nasıl hesaplanır? Temel Bilimler Klinik puanını nasıl etkiler?',
    a: 'TUS aynı gün iki oturumda toplam 200 sorudan (100 Temel Bilimler · 135 dakika + 100 Klinik Bilimler · 135 dakika, toplam 270 dakika) oluşur ve 4 yanlış 1 doğruyu götürür. ÖSYM katsayılarına göre Temel Tıp Puanı (T) = %60 Temel + %40 Klinik; Klinik Tıp Puanı (K) = %40 Temel + %60 Klinik ağırlığıyla hesaplanır. Bunlar tıp fakültesi mezunlarının standart puan ağırlıklarıdır; ham netlere doğrudan uygulanmaz. Nihai puan dönemin aday dağılımıyla ayrıca dönüştürülür.',
  },
  {
    q: 'TUS’ta %5 puan kesintisi kimlere uygulanır ve net hedefini nasıl değiştirir?',
    a: '2026/2 kılavuzu 1.5’e göre uzmanlık eğitimine devam ederken girilen sınavda; istifayı veya yerleşip başlamamayı takip eden ilk ÖSYM sınavında %5 kesinti uygulanır. Takip eden ilk sınav, adayın yeniden başvurduğu ilk sınav demek değildir. Örneğin 65 kesintisiz puan 61,75 olur; kesinti sonrası 65 hedefi için 65/0,95 ≈ 68,42 kesintisiz puan gerekir. Bunun karşılığı olan net dönemin aday dağılımı olmadan belirlenemez.',
  },
  {
    q: 'FSRS-6 hedef hatırlama oranı TUS için %85 mi, %90 mı, %93 mü olmalı?',
    a: '%90 uygulamanın varsayılanıdır; TUS adayları için kanıtlanmış en iyi oran değildir. Hedef arttıkça model daha sık tekrar planlar; %85 ve %93 seçeneklerini kendi iş yükünle karşılaştırabilirsin. Hedef oran, sınav başarısı veya gerçekleşecek hatırlama garantisi değildir.',
  },
  {
    q: 'Tekrar kartları biriktiğinde (tekrar borcu) desteyi sıfırlamalı mıyım?',
    a: 'Sıfırlama kartların mevcut zamanlama durumunu değiştirir; birikmiş tekrarları yönetmek için gerekli değildir. Bunun yerine kuyruk eriyene kadar yeni kart açmaya ara ver (uygulama günlük yeni kart sınırı uygulamaz), birikmiş kartları Filtrelenmiş Deste ile 100 kartlık bloklara böl, ağır günlerde Kolay günler ayarını kullan ve ayarladığın sülük eşiğine ulaşan kartları kısaltarak sadeleştir.',
  },
  {
    q: '2027 TUS tarihleri neler ve son 30 günde ne yapılmalı?',
    a: `Resmî ÖSYM 2027 sınav takvimine göre ${exam1.name} ${exam1.examDateLabel}’de (başvuru ${exam1.applicationLabel.replace(' 2027', '')}, sonuç ${exam1.resultLabel.replace(' 2027', '')}), ${exam2.name} ise ${exam2.examDateLabel}’de (başvuru ${exam2.applicationLabel.replace(' 2027', '')}, sonuç ${exam2.resultLabel.replace(' 2027', '')}) yapılır. Son 14–30 günde yeni kart açmayı durdurup deneme yanlışlarını, vadesi gelen tekrarları ve Filtrelenmiş Deste Önizleme oturumlarını öne almak denenebilecek bir çalışma yaklaşımıdır.`,
  },
  {
    q: 'TusAnkiM hangi cihazlarda çalışır ve BKA TUS paketi dışa aktarılır mı?',
    a: 'TusAnkiM iPhone için geliştirilmektedir. Web önizlemesini Mac, Windows, iPad veya Android cihazda uyumlu bir tarayıcıyla ücretsiz beta olarak kullanabilirsin; kartların ve çalışma geçmişin cihazın tarayıcı deposunda saklanır. Kişisel .apkg ve .colpkg destelerini içe ve dışa aktarabilirsin; hazır BKA TUS paketi ve ilerlemesi dışa aktarılmaz. Otomatik bulut eşitleme, yayımlanmış bir yerel Android sürümü ve Tercih Simülasyonu şu anda sunulmuyor.',
  },
];

export const OFFICIAL_SOURCES = [
  {
    title: 'ÖSYM — TUS Duyuruları, Kılavuzlar ve Temel Soru Kitapçıkları',
    url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
    note: '2026/2: 1.3 test/süre, 1.4 yabancı dil, 1.5 kesinti, 4.2 standart puan ağırlıkları, 5.5 baraj ve Tablo 1B yaklaşık kapsam. 2027 kılavuzu yayımlandığında yeniden kontrol edilmelidir.',
  },
  {
    title: 'ÖSYM — Resmî Sınav ve Yerleştirme Takvimi',
    url: 'https://www.osym.gov.tr/Sayfa/SinavTakvimi',
    note: 'Güncel TUS başvuru, sınav ve sonuç açıklaması tarihleri',
  },
  {
    title: 'Resmî Gazete — Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği',
    url: 'https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm',
    note: '3 Eylül 2022 tarihli yönetmelik metni; sınav dönemindeki uygulama için ilgili güncel ÖSYM kılavuzu da kontrol edilmelidir.',
  },
  {
    title: 'Dunlosky ve ark. (2013) — Öğrenme tekniklerinin değerlendirmesi',
    url: 'https://doi.org/10.1177/1529100612453266',
    note: 'Genel öğrenme araştırması; belirli TUS puan artışı veya günlük dakika kotası göstermez.',
  },
  {
    title: 'ACM KDD ’22 — A Stochastic Shortest Path Algorithm for Optimizing Spaced Repetition Scheduling',
    url: 'https://dl.acm.org/doi/10.1145/3534678.3539081',
    note: 'Aralıklı tekrar optimizasyonuna ilişkin akademik çalışma; TusAnkiM’in FSRS-6 uygulamasının veya TUS puan etkisinin doğrulaması değildir.',
  },
  {
    title: 'Open Spaced Repetition — FSRS-6 Algoritma Şartnamesi',
    url: 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6',
    note: 'DSR bellek modeli (Difficulty, Stability, Retrievability) ve 21 parametre',
  },
  {
    title: 'Anki Manual — Deck Options & FSRS',
    url: 'https://docs.ankiweb.net/manual/deck-options',
    note: 'Hedef hatırlama, öğrenme adımları ve parametre optimizasyonu dokümantasyonu',
  },
] as const;

export const GUIDE_SEARCH_ENTRIES: WebsiteSearchEntry[] = [
  {
    type: 'Sayfa',
    title: `TUS Çalışma Temposu: 4 Profil & ${totalCards} vs ${megaCards} Kart`,
    sub: 'Stajyer (365g), İntörn (270g), Mezun (180g) ve Son 4 Ay (120g) için FSRS-6 simülasyonu ve mega deste karşılaştırması.',
    url: '/tus-calisma-rehberi/#tempo-ve-profiller',
    terms: `tus çalışma temposu stajyer intörn mezun son 4 ay kaç kart günde kaç saat mega deste ${catalog.totals.cards} ${MEGA_DECK_CARDS} fsrs-6`,
  },
  {
    type: 'Sayfa',
    title: '2027 TUS Tarihleri, Başvuru ve Sonuç Takvimi',
    sub: `${exam1.examDateLabel} (2027/1) ve ${exam2.examDateLabel} (2027/2) ÖSYM sınav, başvuru, sonuç tarihleri ve son 30 gün tamponu.`,
    url: '/tus-calisma-rehberi/#tus-takvimi',
    terms: 'tus ne zaman 2027 tus tarihleri mart ağustos başvuru sonuç takvimi ösym son 30 gün',
  },
  {
    type: 'Sayfa',
    title: 'TUS 11 Branş Soru Dağılımı ve Ders Çalışma Stratejisi',
    sub: '6 Temel ve 5 Klinik branşta soru sayıları, BKA kart hacmi, son 6 TUS çözüm desteği ve ders bazlı çalışma odağı.',
    url: '/tus-calisma-rehberi/#brans-stratejisi',
    terms: 'tus dersleri hangi dersten kaç soru anatomi fizyoloji biyokimya mikrobiyoloji patoloji farmakoloji dahiliye pediatri genel cerrahi kadın doğum küçük stajlar',
  },
  {
    type: 'Sayfa',
    title: 'TUS Puan Ağırlıkları, 45 Barajı, YDS ve %5 Kesinti',
    sub: 'Temel (%60/%40) ve Klinik (%40/%60) ağırlıkları, 4 yanlış 1 doğru, YDS/TIPDİL 50 şartı ve %5 kesinti etkisi.',
    url: '/tus-calisma-rehberi/#puan-ve-mevzuat',
    terms: 'tus puan hesaplama %5 kesinti baraj 45 yds tipdil temel klinik ağırlık net',
  },
  {
    type: 'Sayfa',
    title: 'TUS’ta FSRS-6 Aralıklı Tekrar ve Günlük Çalışma Rutini',
    sub: 'Öğrenme araştırmalarının kapsamı, FSRS-6 DSR modeli, %85/%90/%93 hedef hatırlama ve Kronometre iş akışı.',
    url: '/tus-calisma-rehberi/#fsrs-ve-hacim',
    terms: 'aralıklı tekrar fsrs-6 sm-2 hedef hatırlama aktif hatırlama active recall kronometre çalışma programı rutin',
  },
  {
    type: 'Sayfa',
    title: 'TUS Çalışması için 7 Başlık ve Örnek Öneriler',
    sub: 'Okuduğunu unutma, tekrar yığılması (kart birikmesi), Temel/Klinik dengesi, nöbet/intörnlük, deneme platosu ve son ay paniği.',
    url: '/tus-calisma-rehberi/#zorluklar',
    terms: 'tus zorluklar unutma tekrar yığılması kart birikmesi tekrar borcu nöbet intörnlük tükenmişlik deneme platosu 55 65 puan son ay panik kaynak dağınıklığı leech',
  },
];

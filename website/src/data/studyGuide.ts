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
  title: 'TUS Çalışma Rehberi 2027: Plan ve FSRS-6 | TusAnkim',
  description:
    '2027 TUS çalışma rehberi: sınav tarihleri, hazırlık süresine göre günlük kart sayısı, 11 dersin ağırlığı, puan hesabı ve sık takılınan 7 durum.',
  kicker: 'TUS çalışma rehberi · 2027',
  h1: 'TUS’a nasıl çalışılır? 2027 çalışma rehberi',
  lead:
    'Günlük çalışma temposu sınava kalan gün sayısına göre belirlenmektedir. Her gün önce kart tekrarları bitirilmeli, kalan zaman konuya, soruya ve denemeye ayrılmalıdır. Bu sayfada bunun için gereken tarihler, sayılar ve kurallar yer almaktadır.',
} as const;

export interface GuideTocItem {
  id: string;
  label: string;
}

export const GUIDE_TOC: GuideTocItem[] = [
  { id: 'hizli-ozet', label: 'Kısa cevap' },
  { id: 'tus-takvimi', label: '2027 takvimi' },
  { id: 'tempo-ve-profiller', label: 'Günlük tempo' },
  { id: 'brans-stratejisi', label: 'Dersler' },
  { id: 'puan-ve-mevzuat', label: 'Puan ve kurallar' },
  { id: 'fsrs-ve-hacim', label: 'Günlük düzen' },
  { id: 'kartlari-dene', label: 'Kartları dene' },
  { id: 'zorluklar', label: 'Takıldığında' },
  { id: 'rehber-sss', label: 'Sık sorulanlar' },
  { id: 'kaynaklar', label: 'Kaynaklar' },
];

export interface BranchStudyNote {
  /** Matches `references-summary.json` `bySubject[].ders` exactly. */
  ders: string;
  /** Matches `catalog.json` `courses[].id` exactly. */
  catalogId: string;
  group: 'Temel' | 'Klinik';
  /** Concise study guidance grounded in exam format & catalog coverage. */
  focus: string;
  priorityTag: 'Kart ağırlıklı' | 'Kart ve soru dengeli' | 'Atlas ve vaka da gerekir';
}

export const BRANCH_STUDY_NOTES: BranchStudyNote[] = [
  {
    ders: 'Anatomi',
    catalogId: 'bka-anatomi',
    group: 'Temel',
    priorityTag: 'Atlas ve vaka da gerekir',
    focus: 'Baş-boyun, nöroanatomi ve komşuluk konularında kartlar görsel atlasla birlikte çalışılmalıdır.',
  },
  {
    ders: 'Fizyoloji-Histoloji-Embriyoloji',
    catalogId: 'bka-fhe',
    group: 'Temel',
    priorityTag: 'Kart ve soru dengeli',
    focus: 'Hücre ve doku histolojisi ile temel fizyoloji mekanizmaları, Dahiliye ve Farmakoloji konularıyla ilişkilendirilerek çalışılmalıdır.',
  },
  {
    ders: 'Biyokimya',
    catalogId: 'bka-biyokimya',
    group: 'Temel',
    priorityTag: 'Kart ağırlıklı',
    focus: 'Enzim eksiklikleri, hız kısıtlayıcı basamaklar ve vitamin-kofaktör ilişkileri kısa kartlarla düzenli olarak tekrar edilmelidir.',
  },
  {
    ders: 'Mikrobiyoloji',
    catalogId: 'bka-mikrobiyoloji',
    group: 'Temel',
    priorityTag: 'Kart ağırlıklı',
    focus: 'Bakteriyoloji ve virolojideki etken, virülans faktörü, tanı yöntemi ve ilk tercih tedavi eşleştirmeleri her gün küçük bloklar hâlinde tekrar edilmelidir.',
  },
  {
    ders: 'Patoloji',
    catalogId: 'bka-patoloji',
    group: 'Temel',
    priorityTag: 'Kart ve soru dengeli',
    focus: 'Genel patoloji ve sistem morfolojisindeki ayırt edici histopatolojik bulgular, klinik tabloyla birlikte çalışılmalıdır.',
  },
  {
    ders: 'Farmakoloji',
    catalogId: 'bka-farmakoloji',
    group: 'Temel',
    priorityTag: 'Kart ağırlıklı',
    focus: 'Etki mekanizması, önemli yan etkiler ve kontrendikasyonlar çalışılmalıdır; Farmakoloji, son 6 TUS’ta kartların çözüm desteği oranının en yüksek olduğu derslerden biridir.',
  },
  {
    ders: 'Dahiliye',
    catalogId: 'bka-dahiliye',
    group: 'Klinik',
    priorityTag: 'Kart ve soru dengeli',
    focus: 'Hematoloji, kardiyoloji ve endokrinolojideki tanı kriterleri ile ilk basamak yaklaşım kartlarla çalışılmalı, ardından çıkmış vaka soruları çözülmelidir.',
  },
  {
    ders: 'Pediatri',
    catalogId: 'bka-pediatri',
    group: 'Klinik',
    priorityTag: 'Kart ağırlıklı',
    focus: 'Yenidoğan, aşı takvimi, döküntülü hastalıklar ve metabolik hastalıklar çalışılmalıdır; Klinik testte soru sayısı en yüksek derslerden biri olduğu için Pediatriye erken başlanmalıdır.',
  },
  {
    ders: 'Genel Cerrahi',
    catalogId: 'bka-genel-cerrahi',
    group: 'Klinik',
    priorityTag: 'Atlas ve vaka da gerekir',
    focus: 'Kart tekrarına ek olarak cerrahi algoritmalar, travma ve gastrointestinal sistem konularında vaka soruları çözülmelidir.',
  },
  {
    ders: 'Kadın Doğum',
    catalogId: 'bka-kadin-dogum',
    group: 'Klinik',
    priorityTag: 'Kart ve soru dengeli',
    focus: 'Obstetri, jinekolojik onkolojide evreleme ve gebelikteki acil durumların yönetimi çalışılmalıdır. Soru sayısı az olduğu için kartlara çıkmış vaka soruları eklenmelidir.',
  },
  {
    ders: 'Küçük Stajlar',
    catalogId: 'bka-kucuk-stajlar',
    group: 'Klinik',
    priorityTag: 'Atlas ve vaka da gerekir',
    focus: 'Nöroloji, göz, dermatoloji, KBB ve psikiyatri gibi birçok küçük daldan gelen ders, son haftaya bırakılmadan küçük parçalar hâlinde tekrar edilmelidir.',
  },
];

export interface StruggleItem {
  title: string;
  why: string;
  steps: string[];
}

export const TUS_STRUGGLES: StruggleItem[] = [
  {
    title: 'Unutulan bilgi ve 11 dersin aynı anda akılda tutulması',
    why:
      'Fakültedeki komite sınavları 2–4 haftalık konuyu ölçmektedir; TUS ise 6 Temel ve 5 Klinik dersin ayrıntılarını aynı gün 200 soruyla ölçmektedir. Konu kitaplarının baştan sona yeniden okunması aylar sürdüğü için ilk çalışılan ders sınav ayına kadar büyük ölçüde unutulabilmektedir.',
    steps: [
      'Bir konunun okunduğu gün o konunun alt destesindeki boşluk doldurma kartları açılmalı ve cevap görülmeden hatırlanmaya çalışılmalıdır.',
      'Kartların ne zaman gösterileceğini FSRS-6 belirler; tekrar aralığı kartın zorluğuna ve verilen cevaplara göre dakikalardan aylara kadar uzamaktadır.',
      'İlerleme yalnızca okunan sayfa sayısıyla ölçülmemeli, İstatistikler ekranındaki Genç (aralığı 21 günden kısa) ve Olgun (aralığı 21 gün ve üzeri) kartların hatırlama oranı da izlenmelidir.',
    ],
  },
  {
    title: 'Tekrar birikmesi ve günde 800–1.000 kartı aşan yük',
    why:
      `Günde 100’den fazla yeni kart açıldığında, ${megaCards} ve daha fazla kart içeren büyük destelerle çalışıldığında, hedef hatırlama %95’in üzerine çekildiğinde ya da tekrarlar birkaç gün üst üste atlandığında vadesi gelen kart sayısı hızla artmaktadır. Bir noktadan sonra vadesi gelen kartlar aynı gün içinde bitirilememektedir.`,
    steps: [
      'Kuyruk normale dönene kadar günlük yeni kart sınırı 0 yapılmalı ve yalnızca vadesi gelen tekrarlar bitirilmelidir.',
      'Hedef hatırlama %88–%90 aralığında tutulmalıdır; yoğun staj ve nöbet haftalarında %85’e indirilebilir.',
      'Birikmiş kartlar Filtrelenmiş Deste ile 100 kartlık oturumlara bölünmelidir; sıralama ölçütü olarak Hatırlanabilirlik (azalan) ya da Göreceli gecikme seçilebilir.',
      'Ağır günler için Deste Seçenekleri › Kolay günler ayarında Azaltılmış ya da Yok seçilebilir. 8 ve daha fazla kez unutulan kartlar (sülük kartlar) kısaltılmalı ya da ikiye bölünmelidir.',
    ],
  },
  {
    title: 'Temel ve Klinik Bilimler dengesi',
    why:
      'Klinik branş hedefleyen adaylar zamanın büyük bölümünü Dahiliye, Pediatri ve Genel Cerrahiye ayırıp Temel dersleri sona bırakabilmektedir. Oysa 2026-TUS 2. dönem başvuru kılavuzuna göre Klinik Tıp puanı 0,4 Temel + 0,6 Klinik ağırlıkla hesaplandığı için düşük Temel neti Klinik puanı da düşürmektedir.',
    steps: [
      'Temel ve Klinik çalışmalar Kronometre’de ders ders kaydedilmeli, haftalık Temel/Klinik dağılımı Çalışma Takvimi ve Çalışma Analiziniz ekranlarında izlenmelidir.',
      'İlk tura son 6 TUS’ta çözüm desteği yüksek olan Farmakoloji, Biyokimya, Mikrobiyoloji ve Pediatri ile başlanabilir.',
      'Çözüm desteği daha düşük olan Anatomi, Küçük Stajlar ve Genel Cerrahi gibi derslerde kart tekrarına görsel atlas ve klinik vaka soruları eklenmelidir.',
    ],
  },
  {
    title: 'Nöbet ve ağır staj haftalarında aksayan program',
    why:
      'Haftanın 7 gününe aynı yüksek hedefi koyan bir program nöbet, sınav haftası ya da hastalık gibi ilk aksamada bozulabilmektedir. Tek bir günün aksaması da çoğu zaman haftanın geri kalanının bırakılmasıyla sonuçlanmaktadır.',
    steps: [
      'Çalışma Planı aracında haftada 5 ya da 6 gün yeni kart açılacak şekilde plan kurulmalı, nöbet ve dinlenme günlerinde yalnızca tekrar yapılmalıdır.',
      'Kronometre’deki 50 dakika çalışma ve 10 dakika mola hatırlatıcısı kullanılabilir; günlük çalışma süresi için ayrıca bir üst sınır belirlenmelidir.',
      'Nöbet ertesinde konu okumaya zorlanmak yerine 15–20 dakikada vadesi gelen kartlar bitirilmeli, ertesi gün kalınan yerden devam edilmelidir.',
    ],
  },
  {
    title: 'Kaynak dağınıklığı ve altı çizilen metin',
    why:
      'Aynı ders için farklı kitaplar, PDF özetleri, video notları ve 25.000’den fazla kart içeren paylaşılan desteler birlikte yürütüldüğünde bunlardan hiçbirinin bitirilmesi güçleşmektedir. Öğrenme tekniklerini karşılaştıran bir derlemede altını çizme ve yeniden okuma, düşük yararlı teknikler arasında sayılmıştır.',
    steps: [
      `Her ders için tek bir ana konu kaynağı ve bitirilebilecek tek bir kart destesi seçilmelidir (örneğin ${totalCards} kartlık BKA TUS paketi).`,
      `Son 6 TUS analizinde konu kapsamı ${pct(refSummary.overall.konuKapsamiOran)}, çözüm desteği ise ${pct(refSummary.overall.destekOran)} olarak ölçülmüştür. Aradaki fark, kartlarda konusu bulunan her soruda sorunun sorduğu ayırt edici bilginin bulunmadığını göstermektedir.`,
      'Notlarda eksik görülen yerler, uzun paragraflar yerine tek bilgi soran kısa kartlara çevrilmelidir.',
    ],
  },
  {
    title: 'Yerinde sayan deneme netleri',
    why:
      'Haftada çözülen soru sayısı artırılırken yanlışların nedeni incelenmediğinde, aynı iki şık arasında kalınan klinik ayrımlar düzeltilmez ve netler aynı aralıkta kalabilmektedir.',
    steps: [
      'Her denemeden sonra yanlış ve boş bırakılan sorular, deneme analizi bölümündeki üç gruba (bilgi eksiği, iki şıkta kalma, dikkat ve süre) ayrılmalıdır.',
      'Karıştırılan iki hastalığı ya da ilacı karşılaştıran tek cümlelik kartlar yazılmalı ve “deneme-yanlis” etiketiyle toplanmalıdır.',
      'Bu etiket ya da en çok hata yapılan dersin alt destesi Kartlarım ekranında filtrelenmeli ve kartlar 7–10 gün sonra yeniden sınanmalıdır.',
    ],
  },
  {
    title: 'Son ayda açılan yeni kaynak ve yeni kartlar',
    why:
      'Son ayda artan kaygı yeni özet kitapçıklara ya da yüzlerce yeni karta yönelmeye yol açabilmektedir. Son 3–4 haftada açılan kartların tekrar aralıkları sınava kadar uzayamaz; yeni kartların yükü nedeniyle mevcut tekrarlar da aksamaktadır.',
    steps: [
      'İlk turun bitişi ile sınav arasında yeni kart açılmayan, yalnızca tekrar yapılan bir tampon dönem bırakılmalıdır.',
      'Son 2–3 haftada tekrar takvimini bozmadan hedefli çalışmak için Filtrelenmiş Deste’nin Önizleme modu ve Özel Çalışma seçenekleri kullanılabilir.',
      'Son TUS’lardan yayımlanmış sorular süre tutularak çözülmelidir (Kronometre › Deneme Sınavı). Sınavdan önceki son 48 saatte ağır yeni bir konuya başlanmamalıdır.',
    ],
  },
];

export interface WorkflowStep {
  step: string;
  name: string;
  summary: string;
  detail: string;
  href: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: '01',
    name: 'Sınav tarihine göre tempo ve tampon süresi',
    summary: 'Kart tekrarına günde 60–125 dakika ayrılır; kalan çalışma süresi konuya ve soruya bırakılmaktadır.',
    detail:
      'Günlük yeni kart sayısı sınava kalan gün sayısına, çalışılacak derslere ve haftada kaç gün yeni kart açılabileceğine göre seçilmelidir. Sınavdan önceki son 14–30 gün yeni kart açılmadan tekrara ve denemeye ayrılmalıdır.',
    href: '/calisma-plani/',
  },
  {
    step: '02',
    name: 'Önce vadesi gelen tekrarlar, sonra yeni kartlar',
    summary: 'Tekrar zamanlaması %90 hedef hatırlamayla FSRS-6’ya bırakılmaktadır.',
    detail:
      'Cevap açılmadan önce akılda söylenmeli, hatırlanamayan kartta Zor yerine Tekrar düğmesine basılmalıdır. Nöbet ya da yoğun staj günlerinde yeni kart sayısı 0 yapılarak yalnızca vadesi gelen tekrarlar bitirilebilir.',
    href: '/yardim/calisma-ekrani/',
  },
  {
    step: '03',
    name: 'Konu, soru ve deneme süreleri için ortak Kronometre takvimi',
    summary: 'Kart dışındaki çalışmalar ve Temel/Klinik dengesi aynı yerde görülmektedir.',
    detail:
      'Konu okuma, çıkmış soru ve deneme süreleri Kronometre’de ders ders kaydedildiğinde Çalışma Takvimi bu oturumları kart tekrarlarıyla birlikte, aynı süreyi iki kez saymadan göstermektedir.',
    href: '/yardim/kronometre/',
  },
  {
    step: '04',
    name: 'Deneme yanlışlarından etiketli kartlar',
    summary: 'Deneme netleri yerinde sayıyorsa önce yanlışların kapatılması gerekmektedir.',
    detail:
      'Her denemede iki şık arasında kalınan ayrımlar kısa kartlara yazılmalıdır. Sınavdan önceki son haftalarda bu kartlar Filtrelenmiş Deste’nin Önizleme moduyla taranabilir; Önizleme modu mevcut tekrar takvimini değiştirmemektedir.',
    href: '/yardim/filtrelenmis-deste/',
  },
];

export interface GuideFaq {
  q: string;
  a: string;
}

export const GUIDE_FAQS: GuideFaq[] = [
  {
    q: 'TUS’a kaç ay önce ve nereden başlanmalıdır?',
    a: `Herkes için geçerli tek bir süre bulunmamaktadır; hazırlığın ilk tur ve sınav öncesindeki yalnızca tekrar dönemi olmak üzere ikiye bölünmesi önerilmektedir. FSRS-6 simülasyonuna göre ${totalCards} kartlık BKA TUS paketi 4. ve 5. sınıf stajyerlerde 12 ayda günde yaklaşık ${stajyerSim.activePace}–40 yeni kartla bitirilebilmektedir. Aynı paket intörnlükte 9 ayda haftada ${intornSim.input.studyDaysPerWeek} gün yaklaşık ${intornSim.activePace}–60 yeni kartla, tam zamanlı çalışan mezunlarda ise 6 ayda günde yaklaşık ${mezunSim.activePace} yeni kartla bitirilebilmektedir.`,
  },
  {
    q: 'TUS için günde kaç saat ve kaç kart çalışılmalıdır?',
    a: `Kart tekrarına günde 60–125 dakika ayrılması, kalan sürenin konu okuma, soru bankası ve deneme analizine bırakılması önerilmektedir. %${mezunSim.input.retention} hedef hatırlamayla yapılan FSRS-6 simülasyonunda ${totalCards} kartlık BKA TUS paketinde günde ${mezunSim.activePace} yeni kart açıldığında ilk tur ${mezunSim.target.finishDay ?? mezunSim.input.days}. günde bitmektedir. ${mezunSim.input.days} günlük planda günlük ortalama ${num(mezunSim.target.avgCards)} kart (~${formatDurationTr(mezunSim.target.avgMinutes)}/gün) çalışılmaktadır. 270 günlük planda ortalama ${num(sim270_60.target.avgCards)} kart (~${formatDurationTr(sim270_60.target.avgMinutes)}/gün), 270. günde ise ${num(sim270_60.target.endDayCards)} kart (~${formatDurationTr(sim270_60.target.endDayMinutes)}/gün) çalışılmaktadır.`,
  },
  {
    q: 'TUS kaç soru ve kaç dakikadır, puan nasıl hesaplanır?',
    a: '2026-TUS 2. dönem başvuru kılavuzuna göre TUS aynı gün iki oturumda yapılmaktadır; 100 soruluk Temel Tıp Bilimleri Testi ve 100 soruluk Klinik Tıp Bilimleri Testi için ayrı ayrı 135 dakika verilmektedir. Ham puan, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunmaktadır. Standart puanlar üzerinden Klinik Tıp puanı (K) 0,4 Temel + 0,6 Klinik, Temel Tıp puanı (T) ise 0,6 Temel + 0,4 Klinik ağırlıkla hesaplanmaktadır. Bu nedenle Klinik branş hedefleyen adayın puanının %40’ı Temel testten gelmektedir.',
  },
  {
    q: 'TUS’ta %5 puan kesintisi kimlere uygulanır ve net hedefini nasıl değiştirir?',
    a: 'Uzmanlık eğitimine devam ederken sınava girenlerde, girilen her sınavda puandan %5 düşülmektedir (× 0,95). Eğitimdeyken istifa edenlerde ve bir programa yerleştiği hâlde eğitime başlamayanlarda kesinti, ÖSYM’nin yaptığı takip eden ilk sınavda uygulanmaktadır. Dayanağı Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği md. 13/3 ve oranı %2’den %5’e çıkaran 16 Mayıs 2024 değişikliğidir. Kesinti yokken 65 Klinik puanı yaklaşık 130 net etmekte, %5 kesintiyle aynı 65 puan için yaklaşık 68,4 ham puan (~143 net) gerekmektedir. Kesin kurallar için sınava girilecek dönemin ÖSYM kılavuzuna bakılmalıdır.',
  },
  {
    q: 'FSRS-6’da hedef hatırlama oranı TUS için kaç olmalıdır?',
    a: 'Varsayılan değer %90’dır (0,90) ve Anki kılavuzuna göre bu değer hatırlama ile iş yükü arasında iyi bir denge kurmaktadır. Aynı kılavuza göre %90’ın üzerinde iş yükü çok hızlı artar; %97’nin üzerinde ise karşılanamayacak düzeye çıkabilmektedir. Daha düşük bir hedef (örneğin %85) günlük tekrar sayısını azaltır, buna karşılık unutulan kart oranını artırmaktadır.',
  },
  {
    q: 'Tekrar kartları biriktiğinde (tekrar borcu) deste sıfırlanmalı mıdır?',
    a: 'Hayır, sıfırlama kartları yeni kart durumuna döndürdüğü için olgun kartların uzamış tekrar aralıkları kaybolmaktadır. Bunun yerine kuyruk eriyene kadar yeni kart sayısı 0 yapılmalı, birikmiş kartlar Filtrelenmiş Deste ile 100 kartlık bloklara bölünmeli ve ağır günlerde Kolay günler ayarı kullanılmalıdır.',
  },
  {
    q: '2027 TUS ne zaman yapılacaktır, son 30 günde ne yapılmalıdır?',
    a: `2027 yılı sınav takvimine göre ${exam1.name} ${exam1.examDateLabel}’de (başvuru ${exam1.applicationLabel.replace(' 2027', '')}, sonuç ${exam1.resultLabel.replace(' 2027', '')}), ${exam2.name} ise ${exam2.examDateLabel}’de (başvuru ${exam2.applicationLabel.replace(' 2027', '')}, sonuç ${exam2.resultLabel.replace(' 2027', '')}) yapılacaktır. Son 30 günde yeni kart açılmamalı, deneme yanlışlarına, vadesi gelen tekrarlara ve Filtrelenmiş Deste Önizleme oturumlarına öncelik verilmelidir.`,
  },
  {
    q: 'TusAnkim hangi cihazlarda çalışır ve BKA TUS paketi dışa aktarılabilir mi?',
    a: 'TusAnkim’in iPhone uygulaması geliştirilmektedir. Şu anda tarayıcıda (Mac, Windows, iPad, Android) çalışmakta; kartlar ve çalışma geçmişi cihazda saklanmaktadır. Kullanıcının kendi .apkg ve .colpkg desteleri içe ve dışa aktarılabilmekte, ancak hazır BKA TUS paketi ve ilerlemesi dışa aktarılamamaktadır. Cihazlar arası eşitleme ve Android uygulaması henüz bulunmamaktadır.',
  },
];

export const OFFICIAL_SOURCES = [
  {
    title: 'ÖSYM — TUS Duyuruları, Kılavuzlar ve Temel Soru Kitapçıkları',
    url: 'https://www.osym.gov.tr/SinavGrubu/Index/6',
    note: 'Sınav yapısı, 45 barajı, yabancı dil koşulu, kılavuzlar ve yayımlanan soru kitapçıkları',
  },
  {
    title: 'ÖSYM — 2026-TUS 2. Dönem Başvuru Kılavuzu (3 Temmuz 2026)',
    url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
    note: 'Oturumlar ve süreler (1.3), yabancı dil şartı (1.4), %5 kesinti (1.5), puan hesabı ve ağırlıklar (4.2)',
  },
  {
    title: 'ÖSYM — Resmî Sınav ve Yerleştirme Takvimi',
    url: 'https://www.osym.gov.tr/Sayfa/SinavTakvimi',
    note: 'Güncel TUS başvuru, sınav ve sonuç açıklaması tarihleri',
  },
  {
    title: 'Resmî Gazete — Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği',
    url: 'https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm',
    note: 'Puan kesintisi (%5) ve yerleştirme hükümleri',
  },
  {
    title: 'Roediger ve Karpicke (2006), Psychological Science — Test-Enhanced Learning',
    url: 'https://doi.org/10.1111/j.1467-9280.2006.01693.x',
    note: 'Kendini sınamanın yeniden okumaya göre daha kalıcı öğrenmeyle ilişkisi',
  },
  {
    title: 'Cepeda ve ark. (2006), Psychological Bulletin — Distributed Practice',
    url: 'https://doi.org/10.1037/0033-2909.132.3.354',
    note: 'Aralıklı tekrar üzerine çalışmaların derlemesi',
  },
  {
    title: 'Psychological Science in the Public Interest (2013) — Improving Students’ Learning With Effective Learning Techniques',
    url: 'https://doi.org/10.1177/1529100612453266',
    note: 'Yeniden okuma, altını çizme, kendini sınama ve aralıklı çalışma tekniklerinin karşılaştırıldığı derleme',
  },
  {
    title: 'ACM KDD ’22 — A Stochastic Shortest Path Algorithm for Optimizing Spaced Repetition Scheduling',
    url: 'https://dl.acm.org/doi/10.1145/3534678.3539081',
    note: 'FSRS algoritmasının dayandığı akademik makale',
  },
  {
    title: 'Open Spaced Repetition — FSRS-6 Algoritma Şartnamesi',
    url: 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm',
    note: 'Algoritmanın izlediği üç değer (zorluk, kararlılık, hatırlanabilirlik) ve 21 parametre',
  },
  {
    title: 'Anki Manual — Deck Options & FSRS',
    url: 'https://docs.ankiweb.net/manual/deck-options',
    note: 'Hedef hatırlama, öğrenme adımları ve parametre optimizasyonu belgeleri',
  },
] as const;

export const GUIDE_SEARCH_ENTRIES: WebsiteSearchEntry[] = [
  {
    type: 'Sayfa',
    title: `TUS çalışma temposu: 4 profil, ${totalCards} ve ${megaCards} kart`,
    sub: 'Stajyer (365 gün), intörn (270 gün), mezun (180 gün) ve son 4 ay (120 gün) için FSRS-6 simülasyonu ve mega deste karşılaştırması.',
    url: '/tus-calisma-rehberi/#tempo-ve-profiller',
    terms: `tus çalışma temposu stajyer intörn mezun son 4 ay kaç kart günde kaç saat mega deste ${catalog.totals.cards} ${MEGA_DECK_CARDS} fsrs-6`,
  },
  {
    type: 'Sayfa',
    title: '2027 TUS tarihleri, başvuru ve sonuç takvimi',
    sub: `${exam1.examDateLabel} (2027/1) ve ${exam2.examDateLabel} (2027/2) sınav, başvuru ve sonuç tarihleri ile son 30 günün planı.`,
    url: '/tus-calisma-rehberi/#tus-takvimi',
    terms: 'tus ne zaman 2027 tus tarihleri mart ağustos başvuru sonuç takvimi ösym son 30 gün',
  },
  {
    type: 'Sayfa',
    title: 'TUS’ta 11 dersin soru dağılımı ve neye odaklanmalı',
    sub: '6 Temel ve 5 Klinik derste son 6 TUS’taki ortalama soru sayısı, BKA kart sayısı, çözüm desteği ve her dersin çalışma odağı.',
    url: '/tus-calisma-rehberi/#brans-stratejisi',
    terms: 'tus dersleri hangi dersten kaç soru anatomi fizyoloji biyokimya mikrobiyoloji patoloji farmakoloji dahiliye pediatri genel cerrahi kadın doğum küçük stajlar',
  },
  {
    type: 'Sayfa',
    title: 'TUS puan ağırlıkları, 45 barajı, YDS ve %5 kesinti',
    sub: 'Klinik (%40/%60) ve Temel (%60/%40) ağırlıkları, 4 yanlış 1 doğru, YDS/TIPDİL 50 şartı ve %5 kesinti etkisi.',
    url: '/tus-calisma-rehberi/#puan-ve-mevzuat',
    terms: 'tus puan hesaplama %5 kesinti baraj 45 yds tipdil temel klinik ağırlık net',
  },
  {
    type: 'Sayfa',
    title: 'TUS’ta günlük çalışma düzeni, FSRS-6 ve deneme analizi',
    sub: '4 adımlık günlük düzen, deneme analizi, aktif hatırlama, FSRS-6 ve %85/%90/%93 hedef hatırlama.',
    url: '/tus-calisma-rehberi/#fsrs-ve-hacim',
    terms: 'aralıklı tekrar fsrs-6 sm-2 hedef hatırlama aktif hatırlama active recall kronometre çalışma programı rutin',
  },
  {
    type: 'Sayfa',
    title: 'TUS çalışırken sık takılınan 7 durum ve ne yapmalı',
    sub: 'Okunan bilginin unutulması, biriken tekrarlar, Temel/Klinik dengesi, nöbet haftaları, yerinde sayan deneme netleri ve son ay.',
    url: '/tus-calisma-rehberi/#zorluklar',
    terms: 'tus zorluklar unutma tekrar yığılması kart birikmesi tekrar borcu nöbet intörnlük tükenmişlik deneme platosu 55 65 puan son ay panik kaynak dağınıklığı leech',
  },
];

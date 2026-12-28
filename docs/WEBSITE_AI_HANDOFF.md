# TusAnkim Web Sitesi — AI Ajanları İçin Teknik Devir ve Mimari Rehberi

> **Amaç:** Bu doküman, `website/` dizinindeki TusAnkim tanıtım ve ürün web sitesinde **neyin, neden ve nasıl** yapıldığını başka yapay zekâ ajanlarının (Claude, Codex, Gemini, Antigravity vb.) ve geliştiricilerin tek seferde anlayıp kırmadan geliştirebilmesi için hazırlanmıştır.
>
> **Kısa sözleşme:** `website/AGENTS.md` · **İçerik & kanıt sözleşmesi:** `docs/WEBSITE_CONTENT_RULES.md` · **Kök uygulama sözleşmesi:** `AGENTS.md`

## 27 Aralık 2026 — Ürün sahibinin ekran kaydındaki revizeler

- Üst menü imleçle açılır. Site başlığı hep durur. Yalnızca bölüm menüsü olan sayfalarda, menü başlığa değdiği anda onu
  yukarı iter; yukarı kaydırılınca başlık 320 ms'de yumuşakça geri gelir, yarım kalmaz (`scripts/siteChrome.ts`). Uzun sayfaların tek bölüm menüsü `SectionNav.astro`'dur; sayfa kendi bağlantı
  listesini çizmez. Ekmek kırıntıları görünür sayfadan kalktı, yalnızca `BreadcrumbList` şeması kaldı.
- Ana sayfa: plan asistanı `/calisma-plani/` sayfasına taşındı (`planner/PlanAssistant.astro`, `scripts/planAssistant.ts`,
  `styles/plan-assistant.css`). Geri sayım, rehberle ortak `ExamCountdown.astro` bileşenidir: ana sayfada koyu, başka her
  yerde `plain` (beyaz zemin); ana sayfada altında bağlantı satırı yoktur. Slayt geçişi imleçle durmaz; slayta
  tıklanınca donar ve çubukların sağında küçük bir oynat işareti belirir; sürünce işaret duraklata döner, 2 sn sonra solar. Üst şerit slaytın rengine 500 ms'de geçer;
  kart denemesinde 5 şıklı sorular ve uygulamanın bitiş ekranı vardır.
- Fotoğraflar: slaytlar 960/1920/2880 px, fiyat kartları 800/1600 px. Ekranlar boş sahnelere 3.840 px'te yerleştirilir;
  yeni bir ekran görüntüsü dizüstü için dar pencereyle (800–1000 px) alınır ki yazısı okunsun. Bütün fiyat fotoğrafları
  sayfayla yüklenir.
- `/puan-hesapla/`: deneme kaydı ve `/tus-takvimi.ics` kaldırıldı. Girilen puan, dal listesinde açık yeşil bir satırdır; liste
  yukarı ve aşağı yerinde açılır. Listede pointer ile seçim yapılınca odak halkası kalkar (`siteChrome.ts`).
- `/tus-taban-puanlari-ve-kontenjan/`: tablo sonuna gelindiğinde kaydırma sayfada sürer; dışa aktarma süzgeçlerin yanındadır;
  dal karşılaştırmasında sayı sınırı yoktur; tercih robotu notu kalktı.
- `/tus-calisma-rehberi/`: 11 dersin soru sayısı tablosu ve altındaki açıklamalar kalır (sahip kaldırılmasını geri aldı).
- Anki'den aktarma penceresi görseli olmayan adımları da gösterir (`AnkiImportSteps.astro`).
- `/yardim/`, `/sss/`, `/rehber/`: tek arama kutusu (`HelpSearch.astro`) ve bölüm menüsü. TUS Yazıları, Destek menüsünde de
  yer alır (`repeated`, `data/pages.ts`).
- "Bağımsız bir projedir" cümlesi yalnızca alt bilgidedir. Kartların telif hakkı alt bilgide ve `/kullanim-kosullari/#kart-telif`
  bölümünde açıkça yazılıdır. Analizin kart paketi tarihi `/tus-cikmis-sorular-ve-analiz/` tablosunun altındadır.

## 26 Aralık 2026 — Uygulamayla ortak düğme ve hareket dili

- Basma hareketi tek yerdedir: `src/styles/motion.css`. Yüzü olan düğme (dolgulu ya da çerçeveli) %97'ye iner ve
  %85'e solar; yüzü olmayan (satır, metin, simge, bağlantı) yalnızca %60'a solar. Sayılar uygulamanın
  `lib/motion.ts` dosyasından `Layout.astro` ile gelir. Yeni bir yüz, dosyadaki iki listeye birlikte eklenir;
  bileşen kendi `:active` kuralını yazmaz.
- Düğmeler: `button-primary`, `button-secondary`, koyu zeminde `button-on-dark` ve `button-on-dark-outline`, küçük boy
  için `button-compact`. Birkaç görünümden biri seçiliyorsa `.segmented` (uygulamadaki `SegmentedControl`).
- Ana düğme uygulamanın yeşili (`#0e7469`) ve 12 px köşesidir (`--action`, `--action-hover`, `--action-radius`); açılış ve
  fiyat düğmeleri de aynı köşeyi kullanır. 23 Kasım'daki koyu düğme ve 8 px köşe kararı kalktı (ürün sahibi, 26 Aralık 2026).
- Düğmesinden açılan menü `data-menu-motion` alır: %95'ten 200 ms'de büyür, 160 ms'de kapanır. Yalnızca `hidden`
  özniteliğiyle açılıp kapanır.
- `:hover` kuralları yalnızca `@media (hover: hover) and (pointer: fine)` içindedir; dokunmatik ekranda takılı kalmaz.
- Ana sayfadaki plan asistanı (`.pa`) uygulamanın karşılama akışını yansıttığı için kendi 2 piksellik basışını korur.
- Koruma testi: `website/scripts/designMotion.test.ts` (`npm run verify` içinde).

## 26 Aralık 2026 — Uygulamaya bağlanan plan ve dal karşılaştırma

- `/calisma-plani/`: görünen ayarlar üçe indi (süre, kartlar, günlük çalışma); kalanlar "Diğer ayarlar" altında,
  özeti kapalıyken de görünür. "Planı uygulamada aç" planı uygulamanın `/card-plan` ekranına taşır; bağlantıyı
  ana sayfa asistanıyla ortak `lib/plannerLinks.ts` kurar. Son plan `localStorage`'da kalır (`tusankim:calisma-plani`,
  sınav tarih olarak saklanır; adresteki plan her zaman öndedir). Ders takvimi tarih aralığı gösterir. 27.341 kartlık
  desteyle kıyas kapalı başlar. Telefonda sonuç, `.plan-peek` satırıyla ayarların altında görünür.
- `/tus-taban-puanlari-ve-kontenjan/#dal-karsilastirma`: seçilen dallar, üç dönem, tek ölçek (45–85). Satırlar tablonun
  `data-*` değerlerinden okunur, ikinci kez gönderilmez; puan alanı tablonunkiyle ortaktır (`puanim`), seçim `dallar`
  parametresindedir (`lib/branchCompare.ts`, `scripts/branchCompare.ts`).
- `/tus-spot-bilgiler/`: giriş kısaldı, ders tablosu telefonda yana kaymaz. Kartların başa alınması ve
  "Bildim / Bilemedim" sınaması denendi, ürün sahibi istemedi (26 Aralık 2026).
- Numaralı adım rozeti ve büyük harfli bölüm başlığı kullanılmaz.
- Testler: `website/scripts/planAndCompare.test.ts`.

## 22 Aralık 2026 — Puan araçları, takvim dosyası ve sadeleşen sayfalar

- `/puan-hesapla/` yeniden kuruldu: `components/scores/` (form, branş merdiveni; deneme kaydı 27 Aralık'ta kaldırıldı) ve
  `scripts/scoreCalculator.ts`, `branchLadder.ts`; hesaplar `lib/tusScore.ts`. Girişler yalnızca `localStorage`'dadır
  (`tusankim:puan-girisi`); gizlilik sayfası bunu söyler. Hangi branşın T, hangisinin
  K puanıyla aldığı doğrulanamadığı için sayfa bunu iddia etmez, seçimi okuyucuya bırakır.
- `/tus-cikmis-sorular-ve-analiz/`: iki tablo yerine tek ders × sınav tablosu. `brans-<slug>` satır kimlikleri
  arama dizininden ve yazılardan bağlantı aldığı için korunur.
- `/rehber/` kutusuz liste oldu;
  yardım kategorilerinin adından "&" kalktı (çapa kimlikleri de değişti); cümle içindeki `.text-link` artık satır
  aralığını bozmaz.

## 2 Aralık 2026 — Görsel cilası ve yumuşak geçişler

- 1. slayt: dizüstündeki Desteler ekranı neredeyse boştu. Turuncu vurgulu canlı uygulamadan
  Temel ve Klinik Bilimler açık yeni bir masaüstü yakalaması ve aynı sayılarla telefon kartı
  (`Deneme ve Soru` 771 · 2 · 10) aynı sahneye yerleştirildi.
- 6. slayt: eski sahne korundu, defter sayfası sıfırdan çizildi. Yapay zekâ üretimi anlamsız
  İngilizce el yazısı silinip onarılmadı (o denemeler "silindiği belli" görünüyordu); sayfanın yalnızca
  üstüne düşen ışık mürekkepsiz olarak ölçüldü, kâğıt, dokusu ve perspektife oturtulan çizgiler yeniden
  çizildi. Spiral olduğu gibi kaldı. Denenen açık ahşap masa sahnesi (`48-masa-ustten`) kalemi ve
  mandal gibi duran nesnesi yüzünden bırakıldı.
- Slaytlar uçtan uca döngüyle akar: 6 → 1 artık bütün slaytları geri sarmaz, kopya slayt
  üzerinden ileri geçer (yerel `252138cf` commit'indeki döngü mantığı; o commit'in mobil ok
  tasarımı alınmadı). `verify-hero-browser.mjs` gizli telefon oklarını atlar.
- Fotoğrafın üstündeki ince şerit, gösterilen slaytın rengini alır (`--hero-strip`, 500 ms
  geçiş); turuncu/mor fotoğrafın üstünde turkuaz bant kalmaz. Sayfa kayınca şerit turkuaza döner.
- Kaynaklar ve araçlar: `dopinghafiza-fullscreen-design` çalışma ağacındaki
  `website/design-sources/` (sahne: `50/01-hero-turkuaz.jpg`, `tur2/tk08.jpg`).

## 2 Aralık 2026 — Açılış slaytı ekranın %85'i

- Sahibin isteği: hero tam ekran değil, ekranın yaklaşık %85'i; alttaki bölümün kenarı
  ilk ekranda görünür (önce %75–97). %56–71 denendi, sahip kısa buldu ve %85 istedi.
  Geniş pencerede `max(min(85svh, 62vw), 26rem)` (1024×768'de 62vw sınırıyla %83),
  telefonda `clamp(30rem, 85svh, 56rem)`. Bir alt sınırdır: metin sığmazsa slayt uzar.
- Fotoğraf `cover` ile kırpılır; `focusY` slayt başına dikey kırpmayı ayarlar, cihazlar
  menü satırının altında kalmaz.
- Önce/sonra görselleri `output/hero-yukseklik-2026-12-02/`.

## 2 Aralık 2026 — Seçili web yayın paketi

- Mobil açılış, tablet demosu, kayan geri sayım ve puan sayfasının dinamik takvim başlığı
  birlikte doğrulandı. Kapsam ve kontroller: `docs/RELEASE_2026-12-02_WEB.md`.
- Kronometre değişiklikleri ve bildirim bağlantısı eksik ÖSYM izleyicisi bu pakete alınmadı.
  Düzeltme: ikisi de `a665e4d5` push'u ile canlıya çıktı (ayrıntı yayın belgesinde).

## 2 Aralık 2026 — Kayan iki kartlı geri sayım ve ÖSYM takvim izleyicisi

- Ana sayfadaki geri sayım her zaman iki kart gösterir: bugünden sonraki ilk iki sınav
  (`shownExamSlots`). Soldaki sınav geçince sağdaki sola kayar. Sağa, son tarihli dönemden
  sonraki dönem gelir (`followingTusPeriods`) ve kartta "ÖSYM tarihi henüz açıklamadı" yazar.
  Tarayıcı bu seçimi 00.00'da (Türkiye saati) yeniden yapar.
- Ana sayfanın 88.000 baytlık HTML bütçesi yüzünden tarihsiz kartlar yalnız derleme
  anında sırası gelmişse HTML'e yazılır. Diğerlerini betik `data-exam-after` değerinden ekler.
- `scripts/osym-takvim-izleyici.mjs` ÖSYM takvimini `exams.json` ile karşılaştırır ve abra'da
  ayın 1, 11 ve 21'inde çalışır. Ayrıntılar: `docs/OSYM_TAKVIM_IZLEYICI.md`.
  `lib/tusExamDates.ts` ile `exams.json` aynı kalmalıdır; bunu bir test denetler.
- Kanıtlar: `output/countdown-rolling-2026-12-02/`. 30 tarayıcı senaryosu ve kayma
  durumları Chromium ve WebKit'te geçti. Yayın yapılmadı.

## 1 Aralık 2026 — Mobil açılış bölümünün ekrana sığması

- `HomeHero.astro` içindeki mobil slaytlar metne doğal yüksekliğini verir; görsel
  ekranın kalanını doldurur. 320×568 dahil normal metin boyutunda bölüm tek ekrana
  sığar. Büyük metinde içerik kesilmez, sayfa doğal olarak uzar.
- Başlıklar ve düğme boşlukları dar ekrana uyar; açıklamalar en az 16 px, düğmeler
  en az 44 px kalır. Mobil kurallar ortak stillerden sonra gelir; masaüstü korunur.
- `canliya-alinacaklar` aktarımında Chrome ve WebKit: 20 ekran/metin boyutu
  kontrolü ve 120 slayt seçimi geçti. Kanıtlar `output/mobile-fit-2026-12-01/`
  altında. Hedef dalda website build + verify ve kök quality başarılı
  (4.216 test geçti, 5 atlandı). Dalın mevcut masaüstü düzeltmeleri korunur.
- Ana çalışma alanı önizlemesi `http://127.0.0.1:4421/`; yayın yapılmadı. Fiziksel iPhone ve
  VoiceOver kontrolü yapılmadı.

## 1 Aralık 2026 — Özellikler ve TUS Çalışma Rehberi sadeleştirmesi

- `/ozellikler/`: Fotoğraflı numaralı vitrin (`FeatureScene`, `ozellikler-masa-*.webp`), aynı bilgiyi
  üçüncü kez veren kutu ızgarası ve slogan kapanış kaldırıldı. Sayfa artık iş başına bir bölüm
  (`FeatureSections.astro`): `#kartlar` (ders ders kart sayısı, çözüm desteği ve onay sınırı),
  `#fsrs`, `#kronometre`, `#anki`; ardından `#kisaca` “Başlamadan önce bilmen
  gerekenler” (ücret `offer.json`’dan, tarayıcı verisi silinirse koleksiyonun silindiği) ve tek CTA.
- `/tus-calisma-rehberi/`: Sıra adayın sorusuna göre: Kısa cevap → 2027 takvimi → Günlük tempo →
  Dersler → Puan → Günlük düzen → Kartları dene → Takıldığında → SSS → Kaynaklar. Profil kartlarını
  tekrarlayan tablo ve 270/365 günlük mega deste tablosu kaldırıldı; 7 zorluk `<details>` listesi oldu.
- Düzeltilen içerik: %5 kesinti artık §4.2’deki üç durumu ayırır (eğitim sürerken her sınavda);
  “45,000 puan barajı” → 45 puan; dil şartı kılavuz 1.4/5.3’e göre (sınava girmek için değil,
  tercihte aranır); ders soru sayıları elle yazılmaz, `references-summary.json`’dan son 6 TUS
  ortalaması olarak hesaplanır ve Küçük Stajların bizim ayrımımız olduğu yazılır; “15 alt branş”,
  “Görsel Gizleme kartları” ve kaynaksız “netin istikrarlı kalır” cümleleri çıktı. Aktif hatırlama
  cümlesi Roediger ve Karpicke (2006)’ya bağlandı; Cepeda ve ark. (2006) kaynaklara eklendi.
- `verify-site.mjs`: mega deste başlığı, 7 zorluk (`<details>`) ve özet/profil/mega bitiş günü
  eşitliği yeni yapıya göre denetlenir. `verify-search-output.mjs` Özellikler bölüm kimliklerini,
  `verify-hero-browser.mjs` `#kartlar` görüntüsünü bekler. OG kapakları yeni başlıklarla yeniden üretildi (`build-brand-assets.mjs`). Özellikler giriş düğmesi “Uygulamayı aç” oldu; üst menüdeki site geneli “Ücretsiz dene” değişmedi.

## 1 Aralık 2026 — Görsel kopyalamayı zorlaştırma

- Ortak `VisualProtection.astro`, `Layout.astro` üzerinden bütün tanıtım sayfalarında
  görsel/logo/ekran görüntüsü sağ tık menüsünü ve medya sürüklemeyi iptal eder.
  CSS medya seçimini ve destekleyen iOS Safari sürümlerinde uzun basma menüsünü sınırlar.
  Olay delegasyonu sonradan eklenen görselleri de kapsar; `data-allow-media-copy`
  bir medya öğesinde veya kapsayıcıda bilinçli bir indirme istisnası sağlar.
- Metin, form, bağlantı, pano ve klavye olayları engellenmez. Demo deste işlemleri,
  plan özeti/bağlantı kopyalama ve normal logo tıklaması korunur.
- Kullanım koşullarındaki yeni marka/görsel maddesi (3 Aralık'ta kurumsal dile çevrilerek yayımlandı) açık kaynak ve üçüncü taraf
  lisanslarını ve kanunen izin verilen kullanımları saklı tutar; MIT lisansı değişmez.
- Bu bir erişim kontrolü değildir: ham dosya erişimi, tarayıcı araçları ve işletim
  sistemi ekran görüntüsü/kaydı engellenmez. Zaten mevcut `display-capture=()` yalnız
  sayfanın Screen Capture API çağrısını sınırlar; ekran görüntüsü engeli sayılmaz.
- Website build başarılı (60 sayfa, 0 hata/uyarı, 4 mevcut kullanılmayan-kod ipucu).
  Kök quality başarılı: 4.187 test geçti, 5 atlandı. Website verify, önceki kayıtlardaki
  aynı üç SSS niteleme hatasında durur. Kanıtlar `output/visual-protection-2026-12-01/`.
- Chromium/WebKit × 390/1440 px: 4/4 tarayıcı kontrolü geçti; JS hatası yok.
  Medya olayları/CSS, istisnalar, metin/form/link, plan kopyalama ve iki demo doğrulandı.
  Regresyon: `npm --prefix website run verify:visuals`; mevcut Playwright kurulumu
  `PLAYWRIGHT_MODULE_PATH` ile seçilebilir. Fiziksel iPhone ve yayın yapılmadı.
- Sınırların teknik kaynağı: [contextmenu](https://developer.mozilla.org/en-US/docs/Web/API/Element/contextmenu_event),
  [iOS callout](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/-webkit-touch-callout),
  [display-capture](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Permissions-Policy/display-capture).

## 1 Aralık 2026 — Web klavye gezinmesi

- Yardım ve SSS öneri araması Tab/Shift+Tab tuşlarını yakalamaz. Öneriler
  yukarı/aşağı oklarıyla seçilir, Enter ile açılır, Escape ile kapanır.
- Masaüstü başlık menülerinde oklar, Home/End ve Escape çalışır; normal Tab sırası
  korunur. Mobil/masaüstü geçişi gerçek container-query görünürlüğünü izler:
  odak gizlenen bir menüde kalmaz, mobil pencere geniş ekrana geçince kapanır.
- Demo penceresinden Desteler'e dönünce odak görünür liste başlığına döner.
  Ortak kısayol koruması modal, düzenleme, IME, tuş tekrarı ve değiştirilmiş
  tuşları reviewer dışında bırakır. Deste seçici, oklarla seçimi olmayan radio
  rolü yerine seçili durumu açıklayan düğmelerden oluşur.
- Odak halkasını yalnızca `styles/focus.css` çizer: 2 px, koyu zeminde beyaz, başka yerde teal. Bir
  bölüm kendi halkasını yazmaz; `--focus-color` ya da `--focus-gap` verir. `scripts/focusMode.ts`
  dokunuşla gelen odakta halkayı kapatır (yazılan alan dışında); uygulama aynı halkayı
  `lib/webFocusRing.ts` ile çizer.
- Tarih/saat alanlarının iç segmentleri ve takvim düğmesi odaktayken de alanın
  çerçevesi görünür. Hızlı başlangıç görsel rehberinde ilk/son görsel düğmeleri
  odağı korur; Home/End, oklar, Escape ve açan görsele odak dönüşü çalışır.
- Regresyon komutu: ayrı bir üretim önizlemesini açtıktan sonra
  `KEYBOARD_URL=http://127.0.0.1:4337 npm --prefix website run verify:keyboard`.
  Playwright başka bir projede kuruluysa `PLAYWRIGHT_MODULE` ile modül yolunu ver.
  Chromium/WebKit × 390/1440 px; dar ekranda Reduce Motion, genişte normal hareket;
  iki demo, site/öneri aramaları, responsive menüler, görsel rehber ve altı sayfa
  türünde toplam 720 Tab adımı geçti. macOS WebKit'in varsayılan bağlantı/düğme
  gezinmesi için Option+Tab kullanılır; sitenin doğal Tab davranışı değiştirilmez.
- Kök `npm run quality` başarılı: 4.187 test geçti, 5 atlandı; TypeScript ve
  iOS/kaynak kayıt kontrolleri geçti. Üretim build başarılı (60 sayfa).
  Website verify, değişmeyen SSS içeriğine ait
  üç niteleme kontrolünde başarısız: katalog güncellemesi, FSRS aktivasyonu ve
  tarayıcı/Android kapsamı. Bu iş içerik iddialarını veya bu denetimleri değiştirmez.
  Kanıtlar `output/website-keyboard-2026-12-01/` altında. Fiziksel iPhone ve
  VoiceOver testi yapılmadı; değişiklikler tanıtım sitesine aittir.

## 1 Aralık 2026 — Telefon görünümü düzeltmeleri

- `body` üzerindeki `overflow-wrap: anywhere` tablolara da geçiyordu; telefonda puan, taban puan,
  çıkmış soru, spot bilgi ve AnkiMobile karşılaştırma tabloları kelimeleri harf harf bölüyordu.
  `global.css` artık tablolarda `overflow-wrap: normal` kullanır; tablolar kendi
  `overflow-x-auto` alanında yatay kayar. Uzun metinli sütunlara `min-w-*` verildi.
- Çalışma planı grafiği telefonda 640 birimlik viewBox'ı yarıya küçülttüğü için eksen yazıları
  ~6 px kalıyordu. `chartViewWidth()` viewBox genişliğini çizilen genişliğe göre 320–640 arasında
  seçer (yazılar ~10,5 px); `ResizeObserver` döndürme/yeniden boyutlanmada yeniden çizer.
  Masaüstü 640 birimde kalır.
- Ana sayfa demosu dar telefonda çerçeveyi kenarlara 12 px yaklaştırır ve deste adlarını kelime
  sınırında iki satıra kaydırır (önce “Temel Bili…” / “Bilimle r”).
- Özellikler sahnesindeki başlık bağlantıları 44 px dokunma alanı aldı; puan ve planlayıcıdaki
  11 px yazılar 12 px oldu.
- Doğrulama: 320/375/430 px × 60 sayfa Chromium taraması (yatay taşma yok, kelime içi bölünme
  yalnız `/yardim/kisayollar/` içindeki uzun bağlantı örneklerinde). WebKit ve fiziksel iPhone
  testi yapılmadı. `verify-site` içindeki 3 SSS hatası bu değişiklikten önce de vardı.

## 28 Kasım 2026 — Uygulamayla eşleşen kart demosu

- Ana sayfanın genişletilmiş tableti Desteler ekranından başlar: TUS Kartları →
  Temel/Klinik Bilimler → 11 örnek ders. Üst deste seçimi alt dersleri kapsar;
  sayaçlar yalnız demo kartlarını sayar. Değerlendirme ve geri alma korunur.
- Çalışma ekranındaki düğme, her genişlikte açılıp kapanan bir menü gösterir.
  Menüde yalnız deste ağacı ve ana listeye dönen Desteler düğmesi vardır. İlk
  Desteler ekranında üç çizgi yoktur. Alt araç çubuğu iki demodan da kaldırılmıştır.
- Ortak deste seçici uygulamanın düzenini izler: Tüm desteler, hiyerarşik satırlar,
  seçili deste işareti, başlıkta arama/yeni deste ve İptal. Arama ve oluşturma
  aynı pencerenin adımlarıdır; geri dönüş açılmış dalları korur. Kapatma, Escape,
  perdeyle kapama ve odak dönüşü çalışır. Kart ve pencere gövdeleri kendi içinde
  kayar; çalışma başlığı ve cevap düğmeleri sabit kalır.
- Ana demoda kartın altındaki Önceki/Sonraki düğmeleri, kart sayacı ve referans
  satırı kaldırıldı. Referans sayfaları ve bölümün dış açıklamaları korunur.
- Tekrar/Zor/İyi/Kolay düğmelerinin üzerinde `<1dk`, `<6dk`, `<10dk`, `8 gün`
  görünür. `website/src/lib/demoFsrs.ts` uygulamanın öğrenme adımlarını,
  FSRS-6 varsayılan parametrelerini, %90 hedef hatırlamayı ve ortak süre
  biçimlendirmesini kullanır. Bu statik ilk-yanıt örneğinde kişisel optimizasyon,
  geçmiş veya kart kimliğine göre fuzz yoktur; dış açıklama bu sınırı belirtir.
- Hedef dalın mevcut katalog/örnek metinleri ve gerçek uygulamanın
  zamanlama/saklama davranışı değişmedi. Deste listesi stilleri ortak dosyada tutulur.
- Kaynak iş: `45d3ee81`. Bu aktarım yalnız demo dosyalarını taşır; hedef
  dalın diğer sayfaları ve kaynak verisi korunur. Hedef dalın mevcut ana sayfa
  düzeninde LiveCardDemo kullanılır; animasyon bağımlılığı demo içinde tanımlıdır.
  Yerel önizleme sahibinin isteğiyle açık bırakılır.
- Hedef dal doğrulaması: website build + verify başarılı (72 HTML, 71 sitemap
  URL’si); buildde değişmeyen rehber sayfasına ait üç kullanılmayan-import ipucu
  vardır. Kök quality başarılı: 4.146 test geçti, 5 atlandı. Chromium/WebKit
  × 320/390/1440 px × iki demo: 12 menü akışı ve 330 kart kontrolü geçti.
  Hedef dalın 11 ana/44 tablet örneği korunur. Kanıtlar sohbet çalışma alanının
  `release-demo/` klasöründedir. Fiziksel iPhone/VoiceOver testi yapılmadı.

## 26 Kasım 2026 — TUS Yazıları 8 → 20 yazı ve arka plan içerik sözleşmesi

- `/rehber/` kütüphanesi 8 yazıdan **20 yazıya** çıktı (`part4.ts`–`part7.ts`): TUS tercihi, yabancı
  dil şartı, TUS’a 2 ay kala, sınav günü, hangi dersten kaç soru, ders ders kart desteği, ek
  yerleştirme, %5 puan kesintisi, 135 dakika süre yönetimi, son hafta ve son 3 gün, başvuru, deneme
  analizi. Taslaktaki ayrı “2027 duyuruları” yazısı canlıdaki `2027-tus-tarihleri-ve-calisma-plani`
  ile aynı aramayı hedeflediği için onun SSS’sine katıldı.
- Görünüm 25 Kasım sade görünümüne uyar: hap/çip yok, renkli zeminli kutu yok, tablo yalnızca
  `border-y`. `/rehber/` 5 konu başlığına bölünür (`Sınav ve Takvim`, `Tercih ve Yerleştirme`,
  `Çalışma Planı`, `Ders ve Soru Analizi`, `FSRS-6 ve Uygulama`) ve üstte düz metin konu listesi
  vardır; JavaScript filtre yoktur.
- Yazı sayfası: `#hizli-cevap` (`SpeakableSpecification`), okuma süresi, görünür tablo başlığı,
  isteğe bağlı `.faq` akordeonu + `FAQPage` JSON-LD. Her yazı kendi `published` / `updated`
  tarihini taşır; `datePublished`, `dateModified` ve sitemap `lastmod` bu alanlardan gelir. Bir yazının
  metnini değiştiren `updated` alanını o güne çeker.
- Kurallar, kanıt kayıt defteri ve bilinen yanlışlar listesi `docs/WEBSITE_CONTENT_RULES.md`
  içindedir; `verify-rehber-content.mjs` bunları `npm run verify` içinde denetler. `verify-site.mjs`
  **72 HTML / 71 sitemap URL’si** bekler.


## 27 Kasım 2026 — Gereksiz bağlantıların kaldırılması

- Canlı `tusankim.vercel.app` sitesinin 59 sayfası `origin/master` (`d65bb531`)
  kaynağıyla eşleştirildi. 27 sayfada 83 bağlantı kaldırıldı: 46 hazırlayan bağlantısı
  düz yazar adına dönüştü; 24 mevcut-sayfa breadcrumb bağlantısı `aria-current="page"`
  taşıyan metin oldu; çıkmış soru tablosundaki 11 yinelenen “Branş analizi” bağlantısı,
  ana sayfa demosunun altındaki ham ekran görüntüsü bağlantısı ve AnkiMobile alternatif
  sayfasındaki düğmenin hemen üstünde yinelenen uygulama bağlantısı kaldırıldı.
- Eski, şu anda kullanılmayan `LiveCardDemo` bileşenindeki aynı ham görsel bağlantısı da
  kaldırıldı. Şemanın görsel dosyası ve `localResource` kontrolü korunur; görünür ham
  görsel bağlantısını zorunlu kılan eski kontrol kaldırıldı.
- Astro build/check: 0 hata, 0 uyarı, 0 ipucu. Website verify: 60 HTML, 59 sitemap URL,
  89 arama girdisi ve 1.195 referans kaydı geçti. Kök `npm run quality`: 4.069 test geçti,
  5 atlandı; TypeScript, yardım içeriği ve iOS yapılandırma kontrolleri başarılı.
- Tarayıcıda masaüstü tablo, 390px mobil analiz/branş/puan/yazı düzenleri, branş adına
  tıklayarak ayrıntıya geçiş ve demo deste/cevap/değerlendirme akışı kontrol edildi.
  Bu değişiklik iPhone uygulamasına dokunmaz; fiziksel iPhone testi yapılmadı.
- Tekrarlanan deneme çağrıları, ayrı tam ekran demo bağlantıları ve içerik sonu ilgili
  araç listeleri kullanıcı kararı bekler. Bu kayıt canlıya dağıtım yapıldığı anlamına gelmez.

## 25 Kasım 2026 — Sade görünüm (tüm sayfalar)

- Sahibinin uygulamada ve diğer projelerinde verdiği "yapay görünmesin" kararları siteye
  uygulandı. Yeni bölümlerde de geçerli kurallar: bölüm üstü etiket düz küçük yazıdır
  (nokta, büyük harf ve harf aralığı yok); gradyan, parlama ve kart gölgesi yok; düğmeler
  `.button-primary` / `.button-secondary` köşesindedir (hap biçimi yok); renkli zeminli
  rozet yerine düz renkli yazı; süs tiki yok; başlık sonunda nokta yok; kaydırınca belirme,
  çubuk büyümesi ve üzerine gelince yükselme animasyonu yok.
- Ana sayfa: tek renk hero başlığı, düz hero ve son çağrı zemini, kutusuz "Neden TusAnkim"
  sütunları, çizgili plan bağlantıları, çerçevesiz Erişim metni, siyah KPI sayıları.
- Alt sayfalar (ikinci tur): bilgi kartı yerine üstü çizgili kutusuz blok
  (`border-t border-line pt-5`, ızgarada `gap-x-10 gap-y-8`); tablo çerçevesi yerine yalnız
  üst ve alt çizgi (`border-y`), gri başlık satırı yok; sol şeritli renkli not kutusu yok;
  ilgili sayfa bağlantıları çerçeveli çip değil `.text-link`; sayfa girişleri beyaz zeminli.
  Kutu içinde kutu kurma; çerçeve yalnız form alanı ve seçim düğmesi gibi denetimlerde kalır.
- Uygulama ekranını taklit eden `components/demo/` bilerek değiştirilmedi.

## 24 Kasım 2026 — Kısa ana sayfa, kategorili menü, yeni alt sayfalar

- Ana sayfa 11 bölümden 6'ya indi (masaüstü ~8.400 px → ~4.700 px): Hero, canlı kart
  denemesi (`#demo-bolumu`), Neden TusAnkim (`HomeWhy`), kartların çıkmış sorulara
  karşılığı (`HomeEvidence`: 4 KPI + tıklanabilir 11 branş satırı, tam tablo
  `/referanslar/` üzerinde), plan yönlendirmesi (`HomePlan`) ve erişim + 3 soru + son
  çağrı (`HomeClose`). 76/200 – 82/200 – `a78ae1f` ayrımı KPI'da korunur.
- Canlı deneme bölümü, tek kartlık `LiveCardDemo` yerine yeniden tablet çerçeveli
  `TabletDemo`'yu gösterir (deste listesi + çalışma ekranı, kartlar
  `/data/demo-decks.json`'dan). Ana sayfa HTML bütçesi bunun için 72 KB'tan 80 KB'a
  çıktı (~77 KB). `LiveCardDemo.astro` ve `demo-cards.json` şimdilik kullanılmıyor.
- Ayrıntı kendi sayfasına taşındı: `/ozellikler/` (Kısaca tanım listesi + Kronometre,
  FSRS-6, Anki aktarımı, puan hesaplayıcı; `components/features/`) ve `/fiyatlar/`
  (3 segment + kulüp programı; `components/pricing/PricingTiers.astro`). Kullanım
  rehberleri bölümü kaldırıldı (`/yardim/` karşılıyor); kurucu yazısı `/hakkimizda/`'da.
- Menü tek kaynaktan: `pages.ts` `NAV_GROUPS` (Ürün · TUS Hazırlık · Destek) +
  `NAV_LINK_IDS` (Hakkımızda). Masaüstünde açılır paneller (Escape, dış tıklama ve odak
  çıkışı kapatır), mobilde gruplu `<details>` çekmece, footer'da 4 sütun.
- URL: yalnız `/kurucu/` → `/hakkimizda/` (kök `vercel.json`, 301). Dün yayına giren
  anahtar kelime slug'larına ve `/rehber/`'e dokunulmadı; `/rehber/` görünür adı
  "TUS Yazıları" oldu ki Çalışma Rehberi ve Yardım Merkezi'yle karışmasın.
- `verify-search-output.mjs` artık kısa ana sayfa sözleşmesini (6 bölüm kimliği, alt
  sayfa bağlantıları, en fazla 8 `<section>`) ve yeni sayfaların içeriğini denetler;
  `verify-site.mjs` 60 HTML / 59 sitemap URL'si bekler.

## 23 Kasım 2026 — SEO/GEO sayfaları ve 3 segmentli erişim canlı sitede

- `tusbud_landing_page` (`d510c840`) dalındaki içerik, sahibinin onayıyla güncel siteye
  taşındı (eski site sürümü yerine konmadı): `/tus-cikmis-sorular-ve-analiz/`,
  `/tus-icin-ankimobile-alternatifi/`, `/tus-spot-bilgiler/`,
  `/tus-taban-puanlari-ve-kontenjan/` (`src/data/osymPlacement.ts`), 8 yazılık `/rehber/`
  (`src/data/rehber/`) ve 11 branş sayfası `/referanslar/<branş>/` (`src/data/branches.ts`).
  Ders ders net girişli `/puan-hesapla/`, canlıdaki iPhone klavye araç çubuğunu
  (`lib/scoreKeyboard.ts`, yalnız görünen alanlar) korur.
- Fiyat bölümü `src/data/offer.json` üç segmentini gösterir (₺0 ara ara reklam, ₺2.000 tüm
  kartlar, ₺50 reklam kaldırma). Güncel betada ücretli seçenekler ve reklamlar devrede
  değildir; bu cümle `offer.json`, `config.ts` `ACCESS`, SSS ve `llms*.txt` içinde korunur.
  Uygulama içi Yardım (`docs/user-guide/`) bu modele göre değiştirilmedi: uygulamada henüz
  ₺2.000 satın alma veya reklam yok.
- Yeni sayfalarda imza “Hazırlayan: TusAnkim”dır; adı geçen bir hekimin incelediği iddiası
  ve `Person` yazar şeması bilerek taşınmadı (`founder.json`: hekim editör onayı sürüyor).
- Her sayfanın kendi sosyal kapağı vardır: `npm run assets:build` yeni sayfaları,
  branşları ve rehber yazılarını da üretir. `verify-site.mjs` 58 HTML / 57 sitemap URL'si
  bekler; kimlik kontrolü artık `data-*-id` özniteliklerini kimlik saymaz.
- Ham arama talebi araştırması (`research/tus-search-demand/`) yorumcu adları içerdiği için
  herkese açık repoya alınmadı; repo dışında, temizlenmiş kopyasıyla paket olarak saklanır.

## 28 Kasım 2026 — Uygulamayla eşleşen kart demosu

- Ana sayfanın genişletilmiş tableti Desteler ekranından başlar: TUS Kartları →
  Temel/Klinik Bilimler → 11 örnek ders. Üst deste seçimi alt dersleri kapsar;
  sayaçlar yalnız demo kartlarını sayar. Değerlendirme ve geri alma korunur.
- Çalışma ekranındaki düğme, her genişlikte açılıp kapanan bir menü gösterir.
  Menüde yalnız deste ağacı ve ana listeye dönen Desteler düğmesi vardır. İlk
  Desteler ekranında üç çizgi yoktur. Alt araç çubuğu iki demodan da kaldırılmıştır.
- Ortak deste seçici uygulamanın düzenini izler: Tüm desteler, hiyerarşik satırlar,
  seçili deste işareti, başlıkta arama/yeni deste ve İptal. Arama ve oluşturma
  aynı pencerenin adımlarıdır; geri dönüş açılmış dalları korur. Kapatma, Escape,
  perdeyle kapama ve odak dönüşü çalışır. Kart ve pencere gövdeleri kendi içinde
  kayar; çalışma başlığı ve cevap düğmeleri sabit kalır.
- Ana demoda kartın altındaki Önceki/Sonraki düğmeleri, kart sayacı ve referans
  satırı kaldırıldı. Referans sayfaları ve bölümün dış açıklamaları korunur.
- Tekrar/Zor/İyi/Kolay düğmelerinin üzerinde `<1dk`, `<6dk`, `<10dk`, `8 gün`
  görünür. `website/src/lib/demoFsrs.ts` uygulamanın öğrenme adımlarını,
  FSRS-6 varsayılan parametrelerini, %90 hedef hatırlamayı ve ortak süre
  biçimlendirmesini kullanır. Bu statik ilk-yanıt örneğinde kişisel optimizasyon,
  geçmiş veya kart kimliğine göre fuzz yoktur; dış açıklama bu sınırı belirtir.
- Gerçek uygulamanın zamanlama/saklama davranışı ve 11 ana/33 diğer tablet
  örneğinin metni değişmedi. Deste listesi stilleri ortak dosyada tutulur.
- Doğrulama: website build/check (0 hata/uyarı/ipucu), verify ve kök quality
  başarılı (3.938 test geçti, 5 atlandı). Chromium/WebKit × 320/390/1440 px
  × iki demo: 12 menü akışı ve 264 kart kontrolü geçti. Fiziksel iPhone ve
  VoiceOver testi yapılmadı. Son görseller/raporlar sohbet çalışma alanındaki
  `demo-fsrs/` klasöründedir. Yerel önizleme sahibinin isteğiyle açık bırakılır.

## 28 Kasım 2026 — Konu kapsamı pazarlama özeti

- `HomeReferences` başlığı “Çıkmış TUS sorularında %96’ya varan konu kapsamı”,
  üst açıklaması “AI destekli analiz” olarak düzenlendi. Oran, veri kaynağındaki
  altı sınavın en yüksek konu kapsamından hesaplanır: 192/200 (%96; 2026/2).
- Ana sayfa pazarlama metninde yıl gösterilmez. Tek sınavın en yüksek sonucu
  olduğu açık yazılır; toplamın %92,7 konu kapsamı ve %43,6 çözüm desteği ayrı
  kalır. Ders yüzdeleri konu kapsamını gösterir ve buna göre sıralanır.
- `HomeProof` aynı en yüksek oranı kullanır. `ReferenceProvenance` yalnız ana
  sayfada tarih göstermeden katalog sürümü sınırını ve onay durumunu açıklar.
  `/referanslar/` dönemleri, analiz tarihini ve 76/200 sınav öncesi–82/200 analiz
  ayrımını korur. Ham referans verisi ve eşleştirme kararları değişmedi.
- Website build + verify geçti (34 HTML sayfası, 1.195 referans kaydı);
  kök `npm run quality` geçti (3.938 test başarılı, 5 atlanan).
  Görsel tarayıcı kontrolü, aracın çalışma alanındaki sembolik bağlantı nedeniyle
  başlatılamaması yüzünden yapılamadı. Commit/push/deploy yapılmadı.

## 28 Kasım 2026 — Ana sayfada tablet içi çalışma

- Ana sayfanın `LiveCardDemo` bileşeni de ortak `IpadFrame` içinde çalışır.
  Üstte deste/sayaç kontrolü, altta cevap/derece düğmeleri ve beşli araç çubuğu
  kaydırılan gövdenin kardeşidir; uzun bir kart bunları aşağı sürüklemez.
- Kart gövdesi ve deste listesi kaydırmayı kendi içinde tutar (`overscroll-contain`).
  Deste seçimi ve beş araç native modal odak/klavye davranışını korur, ancak pencere
  ve karartması tablet ekranının sınırları içinde çizilir. Boyut değişiminde sınırlar
  yeniden hesaplanır; araç başlığı ve alt açıklaması sabittir, gövdesi kayar.
- Doğrulama: website build + verify ve kök quality başarılı (3.938 test geçti).
  Chromium/WebKit × 320/390/1440 px × ana/tablet: 12 senaryoda uzun kartın
  kayması ve kart sonunda fare tekerleği üst/alt barı veya dış sayfayı oynatmadı;
  pencereler tablet sınırlarını korudu. 264 kart cevap/değerlendirme kontrolü geçti.
  Kanıtlar `output/demo-tablet-2026-11-28/`; fiziksel iPhone testi yapılmadı.
- Yerel önizleme kullanıcının isteğiyle `http://127.0.0.1:4321/#demo-bolumu`
  adresinde açık tutulur. Uygulama koleksiyonu veya gerçek zamanlama değiştirilmedi.

## 27 Kasım 2026 — Etkileşimli demo araçları

- Ana sayfa ve tablet demosu `components/demo/DemoControls.astro`,
  `scripts/demoControls.ts` ve `styles/demo-controls.css` üzerinden aynı beş araçla
  çalışır: Kartlarım, Kronometre, Ekle, İstatistik ve Ayarlar.
- Çalışma başlığındaki deste/sayaç kontrolü, ekran değiştirmeden native `dialog`
  içinde aranabilir ve açılıp kapanabilir bir deste ağacı gösterir. Seçili deste
  işaretlidir; iptal kartın açık cevabını korur. Yeni deste aynı pencerede oluşturulur.
  Escape, kapatma düğmesi ve perdeyle kapama mevcut `dialogMotion` davranışını kullanır;
  odak Safari'de de pencereyi açan kontrole geri döner.
- Kişisel örnek kartlar düz metin olarak eklenir ve hemen çalışılabilir; HTML
  çalıştırılmaz. Kart araması, tekrar/öğrenme sayacı, değerlendirme istatistiği ve
  geri alma aynı demo durumunu kullanır. Kronometre başka bir araç açıkken de sürer;
  duraklat/devam/sıfırla çalışır. Yazı boyutu ve ek bilgi tercihi yalnız demoyu etkiler.
- Veriler yalnız sayfanın belleğindedir; IndexedDB, localStorage, uygulamanın
  koleksiyonu, kalıcı zamanlama veya gerçek FSRS hesabı kullanılmaz. Yenileme demo
  verisini sıfırlar. Mevcut 11 ana ve 33 tablet örneğinin içerikleri korunur.
- Son doğrulama: website build + verify başarılı; kök `npm run quality` başarılı
  (3.938 geçti, 5 atlandı). Chromium/WebKit × 320/390/1440 px × ana/tablet demo:
  12 yeni araç senaryosu ve 264 kart cevap/değerlendirme kontrolü başarılı.
  Başlangıç kayması, yatay taşma veya JS hatası yok; alt çubuk hedefleri en az 44px.
  Kanıt ve görseller `output/demo-controls-2026-11-27/` içinde.
  Fiziksel iPhone ve VoiceOver denenmedi; commit/push/deploy yapılmadı.

## 27 Kasım 2026 — İddia ve kaynak denetimi

- Ana kayıt kökteki `claims.md`; bütün belge/katalog metin adayları, kaynak URL’leri,
  1.195 referansın public izdüşümü ve 7.721 notun alan/hash kayıtları `docs/claims/`
  altında. Bunlar tarama kayıtlarıdır; toplu tıbbi doğruluk onayı değildir.
- ÖSYM 2026/2 başvuru kılavuzu §4.2 ve PDF sayfa 28 görsel olarak karşılaştırıldı:
  tıp mezunlarında ağırlıklı T = %60/%40, K = %40/%60 **standart puan**.
  Eski %70/%30–%50/%50 ifadeleri ve onları zorlayan test/kural düzeltildi.
  Ham netten puan üreten kaynaksız doğrusal model ve ±1,5 hata aralığı kaldırıldı.
  `/puan-hesapla/` net ve bilinen puanın %5 kesintisini hesaplar; negatif neti
  korur, geçersiz oturumda sonuç vermez, hedefi 0,95 ile ters çevirir.
- 2027 takvim günleri ÖSYM ile karşılaştırıldı; kılavuzda doğrulanmamış saatler
  `exams.json` içindeki tarih değerlerinden çıkarıldı. 11 çalışma alanı, resmî
  Tablo 1B sınıflamasıyla eş tutulmaz; çalışma önerileri başarı garantisi değildir.
- Referans oranları **26 Ekim 2026 `fbd7d94` analizi** olarak anlatılır. Paket
  hash’i farklıdır: 160 notun alan baytları değişmiş; 72 referans bunlara dokunur.
  Bu fark semantik yanlışlık sayılmaz, yeniden inceleme gerektirir.
  `ReferenceProvenance.astro` bu sürüm sınırını ana sayfa/rehber/referanslarda gösterir.
- Tablet demosunda ön yüz/Extra çatışması veya kritik kapsam sorunu olan 11 örnek
  çıkarıldı. `website/scripts/demo-review.mjs` sabit 33 örneği tutar; otomatik
  yeni adayla doldurulmaz. Asıl uygulama kataloğunun metni değiştirilmedi.
  Demo metinleri güncel paketten uyarlanır; sınav öncesi bilgi var işaretiyle birebir eski
  metin iddiası ayrılır. Aralık etiketleri örnektir, gerçek FSRS hesabı değildir.
- Devam incelemesinde 41 nottaki 156 tıbbi önerme 86 kaynak kaydına ayrıldı;
  kaynak bölümü ve erişim düzeyi `docs/claims/medical-sources.jsonl` içinde.
  BRAF örneğinin web başlığı “inhibitörlerine örnekler” olarak düzeltilir;
  iki örnek sınıfın toplamı değildir. Katalogdaki eski başlık ayrıca açık kalır.
  Bu başlık gerçek Farmakoloji demosunda 390 px Chromium/WebKit ile kontrol edildi;
  cevap/Extra ve enkorafenib bilgisi korunur, taşma/JS hatası görülmedi.
  `scripts/render-medical-claims.py --check` yazılmış kararları rapor/GUID/hash
  ile karşılaştırır; tıbbi karar üretmez.
- `website/scripts/demo-editorial.mjs` 24 tablet örneği için dar ve kaynaklı
  web düzeltmelerini ortak uygular; kaynak cümle değişirse üretim durup yeniden
  inceleme ister. S2 erişkin/tipik/değişken diye belirtilir (ana demoda da);
  tibialis posterior “önemli bir kas” diye adlandırılır; kanıtsız trapezoid önceliği
  kaldırılır; P2 açıklaması pulmoner empedansla genişletilir; Poiseuille `r⁴` üssü
  ve laminer model koşulu korunur. BRAF örnekler başlığı aynı modüldedir.
  Pirimidin yolu çok basamaklıdır; Alport’ta seçilmiş XLAS ve boyanma istisnaları,
  vernal konjonktivitte sistemik/lokal IgE ayrımı, C. perfringens suş koşulları ve
  ısırık profilaksisinin endikasyon sınırı da aynı modülde açık yazılır.
  GCNIS listesi örnek olarak etiketlenir; AIH serolojik tipleri tarihsel bağlama alınır
  (EASL 2025 erişkin alt tiplemeyi önermez). Wells’te süre/kanser aktivitesi ve
  görüntüleme istisnaları korunur; >4 prognostik yüksek-risk etiketi değildir.
  Bruton bulguları kesin tanı olarak sunulmaz; B hücre sayımı olduğu belirtilir.
  Kabergolin tercih edilen medikal seçenek olarak yazılır; seçilmiş hastada cerrahi dışlanmaz.
  EoE örneği biyopsi ölçütünü ve PPI yanıtsızlığının zorunlu olmadığını açıklar.
  ERCP örneğinde pankreatik enjeksiyon, kesin/olası risk ve seçilmiş profilaksi kapsamı korunur.
  Sekestrasyonda aorta dışı sistemik beslenme ve belirtisiz olgu olasılığı açık yazılır.
  PALM-COEIN FIGO 2018 nüfus/sürüm koşuluyla gösterilir. β-hCG örneğinde eşik değişkenliği ve klinik izlem koşulları açık kalır.
  Berry/RLN cerrahi yaralanma iddiası AHNS 2018 §2.2.1 kapsamında desteklenir.
  Antibiyotik listesi örnektir; gentamisin/polimiksin B istisnaları açıklanır. Silikoziste fungal süperenfeksiyon akut/hızlanmış tipe bağlanır. Stauffer’da bulgular ve nefrektomi sonrası düzelme koşulludur; 2025 corrigendum tam metni okunmuş sayılmaz.
  Ana demo JSON uç noktası editoryal düzeltme işaretini de taşır.
  Bütün bu örnekler “katalogdan uyarlanmış” diye anlatılır; APKG değişmez.
  Anatomi/fizyoloji değişikliğine ait tarihsel browser tekrarı Chromium/WebKit × 320/390/1440 px: altı görünümde
  36 editoryal örnek kontrolü, 0 yatay taşma ve 0 JS hatası.
- Tarihsel HTML: `output/` altındaki 67 dosyanın 14.456 metin adayı ayrı
  envanterlendi; tarihsel sayfa metni güncel doğrulanmış iddia sayılmaz.
- Yeni biyokimya/mikrobiyoloji değişiklikleriyle gerçek tablet akışında yeniden
  Chromium/WebKit × 320/390/1440 px kontrolü: 66 örnek kontrolü, taşma/JS hatası yok;
  `docs/claims/browser-editorial-verification.json` o ara sürümün veri hash’lerini kaydeder.
- Son web düzeltmeleriyle Chromium/WebKit × 320/390/1440 px üzerinde bütün 11 ana ve 33 tablet kartının gerçek cevap aç/değerlendir akışları kontrol edildi: **264 kart kontrolü**, 0 yatay taşma, 0 JS hatası. 24 tablet ve 10 ana örnekte editoryal işaret var. `docs/claims/browser-demo-payload-verification.json` son veri hash’lerini kaydeder; eski browser dosyaları tarihsel ara sürümlerdir. `website/scripts/verify-demo-browser.mjs` mevcut Playwright kurulumu ile tekrar çalıştırılabilir. Bu kontrol klinik doğruluk onayı değildir.
- Paket farklarında 66 notun normalize cevap metni/medya işaretlemesi korunmuş,
  94 notta cevap/Extra değişmiştir. Etkilenen 72 referansın 36’sında cevap metni
  değişmiştir. Ayrıntılar `docs/claims/catalog-note-diffs.jsonl` ve
  `reference-note-diffs.jsonl`; `scripts/audit-catalog-claim-diffs.py --check`
  iki gerçek paketle karşılaştırır. Bu sayımlar klinik doğruluk onayı değildir.
- Website build/verify başarılı: 34 HTML, 33 sitemap URL’si, 72 arama girdisi,
  11 Node + 17 planlayıcı testi. Kök quality başarılı: 3.937 test, 5 atlanan.
  Chromium/WebKit’te 320/390/1440 px: 36 sayfa/genişlik ve 6 etkileşim senaryosu,
  taşma veya JS hatası yok. Fiziksel iPhone/VoiceOver testi yapılmadı.
- README’de yedi iddia kod/manifest/Apple belgeleriyle karşılaştırılıp daraltıldı. İsteğe bağlı hesap/sunucu, ad/e-posta/kullanıcı kimliği gizlilik bildirimi, sınırsız yeni kartlar ve FSRS’ye bağlı sıra sayısı açık yazılır. Dosya koruma ayarı fiziksel cihaz sonucu gibi anlatılmaz. `docs/claims/project-reviewed.jsonl` eski/yeni metinleri ve hash’leri saklar.
- SSS/Hakkımızda dosyalarının 99 metin alanı 164 konuma bağlı iddia/beyan/öneri birimine ayrıldı; 19 kod/kanıt grubu `docs/claims/website-copy-evidence.jsonl` içinde. 93 kod/test kapsamı, 8 sürüm sayımı, 21 eski ön değerlendirme, 14 yayıncı beyanı, 24 öneri/yönlendirme ve 4 operasyonel kanıt eksikliği ayrılır. Bu sayı bütün site veya tıbbi doğruluk onayı değildir. SSS’de güncelleme kimliği/türü, FSRS açma ve uyumlu tarayıcı koşulları açık yazılır. `scripts/render-website-copy-claims.py --check` alan/hash/rapor tutarlılığını denetler; karar üretmez.
- Son SSS/Hakkımızda tarayıcı kontrolü: iki motor × üç genişlikte 132 açılmış yanıt/schema eşleşmesi, her görünümde 15 bağlantı/fragment, arama/temizleme, dört paragraf ve dört ilke karşılaştırması geçti. Taşma/JS hatası yok; `docs/claims/browser-copy-verification.json` son kaynak/sayfa hash’lerini tutar. Önceki kart akışı testinin veri hash’leri bu içerik değişikliğiyle değişmedi; raporlar farklı kapsamlıdır.
- Canlı Vercel yolları erişilebilir; `tusankim.com` bu ortamda DNS ile
  çözümlenemedi. E-posta teslimi ve hekim editör onayı açık. Bu değişiklikler
  yereldir; deploy/commit/push yapılmadı. Ayrıntılar `claims.md` içindedir.

## 24 Kasım 2026 — Mobil, metin büyütme ve masaüstü yakınlaştırması

- Üst menünün kırılma noktası artık 1168px kapsayıcı ve metin boyutuna göre
  belirlenir; dar alanda yinelenen deneme çağrısı menüde kalır. Gerçek header
  yüksekliği bölüm kaydırmasını belirler; kısa yatay ekranda header ve rehber
  içindekiler alanı akışta kalır. Menü boyut değiştirirken görünür kontrole uyar.
- İki parçalı ana sayfa, rehber ve araç düzenlerinde gereksiz 12 sütun aralıkları
  kaldırıldı. Rehber kartları, planlayıcı seçenekleri ve puan sonuçları kullanılabilir
  alana ve yazı boyutuna göre sütun sayısını değiştirir. Sayısal hesaplamalar korundu.
- Ana sayfa referans tablosu dar alanda etiketli satırlar olur; tablo erişilebilirlik
  rolleri Chromium/WebKit'te korunur. Rehber tablolarında sabit satır ve metin
  kırpılması, filtrelerde daralan seçim alanları ve büyütülmüş kart düğmeleri düzeltildi.
- Son kaynaklarda 33 rota × 6 genişlik (320–2560px), 33 rota × 3 genişlikte
  %200 yazı, WebKit'te 80 görünüm ve Chromium'da gerçek %67–400 masaüstü zoom
  ile 64 görünüm: toplam 441 kontrol, taşma/kontrol kırpılması/JS hatası yok.
  Tüm son raporlar aynı kaynak SHA-256 özetiyle başlar ve biter.
- Üretim build/check/verify ve kök `npm run quality` geçti (3.836 test, 5 atlanan).
  Üretimde iki motorda menü/arama/kart/referans/puan/planlayıcı etkileşimleri,
  14 ek odak/yeniden boyutlandırma/kısa ekran/404 kontrolü geçti. Fiziksel iPhone,
  Safari uygulaması ve VoiceOver testi bu tur yapılmadı. Ayrıntılar ve görseller
  `output/website-responsive-2026-11-23/README.md` altında.

## 23 Kasım 2026 — İçeriği koruyan tasarım düzenlemesi

- 34 statik sayfanın görünür ana içeriği, bölüm sırası, bölüm ve başlık kimlikleri
  önceki üretim çıktısıyla karşılaştırıldı: metin veya bölüm kaybı yok. Yalnızca
  bağlantı sonlarındaki dekoratif oklar kaldırıldı; bütün araçlar ve veriler korundu.
- Belif Website `2c3b005` / `94659b7` ve Yemek Takibi `104fd175` / `ac6eb411`
  tasarım kararları esas alındı: ortak koyu/beyaz butonlar, 8px köşe, akıcı ve
  daha hafif başlıklar, beyaz/açık gri yüzeyler ve ince ayraçlar. Ticari font veya
  marka varlığı alınmadı. Anlam taşıyan grafik ve değerlendirme renkleri korundu.
- Ana sayfa ve çalışma rehberindeki dekoratif noktalar, kapsül eylemler,
  gradyanlar, renkli gölgeler, yükselen kartlar ve kaydırma reveal animasyonları
  kaldırıldı. Uygulama ekran görüntüleri sade bir zeminde gösterilir; ek fotoğraf
  telefon çerçevesi yüklenmez. Planlayıcının form ve sonuç grupları sadeleştirildi.
- Header, içerik ve footer aynı kapsayıcı kenarlarını kullanır. Mobil menü 960px
  altında açılır; CSS ve menüyü kapatan media sorgusu eşleşir. Menü bağlantıları
  ve butonlar en az 44px hedef taşır. Kenarlıksız kontroller hover sırasında yalnız
  renk değiştirir; hover kuralları işaretçi desteğine göre uygulanır.
- Son çağrı alanındaki negatif alt boşluk kaldırılarak footer'ın butonları
  örtmesi düzeltildi. Ders çözüm desteği satırları artık ilgili `/referanslar/?ders=`
  filtresini açar. Klavye odağı, arama, diyaloglar ve Reduce Motion korunur.
- `website` build: 0 hata/uyarı/ipucu; verify: 34 HTML, 33 sitemap URL'si,
  72 arama girdisi ve 1.195 referans kaydı başarılı. Kök `npm run quality` başarılı:
  3.836 test geçti, 5 test atlandı; iOS hazırlık ve kaynak kayıt denetimi geçti.
- Chromium: 33 rota × 6 genişlik (320/390/768/820/1024/1440px), taşma,
  başlangıç kayması, header/footer çakışması ve JS hatası yok. WebKit: ana sayfa,
  rehber, planlayıcı, referans ve puan sayfaları 320/390/820/1440px'de aynı
  kontrollerden geçti. Menü, site araması, kart cevabı/değerlendirme/ders seçimi,
  referans filtreleri, puan/%5 kesinti ve tablet demosu iki motorda da çalıştı.
  Üretim önizlemesinde 10 sayfa/genişlik kontrolü ve aynı altı etkileşim başarılı;
  planlayıcının profil/tarih/kapsam/haftalık düzen/hedef hatırlama/grafik birimi/
  ders sıralaması kontrolleri Chromium ve WebKit'te doğrulandı. 960/961/1024px
  header geçişi çakışmıyor; SSS hedefi 44×44px. Son üretim görselleri ve raporlar
  `output/website-design-2026-11-23/` altında. Fiziksel iPhone / VoiceOver kontrolü
  bu tur yapılmadı.

## 21 Kasım 2026 — Alt sayfaların okuma düzeni

- Referans kayıtları ince ayraçlı satırlara dönüştü. Filtreler ayrı bir alanda;
  eşleşme türü, açıklama ve katalog kimliği aynı hiyerarşide gösterilir. Tam veri
  yüklenemezse 24 statik örnek ve seçili filtreler kalır. HTTP/veri kontrolü ve
  zaman aşımı sonrası “Yeniden dene” aynı filtrelerle çalışır; klavye odağı korunur.
- 21 rehber `website/src/data/help-intros.ts` üzerinden kısa açıklama, üç başlangıç
  adımı, gerekli veri uyarısı ve üç ilgili rehber alır. Kaynak Markdown içerikleri
  korunur; ayrıntılar 2–5 konu grubunda yerel `details` ile açılır. Mobilde yazıdan
  önce 27 başlık sıralanmaz; her sayfada tüm rehberlerin tekrarı kaldırıldı.
  Eski bölüm bağlantıları doğru grubu açar. Yazılmış sabit kimlikler ile otomatik
  başlık kimliklerinin çakışması önlendi. Çalışma rehberinde depodaki gerçek iPhone
  görüntüsü isteğe bağlı açılır; önceki sürüme ait olduğu açıkça yazılır.
- Ürün SSS’si `/sss/`, teknik sorun giderme `/yardim/sss/` olarak ayrılır.
  Gereksiz sekme/arama popover’ı yerine kategorili soru listesi ve yerinde arama
  kullanılır. FSRS–SM-2 karşılaştırması doğrudan yanıtlandı. SSS, gizlilik ve
  koşullarda sen dili kullanılır. Yedi günlük iade vaadi site metinlerinden ve
  pazarlama taslaklarından kaldırıldı. Koşullardaki beta ve planlanan ₺50/ay bilgisi
  `ACCESS` kaynağından okunur; ücretli erişim başlamış gibi sunulmaz.
- Astro build: 31 sayfa, 0 hata/uyarı/ipucu. Website verify: beş test, tüm HTML,
  bağlantı hedefleri, benzersiz kimlikler, şema/sitemap ve referans verisi başarılı.
  21 rehberin tüm ayrıntıları 320px’de açılarak yatay taşma kontrol edildi; temel
  alt sayfalar 320/390/1280px’de taşmıyor ve olağan yüklemede kaymıyor. Referans
  HTTP 503 → yeniden deneme, filtre birlikteliği, SSS arama/boş sonuç, klavye ile
  açma, bölüm bağlantıları ve mobil menü kontrol edildi. Fiziksel iPhone ve
  VoiceOver kontrolü yapılmadı.
- Kök `npm run quality` mevcut `lib/studyPlanWizardScreen.test.ts` dosyasındaki
  84/95/101/103/105 TS2769 hatalarında durur; bu tur uygulama kodunu değiştirmez.
- Tek dosyalık önce/sonra karşılaştırması:
  `output/website-alt-pages-2026-11-21/once-sonra.html` (26 sayfa, 104 gerçek
  masaüstü/mobil ekran görüntüsü; önce sürümü `52b4c29b`).

## 21 Kasım 2026 — İstenen ürün bölümleri geri eklendi

Kullanıcının içerik düzeltmesiyle ana sayfa genişletildi. Önceki sade tasarım ve
Grup 3 veri/arama iyileştirmeleri korunur; aşağıdaki notlar güncel içerik sırasıdır.

- Ana sayfa: kısa ürün tanıtımı ve çalışan kart örneği, referans özeti, TUS hazırlık
  ve tercih ekosistemi, FSRS-6 / Kronometre / Anki açıklamaları, kuruluş hikâyesi,
  erişim ve cihazlar, kullanım rehberleri ve Instagram bağlantısı.
- Yeni parçalar `components/home/` içinde: `HomeEcosystem`, `HomeStudy`,
  `HomeAccess`, `HomeGuides`. Ekosistem sade bağlantı listesi kullanır. Tercih
  simülasyonu mevcut bir araç gibi sunulmaz; hazırlanmakta olduğu açıkça yazılır.
- Özellik örnekleri statik HTML/CSS’tir; canlı hesap, çalışan kronometre veya
  gerçek oturum verisi gibi gösterilmez. Başarı yüzdeleri, rakip fiyatları,
  unutma süresi iddiaları, yapay Instagram gönderileri ve yeni kaydırıcı yoktur.
- “Bir kere satın al” bölümünün işlevi geri geldi; kullanıcı mevcut beta ve fiyat
  bilgisinin korunmasını seçti. Bu nedenle tek seferlik satın alma veya tüm
  cihazlara otomatik erişim vaadi eklenmez. Güncel ücretsiz beta ve planlanan
  ₺50/ay metni, `ACCESS` ve mevcut uygulama şemasıyla aynı kaynaktan okunur.
  Kişisel destelerin dosyayla taşındığı, otomatik eşitlemenin olmadığı ve hazır
  TUS paketi ilerlemesinin cihazlar arasında aktarılamadığı belirtilir.
- `WhatsAppSupport.astro` geri eklendi. `config.ts` içindeki `WHATSAPP.enabled`
  `false`, URL boştur. Gerçek kanal URL’si ayarlanıp açıkça etkinleştirilmedikçe
  arayüze veya yapılandırılmış veriye WhatsApp bağlantısı çıkmaz.
- SSS yalnızca `/sss/` üzerindedir; üst menüye SSS bağlantısı eklendi. Ana sayfa
  soru listesini veya FAQPage şemasını çoğaltmaz.
- Eklenen içerikle HTML 29.328 bayt / 293 öğe oldu. Statik HTML bütçesi, bu açık
  kapsam değişikliği için 24 KB’den 32 KB’ye güncellendi; DOM sınırı 1.300,
  dış demo verisi ve metadata kontrolleri korunur. Yeni bölümler çalışma zamanı
  JavaScript’i veya ağdan yüklenen sosyal medya bileşeni eklemez.
- Astro derleme 31 sayfa, 0 hata/uyarı/ipucu. `npm run verify`: 31 HTML sayfası,
  30 sitemap URL’si, 56 arama girdisi, 1.195 referans kaydı ve içerik tarih testi
  başarılı; istenen bölümler ve gizli WhatsApp koşulu doğrulandı. Kök `npm run quality`, önceden mevcut
  `studyPlanWizardScreen.test.ts` 84/95/101/103/105 TS2769 hatalarında durur.
  Bu oturumda yerel tarayıcı erişimi yoktu; yeni düzenin görsel tarayıcı ve fiziksel
  iPhone / VoiceOver kontrolü yapılmadı.

## 21 Kasım 2026 — Grup 3: hız ve arama görünümü

Bu tur yalnızca raporun Grup 3 kapsamını tamamlar; önceki yerel sadeleştirme korunur.
Başlangıçtaki ana sayfa 31.119 bayt HTML ve 173 öğeydi; eski rapordaki 285,9 KB /
2.236 öğelik sürüm artık çalışma ağacında bulunmuyordu. Son çıktı 20.127 bayt ve
173 öğedir (HTML boyutunda %35,3 azalma). Ağır referans sekmeleri ve çalışma dozu
bölümü önceki sadeleştirmede kaldırılmıştı; yeniden eklenmedi.

- Demo kartlarının tüm verisi `data-cards` HTML özniteliğinden çıkarıldı. Statik
  `/data/demo-cards.json`, yalnızca istemcinin kullandığı 11 kart alanını sunar.
  İlk soru JavaScript olmadan okunabilir; veri isteği başarısız olursa yeniden deneme
  ve referans bağlantısı görünür. Kart açma, ders seçimi, değerlendirme ve klavye korunur.
- Ana sayfa/hesaplayıcı başlıkları zaten kısaydı. Uzun yardım başlıkları 58 karaktere
  sığmıyorsa yalnızca `| TusAnkim` son eki kullanılır; görünür yazı başlığı değişmez.
  Temel kavramlar ve destek açıklamaları genişletildi, referans açıklaması kısaltıldı.
  Tüm indekslenebilir sayfalar 58 karakter başlık ve 90–160 karakter açıklama kapısından
  geçer; ana sayfa, hesaplayıcı ve temel kavramlar için açıklama hedefi 120–155’tir.
- Ana sayfaya BreadcrumbList ve SoftwareApplication eklendi: yayıncı, özellikler,
  yardım bağlantısı ve depodaki gerçek iPhone çalışma ekranı kaydı kullanılır.
  Ekran görüntüsü yalnızca bağlantı açıldığında indirilir. Ücretsiz beta aktif tekliftir;
  ₺50/ay planı henüz başlamamış lansman açıklamasıdır. Görünür lansman açıklaması ve
  JSON-LD aynı `ACCESS` metnini kullanır; ücretli erişim başlamış gibi gösterilmez.
  Şemadaki ekran görüntüsü, depodaki `docs/app-store/screenshots/02-kart-soru.jpg`
  dosyasının değiştirilmemiş kopyasıdır; ilk yüklemede indirilmez.
- Destek ContactPage; gizlilik ve koşullar WebPage olarak tanımlanır. Dataset,
  2024/2026 kapsamını ve görünür JSON indirme bağlantısını içerir. Hesaplayıcı ile
  21 TechArticle, Organization yazarı/yayıncısı ve içerik geçmişinden tarih alır.
  Kişisel hekim kimliği bu turun kapsamında değildir.
- Tarih alanlarının çalışması için ortak git yardımcısı depo kökünden sorgular;
  bu düzeltme mevcut sitemap tüketicisine de yansır. Yayın tarihi ilk kayıtlı içerik
  revizyonu, güncelleme tarihi son bilinen kaynak değişikliğidir. Gerçek canlıya çıkış
  tarihi veya derleme günü uydurulmaz. Sığ kopyanın belirsiz sınır tarihleri atlanır;
  bu durumda doğrulama tam git geçmişi ister. İç içe çalışma dizini, sığ kopya,
  geçmişin tamamlanması ve geçmişsiz dizin bir geçici git deposuyla test edilir.
- 404 için canonical, Open Graph, Twitter ve tüm JSON-LD kaldırıldı; noindex korunur.
  Ana sayfada uzun SSS tekrarları yoktur; `/sss/` tam soru listesini korur ve ana
  sayfadan “Tüm sorular” bağlantısı alır.
- `verify-search-output.mjs`, boyut/DOM bütçesini, başlık/açıklamaları, JSON-LD’yi,
  fiyat metni uyumunu, SSS’nin tamlığını ve dış demo verisini `npm run verify` içinde denetler.

Doğrulama: `website` build 0 hata/uyarı/ipucu; verify 31 HTML / 30 sitemap URL’si
ve git tarih regresyonu başarılı. Üretim çıktısında yerel Chrome 1440, 390 ve 320px:
yatay taşma ve başlangıç kayması yok; cevap, değerlendirme, ders seçimi, Space tuşu
ve başarısız veri isteğinden yeniden denemeyle dönüş başarılı; JS hatası yok.
Fiziksel iPhone/VoiceOver çalıştırılmadı. Kök testler 3.535 başarılı / 5 atlanan;
`verify:ios` ve `check:budgets` başarılı. Kök `npm run quality`, önceden mevcut
`lib/studyPlanWizardScreen.test.ts` 84/95/101/103/105 TS2769 hatalarında durur.

Şema kaynakları: [SoftwareApplication](https://schema.org/SoftwareApplication),
[Dataset](https://schema.org/Dataset), [TechArticle](https://schema.org/TechArticle).

## 21 Kasım 2026 — Güncel sadeleştirme

Aşağıdaki ilk kurulum kaydı tarihsel bağlamdır. Güncel site, TusAnkim’in beyaz
kartlarını, açık gri yüzeylerini, ince ayraçlarını ve yeşil eylem rengini kullanır.
Yemek Takibi’nin kısa tanıtımı ve ferah iki sütunlu yerleşimi, Belif’in içerik
hiyerarşisi referans alındı. Ticari font ve marka görseli alınmadı.

- Ana sayfanın statik kart görseli ve ayrı demo bölümü tek çalışan kart örneğinde
  birleştirildi. Ders seçimi yerel `<select>` ile yapılır; 11 kart, cevap açma,
  dört değerlendirme, önceki/sonraki, klavye ve referans bağlantısı korunur.
  Önceden hesaplanan aralıklar canlı FSRS hesabı gibi sunulmaz; deneme yanıtları saklanmaz.
- Ana sayfa ürün tanıtımı, üç kısa özellik, ayrı referans özeti ve beta erişiminden
  oluşur. Güncel ücretsiz beta ve planlanan ücretli lansman açıkça ayrılır.
- Menü ve alt bilgi kısaltıldı. Referanslar / Puan Hesapla / Yardım üst menüdedir;
  diğer sayfalar alt bilgidedir. Mobil menü yerel diyalogla açılır.
- Referans gezgininde kutular ve tekrarlanan rozetler azaltıldı. Doğrudan / Dolaylı /
  Konu Kapsamı, 76/200 sınav öncesi ve 82/200 güncel katalog ayrımı, editör onay durumu,
  filtreler ve URL kapsamı korunur.
- Yardım merkezi sade bağlantı listesi kullanır. Hakkımızda ve SSS metinleri kısaltıldı;
  doğrulanmamış uzmanlık, performans ve başarı vaatleri çıkarıldı. Destek sayfası gerçek
  e-posta ve GitHub kanallarını gösterir; örnek WhatsApp numarası kaldırıldı.
- Puan hesaplayıcısının hesabı ve %5 kesinti kontrolü korunur. Geri sayım, dekoratif
  adımlar, henüz çalışmayan tercih simülasyonu kutusu ve kart çalışma reçeteleri çıkarıldı.
- Kullanılmayan `BeforeAfter`, `StoryBands`, `FsrsDoseCalculator`, `InstagramRail`,
  `SponsorsBand`, `DragScroll`, `CountdownBand`, `ReferenceShowcase`, `Scroller`,
  `SearchModal`, `SocialLinks` ve `FAQ` sarmalayıcısı kaldırıldı. SSS’nin kullandığı
  `FaqTabs` korunur. Sekme maskeleri ve gereksiz açılma animasyonları kaldırıldı.
  Tüketicisi kalmayan tanıtım SVG’leri, teklif/sponsor/Instagram/sınav verileri ve
  FSRS simülatörünün ön hesaplama betiği/verisi kaldırıldı. Paylaşım görseli sadeleştirildi.
- Derleme: 31 sayfa, 0 Astro hata/uyarı. `npm run verify`: 31 HTML sayfası, 30 sitemap
  URL’si, 56 arama girdisi ve 1.195 referans kaydı başarılı.
- Üretim çıktısında masaüstü ve 320px/390px düzen; kart açma, değerlendirme ve ders
  değiştirme; referansların sınav/ders/arama birlikte filtrelenmesi; hesaplayıcı girişleri,
  %5 kesinti ve geçersiz toplam uyarısı; yardım araması ve mobil menü kontrol edildi.
  Ana sayfa ve temel alt sayfalar 320px’de yatay taşmaz, ilk yükleme `scrollY=0`.
  Fiziksel iPhone / VoiceOver kontrolü yapılmadı.
- Kök `npm run quality`, önceden mevcut `lib/studyPlanWizardScreen.test.ts` satır
  84, 95, 101, 103 ve 105 üzerindeki `act` callback / `Promise<VitestUtils>` TS2769
  hataları nedeniyle tip kontrolünde durdu. Site değişiklikleri uygulama koduna dokunmaz.


---

## 1. Özet: Ne Yaptık?

Ana Expo / React Native uygulamasından tamamen izole, sıfır çalışma zamanı çatısı (no React/SPA runtime bloat) içeren, **Astro 7 + Tailwind CSS 3** tabanlı statik bir web sitesi (`website/`, **31 statik HTML sayfası**) inşa edildi.

### Oluşturulan Sayfalar ve Özellikler
| Rota | Dosya | İşlev |
| --- | --- | --- |
| `/` | `website/src/pages/index.astro` | Ana sayfa: Hero, 4'lü doğrulanmış kanıt şeridi (Belif `.stat-row`), 2027 TUS canlı geri sayım, 11 derslik kayıt gerektirmeyen canlı kart demosu (`#demo`), sınav/ders bazlı referans çubukları (`#referans-ozet`), gerçek `FSRS-6` günlük çalışma dozu simülatörü (`#calisma-dozu`), TUS ekosistemi, `StoryBands` (FSRS-6 / Kronometre / Anki uyumu), Fotoğraf Düzenleyici & Görsel Gizleme `BeforeAfter` kaydırıcı, Kurucu özeti, `PRICING_MODE` kontrollü fiyatlandırma & karşılaştırma tablosu, okul/kulüp ücretsiz hesap çağrısı, Instagram kullanım rayı, `SHOW_SPONSORS` kontrollü sponsorluk bandı, 7/24 WhatsApp bandı + kayan düğme, sekmeli SSS. |
| `/referanslar/`, `/referanslar/<branş>/`, `/kart-denemesi/` (kaldırıldı, 29 Kasım 2026) | `vercel.json` 301 | Referans sayfaları `/tus-cikmis-sorular-ve-analiz/`, kart denemesi `/#demo-bolumu` adresine yönlenir. `public/data/references.json` artık yayımlanmaz. Ana sayfada referans tablosunun yerinde tek bir konu kapsamı sayısı (%92,7) durur. |
| `/puan-hesapla/` | `website/src/pages/puan-hesapla.astro` | İnteraktif TUS Puan & Hedef Net Hesaplayıcı (Temel 100 + Klinik 100, 4 yanlış 1 doğru, güncel yönetmelik **`%5 Puan Kesintisi Uygula`** anahtarı, Klinik `%40/%60` ve Temel `%60/%40` ağırlık, 45 baraj kontrolü, tersine hedef puan net planlayıcı + 4 adımlı TUS tercih rehberi). |
| `/hakkimizda/` (eski `/kurucu/`, 301) | `website/src/pages/hakkimizda.astro` | Kurucumuzun yazısı, 4 editöryal kalite standardı ve veri kaynağı `website/src/data/founder.json`. |
| `/sss/` | `website/src/pages/sss.astro` | Kategorili, sekmeli ve anlık aramalı tam SSS sayfası (`website/src/data/faqs.json`). |
| `/yardim/` & `/yardim/[slug]/` | `website/src/pages/yardim/` | Kök depodaki `docs/user-guide/tr/*.md` (**21 Türkçe kılavuz**) dosyalarını derleme anında otomatik HTML'e dönüştüren yardım merkezi (`website/src/lib/helpDocs.ts`). Markdown içi görece `.md` linkleri otomatik `/yardim/<slug>/` rotalarına çevrilir. |
| `/gizlilik/`, `/kullanim-kosullari/`, `/destek/` | `website/src/pages/{gizlilik,kullanim-kosullari,destek}.astro` | KVKK / gizlilik, kullanım koşulları ve 7/24 WhatsApp + e-posta destek sayfaları. |
| `/arama-index.json`, `/sitemap.xml`, `/robots.txt`, `/404.html` | `website/src/pages/`, `website/public/` | 57 kayıtlık site içi arama indeksi (`SearchModal.astro`), özel Astro 7 uyumlu sitemap (30 URL, `/404` hariç), robots ve 404 sayfası. |

---

## 2. Neden Bu Mimariyi Seçtik? (Kritik Tasarım ve Mühendislik Kararları)

### 2.1. Neden İzole `website/` Klasörü + Astro 7 + Tailwind 3?
- Kök depo Expo SDK 57 / React Native 0.86 / Expo Router static web (`tusankim.vercel.app`) üzerine kuruludur. Pazarlama ve SEO sitesini React Native Web içine gömmek hem dev JS paket yükü (LCP/INP kaybı) hem de mevcut App Store / CI derlemesinde kırılma riski doğururdu.
- Belif canlı web sitesi (`/Users/bugra/Projeler/Pureko/Website-canli`, Astro 7.3 + Tailwind 3.4) sıfır JS yükü, yüksek SEO/Lighthouse performansı, katı CSP başlıkları ve Safari 16–17 `backdrop-filter` uyumu (`vite.build.cssMinify: 'esbuild'`) ile kendini kanıtlamış bir mimaridir.
- **Kök depo izolasyonu (bozulmamalı):**
  - Kök `tsconfig.json`: `"exclude": ["website"]` eklendi (`npm run typecheck` temiz kalır).
  - Kök `metro.config.js`: `WEBSITE` regex'i `config.resolver.blockList` listesine eklendi (Metro `website/node_modules` izlemez).
  - Kök `.gitignore`: `website/node_modules/`, `website/dist/`, `website/.astro/` hariç tutuldu.
  - Kök `docs/{index,privacy,support,terms}.html` ve `docs/app-store/metadata-tr.md` dosyalarına **dokunulmadı**; çünkü `scripts/verify-ios-readiness.mjs` ve GitHub Pages bunları kontrol eder.

### 2.2. Belif Bileşenleri Nasıl Kullanıldı ve Neler Bilerek Değiştirildi?
| Belif Kaynağı | TusAnkim Karşılığı | Neden Değiştirildi / Ne Düzeltildi? |
| --- | --- | --- |
| `astro.config.mjs`, `postcss.config.mjs`, `tailwind.css`, `schema.ts`, `sitemap.xml.ts`, `vercel.json` | Doğrudan `website/` içine taşındı | Astro 7 `@astrojs/tailwind` kullanmadığı için `postcss.config.mjs` + `tailwind.css` sırası korundu; `sitemap.xml.ts` Astro 7 yerleşik sitemap hatasına karşı korundu; LG/Beymen/Facebook meta etiketleri temizlendi. |
| `Sansa Pro` fontları | **ALINMADI** → `@fontsource/plus-jakarta-sans` | **Lisans sınırı:** `Sansa Pro` LG/belif'in ticari lisanslı fontudur; kesinlikle kopyalanamaz. `@fontsource/plus-jakarta-sans` (latin + latin-ext) yerel paketlenerek hem Türkçe `İ/ı/ğ/ş/ö/ü/ç` tam desteği hem sıfır dış font çağrısı (katı CSP) sağlandı. |
| `FaqTabs.astro` | Sıfırdan WAI-ARIA `tablist`/`tab`/`tabpanel` olarak yeniden yazıldı | Belif'in radyo-girdi yaklaşımında `global.css:596` klavye odağında tüm sekme etiketlerini aynı anda çerçeveliyordu. Yeni sürümde `hidden="until-found"` + `beforematch` + ok/Home/End tuşları var. |
| `CatalogFilters.astro` | Yalnızca UX deseni alındı → `referanslar.astro` | Belif sürümü 21 kozmetik DOM kartını gizliyordu; 1.195 TUS sorusunu ilk HTML'e gömmek yerine SSR'da 24 örnek kart basılıp tam veri `/data/references.json` üzerinden çekiliyor. |
| `BeforeAfter.astro`, `StoryBands.astro`, `Scroller.astro`, `Header.astro`, `Footer.astro` | Prop tabanlı temiz uyarlama | Kozmetik metinleri ve sabit `#01aef0` / `text-ink/45` (`3.19:1`, AA ihlali) kaldırıldı; `Header` ve `SearchModal` yerel `<dialog>` (`showModal()` + `closedby="any"`) standardına geçirildi. |
| `src/config.ts` | `website/src/config.ts` | Belif'in gerçek boolean anahtar deseni (`PUBLIC`, `LEGAL_PAGES`) üzerine TusAnkim anahtarları (`SHOW_SPONSORS`, `SHOW_PRICING_PROMO`, `PRICING_MODE`) kuruldu. |

### 2.3. Neden `<iframe>` Yerine Yerel Canlı Kart Demosu (`#demo`)?
- Kök `vercel.json` (`https://tusankim.vercel.app/`) güvenlik gereği `X-Frame-Options: SAMEORIGIN` başlığı gönderir; cross-origin `<iframe>` tarayıcı tarafından engellenir.
- Bu nedenle `#demo` (`LiveCardDemo.astro`) sıfır ağ gecikmeli, kayıt gerektirmeyen yerel HTML/JS kart inceleyicisi olarak yazıldı ve `"Tam Web Uygulamasında Dene"` düğmesi `https://tusankim.vercel.app/` adresini yeni sekmede açar.

### 2.4. Veri Doğruluğu, Telif ve Marka Sınırları (ASLA İHLAL ETME)
1. **Gerçek Katalog Rakamları (`assets/catalog/bka-manifest.json`):**
   - **9.575 kart · 7.721 not · 12 ders · 106 konu alt destesi.**
2. **Gerçek TUS Referans Rakamları (`docs/kartlar/referans-sistemi-2026-10-26/referanslar.json` & `RAPOR.md`):**
   - Son 6 TUS (`2024/1–2026/2`, **1.195 soru**): **521/1.195 (%43,6) çözüm desteği** (`333 Doğrudan` + `188 Dolaylı`) ve **1.108/1.195 (%92,7) konu kapsamı**.
   - **Sahip kararı (3 Aralık 2026):** Site yalnızca konu kapsamını (%92,7) gösterir. %43,6 çözüm desteği oranı ve ders ders Doğrudan/Dolaylı sütunları siteden kaldırıldı; geri eklenmez. `2026/2` için 76/200 → 82/200 sınav öncesi/sonrası kaydı korunur.
   - `2026/2` Ağustos TUS: güncel katalogda **82/200 (%41,0)** (`51 Doğrudan + 31 Dolaylı`); sınavdan 2 gün önceki `git a78ae1f` (21 Ağustos 2026) sürümünde doğrulanmış **76/200 (%38,0)**; konu kapsamı **192/200 (%96,0)**.
   - **Yasaklar (`RAPOR.md`):**
     - Eski masaüstü Excel rakamları (`822/1195`, `%77,5`) **asla kullanılmaz**.
     - ÖSYM soru metni, şıkları (`A)... E)`), `reaId`/TUSBuddy veya rakip kart metinleri **asla yayımlanmaz**.
     - `Konu İlişkili` kartlar çözüm desteğine katılmaz; ayrı "Konu Kapsamı" etiketiyle gösterilir.
     - Yapay zekâ destekli ön değerlendirme ve bağımsız hekim editör onay durumu şeffafça belirtilir; `2026/2` sınav sonrası güncellenen 6 soru (`T018, K039, K043, K050, K057, K078`) ayrı şeffaflık listesinde gösterilir.
3. **Katalog Paket Güvenliği:**
   - `website/public/` veya `website/dist/` içine **asla** ham `.apkg` / `.tuspack` konmaz.
   - `Cloze-AnKingMaster`, `Basic (type in the answer)-26ee6` not türü adları, `[sound:...]` ve doğrulanmamış ham `<img>` etiketleri `build-data.mjs` tarafından temizlenir ve `verify-site.mjs` tarafından denetlenir.
4. **Anki Marka & Ürün Gerçeği (`AGENTS.md` Kural #5):**
   - Her sayfanın alt bilgisinde *"TusAnkim bağımsız bir projedir; Anki veya Ankitects ile bağlantılı değildir."* beyanı zorunludur.
   - Uygulama bugün **iPhone + Web tarayıcı (Mac, Windows, iPad, Android tarayıcı)** üzerinde aktiftir; `.apkg`/`.colpkg` taşınabilirliği **kişisel desteler** içindir (`docs/user-guide/tr/17-tus-card-pack.md` gereği BKA paketi ilerlemesi dışa aktarılmaz). **Otomatik Bulut Eşitleme, Yerel Android Uygulaması ve TUS Tercih Simülasyonu** dürüstçe *"Yakında"* rozetiyle işaretlenmiştir.
5. **Güncel TUS Mevzuatı (`/puan-hesapla/`):**
   - Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği uyarınca puan kesintisi **`%5`** (eski `%2` değil) olarak uygulanır ve hesaplayıcıda etkileşimli `#puan-kesinti` (`× 0,95`) anahtarı vardır.
   - Puan ağırlıkları: **Klinik (K) = `%40 Temel + %60 Klinik`**, **Temel (T) = `%60 Temel + %40 Klinik`** (ÖSYM 2026-TUS 2. Dönem Başvuru Kılavuzu, 4.2).

### 2.5. WCAG 2.2 AA Renk Token Sistemi
Kök uygulamanın `constants/theme.ts` değerleri (ör. `#14998a`, `#d9661a`, `#858d92`) web'de metin/düğme üzerinde WCAG 2.2 AA (`4.5:1`) sınırının altında kaldığı için web'de görsel kimliği koruyan doğrulanmış AA karşılıkları tanımlandı (`website/tailwind.config.mjs`):

| Rol | Token | Hex | Doğrulanmış Kontrast |
| --- | --- | --- | --- |
| Ana CTA dolgusu (`#fff` metin) & vurgu linki | `teal` / `tealDark` | `#0e7469` / `#0b5e55` | `5.64:1` (`#fff`), `5.16:1` (`#f3f5f6`), `4.97:1` (`#e4f4f1`) |
| Yalnız grafik/kenarlık/ikon (metin dışı ≥3:1) | `tealGraphic` | `#14998a` | `3.53:1` (`#fff`) — **asla küçük metin/düğme dolgusu yapma** |
| Sıcak Kronometre/rozet metni | `warm` | `#a3430a` | `5.37:1` (`#fdf0e4` `warmTint`), `5.98:1` (`#fff`) |
| Ana & ikincil metin | `ink` / `inkMuted` | `#24292c` / `#596166` | `14.70:1` / `6.31:1` (`#858d92` yasak) |
| Demo derece düğmeleri (`Again / Hard / Good / Easy`) | `grade*` | `#b02c25` / `#8c4c07` / `#156d3e` / `#205b94` | Tümü kendi pastel zeminlerinde `>= 4.65:1` (`Easy`: `6.16:1`) |

---

## 3. Nasıl Yaptık? (Veri Boru Hattı ve Dosya Haritası)

### 3.1. Veri Üretim ve Doğrulama Boru Hattı
1. **`website/scripts/build-data.mjs`** (`npm run data:build`):
   - Kaynaklar: `../assets/catalog/bka-manifest.json`, `../assets/catalog/bka-tus-complete.apkg`, `../docs/kartlar/referans-sistemi-2026-10-26/referanslar.json`.
   - Çıktılar:
     - `website/src/data/generated/catalog.json` (12 ders, 106 alt deste özeti)
     - `website/src/data/generated/references-summary.json` (genel + sınav + ders istatistikleri + 24 SSR örnek kart)
     - `website/src/data/generated/demo-cards.json` (11 branşın tamamından `2026/2` sınav öncesi `a78ae1f` birebir `DOGRUDAN` eşleşen 11 Cloze kartı)
     - `website/public/data/references.json` (1.195 temizlenmiş referans kaydı, ~370 KB)
   - Güvenlik kapısı: Çıktıda `Cloze-AnKingMaster`, `<img>`, `<script>`, `reaId` veya ÖSYM şık deseni görürse derlemeyi anında durdurur.
2. **`website/scripts/precompute-fsrs.mjs`** (`npm run data:fsrs`):
   - Kök depodaki gerçek `../lib/fsrsSimulator.ts` (Anki 26.09.3 eşdeğeri `FSRS-6`, %90 hedef hatırlama) ile 5 kapsam (`all=9.575`, `temel=3.957`, `klinik=4.812`, `single=800`, `mega=27.341`) × 4 süre (`120/180/270/365` gün) × 6 günlük hız (`20/40/60/80/100/140`) matrisini önceden hesaplar ve `website/src/data/generated/fsrs-curves.json` dosyasına yazar.
   - **Önemli dal notu (`Havuz`):** `fsrs-curves.json` zaten önceden hesaplanıp repoya commit edilmiştir. `Havuz` dalında henüz `lib/fsrsSimulator.ts` bulunmadığı için `npm run build` ve `npm run verify` doğrudan bu hazır JSON'u kullanır; `npm run data:fsrs` yalnızca `lib/fsrsSimulator.ts` bulunan dalda (`master` / `tusbud_landing_page`) çalıştırılır.
3. **`website/scripts/verify-site.mjs`** (`npm run verify`):
   - `website/dist/` çıktısını 8 kategoride otomatik denetler: yasaklı `.apkg`/`.tuspack`, 31 HTML sayfası, CSS `-webkit-backdrop-filter` korunumu, yasaklı font/renk (`Sansa Pro`, `#858d92`, `#b85010`, `text-ink/45`), tek `<h1>` ve atlanmayan başlık sırası, `<summary>` içinde başlık yasağı, yerel `<dialog>` ARIA temizliği, tüm `<img>` etiketlerinde `alt`/`width`/`height`, kırık iç link/ham `.md` link yasağı, 30 URL'li `sitemap.xml`, 1.195 kayıtlık `references.json` bütünlüğü ve 2. tur regresyon kontrolleri.

### 3.2. Canlı Chromium Denetiminde Yakalanıp Çözülen Tuzaklar (Tekrar Bozmayın!)
1. **Hero'yu atlayan otomatik kaydırma:** `LiveCardDemo.astro` ilk açılışta `btn.scrollIntoView()` çağırınca tarayıcı Hero'yu geçip `#demo`'ya atlıyordu. **Çözüm:** İlk render'da kaydırma yok; sekme değişiminde yalnızca yatay `.tablist-scroll` kapsayıcısının `scrollLeft` değeri güncelleniyor (`scrollY === 0` korunur).
2. **Açılmış demo kartında `Kolay` kontrast düşüşü:** `opacity-90` ile `#2b6eab` zemin üzerinde `3.89:1`'e düşüyordu. **Çözüm:** `gradeEasy: '#205b94'` (`6.16:1`) ve derece metinlerinde `opacity-*` yasağı.
3. **`warm` rozet kontrastı:** `#b85010` rengi `#fdf0e4` (`warmTint`) üzerinde `4.47:1` ile AA'yı 0.03 puanla kaçırıyordu. **Çözüm:** `#a3430a` (`5.37:1`).
4. **Demo kartı ↔ `Ölçülen TUS bilgisi` birebir uyumu:** İlk sürümde 5 branşta aynı sorunun yan kartı seçilmişti. 2. turda 5 branş da birebir aynı bilgiyi ölçen sınav öncesi `DOGRUDAN` kartlarla değiştirildi (`T050`, `T067/1604579032901`, `T094`, `K075`, `K083`).
5. **`LiveCardDemo` `Space` çakışması & odak aktarımı:** `Space` tuşu artık yalnızca kart alanı odaktayken cevabı açar (`Önceki`/`Sonraki`/sekme düğmelerini gasp etmez); cevap açıldığında odak `İyi` düğmesine, puanlama sonrası `Cevabı Göster`'e aktarılır.
6. **`CountdownBand` 60sn `aria-live` spam'i:** Dakikada bir güncellenen sayılar `aria-live` dışına alındı; yalnızca kullanıcı sınav sekmesini değiştirdiğinde duyuru yapan `data-cd-announce` eklendi ve `role="tablist"` yerine `role="group"` + `aria-pressed` kullanıldı.
7. **Tablet `768px` FSRS `<select>` kırpılması & mobil `44px` hedefler:** Kontroller `sm:grid-cols-2 xl:grid-cols-3`, hız düğmeleri `grid-cols-3 sm:grid-cols-6` yapıldı; `/yardim/[slug]/` içindekiler/rehber listesi, `#target-score` kaydırıcısı ve alt bilgi bağlantıları mobilde `>= 44px` dokunma yüksekliğine çıkarıldı.
8. **SSR ↔ Hidrasyon `aria-live` sessizliği:** `FsrsDoseCalculator.astro` ve `puan-hesapla.astro` başlangıç metinleri/SVG eğrileri SSR'da birebir hesaplanır; ilk yüklemede `aria-live="polite"` tetiklenmez.

---

## 4. Başka AI Ajanları İçin Çalışma ve Güncelleme Rehberi

### Günlük Komutlar
```bash
# 1. Bağımlılık kurulumu (ilk seferde)
cd website && npm ci

# 2. Geliştirme sunucusu
cd website && npm run dev

# 3. Üretim derlemesi + tam otomatik doğrulama
cd website && npm run build && npm run verify

# 4. Katalog veya referanslar.json değiştiyse verileri yenile
cd website && npm run data:build
# (FSRS simülatörü olan master/tusbud dalındaysan:)
cd website && npm run data:fsrs

# 5. Kök depo regresyon kontrolü (zorunlu)
npm run quality
```

### Tek Dosyadan Yönetilen İş/Pazarlama Ayarları
| Değişiklik | Dosya |
| --- | --- |
| WhatsApp numarası, App Store URL, e-posta, domain, `PUBLIC`, `SHOW_SPONSORS`, `SHOW_PRICING_PROMO`, `PRICING_MODE` (`'launch-promo'` / `'free-beta'`) | `website/src/config.ts` |
| Fiyat kartları, karşılaştırma tablosu, `freeBeta` modu, okul/kulüp programı | `website/src/data/offer.json` |
| Kurucu adı, TUS derecesi, fotoğrafı, mektubu ve 4 editöryal ilke | `website/src/data/founder.json` |
| 2027/2028 TUS tarihleri ve başvuru/sonuç takvimi | `website/src/data/exams.json` |
| Sponsor/iş birliği kayıtları (`SHOW_SPONSORS = true` ile açılır) | `website/src/data/sponsors.json` |
| SSS soruları ve kategorileri | `website/src/data/faqs.json` |
| Instagram kullanım kartları | `website/src/data/instagram.json` |

### Vercel yayını

Kök Vercel projesi `master` dalından iki statik siteyi derler. Tanıtım sitesi
`https://tusankim.vercel.app/` adresinde, Expo uygulaması aynı alan adındaki
`/uygulama/` yolunda açılır. Eski uygulama bağlantıları yeni yola yönlenir.
Tarayıcı koleksiyonları aynı origin'deki IndexedDB'de kalır. PWA manifesti ve
service worker güncelleme adresi kökte kalır, çevrimdışı uygulama dosyaları
`/uygulama/` altında önbelleğe alınır. Kök yapılandırmanın `buildCommand`
komutu yerel dağıtım çıktısını da üretir.

### Yayına Almadan Önce Kalan İçerik/Altyapı Adımları
1. `website/src/config.ts`: `905000000000` yer tutucu numarasını canlı WhatsApp Business hattıyla, `appStoreUrl` alanını canlı App Store linkiyle değiştirin.
2. `website/src/data/founder.json`: Kurucu hekimin gerçek adı, TUS derecesi ve portre görselini ekleyin.
3. `tusankim.com` DNS bağlandığında Vercel'de **Root Directory = `website`** olacak şekilde ayrı bir statik proje olarak yayınlayın (`website/vercel.json` güvenlik başlıklarını otomatik uygular).
4. Gerçek iPhone Safari + VoiceOver üzerinde kısa bir `BeforeAfter` kaydırma ve klavye/ekran okuyucu smoke testi yapın.

---

## 5. Doğrulama Kaydı (Son Durum)
- `cd website && npm run build && npm run verify`: `astro check` **0 hata / 0 uyarı / 0 ipucu**, **31 sayfa**, tüm WCAG/MWG/CSP/bütünlük kontrolleri yeşil.
- Canlı headless Chromium denetimi (`1440px`, `1024px`, `768px`, `375px`, `320px`): **0 JS hatası, 0 HTTP 4xx/5xx hatası, 0 yatay taşma, ilk yüklemede `scrollY === 0`, 0 WCAG AA kontrast ihlali (açılmış demo kartı dâhil), 0 mobil küçük dokunma hedefi.**
- Kök depo `npm run quality`: `tsc --noEmit` temiz, **3.374 Vitest testi geçti**, `verify:ios` geçti.


## 6. Web hareket sistemi (2026-11-24)

- Süreler ve eğriler `lib/motion.ts` kaynağından `website/src/layouts/Layout.astro`
  tarafından CSS değişkenlerine çevrilir; `dialog::backdrop` üzerinde de açıkça tanımlanır.
  Referanslar: Hisse Analizi `0fb5221` / `800b587`, Yemek Takibi `1dc787d3`,
  TusAnkim mobil `3f7a7de1` / `7c7bad41`, Belif `d3e9e78` / `069fb8e`.
- `website/src/styles/motion.css`: etkin düğmeler ve planlayıcı seçimleri %97 / 150 ms
  basma geri bildirimi verir. Native select korunur; alan ve gezinme çizgisi kısa geçişlerle
  yanıt verir. Kart cevabı, puan, sayaç ve hesaplama sonuçları animasyon beklemez.
- `website/src/lib/dialogMotion.ts` ve `styles/dialog-motion.css`: native arama penceresi
  %95 ölçekten 200 ms'de, yan menü sağ kenardan 260 ms'de açılır. Çıkışlar %80 sürededir;
  native modal, perde ve odak koruması çıkış bitene kadar kalır. Escape, backdrop ve kapat
  aynı yolu kullanır; Ctrl/Cmd+K aramanın devam eden kapanışını tersine çevirebilir.
- `styles/disclosure-motion.css`: FAQ, yardım ve planlayıcı details içerikleri destekleyen
  tarayıcılarda 200/160 ms açılır/kapanır. Yardım bölüm seçicisi sayfayı itmeden ölçeklenir.
  Intrinsic-size geçişi desteklemeyen tarayıcılar native details davranışını sürdürür.
  Reduce Motion açıkken hareket kaldırılır; hash, Find-in-Page ve JS'siz details korunur.
- Doğrulama: Astro check 0 hata/uyarı/ipucu; üretim build + verify 34 HTML sayfası ve
  33 sitemap URL'sinde geçti. Chrome ve yerel WebKit motorunda gerçek giriş/çıkış,
  perdeyle kapama, odak dönüşü, kapanışı yeniden açma ve canlı Reduce Motion kontrol edildi.
  Yardım hash'i, planlayıcı basma/seçim, native FAQ açma/kapama ve JS'siz FAQ ayrıca doğrulandı.
  WebKit üretim çıktısında sıfır çalışma zamanı hatası verdi; geliştirme HMR modül hatası
  üretim çıktısında tekrarlanmadı. Bu kayıt fiziksel iPhone/VoiceOver testi yerine geçmez.
- Son kök `npm run quality`: TypeScript temiz; 3.836 test geçti, 5 test atlandı; iOS
  yapılandırması ve kaynak kayıt doğrulaması geçti.

## 7. Çalışma planı asistanı (2026-12-04; 27 Aralık 2026'dan beri `/calisma-plani/` sayfasında)

- Üç soruluk plan asistanı:
  `src/components/planner/PlanAssistant.astro` (işaretleme), `src/scripts/planAssistant.ts` (mantık),
  `src/styles/plan-assistant.css` (bütün kurallar `.pa` altında), `public/icons/plan.svg` (simgeler),
  `public/images/maskot/*.webp` (ayı pozları, 496 px).
- Bütün sayılar `/calisma-plani/` ile aynı `runPlanner` çekirdeğinden gelir; betik kendi hesabını yapmaz.
- “Web uygulamasında aç” bağlantısı planı `…/uygulama/card-plan?gun=&hiz=&hafta=&hedef=&kapsam=[&dersler=]`
  adresiyle uygulamaya taşır. Site hiçbir ayarı değiştirmez; onay ve geri alma uygulamadadır.
- Bölümün metni “sen” dilindedir (ayı okura konuşur). Site sahibi bunu 5 Aralık 2026’da seçmiştir;
  `docs/YAZIM_DILI.md` içindeki istisna maddesine bakılır. Kurumsal dil sürümü silinmiştir.
  `?padim=2|3|plan` denetim için ileri bir adımı doğrudan açar.
- Bölüm yeni `<section>`, `<header>` ya da `<iframe>` eklemez; ana sayfa 82.184 bayt, 973 öğedir
  (sınır 88.000 bayt, 1.300 öğe). Sayfa açılışında kaydırma yapılmaz; telefonda yalnız okurun
  “Devam” dokunuşu bölümü başa alır. Bütün denetimler en az 44 px yüksekliğindedir.

## 8. Ortak sayfa başı (27 Aralık 2026)

- Ana sayfa ve 404 dışındaki 58 sayfanın başlığı `src/components/PageIntro.astro` parçasından gelir:
  başlık logonun sol kenarından, aynı yükseklikten ve aynı kalınlıkta başlar. Bağlantı ya da kalın yazı
  içeren giriş metni `lead` yuvasına, tarih satırı, arama kutusu ve sayılar parçanın içine yazılır.
- Yazı ağırlıklı sayfalarda (TUS Yazıları, yardım yazıları, Hakkımızda, Gizlilik, Kullanım Koşulları) gövde
  `src/components/ReadingBody.astro` içindedir: 42rem genişliktedir, başlığın altından başlar; paragraf, liste,
  tablo ve çizgi aynı sağ kenarda biter. Yazı masaüstünde 18 px, telefonda 16 px'tir.
- `scripts/pageIntro.test.ts` sayfanın kendi `<h1>` öğesini yazmasını ve dar metin sütununu ortalamasını reddeder.
- Sayfa sonu (28 Aralık 2026): son içerik ile altbilgi arası her sayfada 80 px, telefonda 56 px'tir; bölümler arası da
  aynıdır. Başlık bloğunun altındaki ilk bölüm 56 px, telefonda 40 px aşağıdan başlar (`global.css`, `page-body*`).
  Ölçü, Doping Hafıza, TUSDATA, TUSEM, Kunduz, Brainscape, AnkiHub ve Khan Academy sayfalarının ölçümüyle seçilmiştir:
  sayfa sonu boşluğu çoğunlukla 40–136 px, masaüstü altbilgisi çoğunlukla 430–820 px'tir (bizde 625 px).

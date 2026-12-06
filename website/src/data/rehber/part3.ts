import type { RehberArticle } from './types';

export const REHBER_PART_3: RehberArticle[] = [
  {
    slug: 'tus-calisirken-dogru-bilinen-7-yanlis',
    order: 6,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'Çalışma Planı',
    tone: 'Markasız',
    questionH1: 'TUS çalışırken doğru bilinen 7 yanlış nedir?',
    mythHeading: 'Kurul alışkanlıkları ve büyük sayılar',
    truthHeading: '7 yanlış ve doğruları',
    seoTitle: 'TUS çalışırken doğru bilinen 7 yanlış | TusAnkim',
    seoDescription:
      'TUS çalışırken doğru bilinen 7 yanlış: pasif okuma, mega deste, kartları bir kez okuyup geçmek ve tekrarları son aya biriktirmek. Her birinin doğrusu.',
    directAnswer:
      'TUS hazırlığında sık yapılan yanlışlar pasif okuma, bitirilemeyecek büyüklükte deste seçimi, konunun kartı olmasının soruyu çözmeye yeteceğinin düşünülmesi ve tekrarların son aya biriktirilmesidir. Yedi yanlışın her biri aşağıda verideki karşılığıyla birlikte açıklanmaktadır.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: kurul sınavından önceki hafta notları birkaç kez hızlıca okumak TUS için de yeterlidir. “%97 referans” ya da “30.000 kart” gibi büyük sayıların da başarının ölçüsü olduğu düşünülmektedir. Kalabalık tekrar kuyruğundan çekinip tekrarları ertelemek ve yalnızca yeni konu okumak da yaygın bir çalışma biçimidir.',
    ],
    truthParagraphs: [
      'Birinci yanlış, konunun soru sorulup cevap hatırlanmaya çalışılmadan pasif olarak okunmasıdır. Aktif hatırlama, soru sorulup cevabın hatırlanmaya çalışıldığı çalışma biçimidir ve araştırmalar aktif hatırlamanın pasif çalışmadan çok daha etkili olduğunu göstermektedir. İkinci yanlış, bitirilemeyecek büyüklükte bir mega destenin seçilmesidir. TusAnkim’in FSRS-6 simülasyonunda 27.341 kartlık deste günde 60 yeni kartla 270 günde yalnızca %55,9 oranında açılmakta ve o gün tekrar 198 dakika sürmektedir. 9.575 kartlık deste ise aynı tempoda 160 günde bitmekte ve 270. günde günlük süre 50 dakikaya inmektedir.',
      'Üçüncü yanlış, kartları yalnızca bir kez okuyup geçmektir. Konu kapsamı, konusunu işleyen bir kart bulunan soruların oranıdır. [Son 6 TUS’un 1.195 sorusu için yapılan analize](/tus-cikmis-sorular-ve-analiz/) göre konu kapsamı %92,7’dir (1.108/1.195); 2026/2’de bu oran %96,0’dır (192/200). Kartların bu kapsamı sınava taşıması için kartlar FSRS-6 tekrarlarıyla düzenli çalışılır; konunun yanında ilk tetkik, ilk tedavi, kontrendikasyon ve ayırıcı tanı da tekrar edilir.',
      'Dördüncü yanlış Temel Bilimleri sonraya bırakmaktır, oysa 2026-TUS 2. dönem başvuru kılavuzuna göre Klinik Tıp Puanının %40’ı Temel testin standart puanından gelmektedir. Beşinci yanlış tekrarları erteleyip son aya biriktirmektir. Altıncı yanlış, en sevilen derslerde fazla zaman geçirip diğerlerini ihmal etmektir: konu kapsamı Mikrobiyoloji ve Farmakolojide %97,2 iken Genel Cerrahide %86,7, Küçük Stajlarda %86,5’tir. Kapsamı görece düşük bu derslerde kartların yanına vaka sorusu ve klinik algoritma eklenir. Yedinci yanlış hedef hatırlama oranını %95–98’e çıkarmaktır. Hedef hatırlama oranı %90’ın üzerine çıktığında iş yükü çok hızlı artmakta, %97’nin üzerinde ise ağırlaşabilmektedir.',
    ],
    table: {
      caption: 'TUS hazırlığında doğru bilinen 7 yanlış ve verideki karşılıkları',
      headers: ['Yaygın yanlış', 'Gerçekte ne olur?', 'Doğrusu'],
      rows: [
        ['1. Kitabı baştan sona pasif okumak', 'Tanıdıklık hissi verir, hatırlamayı ölçmez', 'Kart ve soruyla aktif hatırlama yapılır'],
        ['2. En büyük (30.000+) desteyi seçmek', 'Günde 60 kartla 1 yılda bitmez', 'Bitirilebilir büyüklükte bir deste tamamlanır'],
        ['3. Kartları bir kez okuyup geçmek', 'Son 6 TUS’ta konu kapsamı %92,7; tekrar edilmeyen kart unutulur', 'Kartlar FSRS-6 tekrarlarıyla düzenli çalışılır'],
        ['4. Klinik için Temel’i boşlamak', 'Klinik puanın %40’ı Temel standart puanından gelir', 'Temel ve Klinik tekrarları birlikte yürütülür'],
        ['5. Günlük tekrarları biriktirmek', 'Bekleyen tekrar kuyruğu büyür', 'Yeni kart durdurulur, önce vadesi gelen tekrar bitirilir'],
        ['6. Zayıf branşları ertelemek', 'Genel Cerrahi ve Küçük Stajlarda konu kapsamı görece düşüktür', 'Zayıf alt konulara kart eklenir'],
        ['7. %95+ hedef hatırlama seçmek', '%90’ın üzerinde iş yükü hızla artar', 'Varsayılan %90 hedefi korunur'],
      ],
    },
    actionSteps: [
      'Çalışma süresinin en az yarısı okumaya değil, kart ve soru çözmeye ayrılmalıdır.',
      '11 branşın referans sayfalarında “yalnız konu” oranı yüksek olan branşlar belirlenmeli ve bu branşlarda hedefli soru çözülmelidir.',
      'Deneme yanlışları bekletilmeden kısa karşılaştırma kartlarına çevrilmelidir.',
      'Hedef hatırlama oranı değiştirilmeden önce yeni oranın günlük yüke etkisi Deste Seçenekleri’ndeki simülatörle incelenmelidir.',
    ],
    boundaryNote:
      'Örnek oranlar TusAnkim’in son 6 TUS (2024/1–2026/2) ön değerlendirme verisine ve FSRS-6 simülasyonuna dayanmaktadır. Adayların ön bilgisi farklı olduğu için sonuçlar kişiden kişiye değişmekte olup bu yazı tıbbi veya resmî danışmanlığın yerini tutmamaktadır.',
    sources: [
      {
        label: 'SRS Benchmark — FSRS ve SM-2 tahmin isabeti karşılaştırması',
        url: 'https://github.com/open-spaced-repetition/srs-benchmark',
        publisher: 'Open Spaced Repetition',
      },
      {
        label: 'TusAnkim — TUS çıkmış soru analizi (son 6 sınav, 1.195 soru)',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
      {
        label: 'Cepeda ve ark. (2006), Distributed practice in verbal recall tasks',
        url: 'https://doi.org/10.1037/0033-2909.132.3.354',
        publisher: 'Psychological Bulletin',
      },
    ],
    relatedLinks: [
      { label: 'TUS’ta kaç kart çalışılmalı?', href: '/rehber/tusta-kac-kart-calisilmali/' },
      { label: 'TUS puanı nasıl hesaplanır?', href: '/rehber/tus-puani-nasil-hesaplanir/' },
      { label: '11 dersin referans analizi', href: '/tus-cikmis-sorular-ve-analiz/' },
    ],
    keywords: 'tus doğru bilinen yanlışlar pasif tekrar mega deste son ay yığılma',
  },
  {
    slug: 'tusankim-ucretsiz-mi-nasil-kullanilir',
    order: 7,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'FSRS-6 ve Uygulama',
    tone: 'Markalı',
    questionH1: 'TusAnkim ücretsiz mi, iPhone’da ve web’de nasıl kullanılır?',
    mythHeading: 'Fiyat ve cihazlarla ilgili yanlış bilinenler',
    truthHeading: 'Planlar, cihazlar ve veriler',
    seoTitle: 'TusAnkim ücretsiz mi? Fiyatlar ve kullanım | TusAnkim',
    seoDescription:
      'TusAnkim ücretsiz mi? Ücretsiz plan 0 TL (günde 100 kart reklamsız), Gold aylık 100 TL, 9.575 kartlık Çalışma Kartları tek seferlik 2.000 TL.',
    directAnswer:
      'Evet, TusAnkim’in ücretsiz planı 0 TL’dir ve günde 100 kart reklamsız çalışılabilmektedir; limit aşıldığında çalışma sürmekte, kartların arasına reklam girmektedir. Aylık 100 TL olan Gold, reklamı ve kart limitini kaldırmaktadır. Tek seferlik 2.000 TL olan Çalışma Kartları ise Gold’daki her şeye ek olarak 9.575 hazır karta ömür boyu erişim ve destek taleplerinde öncelik içermektedir.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: hazır kart paketi ücretli olduğu için uygulamanın tamamı ücretlidir. Kişisel ya da Anki’den aktarılan desteleri çalışmak için de abonelik gerektiği sanılmaktadır. iPhone ve web sürümlerinin farklı özelliklere sahip olduğu ve internet kesildiğinde çalışma verilerine ulaşılamayacağı da düşünülmektedir.',
    ],
    truthParagraphs: [
      'TusAnkim, iPhone’da ve web’de birlikte çalışan bir aralıklı tekrar uygulamasıdır. Hesap açıldığında kartlar, tekrar geçmişi ve Kronometre oturumları iPhone ile web arasında senkronize edilir; hesap açılmazsa veriler yalnızca kullanıcının cihazında saklanır. Web sürümü Mac, Windows, iPad ve Android tarayıcılarında tusankim.vercel.app/uygulama adresinden açılır. Sitedeki 11 canlı deneme kartında kart düzeni uygulamayı açmadan incelenebilir. Android uygulaması ve TUS Tercih Simülasyonu ise geliştirme aşamasındadır.',
      '**Ücretsiz (0 TL):** FSRS-6, Kronometre ve seçili demo soruları açıktır. Bu planda kişisel desteler ve notlar oluşturulabilmektedir. Kişisel desteler [.apkg ve .colpkg paketleri](/yardim/ice-disa-aktarma/) ve CSV/TSV dosyalarıyla içe ve dışa aktarılabilmektedir. **Gold (aylık 100 TL):** Gold, ücretsiz plandaki özelliklere ek olarak internetsiz çalışma ve cihazda otomatik yedek içerir. Hesapla iPhone–web senkronizasyonu bütün planlarda açıktır. **Çalışma Kartları (tek seferlik 2.000 TL):** BKA TUS koleksiyonunda 12 ders, 7.721 not ve 106 konu alt destesi yer almaktadır. Kartların 3.957’si Temel, 4.812’si Klinik, 806’sı Deneme ve Soru kartıdır.',
      'Uygulamanın bütün ekranları 21 Türkçe Yardım rehberinde adım adım anlatılmaktadır. Tıp fakültesi öğrenci toplulukları, çalışma grupları ve dönem temsilcileri iş birliği için destek@tusankim.com adresine başvurabilmektedir. Ücretsiz erişim gibi koşullar başvuru sahibiyle birlikte belirlenmektedir. Teknik sorunlar ve kart düzeltme önerileri de aynı adrese kart kimliğiyle bildirilebilmektedir.',
    ],
    table: {
      caption: 'TusAnkim’in üç planı: fiyat, reklam, kart erişimi ve platform durumu',
      headers: ['Özellik', 'Ücretsiz (0 TL)', 'Gold (aylık 100 TL)', 'Çalışma Kartları (2.000 TL, tek seferlik)'],
      rows: [
        ['Reklam ve kart limiti', 'Günde 100 kart reklamsız; limit aşılınca reklam', 'Reklam yok, kart limiti yok', 'Reklam yok, kart limiti yok'],
        ['Seçili demo soruları', 'Açık', 'Açık', 'Açık'],
        ['BKA TUS 9.575 kart paketi', 'Dahil değil; seçili demo sorularıyla incelenebilir', 'Dahil değil; seçili demo sorularıyla incelenebilir', '9.575 kart · 12 ders · 106 alt deste, ömür boyu erişim'],
        ['Kişisel .apkg / .colpkg', 'Kayıpsız içe ve dışa aktarma', 'Kayıpsız içe ve dışa aktarma', 'Kayıpsız içe ve dışa aktarma'],
        ['FSRS-6 ve Kronometre', 'Açık', 'Açık', 'Açık'],
        ['İnternetsiz çalışma ve otomatik yedek', '—', 'Var', 'Var'],
        ['Destek taleplerinde öncelik', '—', '—', 'Var'],
        ['Platform', 'iPhone ve web · hesapla senkronizasyon', 'iPhone ve web · hesapla senkronizasyon', 'iPhone ve web · hesapla senkronizasyon'],
      ],
    },
    actionSteps: [
      'Plan seçilmeden önce web uygulamasındaki seçili demo soruları çözülerek kart düzeni incelenmelidir; iPhone’da uygulama Safari ile açılmalıdır.',
      'Hazır .apkg ya da .colpkg destesi olan kullanıcılar desteyi İçe Aktar ekranından eklemeli ve FSRS-6’yı Deste Seçenekleri’nden açmalıdır.',
      'Fiyatlar değişebildiği için satın almadan önce güncel planlar [Fiyatlar](/fiyatlar/) sayfasından kontrol edilmelidir.',
    ],
    boundaryNote:
      'TusAnkim bağımsız bir projedir; Anki veya Ankitects ile bağlantılı değildir. Tanıtım sitesinde takip çerezi veya analitik betiği çalışmamaktadır.',
    sources: [
      {
        label: 'TusAnkim — İçe ve dışa aktarma kılavuzu (.apkg / .colpkg)',
        url: '/yardim/ice-disa-aktarma/',
        publisher: 'TusAnkim',
      },
      {
        label: 'Apple Complete File Protection (NSFileProtectionComplete)',
        url: 'https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.default-data-protection',
        publisher: 'Apple Developer',
      },
    ],
    relatedLinks: [
      { label: 'Hızlı başlangıç rehberi (21 kılavuz)', href: '/yardim/hizli-baslangic/' },
      { label: 'Destek ve iletişim', href: '/destek/' },
      { label: 'Sıkça sorulan sorular', href: '/sss/' },
      { label: 'Hakkımızda', href: '/hakkimizda/' },
    ],
    keywords: 'tusankim ücretsiz mi fiyat 2000 tl 50 tl reklam kaldırma demo iphone web',
  },
  {
    slug: '5-sinif-intorn-son-1-ay-tus-programi',
    order: 8,
    published: '2026-11-23',
    updated: '2026-12-02',
    category: 'Çalışma Planı',
    tone: 'Markasız',
    questionH1: '5. sınıf, intörn ve son 1 ay için TUS çalışma programı nasıl kurulur?',
    mythHeading: 'Tek tip çizelgelerin sorunu',
    truthHeading: 'Döneme göre program',
    seoTitle: '5. sınıf, intörn ve son 1 ay TUS programı | TusAnkim',
    seoDescription:
      '5. sınıf, intörn ve son 1 ay için TUS çalışma programı: günlük yeni kart sayısı, tekrara ayrılacak süre ve 9.575 kartın hangi tempoda bitirileceği.',
    directAnswer:
      'TUS çalışma programı adayın bulunduğu döneme göre değişmektedir. Bu yazıdaki örnek planda 5. sınıfta günde 25–35, intörnlükte ve nöbetli dönemde günde 40–50 yeni kart açılmaktadır. Son 1 ayda yeni kart açılmamakta, yalnızca tekrarlar, deneme yanlışları ve zayıf branşlar çalışılmaktadır.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: “günde 10 saat konu okuma” gibi tek tip bir çizelge nöbet ve staj takvimine de uymaktadır. 5. sınıfta yalnızca ders notu okunmasının, intörnlükte ise bütün Temel ve Klinik kitaplarının sıfırdan bitirilmesinin gerektiği düşünülmektedir. Son 1 ayda yeni kaynak ya da yeni deste eklemenin eksikleri kapatacağı da sıkça önerilmektedir.',
    ],
    truthParagraphs: [
      'TusAnkim’in FSRS-6 simülasyonuna göre 9.575 kartlık deste günde 60 yeni kartla 160 günde bitmektedir. 270. günde günlük tekrar 187 karta (50 dk) inmektedir. Tekrarlar birikip geride kalındığında varsayılan olarak en uzun süredir bekleyen kartlar öne alınmaktadır; uzun bir aradan sonra çalışmaya dönmek de baştan başlamayı gerektirmemektedir.',
      '5. sınıfta amaç tam hızda çalışmak değil, sürdürülebilir bir temel kurmaktır. Klinik stajlar (Dahiliye, Pediatri, Genel Cerrahi, Kadın Doğum, Küçük Stajlar) sürerken planda günde 25–35 yeni kart ve iki adet 45/10 dakikalık Kronometre bloğu yer almaktadır.',
      'İntörnlükte ve nöbetli dönemde (DHY dahil) en büyük engel, masa başında kesintisiz çalışma süresinin bulunamamasıdır. Bu dönemde günün vadesi gelen tekrarlar telefonda 10–15 dakikalık çevrimdışı oturumlarla tamamlanabilmektedir. Planda günde 40–50 yeni kart eklenmektedir. Nöbet ertesi günlerde yeni kart açılmamaktadır; yalnızca tekrar kuyruğu boşaltılmaktadır.',
      'Son 1 ayın amacı yeni bilgi eklemek değil, öğrenilmiş bilgiyi korumaktır. Bu dönemde haftada 2–3 tam süreli (100+100 soru) deneme çözülmekte ve yeni kart açılması tamamen durdurulmaktadır. Yalnızca FSRS-6’da vadesi gelen kartlar, sürekli unutulan (leech) notlar ve Anatomi, Küçük Stajlar gibi [çözüm desteği düşük branşların](/tus-cikmis-sorular-ve-analiz/) filtrelenmiş desteleri çalışılmaktadır.',
    ],
    table: {
      caption: '5. sınıf, intörn/nöbetli hekim ve son 1 ay için günlük TUS çalışma temposu',
      headers: ['Dönem', 'Günlük yeni kart', 'FSRS-6 hedefi', 'Günlük çalışma (Kronometre)', 'Ana odak'],
      rows: [
        ['5. sınıf (stajyer)', '25 – 35 kart/gün', '%90 hatırlama', '2 × 45/10 dk (~1,5–2 sa)', 'Stajla birlikte temeli kurmak'],
        ['İntörn / nöbetli hekim', '40 – 50 kart/gün', '%88 – %90', '2–3 × 50/10 dk + telefonda tekrar', 'Tekrarları aksatmadan 9.575 kartı bitirmek'],
        ['Mezun (tam zamanlı)', '60 kart/gün (160 gün)', '%90 hatırlama', '4–5 × 50/10 veya 90/15 dk', 'Temel ve Klinik dengeli tarama, deneme'],
        ['Son 1 ay', '0 yeni kart', '%90 (yalnız tekrar)', '3–4 × 90/15 dk blok', 'Deneme yanlışı, spot tekrar, zayıf branş'],
      ],
    },
    actionSteps: [
      'Bulunulan döneme göre günlük yeni kart üst sınırı belirlenmeli ve dönem boyunca sabit tutulmalıdır.',
      'Her oturum Kronometre ile 45/10, 50/10 ya da 90/15 dakikalık bloklar hâlinde kaydedilmeli, mola süresi çalışma süresinden ayrı tutulmalıdır.',
      'Son 30 günde her haftanın deneme yanlışları kısa karşılaştırma kartlarına çevrilmeli ve filtrelenmiş destede tekrar edilmelidir.',
    ],
    boundaryNote:
      'Tablodaki kart ve süre aralıkları 9.575 kartlık BKA TUS destesine ve FSRS-6 simülasyonuna göre hazırlanmış örnek bir plandır. Tempo adayın ön bilgisine, nöbet yoğunluğuna ve hedef puanına göre ayarlanmalıdır.',
    sources: [
      {
        label: 'FSRS-6 Algoritma Şartnamesi',
        url: 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm',
        publisher: 'Open Spaced Repetition',
      },
      {
        label: 'Cepeda ve ark. (2008), Spacing effects in learning: a temporal ridgeline of optimal retention',
        url: 'https://doi.org/10.1111/j.1467-9280.2008.02209.x',
        publisher: 'Psychological Science',
      },
      {
        label: 'TusAnkim — TUS çıkmış soru analizi (son 6 sınav, 1.195 soru)',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
    ],
    relatedLinks: [
      { label: 'TUS kronometresi ve çalışma takvimi rehberi', href: '/yardim/kronometre/' },
      { label: '2027 TUS tarihleri ve çalışma planı', href: '/rehber/2027-tus-tarihleri-ve-calisma-plani/' },
      { label: 'TUS’ta kaç kart çalışılmalı?', href: '/rehber/tusta-kac-kart-calisilmali/' },
      { label: 'TUS spot bilgiler ve demo kartlar', href: '/tus-spot-bilgiler/' },
    ],
    keywords: '5 sınıf tus çalışma programı intörnken tus son 1 ay programı çalışma sırası nöbet fsrs kronometre',
  },
];

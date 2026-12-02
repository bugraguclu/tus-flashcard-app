import type { RehberArticle } from './types';

export const REHBER_PART_1: RehberArticle[] = [
  {
    slug: 'tusta-kac-kart-calisilmali',
    order: 1,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'FSRS-6 ve Uygulama',
    tone: 'Markalı',
    questionH1: 'TUS’ta kaç kart çalışılmalı? 9.575 mi, 30.000 mi?',
    seoTitle: 'TUS’ta kaç kart çalışılmalı? Mega deste kıyası | TusAnkim',
    seoDescription:
      'TUS’ta kaç kart çalışılmalı? 9.575 kartlık deste günde 60 yeni kartla 160 günde bitmektedir; 27.341 kartlık mega deste aynı tempoda bir yılda bitmemektedir.',
    directAnswer:
      'TusAnkim’in FSRS-6 simülasyonuna göre 9.575 kartlık BKA TUS destesi günde 60 yeni kartla 160 günde bitmektedir. 27.341 kartlık bir mega deste ise aynı tempoda bir yılda bitmemekte ve 270. günde günlük tekrar süresi 3 saati aşmaktadır.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: kart sayısı arttıkça TUS puanı da artmaktadır. Konu kitaplarındaki her cümleyi ve dipnotu ayrı karta bölen 25.000–35.000 kartlık mega desteler de hiçbir ayrıntıyı atlamadığı için daha güvenli görülmektedir. Bu görüş, bir kartın asıl maliyetinin ilk çalışıldığı gün değil, sonraki aylarda biriken günlük tekrarlar olduğunu hesaba katmamaktadır.',
    ],
    truthParagraphs: [
      'Deste karşılaştırması, TusAnkim’in FSRS-6 simülasyonuyla yapılmıştır. Simülasyon [FSRS-6 algoritma şartnamesindeki](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) formülleri kullanmakta ve hedef hatırlama oranını %90 almaktadır. Simülasyonda günde 60 yeni kart açıldığında BKA TUS destesinin 180. günün sonunda 9.044 kartının (%94,5) hatırlanması beklenmektedir. 270. günde ise günlük tekrar 187 karta, yani yaklaşık 50 dakikaya inmektedir.',
      'Aynı tempoda 27.341 kartlık mega destenin 270. güne kadar yalnızca 16.200 kartı, yani %55,9’u açılmış olmaktadır. O gün 656 kartlık günlük tekrar yaklaşık 198 dakika sürmektedir. Mega destenin bir yıl içinde bitmesi için günde en az 80 yeni kart gerekmektedir. Günde 140 yeni kartla ise en yoğun gün 411 dakikaya çıkmaktadır.',
      'Kart sayısı ile çıkmış sorulardaki karşılık oranı ayrı ölçülerdir. BKA TUS kataloğunda 12 ders, 7.721 not ve 106 konu alt destesi bulunmaktadır. Kartların 3.957’si 6 Temel Bilimler dersine, 4.812’si 5 Klinik Bilimler dersine, 806’sı ise karışık tekrar için hazırlanan Deneme ve Soru destesine aittir. Konu kapsamı, konusunu işleyen bir kart bulunan soruların oranıdır. [Son 6 TUS’un çıkmış soru analizine](/tus-cikmis-sorular-ve-analiz/) göre 11 branştaki 1.195 soruda konu kapsamı %92,7’dir (1.108 soru). Şıkları doğrudan ya da tek adımda ayıran çözüm desteği ise soruların %43,6’sında (521 soru) bulunmaktadır. Konu kapsamı, sorunun kartlarla çözülebileceği anlamına gelmemektedir.',
    ],
    table: {
      caption: 'FSRS-6 simülasyonuna göre (%90 hatırlama hedefi) 9.575 kartlık deste ile 27.341 kartlık mega destenin karşılaştırması',
      headers: ['Deste', 'Günlük yeni kart', 'Bitiş süresi', '270 günde günlük ortalama', 'En yoğun gün'],
      rows: [
        ['9.575 kart (BKA TUS)', '40 yeni / gün', '240 gün', '298 kart (93 dk)', '133 dk'],
        ['9.575 kart (BKA TUS)', '60 yeni / gün', '160 gün', '331 kart (102 dk)', '173 dk'],
        ['9.575 kart (BKA TUS)', '80 yeni / gün', '120 gün', '345 kart (105 dk)', '206 dk'],
        ['27.341 kart (mega deste)', '60 yeni / gün', '365 günde bitmez', '474 kart (149 dk)', '221+ dk'],
        ['27.341 kart (mega deste)', '80 yeni / gün', '342 gün', '627 kart (197 dk)', '286 dk (944 kart)'],
      ],
    },
    actionSteps: [
      'Günlük yeni kart sayısı, sınava kalan gün sayısı ile konu okumaya ve deneme çözmeye ayrılacak süre birlikte hesaplanarak belirlenmelidir.',
      'Deste seçilirken kartların kopya cümlelerden oluşup oluşmadığına ve her kartın tek bir ayırt edici bilgiyi sorup sormadığına bakılmalıdır.',
      'Çözüm desteğinin düşük olduğu Anatomi (%28,2) ve Genel Cerrahi (%31,7) gibi branşlarda eksik konular için ek kart hazırlanmalıdır.',
      'Günlük tekrar süresi sürekli olarak 120 dakikayı aştığında yeni kart açılmasına ara verilmeli, önce bekleyen tekrarlar ve deneme yanlışları tamamlanmalıdır.',
    ],
    boundaryNote:
      'Süre ve kart tahminleri TusAnkim’in FSRS-6 simülasyonundaki varsayımlara dayanmaktadır. Gerçek süre okuma hızına, kartların zorluğuna ve tekrar düzenine göre değişmektedir. Bu yazı resmî sınav kılavuzunun yerini tutmamaktadır.',
    sources: [
      {
        label: 'A Stochastic Shortest Path Algorithm for Optimizing Spaced Repetition Scheduling (ACM KDD ’22)',
        url: 'https://dl.acm.org/doi/10.1145/3534678.3539081',
        publisher: 'ACM Digital Library',
      },
      {
        label: 'FSRS-6 Algoritma Şartnamesi (awesome-fsrs)',
        url: 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm',
        publisher: 'Open Spaced Repetition',
      },
      {
        label: 'TusAnkim — TUS çıkmış soru analizi (son 6 sınav, 1.195 soru)',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
    ],
    relatedLinks: [
      { label: 'FSRS-6 nedir?', href: '/rehber/tus-icin-fsrs-6-nedir/' },
      { label: 'Son 6 TUS: 11 branşın referansları', href: '/tus-cikmis-sorular-ve-analiz/' },
      { label: 'TUS kartları kılavuzu', href: '/yardim/tus-kartlari/' },
      { label: '2027 TUS çalışma planı', href: '/rehber/2027-tus-tarihleri-ve-calisma-plani/' },
    ],
    keywords: 'tus kaç kart çalışılmalı 9575 30000 mega deste fsrs günlük yük',
  },
  {
    slug: 'tus-icin-fsrs-6-nedir',
    order: 2,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'FSRS-6 ve Uygulama',
    tone: 'Yumuşak',
    questionH1: 'TUS için FSRS-6 nedir, SM-2’den farkı nedir?',
    seoTitle: 'TUS için FSRS-6 nedir? SM-2’den farkı | TusAnkim',
    seoDescription:
      'FSRS-6, her kartın hatırlanma olasılığını tahmin ederek tekrar gününü belirleyen bir algoritmadır. SM-2’den farkları ve TUS hazırlığındaki tekrar yükü.',
    directAnswer:
      'FSRS-6, her kartın hatırlanma olasılığını tahmin eden ve tekrarı bu olasılık seçilen hedefin altına inmeden planlayan bir aralıklı tekrar algoritmasıdır. Anki kılavuzuna göre FSRS, unutulacak bilgi miktarını daha doğru belirlediği için aynı sürede daha fazla bilginin hatırlanmasına yardımcı olabilmektedir.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: bütün aralıklı tekrar uygulamaları “1–3–7–21 gün” gibi sabit bir takvimle ya da SM-2’nin kolaylık çarpanlarıyla çalışmaktadır. FSRS-6’nın SM-2’ye göre %20–30 daha az tekrar gerektirdiği de sıkça yazılmaktadır. Bazı adaylar ise FSRS-6 günde daha az kart gösterdiği için sınav günü daha az bilgi hatırlayacaklarını düşünmektedir.',
    ],
    truthParagraphs: [
      'FSRS (Free Spaced Repetition Scheduler), [algoritma şartnamesine](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) göre her kart için üç değer izleyen bir zamanlayıcıdır. Geri çağrılabilirlik, kartın belirli bir anda hatırlanma olasılığıdır. Kararlılık, hatırlanma olasılığının %90’a indiği aralığın gün cinsinden uzunluğudur. Zorluk ise 1 ile 10 arasında bir değerdir. FSRS’nin bellek modeli, tekrar zamanlamasını toplam tekrar maliyetini azaltacak biçimde planlayan [bir araştırmaya](https://dl.acm.org/doi/10.1145/3534678.3539081) dayanmaktadır.',
      'FSRS-6, 21 parametre kullanan sürümdür ve unutma eğrisinin ne kadar hızlı düştüğü de bu parametrelerden biriyle belirlenmektedir. Referans kodu [fsrs-rs açık deposunda](https://github.com/open-spaced-repetition/fsrs-rs) yayımlanmaktadır. [Anki’nin deste seçenekleri kılavuzuna](https://docs.ankiweb.net/deck-options.html) göre parametreler, kullanıcının tekrar geçmişine uyacak biçimde makine öğrenmesiyle hesaplanmaktadır. Kartın yeni kararlılığı verilen yanıta göre değişmektedir. Unutulan bir kartta önceki kararlılık da hesaba katılmaktadır.',
      'FSRS-6’nın aynı hatırlama oranında SM-2’ye göre %20–30 daha az tekrar gerektirdiğini gösteren güvenilir bir kanıta rastlanmamıştır. Hedef hatırlama oranı ise FSRS-6’nın göstereceği kart sayısını doğrudan belirlemektedir. Anki kılavuzuna göre hedef yükseldikçe aralıklar kısalmaktadır ve %90’ın üzerinde günlük iş yükü çok hızlı artmaktadır.',
      'TusAnkim’in %90 hedefli simülasyonu, 9.575 kartın tamamında günde 60 yeni kart açıldığında oluşan günlük tekrar yükünü hesaplamaktadır. Bu tempoda günlük ortalama yük 180 günde 388 kart (124 dk), 365 günde 285 karttır (86 dk). 365. günde günlük tekrar 130 karta (34 dk) inmektedir. Günde 40 yeni kartla 180 günlük ortalama 275 kart (88 dk) olmaktadır. Günde 80 yeni kartla ise 180. gündeki yük 228 karta (61 dk) inmektedir. Günde 60 yeni kartla Temel Bilimler (3.957 kart) 66 günde bitmektedir; 180 günlük ortalaması günde 166 tekrardır (59 dk). Klinik Bilimler (4.812 kart) aynı tempoda 81 günde bitmektedir; 270 günlük ortalaması günde 160 tekrardır (54 dk).',
    ],
    table: {
      caption: 'FSRS-6 ile klasik SM-2 zamanlayıcısının TUS çalışmasındaki temel farkları',
      headers: ['Özellik', 'Klasik SM-2', 'FSRS-6'],
      rows: [
        ['Hatırlama hedefi', 'Açık bir hedef yoktur; başlangıç kolaylık çarpanı %250’dir', 'Hedef hatırlama oranı seçilir (varsayılan %90)'],
        ['Zor kartlar', '“Tekrar” seçildikçe çarpan düşer ve kart sık gelir (ease hell)', 'Kararlılık ve zorluk ayrı ayrı güncellenir'],
        ['Tekrar yükü', 'Yük kolaylık çarpanı ve aralık ayarlarıyla dolaylı belirlenir', 'Hedef yükseldikçe yük artar; %90’ın üzerinde hızla artar'],
        ['Kişiye göre ayar', 'Aralık ve kolaylık ayarları elle değiştirilir', 'Parametreler tekrar geçmişinden hesaplanır'],
      ],
    },
    actionSteps: [
      'Hedef hatırlama oranı değiştirilmeden önce yeni oranın günlük tekrar yüküne etkisi Deste Seçenekleri’ndeki simülatörle incelenmelidir.',
      'Yanıt düğmeleri tutarlı kullanılmalıdır: hatırlanamayan kart için “Tekrar”, zorlanarak hatırlanan kart için “Zor”, normal hatırlanan kart için “İyi” seçilmelidir.',
      'Kılavuz birkaç yüzden az tekrarı olan geçmişlerde FSRS’nin iyi sonuç vermeyebileceğini belirttiği için parametreler tekrar sayısı arttıktan sonra yeniden hesaplatılmalıdır.',
      'Yoğun dönemlerde günlük yeni kart sayısı 40–60 arasında tutulmalıdır, çünkü yeni kartlar açıldıkça sonraki haftaların tekrar yükü de artmaktadır.',
    ],
    boundaryNote:
      'FSRS-6’nın kazandıracağı süre kartların kalitesine, ön bilgiye ve yanıtların tutarlılığına göre değişmektedir. Simülasyon sayıları bu kişisel farkları içermemektedir.',
    sources: [
      {
        label: 'A Stochastic Shortest Path Algorithm for Optimizing Spaced Repetition Scheduling (ACM KDD ’22)',
        url: 'https://dl.acm.org/doi/10.1145/3534678.3539081',
        publisher: 'ACM Digital Library',
      },
      {
        label: 'The Algorithm — FSRS-6 Formülleri ve Güç Unutma Eğrisi',
        url: 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm',
        publisher: 'Open Spaced Repetition',
      },
      {
        label: 'fsrs-rs Referans Gerçekleştirimi (BSD-3-Clause)',
        url: 'https://github.com/open-spaced-repetition/fsrs-rs',
        publisher: 'Open Spaced Repetition',
      },
      {
        label: 'Anki Deste Seçenekleri — FSRS Kullanımı',
        url: 'https://docs.ankiweb.net/deck-options.html',
        publisher: 'Anki Manual',
      },
    ],
    relatedLinks: [
      { label: 'TusAnkim FSRS kılavuzu', href: '/yardim/fsrs/' },
      { label: 'TUS’ta kaç kart çalışılmalı?', href: '/rehber/tusta-kac-kart-calisilmali/' },
      { label: 'Anki uyumlu sistem nasıl kullanılır?', href: '/rehber/tus-icin-anki-uyumlu-sistem/' },
    ],
    keywords: 'fsrs-6 nedir tus aralıklı tekrar sm2 farkı stability difficulty',
  },
  {
    slug: 'tus-icin-anki-uyumlu-sistem',
    order: 3,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'FSRS-6 ve Uygulama',
    tone: 'Yumuşak',
    questionH1: 'TUS için Anki uyumlu sistem nasıl kullanılır?',
    seoTitle: 'TUS için Anki uyumlu sistem nasıl kullanılır? | TusAnkim',
    seoDescription:
      'TUS için Anki uyumlu sistem nasıl kullanılır? .apkg dosyası deste ekler, .colpkg dosyası bütün koleksiyonun yerini alır. Görseller, etiketler ve FSRS-6.',
    directAnswer:
      'Anki uyumlu sistem, kartların, şablonların, görsellerin ve tekrar geçmişinin .apkg (deste) ya da .colpkg (koleksiyon) paketiyle cihazlar arasında taşındığı çalışma düzenidir. TusAnkim bu iki dosya türünü açan, FSRS-6 ile zamanlama yapan ve verileri cihazda tutan Türkçe arayüzlü bağımsız bir uygulamadır.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: aralıklı tekrara başlamak için İngilizce ayar ekranları, HTML/CSS şablon kodu ve masaüstü eklentileri öğrenilmelidir. Cihaz ya da uygulama değiştirildiğinde tekrar geçmişinin, etiketlerin ve anatomi ile histoloji görsellerinin kaybolacağı da düşünülmektedir. .apkg ile .colpkg dosyalarının aynı işi yaptığı sanılmaktadır; bu karışıklık tam yedek yerine tek deste alınmasına ya da koleksiyonun üzerine yazılmasına yol açabilmektedir.',
    ],
    truthParagraphs: [
      '[Anki’nin dışa aktarma kılavuzuna](https://docs.ankiweb.net/exporting.html#collection-colpkg) göre .apkg, seçilen desteleri notları, kartları, not türleri ve medya dosyalarıyla birlikte mevcut koleksiyona ekleyen deste paketidir. Tekrar geçmişinin pakete girip girmeyeceği dışa aktarma sırasında seçilmektedir. .colpkg dosyası ise bütün desteleri zamanlama bilgileriyle içeren koleksiyonun kendisidir ve içe aktarıldığında mevcut kartların yerini almaktadır.',
      'TusAnkim bağımsız bir projedir ve Anki, [AnkiMobile](https://docs.ankimobile.net/) ya da Ankitects ile resmî bir bağı veya ortaklığı bulunmamaktadır. Uygulama .apkg ve .colpkg dosyalarını, boşluk doldurma (Cloze) ve görsel gizleme (Image Occlusion) kartlarını, medya dosyalarını, etiketleri ve FSRS-6 zamanlayıcısını desteklemektedir. Bunların tümü cihazdaki veritabanında, internet bağlantısı olmadan çalışmaktadır.',
      'TusAnkim, ders notlarından ya da deneme yanlışlarından hazırlanan .apkg destelerini iPhone’da ve web tarayıcısında koleksiyona ekleyebilmektedir. Eklenen desteler 9.575 kartlık BKA TUS koleksiyonuyla aynı ekranda çalışılabilmektedir. BKA TUS koleksiyonu 11 TUS branşı ile karışık tekrar için hazırlanan 806 kartlık Deneme ve Soru destesinden oluşan 12 dersi içermektedir. Tablo olarak hazırlanmış notlar ise CSV/TSV içe aktarmada sütunlar not alanlarıyla eşlenerek eklenmektedir.',
      'Tarayıcı, kartların arama ifadeleriyle seçildiği ekrandır. deck:, tag:, flag: ya da is:due gibi ifadelerle yalnızca belirli branşlar veya kartlar seçilebilmektedir. Seçilen kartlardan geçici bir Filtrelenmiş Deste kurulabilmektedir. Kronometre ve Çalışma Takvimi ise günlük çalışma süresini tek çizelgede göstermektedir.',
      'Önceki düzenden getirilen desteler, not türleri (Temel, ters kartlı, Boşluk Doldurma ve Görsel Gizleme), kart şablonları, medya dosyaları ve tekrar geçmişi cihazdaki veritabanında çevrimdışı tutulmaktadır. TusAnkim otomatik yedek almaktadır ve koleksiyon .colpkg ya da .apkg olarak dışa aktarılabilmektedir. Kişisel notlar bu nedenle tek bir uygulamaya bağlı kalmamaktadır. Hazır BKA TUS paketi ise katalog koruması nedeniyle yalnızca uygulama içinde çalışmaktadır.',
    ],
    table: {
      caption: 'TUS hazırlığında Anki uyumlu paket biçimleri ve ne işe yaradıkları',
      headers: ['Dosya / özellik', 'Ne zaman kullanılır?', 'Koleksiyona etkisi'],
      rows: [
        ['.apkg (deste paketi)', 'Tek branş veya konu destesi eklenirken ya da paylaşılırken', 'Mevcut destelere eklenir; tekrar geçmişi seçeneğe bağlıdır'],
        ['.colpkg (koleksiyon)', 'Tam yedek alınırken veya cihaz değiştirilirken', 'Bütün koleksiyonun yerini alır'],
        ['FSRS-6 ön ayarı', 'Günlük tekrar takvimi ayarlanırken', 'Eski SM-2 geçmişi korunur, zamanlama FSRS-6’ya geçer'],
        ['Boşluk doldurma ve görsel gizleme', 'Anatomi atlası, mekanizma tabloları, klinik ayrımlar', 'HTML/CSS şablonu ve medya dosyaları paketin içinde korunur'],
      ],
    },
    actionSteps: [
      'Taşımadan önce mevcut desteler dışa aktarılmalıdır; tek ders için zamanlama bilgisi dahil .apkg, bütün arşiv için .colpkg seçilmelidir.',
      '.colpkg içe aktarılmadan önce mevcut koleksiyonun yedeği alınmalıdır, çünkü içe aktarma mevcut kartların yerini almaktadır.',
      'İçe aktarmanın ardından Deste Seçenekleri’nden FSRS-6 açılmalı ve hedef hatırlama oranı başlangıçta varsayılan %90 değerinde bırakılmalıdır.',
      'Sınavdan önceki son 30 gün için branş ya da zorluk etiketlerine göre bir Filtrelenmiş Deste kurulmalı ve haftalık .colpkg yedeği cihaz dışında saklanmalıdır.',
    ],
    boundaryNote:
      'TusAnkim bağımsız bir yazılımdır; Anki, AnkiMobile veya Ankitects ile ortaklığı ya da resmî bağı yoktur. Masaüstü eklentileri (add-on) iPhone’da ve web’de çalışmamaktadır; standart kart verileri ve şablonlar ise korunmaktadır.',
    sources: [
      {
        label: 'Anki Manual — Giriş ve Paket Kavramları',
        url: 'https://docs.ankiweb.net/intro.html',
        publisher: 'Anki Manual',
      },
      {
        label: 'Anki Manual — Koleksiyon Paketleri (.colpkg) ve Dışa Aktarma',
        url: 'https://docs.ankiweb.net/exporting.html#collection-colpkg',
        publisher: 'Anki Manual',
      },
      {
        label: 'AnkiMobile Resmî Kılavuzu',
        url: 'https://docs.ankimobile.net/',
        publisher: 'AnkiMobile Manual',
      },
    ],
    relatedLinks: [
      { label: 'Anki ile birlikte kullanma rehberi', href: '/yardim/anki-ile-kullanma/' },
      { label: 'İçe ve dışa aktarma kılavuzu', href: '/yardim/ice-disa-aktarma/' },
      { label: 'FSRS-6 nasıl çalışır?', href: '/rehber/tus-icin-fsrs-6-nedir/' },
    ],
    keywords: 'anki uyumlu tus sistemi apkg colpkg içe aktarma fsrs kurulum',
  },
];

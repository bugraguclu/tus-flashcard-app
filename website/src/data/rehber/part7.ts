import type { RehberArticle } from './types';

export const REHBER_PART_7: RehberArticle[] = [
  {
    slug: 'tus-basvurusu-nasil-yapilir',
    order: 19,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Sınav ve Takvim',
    tone: 'Markasız',
    questionH1: 'TUS başvurusu nasıl yapılır?',
    mythHeading: 'Başvuruda karıştırılan adımlar',
    truthHeading: 'AİS’te başvuru adımları',
    seoTitle: 'TUS başvurusu nasıl yapılır? AİS ve tarihler | TusAnkim',
    seoDescription:
      'TUS başvurusu ais.osym.gov.tr üzerinden yapılmaktadır: 2027-TUS 1. dönemi 2–10 Şubat, 2. dönemi 5–13 Temmuz. Geç başvuru tek gündür ve ücret %50 fazladır.',
    directAnswer:
      'TUS başvurusu, başvuru süresi içinde ais.osym.gov.tr adresinden ya da Aday İşlemleri mobil uygulamasından oturum seçilip sınav ücreti yatırılarak tamamlanan kayıt işlemidir. 2027 yılı sınav takvimine göre 1. dönem başvuruları 2–10 Şubat 2027, 2. dönem başvuruları 5–13 Temmuz 2027 tarihlerinde alınacaktır.',
    whyMisconceived: [
      'Bilgilerin sisteme kaydedilmesinin başvuru için yeterli olduğu sıkça düşünülmektedir. Geç başvurunun birkaç gün sürdüğü ve normal ücretle yapıldığı da sanılmaktadır. Klinik puan türü için yalnızca Klinik oturuma girilmesinin yeteceği de düşünülmektedir.',
    ],
    truthParagraphs: [
      'Başvuru [Aday İşlemleri Sistemi](https://ais.osym.gov.tr) üzerinden yapılmaktadır. [2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre fotoğraflı T.C. kimlik kartı olan ya da sistemde geçerli fotoğrafı ve eğitim bilgisi bulunan adaylar başvurularını internetten yapabilmektedir. Geçerli fotoğraf, T.C. kimlik kartı fotoğrafı ya da son 50 ay içinde bir başvuru merkezinde çekilmiş ve reddedilmemiş fotoğraftır. Sistemde geçerli fotoğrafı bulunmayan adaylar başvurularını bir başvuru merkezinden yapmaktadır.',
      'Başvuru formunda girilecek oturumlar seçilmektedir. Kılavuza göre K puanı Temel testin standart puanının 0,4, Klinik testin 0,6 ağırlığıyla; T puanı ise Temel testin 0,6, Klinik testin 0,4 ağırlığıyla hesaplanmaktadır. Her iki puan türü iki testten hesaplandığı için tıp fakültesi mezunları iki oturumu birlikte seçmektedir. Engeli ya da sağlık sorunu nedeniyle sınavda özel düzenleme isteyen adayların izleyeceği yol kılavuzun ayrı bir bölümünde açıklanmaktadır.',
      '2026-TUS 2. döneminde başvurular 8–16 Temmuz 2026 tarihlerinde alınmış, ücret ödemesi için son gün 17 Temmuz 2026 olarak belirlenmiştir. Başvuru bilgileri sisteme kaydedildikten sonra sınav ücreti süresi içinde yatırılmadıkça başvuru tamamlanmamakta ve girilen bilgiler geçersiz sayılmaktadır. Geç başvuru, normal başvuru süresinden sonra tek gün açılan ve sınav ücretinin %50 artırımlı alındığı başvuru dönemidir. Ücret aynı gün ödenmekte ve o gün ödemeyen adayın başvuru bilgileri silinmektedir. Kılavuza göre geç başvuru gününün ücreti bankadan değil, internet üzerinden ödenmektedir.',
      'Yabancı dil yeterliliği başvuru için aranmamakta, tercih ve yerleştirme aşamasında kontrol edilmektedir. Sınava girmek için ise sınav tarihi itibarıyla diplomanın tescil edilmiş olması gerekmekte ve tescili bulunmayan adayın sınavı geçersiz sayılmaktadır. Sınava Giriş Belgeleri, başvuru tamamlandıktan sonra sınavdan yaklaşık 10 gün önce aynı sistemden alınmaktadır.',
    ],
    table: {
      caption: '2027 yılı sınav takvimi ve 2026-TUS 2. dönem kılavuzu referansıyla TUS başvuru özeti',
      headers: ['Başlık', '2027-TUS 1. Dönem', '2027-TUS 2. Dönem'],
      rows: [
        ['Normal başvuru', '2–10 Şubat 2027', '5–13 Temmuz 2027'],
        ['Geç başvuru (tek gün)', '17 Şubat 2027 (+%50 ücret)', '22 Temmuz 2027 (+%50 ücret)'],
        ['Sınav günü', '27 Mart 2027', '22 Ağustos 2027'],
        ['Planlanan sonuç', '22 Nisan 2027', '16 Eylül 2027'],
        ['Referans ücret (2026/2)', 'Test başı 2.500 TL (iki test 5.000 TL)', 'Güncel tutar dönem kılavuzunda ilan edilmektedir'],
      ],
    },
    actionSteps: [
      'Başvuru açılmadan önce sistemdeki fotoğrafın geçerliliği ve iletişim bilgileri kontrol edilmelidir.',
      'Diploma tescili sırasında bildirilen kimlik numarasının TUS başvurusunda kullanılan numarayla aynı olduğu kontrol edilmelidir, çünkü numaralar farklıysa tescil bilgisi iletilememektedir.',
      'Başvuru, sistem yoğunluğu ya da ödeme aksaklığı riskine karşı başvuru süresinin son gününe bırakılmamalıdır.',
      'Ücret ödendikten sonra başvurunun tamamlandığı sistemden doğrulanmalı ve başvuru dökümü saklanmalıdır.',
    ],
    faq: [
      {
        q: '2027 TUS başvuruları ne zaman yapılacaktır?',
        a: '2027 yılı sınav takvimine göre 1. dönem başvuruları 2–10 Şubat 2027, 2. dönem başvuruları 5–13 Temmuz 2027 tarihlerinde yapılacaktır.',
      },
      {
        q: 'TUS geç başvurusu kaç gün sürer ve ücreti ne kadardır?',
        a: 'Geç başvuru tek gündür ve 2027’de 1. dönem için 17 Şubat, 2. dönem için 22 Temmuz’dur. Bu günde sınav ücreti %50 artırımlı olarak alınmaktadır.',
      },
      {
        q: 'TUS başvurusu için yabancı dil puanı şart mıdır?',
        a: 'Hayır, yabancı dil puanı olmadan başvuru yapılabilmekte ve sınava girilebilmektedir. Dil şartı yerleştirme ve ek yerleştirme aşamasında aranmaktadır.',
      },
      {
        q: 'TUS sınav ücreti ne kadardır?',
        a: '2026-TUS 2. dönem başvuru kılavuzunda ücret test başına 2.500 TL, iki oturum için toplam 5.000 TL olarak belirlenmiştir. Her dönemin kesin ücreti ilgili kılavuzda yayımlanmaktadır.',
      },
    ],
    boundaryNote:
      'Takvim tarihleri 2027 yılı sınav takvimine, başvuru adımları ve ücret 2026-TUS 2. dönem başvuru kılavuzuna dayanmaktadır. Her dönemin kesin ücreti ve ödeme kanalları o dönemin başvuru kılavuzunda duyurulmaktadır.',
    sources: [
      {
        label: 'ÖSYM 2027 Yılı Sınav Takvimi (28 Ekim 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/10/osym-2027-yili-sinav-takvimi-7d09wi-28090734.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.4, 2.2, 2.4, 4.2 (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM Aday İşlemleri Sistemi (AİS)',
        url: 'https://ais.osym.gov.tr',
        publisher: 'ÖSYM',
      },
    ],
    relatedLinks: [
      { label: '2027 TUS tarihleri ve kalan güne göre plan', href: '/rehber/2027-tus-tarihleri-ve-calisma-plani/' },
      { label: 'TUS sınav günü ne götürülür?', href: '/rehber/tus-sinav-gunu-ne-goturulur/' },
      { label: 'TUS yabancı dil şartı', href: '/rehber/tus-yabanci-dil-sarti/' },
      { label: 'TUS tercihi nasıl yapılır?', href: '/rehber/tus-tercihi-nasil-yapilir/' },
    ],
    keywords: 'tus başvurusu nasıl yapılır ais ösym 2027 tus başvuru tarihi geç başvuru ücreti',
  },
  {
    slug: 'tus-deneme-analizi-ve-hata-defteri',
    order: 20,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Çalışma Planı',
    tone: 'Yumuşak',
    questionH1: 'TUS deneme yanlışları nasıl kalıcı hâle getirilir?',
    mythHeading: 'Deneme sonrası sık yapılan hatalar',
    truthHeading: 'Yanlışların karta çevrilmesi',
    seoTitle: 'TUS deneme analizi: yanlışları karta çevirme | TusAnkim',
    seoDescription:
      'Deneme yanlışları bilgi eksiği, iki şık arasında kalma ve dikkat hatası olarak üçe ayrılmakta, ilk iki gruptaki bilgi tekrar kartına dönüştürülmektedir.',
    directAnswer:
      'Deneme analizi, bir denemedeki yanlış cevapların nedenine göre ayrılması ve her nedene uygun düzeltmenin seçilmesidir. Bu yazıdaki yöntem yanlışları bilgi eksiği, iki şık arasında kalma ve dikkat hatası olarak üç gruba ayırmaktadır. İlk iki gruptaki ayırt edici bilgi, uzun bir defter notu yerine tek soruluk bir tekrar kartına dönüştürülmektedir.',
    whyMisconceived: [
      'Deneme sonrasında yalnızca toplam nete bakmanın yeterli olduğu ya da her yanlışın bütün açıklamasının deftere yazılması gerektiği sıkça söylenmektedir. Hata defterini haftalar sonra baştan sona okumanın aynı yanlışı önlediği ve her yanlışın aynı yöntemle düzeltilebileceği de düşünülmektedir.',
    ],
    truthParagraphs: [
      '[Araştırmalar](https://doi.org/10.1111/j.1467-9280.2006.01693.x), bilginin kendini sınayarak hatırlanmasının aynı sürenin notu yeniden okumaya harcanmasından daha kalıcı olduğunu göstermektedir. Aktif hatırlama ve aralıklı tekrar bu yöntemin temelini oluşturmaktadır. [2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre yanlış cevap sayısının dörtte biri doğru sayısından düşülmektedir. Bu nedenle bilinebilecek bir sorunun yanlış cevaplanması 1,25 net kayba yol açmaktadır.',
      '**Bilgi eksiği**, sorudaki mekanizmanın, ilk tetkikin ya da etkenin hiç bilinmediği yanlıştır. Bu grupta tek bir bilgiyi soran kısa bir Cloze ya da soru-cevap kartı yazılmaktadır. **İki şık arasında kalma**, benzer iki kavramın karıştırıldığı yanlıştır. Bu grupta iki kavram arasındaki tek ayırt edici farkı soran bir karşılaştırma kartı yazılmaktadır.',
      '**Dikkat ve süre hatası**, bilinen bir bilginin soru kökü hızlı okunduğu ya da son dakikalarda acele edildiği için yanlış cevaplanmasıdır. Bu grup için bilgi kartı yazılmamakta, deneme günlüğüne “olumsuz soru kökünün altı çizilerek okunmalıdır” gibi tek satırlık bir uyarı eklenmektedir. İki şık arasında kalınıp tahminle doğru cevaplanan sorular da ikinci gruba alınmaktadır.',
      'Analiz, hangi şıkta neden tereddüt edildiğinin hatırlanabilmesi için denemeden hemen sonra yapılmaktadır. TusAnkim, hata kartlarını [FSRS-6 zamanlamasıyla](/rehber/tus-icin-fsrs-6-nedir/) tekrar ettirmekte ve yanlış cevaplanan kartın aralığını kısaltarak kartı daha sık göstermektedir. Kartlar [TusAnkim web uygulamasında](https://tusankim.vercel.app/uygulama) yazılıp `.apkg` dosyası olarak dışa aktarılabilmektedir.',
    ],
    table: {
      caption: 'TUS deneme yanlışlarının 3 hata tipine göre ayrımı ve düzeltme yöntemi',
      headers: ['Hata tipi', 'Belirtisi', 'Düzeltme yöntemi', 'Kart yazımı'],
      rows: [
        ['1. Bilgi eksiği', 'Kavram ya da ilk basamak hiç bilinmez', 'Tek ayırt edici cümlelik soru-cevap ya da Cloze kartı yazılır', 'Evet (1 bilgi = 1 kart)'],
        ['2. İki şıkta kalma', 'Benzer iki tanı ya da ilaç arasında çeldiriciye düşülür', 'A ile B arasındaki tek farkı soran karşılaştırma kartı yazılır', 'Evet (karşılaştırma kartı)'],
        ['3. Dikkat ve süre', 'Bilinen soru yanlış okunur ya da yetiştirilemez', 'Tur hızı ve soru kökü okuma alışkanlığı düzeltilir', 'Hayır (deste gereksiz büyür)'],
      ],
    },
    actionSteps: [
      'Hata kartlarına ders ve deneme adını içeren etiketler verilmeli, son 30 günde bu etiketlerle [filtrelenmiş deste](/yardim/filtrelenmis-deste/) oluşturulmalıdır.',
      'Son 3 denemede en çok hata yapılan 2 ders belirlenmeli ve sonraki haftanın ek soru saati bu derslere ayrılmalıdır.',
      'Dikkat hataları artıyorsa denemeler 135 dakikalık gerçek oturum süresi ve tur düzeniyle çözülmelidir.',
    ],
    faq: [
      {
        q: 'Bir TUS denemesinden kaç hata kartı çıkarılmalıdır?',
        a: 'Bunun için belirlenmiş bir sınır yoktur ve uygun sayıyı gösteren güvenilir bir kanıta rastlanmamıştır. Her yanlışın paragrafa çevrilmesi yerine yalnızca ayırt edici bilgilerin karta dönüştürülmesi önerilmektedir.',
      },
      {
        q: 'Deneme analizi ne zaman yapılmalıdır?',
        a: 'Bu yöntemde analiz, denemenin yapıldığı gün ya da en geç ertesi gün tamamlanmaktadır.',
      },
      {
        q: 'Doğru cevaplanan ama emin olunmayan sorular analiz edilmeli midir?',
        a: 'Evet, bu yöntemde iki şık arasında kalınıp tahminle doğru cevaplanan sorular da iki şık arasında kalma grubuna alınmakta ve karşılaştırma kartına dönüştürülmektedir.',
      },
      {
        q: 'Hata defteri mi yoksa aralıklı tekrar kartı mı daha kalıcıdır?',
        a: 'Araştırmalar, kendini sınayarak hatırlamanın aynı sürede notu yeniden okumaktan daha kalıcı olduğunu göstermektedir. Defterin okunması bu sınamayı içermezken kart, bilginin hatırlanmasını gerektirmektedir.',
      },
    ],
    boundaryNote:
      'Bu yöntem aktif hatırlama ve aralıklı tekrar ilkelerine dayanmakta olup belirli bir net artışını garanti etmemektedir. Deneme sıklığı ve analiz süresi, sınava kalan süreye ve nöbet düzenine göre uyarlanmalıdır.',
    sources: [
      {
        label: 'Roediger ve Karpicke (2006), Test-enhanced learning',
        url: 'https://doi.org/10.1111/j.1467-9280.2006.01693.x',
        publisher: 'Psychological Science',
      },
      {
        label: 'Cepeda ve ark. (2006), Distributed practice in verbal recall tasks',
        url: 'https://doi.org/10.1037/0033-2909.132.3.354',
        publisher: 'Psychological Bulletin',
      },
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 4.2 (4 Yanlış 1 Doğru Kuralı)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
    ],
    relatedLinks: [
      { label: 'TUS’a 2 ay kala ne yapmalı?', href: '/rehber/tusa-2-ay-kala-ne-yapmali/' },
      { label: 'TUS’ta 135 dakika nasıl yönetilir?', href: '/rehber/tus-sinavinda-sure-yonetimi/' },
      { label: 'FSRS-6 nedir?', href: '/rehber/tus-icin-fsrs-6-nedir/' },
      { label: 'Filtrelenmiş Deste Kılavuzu', href: '/yardim/filtrelenmis-deste/' },
    ],
    keywords: 'tus deneme analizi hata defteri yanlış soruları karta çevirme iki şıkta kalma dikkat hatası',
  },
];

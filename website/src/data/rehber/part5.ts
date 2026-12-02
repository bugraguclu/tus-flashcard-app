import type { RehberArticle } from './types';

export const REHBER_PART_5: RehberArticle[] = [
  {
    slug: 'tus-sinav-gunu-ne-goturulur',
    order: 12,
    published: '2026-11-26',
    updated: '2026-12-02',
    category: 'Sınav ve Takvim',
    tone: 'Markasız',
    questionH1: 'TUS sınav günü binaya neler götürülür, neler yasaktır?',
    seoTitle: 'TUS sınav günü ne götürülür? Kimlik ve yasaklar | TusAnkim',
    seoDescription:
      'TUS sınav binasına Sınava Giriş Belgesi, fotoğraflı kimliğin aslı ve şeffaf şişede su ile girilir. Son giriş saatleri, geçerli kimlikler ve yasaklı eşyalar.',
    directAnswer:
      'TUS sınav binasına o oturuma ait Sınava Giriş Belgesi, geçerli fotoğraflı kimlik belgesinin aslı ve bandajı çıkarılmış şeffaf pet şişede su ile girilmektedir. Kurşun kalem, silgi, kalemtıraş ve peçete salonda dağıtıldığı için adayın bunları getirmesine gerek yoktur.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: sürücü belgesi ve meslek kimliği T.C. kimlik kartının yerine geçmektedir ve iki oturum için tek bir Sınava Giriş Belgesi yeterlidir. Bunlara ek olarak basit bir kol saatiyle salona girilebildiği ve tuvalet için salondan kısa süreliğine çıkılıp geri dönülebildiği düşünülmektedir.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre Temel Tıp Bilimleri Testi saat 10.15’te, Klinik Tıp Bilimleri Testi ise saat 14.45’te başlamaktadır. Her iki test de 100 sorudan oluşmakta ve 135 dakika sürmektedir. Adaylar sabah oturumunda 10.00’dan, öğleden sonra oturumunda 14.30’dan sonra binaya alınmadığı için sınav saatinden en az 1 saat önce bina önünde bulunulması istenmektedir.',
      'Sınava Giriş Belgesi adaylara posta ile gönderilmemektedir; belge sınavdan yaklaşık 10 gün önce ais.osym.gov.tr adresinden sabah ve öğleden sonra oturumları için ayrı ayrı alınmaktadır. Sınava fotoğraflı T.C. kimlik kartı, fotoğraflı nüfus cüzdanı ya da süresi dolmamış fotoğraflı pasaportun aslı ile girilmektedir. Sürücü belgesi, meslek kimlik kartı ve öğrenci kimlik kartı geçerli kimlik belgesi olarak kabul edilmemektedir. Nüfus cüzdanında soğuk damga ile adayın kolayca tanınmasını sağlayacak güncel bir fotoğraf bulunması gerektiğinden kılavuz, eski nüfus cüzdanı olan adaylara T.C. kimlik kartı edinmelerini önermektedir.',
      'Sınav binalarında emanet hizmeti bulunmadığı için yasaklı eşyayla gelen aday binaya alınmamaktadır; yasaklı eşyayı bina içinde taşıdığı tespit edilen adayın sınavı ise geçersiz sayılmaktadır.',
      'Sınav süresinin ilk 100 dakikasında ve son 15 dakikasında salondan ayrılmak yasaktır. Tuvalet ihtiyacı dâhil herhangi bir nedenle salondan çıkan aday salona yeniden alınmamaktadır.',
    ],
    table: {
      caption: '2026-TUS 2. dönem başvuru kılavuzuna göre sınav binasına alınmayan eşyalar ve istisnaları',
      headers: ['Eşya', 'Kural', 'İstisna ya da not'],
      rows: [
        ['Saat', 'Her türlü saat yasaktır', 'Her salonda en az bir duvar saati bulunmaktadır'],
        ['Çanta, cüzdan, cep telefonu', 'Yasaktır', 'Binada emanet hizmeti yoktur'],
        ['Takı', 'Kolye, küpe, yüzük, bilezik ve broş yasaktır', 'Alyans yasak kapsamında değildir'],
        ['Kart, para ve anahtar', 'Banka ve kredi kartları yasaktır', 'Kâğıt ve madeni para, anahtarlıksız basit anahtar ve iletişim özelliği olmayan tek bir ulaşım ya da banka kartı alınabilmektedir'],
        ['Gözlük', 'Güneş gözlüğü yasaktır', 'Şeffaf ve numaralı gözlük alınabilmektedir'],
        ['Kâğıt ve yayın', 'Müsvedde kâğıdı, defter, kitap ve ders notu yasaktır', 'Yoktur'],
        ['Yiyecek ve içecek', 'Su dışındaki yiyecek ve içecekler yasaktır', 'Yoktur'],
        ['İlaç', 'Kutu ya da şişe içindeki ilaç yasaktır', 'Sağlık sorunu olan adaylar için ayrı kural uygulanmaktadır'],
      ],
    },
    actionSteps: [
      'Sınava girilecek bina, adresin doğrulanması amacıyla sınavdan önce görülmelidir.',
      'Kimlik belgesindeki fotoğrafın güncel ve yıpranmamış olduğu sınavdan önce kontrol edilmelidir, çünkü görevliler adayı fotoğrafından tanımakta zorlanırsa aday sınava alınmayabilmektedir.',
      'Bina girişindeki yoğunluğun azalması için sınava metal aksesuar içermeyen sade bir kıyafetle gidilmelidir.',
      'Sınava Giriş Belgesi kaybedildiğinde belge aynı adresten yeniden yazdırılmalıdır.',
    ],
    faq: [
      {
        q: 'Sınava Giriş Belgesi ya da kimlik unutulursa sınava girilebilir mi?',
        a: 'Sınava Giriş Belgesini ve geçerli kimlik belgesini yanında bulundurmayan aday, mazereti ne olursa olsun sınava alınmamaktadır. Böyle bir aday görevlilerin kararıyla sınava alınmış olsa bile sınavı geçersiz sayılmaktadır.',
      },
      {
        q: 'TUS soru ve sonuç itirazları hangi süre içinde yapılır?',
        a: 'Soru itirazları sınavdan sonraki gün başlayan 3 iş günü içinde, sonuç itirazları ise sonuçların açıklanmasından sonraki gün başlayan 10 gün içinde yapılmaktadır. İtiraz başvurusu, sınav işlemlerine karşı dava açma süresini durdurmamaktadır.',
      },
    ],
    boundaryNote:
      'Sınav günü kuralları 2026-TUS 2. dönem başvuru kılavuzuna dayanmaktadır ve dönemden döneme değişebildiği için her dönemin güncel kılavuzu ayrıca kontrol edilmelidir. Engeli ya da sağlık sorunu nedeniyle ilaç veya araç gereçle sınava girmesi gereken adayların izleyeceği yol, kılavuzun ayrı bir bölümünde açıklanmaktadır.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.3, 3.1, 3.2, 3.3 ve itiraz bölümü (3 Temmuz 2026)',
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
      { label: 'TUS’ta 135 dakika nasıl yönetilir?', href: '/rehber/tus-sinavinda-sure-yonetimi/' },
      { label: 'Son hafta ve son 3 gün planı', href: '/rehber/tus-son-hafta-ve-son-3-gun/' },
      { label: '2027 TUS tarihleri', href: '/rehber/2027-tus-tarihleri-ve-calisma-plani/' },
      { label: 'TUS başvurusu nasıl yapılır?', href: '/rehber/tus-basvurusu-nasil-yapilir/' },
    ],
    keywords: 'tus sınav günü ne götürülür kimlik ehliyet geçer mi son giriş saati yasak eşyalar sınav kuralları',
  },
  {
    slug: 'tus-hangi-dersten-kac-soru-cikar',
    order: 13,
    published: '2026-11-26',
    updated: '2026-12-02',
    category: 'Ders ve Soru Analizi',
    tone: 'Yumuşak',
    questionH1: 'TUS’ta hangi dersten kaç soru çıkar?',
    seoTitle: 'TUS’ta hangi dersten kaç soru çıkar? 200 soru | TusAnkim',
    seoDescription:
      'TUS, 100 Temel ve 100 Klinik olmak üzere 200 sorudan oluşmaktadır. Kılavuzun Tablo 1B dağılımı ve son 6 sınavdaki 1.195 sorunun derslere göre sayımı.',
    directAnswer:
      'TUS, aynı gün iki oturumda sorulan 100 Temel Tıp ve 100 Klinik Tıp sorusundan oluşmaktadır. 2026-TUS 2. dönem başvuru kılavuzuna göre Temel testte Biyokimya, Mikrobiyoloji, Patoloji ve Farmakoloji 18’er soru, Klinik testte Dahiliye grubu 35 ve Cerrahi grubu 30 sorudur.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: dönem ve kaynak belirtmeyen dağılım tabloları güncel sınavı yansıtmaktadır. Küçük Stajların ise kılavuzda ayrı bir satırı olmadığı için az soru içerdiği düşünülmektedir. Bunlara ek olarak son 6 sınavın toplamının 1.200 olmamasının bir kural değişikliğinden kaynaklandığı sanılmaktadır.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzunun](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) Tablo 1B’si testlerin yaklaşık kapsamını vermektedir. Bu tabloya göre Temel Tıp Bilimleri Testinde Anatomiden 13, Fizyolojiden 7, Histoloji ve Embriyolojiden 8 soru sorulmaktadır. Klinik Tıp Bilimleri Testinde ise Pediatriden 25, Kadın Hastalıkları ve Doğumdan 10 soru sorulmaktadır. Klinik testteki soruların yaklaşık %5’i güncel sağlık konularından oluşmaktadır.',
      'Küçük Stajlar; nöroloji, dermatoloji, göz, kulak burun boğaz ve psikiyatri gibi stajları kapsayan bir çalışma grubudur. Kılavuz Klinik testi dört grupla tanımlamakta ve Küçük Stajlar için ayrı bir satır vermemektedir. Bu stajların Dahiliye ve Cerrahi gruplarında sayıldığı kılavuzda yazılmamıştır; bu, ayrı satır bulunmamasından çıkarılan bir yorumdur.',
      'TusAnkim’in [son 6 TUS (2024/1–2026/2) sayımında](/tus-cikmis-sorular-ve-analiz/) iptal edilen sorular çıkarılmış ve kalan 1.195 soru 11 çalışma dersine ayrılmıştır. Sayım geçmiş sınavları yansıtmakta olup sonraki sınavların dağılımını öngörmemektedir. Sayımın sonuçları aşağıdaki tabloda kılavuz dağılımıyla karşılaştırılmaktadır. Altı sınavın toplamında Küçük Stajlar, Genel Cerrahiden daha fazla soru almıştır. Pediatri ve Dahiliye birlikte Klinik oturumdaki soruların yaklaşık yarısını oluşturmuştur.',
      'Temel oturumda 18’er soruluk dört ders testin 100 sorusunun 72’sini oluşturmaktadır. Her dersin dönemlere göre soru sayısı [TUS Çıkmış Sorular ve Analiz](/tus-cikmis-sorular-ve-analiz/) sayfasında, ders bazlı tekrar süresi ise [Çalışma Planı](/calisma-plani/) aracında yer almaktadır.',
    ],
    table: {
      caption: '2026-TUS 2. dönem kılavuzu Tablo 1B ile son 6 TUS (2024/1–2026/2, 1.195 soru) sayımının karşılaştırması',
      headers: ['Ders', 'Oturum', 'Sınav Başı Beklenen', 'Son 6 TUS Toplamı'],
      rows: [
        ['Anatomi', 'Temel', '13 soru', '78 soru'],
        ['Fizyoloji-Histoloji-Embriyoloji', 'Temel', '15 soru (7 + 8)', '90 soru'],
        ['Biyokimya / Mikrobiyoloji / Patoloji / Farmakoloji', 'Temel', 'Her biri 18 soru', '109 / 108 / 107 / 106 soru'],
        ['Dahiliye (ayrı ders)', 'Klinik (Dahiliye grubu 35)', '23–25 soru (~24)', '143 soru'],
        ['Pediatri', 'Klinik', '25 soru (24–25)', '148 soru'],
        ['Genel Cerrahi (ayrı ders)', 'Klinik (Cerrahi grubu 30)', '19–21 soru (~20)', '120 soru'],
        ['Küçük Stajlar (dahili + cerrahi)', 'Klinik', '20–22 soru (~21)', '126 soru'],
        ['Kadın Doğum', 'Klinik', '10 soru', '60 soru'],
      ],
    },
    actionSteps: [
      'Kaynağı ve dönemi belirtilmeyen dağılım tabloları çalışma planında kullanılmamalıdır.',
      'Hedef puan türü seçilirken K puanında Klinik testin, T puanında Temel testin standart puanının %60 ağırlık taşıdığı dikkate alınmalıdır.',
      'Küçük Stajlar tek bir ders olarak değil, içerdiği stajlara bölünerek planlanmalıdır.',
      'Her tam denemenin sonunda doğru ve yanlış sayıları ders bazında kaydedilmeli, en çok puan kaybettiren üç ders haftalık programa taşınmalıdır.',
    ],
    faq: [
      {
        q: 'TUS toplam kaç sorudur ve kaç oturumda yapılır?',
        a: 'TUS, 100 Temel ve 100 Klinik olmak üzere toplam 200 sorudan oluşmakta ve aynı gün iki oturumda yapılmaktadır.',
      },
      {
        q: 'Küçük Stajlardan TUS’ta yaklaşık kaç soru çıkar?',
        a: 'Kılavuz Küçük Stajlar için ayrı bir sayı vermemektedir. Son 6 TUS (2024/1–2026/2) sayımında sınav başına ortalama 21 soru, toplamda 126 soru çıkmıştır.',
      },
      {
        q: 'Son 6 TUS toplamı neden 1.200 değil de 1.195 sorudur?',
        a: 'Sınavdan sonra iptal edilen sorular sayıma alınmadığı için 6 sınavın değerlendirilen toplamı 1.195 sorudur.',
      },
      {
        q: 'Güncel sağlık konularından kaç soru sorulur?',
        a: '2026-TUS 2. dönem başvuru kılavuzunun Tablo 1B’sine göre Klinik testteki soruların yaklaşık %5’i güncel sağlık konularından oluşmaktadır.',
      },
    ],
    boundaryNote:
      'Sayım 2024/1–2026/2 dönemlerine, kılavuz dağılımı 2026-TUS 2. dönem başvuru kılavuzuna dayanmaktadır. İptal edilen sorular ve grup içindeki dal geçişleri nedeniyle bir dersin soru sayısı dönemden döneme 1–2 soru değişebilmektedir.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu Tablo 1B (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM TUS Çıkmış Sorular Arşivi (1. Dönem)',
        url: 'https://www.osym.gov.tr/SinavGrubu/Menu/1889',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM TUS Çıkmış Sorular Arşivi (2. Dönem)',
        url: 'https://www.osym.gov.tr/SinavGrubu/Menu/1892',
        publisher: 'ÖSYM',
      },
      {
        label: 'TUS çıkmış sorular ve analiz (son 6 TUS, 1.195 soru)',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
    ],
    relatedLinks: [
      { label: 'Hangi derste kart tekrarı ne kadar işe yarar?', href: '/rehber/tus-ders-ders-kart-destegi/' },
      { label: 'TUS Çıkmış Sorular ve Analiz', href: '/tus-cikmis-sorular-ve-analiz/' },
      { label: 'TUS Puan Hesaplayıcı', href: '/puan-hesapla/' },
    ],
    keywords: 'tus hangi dersten kaç soru çıkar 200 soru dağılımı temel klinik küçük stajlar dahiliye pediatri',
  },
  {
    slug: 'tus-ders-ders-kart-destegi',
    order: 14,
    published: '2026-11-26',
    updated: '2026-12-02',
    category: 'Ders ve Soru Analizi',
    tone: 'Yumuşak',
    questionH1: 'Hangi TUS dersinde kart tekrarı ne kadar işe yarar?',
    seoTitle: 'TUS’ta ders ders kart desteği: 11 ders | TusAnkim',
    seoDescription:
      'Son 6 TUS’taki 1.195 soruda kartların çözüm desteği derse göre %28,2 ile %56,6 arasında değişmektedir. Kartın ve vaka sorusunun ağırlık kazandığı dersler.',
    directAnswer:
      'Kart tekrarının katkısı derse göre değişmektedir. Bu katkı, kartların tek başına ya da tek bir yorum adımıyla çözdürdüğü soruların oranı olan çözüm desteğiyle ölçülmektedir. Son 6 TUS’taki 1.195 soruda çözüm desteği Farmakoloji, Biyokimya, Mikrobiyoloji ve Pediatride %52–%56,6 arasındayken Anatomide %28,2, Küçük Stajlarda %30,2’dir.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: 11 TUS dersi aynı yöntemle çalışıldığında hepsinden aynı verim alınmaktadır. Bir konuyu bir kez bitirmenin o konudaki soruları çözmeye yettiği de düşünülmektedir. Bunlara ek olarak dönem ve kaynak belirtmeyen alt konu listelerine göre konu elenebileceği sanılmaktadır.',
    ],
    truthParagraphs: [
      'Çözüm desteği ve konu kapsamı, TusAnkim’in [son 6 TUS (2024/1–2026/2, 1.195 soru) analizinde](/tus-cikmis-sorular-ve-analiz/) kullanılan iki ölçüdür. Analizde sorular Doğrudan, Dolaylı ve Konu Kapsamı olmak üzere üç sınıfa ayrılmıştır; 1.195 sorunun 87’si bu sınıfların hiçbirine girmemektedir. Doğrudan sınıfı kartın soruyu tek başına çözdürdüğünü, Dolaylı sınıfı ise tek bir yorum adımıyla çözdürdüğünü göstermektedir. Konu Kapsamı sınıfı, konunun destede bulunduğunu ancak sorulan ayrıntının kartta yer almadığını göstermektedir. Çözüm desteği Doğrudan ve Dolaylı soruların, konu kapsamı ise üç sınıfın toplamının bütün sorulara oranıdır. Bu sınıflama yapay zekâ destekli bir ön değerlendirmedir ve bağımsız hekim editör onayı tamamlanmamıştır.',
      'Bütün sorularda çözüm desteği 521/1.195 (%43,6; 333 Doğrudan ve 188 Dolaylı), konu kapsamı ise 1.108/1.195 (%92,7) düzeyindedir. Aradaki fark, soruların yaklaşık yarısının yalnızca Konu Kapsamı sınıfında kaldığını göstermektedir.',
      'Temel Bilimlerde (3.957 kart, 6 ders) en yüksek çözüm desteği [Farmakoloji](/tus-cikmis-sorular-ve-analiz/#brans-farmakoloji), [Biyokimya](/tus-cikmis-sorular-ve-analiz/#brans-biyokimya) ve [Mikrobiyoloji](/tus-cikmis-sorular-ve-analiz/#brans-mikrobiyoloji) derslerinde ölçülmüştür. [Patoloji](/tus-cikmis-sorular-ve-analiz/#brans-patoloji) ve [Fizyoloji-Histoloji-Embriyoloji](/tus-cikmis-sorular-ve-analiz/#brans-fizyoloji-histoloji-embriyoloji) orta düzeyde kalmış, [Anatomi](/tus-cikmis-sorular-ve-analiz/#brans-anatomi) ise Temel dersler arasında en düşük orana sahip olmuştur. Buna karşılık Temel derslerin konu kapsamı %92,3 ile %97,2 arasında kalmış ve dersler arasında belirgin bir fark göstermemiştir.',
      'Klinik Bilimlerde (4.812 kart, 5 ders) en yüksek çözüm desteği [Pediatri](/tus-cikmis-sorular-ve-analiz/#brans-pediatri) ve [Dahiliye](/tus-cikmis-sorular-ve-analiz/#brans-dahiliye) derslerinde ölçülmüştür. [Kadın Doğum](/tus-cikmis-sorular-ve-analiz/#brans-kadin-dogum), [Genel Cerrahi](/tus-cikmis-sorular-ve-analiz/#brans-genel-cerrahi) ve [Küçük Stajlarda](/tus-cikmis-sorular-ve-analiz/#brans-kucuk-stajlar) konu kapsamı yüksek olmasına karşın kartlar soruların yaklaşık üçte ikisini tek başına ya da tek yorum adımıyla çözdürememiştir.',
      'Kılavuz soru sayılarını yalnızca alan düzeyinde vermekte ve alt konu düzeyinde bir dağılım içermemektedir. Analiz bu nedenle ders düzeyinde tutulmuş ve tahmini alt konu sayıları verilmemiştir.',
    ],
    table: {
      caption: 'Son 6 TUS (2024/1–2026/2, 1.195 soru) ön değerlendirmesine göre 11 dersin soru sayısı, çözüm desteği ve konu kapsamı',
      headers: ['Ders', 'Son 6 TUS soru', 'Çözüm desteği (Doğrudan + Dolaylı)', 'Konu kapsamı'],
      rows: [
        ['Farmakoloji / Biyokimya / Mikrobiyoloji', '106 / 109 / 108', '%56,6 / %56,0 / %55,6', '%97,2 / %92,7 / %97,2'],
        ['Patoloji / FHE', '107 / 90', '%47,7 / %38,9', '%93,5 / %96,7'],
        ['Anatomi', '78', '%28,2 (22/78)', '%92,3 (72/78)'],
        ['Pediatri / Dahiliye', '148 / 143', '%52,0 / %40,6', '%93,9 / %90,9'],
        ['Kadın Doğum', '60', '%35,0 (21/60)', '%96,7 (58/60)'],
        ['Genel Cerrahi / Küçük Stajlar', '120 / 126', '%31,7 / %30,2', '%86,7 / %86,5'],
      ],
    },
    actionSteps: [
      'Görsel ağırlıklı Anatomi konularında düz metin kartlar Görsel Gizleme (Image Occlusion) kartlarıyla desteklenmelidir.',
      'Çözüm desteği düşük derslerde konu okumasından sonra vaka temelli soru çözümüne daha fazla süre ayrılmalıdır.',
      'Analiz sayfasında yalnızca Konu Kapsamı sınıfında kalan sorular deneme yanlışlarıyla karşılaştırılmalı ve eksik ayrıntılar kısa kartlara dönüştürülmelidir.',
      'Derslere göre günlük kart dağılımı [çalışma planı aracında](/calisma-plani/) ayarlanmalıdır.',
    ],
    faq: [
      {
        q: 'Kartların en çok soru çözdürdüğü TUS dersleri hangileridir?',
        a: 'Son 6 TUS ön değerlendirmesinde en yüksek çözüm desteği Farmakoloji (%56,6), Biyokimya (%56,0), Mikrobiyoloji (%55,6) ve Pediatri (%52,0) derslerinde ölçülmüştür.',
      },
      {
        q: 'Anatomi ve Küçük Stajlarda çözüm desteği neden düşüktür?',
        a: 'Anatomide 78 sorunun 50’si, Küçük Stajlarda 126 sorunun 71’i yalnızca Konu Kapsamı sınıfında kalmıştır. Bu sorularda konu destede bulunmakta, ancak sorulan ayrıntı kartta yer almamaktadır.',
      },
      {
        q: 'Konu kapsamı ile çözüm desteği arasındaki fark nedir?',
        a: 'Konu kapsamı (%92,7) sorulan konunun destede bulunduğunu göstermektedir. Çözüm desteği (%43,6) ise kartın soruyu doğrudan ya da tek bir yorum adımıyla çözdürdüğünü göstermektedir.',
      },
      {
        q: 'Her dersin analizine nereden ulaşılır?',
        a: 'Her dersin soru sayısı, kart sayısı ve çözüm desteği [TUS çıkmış sorular ve analiz](/tus-cikmis-sorular-ve-analiz/) sayfasındaki tabloda yer almaktadır.',
      },
    ],
    boundaryNote:
      'Oranlar TusAnkim’in son 6 TUS (2024/1–2026/2) için yaptığı yapay zekâ destekli ön sınıflamaya dayanmaktadır. Oranlar, kartların sınavda belirli bir net kazandıracağını göstermemektedir.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu Tablo 1B (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM TUS Çıkmış Sorular Arşivi (2. Dönem)',
        url: 'https://www.osym.gov.tr/SinavGrubu/Menu/1892',
        publisher: 'ÖSYM',
      },
      {
        label: '11 dersin referans cetveli (2024/1–2026/2)',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
    ],
    relatedLinks: [
      { label: 'Hangi dersten kaç soru çıkar?', href: '/rehber/tus-hangi-dersten-kac-soru-cikar/' },
      { label: 'TUS Çıkmış Sorular ve Analiz', href: '/tus-cikmis-sorular-ve-analiz/' },
      { label: 'TUS Çalışma Planı Hesaplayıcı', href: '/calisma-plani/' },
    ],
    keywords: 'tus branş branş konu dağılımı 11 ders soru analizi farmakoloji pediatri anatomi küçük stajlar',
  },
  {
    slug: 'tus-ek-yerlestirme-nedir',
    order: 15,
    published: '2026-11-26',
    updated: '2026-12-02',
    category: 'Tercih ve Yerleştirme',
    tone: 'Markasız',
    questionH1: 'TUS ek yerleştirme nedir, kimler başvurabilir?',
    seoTitle: 'TUS ek yerleştirme nedir? Başvuru şartları | TusAnkim',
    seoDescription:
      'TUS ek yerleştirmesi, ilk yerleştirmede boş kalan kontenjanlar için yapılmaktadır. Şartlar: o döneme girmek, yerleşmemiş olmak, 45 puan ve dil yeterliliği.',
    directAnswer:
      'TUS ek yerleştirmesi, ilk yerleştirmeden sonra boş kalan uzmanlık kontenjanları için merkezi olarak yapılan ikinci bir tercih ve yerleştirme işlemidir. 2026-TUS 2. dönem başvuru kılavuzuna göre o döneme girmiş, hiçbir programa yerleşmemiş, ilgili puanı en az 45 olan ve yabancı dil şartını sağlayan adaylar başvurabilmektedir.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: ilk yerleştirmede bir programa yerleşip kayıt yaptırmayan aday ek yerleştirmeye başvurabilmektedir. Ek yerleştirmede 45 puan barajının ve yabancı dil şartının gevşetildiği de düşünülmektedir. Bunlara ek olarak ek yerleştirmede çok az kontenjan kaldığı sanılmaktadır.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre ek yerleştirmeye yalnızca o sınav dönemine girmiş ve o dönemin sonucuyla hiçbir programa yerleşmemiş adaylar başvurabilmektedir. Adayın yerleştirmeye esas puanının da 45 ve üzeri olması gerekmektedir. Bu nedenle ilk yerleştirmede bir programa yerleşen aday, kayıt yaptırmasa bile ek yerleştirmeye katılamamaktadır. Kılavuz yabancı dil yeterliliğini ek yerleştirme için de aramaktadır.',
      'Ek yerleştirme için ayrıca tercih ücreti ödenmekte ve ücreti tercih süresi içinde yatırmayan adayın tercihleri geçersiz sayılmaktadır. Ek yerleştirmede başvuru kılavuzundaki ilke ve kurallar uygulandığı için en fazla 30 tercih ve eşit puanda üst tercih önceliği burada da geçerlidir.',
      'Boş kontenjanlar; hiç tercih edilmeyen kadrolardan, yerleştirildiği hâlde atanmaya uygun olmayan adayların kadrolarından ve süresi içinde başvurmayan adayların kadrolarından oluşmaktadır. Son iki dönemin kontenjan ve yerleşme sayıları [2026-TUS 2. dönem yerleştirme sonuçları](https://dokuman.osym.gov.tr/web/2026/10/2026-tus-2donem-yerlestirme-sonuclarina-liskin-en-buyuk-ve-en-kucuk-puanlar-genel-yabanci-uyruklu-uzp3a0-16132230.pdf) ile [2026-TUS 1. dönem ek yerleştirme sonuçlarına](https://dokuman.osym.gov.tr/pdfdokuman/2026/TUSDONEM-1/EK/ek_minmax02072026.pdf) göre aşağıdaki tabloda verilmektedir.',
      'Ek yerleştirme sonuçlarının ilanından bir iş günü sonra başlayan 10 iş günü içinde yerleşilen kuruma kayıt yaptırılması zorunludur. Ek yerleştirmede bir programa yerleşip eğitime başlamayan adayın puanı da [16 Mayıs 2024 tarihli yönetmelik değişikliği](https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm) gereği bu durumdan sonra yapılan ilk sınavda %5 düşürülmektedir.',
    ],
    table: {
      caption: '2026-TUS 1. ve 2. dönem ek yerleştirme verileri',
      headers: ['Veri', 'Sayı ya da tarih', 'Açıklama'],
      rows: [
        ['2026/2 ilk yerleştirme', '8.637 kontenjan', '1.013 kontenjan boş kalmış, sonuçlar 16 Ekim 2026’da açıklanmıştır'],
        ['2026/2 ek yerleştirme tablosu', '774 program, 1.416 kontenjan', '1.261 genel ve 155 yabancı uyruklu kontenjandır; 23 Kasım düzeltmesiyle yanlışlıkla bildirilen 14 program (26 kontenjan) çıkarılmıştır'],
        ['2026/2 ek tercih dönemi', '20–26 Kasım 2026', 'Ek yerleştirme tablosu 20 Kasım 2026’da ilan edilmiştir'],
        ['2026/1 ek yerleştirme sonucu', '901 program, 2.450 kontenjan', '603 aday (%24,6) yerleşmiş, sonuçlar 2 Temmuz 2026’da açıklanmıştır'],
      ],
    },
    actionSteps: [
      'İlk yerleştirmede yerleşilemediyse ek yerleştirme duyuruları düzenli olarak izlenmelidir; 2026-TUS 2. döneminde ek tercih, yerleştirme sonuçlarından yaklaşık 5 hafta sonra başlamıştır.',
      'Ek yerleştirme tablosu yayımlandıktan sonra çıkan düzeltme duyuruları da okunmalıdır.',
      'Tercih ücreti, tercihler sisteme kaydedildikten sonra kredi kartı ya da banka kartıyla tercih süresi bitmeden ödenmelidir.',
      'Önceki dönemlerin en küçük puanları ve doluluk oranları [taban puanları sayfasında](/tus-taban-puanlari-ve-kontenjan/) karşılaştırılmalıdır.',
      'Yerleştirme sonuç belgesi adaylara gönderilmediği için sonuç, ilan tarihinde sonuç sisteminden kontrol edilmelidir.',
    ],
    faq: [
      {
        q: 'İlk yerleştirmede yerleşip kayıt yaptırmayan aday ek yerleştirmeye başvurabilir mi?',
        a: 'Hayır, ek yerleştirmeye yalnızca o dönemin sonucuyla hiçbir programa yerleşmemiş adaylar başvurabilmektedir.',
      },
      {
        q: 'İlk yerleştirmede hiç tercih yapmayan aday ek yerleştirmeye başvurabilir mi?',
        a: 'Evet, o döneme girmiş, hiçbir programa yerleşmemiş, puanı 45 ve üzeri olan ve yabancı dil şartını sağlayan adaylar başvurabilmektedir.',
      },
      {
        q: 'Ek yerleştirmede yerleşip eğitime başlamayan adaya %5 kesinti uygulanır mı?',
        a: 'Evet, yerleşip eğitime başlamayan adayın puanı bu durumdan sonra yapılan ilk sınavda %5 düşürülmektedir.',
      },
      {
        q: 'Ek yerleştirme kayıt süresi kaç gündür?',
        a: 'Kayıt, sonuçların ilanından bir iş günü sonra başlayan 10 iş günü içinde yapılmaktadır.',
      },
    ],
    boundaryNote:
      'Ek yerleştirme kuralları 2026-TUS 2. dönem başvuru kılavuzuna, sayılar 2026-TUS 1. ve 2. dönem yerleştirme verilerine dayanmaktadır. Her dönemin ek kontenjanları ve tercih tarihleri o döneme ait duyurularda ilan edilmektedir.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 5, 6, 7 (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: '2026-TUS 2. Dönem Yerleştirme En Büyük ve En Küçük Puanlar (16 Ekim 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/10/2026-tus-2donem-yerlestirme-sonuclarina-liskin-en-buyuk-ve-en-kucuk-puanlar-genel-yabanci-uyruklu-uzp3a0-16132230.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: '2026-TUS 1. Dönem Ek Yerleştirme Sonuçları (2 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/pdfdokuman/2026/TUSDONEM-1/EK/ek_minmax02072026.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: '2026-TUS 2. Dönem ek yerleştirme duyuruları (20 ve 23 Kasım 2026)',
        url: 'https://www.osym.gov.tr',
        publisher: 'ÖSYM',
      },
      {
        label: 'Yönetmelik Değişikliği: %5 Puan Kesintisi (16 Mayıs 2024, Sayı 32548)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm',
        publisher: 'Resmî Gazete',
      },
    ],
    relatedLinks: [
      { label: 'TUS tercihi nasıl yapılır?', href: '/rehber/tus-tercihi-nasil-yapilir/' },
      { label: 'TUS’ta %5 puan kesintisi', href: '/rehber/tus-yuzde-5-puan-kesintisi/' },
      { label: 'TUS Taban Puanları ve Kontenjan', href: '/tus-taban-puanlari-ve-kontenjan/' },
      { label: 'TUS yabancı dil şartı', href: '/rehber/tus-yabanci-dil-sarti/' },
    ],
    keywords: 'tus ek yerleştirme nedir kimler başvurabilir ek tercih şartları 2026 ek kontenjan',
  },
];

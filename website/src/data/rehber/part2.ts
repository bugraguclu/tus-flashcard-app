import type { RehberArticle } from './types';

export const REHBER_PART_2: RehberArticle[] = [
  {
    slug: 'tus-puani-nasil-hesaplanir',
    order: 4,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'Sınav ve Takvim',
    tone: 'Markasız',
    questionH1: 'TUS puanı nasıl hesaplanır? %5 kesinti ve 45 barajı',
    seoTitle: 'TUS puanı nasıl hesaplanır? %5 kesinti kuralı | TusAnkim',
    seoDescription:
      'TUS puanı nasıl hesaplanır? 4 yanlış 1 doğruyu götürür. Klinik puanı %40 Temel + %60 Klinik, Temel puanı %60 + %40 ağırlıklıdır. 45 barajı ve %5 kesinti.',
    directAnswer:
      'TUS puanı, Temel ve Klinik testlerin standart puanlarından hesaplanan ağırlıklı puandır. Klinik Tıp Puanı %40 Temel ve %60 Klinik, Temel Tıp Puanı ise %60 Temel ve %40 Klinik standart puanla hesaplanmaktadır. Her test 100 sorudan oluşmakta ve her testte 4 yanlış 1 doğruyu götürmektedir. Yerleştirme için ilgili puanın 45 ve üzerinde olması ve yabancı dil yeterliliği gerekmektedir. Belirli durumlarda puan %5 düşürülmektedir.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: Klinik TUS puanını yalnızca Klinik testteki net belirlemektedir. Uzmanlık eğitimine devam eden, istifa eden ya da yerleşip başlamayan adaylarda puan kesintisinin eski mevzuattaki gibi %2 olduğu da sanılmaktadır. Deneme sonrasında internetteki hesaplayıcılardan çıkan puanın kesin puan olduğu da düşünülmektedir.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre Temel Tıp Bilimleri Testi Anatomi, Fizyoloji, Histoloji ve Embriyoloji, Biyokimya, Mikrobiyoloji, Patoloji ve Farmakoloji alanlarını kapsamaktadır. Klinik Tıp Bilimleri Testi ise Dâhiliye grubu, Pediatri, Cerrahi grubu ile Kadın Hastalıkları ve Doğum alanlarından oluşmaktadır. Soru dağılımının örnekleri [son 6 sınavın çıkmış soru analizinde](/tus-cikmis-sorular-ve-analiz/) yer almaktadır.',
      'Ham puan, bir testteki doğru sayısından yanlış sayısının dörtte birinin çıkarılmasıyla bulunan nettir. Her testin ham puanı ayrı ayrı ortalaması 50, standart sapması 10 olan standart puana dönüştürülmektedir. Ağırlıklı puanlar ise kılavuzdaki dönüşüm formülüyle en yükseği 85 olan K ve T puanlarına çevrilmektedir. Örnek olarak Temel testte 65 doğru ve 20 yanlış (60,00 net), Klinik testte 68 doğru ve 18 yanlış (63,50 net) yapan adayın toplam neti 123,50’dir. TusAnkim puan hesaplayıcısı bu aday için yaklaşık 63,3 K ve 62,9 T puanı tahmin etmektedir. Hesaplayıcı dönemin ortalamasını ve standart sapmasını bilmediği için bu değerler tahmindir ve resmî sonucu göstermemektedir.',
      'Puan kesintisi, [Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği’nde](https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm) düzenlenen ve belirli adayların puanını düşüren kuraldır. Kesinti oranı [16 Mayıs 2024 tarihli değişiklikle](https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm) %2’den %5’e çıkarılmıştır. Kılavuza göre uzmanlık eğitimine devam ederken sınava giren adayın puanı %5 düşürülmektedir. Eğitimden istifa eden ya da bir programa yerleştiği hâlde eğitime başlamayan adayda ise kesinti, bu durumu takip eden ilk sınavda uygulanmaktadır. Takip eden ilk sınav, adayın başvurduğu ilk sınav değil, bu süre içinde yapılan ilk sınavdır.',
      'Kesinti uygulandığında 65,0 olarak hesaplanan puan 61,75’e inmektedir (× 0,95). Kesintiden sonra 65 puana ulaşmak için yaklaşık 68,4 puan gerekmektedir. Hesaplayıcının tahminine göre bu puan yaklaşık 143 toplam nete karşılık gelmektedir. Yerleştirmede puanla birlikte tercih sırası ve programların kontenjanları da dikkate alınmaktadır. Adaylar en fazla 30 tercih yapabilmektedir. Yabancı dil yeterliliği için YDS ya da TIPDİL gibi kılavuzda sayılan sınavlardan en az 50 puan veya buna denk kabul edilen uluslararası bir belge gerekmektedir. Dil sınavı sonuçları sınav tarihinden itibaren beş yıl geçerlidir.',
    ],
    table: {
      caption: '2026-TUS 2. dönem başvuru kılavuzuna göre TUS ağırlıkları, baraj ve kesinti kuralları',
      headers: ['Bileşen', 'Kural / oran', 'Dayanağı ve etkisi'],
      rows: [
        ['Ham puan', 'Doğru − (Yanlış / 4)', 'Temel ve Klinik test için ayrı ayrı hesaplanır'],
        ['Temel Tıp Puanı (T)', '%60 Temel + %40 Klinik', 'Temel bilimler uzmanlık alanlarının tercihinde kullanılır'],
        ['Klinik Tıp Puanı (K)', '%40 Temel + %60 Klinik', 'Klinik dallarda kullanılır; %40’ı Temel standart puanından gelir'],
        ['Tercih barajı', '45,000 puan', 'İlgili puanı 45’in altında olan aday o puan türüyle yerleştirmeye katılmaz'],
        ['Puan kesintisi', '%5 kesinti (× 0,95)', 'Eğitim sürerken girilen sınavda; istifa ya da yerleşip başlamama sonrasında ilk sınavda'],
        ['Yabancı dil şartı', 'En az 50 puan (5 yıl geçerli)', 'Dil yeterliliği olmayan adayın yerleştirilse bile ataması yapılmaz'],
      ],
    },
    actionSteps: [
      'Deneme netleri puan hesaplayıcıya girilirken kesinti durumunda olan adaylar %5 kesinti seçeneğini işaretlemelidir.',
      'Kesinti durumu Aday Başvuru Formunda doğru beyan edilmelidir, çünkü yanlış beyan sınavdan sonra tespit edilirse kazanılan tüm haklar kaybedilmektedir.',
      'Yabancı dil belgesinin beş yıllık süresi, ilgili dönemin başvurusunun ilk günü esas alınarak kontrol edilmelidir.',
      'Tercih listesinin başına en çok istenen programlar, ortasına sıralamaya uygun programlar, sonuna da yerleşme olasılığı yüksek programlar yazılmalıdır.',
    ],
    boundaryNote:
      'Formül ve katsayılar 2026-TUS 2. dönem başvuru kılavuzuna dayanmaktadır. Dönemin ortalaması, standart sapması ve iptal edilen sorular resmî sonucu değiştirdiği için her dönemin güncel kılavuzu ve Resmî Gazete’deki mevzuat ayrıca kontrol edilmelidir.',
    sources: [
      {
        label: 'ÖSYM — 2026-TUS 2. Dönem Başvuru Kılavuzu (4. Değerlendirme İşlemleri)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği (Resmî Gazete, Sayı 31942)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm',
        publisher: 'Resmî Gazete',
      },
      {
        label: 'TusAnkim — TUS çıkmış soru analizi (son 6 sınav, 1.195 soru)',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
    ],
    relatedLinks: [
      { label: 'TUS puan hesaplayıcı', href: '/puan-hesapla/' },
      { label: '2027 TUS tarihleri ve çalışma planı', href: '/rehber/2027-tus-tarihleri-ve-calisma-plani/' },
      { label: '11 ÖSYM TUS branşının referansları', href: '/tus-cikmis-sorular-ve-analiz/' },
    ],
    keywords: 'tus puanı nasıl hesaplanır %5 kesinti 45 barajı temel klinik ağırlık',
  },
  {
    slug: '2027-tus-tarihleri-ve-calisma-plani',
    order: 5,
    published: '2026-11-21',
    updated: '2026-12-02',
    category: 'Sınav ve Takvim',
    tone: 'Markasız',
    questionH1: '2027 TUS tarihleri neler, kalan güne göre nasıl çalışılır?',
    seoTitle: '2027 TUS tarihleri ve kalan güne göre plan | TusAnkim',
    seoDescription:
      '2027 TUS tarihleri: 1. Dönem 27 Mart 2027, 2. Dönem 22 Ağustos 2027. Başvuru ve sonuç günleri ile 120–365 gün kalan adaylar için günlük kart ve tekrar planı.',
    directAnswer:
      '2027 yılı sınav takvimine göre 2027-TUS 1. Dönem 27 Mart 2027’de, 2027-TUS 2. Dönem ise 22 Ağustos 2027’de yapılacaktır. Bu yazıdaki planda sınava kalan gün sayısına göre günde 40–80 yeni kart açılmakta, sınavdan önceki son 30–60 gün deneme ile tekrara ayrılmaktadır.',
    whyMisconceived: [
      'İnternetteki yaygın inanışlar şu şekildedir: TUS hazırlığı bütün kitapların üç kez baştan sona okunmasıyla tamamlanmaktadır. Sınava 4 ay (120 gün) kalan adayın da 12 aylık (365 gün) hazırlık temposunu sürdürebileceği düşünülmektedir. Bu planlar hangi konunun hatırlandığını ölçmemektedir ve günlük yeni kart sayısına ya da tekrar süresine bir sınır koymamaktadır.',
    ],
    truthParagraphs: [
      '[2027 yılı sınav takvimine](https://www.osym.gov.tr/) göre 2027-TUS 1. Dönem başvuruları 2–10 Şubat 2027’de alınacak, sonuçlar 22 Nisan 2027’de açıklanacaktır. 2027-TUS 2. Dönem başvuruları 5–13 Temmuz 2027’de alınacak, sonuçlar 16 Eylül 2027’de açıklanacaktır. Tercih ve başvuru kuralları her dönemin [TUS kılavuzunda](https://www.osym.gov.tr/SinavGrubu/Menu/1889) yer almaktadır.',
      'Kalan güne göre tempo, TusAnkim’in FSRS-6 simülasyonuyla hesaplanmıştır. Simülasyon [FSRS-6 algoritma şartnamesine](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm) dayanmaktadır ve %90 hatırlama hedefini kullanmaktadır. Simülasyona göre 9.575 kartlık destede günde 60 yeni kart açıldığında kartlar 160 günde bitmektedir. 270. günde günlük tekrar süresi 50 dakikaya inmektedir.',
      'Sınava 120 gün kalmışsa 9.575 kartın tamamı ancak günde 80 yeni kartla 120. günde bitirilebilmektedir. Bu tempoda günlük ortalama 473 kart (157 dk), en yoğun gün ise 206 dakikadır. Deneme çözmeye zaman kalması için tek bir ders grubuna odaklanmak daha uygulanabilir bir seçenektir. Temel Bilimler (3.957 kart) günde 40 yeni kartla 99 günde, günde 60 yeni kartla 66 günde bitmektedir. Bu iki tempoda 120 günlük ortalama sırasıyla 71 ve 75 dakika, en yoğun gün 98 ve 132 dakikadır. Klinik Bilimler (4.812 kart) günde 60 yeni kartla 81 günde bitmektedir; 120 günlük ortalaması 89 dakika, en yoğun günü 138 dakikadır. Tek bir derse ait yaklaşık 800 kart ise günde 40 yeni kartla 20 günde bitmektedir; 120 günlük ortalaması günde 52 karttır (16 dk).',
    ],
    table: {
      caption: '2027 TUS sınav takvimi ve kalan süreye göre önerilen tempo',
      headers: ['Dönem / kalan süre', 'Resmî tarih / tempo', 'Önerilen kapsam', 'Tahmini günlük yük (FSRS-6)'],
      rows: [
        ['2027-TUS 1. Dönem', '27 Mart 2027 (başvuru: 2–10 Şubat)', 'Sonuç: 22 Nisan 2027', '2027 yılı sınav takvimi'],
        ['2027-TUS 2. Dönem', '22 Ağustos 2027 (başvuru: 5–13 Temmuz)', 'Sonuç: 16 Eylül 2027', '2027 yılı sınav takvimi'],
        ['120 gün (4 ay)', '80 yeni/gün veya tek grup (40–60/gün)', 'Önce zayıf branşlar ve çıkmış sorular', 'Tek grup ort. 71–89 dk/gün; tüm kartlar 80/gün ort. 157 dk/gün'],
        ['180 gün (6 ay)', '60 yeni kart / gün', '9.575 kart 160. günde biter', 'Ort. 388 kart (~124 dk/gün)'],
        ['270 gün (9 ay)', '40–60 yeni kart / gün', '9.575 kartın tamamı ve 2. tur deneme tekrarları', 'Ort. 298–331 kart (~93–102 dk/gün)'],
        ['365 gün (12 ay)', '40 yeni kart / gün', '240. günde biter; son 4 ay denemeye kalır', 'Ort. 266 kart (~81 dk/gün)'],
      ],
    },
    actionSteps: [
      'Sınav ve başvuru tarihleri ile YDS ve TIPDİL tarihleri takvime işlenmeli, sınav takviminin güncel sürümü düzenli olarak kontrol edilmelidir.',
      'Yabancı dil belgesi sonuçlar açıklanmadan önce hazır olmalıdır, çünkü dil yeterliliği tercih aşamasında kontrol edilmektedir.',
      'Günlük süre kart tekrarı, soru çözümü ve konu okuma için ayrı ayrı belirlenmeli, Kronometre ve Çalışma Planı aynı haftalık hedefe bağlanmalıdır.',
      'Sınavdan 30 gün önce yeni kart açılması azaltılmalı, yalnızca vadesi gelen tekrarlar ve yanlış soru analizi sürdürülmelidir.',
    ],
    faq: [
      {
        q: '2027 TUS ne zaman?',
        a: '2027 yılı sınav takvimine göre 2027-TUS 1. dönem 27 Mart 2027’de, 2. dönem 22 Ağustos 2027’de yapılacaktır. Başvurular 2–10 Şubat ve 5–13 Temmuz 2027 tarihlerinde alınacaktır.',
      },
      {
        q: '2027 TUS geç başvuru günü ne zaman?',
        a: 'Geç başvuru günü 1. dönem için 17 Şubat 2027, 2. dönem için 22 Temmuz 2027’dir. Bu günde başvuru ücreti artırımlı olarak aynı gün saat 23.59’a kadar ödenmektedir.',
      },
      {
        q: '2027 TUS tercih tarihleri belli mi?',
        a: 'Hayır, tercih ve ek yerleştirme tarihleri yıllık takvimde yer almamakta ve sonuçlardan sonra duyurulmaktadır. 2026-TUS 2. dönemde tercihler sonuçtan yaklaşık 2 hafta sonra, ek tercihler ise yerleştirmeden 5 hafta sonra alınmıştır.',
      },
      {
        q: 'Takvimdeki sonuç tarihleri değişebilir mi?',
        a: 'Evet, takvimdeki sonuç tarihleri planlanan tarihlerdir. Sınava ilişkin bir dava açılırsa sonuçlar mahkeme kararından sonra açıklanabilmektedir.',
      },
    ],
    boundaryNote:
      '2027 sınav, başvuru ve sonuç tarihleri 2027 yılı sınav takvimine dayanmaktadır. Takvim güncel gelişmelere göre yenilenebildiği için duyurular osym.gov.tr adresinden ayrıca izlenmelidir.',
    sources: [
      {
        label: 'ÖSYM 2027 Yılı Sınav Takvimi (28 Ekim 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/10/osym-2027-yili-sinav-takvimi-7d09wi-28090734.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM — Tıpta Uzmanlık Eğitimi Giriş Sınavı (TUS) sayfası',
        url: 'https://www.osym.gov.tr/SinavGrubu/Menu/1889',
        publisher: 'ÖSYM',
      },
      {
        label: 'FSRS-6 Algoritma Şartnamesi',
        url: 'https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm',
        publisher: 'Open Spaced Repetition',
      },
    ],
    relatedLinks: [
      { label: 'TUS puan ve hedef net hesaplayıcı', href: '/puan-hesapla/' },
      { label: 'TUS’ta kaç kart çalışılmalı?', href: '/rehber/tusta-kac-kart-calisilmali/' },
      { label: 'Kronometre ve çalışma takvimi rehberi', href: '/yardim/kronometre/' },
      { label: 'TUS başvurusu nasıl yapılır?', href: '/rehber/tus-basvurusu-nasil-yapilir/' },
    ],
    keywords: '2027 tus ne zaman 2027 tus tarihleri başvuru takvimi mart ağustos çalışma planı',
  },
];

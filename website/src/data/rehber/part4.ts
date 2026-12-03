import type { RehberArticle } from './types';

export const REHBER_PART_4: RehberArticle[] = [
  {
    slug: 'tus-tercihi-nasil-yapilir',
    order: 9,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Tercih ve Yerleştirme',
    tone: 'Markasız',
    questionH1: 'TUS tercihi nasıl yapılır?',
    mythHeading: 'Tercih listesiyle ilgili yanlış bilinenler',
    truthHeading: 'Kılavuza göre yerleştirme',
    seoTitle: 'TUS tercihi nasıl yapılır? 30 tercih kuralı | TusAnkim',
    seoDescription:
      'TUS tercihi ais.osym.gov.tr üzerinden en fazla 30 programla yapılmaktadır. 45 puan barajı, yabancı dil, eşit puan, kayıt süresi ve %5 kesinti kuralları.',
    directAnswer:
      'TUS tercihi, adayın yerleşmek istediği uzmanlık programlarını ais.osym.gov.tr üzerinden öncelik sırasıyla bildirdiği işlemdir. Bir aday en fazla 30 program seçebilmekte ve yalnızca programın istediği puan türünde en az 45 puan aldığı programlara yerleştirilebilmektedir. 2026-TUS 2. dönem başvuru kılavuzuna göre tercih listesi, tercih süresi bitene kadar değiştirilebilmektedir.',
    whyMisconceived: [
      'Yerleştirmede yalnızca puana bakıldığı, programın listedeki sırasının sonucu değiştirmediği ve 30 tercihin tamamının doldurulması gerektiği sıkça söylenmektedir. Bunlara ek olarak 45 puanın herhangi bir puan türünde geçilmesinin bütün dallara başvuru hakkı verdiği ve yerleşip eğitime başlamamanın bedelinin %2 kesinti olduğu düşünülmektedir.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre tercihler internet üzerinden yapılmakta ve bir aday en fazla 30 tercih yapabilmektedir; tercih haklarının tamamını kullanma zorunluluğu yoktur. Her programa, o program için belirtilen Klinik Tıp (K) ya da Temel Tıp (T) puan türünde 45 ve üzeri puan alan adaylar arasından seçme yapılmaktadır. Tercih listesi süre içinde değiştirilebilmekte ya da tümüyle silinip yeniden oluşturulabilmektedir. Süre bittikten sonra liste değiştirilememektedir.',
      'Yerleştirme, adayların puanlarına, tercih sıralarına ve programların kontenjanlarına göre bilgisayarla yapılmaktadır. Puanı eşit olan adaylardan programı daha üst sırada tercih edene öncelik verilmekte, puanı ve tercih sırası aynı olan adaylar ise birlikte yerleştirilmektedir. Kılavuz bu nedenle programların en çok istenenden başlanarak sıralanmasını önermektedir. Kontenjanlar genel ve yabancı uyruklu olarak ayrılmakta, T.C. uyruklu adaylar yalnızca genel kontenjanları tercih edebilmektedir.',
      'Yabancı dil yeterliliği tercih aşamasında kontrol edilmekte ve bu şartı sağlamayan adayın yerleştirmesi yapılsa bile ataması yapılmamaktadır. Programın istediği özel koşulları taşımadan o programa yerleşen aday da programca kabul edilmemekte ve yerleştirmeden doğan bütün haklarını yitirmektedir.',
      'Puan kesintisi, yerleşilen programda eğitime başlanmaması ya da eğitim sürerken sınava girilmesi durumunda puandan yapılan düşüştür. Kesinti oranı [16 Mayıs 2024 tarihli yönetmelik değişikliğiyle](https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm) %2’den %5’e çıkarılmıştır. Bir programa yerleştiği hâlde eğitime başlamayan adayın puanı, adayın başvuracağı ilk sınavda değil, bu durumdan sonra yapılan ilk sınavda %5 düşürülmektedir. Eğitime devam ederken sınava giren adayın puanı ise girdiği her sınavda düşürülmektedir. [Uzmanlık eğitimi yönetmeliği](https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm) bu durumları 13. maddesinde düzenlemektedir.',
    ],
    table: {
      caption: '2026-TUS 2. döneminin tercih ve yerleştirme takvimi',
      headers: ['Aşama', 'Tarih ya da süre', 'Not'],
      rows: [
        ['Sınav', '23 Ağustos 2026', 'Temel ve Klinik testler aynı gün yapılmıştır'],
        ['Sonuçların açıklanması', '17 Eylül 2026', 'K ve T puanları ayrı ayrı hesaplanmıştır'],
        ['Tercih dönemi', '30 Eylül–7 Ekim 2026', 'Uluslararası dil belgesi en geç son günün 12.00’sinde ulaşmış olmalıdır'],
        ['Yerleştirme sonuçları', '16 Ekim 2026', 'Sonuç belgesi basılmamakta ve adaylara gönderilmemektedir'],
        ['Kayıt süresi', 'İlandan bir iş günü sonra başlayan 10 iş günü', 'Süresinde başvurmayan aday yerleştirmeden doğan haklarını kaybetmektedir'],
        ['Ek yerleştirme tercihi', '20–26 Kasım 2026', 'Yalnızca o dönem hiçbir programa yerleşmemiş adaylar başvurabilmiştir'],
      ],
    },
    actionSteps: [
      'Tercih yapılmadan önce tercih süresince yayımlanan tercih kılavuzu ve programların özel koşulları incelenmelidir.',
      'Tercih edilecek programların bulunduğu kurumların internet sayfalarındaki eğitim dili, çalışma koşulları ve ek şartlar liste kesinleşmeden önce okunmalıdır.',
      'Programların önceki yerleştirmelerdeki en küçük puanları [taban puanları sayfasında](/tus-taban-puanlari-ve-kontenjan/) karşılaştırılmalıdır.',
      'Program kodları gönderilmeden önce tek tek kontrol edilmelidir, çünkü yanlışlıkla girilen program tercih edilmiş gibi işlem görmektedir.',
    ],
    faq: [
      {
        q: 'TUS’ta 30 tercihin tamamını doldurmak zorunlu mudur?',
        a: 'Hayır, 30 tercih bir üst sınırdır ve kılavuza göre adaylar tercih haklarının tamamını kullanmak zorunda değildir. Listeye yalnızca eğitimine başlanacak programların yazılması gerekmektedir, çünkü yerleşilip eğitime başlanmayan program sonraki ilk sınavda %5 puan kesintisine yol açmaktadır.',
      },
      {
        q: 'Tercih listesi gönderildikten sonra değiştirilebilir mi?',
        a: 'Evet, tercihler tercih süresi içinde değiştirilebilmekte ya da tümüyle silinip yeniden yapılabilmektedir. Süre bittikten sonra değişiklik yapılamamakta ve değişiklik dilekçeleri işleme alınmamaktadır.',
      },
      {
        q: 'Aynı puana sahip iki adaydan hangisi yerleşir?',
        a: 'Programı tercih listesinde daha üst sırada gösteren aday öncelik kazanmaktadır. Puanı ve tercih sırası aynı olan adaylar ise programa birlikte yerleştirilmektedir.',
      },
      {
        q: 'Yerleştikten sonra kayıt için ne kadar süre vardır?',
        a: 'Kayıt süresi, yerleştirme sonuçlarının ilanından bir iş günü sonra başlamakta ve 10 iş günü sürmektedir.',
      },
    ],
    boundaryNote:
      'Tercih kuralları 2026-TUS 2. dönem başvuru kılavuzuna ve yürürlükteki uzmanlık eğitimi yönetmeliğine dayanmaktadır. Tercih takvimi, kontenjanlar ve dalların hangi puan türüyle öğrenci aldığı her dönemin tercih kılavuzunda ayrıca ilan edilmektedir.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.5, 5, 6, 7 (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği (Sayı 31942)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm',
        publisher: 'Resmî Gazete',
      },
      {
        label: 'Yönetmelik Değişikliği: %2’den %5’e Puan Kesintisi (16 Mayıs 2024, Sayı 32548)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm',
        publisher: 'Resmî Gazete',
      },
      {
        label: 'ÖSYM Resmî Duyurular Portalı',
        url: 'https://www.osym.gov.tr',
        publisher: 'ÖSYM',
      },
    ],
    relatedLinks: [
      { label: 'TUS Taban Puanları ve Kontenjan', href: '/tus-taban-puanlari-ve-kontenjan/' },
      { label: 'TUS ek yerleştirme nedir?', href: '/rehber/tus-ek-yerlestirme-nedir/' },
      { label: 'TUS’ta %5 puan kesintisi', href: '/rehber/tus-yuzde-5-puan-kesintisi/' },
      { label: 'TUS yabancı dil şartı', href: '/rehber/tus-yabanci-dil-sarti/' },
    ],
    keywords: 'tus tercihi nasıl yapılır 30 tercih 45 barajı eşit puan kayıt süresi yüzde 5 kesinti ek yerleştirme',
  },
  {
    slug: 'tus-yabanci-dil-sarti',
    order: 10,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Tercih ve Yerleştirme',
    tone: 'Markasız',
    questionH1: 'TUS’a yabancı dil puanı olmadan girilir mi?',
    mythHeading: 'Dil belgesiyle ilgili yanlış bilinenler',
    truthHeading: '50 puan ve 5 yıl kuralı',
    seoTitle: 'TUS yabancı dil şartı: 50 puan ve 5 yıl kuralı | TusAnkim',
    seoDescription:
      'Evet, yabancı dil puanı olmadan TUS’a girilebilmektedir; yerleştirme için ise son 5 yılda alınmış en az 50 puan gerekmektedir. Geçerli belgeler ve süreler.',
    directAnswer:
      'Evet, yabancı dil puanı olmadan TUS’a başvurulabilmekte ve sınava girilebilmektedir. Yabancı dil şartı, sınavda değil yerleştirme ve ek yerleştirme aşamasında aranan bir yeterliliktir. 2026-TUS 2. dönem başvuru kılavuzuna göre bu yeterlilik İngilizce, Fransızca ya da Almancadan alınmış en az 50 puanla sağlanmaktadır.',
    whyMisconceived: [
      'Yabancı dil puanı olmayan adayın TUS’a başvuramadığı ve dil belgesinin ancak hastanedeki kayıt gününde istendiği sanılmaktadır. Bunlara ek olarak dil sonucunun 5 yıllık süresinin TUS sınav günü ya da tercih günü esas alınarak hesaplandığı düşünülmektedir. Uluslararası bir dil belgesinin tercih döneminde sisteme kendiliğinden yansıdığı da sanılmaktadır.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf), sınava girmek için diploma tescilini, yerleştirme için ise yabancı dil yeterliliğini aramaktadır. Kılavuz bu kuralı [Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliğinin](https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm) 12. maddesinin 4. fıkrasına dayandırmaktadır. Dil belgesi olmayan aday başvurusunu yapıp sınava girebilmektedir. Yeterlilik tercih aşamasında kontrol edilmekte, şartı sağlamayan adayın yerleştirmesi yapılsa bile ataması yapılmamaktadır.',
      'Yeterlilik İngilizce, Fransızca ya da Almanca dillerinden biriyle belgelenmektedir. Kabul edilen sonuçlar YDS’de ya da Bakanlık veya YÖK tarafından yapılan veya yaptırılan bir sınavda 100 üzerinden en az 50 puandır. Kılavuz Bakanlık sınavı olarak TÖMER TIPDİL’i anmaktadır. Bu puana denk sayılan uluslararası belgeler [yabancı dil sınavları eşdeğerlikleri](https://www.osym.gov.tr/esdegerlikler) listesinde yayımlanmaktadır. Kılavuza göre uluslararası sınavların eşdeğerliği, kanun gereği uzman raporlarına dayanan bir yönetim kurulu kararıyla belirlenmektedir.',
      'Dil sınavı sonucu, sınav tarihinden itibaren 5 yıl geçerlidir. Sürenin dolup dolmadığı TUS sınav günü ya da tercih günü değil, ilgili TUS döneminin başvuru süresinin ilk günü esas alınarak hesaplanmaktadır. [2027 yılı sınav takvimine](https://dokuman.osym.gov.tr/web/2026/10/osym-2027-yili-sinav-takvimi-7d09wi-28090734.pdf) göre bu gün 2027-TUS 1. dönemi için 2 Şubat 2027, 2. dönemi için 5 Temmuz 2027’dir.',
      'Tercihten önce yapılması gereken işlem belgenin türüne göre değişmektedir. YDS sonuçları sisteme kendiliğinden yansımaktadır. Diğer sonuçlarda ise sonucun ilgili kurumca bildirilmesi ya da belgenin adayca gönderilmesi gerekmektedir. Bu işlemler aşağıdaki tabloda belge türüne göre verilmektedir.',
    ],
    table: {
      caption: '2026-TUS 2. dönem başvuru kılavuzuna göre dil belgesinin türüne göre tercihten önce yapılması gereken işlemler',
      headers: ['Belge', 'Tercih için gereken işlem', 'Son süre'],
      rows: [
        ['YDS sonucu', 'Kayıtlardaki sonuç tercih aşamasında kendiliğinden kontrol edilmektedir', 'Tercih süresi'],
        ['Bakanlık sınavı (TÖMER TIPDİL)', 'Sonucun ilgili kurumca bildirilmesi gerekmektedir', 'Tercih işlemlerinden önce'],
        ['YÖK sınavı', 'Sonucun ilgili kurumca bildirilmesi gerekmektedir', 'Tercih işlemlerinden önce'],
        ['Uluslararası belge', 'Belgenin dilekçe ekinde gönderilmesi gerekmektedir', 'Tercih süresinin son günü 12.00'],
        ['Farklı kimlik numarası', 'Dil sınavındaki numara ile TUS başvurusundaki numaranın eşleştirilmesi gerekmektedir', 'Tercih süresinin son günü 12.00'],
      ],
    },
    actionSteps: [
      'Dil sınavı sonucu henüz yoksa sınav TUS sonuçlarının sonrasına bırakılmamalıdır. 2026-TUS 2. döneminde sonuçların açıklanması (17 Eylül) ile tercih döneminin başlangıcı (30 Eylül) arasında yalnızca yaklaşık 2 hafta bulunmaktadır.',
      'Uluslararası bir belge kullanılacaksa belgenin güncel eşdeğerlik listesinde yer aldığı tercih döneminden önce doğrulanmalıdır.',
      'YDS sonucunun Aday İşlemleri Sistemindeki kayıtlarda göründüğü tercih döneminden önce kontrol edilmelidir.',
      'Belgenin 5 yıllık süresi hedeflenen dönemin başvurusundan önce dolacaksa yeni bir dil sınavı bu tarihten önce planlanmalıdır.',
    ],
    faq: [
      {
        q: 'TUS yabancı dil puanı kaç yıl geçerlidir?',
        a: 'Dil sınavı sonucu sınav tarihinden itibaren 5 yıl geçerlidir. Sürenin hesabında ilgili TUS döneminin başvuru süresinin ilk günü esas alınmaktadır.',
      },
      {
        q: 'Dil puanı 50’nin altındaysa TUS’a girilebilir mi?',
        a: 'Evet, dil şartı sınava giriş için aranmamaktadır. Ancak tercih, yerleştirme ve ek yerleştirme için en az 50 puan gerekmektedir.',
      },
      {
        q: 'Hangi yabancı diller TUS için geçerlidir?',
        a: 'Yönetmeliğin 12. maddesinin 4. fıkrası ve 2026-TUS 2. dönem başvuru kılavuzuna göre İngilizce, Fransızca ve Almanca dillerinden biri geçerlidir.',
      },
      {
        q: 'Uluslararası dil belgesi ne zamana kadar teslim edilmelidir?',
        a: '2026-TUS 2. dönem başvuru kılavuzuna göre belge, tercih süresinin son günü saat 12.00’ye kadar dilekçe ekinde ulaştırılmalıdır.',
      },
    ],
    boundaryNote:
      'Dil şartı 2026-TUS 2. dönem başvuru kılavuzuna ve yönetmeliğin 12. maddesinin 4. fıkrasına dayanmaktadır. Uluslararası sınavların güncel puan karşılıkları ve dönemlik teslim kuralları için eşdeğerlik listesi ve ilgili dönemin kılavuzu esas alınmalıdır.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.4, 5.3, 5.6 (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği md. 12/4 (Sayı 31942)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm',
        publisher: 'Resmî Gazete',
      },
      {
        label: 'ÖSYM Yabancı Dil Sınavları Eşdeğerlikleri',
        url: 'https://www.osym.gov.tr/esdegerlikler',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM 2027 Yılı Sınav Takvimi (28 Ekim 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/10/osym-2027-yili-sinav-takvimi-7d09wi-28090734.pdf',
        publisher: 'ÖSYM',
      },
    ],
    relatedLinks: [
      { label: 'TUS tercihi nasıl yapılır?', href: '/rehber/tus-tercihi-nasil-yapilir/' },
      { label: 'TUS başvurusu nasıl yapılır?', href: '/rehber/tus-basvurusu-nasil-yapilir/' },
      { label: '2027 TUS tarihleri ve çalışma planı', href: '/rehber/2027-tus-tarihleri-ve-calisma-plani/' },
      { label: 'TUS Taban Puanları ve Kontenjan', href: '/tus-taban-puanlari-ve-kontenjan/' },
    ],
    keywords: 'tus yabancı dil şartı yds yökdil 50 puan 5 yıl geçerlilik tus dil puanı olmadan girilir mi',
  },
  {
    slug: 'tusa-2-ay-kala-ne-yapmali',
    order: 11,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Çalışma Planı',
    tone: 'Yumuşak',
    questionH1: 'TUS’a 2 ay kala yeni kaynak açılır mı, nasıl çalışılır?',
    mythHeading: 'Son 2 ayda sık yapılan hatalar',
    truthHeading: 'Son 8 haftanın planı',
    seoTitle: 'TUS’a 2 ay kala ne yapmalı? 8 haftalık plan | TusAnkim',
    seoDescription:
      'TUS’a 2 ay kala yeni kaynak açılması önerilmemektedir. Plan, ilk 4 haftada 1–2 zayıf derste sınırlı yeni kart, son 4 haftada tekrar ve deneme içermektedir.',
    directAnswer:
      'Hayır, TUS’a 2 ay kala yeni bir kitap ya da tam bir kart destesi açılması önerilmemektedir. Bu planda ilk 4 haftada yalnızca seçilen 1–2 zayıf derste sınırlı sayıda yeni kart açılmakta, son 4 haftada ise yalnızca tekrar ve deneme yanlışları çalışılmaktadır.',
    whyMisconceived: [
      'Son 2 ayda bütün derslerin baştan taranması ve eksik konular için yeni bir kitap ya da soru bankası alınması sık verilen bir öneridir. Sınava kadar yeni kart eklenmeye devam edilmesi gerektiği de yaygın bir görüştür. Çalışan hekim, intörn ve tam zamanlı hazırlanan mezun için aynı günlük saat hedefinin uygulanabileceği de düşünülmektedir.',
    ],
    truthParagraphs: [
      '[Araştırmalar](https://doi.org/10.1037/0033-2909.132.3.354), aynı çalışma süresi tek seferde yoğunlaştırılmak yerine günlere yayıldığında öğrenilenin daha uzun süre hatırlandığını göstermektedir. TusAnkim’in FSRS-6 simülasyonu, 9.575 kartlık paketin kaç günde tamamlandığını %90 hatırlama hedefiyle hesaplamaktadır. Bu simülasyonda paket, günde 60 yeni kartla 160 günde tamamlanmaktadır. Simülasyondaki en yüksek tempo olan günde 140 yeni kartta bile ilk tur 69 gün sürdüğü için paketin 60 günde sıfırdan bitirilmesi mümkün görünmemektedir. Bu sonuçlar bir hesaplamaya dayanmakta olup tek tek adayların gerçek çalışma kayıtlarını yansıtmamaktadır.',
      'Plan bu nedenle son 8 haftayı iki aşamaya ayırmaktadır. İlk 4 haftada yalnızca öncelikli 1–2 zayıf derste yeni kart açılmaktadır. Aynı simülasyona göre 800 kartlık bir ders, günde 40 yeni kartla 20 günde tamamlanmaktadır. Katalogda Anatomi 477, Biyokimya 602, Mikrobiyoloji 730 ve Farmakoloji 827 karttan oluşmaktadır. Son 4 haftada yeni kart açılmamaktadır; 5. ve 6. haftalarda vadesi gelen tekrarlar ile tam denemeler, son 2 haftada yalnızca tekrarlar yapılmaktadır.',
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre Temel ve Klinik testler aynı gün 10.15 ve 14.45’te başlamakta, her biri 100 soru ve 135 dakikadan oluşmaktadır. Plandaki tam denemeler bu nedenle iki ayrı 135 dakikalık oturum olarak çözülmektedir. Plan çalışan hekim ya da intörn için günde 2–3 saat, tam zamanlı hazırlanan mezun için 5–6 saat önermektedir. Bu sürelerin sonuca etkisini gösteren güvenilir bir kanıta rastlanmamıştır.',
      'Yeni kart açılacak ders seçilirken kartların derslere göre konu kapsamı da dikkate alınabilir. Konu kapsamı, konusu kartlarda geçen soruların oranıdır. TusAnkim’in son 6 TUS (2024/1–2026/2, 1.195 soru) analizinde bu oran Mikrobiyoloji ve Farmakolojide %97,2, Genel Cerrahide %86,7 ve Küçük Stajlarda %86,5’tir. Oranlar, yapay zekâ desteğiyle son 6 TUS sınavı esas alınarak hesaplanmıştır.',
    ],
    table: {
      caption: 'TUS’a 2 ay (8 hafta) kala hafta hafta çalışma planı ve günlük süre dağılımı',
      headers: ['Dönem', 'Yeni Kart', 'Deneme ve Tekrar', 'Günlük Süre (Çalışan / Mezun)'],
      rows: [
        ['1–2. hafta (Gün 60–46)', 'Seçili 1–2 derste 30–40/gün', 'Vadesi gelen tekrar + haftada 1 tam deneme', '2–3 saat / 5–6 saat'],
        ['3–4. hafta (Gün 45–31)', 'Seçili derste 20–30/gün', 'Deneme yanlışlarının kısa karta çevrilmesi', '2–3 saat / 5–6 saat'],
        ['5–6. hafta (Gün 30–16)', '0 yeni kart (yalnız hata kartı)', 'Haftada 2 tam süreli (135+135 dk) deneme', '2–3 saat / 5–6 saat'],
        ['7–8. hafta (Gün 15–1)', '0 yeni kart', 'Yalnız FSRS-6 tekrarları ve son hata listesi', '2 saat / 4–5 saat'],
      ],
    },
    actionSteps: [
      'Günlük yeni kart sayısı, deste seçeneklerindeki yeni kart sınırıyla sabitlenmelidir.',
      'Tam denemeler sınavın gerçek başlama saatlerinde ve cevap kâğıdı kullanılarak çözülmelidir.',
      'Her deneme yanlışı, iki kavram arasındaki farkı soran tek cümlelik bir karşılaştırma kartına dönüştürülmelidir.',
      'Nöbet ertesi günlerde yeni konu açılmamalı, yalnızca vadesi gelen tekrarlar tamamlanmalıdır.',
      'Kalan güne göre günlük kart yükü [çalışma planı aracında](/calisma-plani/) hesaplanmalıdır.',
    ],
    faq: [
      {
        q: 'TUS’a 2 ay kala 9.575 kartlık deste sıfırdan bitirilebilir mi?',
        a: 'Hayır, FSRS-6 simülasyonunda günde 80 yeni kartlık tempoda bile ilk tur 120 gün sürmektedir. Son 60 günde yalnızca 1–2 zayıf derse odaklanılması önerilmektedir.',
      },
      {
        q: 'Son 2 ayda yeni kart açmak ne zaman bırakılmalıdır?',
        a: 'Bu planda yeni konu kartları sınava 30 gün kala durdurulmakta, yalnızca vadesi gelen tekrarlar ve deneme yanlışlarından üretilen kartlar sürdürülmektedir.',
      },
      {
        q: 'Çalışan hekim ya da intörn son 2 ayda günde kaç saat çalışmalıdır?',
        a: 'Bu plan nöbetli düzen için günde yaklaşık 2–3 saat öngörmektedir: 60–90 dakika kart tekrarı, kalan süre soru ve hata analizi. Bu sürenin sonuca etkisini gösteren güvenilir bir kanıta rastlanmamıştır.',
      },
      {
        q: 'Son 2 ayda haftada kaç tam deneme çözülmelidir?',
        a: 'Bu planda ilk 4 haftada haftada 1, 5. ve 6. haftalarda haftada 2 tam süreli deneme yer almaktadır. Son 2 haftada yalnızca tekrar yapılmaktadır.',
      },
    ],
    boundaryNote:
      'Bu plan belirli bir net artışını vaat etmemektedir. Kart yükü tahminleri FSRS-6 simülasyonuna, oturum saatleri 2026-TUS 2. dönem başvuru kılavuzuna dayanmakta olup günlük süreler nöbet düzenine ve başlangıç düzeyine göre uyarlanmalıdır.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'Cepeda ve ark. (2006), Distributed practice in verbal recall tasks',
        url: 'https://doi.org/10.1037/0033-2909.132.3.354',
        publisher: 'Psychological Bulletin',
      },
      {
        label: 'Son 6 TUS (2024/1–2026/2) ders referansları',
        url: '/tus-cikmis-sorular-ve-analiz/',
        publisher: 'TusAnkim',
      },
    ],
    relatedLinks: [
      { label: 'TUS Çalışma Planı ve Tempo Hesaplayıcı', href: '/calisma-plani/' },
      { label: 'Son hafta ve son 3 gün planı', href: '/rehber/tus-son-hafta-ve-son-3-gun/' },
      { label: 'Deneme analizi ve hata defteri', href: '/rehber/tus-deneme-analizi-ve-hata-defteri/' },
      { label: '11 Branş Referans Analizi', href: '/tus-cikmis-sorular-ve-analiz/' },
    ],
    keywords: 'tusa 2 ay kala ne yapmalı son 60 gün tus programı deneme tekrar planı intörn mezun',
  },
];

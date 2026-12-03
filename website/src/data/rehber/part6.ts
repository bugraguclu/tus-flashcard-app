import type { RehberArticle } from './types';

export const REHBER_PART_6: RehberArticle[] = [
  {
    slug: 'tus-yuzde-5-puan-kesintisi',
    order: 16,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Tercih ve Yerleştirme',
    tone: 'Markasız',
    questionH1: 'TUS’ta %5 puan kesintisi kimlere uygulanır?',
    mythHeading: 'Kesintiyle ilgili eski bilgiler',
    truthHeading: 'Yönetmeliğe göre kesinti',
    seoTitle: 'TUS’ta %5 puan kesintisi kimlere uygulanır? | TusAnkim',
    seoDescription:
      'TUS’ta %5 kesinti; eğitim sürerken sınava giren, istifa eden ve yerleşip eğitime başlamayan adaylara uygulanmaktadır. Hangi durumda her sınavda uygulanır?',
    directAnswer:
      'TUS’ta %5 puan kesintisi, yerleştirmeye esas puanın 0,95 ile çarpılarak düşürülmesidir. Kesinti; uzmanlık eğitimi sürerken sınava giren, eğitimden istifa eden ve bir programa yerleşip eğitime başlamayan adaylara uygulanmaktadır. Eğitim sürerken girilen her sınavda kesinti yapılmakta, istifa ve başlamama durumlarında ise yalnızca takip eden ilk sınavda uygulanmaktadır.',
    whyMisconceived: [
      'Kesinti oranının hâlâ %2 olduğu ve takip eden ilk sınavın adayın başvuracağı ilk sınav olduğu sanılmaktadır. Bunlara ek olarak %5 kesintinin puandan 5 puan düşülmesi anlamına geldiği düşünülmektedir.',
    ],
    truthParagraphs: [
      '[Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliğinin](https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm) 13. maddesi puan kesintisi durumlarını tanımlamaktadır. Kesinti oranı [16 Mayıs 2024 tarihli değişiklikle](https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm) %2’den %5’e çıkarılmış ve değişiklik yayımı tarihinde yürürlüğe girmiştir. [2026-TUS 2. dönem başvuru kılavuzunun](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) 1.5 maddesi aynı üç durumu saymaktadır. Uzmanlık eğitimine devam ederken sınava giren adayın puanı, girdiği her sınavda düşürülmektedir.',
      'İstifa eden ve yerleştiği hâlde eğitime başlamayan adaylarda kesinti takip eden ilk sınavda uygulanmaktadır. Kılavuza göre takip eden ilk sınav, adayın başvuracağı ilk sınav değil, istifadan ya da eğitime başlanmamasından sonra yapılan ilk sınavdır. Kılavuz eğitimden feragat edenleri de istifa edenlerle aynı kurala bağlamaktadır. Kural, ek yerleştirmede bir programa yerleşip eğitime başlamayan adaylar ile sözleşmeli aile hekimleri için açılan aile hekimliği uzmanlık eğitimine yerleşenler için de geçerlidir.',
      'Aday durumunu başvuru formunun Uzmanlık Öğrenciliği Durumu alanında beyan etmektedir. Bu alanda öğrenci olmama, eğitime devam etme, istifa ya da feragat, yerleştiği hâlde başlamama ve “Uzmanlık Eğitimimi Tamamladım” seçenekleri bulunmaktadır. Beyanlar Uzmanlık Eğitimi Yönetim Sistemi üzerinden denetlenmekte olup sistemdeki bilginin güncel tutulması adayın sorumluluğundadır.',
      'Başvuru süresi bittikten sonra sınav tarihine kadar önceki dönemin yerleştirmesi ya da ek yerleştirmesiyle bir programa yerleşen adayın puanı, başvuru formundaki beyanına bakılmaksızın %5 düşürülmektedir. Başvuru formunda doğru beyanda bulunmayan adayın durumu sınavdan sonra tespit edilirse aday sınavdan kazandığı bütün hakları kaybetmektedir.',
      'Kesinti, yerleştirmeye esas mesleki bilgi puanına uygulanmaktadır ve puandan 5 puan düşülmesi değil, puanın 0,95 ile çarpılmasıdır. Bu nedenle puan yükseldikçe kaybedilen puan da artmaktadır; örnek puanlar aşağıdaki tabloda verilmektedir. [TUS Puan Hesaplayıcı](/puan-hesapla/), %5 kesinti seçeneğiyle kesintinin hedef dala etkisini hesaplamaktadır.',
    ],
    table: {
      caption: '%5 puan kesintisinin örnek puanlara etkisi ve kesinti sonrasında 65,00 puan için gereken puan',
      headers: ['Kesinti öncesi puan', 'İşlem', 'Kesinti sonrası puan'],
      rows: [
        ['50,00', '× 0,95 (−2,50 puan)', '47,50'],
        ['65,00', '× 0,95 (−3,25 puan)', '61,75'],
        ['70,00', '× 0,95 (−3,50 puan)', '66,50'],
        ['68,42', '× 0,95 (−3,42 puan)', '65,00'],
      ],
    },
    actionSteps: [
      'Tercih listesine yalnızca eğitimine başlanacak programlar yazılmalıdır.',
      'Uzmanlık eğitimi yönetim sistemine giriş yapılamıyorsa, eğitim kurumundan öğrenci kaydının yapılması başvurudan önce istenmelidir.',
      'Bir programa yerleşip eğitime başlamayan aday, sonraki başvuruda “Uzmanlık Öğrencisi Değilim” yerine eğitime başlamadığını belirten seçeneği işaretlemelidir.',
      'İstifa kararı verilmeden önce bir sonraki sınavın tarihi sınav takviminden kontrol edilmelidir.',
      'Kesinti altındaki adayların deneme hedefleri kesinti sonrası puana göre belirlenmelidir.',
    ],
    faq: [
      {
        q: 'TUS %5 puan kesintisi kaç sınav boyunca uygulanır?',
        a: 'İstifa ve yerleşip eğitime başlamama durumlarında kesinti yalnızca takip eden ilk sınavda uygulanmaktadır. Uzmanlık eğitimi sürerken ise girilen her sınavda uygulanmaktadır.',
      },
      {
        q: 'Tercih yapıp hiçbir programa yerleşemeyen adaya %5 kesinti uygulanır mı?',
        a: 'Hayır, hiçbir programa yerleşmeyen adaya kesinti uygulanmamaktadır. Kesinti yalnızca yerleşip eğitime başlamayan, istifa eden ve eğitimi sürerken sınava giren adaylara uygulanmaktadır.',
      },
      {
        q: 'Puan kesintisi ne zaman %2’den %5’e çıkarılmıştır?',
        a: 'Oran, 16 Mayıs 2024 tarihli ve 32548 sayılı Resmî Gazete’de yayımlanan yönetmelik değişikliğiyle %5’e çıkarılmıştır.',
      },
      {
        q: '60 puan alan bir adayda %5 kesinti kaç puan düşürür?',
        a: '60,00 puanın %5’i 3,00 puandır ve kesinti sonrasında puan 57,00 olmaktadır.',
      },
    ],
    boundaryNote:
      'Kesinti kuralları 16 Mayıs 2024 tarihli yönetmelik değişikliğine ve 2026-TUS 2. dönem başvuru kılavuzuna dayanmaktadır. Özel hukuki durumlarda yürürlükteki yönetmelik metni ve ilgili dönemin kılavuzu esas alınmalıdır.',
    sources: [
      {
        label: 'Yönetmelik Değişikliği: %2’den %5’e Puan Kesintisi (16 Mayıs 2024, Sayı 32548)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2024/05/20240516-1.htm',
        publisher: 'Resmî Gazete',
      },
      {
        label: 'Tıpta ve Diş Hekimliğinde Uzmanlık Eğitimi Yönetmeliği (Sayı 31942)',
        url: 'https://www.resmigazete.gov.tr/eskiler/2022/09/20220903-2.htm',
        publisher: 'Resmî Gazete',
      },
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.5 ve Uzmanlık Öğrenciliği Durumu (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
    ],
    relatedLinks: [
      { label: 'TUS Puan Hesaplayıcı (%5 kesinti)', href: '/puan-hesapla/' },
      { label: 'TUS tercihi nasıl yapılır?', href: '/rehber/tus-tercihi-nasil-yapilir/' },
      { label: 'TUS ek yerleştirme nedir?', href: '/rehber/tus-ek-yerlestirme-nedir/' },
      { label: 'TUS Taban Puanları ve Kontenjan', href: '/tus-taban-puanlari-ve-kontenjan/' },
    ],
    keywords: 'tus yüzde 5 puan kesintisi kimlere uygulanır istifa yerleşip gitmeme puan düşmesi yönetmelik',
  },
  {
    slug: 'tus-sinavinda-sure-yonetimi',
    order: 17,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Sınav ve Takvim',
    tone: 'Markasız',
    questionH1: 'TUS’ta 135 dakika nasıl yönetilir?',
    mythHeading: 'Sık verilen sınav içi tavsiyeler',
    truthHeading: '135 dakikanın tur planı',
    seoTitle: 'TUS’ta 135 dakika nasıl yönetilir? Tur planı | TusAnkim',
    seoDescription:
      'TUS’ta her oturum 100 soru ve 135 dakikadır, soru başına ortalama 81 saniye düşmektedir. 95, 25 ve 15 dakikalık üç bloklu örnek plan ve puanlama kuralı.',
    directAnswer:
      'TUS’ta her oturumda 100 soru için 135 dakika verilmekte ve soru başına ortalama 81 saniye düşmektedir. Bu yazıdaki örnek planda ilk 95 dakika bütün soruların görülmesine, sonraki 25 dakika işaretli sorulara, son 15 dakika cevap kâğıdının kontrolüne ayrılmaktadır.',
    whyMisconceived: [
      'Zor bir sorunun çözülmeden geçilmemesi ve cevap kâğıdının sınavın son dakikalarında toplu olarak doldurulması sıkça önerilmektedir. Bunlara ek olarak emin olunmayan her sorunun işaretlenmesi ve sınavın erken bitirilmesi gerektiği düşünülmektedir.',
    ],
    truthParagraphs: [
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre Temel ve Klinik testlerin her biri 100 sorudan oluşmakta ve 135 dakika sürmektedir. Ham puan, doğru cevap sayısından yanlış cevap sayısının dörtte biri çıkarılarak hesaplanmakta ve puanlamada cevaplama süresi kullanılmamaktadır. Sınavın ilk 100 dakikası ve son 15 dakikası boyunca salondan çıkılamamakta, herhangi bir nedenle çıkan aday salona yeniden alınmamaktadır.',
      'Örnek planın ilk bloğunda bütün sorular bir kez görülmekte ve emin olunan sorular cevaplanmaktadır. İki şık arasında kalınan ya da uzun işlem isteyen sorular kitapçıkta işaretlenerek geçilmektedir. Bu blokta soru başına yaklaşık 55–60 saniyelik bir hız hedeflenmekte ve cevaplar her sayfa bitiminde cevap kâğıdına aktarılmaktadır.',
      'İkinci blokta yalnızca işaretlenen ve boş bırakılan sorulara dönülmektedir. Beklenen değer, aynı durum çok kez yaşandığında soru başına elde edilen ortalama net kazançtır. Dört yanlış bir doğruyu götürdüğü için üç şıkkı kesin olarak elenmiş bir soruda kalan iki şıktan birini işaretlemenin beklenen değeri +0,375 nettir. Hiç şık elenemeyen bir soruda rastgele işaretlemenin beklenen değeri ise sıfırdır.',
      'Son blokta cevap kâğıdındaki boş satırlar ve soru kitapçığı numarasının kodlanması kontrol edilmektedir. Kılavuza göre kitapçık numarasının cevap kâğıdına doğru kodlanmasından sınav görevlileri değil aday sorumludur. Aday ayrıca sınavın başında kitapçığın ve cevap kâğıdının Sınava Giriş Belgesindeki bilgilere uyduğunu kontrol etmek ve uymuyorsa salon başkanına bildirmek zorundadır. Bu planın sınav puanını artırdığını gösteren güvenilir bir kanıta rastlanmamıştır.',
    ],
    table: {
      caption: '2026-TUS 2. dönem 100 soru / 135 dakika oturum yapısına göre 3 bloklu örnek süre planı',
      headers: ['Zaman Bloğu', 'Süre', 'Hedef', 'Kontrol Noktası'],
      rows: [
        ['1. tur (0–95. dakika)', '95 dakika', 'Bütün sorular görülür, emin olunanlar cevaplanır', '50. soruya ~45–50. dakikada ulaşılır'],
        ['Sayfa sonu kodlama', '1. tur içinde', 'Her sayfanın cevapları cevap kâğıdına aktarılır', 'Kaydırma hatası erken fark edilir'],
        ['2. tur (95–120. dakika)', '25 dakika', 'İşaretli ve iki şık arasında kalınan sorulara dönülür', 'Hiç şık elenemeyen soru boş bırakılır'],
        ['Son kontrol (120–135. dakika)', '15 dakika', 'Cevap kâğıdı ve kitapçık numarası kontrol edilir', 'Cevap yalnızca bir okuma ya da bilgi hatası fark edilince değiştirilir'],
      ],
    },
    actionSteps: [
      'Sınavdan önceki son 4–6 haftadaki tam denemeler 135 dakikalık süreyle ve cevap kâğıdı kullanılarak çözülmelidir.',
      'İlk turda bir soruya 90 saniyeden uzun süre ayrılmamalı, soru işaretlenerek geçilmelidir.',
      'Blok süreleri denemelerde TusAnkim’deki Kronometre ile ölçülmeli ve okuma hızına göre sınavdan önce sabitlenmelidir.',
      'İki oturum arasındaki molada Temel testin soruları tartışılmamalıdır.',
    ],
    faq: [
      {
        q: 'TUS’ta soru başına kaç saniye düşer?',
        a: '100 soru için 135 dakika verildiğinden soru başına ortalama 81 saniye düşmektedir.',
      },
      {
        q: 'TUS’ta iki şık arasında kalındığında işaretlemek mantıklı mıdır?',
        a: 'Üç şık kesin olarak elendiyse evet; dört yanlış bir doğruyu götürdüğü için bu durumda işaretlemenin beklenen değeri +0,375 nettir. Hiç şık elenemeyen soruda beklenen değer sıfırdır.',
      },
      {
        q: 'TUS’ta salondan hangi dakikalarda çıkılamaz?',
        a: '2026-TUS 2. dönem başvuru kılavuzuna göre her oturumun ilk 100 dakikası ve son 15 dakikası boyunca salondan çıkılamamaktadır.',
      },
      {
        q: 'Sınav sonunda cevap değiştirmek doğru mudur?',
        a: 'Soru kökünün yanlış okunduğu ya da bir bilginin sonradan hatırlandığı fark edildiğinde cevap değiştirilebilmektedir. İlk cevabın her durumda korunması gerektiğini gösteren güvenilir bir kanıta rastlanmamıştır.',
      },
    ],
    boundaryNote:
      'Süre dağılımı 2026-TUS 2. dönem başvuru kılavuzundaki 100 soru ve 135 dakikalık oturum yapısına göre hazırlanmış bir örnektir. Tur süreleri, deneme sonuçlarına ve okuma hızına göre sınavdan önce test edilerek belirlenmelidir.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.3, 3.3, 4.2 (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'ÖSYM TUS Çıkmış Sorular Arşivi (2. Dönem)',
        url: 'https://www.osym.gov.tr/SinavGrubu/Menu/1892',
        publisher: 'ÖSYM',
      },
    ],
    relatedLinks: [
      { label: 'TUS sınav günü ne götürülür?', href: '/rehber/tus-sinav-gunu-ne-goturulur/' },
      { label: 'TUS’ta hangi dersten kaç soru çıkar?', href: '/rehber/tus-hangi-dersten-kac-soru-cikar/' },
      { label: 'Deneme analizi ve hata defteri', href: '/rehber/tus-deneme-analizi-ve-hata-defteri/' },
      { label: 'Kronometre ve çalışma takvimi', href: '/yardim/kronometre/' },
    ],
    keywords: 'tus süre yönetimi 135 dakika 100 soru tur taktiği 4 yanlış 1 doğru optik kodlama',
  },
  {
    slug: 'tus-son-hafta-ve-son-3-gun',
    order: 18,
    published: '2026-11-26',
    updated: '2026-12-03',
    category: 'Çalışma Planı',
    tone: 'Yumuşak',
    questionH1: 'TUS’tan önceki son hafta ve son 3 gün ne yapılır?',
    mythHeading: 'Son hafta için sık yapılan öneriler',
    truthHeading: 'Son hafta ve son 3 günün planı',
    seoTitle: 'TUS’tan önce son hafta ve son 3 gün planı | TusAnkim',
    seoDescription:
      'TUS’tan önceki son haftada yeni kaynak açılmamakta, tekrar kartları ve hata notları taranmaktadır. Son 3 gün için çalışma süresi, uyku ve belge hazırlığı planı.',
    directAnswer:
      'TUS’tan önceki son haftada yeni konu ya da yeni kaynak açılması önerilmemekte, yalnızca mevcut tekrar kartları ve kısa hata notları taranmaktadır. Bu planda son 3 günde tam deneme çözülmemektedir. Uyku saati 10.15’te başlayan Temel oturuma göre ayarlanmakta ve sınav belgeleri önceden hazırlanmaktadır.',
    whyMisconceived: [
      'Son haftada eksik konular için yeni kitaplar açılması ve son 2 güne kadar art arda tam deneme çözülmesi sık verilen bir öneridir. Sınavdan önceki gece geç saate kadar çalışılması gerektiği de düşünülmektedir.',
    ],
    truthParagraphs: [
      'Aktif hatırlama, bilginin kaynağa bakılmadan kendini sınayarak hatırlanmasıdır. [Araştırmalar](https://doi.org/10.1111/j.1467-9280.2006.01693.x), aktif hatırlamanın aynı sürenin yeniden okumaya harcanmasından daha kalıcı olduğunu göstermektedir. Plan bu nedenle son haftada kitabın baştan okunmasına değil, vadesi gelen kartların hatırlanmasına dayanmaktadır ve son 7 günde yeni kart açılmamaktadır.',
      'Sınavdan 7, 6 ve 5 gün önce vadesi gelen FSRS-6 tekrarları, zorlanılan kartlar ve son ayın deneme yanlışlarından çıkarılan notlar taranmaktadır. Son bir tam deneme çözülecekse en geç sınavdan 4 gün önce çözülmekte, ertesi gün yalnızca yanlışları incelenmektedir.',
      '[2026-TUS 2. dönem başvuru kılavuzuna](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) göre Temel oturum 10.15’te, Klinik oturum 14.45’te başlamakta ve binaya son giriş saatleri 10.00 ile 14.30’dur. Bu planda son hafta boyunca aynı saatte kalkılmakta ve aktif tekrar 10.15–12.30 ile 14.45–17.00 aralıklarında yapılmaktadır. Bu düzenin sınav performansını artırdığını gösteren güvenilir bir kanıta rastlanmamıştır.',
      'Kılavuz adayların sınav saatinden en az 1 saat önce bina önünde bulunmasını istemektedir. Kalkış saati, ulaşım süresine en az 30 dakika pay eklenerek bu saate göre hesaplanmaktadır. Sınavdan önceki gün ağır konu tekrarı yerine 1–2 saatlik hafif bir tarama yapılmaktadır. Sınava götürülecek belgeler önceki akşam hazırlanmaktadır; belgelerin ayrıntıları [Sınav Günü Kontrol Listesinde](/rehber/tus-sinav-gunu-ne-goturulur/) yer almaktadır. Kaybedilen Sınava Giriş Belgesi internetten yeniden alınabilmekte ve renkli ya da siyah-beyaz çıktısı geçerli sayılmaktadır.',
    ],
    table: {
      caption: 'TUS’tan önceki son 7 gün için gün gün tekrar, uyku ve hazırlık düzeni',
      headers: ['Gün', 'Çalışma Odağı', 'Günlük Süre', 'Hazırlık ve Ritim'],
      rows: [
        ['7–5. günler', 'Vadesi gelen FSRS-6 tekrarları + hata kartları', '4–5 saat', '10.15 ve 14.45 bloklarında çalışılır'],
        ['4. gün', 'Son tam deneme (isteğe bağlı)', '4–5 saat', 'İki oturumun Sınava Giriş Belgesi yazdırılır'],
        ['3. gün', 'Denemenin yanlışları, kısa tablolar ve zor kartlar', '3–4 saat', 'Sınav binasına ulaşım süresi kontrol edilir'],
        ['2. gün', 'Zayıf dersin hata notları ve hafif kart tekrarı', '2–3 saat', 'Kimlik, belge ve kıyafet kontrol edilir'],
        ['1. gün (önceki gün)', 'Çok hafif tarama, yeni bilgi yok', '1–2 saat', 'Belgeler akşamdan hazırlanır, erken uyunur'],
      ],
    },
    actionSteps: [
      'Sınava Giriş Belgesi yazdırılırken belge üzerindeki fotoğrafın görünür olduğu kontrol edilmelidir.',
      'Belgedeki bina ve salon bilgisi sınavdan önce okunmalıdır, çünkü aday yalnızca belgede yazılı salonda sınava girebilmektedir.',
      'Kılavuzun önerdiği gibi sınav binası, adresin doğrulanması için önceden gidilerek görülmelidir.',
    ],
    faq: [
      {
        q: 'TUS’tan 1 gün önce ders çalışılmalı mıdır?',
        a: 'Bu planda sınavdan önceki gün ağır konu tekrarı ve yeni bilgi yer almamaktadır. En fazla 1–2 saatlik hafif bir kart ya da hata notu taraması yapılmaktadır.',
      },
      {
        q: 'Son haftada yeni deneme çözülmeli midir?',
        a: 'Bu planda son tam deneme en geç sınavdan 4 gün önce çözülmektedir. Son 3 günde tam deneme yer almamaktadır.',
      },
      {
        q: 'Son haftada vadesi gelen FSRS-6 tekrarlarının tamamı bitmezse ne yapılmalıdır?',
        a: 'Yeni kart sayısı sıfırlanmalı ve vadesi gelen tekrarlar ile sık unutulan hata kartları öne alınmalıdır.',
      },
      {
        q: 'Sınava Giriş Belgesi ne zaman yayımlanır?',
        a: '2026-TUS 2. dönem başvuru kılavuzuna göre belgeler sınavdan yaklaşık 10 gün önce ais.osym.gov.tr adresinden alınabilmektedir.',
      },
    ],
    boundaryNote:
      'Bu düzen çalışma ve uyku alışkanlıkları için genel bir plandır ve tıbbi ya da psikolojik danışmanlığın yerine geçmemektedir. Oturum saatleri 2026-TUS 2. dönem başvuru kılavuzuna göre verilmiş olup kesin saatler Sınava Giriş Belgesinden kontrol edilmelidir.',
    sources: [
      {
        label: '2026-TUS 2. Dönem Başvuru Kılavuzu md. 1.3, 3, 3.1 (3 Temmuz 2026)',
        url: 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf',
        publisher: 'ÖSYM',
      },
      {
        label: 'Roediger ve Karpicke (2006), Test-enhanced learning',
        url: 'https://doi.org/10.1111/j.1467-9280.2006.01693.x',
        publisher: 'Psychological Science',
      },
    ],
    relatedLinks: [
      { label: 'TUS sınav günü ne götürülür?', href: '/rehber/tus-sinav-gunu-ne-goturulur/' },
      { label: 'TUS’a 2 ay kala ne yapmalı?', href: '/rehber/tusa-2-ay-kala-ne-yapmali/' },
      { label: 'TUS’ta 135 dakika nasıl yönetilir?', href: '/rehber/tus-sinavinda-sure-yonetimi/' },
      { label: '5. sınıf, intörn ve son 1 ay programı', href: '/rehber/5-sinif-intorn-son-1-ay-tus-programi/' },
    ],
    keywords: 'tus son hafta ne yapılır tus son 3 gün sınav öncesi gün uyku düzeni tekrar planı',
  },
];

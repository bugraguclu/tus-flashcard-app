export interface HelpIntro {
  intro: string;
  steps: string[];
  note?: string;
  related: string[];
  groups: { title: string; from: string }[];
}

export const HELP_INTROS: Record<string, HelpIntro> = {
  'tusankim-nedir': {
    intro: 'TusAnkim, kartlarla tekrar yapılmasını ve çalışma süresinin takip edilmesini sağlamaktadır. İlk adımda hazır TUS paketi açılabilir ya da kişisel kartlar eklenebilir.',
    steps: ['Desteler ekranından hazır paket, kişisel kartlar ya da bir Anki dosyası seçilmelidir.', 'Bir desteye dokunulduktan sonra soru yanıtlanmalı ve ne kadar iyi hatırlandığı değerlendirilmelidir.', 'Zamanı gelen kartlara düzenli olarak dönülmeli, konu çalışması ise Kronometre ile kaydedilmelidir.'],
    note: 'Veriler cihazda tutulmaktadır. Hesap eşitlemesi açık değilse cihaz dışına yedek alınması kullanıcının kendi kontrolündedir.',
    related: ['hizli-baslangic', 'temel-kavramlar', 'yedekler'],
    groups: [{ title: 'Uygulama ve veriler', from: 'Neler yapılabilir?' }, { title: 'Paket ve kullanım sınırları', from: 'Hazır TUS kart paketi' }, { title: 'Rehberlerin kullanımı', from: 'Kılavuzun kullanımı' }],
  },
  'temel-kavramlar': {
    intro: 'Not, bilginin yazıldığı kayıttır; kart ise o bilgiden üretilen sorudur. Desteler kartların, etiketler ise notların düzenlenmesine yardım etmektedir.',
    steps: ['Bir notun ön alanına soru, arka alanına cevap yazılmalıdır.', 'Oluşan kart bir destede çalışılırken cevap açılmadan önce hatırlanmaya çalışılmalıdır.', 'Hatırlama durumuna göre Tekrar, Zor, İyi veya Kolay seçilmelidir.'],
    related: ['hizli-baslangic', 'kart-ekleme', 'fsrs'],
    groups: [{ title: 'Not, kart ve koleksiyon', from: 'Aralıklı tekrar nasıl işler?' }, { title: 'Kart durumları ve cevaplar', from: 'Kart durumları' }, { title: 'Çalışma düzeni', from: 'Ayar grubu' }],
  },
  'hizli-baslangic': {
    intro: 'İlk tekrar için bir deste ve birkaç kart yeterlidir. Çalışmaya hazır TUS paketiyle, kişisel bir kartla ya da aktarılan bir Anki destesiyle başlanabilmektedir.',
    steps: ['Desteler ekranında TUS Kartları satırı açılır ve paket ekranındaki ana düğmeye dokunulur; kişisel kart için ise ＋ → Kart ekle seçilir.', 'Bir deste adına dokunulduktan sonra soru okunur ve Cevabı göster düğmesine dokunulur.', 'Cevap değerlendirilirken yanlış hatırlanan kartta Tekrar seçilir; yanlış düğmeye basıldığında son cevap geri alınabilmektedir.'],
    note: 'Hazır paket iPhone uygulamasında internet bağlantısı olmadan açılabilmektedir.',
    related: ['calisma-ekrani', 'tus-kartlari', 'yedekler'],
    groups: [{ title: 'Kurulum ve kart edinme', from: '1. İlk ekran: Desteler' }, { title: 'İlk tekrar ve günlük düzen', from: '3. Çalışma' }, { title: 'Verilerin korunması', from: '5. Verilerin korunması' }],
  },
  'desteler': {
    intro: 'Desteler ekranı çalışmaya başlamak, yeni deste oluşturmak ve deste ayarlarına ulaşmak için kullanılmaktadır. Deste adına dokunulduğunda doğrudan çalışma açılmaktadır.',
    steps: ['Çalışılacak destenin adına dokunulmalıdır; alt desteler de çalışmaya katılmaktadır.', 'Yeni deste için ＋ → Deste oluştur seçilmeli ve bir ad yazılmalıdır.', 'Genel bakış ya da Deste seçenekleri, destenin ••• menüsünden açılmalıdır.'],
    note: 'Deste silme işlemi destedeki kartları da etkilemektedir. Silmeden önce yedek ve ekrandaki onay metni kontrol edilmelidir.',
    related: ['calisma-ekrani', 'deste-secenekleri', 'kartlarim-ve-arama'],
    groups: [{ title: 'Deste seçme ve çalışma', from: 'Deste listesi' }, { title: 'Deste oluşturma ve menüler', from: 'Deste oluşturmak' }, { title: 'Taşıma, silme ve genel bakış', from: 'Yeniden adlandırmak ve taşımak' }, { title: 'Kısayollar ve gezinme', from: 'Deste kısayolu' }],
  },
  'calisma-ekrani': {
    intro: 'Çalışma ekranında soru okunmakta, cevap önce akıldan verilmekte ve ardından açılmaktadır. Değerlendirme düğmeleri bir sonraki tekrarın zamanını belirlemektedir.',
    steps: ['Desteler ekranında çalışılacak destenin adına dokunulmalıdır.', 'Cevap önce hatırlanmaya çalışılmalı, ardından Cevabı göster seçilmelidir.', 'Hatırlanamayan kartta Tekrar, zorlanarak hatırlanan kartta Zor, normal hatırlanan kartta İyi, çok rahat hatırlanan kartta Kolay seçilmelidir.'],
    note: 'Yanlış verilen cevapta Zor değil Tekrar seçilmelidir. Yanlışlıkla basılan son değerlendirme geri alınabilmektedir.',
    related: ['temel-kavramlar', 'fsrs', 'deste-secenekleri'],
    groups: [{ title: 'Kartın çalışılması ve değerlendirilmesi', from: 'Çalışmaya başlama' }, { title: 'Geri alma ve kart işlemleri', from: 'Geri alma ve yineleme' }, { title: 'Ses, yazı ve dokunma araçları', from: 'Ses ve metin okuma' }, { title: 'Oturum ayarları ve bitiş', from: 'Zaman kutusu' }],
  },
  'deste-secenekleri': {
    intro: 'Günlük tekrar limiti, öğrenme adımları ve kart sırası bu ekranda ayarlanmaktadır. Değişiklikten önce destenin hangi ayar grubunu kullandığı kontrol edilmelidir.',
    steps: ['Deste satırındaki ••• → Deste seçenekleri yolu açılmalıdır.', 'Üstteki ayar grubu kontrol edilmelidir, çünkü bu grubu kullanan diğer desteler de değişiklikten etkilenmektedir.', 'Gerekli ayar değiştirildikten sonra Kaydet seçilmelidir.'],
    note: 'FSRS anahtarı bütün koleksiyonu etkilemektedir. Ayar grubundaki diğer seçenekler ise yalnızca o grubu kullanan destelere uygulanmaktadır.',
    related: ['fsrs', 'desteler', 'calisma-ekrani'],
    groups: [{ title: 'Ayar grubu ve günlük limitler', from: 'Deste seçeneklerini açmak' }, { title: 'Öğrenme, unutma ve FSRS', from: 'Yeni kartlar' }, { title: 'Sıralama, gömme ve çalışma araçları', from: 'Görüntüleme sırası' }, { title: 'Gelişmiş ayarlar ve kaydetme', from: 'Kolay günler' }],
  },
  'fsrs': {
    intro: 'FSRS-6, cevap geçmişinden hatırlama olasılığını modellemekte ve tekrar aralığını hedeflenen orana göre seçmektedir. Hedef oran iş yükünü etkilemekte, ancak gerçekleşecek hatırlamayı garanti etmemektedir.',
    steps: ['Bir destenin ••• menüsünden Deste seçenekleri açılmalıdır.', 'FSRS bölümünde zamanlayıcı ve hedeflenen hatırlama oranı kontrol edilmelidir.', 'Değişiklik kaydedilmeli; optimize etme ve yeniden zamanlama işlemlerinden önce aşağıdaki açıklamalar okunmalıdır.'],
    note: 'FSRS’in açılması ya da kapatılması bütün koleksiyon için geçerlidir. Hedefin yükseltilmesi genellikle daha sık tekrar gerektirmektedir.',
    related: ['deste-secenekleri', 'calisma-ekrani', 'istatistikler'],
    groups: [{ title: 'FSRS’in açılması ve hedefin belirlenmesi', from: 'FSRS nedir?' }, { title: 'Optimizasyon ve yeniden zamanlama', from: 'Parametreleri optimize etmek' }, { title: 'Hesaplama ve Anki ile farklar', from: 'Hafıza durumu nasıl hesaplanır?' }],
  },
  'kart-ekleme': {
    intro: 'Soru ve cevap kartları bir not eklenerek oluşturulmaktadır. İlk kart için Temel not türü yeterlidir; görsel, ses ve biçimlendirme gerektiğinde eklenebilmektedir.',
    steps: ['Desteler ekranında ＋ → Kart ekle seçilmelidir.', 'Tür ve Deste satırları kontrol edilmeli; Ön alanına soru, Arka alanına cevap yazılmalıdır.', 'Not ✓ ile kaydedildiğinde alanlar yeni kart için boşalmaktadır; işlem bitince geri dönülmelidir.'],
    note: 'Bir not türü birden fazla kart üretebilmektedir. Hazır TUS kartlarındaki kişisel metin değişiklikleri yedeklere ve dışa aktarmaya dâhil edilmemektedir.',
    related: ['not-turleri', 'kartlarim-ve-arama', 'tus-kartlari'],
    groups: [{ title: 'Not türü, alanlar ve metin', from: 'Ekranı açmak' }, { title: 'Görsel, ses ve çizim', from: 'Resim, video ve dosya ekleme' }, { title: 'Etiket, önizleme ve kaydetme', from: 'Etiketler' }, { title: 'Ek işlemler ve hazır TUS kartları', from: '••• menüsü' }],
  },
  'not-turleri': {
    intro: 'Not türü, hangi alanların bulunduğunu ve bu alanlardan hangi kartların üretildiğini belirlemektedir. Alanlar ve şablonlar değiştirilmeden önce önizleme kontrol edilmelidir.',
    steps: ['Not türleri ekranında düzenlenecek tür seçilmelidir.', 'Alanlar ve kart türleri incelenirken soru ve cevap için hangi alanların kullanıldığı kontrol edilmelidir.', 'Değişiklik önce önizlenmeli, ardından kaydedilmelidir.'],
    note: 'Bir şablon değişikliği o not türünü kullanan bütün notları etkileyebilmektedir. Büyük değişikliklerden önce yedek alınmalıdır.',
    related: ['kart-ekleme', 'kartlarim-ve-arama', 'yedekler'],
    groups: [{ title: 'Not türleri, alanlar ve kartlar', from: 'Not türleri ekranı' }, { title: 'Şablonların düzenlenmesi', from: 'Ön yüz ve arka yüz şablonları' }, { title: 'Stil, kontroller ve tür değiştirme', from: 'Stil (CSS)' }],
  },
  'kartlarim-ve-arama': {
    intro: 'Bir kart deste seçilerek, arama yazılarak ve gerektiğinde filtre eklenerek bulunmaktadır. Arama ile filtreler aynı liste üzerinde birlikte çalışmaktadır.',
    steps: ['Kartlarım, Desteler ekranının altından açılmalıdır.', 'Kapsam deste seçiciden belirlenmeli ve arama kutusuna bir kelime yazılmalıdır.', 'Kart açılarak incelenebilmekte ya da kalemle düzenlenebilmektedir; toplu işlem için bir satır basılı tutulmalıdır.'],
    note: 'Notlar görünümündeki işlemler notun bütün kartlarına uygulanmaktadır. Toplu silme ya da sıfırlamadan önce seçili kapsam kontrol edilmelidir.',
    related: ['kart-ekleme', 'filtrelenmis-deste', 'yedekler'],
    groups: [{ title: 'Kart arama, filtreler ve görünüm', from: "Kartlarım'ı açma" }, { title: 'Seçim ve toplu düzenleme', from: 'Kart seçme ve toplu işlemler' }, { title: 'Zamanlama, dışa aktarma ve silme', from: 'Vade tarihini ayarlama' }, { title: 'Arama terimleri ve örnekler', from: 'Arama: temel kullanım' }, { title: 'Kart bilgisi ve ilgili konular', from: 'Kart bilgisi' }],
  },
  'filtrelenmis-deste': {
    intro: 'Filtrelenmiş deste, bir aramaya uyan kartları geçici bir çalışma destesinde toplamaktadır. Kartların asıl desteleri değişmemekte ve kartlar çalışma bittiğinde bu destelere geri dönmektedir.',
    steps: ['Filtrelenmiş deste oluştur ekranı açılmalı ve desteye bir ad verilmelidir.', 'Arama, kart limiti ve sıralama belirlenmelidir.', 'Kartları yeniden zamanla seçeneği kontrol edilmeli, önizleme için kapatılmalı ve ardından deste oluşturulmalıdır.'],
    note: 'Yeniden zamanlama açıkken verilen cevaplar kartların takvimini değiştirmektedir. Önizleme modunda ise kalıcı zamanlama değişmemektedir.',
    related: ['kartlarim-ve-arama', 'desteler', 'deste-secenekleri'],
    groups: [{ title: 'Oluşturma ve kart seçimi', from: 'Filtrelenmiş deste nedir?' }, { title: 'Önizleme ve desteyi yenileme', from: 'Kartları yeniden zamanla (önizleme)' }, { title: 'Özel çalışma seçenekleri', from: 'Özel çalışma' }],
  },
  'istatistikler': {
    intro: 'İstatistikler, kart tekrarlarını ve yaklaşan çalışma yükünü göstermektedir. Grafikler, seçilen deste ve döneme göre hesaplanmaktadır.',
    steps: ['Desteler ekranının altındaki İstatistik düğmesine dokunulmalıdır.', 'Kapsam deste seçiciden, zaman aralığı ise dönem kontrolünden belirlenmelidir.', 'Tamamlanan ve yaklaşan kart çalışmaları Bugün, Tekrarlar ve Gelecek vadeler bölümlerinden incelenebilmektedir.'],
    note: 'Kronometre oturumları kart istatistiklerinin çalışma süresine eklenmemekte, Çalışma serisi ve Çalışma Takvimi’nde yer almaktadır.',
    related: ['kronometre', 'fsrs', 'deste-secenekleri'],
    groups: [{ title: 'Kapsam, bugün ve çalışma serisi', from: 'Deste ve dönem seçimi' }, { title: 'Tekrarlar ve hatırlama', from: 'Gelecek vadeler' }, { title: 'Kart dağılımı ve grafikler', from: 'Tekrar aralıkları' }],
  },
  'kronometre': {
    intro: 'Kronometre konu, soru ve deneme çalışmasının süresini kaydetmektedir. Molalar ayrı tutulmakta ve biten oturumlar Çalışma Takvimi’nde gösterilmektedir.',
    steps: ['Kronometre Desteler ekranından açılmalı ve Başla seçilmelidir.', 'Ders ve çalışma türü belirlendikten sonra Başla düğmesine dokunulmalıdır.', 'Ara vermek için Mola Ver, dönmek için Devam Et kullanılmalı; çalışma bitince Sonlandır seçilip kayıt onaylanmalıdır.'],
    note: 'Kronometre kendiliğinden mola vermemekte ya da durmamaktadır. Sonlandırılan oturum devam ettirilemediği için yeni bir oturum başlatılmalıdır.',
    related: ['istatistikler', 'ayarlar', 'yedekler'],
    groups: [{ title: 'Başlatma, mola ve bitiş', from: 'Kronometre ekranı' }, { title: 'Oturumlar, günlük hedef ve planlar', from: 'Son çalışmaların ve oturumlar' }, { title: 'Hatırlatmalar ve arka plan', from: 'Sınav tarihi' }, { title: 'Çalışma Takvimi ve toplamlar', from: 'Çalışma Takvimi' }],
  },
  'ice-disa-aktarma': {
    intro: 'Kişisel desteler Anki paketleriyle, notlar ise metin dosyalarıyla taşınmaktadır. İçe aktarmadan önce dosya türünün mevcut kartlara etkisi kontrol edilmelidir.',
    steps: ['Desteler → ••• → İçe aktar yolu açılmalı ve Dosya seç düğmesine dokunulmalıdır.', 'Dosya türü ve seçenekler kontrol edildikten sonra İçe aktar seçilmelidir.', 'İşlem günlüğü okunmalıdır; dosya oluşturmak için ise ayrı Dışa aktar ekranı kullanılmaktadır.'],
    note: '.colpkg bütün koleksiyonun yerine geçmekte, .apkg ise koleksiyona eklenmektedir. Mevcut verilerin korunması için önce cihaz dışına yedek alınmalıdır. Hazır TUS paketi ve ilerlemesi dışa aktarılmamaktadır.',
    related: ['yedekler', 'anki-ile-kullanma', 'tus-kartlari'],
    groups: [{ title: 'Dosya seçimi ve içe aktarma', from: 'İçe aktarma' }, { title: 'Metin dosyaları ve işlem günlüğü', from: 'Metin dosyaları (CSV, TSV, TXT)' }, { title: 'Dışa aktarma ve dosya içeriği', from: 'Dışa aktarma' }, { title: 'Cihaz değiştirme ve paylaşma', from: 'Koleksiyonu yeni bir cihaza taşıma' }],
  },
  'yedekler': {
    intro: 'Yedekler, koleksiyonun önceki bir kayda döndürülmesini sağlamaktadır. Cihazda tutulan yedeklerin bir kopyasının cihaz dışına da çıkarılması gerekmektedir.',
    steps: ['Ayarlar → Veri yönetimi → Yedekler yolu açılmalıdır.', 'Elle oluşturulan yedek, paylaşma seçeneğiyle Dosyalar’a ya da başka güvenli bir konuma kopyalanmalıdır.', 'Geri yüklemeden önce yedek tarihi kontrol edilmeli ve mevcut koleksiyonun değişeceği göz önünde bulundurulmalıdır.'],
    note: '“İlerlemeyi sıfırla” yalnızca tekrar geçmişini temizlememekte, bütün koleksiyonu silerek başlangıç durumuna döndürmektedir. Hazır TUS paketinin ilerlemesi yedeklere dâhil edilmemektedir.',
    related: ['ice-disa-aktarma', 'tus-kartlari', 'ayarlar'],
    groups: [{ title: 'Yedekleme, paylaşma ve geri yükleme', from: 'Otomatik yedekler' }, { title: 'Medya ve veritabanı bakımı', from: 'Medyayı denetle' }, { title: 'Boş kartlar, sıfırlama ve cihazdan silme', from: 'Boş kartlar' }],
  },
  'ayarlar': {
    intro: 'Görünüm, hatırlatmalar ve çalışma kontrolleri Ayarlar ekranından düzenlenmektedir. Bir ayar, kategori listesinin üstündeki arama ile bulunabilmektedir.',
    steps: ['Desteler ekranının altındaki Ayarlar düğmesine dokunulmalıdır.', 'Aramaya “tema”, “klavye” ya da aranan ayarın adı yazılmalı ve ilgili kategori açılmalıdır.', 'Değişiklikler yapıldıktan sonra sağ üstteki Kaydet düğmesine dokunulmalıdır.'],
    note: 'Normal ayarlar Kaydet ile saklanmaktadır. Veri yönetimi ve Varsayılan ayarlara dön komutları ise onaylandıkları anda çalışmaktadır.',
    related: ['deste-secenekleri', 'yedekler', 'calisma-ekrani'],
    groups: [{ title: 'Ayarların bulunması ve kaydedilmesi', from: 'Ayarları açma' }, { title: 'Görünüm ve çalışma tercihleri', from: 'Genel' }, { title: 'Bildirimler ve kontroller', from: 'Bildirimler' }, { title: 'Erişilebilirlik ve veri yönetimi', from: 'Erişilebilirlik' }],
  },
  'tus-kartlari': {
    intro: 'Hazır TUS paketi 12 derste 9.575 kart içerir ve Çalışma Kartları planıyla (tek seferlik 2.000 TL) açılır. Paket açıldıktan sonra ders ya da alt deste seçilerek çalışılır.',
    steps: ['Desteler ekranında TUS Kartları satırı açılır.', 'İçerik incelendikten sonra paket ekranındaki ana düğmeye dokunulur.', 'Kurulumdan sonra çalışmaya bir ders ya da alt deste seçilerek başlanır.'],
    note: 'Hazır paket ve ilerlemesi dışa aktarılamaz ve yedekle taşınamaz; hesap açıldığında ilerleme yeni cihaza hesapla gelir. Kişisel metin değişiklikleri yedeklere dâhil değildir.',
    related: ['hizli-baslangic', 'calisma-ekrani', 'ice-disa-aktarma'],
    groups: [{ title: 'Paket içeriği, kurulum ve çalışma', from: 'Pakette neler var?' }, { title: 'Düzenleme ve içerik güncellemeleri', from: 'Kartları düzenleme' }, { title: 'Yedekler, cihaz değişimi ve kaldırma', from: 'Yedekler ve dışa aktarma' }],
  },
  'kisayollar': {
    intro: 'Kısayollarla sık kullanılan bir desteye daha hızlı ulaşılabilmekte, kart ekleme ya da arama ekranı bağlantıyla açılabilmektedir. Klavye kullanımında her ekranın kendi tuşları bulunmaktadır.',
    steps: ['Desteye doğrudan bağlantı, deste menüsündeki kısayol seçeneğiyle oluşturulmalıdır.', 'Kart ekleme ya da arama bağlantısı hazırlanırken aşağıdaki bağlantı biçimleri kullanılmalıdır.', 'Klavye tuşları Çalışma ekranı rehberindeki listeden kontrol edilmelidir.'],
    related: ['desteler', 'calisma-ekrani', 'kartlarim-ve-arama'],
    groups: [{ title: 'Deste ve uygulama bağlantıları', from: 'Deste kısayolları' }, { title: 'Tarayıcı ve klavye', from: 'Web sürümü' }],
  },
  'anki-ile-kullanma': {
    intro: 'Kişisel Anki desteleri dosyayla TusAnkim’e aktarılabilmekte ve yeniden dışa verilebilmektedir. Taşımadan önce desteklenen içerik ve bilinen farklar kontrol edilmelidir.',
    steps: ['Anki’de seçilen deste .apkg olarak dışa aktarılmalıdır.', 'Dosya TusAnkim’in İçe aktar ekranında seçilmeli ve geçmişin aktarılıp aktarılmayacağı kontrol edilmelidir.', 'İşlem günlüğü okunmalı ve örnek kartların metni, medyası ve zamanlaması incelenmelidir.'],
    note: 'Tam koleksiyon için kullanılan .colpkg mevcut koleksiyonun yerine geçmektedir. İki uygulama arasında otomatik eşitleme ve tam özellik eşitliği bulunmamaktadır.',
    related: ['ice-disa-aktarma', 'yedekler', 'not-turleri'],
    groups: [{ title: 'Anki’den kart aktarımı', from: 'Neler taşınır?' }, { title: 'Geri taşıma ve birlikte kullanım', from: "TusAnkim'den Anki'ye götürmek" }, { title: 'Bilinen farklar ve dosya sınırları', from: "Anki'den farklı çalışan yerler" }],
  },
  'sss': {
    intro: 'Bu sayfada kart gelmemesi, yanlış cevap düğmesi ve dosya açılmaması gibi kullanım sorunlarının çözümleri yer almaktadır. Fiyat ve ürün soruları ayrı SSS sayfasında yanıtlanmaktadır.',
    steps: ['Aşağıdan sorunla ilgili bölüm açılmalıdır.', 'Önerilen kontrol uygulanmalı; veri silme ya da geri yükleme adımından önce yedek alınmalıdır.', 'Sorun sürdüğünde cihaz, uygulama sürümü ve izlenen adımlar destek talebine eklenmelidir.'],
    related: ['yedekler', 'ayarlar', 'hizli-baslangic'],
    groups: [{ title: 'Çalışma ve kart görünümü sorunları', from: 'Çalışma' }, { title: 'Veri ve TUS paketi sorunları', from: 'Veriler' }, { title: 'Uygulama sorunları ve destek', from: 'Uygulama sorunları' }],
  },
  'sozluk': {
    intro: 'Sözlükte uygulamadaki terimlerin anlamı ve İngilizce karşılığı yer almaktadır. Terimler konu başlıkları altında gruplanmıştır.',
    steps: ['Aranan terimin ilgili olduğu konu grubu açılmalıdır.', 'Tabloda Türkçe terim, İngilizce karşılığı ve kısa açıklaması yer almaktadır.', 'İşlemin adımları için ilgili kullanım rehberine geçilmelidir.'],
    related: ['temel-kavramlar', 'deste-secenekleri', 'kart-ekleme'],
    groups: [{ title: 'Temel terimler ve çalışma', from: 'Temel terimler' }, { title: 'Deste, kart ve düzenleme', from: 'Deste seçenekleri' }, { title: 'Veriler ve uygulama bölümleri', from: 'Veriler' }],
  },
};

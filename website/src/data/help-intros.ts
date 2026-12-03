export interface HelpIntro {
  intro: string;
  steps: string[];
  note?: string;
  related: string[];
  groups: { title: string; from: string }[];
}

export const HELP_INTROS: Record<string, HelpIntro> = {
  'tusankim-nedir': {
    intro: 'TusAnkim, kartlarla aralıklı tekrar yapılan ve çalışma süresinin kaydedildiği bir uygulamadır. İlk adımda hazır TUS paketi açılabilir ya da kişisel kartlar eklenebilir.',
    steps: ['Desteler ekranından hazır paket kurulur, kişisel kart eklenir ya da bir Anki dosyası içe aktarılır.', 'Bir desteye dokunulduktan sonra soru yanıtlanır ve hatırlama düzeyi bir cevap düğmesiyle bildirilir.', 'Zamanı gelen kartlara düzenli olarak dönülür, konu çalışması ise Kronometre ile kaydedilir.'],
    note: 'Hesap açıldığında veriler iPhone ile web arasında senkronize edilir; hesap açılmazsa veriler cihazda saklanır ve cihaz dışı yedek dışa aktarma ile alınır.',
    related: ['hizli-baslangic', 'temel-kavramlar', 'yedekler'],
    groups: [{ title: 'Uygulama ve veriler', from: 'Neler yapılabilir?' }, { title: 'Paket ve kullanım sınırları', from: 'Hazır TUS kart paketi' }, { title: 'Rehber kullanımı', from: 'Kılavuzun kullanımı' }],
  },
  'temel-kavramlar': {
    intro: 'Not, bilginin yazıldığı kayıttır; kart ise o bilgiden üretilen sorudur. Desteler kartların, etiketler ise notların düzenlenmesine yardım etmektedir.',
    steps: ['Bir notun ön alanına soru, arka alanına cevap yazılır.', 'Oluşan kart bir destede çalışılırken cevap açılmadan önce hatırlanmaya çalışılır.', 'Hatırlama durumuna göre Tekrar, Zor, İyi veya Kolay seçilir.'],
    related: ['hizli-baslangic', 'kart-ekleme', 'fsrs'],
    groups: [{ title: 'Not, kart ve koleksiyon', from: 'Aralıklı tekrar nasıl işler?' }, { title: 'Kart durumları ve cevaplar', from: 'Kart durumları' }, { title: 'Çalışma düzeni', from: 'Ayar grubu' }],
  },
  'hizli-baslangic': {
    intro: 'İlk tekrar için bir deste ve birkaç kart yeterlidir. Çalışmaya hazır TUS paketiyle, kişisel bir kartla ya da aktarılan bir Anki destesiyle başlanabilmektedir.',
    steps: ['Desteler ekranında TUS Kartları satırı açılır ve paket ekranındaki ana düğmeye dokunulur; kişisel kart için ise ＋ → Kart ekle seçilir.', 'Bir deste adına dokunulduktan sonra soru okunur ve Cevabı göster düğmesine dokunulur.', 'Cevap değerlendirilirken yanlış hatırlanan kartta Tekrar seçilir; yanlış düğmeye basıldığında son cevap geri alınabilmektedir.'],
    note: 'Hazır paket iPhone uygulamasında internet bağlantısı olmadan açılabilmektedir.',
    related: ['calisma-ekrani', 'tus-kartlari', 'yedekler'],
    groups: [{ title: 'Kurulum ve kart edinme', from: '1. İlk ekran: Desteler' }, { title: 'İlk tekrar ve günlük düzen', from: '3. Çalışma' }, { title: 'Veri güvenliği ve yedek', from: '5. Verilerin korunması' }],
  },
  'desteler': {
    intro: 'Desteler ekranı çalışmaya başlamak, yeni deste oluşturmak ve deste ayarlarına ulaşmak için kullanılmaktadır. Deste adına dokunulduğunda doğrudan çalışma açılmaktadır.',
    steps: ['Çalışılacak destenin adına dokunulur; alt desteler de çalışmaya katılmaktadır.', 'Yeni deste için ＋ → Deste oluştur seçilir ve bir ad yazılır.', 'Genel bakış ya da Deste seçenekleri, destenin ••• menüsünden açılır.'],
    note: 'Deste silme işlemi destedeki kartları da etkilemektedir. Silmeden önce yedek ve ekrandaki onay metni kontrol edilmelidir.',
    related: ['calisma-ekrani', 'deste-secenekleri', 'kartlarim-ve-arama'],
    groups: [{ title: 'Deste seçme ve çalışma', from: 'Deste listesi' }, { title: 'Deste oluşturma ve menüler', from: 'Deste oluşturmak' }, { title: 'Taşıma, silme ve genel bakış', from: 'Yeniden adlandırmak ve taşımak' }, { title: 'Kısayollar ve gezinme', from: 'Deste kısayolu' }],
  },
  'calisma-ekrani': {
    intro: 'Çalışma ekranı, kartın sorusunun gösterildiği ve cevabın akıldan verildikten sonra açıldığı ekrandır. Değerlendirme düğmeleri bir sonraki tekrarın zamanını belirlemektedir.',
    steps: ['Desteler ekranında çalışılacak destenin adına dokunulur.', 'Cevap önce hatırlanmaya çalışılır, ardından Cevabı göster seçilir.', 'Hatırlanamayan kartta Tekrar, zorlanarak hatırlanan kartta Zor, normal hatırlanan kartta İyi, çok rahat hatırlanan kartta Kolay seçilir.'],
    note: 'Yanlış verilen cevapta Zor değil Tekrar seçilmelidir. Yanlışlıkla basılan son değerlendirme geri alınabilmektedir.',
    related: ['temel-kavramlar', 'fsrs', 'deste-secenekleri'],
    groups: [{ title: 'Kart çalışma ve değerlendirme', from: 'Çalışmaya başlama' }, { title: 'Geri alma ve kart işlemleri', from: 'Geri alma ve yineleme' }, { title: 'Ses, yazı ve dokunma araçları', from: 'Ses ve metin okuma' }, { title: 'Oturum ayarları ve bitiş', from: 'Zaman kutusu' }],
  },
  'deste-secenekleri': {
    intro: 'Günlük tekrar limiti, öğrenme adımları ve kart sırası bu ekranda ayarlanmaktadır. Değişiklikten önce destenin hangi ayar grubunu kullandığı kontrol edilmelidir.',
    steps: ['Deste satırındaki ••• → Deste seçenekleri yolu açılır.', 'Üstteki ayar grubu kontrol edilir, çünkü bu grubu kullanan diğer desteler de değişiklikten etkilenmektedir.', 'Gerekli ayar değiştirildikten sonra Kaydet seçilir.'],
    note: 'FSRS anahtarı bütün koleksiyonu etkilemektedir. Ayar grubundaki diğer seçenekler ise yalnızca o grubu kullanan destelere uygulanmaktadır.',
    related: ['fsrs', 'desteler', 'calisma-ekrani'],
    groups: [{ title: 'Ayar grubu ve günlük limitler', from: 'Deste seçeneklerini açmak' }, { title: 'Öğrenme, unutma ve FSRS', from: 'Yeni kartlar' }, { title: 'Sıralama, gömme ve çalışma araçları', from: 'Görüntüleme sırası' }, { title: 'Gelişmiş ayarlar ve kaydetme', from: 'Kolay günler' }],
  },
  'fsrs': {
    intro: 'FSRS-6, bir kartın sonraki tekrar gününü cevap geçmişinden hesaplayan zamanlama yöntemidir. Aralık, hedeflenen hatırlama oranına göre seçilmektedir. Hedef oran iş yükünü etkilemekte, ancak gerçekleşecek hatırlamayı garanti etmemektedir.',
    steps: ['Bir destenin ••• menüsünden Deste seçenekleri açılır.', 'FSRS bölümünde zamanlayıcı ve hedeflenen hatırlama oranı kontrol edilir.', 'Değişiklik kaydedilir; optimize etme ve yeniden zamanlama işlemlerinden önce aşağıdaki açıklamalar okunur.'],
    note: 'FSRS’in açılması ya da kapatılması bütün koleksiyon için geçerlidir. Hedefin yükseltilmesi genellikle daha sık tekrar gerektirmektedir.',
    related: ['deste-secenekleri', 'calisma-ekrani', 'istatistikler'],
    groups: [{ title: 'FSRS ve hedef hatırlama oranı', from: 'FSRS nedir?' }, { title: 'Optimizasyon ve yeniden zamanlama', from: 'Parametreleri optimize etmek' }, { title: 'Hesaplama ve Anki ile farklar', from: 'Hafıza durumu nasıl hesaplanır?' }],
  },
  'kart-ekleme': {
    intro: 'Soru ve cevap kartları bir not eklenerek oluşturulmaktadır. İlk kart için Temel not türü yeterlidir; görsel, ses ve biçimlendirme gerektiğinde eklenebilmektedir.',
    steps: ['Desteler ekranında ＋ → Kart ekle seçilir.', 'Tür ve Deste satırları kontrol edilir; Ön alanına soru, Arka alanına cevap yazılır.', 'Not ✓ ile kaydedildiğinde alanlar yeni kart için boşalmaktadır; işlem bitince geri dönülür.'],
    note: 'Bir not türü birden fazla kart üretebilmektedir. Hazır TUS kartlarındaki kişisel metin değişiklikleri yedeklere ve dışa aktarmaya dâhil edilmemektedir.',
    related: ['not-turleri', 'kartlarim-ve-arama', 'tus-kartlari'],
    groups: [{ title: 'Not türü, alanlar ve metin', from: 'Ekranı açmak' }, { title: 'Görsel, ses ve çizim', from: 'Resim, video ve dosya ekleme' }, { title: 'Etiket, önizleme ve kaydetme', from: 'Etiketler' }, { title: 'Ek işlemler ve hazır TUS kartları', from: '••• menüsü' }],
  },
  'not-turleri': {
    intro: 'Not türü, hangi alanların bulunduğunu ve bu alanlardan hangi kartların üretildiğini belirlemektedir. Alanlar ve şablonlar değiştirilmeden önce önizleme kontrol edilmelidir.',
    steps: ['Not türleri ekranında düzenlenecek tür seçilir.', 'Alanlar ve kart türleri incelenirken soru ve cevap için hangi alanların kullanıldığı kontrol edilir.', 'Değişiklik önce önizlenir, ardından kaydedilir.'],
    note: 'Bir şablon değişikliği o not türünü kullanan bütün notları etkileyebilmektedir. Büyük değişikliklerden önce yedek alınmalıdır.',
    related: ['kart-ekleme', 'kartlarim-ve-arama', 'yedekler'],
    groups: [{ title: 'Not türleri, alanlar ve kartlar', from: 'Not türleri ekranı' }, { title: 'Şablon düzenleme', from: 'Ön yüz ve arka yüz şablonları' }, { title: 'Stil, kontroller ve tür değiştirme', from: 'Stil (CSS)' }],
  },
  'kartlarim-ve-arama': {
    intro: 'Bir kart deste seçilerek, arama yazılarak ve gerektiğinde filtre eklenerek bulunmaktadır. Arama ile filtreler aynı liste üzerinde birlikte çalışmaktadır.',
    steps: ['Kartlarım, Desteler ekranının altından açılır.', 'Kapsam deste seçiciden belirlenir ve arama kutusuna bir kelime yazılır.', 'Kart açılarak incelenebilir ya da kalemle düzenlenebilir; toplu işlem için bir satır basılı tutulur.'],
    note: 'Notlar görünümündeki işlemler notun bütün kartlarına uygulanmaktadır. Toplu silme ya da sıfırlamadan önce seçili kapsam kontrol edilmelidir.',
    related: ['kart-ekleme', 'filtrelenmis-deste', 'yedekler'],
    groups: [{ title: 'Kart arama, filtreler ve görünüm', from: "Kartlarım'ı açma" }, { title: 'Seçim ve toplu düzenleme', from: 'Kart seçme ve toplu işlemler' }, { title: 'Zamanlama, dışa aktarma ve silme', from: 'Vade tarihini ayarlama' }, { title: 'Arama terimleri ve örnekler', from: 'Arama: temel kullanım' }, { title: 'Kart bilgisi ve ilgili konular', from: 'Kart bilgisi' }],
  },
  'filtrelenmis-deste': {
    intro: 'Filtrelenmiş deste, bir aramaya uyan kartları geçici bir çalışma destesinde toplamaktadır. Kartların asıl desteleri değişmez; kartlar çalışma bittiğinde bu destelere geri dönmektedir.',
    steps: ['Filtrelenmiş deste oluştur ekranı açılır ve desteye bir ad verilir.', 'Arama, kart limiti ve sıralama belirlenir.', 'Kartları yeniden zamanla seçeneği kontrol edilir, önizleme için kapatılır ve ardından deste oluşturulur.'],
    note: 'Yeniden zamanlama açıkken verilen cevaplar kartların takvimini değiştirmektedir. Önizleme modunda ise kalıcı zamanlama değişmemektedir.',
    related: ['kartlarim-ve-arama', 'desteler', 'deste-secenekleri'],
    groups: [{ title: 'Oluşturma ve kart seçimi', from: 'Filtrelenmiş deste nedir?' }, { title: 'Önizleme ve desteyi yenileme', from: 'Kartları yeniden zamanla (önizleme)' }, { title: 'Özel çalışma seçenekleri', from: 'Özel çalışma' }],
  },
  'istatistikler': {
    intro: 'İstatistikler, kart tekrarlarını ve yaklaşan çalışma yükünü göstermektedir. Grafikler, seçilen deste ve döneme göre hesaplanmaktadır.',
    steps: ['Desteler ekranının altındaki İstatistik düğmesine dokunulur.', 'Kapsam deste seçiciden, zaman aralığı ise dönem kontrolünden belirlenir.', 'Tamamlanan ve yaklaşan kart çalışmaları Bugün, Tekrarlar ve Gelecek vadeler bölümlerinden incelenebilmektedir.'],
    note: 'Kronometre oturumları kart istatistiklerinin çalışma süresine eklenmez; bu oturumlar Çalışma serisi ve Çalışma Takvimi’nde yer almaktadır.',
    related: ['kronometre', 'fsrs', 'deste-secenekleri'],
    groups: [{ title: 'Kapsam, bugün ve çalışma serisi', from: 'Deste ve dönem seçimi' }, { title: 'Tekrarlar ve hatırlama', from: 'Gelecek vadeler' }, { title: 'Kart dağılımı ve grafikler', from: 'Tekrar aralıkları' }],
  },
  'kronometre': {
    intro: 'Kronometre, konu, soru ve deneme çalışmasının süresini kaydeden araçtır. Molalar ayrı tutulur ve biten oturumlar Çalışma Takvimi’nde gösterilmektedir.',
    steps: ['Kronometre Desteler ekranından açılır ve Başla seçilir.', 'Ders ve çalışma türü belirlendikten sonra Başla düğmesine dokunulur.', 'Ara vermek için Mola Ver, dönmek için Devam Et kullanılır; çalışma bitince Sonlandır seçilip kayıt onaylanır.'],
    note: 'Kronometre kendiliğinden mola vermez ya da durmaz. Sonlandırılan oturum devam ettirilemediği için yeni bir oturum başlatılmalıdır.',
    related: ['istatistikler', 'ayarlar', 'yedekler'],
    groups: [{ title: 'Başlatma, mola ve bitiş', from: 'Kronometre ekranı' }, { title: 'Oturumlar, günlük hedef ve planlar', from: 'Son çalışmaların ve oturumlar' }, { title: 'Hatırlatmalar ve arka plan', from: 'Sınav tarihi' }, { title: 'Çalışma Takvimi ve toplamlar', from: 'Çalışma Takvimi' }],
  },
  'ice-disa-aktarma': {
    intro: 'Kişisel desteler Anki paketleriyle, notlar ise metin dosyalarıyla taşınmaktadır. İçe aktarmadan önce dosya türünün mevcut kartlara etkisi kontrol edilmelidir.',
    steps: ['Desteler → ••• → İçe aktar yolu açılır ve Dosya seç düğmesine dokunulur.', 'Dosya türü ve seçenekler kontrol edildikten sonra İçe aktar seçilir.', 'İşlem günlüğü okunur; dosya oluşturmak için ise ayrı Dışa aktar ekranı kullanılmaktadır.'],
    note: '.colpkg bütün koleksiyonun yerine geçer, .apkg ise koleksiyona eklenmektedir. Mevcut verilerin korunması için önce cihaz dışına yedek alınmalıdır. Hazır TUS paketi ve ilerlemesi dışa aktarılmamaktadır.',
    related: ['yedekler', 'anki-ile-kullanma', 'tus-kartlari'],
    groups: [{ title: 'Dosya seçimi ve içe aktarma', from: 'İçe aktarma' }, { title: 'Metin dosyaları ve işlem günlüğü', from: 'Metin dosyaları (CSV, TSV, TXT)' }, { title: 'Dışa aktarma ve dosya içeriği', from: 'Dışa aktarma' }, { title: 'Cihaz değiştirme ve paylaşma', from: 'Koleksiyonu yeni bir cihaza taşıma' }],
  },
  'yedekler': {
    intro: 'Yedekler, koleksiyonun önceki bir kayda döndürülmesini sağlamaktadır. Cihazda tutulan yedeklerin bir kopyasının cihaz dışına da çıkarılması gerekmektedir.',
    steps: ['Ayarlar → Veri yönetimi → Yedekler yolu açılır.', 'Elle oluşturulan yedek, paylaşma seçeneğiyle Dosyalar’a ya da başka güvenli bir konuma kopyalanır.', 'Geri yüklemeden önce yedek tarihi kontrol edilir ve mevcut koleksiyonun değişeceği göz önünde bulundurulur.'],
    note: '“İlerlemeyi sıfırla” yalnızca tekrar geçmişini temizlemez; bütün koleksiyonu silerek başlangıç durumuna döndürmektedir. Hazır TUS paketinin ilerlemesi yedeklere dâhil edilmemektedir.',
    related: ['ice-disa-aktarma', 'tus-kartlari', 'ayarlar'],
    groups: [{ title: 'Yedekleme, paylaşma ve geri yükleme', from: 'Otomatik yedekler' }, { title: 'Medya ve veritabanı bakımı', from: 'Medyayı denetle' }, { title: 'Boş kartlar, sıfırlama ve cihazdan silme', from: 'Boş kartlar' }],
  },
  'ayarlar': {
    intro: 'Görünüm, hatırlatmalar ve çalışma kontrolleri Ayarlar ekranından düzenlenmektedir. Bir ayar, kategori listesinin üstündeki arama ile bulunabilmektedir.',
    steps: ['Desteler ekranının altındaki Ayarlar düğmesine dokunulur.', 'Aramaya “tema”, “klavye” ya da aranan ayarın adı yazılır ve ilgili kategori açılır.', 'Değişiklikler yapıldıktan sonra sağ üstteki Kaydet düğmesine dokunulur.'],
    note: 'Normal ayarlar Kaydet ile saklanmaktadır. Veri yönetimi ve Varsayılan ayarlara dön komutları ise onaylandıkları anda çalışmaktadır.',
    related: ['deste-secenekleri', 'yedekler', 'calisma-ekrani'],
    groups: [{ title: 'Ayar arama ve kaydetme', from: 'Ayarları açma' }, { title: 'Görünüm ve çalışma tercihleri', from: 'Genel' }, { title: 'Bildirimler ve kontroller', from: 'Bildirimler' }, { title: 'Erişilebilirlik ve veri yönetimi', from: 'Erişilebilirlik' }],
  },
  'tus-kartlari': {
    intro: 'Hazır TUS paketi 12 derste 9.575 kart içerir ve Çalışma Kartları planıyla (tek seferlik 2.000 TL) açılır. Paket açıldıktan sonra ders ya da alt deste seçilerek çalışılır.',
    steps: ['Desteler ekranında TUS Kartları satırı açılır.', 'İçerik incelendikten sonra paket ekranındaki ana düğmeye dokunulur.', 'Kurulumdan sonra çalışmaya bir ders ya da alt deste seçilerek başlanır.'],
    note: 'Hazır paket ve ilerlemesi dışa aktarılamaz ve yedekle taşınamaz; hesap açıldığında ilerleme yeni cihaza hesapla gelir. Kişisel metin değişiklikleri yedeklere dâhil değildir.',
    related: ['hizli-baslangic', 'calisma-ekrani', 'ice-disa-aktarma'],
    groups: [{ title: 'Paket içeriği, kurulum ve çalışma', from: 'Pakette neler var?' }, { title: 'Düzenleme ve içerik güncellemeleri', from: 'Kartları düzenleme' }, { title: 'Yedekler, cihaz değişimi ve kaldırma', from: 'Yedekler ve dışa aktarma' }],
  },
  'kisayollar': {
    intro: 'Kısayollar, sık kullanılan bir desteyi ya da kart ekleme ve arama ekranını bağlantıyla doğrudan açmaktadır. Klavye kullanımında her ekranın kendi tuşları bulunmaktadır.',
    steps: ['Desteye doğrudan bağlantı, deste menüsündeki kısayol seçeneğiyle oluşturulur.', 'Kart ekleme ya da arama bağlantısı hazırlanırken aşağıdaki bağlantı biçimleri kullanılır.', 'Klavye tuşları Çalışma ekranı rehberindeki listeden kontrol edilir.'],
    related: ['desteler', 'calisma-ekrani', 'kartlarim-ve-arama'],
    groups: [{ title: 'Deste ve uygulama bağlantıları', from: 'Deste kısayolları' }, { title: 'Tarayıcı ve klavye', from: 'Web sürümü' }],
  },
  'anki-ile-kullanma': {
    intro: 'Kişisel Anki desteleri dosyayla TusAnkim’e aktarılabilir ve yeniden dışa verilebilmektedir. Taşımadan önce desteklenen içerik ve bilinen farklar kontrol edilmelidir.',
    steps: ['Anki’de seçilen deste .apkg olarak dışa aktarılır.', 'Dosya TusAnkim’in İçe aktar ekranında seçilir ve geçmişin aktarılıp aktarılmayacağı kontrol edilir.', 'İşlem günlüğü okunur ve örnek kartların metni, medyası ve zamanlaması incelenir.'],
    note: 'Tam koleksiyon için kullanılan .colpkg mevcut koleksiyonun yerine geçmektedir. İki uygulama arasında otomatik eşitleme ve tam özellik eşitliği bulunmamaktadır.',
    related: ['ice-disa-aktarma', 'yedekler', 'not-turleri'],
    groups: [{ title: 'Anki’den kart aktarımı', from: 'Neler taşınır?' }, { title: 'Geri taşıma ve birlikte kullanım', from: "TusAnkim'den Anki'ye götürmek" }, { title: 'Bilinen farklar ve dosya sınırları', from: "Anki'den farklı çalışan yerler" }],
  },
  'sss': {
    intro: 'Bu sayfada kart gelmemesi, yanlış cevap düğmesi ve dosya açılmaması gibi kullanım sorunlarının çözümleri yer almaktadır. Fiyat ve ürün soruları ayrı SSS sayfasında yanıtlanmaktadır.',
    steps: ['Aşağıdan sorunla ilgili bölüm açılır.', 'Önerilen kontrol uygulanır; veri silme ya da geri yükleme adımından önce yedek alınmalıdır.', 'Sorun sürdüğünde cihaz, uygulama sürümü ve izlenen adımlar destek talebine eklenir.'],
    related: ['yedekler', 'ayarlar', 'hizli-baslangic'],
    groups: [{ title: 'Çalışma ve kart görünümü sorunları', from: 'Çalışma' }, { title: 'Veri ve TUS paketi sorunları', from: 'Veriler' }, { title: 'Uygulama sorunları ve destek', from: 'Uygulama sorunları' }],
  },
  'sozluk': {
    intro: 'Sözlükte uygulamadaki terimlerin anlamı ve İngilizce karşılığı yer almaktadır. Terimler konu başlıkları altında gruplanmıştır.',
    steps: ['Aranan terimin ilgili olduğu konu grubu açılır.', 'Tabloda Türkçe terim, İngilizce karşılığı ve kısa açıklaması yer almaktadır.', 'İşlemin adımları için ilgili kullanım rehberine geçilir.'],
    related: ['temel-kavramlar', 'deste-secenekleri', 'kart-ekleme'],
    groups: [{ title: 'Temel terimler ve çalışma', from: 'Temel terimler' }, { title: 'Deste, kart ve düzenleme', from: 'Deste seçenekleri' }, { title: 'Veriler ve uygulama bölümleri', from: 'Veriler' }],
  },
};

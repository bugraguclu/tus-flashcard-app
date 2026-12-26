---
id: backups
title: Yedekler ve bakım
summary: Otomatik ve elle yedekler, geri yükleme, medya denetimi, veritabanı onarımı, boş kartlar ve koleksiyonu sıfırlama.
order: 15
web_path: /yardim/yedekler
app_help: help?article=backups
app_screens:
  - "Yedekler — app/backups.tsx"
  - "Yedekler › Medyayı denetle — components/backups/MediaCheckSection.tsx"
  - "Yedeği dışa aktar — app/export.tsx (?backup=…)"
  - "Ayarlar › Veri yönetimi (Yedekleme, Bakım) — app/settings.tsx"
  - "Boş kartlar — app/empty-cards.tsx"
  - "Hata kayıtları — app/error-log.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Yedekler ve bakım

TusAnkim koleksiyonun yedeğini bu cihazda kendiliğinden almaktadır. **Yedekler** ekranında
yedekler listelenmekte, elle yedek alınabilmekte, yedek geri yüklenebilmekte veya dosya olarak dışa
aktarılabilmektedir.
Bakım araçları ise koleksiyondaki tutarsızlıkları bulmakta ve onarmaktadır.

**Yedekler** ekranı, **Desteler** ekranında sağ üstteki **•••** › **Yedekten geri yükle** ile veya
**Ayarlar › Veri yönetimi › Yedekleri yönet** yoluyla açılır. Aynı menüdeki **Yedek oluştur** ekran
açmadan hemen bir yedek almaktadır; çıkan mesajdaki **Yedeklerimi yönet** de **Yedekler** ekranını
açar.

<a id="automatic-backups"></a>
## Otomatik yedekler
<!-- Uygulamada: Yedekler ekranı başlığındaki ⓘ (yeni, app/backups.tsx:208-212) ve Ayarlar › Veri yönetimi › Yedekleme grubunun ? düğmesi (yeni, app/settings.tsx:1544) → help.backups.sheet → bu bölüm -->

- Koleksiyonda bir değişiklik olduysa uygulama **30 dakikada bir** yedek almaktadır. Uygulama
  açıldığında veya ona geri dönüldüğünde de, son yedeğin üzerinden bu süre geçtiyse bir yedek
  alınır.
- Kart çalışılırken yedek alınmaz; yedek, çalışma ekranından çıkıldığında veya uygulama arka plana
  alındığında alınmaktadır.
- Bugün ve dün alınan yedeklerden en yeni 24'ü saklanır. Daha eski yedeklerden, yedek bulunan son
  12 günün, son 10 haftanın ve son 9 ayın her birinden birer yedek kalmakta, diğerleri
  kendiliğinden silinmektedir.
- Otomatik yedek, **Ayarlar › Veri yönetimi › Otomatik yedekleme** anahtarı kapatılıp sağ üstteki
  **Kaydet**'e dokunularak kapatılır. Elle alınan yedekler ve riskli işlemlerden önceki güvenlik
  yedekleri bu durumda da alınmaya devam eder.

| Yedekte olanlar | Yedekte olmayanlar |
| --- | --- |
| Desteler, notlar, kartlar, not türleri, ayar grupları | Resim ve ses gibi medya dosyaları |
| Çalışma ilerlemesi ve tekrar geçmişi | TUS Kartları paketinin kendisi |
| Uygulama ayarları ve Kronometre kayıtları | |
| TUS Kartları paketindeki kartlardaki ilerleme ve etiketler | |

Yedekler uygulamanın içinde, yalnızca bu cihazda durmaktadır ve **Dosyalar** uygulamasında
görünmez. Uygulama silindiğinde yedekler de silinir (bkz. [aşağıda](#delete-app-warning)).

> **Anki'den farkı:** Yedekler medya dosyalarını içermemekte ve doğrudan dosya olarak
> alınamamaktadır. Bir yedeği cihaz dışına çıkarmak için **Paylaş** ile yedek bir pakete çevrilir
> (bkz. [Yedeği paylaşma](#share-backup)).

> **Web sürümünde:** Yedekler tarayıcının kendi deposunda tutulmaktadır. Uygulama birkaç sekmede
> açıksa otomatik yedeği yalnızca değişiklikleri kaydeden sekme almaktadır. Tarayıcının site
> verileri silindiğinde yedekler de silinmektedir.

<a id="back-up-now"></a>
## Elle yedek alma
<!-- Uygulamada: Yedekler › YEDEK ADI ve Şimdi yedekle app/backups.tsx:214-235 -->

1. **Yedekler** ekranındaki **YEDEK ADI** kutusunda tarih ve saatten oluşan bir ad önerilmektedir
   (ör. `tus-backup-2026-10-25-143012345.json`).
2. Ad istenirse değiştirilir (ör. `deneme-sinavi-oncesi`); sonuna `.json` yazılması gerekmez.
3. **Şimdi yedekle**'ye dokunulur ve **Güncel veriler yerel bir yedek olarak kaydedildi.** mesajı
   çıkar.

Önerilen adla alınan yedekler, otomatik yedekler gibi zamanla yenileriyle değiştirilmektedir.
**Adı değiştirilen yedekler ise elle silinene kadar saklanır.** Büyük bir içe aktarmadan veya
sıfırlamadan önce kalıcı bir yedek alınması için adın değiştirilmesi gerekmektedir.

Listede her yedeğin türü (**Koleksiyon yedeği** veya **Geri yükleme öncesi kopya**), tarihi ve
boyutu görünmektedir. Bir yedek **Sil** ile silinir; silinen yedek geri getirilemez.

<a id="restore"></a>
## Yedeği geri yükleme
<!-- Uygulamada: Yedekler › Geri yükle app/backups.tsx:130-183, 268-274 -->

1. **Yedekler** ekranında yedeğin altındaki **Geri yükle**'ye dokunulur.
2. **Yedeği geri yükle** sorusu **Tamam** ile onaylanır.
3. **Yedek geri yüklendi.** mesajı çıktığında koleksiyon yedekteki hâline dönmüştür.

Geri yükleme bütün koleksiyonu değiştirmektedir: desteler, notlar, kartlar, tekrar geçmişi ve
uygulama ayarları (dil ve tema dahil) yedekteki hâline dönmektedir. Medya dosyaları
değişmemektedir.

Geri yüklemeden hemen önce o anki durumun bir kopyası listeye **Geri yükleme öncesi kopya** olarak
eklenmektedir. Yanlış bir yedek seçildiyse bu kopya geri yüklenerek eski hâle dönülür. Bu
kopyalardan en yeni üçü saklanır. Art arda birkaç yedek denendiğinde (aralarında bir günden az
varken) serinin ilk kopyası da saklanmaktadır, çünkü denemelerden önceki çalışmayı yalnızca bu
kopya içerir.

Bir yedek geri yüklenemiyorsa **Yedek geri yüklenemedi.** mesajı çıkmakta ve koleksiyon
değişmemektedir. Bu
durum, yedek uygulamanın daha yeni bir sürümüyle alındığında veya dosya bozulduğunda ortaya
çıkabilmektedir.

<a id="share-backup"></a>
## Yedeği paylaşma ve cihaz dışına alma
<!-- Uygulamada: Yedekler › Paylaş app/backups.tsx:200-204, 275-281 → Yedeği dışa aktar app/export.tsx:229, 235-248 -->

**Paylaş**, seçilen yedekten bir dosya hazırlayan **Yedeği dışa aktar** ekranını açmaktadır. Ekran
**Dışa aktar** ekranıyla aynı seçenekleri sunmaktadır (bkz.
[Dışa aktarma](14-import-export.md#export)); ancak dosya, yedeğin alındığı andaki koleksiyondan
üretilmekte ve şu anki koleksiyon değişmemektedir.

- Bütün koleksiyonun saklanması veya başka cihaza taşınması için **Anki Koleksiyon Paketi
  (.colpkg)** seçilmelidir. Bu biçimde **Çalışma programını dahil et** ve ilerleme her zaman
  dahildir.
- Yedekler medya dosyası saklamadığı için **Medyayı dahil et** açıkken yalnızca bu cihazda hâlâ
  bulunan dosyalar eklenmektedir.
- Oluşan dosya şifrelenmez; bu nedenle yalnızca güvenilen yerlere gönderilmelidir.

Yedek dosyasının kendisi uygulamaya geri aktarılamaz. Bir yedeğin başka bir cihazda kullanılması
için yedek **.colpkg** olarak dışa aktarılır ve o cihazda içe aktarılır; bu işlem oradaki
koleksiyonun yerine geçmektedir (bkz.
[Koleksiyonu yeni bir cihaza taşıma](14-import-export.md#move-to-new-device)).

<a id="backup-safety"></a>
## Riskli işlemlerden önce alınan yedekler
<!-- Uygulamada: lib/packageImportWorkflow.ts:18-25, app/import.tsx:412, lib/maintenanceWorkflow.ts:47-68, lib/resetWorkflow.ts:29-46, components/backups/MediaCheckSection.tsx:49, lib/backup.ts:555-589 -->

Koleksiyonu değiştiren bazı işlemler başlamadan önce kendiliğinden bir yedek almaktadır:

| İşlem | Önce yedek alınır mı? |
| --- | --- |
| Deste paketi (.apkg) içe aktarma | Her zaman |
| Koleksiyon paketi (.colpkg) içe aktarma | Her zaman |
| Metin dosyası içe aktarma | Yalnızca var olan notları güncelleyecekse |
| Yedeği geri yükleme | Evet, **Geri yükleme öncesi kopya** olarak |
| **Onar ve optimize et** | Her zaman |
| **Koleksiyonu sıfırla** | Her zaman |
| Kullanılmayan medyayı çöp kutusuna taşıma | Her zaman (koleksiyon yedeği) |
| Boş kartları silme | Hayır |

Bu yedekler listede **Koleksiyon yedeği** olarak, işlemin saatiyle görünür ve otomatik yedekler
gibi zamanla yenileriyle değiştirilmektedir.

Koleksiyonda okunamayan satırlar varsa uygulama geri yüklenebilir bir yedek alamamaktadır. Bu
durumda koleksiyon paketi içe aktarma ve **Koleksiyonu sıfırla** başlamadan durmakta ve **Önce
onar** uyarısı çıkmaktadır; **Şimdi yedekle** ise yalnızca bir **kurtarma kopyası**
kaydetmektedir. Kurtarma kopyası
**Paylaş** ile ham dosya olarak dışa aktarılabilmekte, ancak geri yüklenememektedir. Bu durumda önce
[Onar ve optimize et](#repair) çalıştırılmalıdır.

<a id="check-media"></a>
## Medyayı denetle
<!-- Uygulamada: Yedekler › MEDYA › Medyayı denetle components/backups/MediaCheckSection.tsx:77-116 -->

**Yedekler** ekranının altındaki **MEDYA** bölümünde **Medyayı denetle**'ye dokunulduğunda
uygulama kayıtlı medya dosyalarını notlarla ve not türleriyle karşılaştırır:

- **Kullanılmayan:** Hiçbir notun veya kart şablonunun kullanmadığı dosyalardır.
- **Eksik (notlar başvuruyor, dosya yok):** Notlarda adı geçen ama bu cihazda bulunmayan
  dosyalardır.

Listelerde ilk 20 dosya adı görünmektedir. Adı `_` ile başlayan dosyalar şablonlar tarafından
kullanılabileceği için hiçbir zaman kullanılmayan sayılmamaktadır. Adı `tusanki-source-` ile başlayan
`.apkg` dosyaları, uygulamanın önceki sürümlerinin içe aktarılan paketlerden sakladığı
kopyalardır ve artık kullanılmamaktadır.

**Kullanılmayanları çöpe taşı (N)** önce bir koleksiyon yedeği alır, ardından dosyaları bir çöp
kutusu klasörüne taşır. **Çöptekileri geri getir** çöp kutusundaki bütün dosyaları geri koyar; o
sırada aynı adlı bir dosya varsa o dosyayı çöp kutusunda bırakır. Çöp kutusundaki dosyalar cihazda
yer kaplamaya devam etmektedir.

Eksik dosyalar, onları içeren paket yeniden içe aktarılarak geri getirilir; bu işlemde notlar
kopyalanmaz, yalnızca eksik medya yerine konur. Resim, kart düzenleyicisinde yeniden de
eklenebilmektedir.

> **Anki'den farkı:** Kullanılmayan dosyaları kalıcı silme, çöp kutusunu boşaltma ve eksik dosyası
> olan notları etiketleme seçenekleri bulunmamaktadır.

> **Web sürümünde:** Denetim yalnızca rapor vermektedir; dosyalar çöp kutusuna taşınamaz.

<a id="check-database"></a>
## Veritabanını kontrol et
<!-- Uygulamada: Ayarlar › Veri yönetimi › Bakım › Veritabanını kontrol et app/settings.tsx:1568-1576, sonuç penceresi 714-747; Bakım grubunun ? düğmesi (yeni, 1567) → help.settings.maintenanceSheet → bu bölüm -->

**Ayarlar › Veri yönetimi › Veritabanını kontrol et** yalnızca okuma yapmakta, hiçbir şeyi
değiştirmemektedir. Açılan pencerede önce **Bütünlük** satırı, ardından her sorun türü için bir
sayı görünür:

| Satırlar | Anlamı |
| --- | --- |
| **Bütünlük** | Koleksiyon dosyasının kendisinin sağlam olup olmadığı. |
| **Sahipsiz kart**, **Kartsız not**, **Destesi kayıp kart** | Notu olmayan kartlar, hiç kartı kalmamış notlar ve destesi silinmiş kartlar. |
| **Geçersiz aralıklı kart**, **Geçersiz tarihli kart**, **Sırası taşmış yeni kart**, **Geçersiz şablon sıralı kart**, **Filtre artığı kalan kart**, **Artık ön-filtre tarihi taşıyan kart**, **Son tekrar zamanı hatalı kart** | Çalışma bilgileri geçerli aralığın dışına çıkmış kartlar. |
| **Okunamayan not** | Metni okunamayan notlar. Bunlar onarılamaz; metinleri yalnızca bir yedekten geri gelir. |

Sayılardan biri sıfırdan büyükse [Onar ve optimize et](#repair) çalıştırılmalıdır. **Bütünlük
sorunu algılandı** yazıyorsa da önce onarım denenmeli, sorun sürerse yakın tarihli bir yedek geri
yüklenmelidir.

> **Anki'den farkı:** Denetim ve onarım ayrı düğmelerdir. **Veritabanını kontrol et** yalnızca
> rapor vermektedir; onarım için **Onar ve optimize et** önce bulduklarını gösterip onay
> istemektedir.

<a id="repair"></a>
## Onar ve optimize et
<!-- Uygulamada: Ayarlar › Veri yönetimi › Bakım › Onar ve optimize et app/settings.tsx:1577-1584; onay 878-920; sonuç 762-871 -->

1. **Ayarlar › Veri yönetimi › Onar ve optimize et**'e dokunulur.
2. Uygulama koleksiyonu denetler ve **Veritabanını onar ve optimize et** penceresinde bulduklarını
   ve yapacağı işlemleri gösterir. Pencere **Tamam** ile onaylanır.
3. Bir güvenlik yedeği alınır, ardından onarım yapılır. Sonuç penceresi neyin düzeltildiğini ve
   yedeğin adını bildirmektedir.

Onarım şu düzeltmeleri yapmaktadır:

- Notu olmayan kartlar silinmekte, kartı kalmamış notlara ilk kartları geri verilmektedir.
- Destesi silinmiş kartlar kendi destelerine (bulunamazsa **Kurtarılan Kartlar** adlı bir
  desteye) taşınmaktadır.
- Geçersiz tarih, aralık ve sıra değerleri düzeltilmektedir; not metni silinmemektedir.

Ardından koleksiyon dosyası sıkıştırılmakta ve arama dizini yenilenmektedir.

Onarımdan sonra **Kurtarılan Kartlar** destesi oluştuysa içindeki kartlar **Kartlarım** ekranından
doğru destelere taşınabilmektedir. TUS Kartları paketinin kartları silinmemekte veya
taşınmamaktadır. Sonuç **Kısmen tamamlandı** bildiriyorsa tamamlanamayan adımlar listelenmekte ve
işlem daha sonra yeniden çalıştırılabilmektedir.

<a id="empty-cards"></a>
## Boş kartlar
<!-- Uygulamada: Desteler › ••• › Boş kartlar (app/(tabs)/decks.tsx:2257-2263) → app/empty-cards.tsx -->

**Boş kart**, ön yüzü artık üretilemeyen karttır. Bunun nedeni ön yüzü oluşturan alanın
boşaltılması, kartın şablonunun not türünden kaldırılması veya boşluk doldurma notunda o numaralı
boşluğun metinden silinmesidir. **Desteler › ••• › Boş kartlar** ekranı bu kartları nedenleriyle
listelemektedir.

- Tek bir kart satırdaki **✕** ile, kartların tamamı **Tümünü sil (N)** ile silinmektedir.
- **Geçerli kartı olmayan notları koru** (açık): Bir notun bütün kartları boşsa ilk kartı
  silinmemekte ve not kartsız kalmamaktadır. Seçenek kapalıyken, Anki'de olduğu gibi, bütün kartları boş olan
  not da kartlarıyla birlikte silinmektedir; onay penceresi ve sonuç mesajı kaç notun silineceğini
  bildirmektedir. TUS Kartları paketinin notları hiçbir durumda silinmemekte, ilk kartları
  kalmaktadır.
- Tekrar geçmişi korunmaktadır. Silmeden önce uygulama geri yüklenebilir bir güvenlik yedeği
  almakta, yedek alınamazsa hiçbir şey silinmemektedir. Silme işlemi, sonuç mesajında adı geçen
  yedek **Yedekler** ekranından geri yüklenerek geri alınabilmektedir.

<a id="error-log"></a>
## Hata kayıtları
<!-- Uygulamada: Ayarlar › Veri yönetimi › Bakım › Hata kayıtları → app/error-log.tsx -->

Uygulamada beklenmeyen bir hata oluştuğunda hatanın zamanı, uygulama ve iOS sürümü, açık olan ekranın
adı ve teknik ayrıntısı cihaza kaydedilmektedir. **Ayarlar › Veri yönetimi › Bakım › Hata kayıtları**
ekranı en fazla son 50 kaydı listelemekte, bir satıra dokunulduğunda kaydın tam metni açılmaktadır.

- Kayıtlar kendiliğinden hiçbir yere gönderilmemektedir; eşitlemeye ve yedeklere de dahil değildir.
- Kart içeriği, arama metni, e-posta adresi ve dosya yolu kayda yazılmamaktadır. Hata iletisindeki
  teknik olmayan sözcüklerin yerinde **…** görünmektedir.
- **Paylaş**, kayıtları düz metin dosyası olarak paylaşım sayfasına verir. Dosya, destek mesajına
  eklenebilmektedir.
- **Temizle**, onaydan sonra bütün kayıtları siler. Kartlar ve çalışma geçmişi etkilenmez.

iOS'un uygulamayı doğrudan kapattığı durumlar (ör. belleğin dolması) kaydedilememektedir. Cihazda yer
kalmadığında iOS bu kayıtları silebilmektedir.

> **Web sürümünde:** Kayıtlar tarayıcıda tutulmakta, **Paylaş** masaüstünde dosyayı indirmektedir.

<a id="reset-progress"></a>
## Koleksiyonu sıfırla: baştan başlama
<!-- Uygulamada: Ayarlar › Veri yönetimi › Bakım › Koleksiyonu sıfırla (`handleResetProgress`, app/settings.tsx) -->

**Koleksiyonu sıfırla yalnızca çalışma ilerlemesini değil, bütün koleksiyonu siler.** Onay sorusu
neyin silinip neyin kaldığını sayar ve önce koleksiyonun **.colpkg** olarak dışa aktarılmasını
önerir.

| Silinir | Kalır |
| --- | --- |
| Bütün desteler, notlar, kartlar ve not türleri | Medya dosyaları |
| Ayar grupları, çalışma ilerlemesi, tekrar geçmişi ve istatistikler | Yedekler |
| Kronometre kayıtları | |
| Uygulama ayarları (dil Türkçeye, tema açığa döner) | |

Sıfırlamadan sonra uygulama tek bir boş **Varsayılan** destesiyle, ilk kurulduğu gibi açılır. Dil
**Ayarlar › Genel › Dil** bölümünden yeniden değiştirilir.

Komut kullanılmadan önce şu adımlar izlenmelidir:

1. **Yedekler › Şimdi yedekle** ile adı değiştirilerek kalıcı bir yedek alınır.
2. Koleksiyon **.colpkg** olarak dışa aktarılır ve cihaz dışına kaydedilir
   (bkz. [Koleksiyonu yeni bir cihaza taşıma](14-import-export.md#move-to-new-device)).

Ardından **Ayarlar › Veri yönetimi › Koleksiyonu sıfırla**'ya dokunulur ve soru **Tamam** ile
onaylanır. Uygulama önce geri yüklenebilir bir güvenlik yedeği alır ve **Koleksiyon sıfırlandı**
mesajı bu yedeğin adını bildirir. Sıfırlama, bu yedek **Yedekler** ekranından geri yüklenerek geri
alınabilmektedir.

Yalnızca bazı kartları yeni kart hâline döndürmek için bu komut değil, **Kartlarım** ekranında
kartlar seçildikten sonra **Diğer** › **Kartları sıfırla…** komutu kullanılmalıdır (bkz.
[Kartlarım ve arama](10-browser-and-search.md)).

> **Anki'den farkı:** Anki'deki kart sıfırlama yalnızca seçilen kartları yeni kart yapmaktadır.
> **Koleksiyonu sıfırla** ise bütün koleksiyonu silmektedir.

<a id="delete-app-warning"></a>
## Uygulamayı silmeden önce

Yedekler uygulamanın içinde saklandığı için **uygulama silindiğinde koleksiyon ve bütün yedekler
birlikte silinmektedir.** Hesap eşitlemesi açıksa kartlar, çalışma geçmişi ve notlardaki fotoğraf
ve sesler, uygulama yeniden kurulup aynı hesapla giriş yapıldığında ve eşitleme açıldığında geri
gelmektedir. Yedekler ve hesap ekranında eşitlenmediği yazılan dosyalar ile notlar bu yolla geri
gelmemektedir. Uygulama silinmeden veya telefon değiştirilmeden önce koleksiyon **.colpkg**
olarak dışa aktarılmalı ve dosya iCloud Drive'a, bir bilgisayara veya başka güvenli bir yere
kaydedilmelidir. Dosya daha sonra **İçe aktar** ile geri yüklenebilmektedir.

> **Web sürümünde:** Tarayıcının site verilerinin silinmesi koleksiyonu ve yedekleri de
> silmektedir.
> Önemli bir değişiklikten önce koleksiyon dışa aktarılıp indirilmelidir.

## İlgili konular

- [İçe ve dışa aktarma](14-import-export.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Ayarlar](16-settings.md)
- [Sık sorulanlar ve sorun giderme](20-faq.md)

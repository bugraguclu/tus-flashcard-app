---
id: faq
title: Sık sorulanlar ve sorun giderme
summary: Kart gelmiyor, yanlış düğmeye bastım, telefon değiştiriyorum, Anki destesi açılmıyor gibi sık sorunların çözümleri.
order: 20
web_path: /yardim/sss
app_help: help?article=faq
app_screens:
  - "Yardım merkezi — app/help.tsx (yeni)"
  - "Hata ekranı — app/_layout.tsx (Beklenmeyen Bir Hata Oluştu)"
  - "Destek sayfası — docs/support.html (web sitesi)"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Sık sorulanlar ve sorun giderme

Bu sayfada en sık karşılaşılan sorular ve çözümleri yer almaktadır. Burada yanıtı bulunmayan
sorunlar için sayfanın sonundaki [Destek](#contact-support) bölümü kullanılmalıdır.

<a id="studying"></a>
## Çalışma

<a id="no-cards-today"></a>
### Desteye dokunulduğunda kart gelmemesi ve "Bugünlük bitti" ekranı

Bu ekran, o destede bugün çalışılacak kart kalmadığını göstermektedir. Olası nedenler şunlardır:

- Destede yeni kart ve bugün vadesi gelen tekrar bulunmamaktadır. Deste listesindeki sayıların
  sıfır olması bu durumu gösterir.
- Tekrar kartları için günlük sınıra ulaşılmıştır. Sınır **Deste seçenekleri › Günlük limitler**
  bölümünden değiştirilebilir. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).
- Kartlar askıya alınmış veya bugün için gömülmüş olabilir. Bu kartlar **Kartlarım** ekranında
  bulunup geri açılabilmektedir. Bkz. [Kartlarım ve arama](10-browser-and-search.md).

Çalışmaya yine de devam edilmesi için deste satırının **•••** menüsünden bir **Özel çalışma**
oturumu açılabilir. Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

<a id="new-card-limit"></a>
### Günde kaç yeni kart çalışılmalıdır?

TusAnkim yeni kartlara günlük sınır koymamakta, sayıyı kullanıcıya bırakmaktadır. Her yeni kart
sonraki günlerde tekrar olarak geri döndüğü için bugün açılan yeni kartlar önümüzdeki haftaların
tekrar yükünü belirler. Birkaç gün boyunca aynı sayıda yeni kart çalışılıp tekrar yükü izlendikten
sonra sayı artırılabilir veya azaltılabilir. [İstatistikler](12-statistics.md#future-due)
ekranındaki **Gelecek vadeler** grafiği tekrar yükünü göstermektedir.

<a id="midnight"></a>
### Gece yarısı geçtiği hâlde kartların "bugün" sayılması

Uygulamada gün gece yarısı değil, **Sonraki günün başlangıcı** saatinde (varsayılan 04:00)
değişmektedir. Saat **Ayarlar › İnceleme** bölümünden değiştirilir. Bkz.
[Temel kavramlar](02-key-concepts.md#study-day).

<a id="card-came-back-soon"></a>
### Cevaplanan kartın birkaç dakika sonra yeniden gelmesi

Öğrenme aşamasındaki kartlar dakikalarla ölçülen kısa adımlarla tekrar edilmektedir. Başka kart
kalmadığında uygulama, kısa süre içinde vadesi gelecek bir öğrenme kartını beklemeden
gösterebilir (önceden öğrenme sınırı, varsayılan 20 dakika). Bu davranış beklenen bir durumdur.
Bkz. [Çalışma ekranı](05-studying.md).

<a id="wrong-button"></a>
### Yanlış cevap düğmesine basılması

Çalışma ekranının üst çubuğundaki geri alma düğmesi (kıvrık ok) son cevabı geri almakta ve kartı
yeniden göstermektedir. Düğmeye birden çok kez dokunulduğunda daha önceki işlemler de geri
alınır. Bkz. [Çalışma ekranı](05-studying.md).

<a id="leech-card"></a>
### Sürekli unutulan kart

Kart defalarca unutulduğunda uygulama kartı **Sürekli Unutulan Kart** olarak işaretlemektedir.
Böyle bir kartın düzenleyicide daha kısa parçalara bölünmesi ya da karta bir örnek veya resim
eklenmesi bir çözüm yoludur. Düzenleyici çalışma ekranından açılır. Bkz.
[Kart ekleme ve düzenleme](08-adding-and-editing.md) ve
[Deste seçenekleri](06-deck-options.md#lapses).

<a id="reminder-not-working"></a>
### Günlük hatırlatmanın gelmemesi

1. **Ayarlar › Bildirimler** bölümünde **Bildirimler** anahtarının açık olduğu kontrol edilir.
2. **Hatırlatma saati** ve **Şu durumda bildir** seçeneği kontrol edilir. O saatte çalışılacak
   kart yoksa hatırlatma gelmeyebilir.
3. iPhone'un **Ayarlar › Bildirimler › TusAnkim** bölümünde bildirimlere izin verildiği kontrol
   edilir. **Bildirim izni gerekli** uyarısı sorunun bu izin olduğunu göstermektedir.

Bkz. [Ayarlar](16-settings.md#notifications).

> **Web sürümünde:** Hatırlatma tarayıcı bildirimiyle gelir; tarayıcının bu site için
> bildirimlere izin vermesi ve sekmenin açık kalması gerekir.

<a id="cards"></a>
## Kartlar ve görünüm

<a id="five-option-questions"></a>
### 5 şıklı soru yazılabilir mi?

Evet. Not ekle ekranının en üstündeki **Tür** anahtarından **Çoktan seçmeli** seçildiğinde soru
kökü, A–E şıkları, doğru şık ve isteğe bağlı açıklama yazılmaktadır; **Temel** seçildiğinde ise
klasik kart yazılmaktadır. İki tipteki kartlar aynı destede birlikte çalışılabilmektedir. Hazır
TUS kartları klasik kart biçimindedir; 5 şıklı sorular kullanıcının kendi yazdığı notlardır. Bkz.
[5 şıklı soru](08-adding-and-editing.md#multiple-choice).

<a id="images-missing"></a>
### İçe aktarılan destede resim veya seslerin görünmemesi

Paket medya olmadan dışa aktarılmış olabilir. Bu durumda paket, hazırlandığı uygulamada medyayı
dahil etme seçeneği açılarak yeniden dışa aktarılmalı ve yeniden içe aktarılmalıdır; kartlar bu
işlemde çoğalmaz. Eksik dosyalar **Yedekler** ekranındaki **Medyayı denetle** düğmesiyle
görülebilmektedir. Bkz. [İçe ve dışa aktarma](14-import-export.md) ve
[Yedekler ve bakım](15-backups-and-maintenance.md#check-media).

<a id="card-looks-plain"></a>
### Paylaşılan bir destenin kartları sade görünüyor

Bazı paylaşılan destelerin şablonlarında JavaScript kodu bulunmaktadır. TusAnkim güvenlik
nedeniyle bu kodu çalıştırmadığı için kart sade hâlde görünebilmektedir. Ayrıca `[latex]` görüntü
formülleri gösterilmemektedir. Bkz. [Anki ile birlikte kullanma](19-using-with-anki.md#differences).

<a id="text-size"></a>
### Kart yazılarının çok küçük veya çok büyük olması

**Ayarlar › Erişilebilirlik › Kart** bölümündeki **Kart yakınlaştırma** kart metnini, **Görsel
yakınlaştırma** ise resimleri büyütüp küçültmektedir. Bkz. [Ayarlar](16-settings.md#accessibility).

<a id="find-a-card"></a>
### Bir kartın bulunamaması

Alt çubuktan açılan **Kartlarım** ekranında arama kutusuna kartın içinden bir kelime yazılır.
Sonuçlar deste, etiket veya bayrağa göre de daraltılabilir. Bkz.
[Kartlarım ve arama](10-browser-and-search.md).

<a id="data"></a>
## Veriler

<a id="new-phone"></a>
### Telefon değiştirirken kartlar nasıl taşınır?

Hesap eşitlemesi açıksa yeni telefonda aynı hesapla giriş yapılıp eşitleme açıldığında kartlar,
notlardaki fotoğraf ve sesler, çalışma geçmişi ve TUS Kartları paketindeki ilerleme hesapla
gelmektedir. Eski telefon silinmeden önce **Hesap** ekranındaki **Durum** ile **Fotoğraf ve
sesler** satırlarında **Eşitlendi** yazdığı görülmelidir. Eşitleme kullanılmıyorsa şu adımlar izlenir:

1. Eski telefonda **Desteler › ••• › Dışa aktar** ekranı açılır ve bütün desteler seçiliyken **Anki Koleksiyon
   Paketi (.colpkg)** biçimiyle, **Medyayı dahil et** açık olarak dışa aktarma yapılır.
2. Dosya AirDrop, iCloud Drive veya bilgisayar üzerinden yeni telefona aktarılır.
3. Yeni telefonda TusAnkim kurulur ve dosya **Desteler › ••• › İçe aktar** ile açılır.

Koleksiyon paketi yeni telefondaki mevcut kartların yerine geçmektedir; yeni bir kurulumda bu
durum sorun oluşturmamaktadır. **TUS Kartları** paketi bu dosyaya girmemektedir; paket yeni telefonda
**Desteler › TUS Kartları** ekranındaki ana düğmeyle yeniden kurulmakta ve paket kartları yeni kart olarak başlamaktadır. Bkz.
[İçe ve dışa aktarma](14-import-export.md#move-to-new-device) ve
[TUS Kartları paketi](17-tus-card-pack.md#new-device).

<a id="sync"></a>
### Kartlar iPhone ile bilgisayar arasında eşitlenmekte midir?

Varsayılan olarak hayır; TusAnkim bütün verileri cihazda tutmaktadır. Hesap sunucusu tanımlanmış
derlemelerde **Hesap** ekranında **Eşitlemeyi aç** seçildiğinde kartlar ve çalışma geçmişi iPhone
ile web arasında eşitlenmektedir; ayrıntılar [Veriler nerede durur?](01-welcome.md#your-data)
bölümündedir. Eşitleme açık değilse kartlar başka bir cihaza veya Anki'ye dosyayla taşınmaktadır. Bkz.
[Anki ile birlikte kullanma](19-using-with-anki.md#using-both).

<a id="sync-media"></a>
### Fotoğraf ve sesler eşitlenmekte midir?

Eşitleme açıkken notlara eklenen veya bir desteyle içe aktarılan fotoğraf ve sesler de cihazlar
arasında eşitlenmektedir. Dosyalar notlardan sonra gelebildiği için bir görsel diğer cihazda kısa
bir süre eksik görünebilmekte, indiğinde kartta kendiliğinden belirmektedir. Kullanılan alan ve
hesabın sınırı **Hesap** ekranındaki **Fotoğraf ve sesler** satırında yer almaktadır.

Tek dosya sınırını aşan veya hesapta yer kalmadığı için gönderilemeyen dosyalar aynı ekranda
bildirilmekte ve yalnızca bulundukları cihazda kalmaktadır; notlar bu durumda da eşitlenmektedir.
İki cihazda aynı adı taşıyan farklı iki dosya varsa ikisi de korunmakta, birinin adına kısa bir ek
gelmektedir. Hiçbir notun kullanmadığı dosya sunucudan 30 gün sonra silinmektedir.

<a id="sync-large-note"></a>
### Bir not neden "Eşitlenmeyen büyük notlar" bölümünde görünmektedir?

Bir not en fazla 2 MB olarak eşitlenebilmektedir. Bu sınır çoğunlukla, bir görsel dosya olarak
eklenmek yerine metnin içine yapıştırıldığında aşılmaktadır. Not yalnızca bulunduğu cihazda kalmakta,
diğer bütün kartlar eşitlenmeye devam etmektedir. Satıra dokunulduğunda not düzenleyicide
açılmaktadır; görsel silinip fotoğraf düğmesiyle yeniden eklendiğinde not kendiliğinden
eşitlenmektedir.

<a id="delete-app"></a>
### Uygulama silindiğinde ne olur?

Uygulamanın silinmesi cihazdaki bütün verilerini de siler: kartlar, tekrar geçmişi, ayarlar ve
uygulamanın kendi yedekleri. Silmeden önce koleksiyonun **⋮ › Dışa aktar** ile bir `.colpkg`
dosyası olarak **Dosyalar** uygulamasına veya bir bilgisayara kaydedilmesi gerekmektedir.

<a id="undo-import"></a>
### Yanlış bir dosya içe aktarıldığında geri dönülebilir mi?

Evet. Paketli her içe aktarmadan önce uygulama otomatik bir güvenlik yedeği almaktadır.
**⋮ › Yedekten geri yükle** ile içe aktarmadan hemen önceki yedek seçilir. Bkz.
[Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="reset-progress"></a>
### "Koleksiyonu sıfırla" ne yapar?

**Ayarlar › Veri yönetimi › Bakım › Koleksiyonu sıfırla**, tek tek kartları değil, koleksiyonun
tamamını silmektedir: desteler, kartlar, tekrar geçmişi, Kronometre kayıtları ve uygulama
ayarları. Uygulama ilk kurulduğu gibi açılır. İşlemden önce geri yüklenebilir bir güvenlik yedeği
alınır. Yalnızca bazı kartları baştan almak için **Kartlarım** ekranında kartlar seçilip
**Kartları sıfırla…** komutu kullanılmalıdır. Bkz.
[Yedekler ve bakım](15-backups-and-maintenance.md#reset-progress).

<a id="turkish-characters"></a>
### İçe aktarılan metin dosyasında Türkçe harflerin bozuk görünmesi

Dosya UTF-8 dışında bir kodlamayla kaydedilmiştir. Dosya Excel'de veya bir metin düzenleyicide
"CSV UTF-8" ya da "UTF-8" olarak yeniden kaydedilmeli ve yeniden içe aktarılmalıdır. Bkz.
[İçe ve dışa aktarma](14-import-export.md#import-text).

<a id="tus-pack"></a>
## TUS Kartları paketi

<a id="is-it-free"></a>
### TUS Kartları paketi ücretli mi?

Evet. Paket, Çalışma Kartları planına (tek seferlik 2.000 TL) dahildir. Paket, deste listesindeki
**TUS Kartları** satırına dokunulup ana düğme seçilerek kurulur. Planlar web sitesindeki Fiyatlar sayfasında yer almaktadır. Bkz.
[TUS Kartları paketi](17-tus-card-pack.md).

<a id="pack-content"></a>
### Paketteki bir kartta hata bulunması

Kart cihazdaki kopyada düzenlenebilmektedir. Hata [Destek](#contact-support) bölümündeki yolla
bildirilir; bildirimde kartın destesinin ve ön yüzünün yazılması incelemeyi kolaylaştırır.
Kartlar eğitim amaçlıdır; klinik kararlar için güncel kaynaklara başvurulmalıdır.

<a id="problems"></a>
## Uygulama sorunları

<a id="error-screen"></a>
### "Beklenmeyen Bir Hata Oluştu" ekranı

1. **Tekrar dene**'ye dokunulur; çoğu durumda bu yeterlidir.
2. Sorun sürerse **Ana Ekrana Dön** ile deste listesine dönülür.
3. Sorun yine sürerse uygulama tamamen kapatılıp yeniden açılır.

Hata bildirilirken **Teknik detayları göster** ile açılan metin destek mesajına eklenmelidir. Aynı
bilgi daha sonra **Ayarlar › Veri yönetimi › Bakım › Hata kayıtları** ekranından da
paylaşılabilmektedir ([Hata kayıtları](15-backups-and-maintenance.md#error-log)). Bu ekran verileri
etkilemez.

Uygulama açılırken bu başlıkla yalnızca **Tekrar dene** ve **Hata Bilgisini Kopyala** düğmeleri
görünüyorsa uygulama başlatılamamıştır ve veriler silinmez; **Tekrar dene** başlatmayı yeniden
çalıştırır, **Hata Bilgisini Kopyala** ise destek mesajına eklenecek metni panoya alır. Açılışta
**Başlatma uzun sürüyor** yazıyorsa büyük bir koleksiyon hazırlanmaktadır; uygulama kapatılmamalıdır
ve hazır olduğunda kendiliğinden açılır. **Beklemeye devam et** yalnızca beklemeyi uzatır, ikinci
bir başlatma çalıştırmaz.

<a id="app-slow"></a>
### Uygulamanın yavaşlaması veya aramanın beklenmeyen sonuçlar vermesi

1. Koleksiyon **Ayarlar › Veri yönetimi › Bakım › Veritabanını kontrol et** ile denetlenir. Bu
   komut hiçbir şeyi değiştirmez, yalnızca sorun olup olmadığını bildirir.
2. Sorun bulunursa veya arama hâlâ beklenmeyen sonuçlar veriyorsa **Onar ve optimize et**
   çalıştırılır. Komut önce denetim yapar ve onay ister; ardından güvenlik yedeği alır, bozuk
   kayıtları onarır ve arama dizinini yeniler.

Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md#check-database).

<a id="contact-support"></a>
## Destek

Burada yer almayan sorunlar web sitesindeki **Destek** sayfasından bildirilir. Mesajda şu
bilgilerin bulunması incelemeyi kolaylaştırmaktadır:

- iPhone modeli ve iOS sürümü (veya web sürümünde tarayıcı adı),
- **Ayarlar › Hakkında** bölümünde "Sürüm" olarak görünen uygulama sürümü,
- sorunun adımları ve varsa hata ekranındaki teknik ayrıntılar.

Kartların veya yedek dosyalarının gönderilmesi gerekmez; gerekirse ayrıca istenir.

## İlgili konular

- [Hızlı başlangıç](03-quick-start.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
- [Sözlük](21-glossary.md)

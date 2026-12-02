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
### Desteye dokundum ama kart gelmiyor, hemen "Bugünlük bitti" çıkıyor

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
### Günde kaç yeni kart çalışmalıyım?

TusAnkim yeni kartlara günlük sınır koymamakta, sayıyı kullanıcıya bırakmaktadır. Her yeni kart
sonraki günlerde tekrar olarak geri döndüğü için bugün açılan yeni kartlar önümüzdeki haftaların
tekrar yükünü belirler. Birkaç gün boyunca aynı sayıda yeni kart çalışılıp tekrar yükü izlendikten
sonra sayı artırılabilir veya azaltılabilir. [İstatistikler](12-statistics.md#future-due)
ekranındaki **Gelecek vadeler** grafiği tekrar yükünü göstermektedir.

<a id="midnight"></a>
### Gece yarısını geçtim ama kartlarım hâlâ "bugün" sayılıyor

Uygulamada gün gece yarısı değil, **Sonraki günün başlangıcı** saatinde (varsayılan 04:00)
değişmektedir. Saat **Ayarlar › İnceleme** bölümünden değiştirilir. Bkz.
[Temel kavramlar](02-key-concepts.md#study-day).

<a id="card-came-back-soon"></a>
### Az önce cevapladığım kart birkaç dakika sonra yeniden geldi

Öğrenme aşamasındaki kartlar dakikalarla ölçülen kısa adımlarla tekrar edilmektedir. Başka kart
kalmadığında uygulama, kısa süre içinde vadesi gelecek bir öğrenme kartını beklemeden
gösterebilir (önceden öğrenme sınırı, varsayılan 20 dakika). Bu davranış beklenen bir durumdur.
Bkz. [Çalışma ekranı](05-studying.md).

<a id="wrong-button"></a>
### Yanlış düğmeye bastım

Çalışma ekranının üst çubuğundaki geri alma düğmesi (kıvrık ok) son cevabı geri almakta ve kartı
yeniden göstermektedir. Düğmeye birden çok kez dokunulduğunda daha önceki işlemler de geri
alınır. Bkz. [Çalışma ekranı](05-studying.md).

<a id="leech-card"></a>
### Bir kartı sürekli unutuyorum

Kart defalarca unutulduğunda uygulama kartı **Sürekli Unutulan Kart** olarak işaretlemektedir.
Böyle bir kartın düzenleyicide daha kısa parçalara bölünmesi ya da karta bir örnek veya resim
eklenmesi bir çözüm yoludur. Düzenleyici çalışma ekranından açılır. Bkz.
[Kart ekleme ve düzenleme](08-adding-and-editing.md) ve
[Deste seçenekleri](06-deck-options.md#lapses).

<a id="reminder-not-working"></a>
### Günlük hatırlatma gelmiyor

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

<a id="images-missing"></a>
### İçe aktardığım destede resimler veya sesler görünmüyor

Paket medya olmadan dışa aktarılmış olabilir. Bu durumda paket, hazırlandığı uygulamada medyayı
dahil etme seçeneği açılarak yeniden dışa aktarılmalı ve yeniden içe aktarılmalıdır; kartlar bu
işlemde çoğalmaz. Eksik dosyalar **Yedekler** ekranındaki **Medyayı denetle** düğmesiyle
görülebilmektedir. Bkz. [İçe ve dışa aktarma](14-import-export.md) ve
[Yedekler ve bakım](15-backups-and-maintenance.md#check-media).

<a id="card-looks-plain"></a>
### Paylaşılan bir destenin kartları Anki'deki gibi görünmüyor

Bazı paylaşılan destelerin şablonlarında JavaScript kodu bulunmaktadır. TusAnkim güvenlik
nedeniyle bu kodu çalıştırmadığı için kart sade hâlde görünebilir. Ayrıca `[latex]` görüntü
formülleri gösterilmez. Bkz. [Anki ile birlikte kullanma](19-using-with-anki.md#differences).

<a id="text-size"></a>
### Kart yazıları çok küçük veya çok büyük

**Ayarlar › Erişilebilirlik › Kart** bölümündeki **Kart yakınlaştırma** kart metnini, **Görsel
yakınlaştırma** ise resimleri büyütüp küçültmektedir. Bkz. [Ayarlar](16-settings.md#accessibility).

<a id="find-a-card"></a>
### Bir kartı bulamıyorum

Alt çubuktan açılan **Kartlarım** ekranında arama kutusuna kartın içinden bir kelime yazılır.
Sonuçlar deste, etiket veya bayrağa göre de daraltılabilir. Bkz.
[Kartlarım ve arama](10-browser-and-search.md).

<a id="data"></a>
## Veriler

<a id="new-phone"></a>
### Telefon değiştiriyorum; kartlarımı nasıl taşırım?

1. Eski telefonda **⋮ › Dışa aktar** ekranı açılır ve bütün desteler seçiliyken **Anki Koleksiyon
   Paketi (.colpkg)** biçimiyle, **Medyayı dahil et** açık olarak dışa aktarma yapılır.
2. Dosya AirDrop, iCloud Drive veya bilgisayar üzerinden yeni telefona aktarılır.
3. Yeni telefonda TusAnkim kurulur ve dosya **⋮ › İçe aktar** ile açılır.

Koleksiyon paketi yeni telefondaki mevcut kartların yerine geçmektedir; yeni bir kurulumda bu
durum sorun oluşturmaz. **TUS Kartları** paketi bu dosyaya girmez; paket yeni telefonda **Kartları
ücretsiz aç** ile yeniden kurulur ve paket kartları yeni kart olarak başlar. Bkz.
[İçe ve dışa aktarma](14-import-export.md#move-to-new-device) ve
[TUS Kartları paketi](17-tus-card-pack.md#new-device).

<a id="sync"></a>
### Kartlarım iPhone ile bilgisayarım arasında eşitleniyor mu?

Varsayılan olarak hayır; TusAnkim bütün verileri cihazda tutmaktadır. Hesap sunucusu tanımlanmış
derlemelerde **Hesap** ekranında **Eşitlemeyi aç** seçildiğinde kartlar ve çalışma geçmişi iPhone
ile web arasında eşitlenmektedir; ayrıntılar [Veriler nerede durur?](01-welcome.md#your-data)
bölümündedir. Eşitleme açık değilse kartlar başka bir cihaza veya Anki'ye dosyayla taşınmaktadır. Bkz.
[Anki ile birlikte kullanma](19-using-with-anki.md#using-both).

<a id="delete-app"></a>
### Uygulamayı silersem ne olur?

Uygulamanın silinmesi cihazdaki bütün verilerini de siler: kartlar, tekrar geçmişi, ayarlar ve
uygulamanın kendi yedekleri. Silmeden önce koleksiyonun **⋮ › Dışa aktar** ile bir `.colpkg`
dosyası olarak **Dosyalar** uygulamasına veya bir bilgisayara kaydedilmesi gerekmektedir.

<a id="undo-import"></a>
### Yanlış bir dosyayı içe aktardım; geri dönebilir miyim?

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
### İçe aktardığım metin dosyasında Türkçe harfler bozuk

Dosya UTF-8 dışında bir kodlamayla kaydedilmiştir. Dosya Excel'de veya bir metin düzenleyicide
"CSV UTF-8" ya da "UTF-8" olarak yeniden kaydedilmeli ve yeniden içe aktarılmalıdır. Bkz.
[İçe ve dışa aktarma](14-import-export.md#import-text).

<a id="tus-pack"></a>
## TUS Kartları paketi

<a id="is-it-free"></a>
### TUS Kartları paketi ücretli mi?

Hayır. Paket bu sürümde ücretsizdir ve hesap veya ödeme gerektirmez. Paket, deste listesindeki
**TUS Kartları** satırına dokunulup **Kartları ücretsiz aç** seçilerek kurulur. Bkz.
[TUS Kartları paketi](17-tus-card-pack.md).

<a id="pack-content"></a>
### Paketteki bir kartta hata buldum

Kart cihazdaki kopyada düzenlenebilmektedir. Hata [Destek](#contact-support) bölümündeki yolla
bildirilir; bildirimde kartın destesinin ve ön yüzünün yazılması incelemeyi kolaylaştırır.
Kartlar eğitim amaçlıdır; klinik kararlar için güncel kaynaklara başvurulmalıdır.

<a id="problems"></a>
## Uygulama sorunları

<a id="error-screen"></a>
### "Beklenmeyen Bir Hata Oluştu" ekranı çıktı

1. **Tekrar dene**'ye dokunulur; çoğu durumda bu yeterlidir.
2. Sorun sürerse **Ana Ekrana Dön** ile deste listesine dönülür.
3. Sorun yine sürerse uygulama tamamen kapatılıp yeniden açılır.

Hata bildirilirken **Teknik detayları göster** ile açılan metin destek mesajına eklenmelidir. Bu
ekran verileri etkilemez.

Uygulama açılırken bu başlıkla yalnızca **Tekrar dene** düğmesi görünüyorsa uygulama
başlatılamamıştır ve veriler silinmez; **Tekrar dene** başlatmayı yeniden çalıştırır. Açılışta
**Başlatma uzun sürüyor** yazıyorsa büyük bir koleksiyon hazırlanmaktadır; uygulama kapatılmamalıdır
ve hazır olduğunda kendiliğinden açılır. **Beklemeye devam et** yalnızca beklemeyi uzatır, ikinci
bir başlatma çalıştırmaz.

<a id="app-slow"></a>
### Uygulama yavaşladı veya arama tuhaf sonuçlar veriyor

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

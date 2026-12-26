---
id: settings
title: Ayarlar
summary: Dil ve tema, çalışma ekranının görünümü, günün başlangıcı, hatırlatmalar, dokunma ve klavye kontrolleri, erişilebilirlik.
order: 16
web_path: /yardim/ayarlar
app_help: help?article=settings
app_screens:
  - "Ayarlar — app/settings.tsx"
  - "Ayarlar › Kontroller › Klavye — components/settings/KeyboardSettingsSection.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Ayarlar

**Ayarlar**, uygulamanın görünümünü ve çalışma ekranının davranışını belirlemektedir. Günlük
limitler, öğrenme adımları ve zamanlayıcı gibi deste kuralları ise
[Deste seçenekleri](06-deck-options.md) ekranında yer alır.

<a id="open-settings"></a>
## Ayarları açma

- **Desteler** ekranının altındaki **Ayarlar** düğmesi Ayarlar'ı açar.
- Çalışma sırasında gösterilecek kart kalmadığında (**Şimdilik hepsi bu kadar!**) çıkan **Bekleme
  ayarları** düğmesi de Ayarlar'ı açmaktadır.

Ayarlar sekiz kategoriden oluşmaktadır. Bir kategoriye dokunulduğunda sayfası açılır; sol üstteki
geri oku kategori listesine döndürür.

| Kategori | İçinde ne var? |
| --- | --- |
| **Genel** | Dil, tema, kart ekleme tercihleri |
| **Yeni çalışma ekranı** | Çalışma ekranının görünümü, araç çubuğu, cevap düğmeleri |
| **İnceleme** | Günün başlangıcı, önceden öğrenme, zaman kutusu, ses |
| **Bildirimler** | Günlük çalışma hatırlatması |
| **Kontroller** | Dokunma bölgeleri, kaydırma hareketleri, Araçlar düğmesi, klavye |
| **Erişilebilirlik** | Yakınlaştırma, düğme boyutu, dokunma süreleri |
| **Veri yönetimi** | Yedekler, içe ve dışa aktarma, bakım |
| **Hakkında** | Sürüm, yardım, gizlilik politikası, destek |

> **Web sürümünde:** Geniş bir pencerede, çalışma ekranının yanındaki kenar çubuğunda da
> **Ayarlar** düğmesi bulunur.

<a id="search-settings"></a>
## Ayar arama

Kategori listesinin üstündeki **Ara…** kutusu kategori adlarında, kategorilerin altındaki
başlıklarda ve sayfalardaki ayarların adlarında arama yapmaktadır. Bir ayarın adı yazıldığında (ör.
"zaman kutusu" veya "ses hızı") ayarın bulunduğu kategori listelenir ve altında eşleşen ayarın adı
yazar. Sonuca dokunulduğunda sayfa doğrudan o ayarda açılmakta ve satır kısa bir süre
vurgulanmaktadır. Büyük/küçük harf ve Türkçe harfler fark etmez: "ice aktar" **İçe ve dışa aktar**'ı bulur.
Yazılan her kelimenin bir kelimenin başıyla eşleşmesi gerekmektedir; bu nedenle "art" yazmak
"kart"ı bulmaz.

<a id="saving"></a>
## Değişiklikleri kaydetme

Ayarlar'da yapılan değişiklik hemen önizlenir; tema veya dil değiştirildiğinde ekran anında
değişmektedir. Ancak değişiklik **Kaydet**'e dokunulana kadar saklanmaz.

1. Ayarlar değiştirilir.
2. Sağ üstteki **Kaydet** düğmesine dokunulur. Düğme kısa bir süre **✓ Kaydedildi** olarak
   görünür.

Kaydetmeden çıkılmak istendiğinde **Kaydedilmemiş değişiklikler** sorusu gelmektedir. **Tamam**
değişiklikleri atarak çıkar, **İptal** sayfada kalır.

- iPhone'da ekranın sol kenarından geri kaydırmak Ayarlar'ı tamamen kapatmaktadır; kaydedilmemiş
  değişiklik varsa ekran yerine dönmekte ve önce soru sormaktadır. Bir kategoriden listeye dönmek için sol
  üstteki geri oku kullanılmalıdır.
- **Varsayılan ayarlara dön** ve **Veri yönetimi** komutları **Kaydet** beklememekte, onaylandıkları
  anda çalışmaktadır.
- **Bildirimler** anahtarı açıldığında izin sorusu hemen gelmekte, seçim yine **Kaydet** ile
  saklanmaktadır.
- Ayarlar cihazdaki koleksiyonla birlikte saklanmakta ve yedeklere girmektedir. Bir yedek geri
  yüklendiğinde ayarlar da o yedekteki hâline dönmektedir. Yedek Ayarlar'dan açılan **Yedekler**
  ekranında geri yüklendiyse (ya da bir koleksiyon paketi içe aktarıldıysa) Ayarlar'a dönüldüğünde
  sayfa geri gelen ayarları göstermektedir. Bu durumda yalnızca henüz kaydedilmemiş değişiklikler
  korunmakta, **Kaydet** geri yüklenen ayarların üzerine eski değerleri yazmamaktadır.

<a id="general"></a>
## Genel

<a id="language"></a>
### Dil

Seçenekler **Sistem**, **Türkçe** ve **English**'tir. **Sistem** seçiliyken iPhone'un dili Türkçe
ise uygulama Türkçe, başka bir dil ise İngilizce görünmektedir. Uygulama ilk açılışta Türkçe
başlar. Çalışma hatırlatmalarının dili de bu seçime uyar.

<a id="theme"></a>
### Tema

Seçenekler **Sistem**, **Açık** ve **Koyu**'dur (varsayılan: **Açık**). **Sistem**, iPhone'un
açık/koyu görünüm ayarını izler. Seçilen tema klavyeye, sistem sayfalarına ve üstteki durum
çubuğuna da uygulanmaktadır.

<a id="accent-colour"></a>
### Vurgu rengi

Vurgu rengi düğmelerin, seçili sekmenin, anahtarların ve bağlantıların rengidir. Dokuz hazır
renkten biri (varsayılan: **Turkuaz**) seçilebilir veya **+** ile özel bir renk belirlenebilir.
Özel renk belirlendikten sonra aynı kutuda kalem simgesi görünmekte ve kutuya dokunulduğunda renk
alanı yeniden açılmaktadır. Renk alanında sürükleme sırasında uygulamanın rengi anında değişmektedir.
Renk, açık ve koyu temada okunaklı kalacak şekilde ayarlanmaktadır. Yanıt düğmelerinin, kart
durumlarının ve grafiklerin renkleri anlam taşıdığı için değişmemektedir. Bu ayar cihazda kalmakta,
hesap eşitlemesiyle taşınmamaktadır.

<a id="text-size"></a>
### Yazı boyutu

Kaydırıcı sürüklendiğinde ya da çizgide bir yere dokunulduğunda değer **Küçük**, **Normal**
(varsayılan), **Büyük** veya **Çok büyük** kademesine oturmaktadır. Sürükleme sırasında yalnızca
alttaki örnek değişir; parmak kaldırıldığında tüm uygulama yeni boyuta geçer ve değer **Kaydet**
ile saklanır. Menüler, listeler, düğmeler ve yazı kutuları bu boyutu kullanır; başlıklar ve büyük
sayılar gövde metninden biraz daha az büyür.

Ekranlar bu boyuta göre yerleşmektedir. Desteler'de uzun bir deste adı sayılarla aynı satıra
sığmazsa sayılar adın altına, aynı sütunlara inmekte ve böylece bir kelime ortadan
bölünmemektedir. Kronometre halkası gibi sabit boyutlu çizimlerin içindeki yazılar tasarlandıkları
boyutta kalmaktadır.

Kartların içeriği bu ayardan etkilenmemektedir. Kartlar için **Erişilebilirlik** bölümündeki
[Kart yakınlaştırma](#accessibility) ayarı kullanılmaktadır. iPhone'un kendi metin boyutu (Ayarlar
› Ekran ve Parlaklık › Metin Boyutu) bu kademenin üzerine eklenmektedir.

<a id="editing-preferences"></a>
### Düzenleme ve kart tarayıcısı

| Ayar | Varsayılan | Ne yapar? |
| --- | --- | --- |
| **Yeni kartların destesi** | **Geçerli deste** | Kart ekleme ekranı bir desteden açılmadığında (ör. Desteler'deki **+** düğmesinden) hangi desteyle başlayacağını belirler. **Geçerli deste** en son çalışılan destedir; **Varsayılan**, "Varsayılan" adlı destedir. |
| **Yeni kartların soru tipi** | **Klasik kart** | Kart ekleme ekranının hangi soru tipiyle açılacağını belirler: **Klasik kart** veya [**5 şıklı soru**](08-adding-and-editing.md#multiple-choice). Ekrandaki anahtarla tek dokunuşla değiştirilebilir. Klasik kartta destede en son kullanılan tür hatırlanır. İlk açılışta sorulan soru tipi bu ayara yazılır. |
| **Pano görsellerini PNG olarak yapıştır** | Kapalı | Düzenleyiciye yapıştırılan görseller her zaman karta eklenir; açıkken PNG, kapalıyken JPEG olarak kaydedilir. |
| **Yazarak cevap alanlarını devre dışı bırak** | Kapalı | Cevabın yazılmasını isteyen kartları normal kart gibi gösterir; klavye açılmaz. |
| **Cevabı kartın içine yaz** | Kapalı | Yazma kutusunu kartın şablonundaki yere koyar ve kartın kendi stili uygulanır. Yalnızca bir üstteki ayar kapalıyken görünür. |
| **Yazarak cevap alanına odaklan** | Açık | Yazarak cevap kartı açılınca kutuyu seçer ve klavyeyi açar. |
| **Dosya adlarını göster** | Kapalı | **Kartlarım** listesinde soru ve cevap metninde ses dosyalarının adlarını gösterir. Genel sayfasının altındaki **Kart tarayıcısı** kartındadır. |

Yazarak cevaplama [Çalışma ekranı](05-studying.md) makalesinde anlatılmıştır.

<a id="new-study-screen"></a>
## Yeni çalışma ekranı

Bu sayfa çalışma ekranının görünümünü ayarlamaktadır. En üstteki **Yeni çalışma ekranını kullan**
anahtarı (varsayılan kapalı) yenilenmiş ekranı açmaktadır. Yeni ekranda kalan kart sayılarını, süreyi ve
tahmini bitişi gösteren bir araç çubuğu bulunmaktadır. Cevaptan sonra beliren geri bildirim,
**Tekrar**'da sola, diğer düğmelerde sağa kaymaktadır. Sayfadaki diğer seçenekler, **Araç çubuğu
konumu** dışında, klasik ekranda da geçerlidir.

Sayfanın üstündeki **Önizleme** çalışma ekranının küçük bir örneğidir. Ayarlar değiştirildikçe,
**Kaydet**'e dokunulmadan önce yeni görünümü göstermektedir. Küçük ekranlarda ve büyük yazı
boyutlarında önizleme ayarlarla birlikte kaymaktadır.

| Ayar | Varsayılan | Ne yapar? |
| --- | --- | --- |
| **Çerçeve stili** | **Kart** | **Kart**, kartı çerçeveli bir yüzeyde gösterir; **Yok**, ekranı kenardan kenara kullanır. |
| **Kalan kart sayısını göster** | Açık | Yeni, öğrenme ve tekrar sayılarını gösterir. |
| **Sesli kartlarda oynatma düğmelerini göster** | Açık | Kartın içindeki seslerin yanında oynatma düğmesi gösterir. |
| **Yanıt geri bildirimini göster** | Açık | **Tekrar**'da kırmızı çarpı gösterir; her cevapta hafif titreşim verir. |
| **Ortaya hizala** | Kapalı | Kart içeriğini ekranın dikey ortasına yerleştirir. |
| **Deste başlığını göster** | Açık | Çalışılan destenin adını üstte gösterir. |
| **Kalan süreyi göster** | Kapalı | O anki hıza göre bitişe ne kadar kaldığını tahmin eder. |
| **Araç çubuğunu göster** | Açık | Geri düğmesini, deste seçiciyi, sayaçları ve kart işlemlerini gösterir. Kapalıyken menüler kaydırma hareketleriyle veya **Yüzen Araçlar düğmesi**yle açılır; ikisi de **Kontroller**'de açılabilir. |
| **Araç çubuğu konumu** | **Üst** | Yeni ekranda araç çubuğunu ekranın altına (**Alt**) alır. |
| **Yanıt düğmelerini göster** | Açık | Kapalıyken kartlar dokunma bölgeleri veya kaydırma ile cevaplanır. Kapatmadan önce **Kontroller** bölümünde bunlardan birinin açık olması gerekir. |
| **Sonraki inceleme süresini göster** | Açık | Her düğmenin üstünde kartın ne zaman yeniden geleceğini yazar. |
| **Zor ve Kolay düğmelerini gizle** | Kapalı | Yalnızca **Tekrar** ve **İyi** düğmelerini gösterir. |
| **Çoktan seçmeli kartları otomatik değerlendir** | Kapalı | [5 şıklı sorularda](08-adding-and-editing.md#multiple-choice) dört düğmenin yerine tek bir **Devam** düğmesi gösterir; ilk seçilen şık doğruysa kart **İyi**, yanlışsa ya da şık seçilmediyse **Tekrar** sayılır. |
| **Otomatik ilerleme** | Kapalı | Aşağıdaki bölümde açıklanmıştır. |

<a id="auto-advance"></a>
### Otomatik ilerleme

**Otomatik ilerleme** anahtarı kartların kendiliğinden ilerlemesini sağlamaktadır. Soru ve cevabın
gösterilme süresi (saniye) ile süre dolunca yapılacak işlem her deste için **Deste seçenekleri ›
Otomatik ilerleme** bölümünde ayarlanır. Bu süreler 0 ise (ilk değer) anahtar açık olsa da hiçbir
işlem yapılmaz. Bir menü açıkken, uygulama arka plandayken veya kartın üstüne çizim yapılırken
sayaç beklemektedir. Bkz. [Deste seçenekleri](06-deck-options.md#auto-advance).

<a id="reviewing"></a>
## İnceleme

<a id="next-day-starts"></a>
### Sonraki günün başlangıcı

Uygulamada gün gece yarısı değil, bu saatte değişmektedir (varsayılan **04:00**). Bu saatten önce
çalışılan kartlar bir önceki güne sayılır. Günlük limitler, gömülen kartların geri gelmesi,
istatistiklerdeki "bugün" ve hatırlatmadaki kart sayısı bu saate göre hesaplanmaktadır. Değer
00:00 ile 23:00 arasında seçilir. Gece geç saatte çalışılıyorsa uyku saatinden sonraki bir saat
seçilmelidir.

<a id="learn-ahead"></a>
### Önceden öğrenme sınırı

Öğrenme kartları kısa adımlarla (ör. 10 dakika sonra) yeniden gelmektedir. Çalışılacak başka kart
kalmadığında, adımının bitmesine bu sınırdan az zaman kalan öğrenme kartları beklemeden gösterilmektedir
(varsayılan **20 dk.**, 0–120 arası, 5'er dakika). **0** önceden göstermeyi kapatmakta ve öğrenme
kartları ancak zamanı gelince çıkmaktadır.

Daha uzun bekleyen kartlar varsa çalışma ekranında **Şimdilik hepsi bu kadar** yazısı ve bir geri
sayım görünmektedir. Buradaki **Beklemeden çalış** düğmesi bekleyen öğrenme kartlarını hemen
getirmekte, **Bekleme ayarları** düğmesi ise Ayarlar'ı açmaktadır; ayar **İnceleme** sayfasında
bulunmaktadır.

<a id="timebox"></a>
### Zaman kutusu sınırı

Zaman kutusu çalışmayı dakikalık bloklara bölmektedir (varsayılan **0**, yani kapalı). Değer 25
olduğunda, 25 dakika dolduktan sonra cevaplanan ilk kartta **Zaman kutusu** penceresi açılır ve o
blokta kaç kart çalışıldığını bildirir. **Devam** yeni bir blok başlatır, **Bitir** Desteler'e
döndürür. Süre bloğun başından itibaren saatle ölçülmektedir; başka bir desteye geçmek yeni bir
blok başlatır.

<a id="study-audio"></a>
### Ekran ve ses

| Ayar | Varsayılan | Ne yapar? |
| --- | --- | --- |
| **Ekranı açık tut** | Kapalı | Çalışma ekranı açıkken iPhone ekranı kararmaz. |
| **Sesi otomatik oynat** | Açık | Kart açılınca içindeki ses kendiliğinden çalar. Bir destede otomatik ses, o destenin **Deste seçenekleri › Ses** bölümünden kapatılır. |
| **Ses oynatma hızı** | 1.0x | 0.75x–2.0x. **Varsayılan** ayar grubunu kullanan destelerde ve kendi hızı olmayan destelerde geçerlidir. Bir ayar grubuna özel hız **Deste seçenekleri › Ses** bölümünden verilir. |
| **Yanıtlarken sesi kes** | Açık | Cevap açılınca veya sonraki karta geçilince çalan ses dosyası ve sesli okuma durur. Kapalıyken ses dosyası sonuna kadar çalar; yeni yüzün sesleri ve okuması onun bitmesini bekler. Tekrar çalma ya da çalışmadan çıkma sesi durdurur. |

<a id="notifications"></a>
## Bildirimler
<!-- Uygulamada: Ayarlar › Bildirimler grubunun ? düğmesi (yeni, app/settings.tsx:1236) → bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm -->

TusAnkim, zamanı gelmiş tekrar kartları varsa her gün seçilen saatte bir hatırlatma
göndermektedir. Hatırlatmanın başlığı "Çalışma zamanı", metni "12 tekrar kartı seni bekliyor"
biçimindedir. Bildirime dokunulduğunda Desteler açılmaktadır.

- **Bildirimler:** Hatırlatmayı açmakta veya kapatmaktadır (varsayılan açık).
- **Şu durumda bildir:** **Bekleyen tekrar varsa** (en az bir kart; varsayılan), "10’dan fazla…"
  gibi bir sınır (10, 25, 50, 75, 100, 150, 200 veya 500) ya da **Asla bildirme** seçilebilir.
  Sınır seçeneklerinde sayının aşılması gerekmektedir; "10’dan fazla" en az 11 kart anlamına
  gelmektedir.
- **Hatırlatma saati:** Saat ve dakika ayrı ayrı yazılmaktadır (varsayılan 09:00). Bu alan yalnızca
  bildirimler açıkken görünmektedir.

Hatırlatmalarla ilgili ayrıntılar şunlardır:

- Yalnızca **tekrar** durumundaki kartlar sayılmaktadır. Yeni kartlar ve öğrenme adımındaki
  kartlar hatırlatmaya girmemekte, zamanı gelen tekrar yoksa o gün bildirim gelmemektedir.
- Hatırlatmalar birkaç hafta ileriye planlanmakta ve uygulama her açılıp kapatıldığında yeniden
  hesaplanmaktadır; böylece bildirimdeki sayı son çalışmayı yansıtmaktadır.
- İlk kurulumda iPhone bu hatırlatmaları sessizce, yalnızca Bildirim Merkezi'ne bırakabilmektedir. Afiş
  ve ses için **iPhone Ayarları › Bildirimler › TusAnkim** bölümünden izin verilmelidir. Ses,
  titreşim, kilit ekranında gösterme ve Odak modları da oradan yönetilmektedir; uygulamanın ayrı
  bir titreşim ayarı bulunmamaktadır. Uygulama simgesinde sayı rozeti gösterilmemektedir.
- Bildirim izni kapalıyken **Bildirimler** anahtarı açılırsa uygulama **Ayarları Aç** düğmesiyle
  iPhone Ayarları'na yönlendirmektedir.
- [Kronometre](13-stopwatch-and-calendar.md) blok hatırlatmaları da aynı bildirim iznini
  kullanmaktadır.

> **Web sürümünde:** Hatırlatma yalnızca uygulama bir tarayıcı sekmesinde açıkken gelmektedir
> (sekme arka planda olabilir). Tarayıcı izni **Bildirimler** anahtarı açıldığında istenmektedir; hatırlatma
> gelmiyorsa anahtar kapatılıp yeniden açılmalı ve tarayıcının sorduğu izin verilmelidir. Tarayıcı
> site bildirimlerini desteklemiyorsa **Bildirimler desteklenmiyor** uyarısı çıkmaktadır.

<a id="controls"></a>
## Kontroller
<!-- Uygulamada: Ayarlar › Kontroller › Dokunma ve kaydırma grubunun ? düğmesi (app/settings.tsx:1300) açılan "Dokunma ve kaydırma ayarları" penceresinin "Daha fazla bilgi" bağlantısı (yeni) → bu bölüm -->

Bu sayfa, çalışma ekranında dokunma ve kaydırmanın ne yapacağını belirlemektedir; seçimler
yalnızca çalışma ekranında geçerlidir. **Dokunma ve kaydırma** başlığının yanındaki **?** düğmesi
kısa bir rehber açar.

<a id="tap-zones"></a>
### Dokunma bölgeleri

**9 noktalı dokunma** (varsayılan açık) kart yüzeyini 3×3 bölgeye ayırmaktadır. **Kart tarafı**
seçicisiyle **Soru** ve **Yanıt** tarafları ayrı ayrı ayarlanır; bir bölgeye dokunulur ve listeden
bir işlem seçilir.

- Varsayılan olarak soru tarafında her bölge cevabı göstermektedir. Cevap tarafında sol sütun
  **Tekrar**, sağ sütun **İyi** işlemini yapmakta, orta sütuna işlem atanmamıştır.
- Seçilebilecek işlemler şunlardır: cevabı göstermek, dört cevap düğmesi, son işlemi geri almak,
  not eklemek, notu düzenlemek, işaretlemek, kartı gömmek veya askıya almak, sesi yeniden
  oynatmak, bayrak seçiciyi ve araçları açmak, destelere dönmek.
- Soru görünürken bir cevap işlemi önce cevabı açmaktadır; puan ancak cevap görünürken
  verildiğinden görülmemiş bir cevap yanlışlıkla puanlanmamaktadır.
- Kartın içindeki bağlantılar, yazma kutuları ve ses düğmeleri kendi dokunuşlarını almaya devam
  etmektedir.
- Bölgelerden biri değiştirildiğinde ızgaranın altında **Bölgeleri sıfırla** düğmesi çıkmaktadır.
  Bu düğme her iki tarafı da varsayılan işlemlere döndürür.

<a id="swipes"></a>
### Kaydırma hareketleri

**Kaydırma hareketlerini etkinleştir** (varsayılan kapalı) dört yönün her birine bir işlem
atanmasını sağlamaktadır.

- **Hazır düzenler:** **iPhone için dengeli** sola kaydırmayla araçları açmakta, sağa kaydırmayla
  destelere dönmektedir. **Hızlı yanıt** sola **Tekrar**, sağa **İyi**, yukarı **Kolay**, aşağı
  **Zor** vermektedir. Düzen seçildikten sonra yönler tek tek değiştirilebilir.
- **Yukarı ve aşağı kaydırma, ekranın sol veya sağ kenarından başlatıldığında** çalışmaktadır.
  Kartın ortasındaki dikey kaydırma uzun kartları kaydırmaya devam etmektedir. Sola ve sağa
  kaydırma kartın her yerinde çalışmaktadır.
- **Kaydırma hassasiyeti** (%1–%200, varsayılan %100): Yüksek değer kısa hareketleri de
  algılamakta, düşük değer daha uzun ve belirgin bir kaydırma istemektedir.

**Yanıt düğmelerini göster** kapalıyken dokunma bölgeleri ile kaydırmanın ikisi birden kapatılırsa
cevap düğmeleri kendiliğinden geri gelmektedir; böylece kartları cevaplamanın her zaman bir yolu
kalır. Bölgelerin ve yönlerin işlemleri cevap veren hiçbir bölge veya yön bırakmayacak şekilde
değiştirilirse sayfada **Kartları yanıtlamanın bir yolu kalmadı** uyarısı çıkar ve **Kaydet**,
cevap düğmelerini geri açarak kaydetmeyi önerir. Böyle bir ayar bir yedekten veya eski bir
sürümden gelmişse çalışma ekranı cevap düğmelerini yine de gösterir.

**Ekran kontrolü › Yüzen Araçlar düğmesini göster**, tek elle kullanım için çalışma ekranına sabit
bir **Araçlar** düğmesi eklemektedir. **Düğme konumu** ile sol veya sağ taraf seçilir.

<a id="keyboard"></a>
### Klavye

iPhone'a bağlı bir fiziksel klavyeyle (ör. Bluetooth klavye) çalışırken şu tuşlar
kullanılmaktadır:

| İşlem | Varsayılan tuş |
| --- | --- |
| **Cevabı göster** | Boşluk |
| **Tekrar** / **Zor** / **İyi** / **Kolay** | 1 / 2 / 3 / 4 |
| **Sesi yeniden oynat** | R |
| **Kartı göm** | - |
| **Kartı askıya al** | @ |
| **Notu işaretle** | * |

Bir tuş şu şekilde değiştirilir:

1. Satırdaki **Değiştir**'e dokunulur; kutuda **Bir tuşa basın** yazar.
2. Klavyede yeni tuşa basılır. Vazgeçmek için **İptal**'e dokunulur veya Esc'ye basılır.
3. **Kaydet**'e dokunulur.

Her tuş yalnızca bir işleme atanmalıdır; aynı tuş iki işleme verilirse kısayollar kaydedilirken
varsayılanlarına döner. **Kısayolları sıfırla** düğmesi bütün tuşları ilk hâline getirmektedir.

Değiştirilemeyen tuşlar da bulunmaktadır:

- Esc çalışmadan çıkmaktadır.
- Z veya U son işlemi geri almaktadır (bu harfler başka bir işleme atanmadıysa).
- Boşluk cevabı gösterme tuşuyken Enter da aynı işi yapmaktadır.

Tuşların tam listesi [Çalışma ekranı](05-studying.md#keyboard-shortcuts) makalesinde yer
almaktadır.

> **Web sürümünde:** Ctrl/Cmd+Z son işlemi geri almakta, Ctrl/Cmd+1–7 kartın bayrağını
> değiştirmektedir.

<a id="accessibility"></a>
## Erişilebilirlik

Sayfanın üstündeki **Önizleme**, kart ve görsel yakınlaştırmanın ve cevap düğmelerinin yeni boyutunu
ayar değiştirilirken göstermektedir.

| Ayar | Varsayılan | Ne yapar? |
| --- | --- | --- |
| **Kart yakınlaştırma** | %100 | Kartın tamamını %50–%200 arasında büyütür veya küçültür. |
| **Görsel yakınlaştırma** | %100 | Kartlardaki görselleri ayrıca %50–%200 arasında ölçekler. |
| **Yanıt düğmesi boyutu** | %100 | Cevap düğmelerini %175'e kadar büyütür. |
| **Büyük yanıt düğmelerini iki satırda göster** | Kapalı | Dört düğmeyi iki satıra dizer; büyük düğmelerde parmakla seçimi kolaylaştırır. |
| **Cevabı göster basılı tutma süresi** | 0 ms | 0'dan büyükse **Cevabı göster** düğmesine o süre kadar basılı tutulması gerekir; yanlışlıkla açmayı önler. Dokunma bölgelerini etkilemez. |
| **Çift dokunma aralığı** | 200 ms | Bir cevaptan sonra bu süre içinde gelen ikinci dokunuşu yok sayar (0–1000 ms). |
| **Yazı ölçeği** (Kart tarayıcısı) | %100 | **Kartlarım** listesindeki yazıyı %75–%175 arasında ölçekler. |

Uygulamanın kendi yazıları iPhone'un yazı boyutu ayarını da izlemektedir; VoiceOver düğmelerin
adlarını okur.

<a id="data-management"></a>
## Veri yönetimi

- **Otomatik yedekleme** (varsayılan açık): Koleksiyonda değişiklik olduysa uygulama yaklaşık yarım
  saatte bir yedek alır. **Yedekleri yönet** yedekleri gösterir ve geri yükler. Bkz.
  [Yedekler ve bakım](15-backups-and-maintenance.md#automatic-backups).
- **Verileri dışa aktar** ve **Deste ve verileri içe aktar** tam ekran içe/dışa aktarma ekranlarını
  açmaktadır. Bkz. [İçe ve dışa aktarma](14-import-export.md).
- **Veritabanını kontrol et** hiçbir şeyi değiştirmeden sorun arar; **Onar ve optimize et** önce
  bulduklarını gösterir, onaydan sonra yedek alır ve onarır. Bkz.
  [Veritabanını kontrol etme](15-backups-and-maintenance.md#check-database) ve
  [Onarma](15-backups-and-maintenance.md#repair).
- **Hata kayıtları** uygulamada oluşan hataların cihazda tutulan listesini açar; kayıtlar yalnızca
  **Paylaş** ile gönderilir. Bkz. [Hata kayıtları](15-backups-and-maintenance.md#error-log).
- **Koleksiyonu sıfırla** kartları, desteleri ve çalışma geçmişinin tamamını siler; önce bir
  güvenlik yedeği alır. Bkz. [Koleksiyonu sıfırlama](15-backups-and-maintenance.md#reset-progress).

<a id="about"></a>
## Hakkında

- **Yardım ve kullanım kılavuzu** bu kılavuzu açmaktadır. Kılavuz uygulamayla birlikte gelir ve
  internet gerektirmez.
- **Gizlilik politikası** ve **Destek** tarayıcıda açılır. Destek kaydına kişisel sağlık verisi
  veya parola yazılmamalıdır.
- Grubun açıklamasında uygulamanın sürüm numarası yazar; destek isterken bu numaranın belirtilmesi
  gerekmektedir.

TusAnkim bağımsız bir projedir; Anki paketleriyle çalışmakta, ancak Anki veya Ankitects ile
bağlantılı değildir.

<a id="restore-defaults"></a>
## Varsayılan ayarlara dönme

**Genel** sayfasının en altındaki **↺ Varsayılan ayarlara dön** düğmesi onaydan sonra şu
değişiklikleri yapmaktadır:

- Bütün sayfalardaki ayarlar ilk değerlerine dönmektedir: dil **Türkçe**, tema **Açık**, yazı boyutu
  **Normal**, hatırlatma 09:00, klavye kısayolları varsayılan tuşlar.
- [Deste seçenekleri](06-deck-options.md#presets) değişmemektedir. **Varsayılan** ayar grubunun
  günlük limitleri, öğrenme adımları ve aralık ayarları olduğu gibi kalmakta; FSRS ve günlük
  limitlerin nasıl sayılacağı gibi koleksiyon geneli seçenekler de değişmemektedir. Yalnızca bu
  sayfada da görünen **Sesi otomatik oynat** ve **Ses oynatma hızı** ilk değerlerine (açık, 1.0x)
  dönmektedir.
- Kartlar, desteler ve çalışma geçmişi değişmemektedir.

## İlgili konular

- [Çalışma ekranı](05-studying.md)
- [Deste seçenekleri](06-deck-options.md)
- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Kısayollar ve otomasyon](18-shortcuts-and-automation.md)

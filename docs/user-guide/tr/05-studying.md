---
id: studying
title: Çalışma ekranı
summary: Kart çalışma, cevap düğmeleri, sayılar, geri alma, kart menüsü, yazı tahtası, kısayollar, zaman kutusu ve bitiş ekranı.
order: 5
web_path: /yardim/calisma-ekrani
app_help: help?article=studying
app_screens:
  - "Çalışma ekranı, klasik ve yeni düzen — app/(tabs)/index.tsx"
  - "Durum göstergeleri — components/reviewer/ReviewerStatusItems.tsx"
  - "Kart ve not seçenekleri menüsü (⋮) — components/CardOptionsMenu.tsx"
  - "Bayrak rengi menüsü — components/ReviewerFlagMenu.tsx"
  - "Deste seç penceresi — components/DeckPickerModal.tsx"
  - "Yazı tahtası — components/WhiteboardOverlay.tsx"
  - "Kart görünümü: yazarak cevap, ses, bağlantılar — components/CardWebView.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Çalışma ekranı

Çalışma ekranında kartlar tek tek gösterilmekte, cevap açılmakta ve hatırlama düzeyi
bildirilmektedir. Uygulama her cevaptan sonra kartın yeniden geleceği zamanı hesaplamaktadır.

<a id="open-study"></a>
## Çalışmaya başlama
<!-- Uygulamada: Çalışma ekranı › ⋮ menüsü › "Çalışma ekranı hakkında" (yeni) bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu makale -->

- **Desteler** listesinde destenin adına dokunulduğunda çalışma doğrudan o destede başlamaktadır.
  Bir üst deste seçildiğinde alt destelerinin kartları da gelmektedir.
- Destenin **•••** menüsündeki **Genel bakış** ekranında bulunan **Şimdi çalış** da aynı ekranı
  açmaktadır.
- Deste menüsündeki **Kısayol oluştur** ile hazırlanan kısayol desteyi doğrudan açmaktadır.
  Bkz. [Kısayollar ve otomasyon](18-shortcuts-and-automation.md).

Çalışmadan çıkmak için sol üstteki **‹** düğmesine dokunulur veya ekranın sol kenarından sağa
kaydırılır. Çalışma hangi ekrandan başlatılmış olursa olsun iki yol da **Desteler** listesine
dönmektedir.

> **Web sürümünde:** Pencere en az 768 piksel genişse çalışma ekranının solunda bir kenar çubuğu
> görünmekte ve dersler, konular ve desteler arasında buradan geçilebilmektedir. iPhone'da bu
> çubuk bulunmamaktadır.

<a id="change-deck"></a>
### Başka desteye geçme

Üst çubukta destenin adına (▾ işaretli alan) dokunulduğunda **Deste seç** penceresi açılmaktadır.

- Bir desteye dokunulduğunda çalışma o desteyle sürmekte; ekran kapanmamakta, yalnızca kartlar
  değişmektedir.
- **Tüm desteler** bütün desteleri birlikte çalıştırmakta ve başlıkta **Bugünün kartları**
  yazmaktadır.
- **Ayarlar › Yeni çalışma ekranı › Deste başlığını göster** kapalıysa klasik düzenin başlığında
  deste adı yerine **Deste seç** yazmakta ve dokunulduğunda aynı pencere açılmaktadır.
- 🔍 ile desteler süzülebilmekte, **＋** ile yeni bir deste oluşturulabilmektedir; yeni deste
  hemen seçilmektedir.

Deste değiştirildiğinde ekrandaki kart, geri alma geçmişi ve yazı tahtasındaki çizim
sıfırlanmaktadır.

<a id="screen-layouts"></a>
## Klasik ve yeni çalışma ekranı

Ekran yukarıdan aşağıya dört parçadan oluşmaktadır:

1. Üst çubuk: **‹**, deste adı, durum göstergeleri, **↶** geri al, **⚑** bayrak, **⚙** deste
   ayarları ve **⋮** kart menüsü.
2. Kartın dersi ve konusu.
3. Kartın kendisi.
4. En altta **Cevabı göster** ile cevap düğmeleri.

İki düzen bulunmaktadır. **Klasik** düzen varsayılandır; yeni düzen
**Ayarlar › Yeni çalışma ekranı › Yeni çalışma ekranını kullan** ile açılmaktadır. Kartlar, düğmeler
ve menüler iki düzende aynıdır; farklar şunlardır:

| Özellik | Klasik (varsayılan) | Yeni |
| --- | --- | --- |
| Üst çubuk | Her zaman üstte, büyük deste adıyla | **Araç çubuğu konumu** ile üstte veya altta |
| Kalan kart sayıları | Düğmelerin altında ortada: `yeni + öğrenme + tekrar` | Üst çubukta, deste adının altında |
| Günlük seri (🔥) | Deste adının yanında | Kartın üstündeki ders satırında |
| **Tekrar**'a basınca | Kısa titreşim | Titreşim ve sol altta kırmızı **×** |

**Ayarlar › Yeni çalışma ekranı** bölümündeki diğer seçenekler (çerçeve stili, sayılar, deste
başlığı, kalan süre, araç çubuğunu gizleme, cevap düğmeleri, otomatik ilerleme) iki düzende de
geçerlidir. **Araç çubuğunu göster** kapalıyken **‹**, **↶**, **⚑**, **⚙** ve **⋮** düğmeleri de
gizlenmekte; menüler bu durumda kaydırma hareketleriyle veya **Yüzen Araçlar düğmesi**yle
açılmaktadır. Bu iki seçenek varsayılan olarak kapalıdır ve **Ayarlar › Kontroller**'den
açılmaktadır. Bkz. [Ayarlar](16-settings.md).

<a id="show-answer"></a>
## Soruyu görme ve cevabı açma

1. Soru okunur ve cevap akılda hatırlanmaya çalışılır.
2. **Cevabı göster** düğmesine dokunulur; karta dokunulması veya boşluk tuşuna
   basılması da cevabı açmaktadır.
3. Kart ekrana sığmayacak kadar uzunsa ekran cevabın başladığı çizgiye kaymaktadır.
4. Hatırlama düzeyi bir cevap düğmesiyle bildirilir.

- Cevap açıldıktan hemen sonraki kısa süre içinde (varsayılan 200 ms) gelen dokunmalar
  sayılmamaktadır; böylece çift dokunma kartı yanlışlıkla puanlamamaktadır. Süre
  **Ayarlar › Erişilebilirlik › Çift dokunma aralığı** ayarıyla değiştirilmektedir.
- **Cevabı göster basılı tutma süresi** 0'dan büyükse düğme dokunmayla değil, basılı tutulunca
  çalışmaktadır.
- Kartın içindeki bir bağlantıya dokunulduğunda önce **Dış bağlantı açılsın mı?** sorusu
  gelmektedir. İpucu alanları dokunulunca açılmaktadır.

> **Web sürümünde:** Cevap açıldığında ekran cevaba kendiliğinden kaymamaktadır.

<a id="multiple-choice"></a>
### 5 şıklı sorular

Çoktan seçmeli kartta cevap akılda hatırlanmak yerine bir şıkka dokunularak verilmektedir. Doğru
şık yeşil, yanlış seçilen şık kırmızı işaretlenmektedir. **Cevabı göster**'den sonra doğru şık ve
açıklama görünmekte, kart cevap düğmeleriyle değerlendirilmektedir. **Çoktan seçmeli kartları
otomatik değerlendir** ayarı açıkken tek bir **Devam** düğmesi gelmektedir. Bkz.
[5 şıklı soru](08-adding-and-editing.md#multiple-choice).

<a id="answer-buttons"></a>
## Cevap düğmeleri

Cevap açıldığında **Tekrar**, **Zor**, **İyi** ve **Kolay** düğmeleri görünmektedir. Hangi düğmeye
ne zaman basılacağı [Temel kavramlar](02-key-concepts.md#answer-buttons) bölümünde
açıklanmaktadır.

- Her düğmenin üstünde kartın o seçimle ne zaman geleceği yazmaktadır: `1 dk`, `10 dk`, `1 gün`,
  `1,5 ay`. Önünde `<` bulunan süre (`<10 dk`), kartın o süre dolmadan da gelebileceğini
  göstermektedir (bkz. [Öğrenme kartlarını beklerken](#learn-ahead)).
- **Sonraki inceleme süresini göster** kapalıysa süreler gizlenmektedir. **Zor ve Kolay
  düğmelerini gizle** yalnızca **Tekrar** ve **İyi**'yi bırakmakta, zamanlamayı ise
  değiştirmemektedir.
- Düğmeler **Ayarlar › Erişilebilirlik › Yanıt düğmesi boyutu** (%100–175) ve **Büyük yanıt
  düğmelerini iki satırda göster** ile büyütülebilmektedir.
- **Yanıt düğmelerini göster** kapalıysa kartlar dokunma bölgeleri veya kaydırmayla
  cevaplanmaktadır; bu nedenle seçenek yalnızca ikisinden biri açıkken kapatılabilmektedir.

Önizleme olarak kurulmuş bir filtrelenmiş destede kartın üstünde **ÖNİZLEME** yazmakta ve verilen
cevaplar kartın zamanlamasını değiştirmemektedir. Düğmeler kartın ne kadar sonra yeniden geleceğini,
**(bitiş)** yazan düğme ise kartın önizlemeden çıkacağını göstermektedir.
Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

<a id="counts"></a>
## Sayılar, süre ve seri

Üç renkli sayı bu çalışmada kalan kartları soldan sağa **yeni**, **öğrenme** ve **tekrar** olarak
göstermektedir. Altı çizili sayı, ekrandaki kartın geldiği gruptur.

- **Yeni:** Seçilen destedeki henüz görülmemiş kartların tamamı.
- **Öğrenme:** Bugün öğrenme veya yeniden öğrenme adımında olan kartlar.
- **Tekrar:** Vadesi gelmiş ve destenin günlük tekrar sınırına sığan kartlar.

> **Anki'den farkı:** Yeni kartlar için günlük sınır bulunmadığından yeni sayısı büyük
> olabilmektedir. Bkz. [Deste seçenekleri](06-deck-options.md#new-cards).

Sayıların yanında şu göstergeler çıkabilmektedir:

- **0:07** gibi bir süre: Destede **Ekran zamanlayıcısını göster** açıksa bu kartta geçen süre.
  Bkz. [Deste seçenekleri](06-deck-options.md#timers).
- **~12 dk:** **Kalan süreyi göster** açıkken son günlerdeki cevap hızına göre tahmini kalan süre.
  Yeterli cevap yoksa görünmemektedir.
- **Süre doldu:** Otomatik ilerlemenin uyarısı (bkz. [Otomatik ilerleme](#auto-advance)).
- **🔥 ve bir sayı:** Art arda çalışılan gün sayısı. Gösterge soluksa bugün henüz çalışılmamıştır.
  Kronometre'de kaydedilen çalışma da o günü seriye katmaktadır.

<a id="undo-redo"></a>
## Geri alma ve yineleme

Yanlış düğmeye basıldığında üst çubuktaki **↶** düğmesi kullanılmaktadır. Kart sorusuyla geri
gelmekte, cevap tekrar geçmişinden silinmekte ve sayılar eski hâline dönmektedir.

- Geri alma, çalışma sırasında yapılan gömme, askıya alma, işaretleme, bayrak, etiket,
  **Son tarihi ayarla** ve **Kartı sıfırla** işlemlerini de sırayla geri almaktadır. ⋮ menüsünde
  neyin geri alınacağı yazmaktadır, örneğin **Geri al: Kartı göm**.
- Geri alınan işlem ⋮ › **Yinele** ile yeniden uygulanmaktadır. Yeni bir işlem yineleme geçmişini
  silmektedir.
- En fazla 30 adım geri gidilebilmektedir. Geçmiş başka desteye geçildiğinde, yeni çalışma günü
  başladığında ve çalışmadan **Desteler**'e dönüldüğünde silinmektedir.
- Kart bu arada başka bir yerde (ör. **Kartlarım**'da) yeniden zamanlandıysa **Geri alınamadı**
  uyarısı çıkmakta ve geçmiş temizlenmektedir.
- Not silmenin geri alınması ayrı bir işlemdir (bkz. [Çalışırken düzenleme](#edit-during-review)).

> **Anki'den farkı:** Geri alma geçmişi yalnızca çalışma ekranına aittir ve bütün koleksiyonu
> kapsamamaktadır.

<a id="card-actions"></a>
## Kart menüsü (⋮)

Üst çubuktaki **⋮** düğmesi sağdan bir menü açmakta, menü boş alana dokunulunca kapanmaktadır.

| Madde | Ne yapar? |
| --- | --- |
| **Geri al: …** / **Yinele: …** | Son işlemi geri alır veya yeniden uygular. |
| **Yazı tahtasını etkinleştir** | Kartın üstüne çizim yapmayı açar ([Yazı tahtası](#whiteboard)). |
| **Notu düzenle**, **Not ekle**, **Etiketleri düzenle** | [Çalışırken düzenleme](#edit-during-review) |
| **Kartı göm**, **Kartı askıya al** | Notun başka kartları varsa **Göm ›** ve **Askıya al ›** alt menüsü açılır ([Gömme ve askıya alma](#bury-and-suspend)). |
| **Notu sil** | Notu bütün kartlarıyla siler. |
| **Notu işaretle** | Notu yıldızla işaretler ([Bayrak ve işaret](#flags-and-marks)). |
| **Yeniden zamanla ›** | **Son tarihi ayarla…** ve **Kartı sıfırla…** |
| **Sesi yeniden oynat**, **Metin okumayı aç** | [Ses ve metin okuma](#audio-and-tts) |
| **Deste seçenekleri** | Ekrandaki kartın kendi destesinin ayarlarını açar; üst deste çalışılırken bu bir alt deste olabilir. |
| **Kart bilgisi** | Kartın zamanlamasını ve geçmişini gösterir ([Kart bilgisi](10-browser-and-search.md#card-info)). |

**Ayarlar › Kontroller › Ekran kontrolü › Yüzen Araçlar düğmesini göster** açıksa aynı menü
**Cevabı göster**'in yanındaki ⚙ düğmesiyle de açılmaktadır.

<a id="flags-and-marks"></a>
## Bayrak ve işaret

- **Bayrak:** Üst çubuktaki **⚑** düğmesi **Bayrak rengi** menüsünü açmaktadır: **Kırmızı
  bayrak**, **Turuncu bayrak**, **Yeşil bayrak**, **Mavi bayrak**, **Pembe bayrak**, **Turkuaz
  bayrak**, **Mor bayrak** veya **Bayrak yok**. Bayrak yalnızca bu karta konmakta; düğme ve kartın
  üst köşesi bayrağın rengini almaktadır.
- **İşaret:** ⋮ › **Notu işaretle** notu yıldızlamakta (`marked` etiketi) ve kartın köşesinde ★
  göstermektedir. İşaret **Not işaretini kaldır** ile kaldırılmaktadır.
- Bayraklı veya işaretli kartlar **Kartlarım**'da bulunabilmektedir.
  Bkz. [Kartlarım ve arama](10-browser-and-search.md).

> **Web sürümünde:** `Ctrl+1` … `Ctrl+7` (Mac'te `Cmd`) ilgili bayrağı koymakta veya
> kaldırmaktadır.

<a id="bury-and-suspend"></a>
## Gömme ve askıya alma

- **Kartı göm** kartı bugünlük kenara koymaktadır; kart yeni çalışma günü başladığında (varsayılan
  04:00) kendiliğinden geri gelmektedir. **Notu göm** notun bütün kartlarını gömmektedir.
- **Kartı askıya al** kartı geri açılana kadar çalışmadan çıkarmaktadır. **Notu askıya al** notun
  bütün kartlarına uygulanmaktadır.
- Gömülen kartlar bitiş ekranındaki **gömülü kartı şimdi aç** düğmesiyle beklemeden geri
  getirilebilmektedir ([Bitiş ekranı](#finished)).
- Askıdaki kart **Kartlarım**'da `is:suspended` aramasıyla bulunup **Askıdan Çıkar** ile geri
  açılmaktadır.
- Bu işlemler için onay sorulmamakta, ikisi de **↶** ile geri alınabilmektedir.

Deste ayarlarına göre bir kart cevaplandığında aynı notun diğer kartları da ertesi güne
gömülebilmektedir. Bkz. [Deste seçenekleri](06-deck-options.md#burying).

<a id="leeches"></a>
## Sürekli unutulan kartlar

**Sürekli unutulan kart**, destenin **Sürekli unutulan kart eşiği** kadar (varsayılan 8) unutulan
karttır ve notuna `leech` etiketi eklenmektedir. **Eşiğe ulaşıldığında** ayarı **Etiketle ve askıya al** ise kart ayrıca
askıya alınmakta ve çalışmadan çıkmaktadır. Kart unutulmaya devam ederse bu işlem her yarım eşikte
yinelenmektedir (8 için 12. ve 16. unutmada).

Bu kartlar **Kartlarım**'da `tag:leech` ile bulunabilmektedir. **Kart bilgisi** ekranında
**Sürekli Unutulan Kart nedir?** açıklaması ve kartın kısaltılması ya da tek bilgiye bölünmesi gibi
öneriler görünmektedir. Ayar için bkz.
[Deste seçenekleri](06-deck-options.md#lapses).

> **Anki'den farkı:** Bir kart sürekli unutulan kart olduğunda çalışma ekranında uyarı
> çıkmamaktadır.

<a id="edit-during-review"></a>
## Çalışırken düzenleme

- **Notu düzenle:** Notu tam ekran düzenleyicide (**Kartı düzenle**) açmaktadır. Kaydedilip
  dönüldüğünde kart düzeltilmiş hâliyle görünmekte; değişiklik notun bütün kartlarını
  etkilemektedir. Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).
- **Not ekle:** Çalışmayı bırakmadan not eklemektedir. Seçilen deste hazır gelmekte; filtrelenmiş
  bir destede çalışılıyorsa ekrandaki kartın kendi destesi kullanılmaktadır.
- **Etiketleri düzenle:** Etiketler boşlukla ayrılarak yazılır ve **Kaydet** düğmesine dokunulur.
  Etiketler notun bütün kartlarına uygulanmakta, açık cevap kapanmamaktadır.
- **Son tarihi ayarla…:** Kartın kaç gün sonra geleceği yazılır: `0` bugün, `1` yarın, `3-7` bu
  aralıkta rastgele bir gün anlamına gelmektedir. Sona `!` eklendiğinde (`3-7!`) kartın aralığı da
  bu değere ayarlanmaktadır. Eksi sayı ve boşluk kabul edilmemekte, geçersiz değerde **Kaydet**
  soluk kalmaktadır.
- **Kartı sıfırla…:** Kartı yeniden **Yeni** yapmakta ve tekrar geçmişini korumaktadır. **Mümkünse
  ilk sırasına geri koy** (varsayılan açık) ve **Tekrar ve unutma sayılarını sıfırla** (varsayılan
  kapalı) seçenekleri belirlendikten sonra **Sıfırla** düğmesine dokunulur. Son seçim
  hatırlanmaktadır.
- **Notu sil:** Onay sorulmaktadır. Silmeden sonra açılan **Not silindi** penceresindeki **Geri al**
  notu geri getirmekte, **Bitti** seçildiğinde ise silme kalıcı olmaktadır. Bu silme **↶** ile geri
  alınamamaktadır. TUS Kartları paketindeki notlarda bu madde bulunmamaktadır.

<a id="audio-and-tts"></a>
## Ses ve metin okuma

- Kartın sesi ilgili yüz açıldığında kendiliğinden çalmaktadır. Bunun için **Ayarlar › İnceleme ›
  Gelişmiş › Sesi otomatik oynat** ve destenin **Ses** ayarlarındaki **Sesi otomatik oynat** açık
  olmalıdır (ikisi de varsayılan olarak açıktır). Cevap açıldığında yalnızca cevap tarafının sesi
  çalmaktadır.
- **Sesi yeniden oynat** (⋮ menüsü veya `R`) soru tarafında sorunun sesini, cevap tarafında önce
  soru, sonra cevap sesini çalmaktadır; destede **Cevabı yeniden oynatırken soruyu atla** açıksa
  yalnızca cevabın sesi çalınmaktadır. Bkz. [Deste seçenekleri](06-deck-options.md#audio).
- Karttaki her ses oynatıcısının yanında bir hız düğmesi (`1x`) bulunmaktadır; düğmeye her
  dokunuşta hız 0.75x, 1x, 1.25x, 1.5x ve 2x arasında değişmektedir. Başlangıç hızı destenin **Ses
  oynatma hızı** ayarından gelmektedir.
- **Yanıtlarken sesi kes** (varsayılan açık) cevap açıldığında veya sonraki karta geçildiğinde sesi
  durdurmaktadır. Çalışma ekranından ayrılındığında veya uygulama arka plana geçtiğinde de ses
  durmaktadır.
- **Metin okumayı aç:** Kartın görünen metnini sesli okumakta, cevap açıldığında yalnızca cevap
  kısmını okumaktadır. Seçim bu cihazda hatırlanmakta ve okuma uygulamanın dilindeki sesle
  yapılmaktadır. Başka dildeki bir kart için şablona `{{tts en_US:Front}}` gibi bir okuma etiketi
  konmaktadır; bu etiketler **Metin okumayı aç** kapalıyken de otomatik çalmaktadır.

Bir yüzde hem ses dosyası hem metin okuma varsa ikisi üst üste binmeden sırayla çalınmaktadır.

<a id="typed-answer"></a>
## Yazarak cevaplama

Kart şablonunda yazarak cevap alanı (`{{type:Alan}}`) varsa soru tarafında **Yanıtını yaz…**
kutusu görünmektedir. Kutu ve **Cevabı göster** klavyenin hemen üstünde durmaktadır.

1. Cevap yazılır.
2. Klavyenin **Bitti** tuşuna basılır veya **Cevabı göster** düğmesine dokunulur.
3. Cevap tarafında yazılan cevap doğru cevapla karşılaştırılır:
   - Tamamı yeşilse cevap doğru yazılmıştır.
   - Üstte yazılan satır, `↓` ve altta doğru cevap görünüyorsa yeşil harfler eşleşen, kırmızı
     harfler yanlış veya fazla, gri harfler eksik kalan harflerdir. Eksik yerler yazılan satırda
     `-` ile gösterilir.
   - Yalnızca doğru cevap görünüyorsa hiçbir şey yazılmamıştır.
4. Puan kullanıcı tarafından verilir: karşılaştırmaya bakılarak uygun cevap düğmesine basılır.

Büyük-küçük harf ve aksanlı harfler fark yaratmaktadır; şablonda `{{type:nc:Alan}}` kullanılmışsa
aksanlar yok sayılmaktadır. Seçenekler **Ayarlar › Genel › Düzenleme** bölümündedir:

- **Yazarak cevap alanına odaklan** klavyeyi kendiliğinden açmaktadır.
- **Cevabı kartın içine yaz** kutuyu kartın içine yerleştirmektedir.
- **Yazarak cevap alanlarını devre dışı bırak** kutuyu hiç göstermemektedir.

<a id="whiteboard"></a>
## Yazı tahtası

**Yazı tahtası**, kartın üstüne şema çizmek veya not almak için kullanılan çizim alanıdır ve ⋮ ›
**Yazı tahtasını etkinleştir** ile açılmaktadır. Kartın üstünde açılan araç çubuğunda şu araçlar
bulunmaktadır:

- ✎ **Kalem** ve ▱ **Silgi** (silgi, dokunduğu çizginin tamamını silmektedir).
- **Renk paleti** (altı renk) ve **Çizgi kalınlığını değiştir** (ince, orta, kalın).
- Çizimdeki son adım için **Geri al** ve **Yinele**.
- × **Yazı tahtasını temizle** (onay sorulmakta, **Geri al** ile geri dönülebilmektedir) ve ✓ **Çizimi bitir**.

- ✓ çizim modunu kapatmaktadır; çizim kartın üstünde kalmakta ve kart yeniden dokunulabilir,
  kaydırılabilir hâle gelmektedir.
- Çizim o karta aittir ve kart cevaplandığında silinmektedir. Kart cevaplanmadan geri gelirse (ör.
  bekleme ekranından sonra) çizim de geri gelmektedir.
- Çizim modu açıkken dokunma bölgeleri, kaydırma hareketleri ve otomatik ilerleme
  çalışmamaktadır.
- Çizim modunda ⋮ menüsüne **Konturu geri al**, **Yazı tahtasını kaydet**, **Kalemle yazmayı aç** ve
  **Yazı tahtasını devre dışı bırak** eklenmektedir. **Yazı tahtasını kaydet** çizimi beyaz zeminli
  bir PNG resmi olarak paylaşım sayfasında açmaktadır: **Görüntüyü Kaydet** Fotoğraflar'a,
  **Dosyalar'a Kaydet** Dosyalar uygulamasına kaydetmektedir. Tarayıcıda resim paylaşılmakta veya
  indirilmektedir; resim nota eklenmemektedir. **Yazı tahtasını devre dışı bırak** bu karttaki
  çizimi silmektedir.
- Yazı tahtasının açık olup olmadığı ve kalem rengi (açık ve koyu tema için ayrı) her deste için bu
  cihazda hatırlanmaktadır.

<a id="tap-zones-and-swipes"></a>
## Dokunma bölgeleri ve kaydırma

**Dokunma bölgeleri** varsayılan olarak açıktır ve kartı dokuz bölgeye (3×3) ayırmaktadır:

- Soru tarafında kartın herhangi bir yerine dokunmak cevabı açmaktadır.
- Cevap tarafında sol sütun **Tekrar**, sağ sütun **İyi** olarak cevaplamakta, orta sütun ise bir
  işlem yapmamaktadır.
- Bağlantılar, ses oynatıcıları, yazı kutuları ve seçili metin kendi dokunmalarını almaktadır.

**Kaydırma hareketleri** varsayılan olarak kapalıdır. Açıldığında sola kaydırma ⋮ menüsünü açmakta,
sağa kaydırma **Desteler**'e dönmekte, yukarı ve aşağı kaydırmaya ise bir işlem atanmamaktadır.
Yatay kaydırma kartın her yerinde çalışmaktadır. Yukarı ve aşağı kaydırma ise uzun kartın
kaydırılabilmesi için yalnızca ekranın sol veya sağ kenarından başladığında sayılmaktadır.

Cevap veren bir hareket soru tarafında önce cevabı açmakta, aynı hareket cevap tarafında ise
puanlamaktadır; böylece görülmemiş bir cevap yanlışlıkla puanlanmamaktadır.

Bölgeler, yönler ve hassasiyet **Ayarlar › Kontroller › Dokunma ve kaydırma** bölümünden
değiştirilmektedir; başlıktaki **?** düğmesi ayrıntılı bir yardım açmaktadır.
Bkz. [Ayarlar](16-settings.md).

<a id="keyboard-shortcuts"></a>
## Klavye kısayolları

iPhone'a bağlı bir klavyede ve web sürümünde şu tuşlar çalışmaktadır:

| Tuş | İşlev |
| --- | --- |
| Boşluk veya Enter | Cevabı göster; cevap açıkken **İyi** |
| `1` `2` `3` `4` | **Tekrar**, **Zor**, **İyi**, **Kolay** (cevap açıkken; Zor ve Kolay düğmeleri gizliyken de) |
| `R` | Sesi yeniden oynat |
| `-` | Kartı göm |
| `@` | Kartı askıya al |
| `*` | Notu işaretle / işareti kaldır |
| `Z` veya `U` | Geri al |
| Esc | Desteler'e dön |

İlk dokuz tuş **Ayarlar › Kontroller › Klavye** bölümünden değiştirilebilmektedir. `Z` ve `U`
değiştirilememektedir; bunlardan biri başka bir işe atanırsa o tuş geri alma işlevini
yitirmektedir. Bir menü açıkken veya yazı kutusuna yazılırken kısayollar çalışmamakta, basılı
tutulan tuş yalnızca bir kez sayılmaktadır.

> **Web sürümünde:** Ayrıca `Ctrl+Z` (Mac'te `Cmd+Z`) geri almakta, `Ctrl+1` … `Ctrl+7` bayrak
> koymaktadır.

> **Anki'den farkı:** Anki'de deste seçeneklerini açan `O` tuşu ile `E` (notu düzenle), `=` (notu
> göm) ve `!` (notu askıya al) tuşları TusAnkim'de bağlı değildir; bu işlemler ⋮ menüsünden
> yapılmaktadır. Yineleme için tuş
> bulunmamaktadır.

<a id="timebox"></a>
## Zaman kutusu

**Zaman kutusu**, çalışmayı belirli sürelik bloklara bölen sayaçtır. Süre **Ayarlar › İnceleme ›
Zamanlama › Zaman kutusu sınırı** ile verilmektedir (örneğin 20 dk; varsayılan 0, yani kapalı). Süre dolduktan sonra bir kart cevaplandığında **Zaman kutusu** penceresi
o sürede çalışılan kart sayısını göstermektedir:

- **Devam** yeni bir süre başlatmaktadır.
- **Bitir** **Desteler** listesine dönmektedir.

Süre gerçek saatle ölçülmekte ve uygulama arka plandayken de işlemektedir. Başka desteye
geçildiğinde veya sınır değiştirildiğinde süre baştan başlamaktadır.

<a id="auto-advance"></a>
## Otomatik ilerleme

Otomatik ilerleme, belirlenen süre dolduğunda cevabı kendiliğinden açmakta ve ardından seçilen
işlemi uygulamaktadır. İki koşulun birlikte sağlanması gerekmektedir:

1. **Ayarlar › Yeni çalışma ekranı › Yanıt düğmeleri › Otomatik ilerleme** açık olmalıdır
   (varsayılan kapalı; iki düzende de geçerlidir).
2. Kartın destesinde **Otomatik ilerleme** ayarlarında **Soruyu gösterme süresi** veya
   **Cevabı gösterme süresi** 0'dan büyük olmalıdır (varsayılan 0, yani kapalı).

Cevap süresi dolduğunda varsayılan işlem **Kartı göm**'dür; bunun yerine **Tekrar**, **Zor**,
**İyi** olarak yanıtlamak veya yalnızca **Süre doldu** uyarısı göstermek seçilebilmektedir.
Otomatik verilen cevaplar normal cevap sayılmakta ve geri alınabilmektedir. Bir menü veya pencere
açıkken, başka bir ekrana geçildiğinde, uygulama arka plandayken ve yazı tahtası açıkken süre
duraklamaktadır. Bkz. [Deste seçenekleri](06-deck-options.md#auto-advance).

<a id="learn-ahead"></a>
## Öğrenme kartlarını beklerken
<!-- Uygulamada: Çalışma ekranı › bekleme durumu › "Şimdilik hepsi bu kadar" başlığının yanındaki ⓘ (yeni, app/(tabs)/index.tsx:3167) → bilgi sayfası; "Daha fazla bilgi" → bu bölüm -->

Hazır kartlar bitmiş, ancak öğrenme adımı süren kartlar varsa **Şimdilik hepsi bu kadar!** ekranı
ve büyük bir geri sayım görünmektedir. Geri sayım bittiğinde sıradaki kart kendiliğinden
gelmektedir.

- **Önceden öğrenme sınırı** (**Ayarlar › İnceleme › Zamanlama**, varsayılan 20 dk): Başka kart
  kalmadığında bu süreden az kalmış öğrenme kartları beklemeden gösterilmektedir. Geri sayım, kartın
  bu pencereye girdiği ana kadar sürmektedir.
- **⚡ Beklemeden çalış:** Bu destede adım süresi dolmamış bütün öğrenme kartlarını hemen
  getirmektedir. Her kart bir kez gelmekte, cevaplandıktan sonra kendi süresine göre dönmektedir.
- **Bekleme ayarları** Ayarlar'ı açmaktadır; sınır **İnceleme** bölümündedir.

Filtrelenmiş destelerde önceden öğrenme uygulanmamakta, öğrenme kartları süresi dolduğunda
gelmektedir.

<a id="finished"></a>
## Bitiş ekranı (Bugünlük bitti)
<!-- Uygulamada: Çalışma ekranı › bitiş durumu › "Bugünlük bitti" başlığının yanındaki ⓘ (yeni, app/(tabs)/index.tsx:3260) → bilgi sayfası; "Daha fazla bilgi" → bu bölüm -->

Bugün gösterilecek kart kalmadığında **Tebrikler!** ekranı açılmaktadır. Yeni kart sınırı
bulunmadığı için bu ekran, destedeki yeni kartlar da bittiğinde gelmektedir.

- Yarın vadesi gelecek kartlar varsa büyük sayaç yeni çalışma gününe kalan süreyi göstermektedir.
- **Günlük tekrar limiti doldu** yazıyorsa bekleyen tekrar kartları vardır; **Tekrar limitini
  artır** deste ayarlarında ilgili alanı açmaktadır
  ([Deste seçenekleri](06-deck-options.md#daily-limits)).
- **Sıradaki: …** bugün kartı kalan bir sonraki desteyi aynı ekranda açmaktadır. Önce aynı
  düzeydeki sıradaki deste, orada kart kalmadıysa kartı olan ilk deste önerilmektedir; hiçbir destede
  kart kalmadığında düğme görünmemektedir.
- **🎯 Özel çalışma** ek bir çalışma oturumu kurmakta ve aynı ekranda başlatmaktadır
  ([Özel çalışma](11-filtered-decks.md#custom-study)).
- **… gömülü kartı şimdi aç** bugün gömülen kartları hemen geri getirmektedir.
- Filtrelenmiş bir deste bittiğinde **Yeniden oluştur** desteyi kayıtlı kurallarıyla yeniden
  toplamaktadır. Boşaltılmış bir filtrelenmiş destede **Filtreli deste boş** yazmaktadır.
- Destede hiç kart yoksa **Bu Deste Henüz Boş** ve **Kart Ekle** görünmektedir.

Alttaki **Bugün tüm destelerde N cevap verdin** satırı bugün bütün destelerde verilen cevap
sayısını göstermektedir; aynı karta verilen birden çok cevap ayrı sayılmaktadır.

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Desteler](04-decks.md)
- [Deste seçenekleri](06-deck-options.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [Ayarlar](16-settings.md)

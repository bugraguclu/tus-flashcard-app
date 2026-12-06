---
id: deck-options
title: Deste seçenekleri
summary: Tekrar limiti, öğrenme adımları, unutulan kartlar, kartların sırası, gömme, ses, zamanlayıcılar ve ayar grupları.
order: 6
web_path: /yardim/deste-secenekleri
app_help: help?article=deck-options
app_screens:
  - "Deste seçenekleri — app/deck-options.tsx"
  - "Ayar rehberi sayfaları (kartlardaki ? düğmeleri) — components/deck-options/SettingControls.tsx, components/deck-options/deckOptionsCopy.ts"
  - "Ayar grubu seçici, ad penceresi ve ••• menüsü — components/deck-options/PresetModals.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Deste seçenekleri

Deste seçenekleri, bir destenin nasıl çalışılacağını belirleyen ayarlardır. Bu ekranda şunlar
ayarlanmaktadır: günde en fazla kaç tekrar kartının geleceği, yeni kartların hangi aralıklarla
öğrenileceği, unutulan kartlara ne olacağı ve kartların hangi sırayla geleceği. FSRS ayarları da bu
ekranda yer almakla birlikte ayrı bir sayfada anlatılmaktadır: [FSRS](07-fsrs.md).

<a id="open-deck-options"></a>
## Deste seçeneklerini açmak

- **Desteler** sekmesinde destenin satırındaki **•••** düğmesine, ardından **Deste seçenekleri**'ne
  dokunulur.
- Destenin genel bakış ekranında sağ üstteki **•••** düğmesine veya sayfadaki **Deste
  seçenekleri** düğmesine dokunulur.
- Çalışma sırasında üst çubuktaki dişli simgesine veya **⋮** menüsündeki **Deste seçenekleri**'ne
  dokunulur. Bu yol ekrandaki kartın destesini açmaktadır; bir üst deste çalışılıyorsa bu, kartın
  bulunduğu alt deste olabilmektedir.
- Günün tekrar limiti dolduğunda çalışma ekranında çıkan **Tekrar limitini artır** düğmesi ekranı
  tekrar limiti alanı seçili olarak açmaktadır.

Başlığın altında destenin tam adı yazmaktadır. Üstteki **Deste** kutusundan ekrandan çıkmadan başka
bir desteye geçilebilmektedir. Filtrelenmiş destelerde bu ekran bulunmamakta, bunun yerine **Filtre
seçenekleri** kullanılmaktadır. Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

Her ayar kartının başlığındaki **?** düğmesi o ayar için kısa bir rehber açmaktadır; rehber
**Anladım**'a dokunularak veya sayfa aşağı çekilerek kapatılmaktadır. Geniş ekranlarda (iPad, web)
kartlar iki sütunda dizilmektedir.

<a id="presets"></a>
## Ayar grupları
<!-- Uygulamada: Deste seçenekleri › Ayar grubu satırının yanındaki yeni ? düğmesi (app/deck-options.tsx:1103-1120) açılan bilgi sayfasının "Daha fazla bilgi" bağlantısı → bu bölüm. Temel kavramlar (02-key-concepts.md#presets) buraya bağlanır. -->

Ayarlar desteye tek tek değil, adı olan bir **ayar grubuna** kaydedilmektedir. **Ayar grubu**
satırı grubun adını ve onu kullanan deste sayısını göstermektedir (örneğin **12 deste**). Kaydedilen
bir değişiklik o grubu kullanan bütün destelere uygulanmaktadır.

Bazı değerler gruba değil desteye aittir: **Bu deste** ve **Yalnızca bugün** tekrar limitleri,
destenin kendi hedeflenen hatırlama oranı ve **Deste açıklaması** bu niteliktedir. **Limitler en üst
desteden başlasın** ve FSRS anahtarı ise bütün koleksiyon için geçerlidir.

Desteyi başka bir gruba geçirmek için **Ayar grubu** satırına dokunulur ve listeden bir grup seçilir.
Ekran yeni grubun değerlerini göstermekte, deste ise **Kaydet**'e basıldığında bu gruba geçmektedir.

**•••** menüsündeki komutlar şunlardır:

| Komut | Ne yapar? | Ne zaman uygulanır? |
| --- | --- | --- |
| **Ayar grubu ekle** | Varsayılan değerlerle yeni bir grup açar; ad kullanıcı tarafından verilir. Bu deste yeni gruba geçer. | Hemen |
| **Bu deste için ayrı ayar grubu oluştur** | Seçili grubun kayıtlı hâlini "‹deste adı› ayarları" adıyla kopyalar ve yalnızca bu desteye verir. | Hemen |
| **Ayar grubunu yeniden adlandır** | Grubun adını değiştirir. | Hemen |
| **Varsayılana dön** | Gruptaki çalışma ayarlarını, FSRS değerleri dahil, varsayılana döndürür. Grubu kullanan bütün desteleri etkiler; grubun adı, destelerin kendi limitleri ve açıklamaları korunur. | Onaylandığında |
| **Sil** | Grubu siler; onu kullanan desteler varsayılan gruba döner. Kaydetmeden çıkılırsa grup kalır. | **Kaydet**'e basıldığında |
| **Kaydet ve tüm alt destelere uygula** | Kaydeder, sonra bütün alt desteleri bu gruba geçirir (ayrıntılar aşağıdadır). | Hemen |

Kaydedilmemiş değişiklikler varsa **Ayar grubu ekle** ve **Bu deste için ayrı ayar grubu oluştur**
önce onay istemekte, onay verildiğinde bu değişiklikler bırakılmaktadır. Varsayılan ayar grubu (yeni
bir koleksiyonda adı **TUS Kartları**) silinememektedir. Yeni oluşturulan desteler üst destenin
grubunu değil, bu grubu kullanmaktadır.

**Kaydet ve tüm alt destelere uygula** onay sormadan kaydetmektedir. Ardından destenin her düzeydeki
alt destesi bu gruba geçmekte ve tekrar limiti için seçili sekme onlara da uygulanmaktadır:

- **Bu deste** veya **Yalnızca bugün** sekmesi seçiliyse bu destenin değerleri kopyalanmaktadır.
- **Ayar grubu** sekmesi seçiliyse alt destelerin kendi limitleri kaldırılmaktadır.

Filtrelenmiş desteler bu işlemden etkilenmemektedir. İşlem sonunda kaç alt destenin gruba geçtiği
gösterilmektedir.

**Örnek:** Farmakoloji ve Patoloji aynı grubu kullanmaktadır. Patoloji'nin öğrenme adımları
Farmakoloji'yi etkilemeden değiştirilecekse Patoloji'nin seçeneklerinde **••• › Bu deste için ayrı
ayar grubu oluştur** seçilir. Ardından adımlar değiştirilir ve **Kaydet**'e basılır.

<a id="daily-limits"></a>
## Günlük limitler
<!-- Uygulamada: Deste seçenekleri › Günlük limitler kartının ? düğmesi (app/deck-options.tsx:1146; düğme components/deck-options/SettingControls.tsx:38-51) açılan rehberin "Daha fazla bilgi" bağlantısı → bu bölüm. Çalışma ekranındaki "Tekrar limitini artır" düğmesi (app/(tabs)/index.tsx:3297-3306) bu ekranı açar. -->

> **Anki'den farkı:** TusAnkim'de yeni kartlar için günlük sınır bulunmamaktadır; bu bilinçli bir
> ürün kararıdır ve istenen sayıda yeni kart açılabilmektedir. Anki'den gelen bir destedeki yeni
> kart limiti uygulanmamakta, yalnızca dışa aktarmada korunmaktadır. Tekrar kartlarının günlük
> limiti ise aşağıda anlatıldığı gibi çalışmaktadır.

**Günlük en fazla tekrar** (varsayılan 200), bir çalışma gününde gösterilecek en fazla tekrar
kartını belirlemektedir. Adımı ertesi güne kalan öğrenme kartları da bu limitten sayılmaktadır. Limit
dolduğunda kalan kartlar silinmemekte, ertesi gün gelmektedir. Çalışma ekranı bekleyen tekrar
sayısını yazmakta ve **Tekrar limitini artır** düğmesini göstermektedir.

Limitin üç sekmesi bulunmaktadır:

- **Ayar grubu:** Grubu kullanan bütün destelerin ortak değeri.
- **Bu deste:** Yalnızca bu destenin kalıcı değeri. Boş bırakıldığında grubun değeri geçerli
  olmaktadır.
- **Yalnızca bugün:** Yalnızca bugün için geçerli değerdir; **Sonraki günün başlangıcı** saatinde
  yeni çalışma günü başladığında kendiliğinden kalkmaktadır. Bkz. [Temel kavramlar](02-key-concepts.md#study-day).

Kayıt sırasında seçili sekme sonucu etkilemektedir: **Ayar grubu** sekmesinde kaydedildiğinde bu
destenin kendi ve bugünlük değerleri, **Bu deste** sekmesinde kaydedildiğinde ise bugünlük değer
kaldırılmaktadır. Ekran o an geçerli olan sekmede, çalışma ekranından açıldığında ise **Bu deste**
sekmesinde açılmaktadır.

**Örnek:** Patoloji'de bugün 320 tekrar birikmiş ve hepsinin bitirilmesi isteniyorsa **Yalnızca
bugün** sekmesine 320 yazılıp **Kaydet**'e basılır; ertesi gün grubun değeri yeniden
geçerli olmaktadır.
Aynı işlem **Özel çalışma › Bugünkü tekrar kart limitini artır** ile de yapılabilmektedir.

<a id="limits-from-top"></a>
### Alt desteler ve "Limitler en üst desteden başlasın"

Bir kart, kendi destesinin ve çalışılan üst destelerin limitinden sayılmaktadır. Bir üst deste
çalışıldığında onun limiti bütün alt destelerin toplamını sınırlamakta, her alt destenin kendi limiti
de ayrıca geçerli olmaktadır.

**Limitler en üst desteden başlasın** (varsayılan kapalı, bütün ayar grupları için geçerli):

- **Kapalıyken** bir alt deste doğrudan açıldığında yalnızca o alt destenin ve onun alt destelerinin
  limitleri uygulanmaktadır.
- **Açıkken** üst destelerin limitleri de uygulanmakta ve deste listesindeki sayılar da buna göre
  gösterilmektedir.

**Örnek:** Farmakoloji'nin limiti 100, Farmakoloji::Antibiyotikler'in limiti 80'dir ve bugün
Farmakoloji'nin başka alt destelerinde 50 tekrar yapılmıştır. Anahtar kapalıyken Antibiyotikler
doğrudan açılırsa 80 tekrar gelebilmekte, anahtar açıkken en fazla 50 tekrar gelmektedir.

<a id="new-cards"></a>
## Yeni kartlar
<!-- Uygulamada: Deste seçenekleri › Yeni kartlar kartının ? düğmesi (app/deck-options.tsx:1168) "Daha fazla bilgi" → bu bölüm -->

- **Öğrenme adımları** (varsayılan `1m 10m`): Yeni kartın mezun olmadan önce gösterileceği
  aralıklardır. Adımlar boşlukla ayrılarak yazılmaktadır. Birimler `s` (saniye), `m` (dakika),
  `h` (saat) ve `d` (gün) olup birimsiz sayı dakika sayılmaktadır: `1m 10m`, `10m 1h`, `30s 5m 1d`.
  Alan boş bırakılırsa öğrenme adımı uygulanmamaktadır.
- Çalışma sırasında **Tekrar** düğmesi kartı ilk adıma döndürmekte, **İyi** bir sonraki adıma
  geçirmektedir. Son adımda **İyi** kartı mezun etmekte, **Kolay** ise kalan adımları atlamaktadır.
- **Mezuniyet aralığı (gün)** (varsayılan 1): Son adımda **İyi**'ye basıldığında kartın aldığı ilk
  tekrar aralığı.
- **Kolay aralığı (gün)** (varsayılan 4): Öğrenmedeki bir kartta **Kolay**'a basıldığında verilen
  aralık. Bu değerin mezuniyet aralığından uzun tutulması gerekmektedir.
- **Ekleniş sırası:** **Sıralı** (varsayılan) veya **Rastgele**.

Adımlar değiştirildiğinde öğrenmedeki kartlar baştan başlamamakta, geçtikleri adıma karşılık gelen
yerden devam etmektedir. FSRS açıkken iki aralık alanı gizlenmekte ve ilk aralığı FSRS
belirlemektedir.

> **Anki'den farkı:** Anki'de **Ekleniş sırası** yeni kartların konum numaralarını
> değiştirmektedir; TusAnkim ise konum numaralarına dokunmamaktadır. **Rastgele** seçiliyse ve
> **Yeni kart toplama sırası** **Deste** ise yeni kartlar her gün karışık bir sırayla gelmekte, sıra
> gün içinde aynı kalmaktadır.

<a id="lapses"></a>
## Unutmalar
<!-- Uygulamada: Deste seçenekleri › Unutmalar kartının ? düğmesi (app/deck-options.tsx:1199) "Daha fazla bilgi" → bu bölüm. Temel kavramlar (02-key-concepts.md#leeches-and-siblings) buraya bağlanır. -->

Daha önce öğrenilmiş bir kartta **Tekrar** düğmesine basılması **unutma** sayılmaktadır.

- **Yeniden öğrenme adımları** (varsayılan `10m`): Unutulan kart kısa aralıklarla yeniden
  gösterilmektedir. Alan boş bırakılırsa kart yeniden öğrenmeye girmemekte ve yeni aralığını hemen
  almaktadır.
- **En az aralık (gün)** (varsayılan 1): Yeniden öğrenme bittiğinde kartın alabileceği en kısa
  aralık. Yeni aralığın eski aralığa oranı **Gelişmiş** kartında ayarlanmaktadır. FSRS açıkken bu
  alan gizlenmektedir.
- **Sürekli unutulan kart eşiği** (varsayılan 8): Kart bu sayıda unutulduğunda **Sürekli Unutulan
  Kart** olarak işaretlenmekte ve notuna `leech` etiketi eklenmektedir. İşaret daha sonra eşiğin
  yarısı kadar unutmada bir yinelenmektedir (8 için 12., 16. …).
- **Eşiğe ulaşıldığında:** **Yalnızca etiketle** (varsayılan) veya **Etiketle ve askıya al**.
  Askıya alınan kart geri açılana kadar çalışmada gösterilmemektedir.

Bu kartlar **Kartlarım**'da `tag:leech` aramasıyla bulunabilmektedir. Kartın **Kart bilgisi**
ekranı bu durumda soruyu ve cevabı kısaltmayı, kartı tek bir bilgiye bölmeyi veya konuyu yeniden
çalışmayı önermektedir. Bkz. [Kartlarım ve arama](10-browser-and-search.md).

<a id="fsrs"></a>
## FSRS
<!-- Uygulamada: Deste seçenekleri › FSRS kartı (app/deck-options.tsx:1236). Kartın ? rehberindeki "Daha fazla bilgi" FSRS makalesine gider: help?article=fsrs&section=what-is-fsrs -->

**FSRS** kartındaki **FSRS zamanlayıcısını kullan** anahtarı aralıkların klasik zamanlayıcı yerine
FSRS tarafından hesaplanmasını sağlamaktadır. Anahtar bütün koleksiyon için geçerlidir; altındaki
değerler ise bu ayar grubuna aittir. FSRS açıkken **Mezuniyet aralığı**, **Kolay aralığı**, **En az
aralık** ve **Gelişmiş** kartındaki çarpanlar gizlenmekte, kayıtlı değerleri korunmaktadır.
Ayrıntılar: [FSRS](07-fsrs.md).

<a id="display-order"></a>
## Görüntüleme sırası
<!-- Uygulamada: Deste seçenekleri › Görüntüleme sırası kartının ? düğmesi (app/deck-options.tsx:1356) "Daha fazla bilgi" → bu bölüm -->

Uygulama önce bugün hangi yeni kartların geleceğini **toplamakta**, ardından kartları
**sıralamaktadır**. Bu seçenekler kartların vadesini değiştirmemekte, yalnızca bugünkü sıralarını
belirlemektedir.

- **Yeni kart toplama sırası:** **Deste** (varsayılan; deste listesindeki sırayla, alt deste alt
  deste), **Deste, sonra rastgele notlar**, **Artan konum** (önce eklenen önce), **Azalan konum**
  (son eklenen önce), **Rastgele notlar**, **Rastgele kartlar**. Rastgele seçenekler gün içinde
  aynı karışımı korumaktadır.
- **Yeni kart sıralaması:** Toplanan kartların sırası. Varsayılan değer **Kart türü, sonra toplanma
  sırası**'dır; örneğin ön → arka kartlar ters kartlardan önce
  gelmektedir.
- **Yeni / tekrar sırası:** **Tekrarlarla karıştır** (varsayılan), **Tekrarlardan önce göster**
  veya **Tekrarlardan sonra göster**.
- **Gün aşan öğrenme / tekrar sırası:** Adımı ertesi güne kalan öğrenme kartları için aynı üç
  seçenek.
- **Tekrar sıralaması:** Vadesi gelmiş tekrarlardan hangisinin önce geleceği. Varsayılan değer
  **Zamanı gelen, sonra rastgele**'dir. FSRS açıkken kolaylık sıralarının yerinde zorluk sıraları ve
  **Hatırlanabilirlik artan / azalan** seçenekleri görünmektedir. FSRS kapatıldığında
  hatırlanabilirlik sırası **Göreli gecikmişlik** olmaktadır.

Bir üst deste çalışıldığında bütün alt destelerin kartları üst destenin ayar grubundaki sırayla
gelmektedir.

> **Anki'den farkı:** Yeni kartların günlük sınırı bulunmadığı için iki seçenek farklı
> çalışmaktadır. **Tekrarlarla karıştır** bir tekrar, bir yeni kart sırasıyla ilerlemektedir.
> **Tekrarlardan önce göster** seçiliyken her çalışma gününün ilk 200 yeni kartı tekrarlardan önce,
> ardından tekrarlar, en son da kalan yeni kartlar gelmektedir; böylece tekrarlara her gün sıra
> gelmektedir.

<a id="burying"></a>
## Gömme
<!-- Uygulamada: Deste seçenekleri › Gömme kartının ? düğmesi (app/deck-options.tsx:1425) "Daha fazla bilgi" → bu bölüm -->

Aynı nottan üretilen kartlara **kardeş** denmektedir (bkz.
[Temel kavramlar](02-key-concepts.md#notes-and-cards)). Gömme açıkken bir kardeş gösterildiğinde
seçilen türdeki diğer kardeşler ertesi çalışma gününe kadar gizlenmekte; böylece biri diğerinin
cevabını göstermemektedir.

- **Yeni kardeş kartları göm**, **Tekrar kardeş kartları göm** ve **Gün aşan öğrenme kardeşlerini
  göm** birbirinden bağımsızdır ve üçü de varsayılan olarak kapalıdır.
- Öğrenmedeki bir kart, yeni veya tekrar kardeşi nedeniyle gömülmemektedir.
- Gömülen kart silinmemekte ve askıya alınmamakta, ertesi gün kendiliğinden gelmektedir. Kart
  destenin genel bakış ekranındaki **N gömülü kartı şimdi aç** düğmesiyle hemen geri
  getirilebilmektedir. Bkz.
  [Desteler](04-decks.md).

<a id="audio"></a>
## Ses
<!-- Uygulamada: Deste seçenekleri › Ses kartının ? düğmesi (app/deck-options.tsx:1435) "Daha fazla bilgi" → bu bölüm -->

- **Sesi otomatik oynat** (varsayılan açık): Kartın bir yüzü açıldığında o yüzdeki ses
  başlamaktadır. Bunun
  için **Ayarlar › İnceleme › Gelişmiş › Sesi otomatik oynat** da açık olmalıdır.
- **Ses oynatma hızı** (varsayılan **1.0x**): Bu gruptaki kartların seslerinin hızı; **0.75x** ile
  **2.0x** arasında seçilebilmektedir.
- **Cevabı yeniden oynatırken soruyu atla** (varsayılan kapalı): Cevap tarafında ses yeniden
  oynatıldığında soru yüzünün sesleri çalmamaktadır. Ayar otomatik oynatmayı
  etkilememektedir.

Ses, zamanlayıcı ve otomatik ilerleme ayarları kartın bulunduğu destenin ayar grubundan
okunmaktadır.

<a id="timers"></a>
## Zamanlayıcılar
<!-- Uygulamada: Deste seçenekleri › Zamanlayıcılar kartının ? düğmesi (app/deck-options.tsx:1459) "Daha fazla bilgi" → bu bölüm -->

- **En fazla cevap süresi** (varsayılan 60 sn): Bir cevap için istatistiklere en fazla bu kadar süre
  yazılmakta ve ekran zamanlayıcısı da bu sürede durmaktadır. On dakikanın üzerindeki değerlerde ara
  verilen süre de çalışma süresi sayılabilmektedir.
- **Ekran zamanlayıcısını göster** (varsayılan kapalı): Çalışma sırasında kartta geçen süreyi
  göstermektedir.
- **Cevap gösterilince ekran zamanlayıcısını durdur** (varsayılan kapalı): Yalnızca görünen sayacı
  dondurmaktadır; istatistiğe yazılan süre cevap düğmesine basılana kadar sayılmaya devam etmektedir.

<a id="auto-advance"></a>
## Otomatik ilerleme
<!-- Uygulamada: Deste seçenekleri › Otomatik ilerleme kartının ? düğmesi (app/deck-options.tsx:1470) "Daha fazla bilgi" → bu bölüm -->

Otomatik ilerleme, belirlenen süre dolduğunda cevabı açmakta ve ardından seçilen işlemi
yapmaktadır. Özellik yalnızca **Ayarlar › Yeni çalışma ekranı › Yanıt düğmeleri › Otomatik
ilerleme** açıkken çalışmakta, süreleri ise bu karttan almaktadır. İki süre de 0 ise hiçbir işlem
yapılmamaktadır.

- **Soruyu gösterme süresi** ve **Cevabı gösterme süresi** (saniye, varsayılan 0): `0` o aşamayı
  kapatmaktadır; `2,5` gibi ondalık değerler de yazılabilmektedir.
- **Soru süresi dolunca:** **Cevabı göster** (varsayılan) veya **Yalnızca süre uyarısı göster**.
- **Cevap süresi dolunca:** **Kartı göm** (varsayılan), **Tekrar olarak yanıtla**, **Zor olarak
  yanıtla**, **İyi olarak yanıtla** veya **Yalnızca süre uyarısı göster**.
- **Sesin bitmesini bekle** (varsayılan açık): O yüzdeki ses bitmeden işlem yapılmamaktadır.

Bir menü veya çizim alanı açıkken ya da uygulama arka plandayken süre durmaktadır. Otomatik verilen
cevaplar normal bir cevap gibi tekrar geçmişine yazılmaktadır.

**Örnek:** Soru 8, cevap 5 saniye gösterilecek şekilde ayarlanıp iki işlemde de **Yalnızca süre
uyarısı göster** seçildiğinde uygulama kullanıcı yerine cevap
vermemektedir. Bu durumda yalnızca
sürenin dolduğu hatırlatılmaktadır.

<a id="easy-days"></a>
## Kolay günler
<!-- Uygulamada: Deste seçenekleri › Kolay günler kartının ? düğmesi (app/deck-options.tsx:1523) "Daha fazla bilgi" → bu bölüm -->

**Kolay günler**, yeni hesaplanan vadeleri haftanın seçilen günlerinden yakın günlere kaydıran
ayardır. Haftanın her günü için bir düğme bulunmaktadır (**Pzt** … **Paz**). Düğmeye her dokunuşta değer
**Normal** → **Azaltılmış** → **Yok** arasında değişmektedir. Azaltılmış ve Yok günlerde, yeni
hesaplanan aralıkların vadesi yakın günlere biraz kaydırılmaktadır. Bu özellik hem klasik
zamanlayıcıda hem FSRS'te çalışmaktadır.

- Mevcut vadeler yerinde kalmakta ve değişiklik bundan sonra hesaplanan aralıklara
  uygulanmaktadır. FSRS açıkken **Değişiklikte kartları yeniden zamanla** ile mevcut vadeler de
  taşınabilmektedir.
- En az bir günün **Normal** kalması gerekmektedir.
- Bütün günlerin aynı seviyeye indirilmesi toplam yükü azaltmamakta, yalnızca dağılımı
  değiştirmektedir.

**Örnek:** Cumartesi günleri deneme sınavına giriliyorsa **Cmt** **Azaltılmış** yapılabilmektedir; o güne
düşecek tekrarların bir bölümü komşu günlere kaymaktadır.

<a id="advanced"></a>
## Gelişmiş
<!-- Uygulamada: Deste seçenekleri › Gelişmiş kartının ? düğmesi (app/deck-options.tsx:1549) "Daha fazla bilgi" → bu bölüm -->

- **En fazla aralık (gün)** (varsayılan 36500): Hiçbir tekrar aralığı bu değerden uzun
  olmamaktadır. 180 günün altındaki değerler iyi bilinen kartları da sık getirmektedir.

Aşağıdaki ayarlar yalnızca FSRS kapalıyken görünmekte, FSRS açıkken yerlerinde kısa bir açıklama
durmaktadır:

| Ayar | Varsayılan | Aralık | Ne yapar? |
| --- | --- | --- | --- |
| **Başlangıç kolaylığı** | 2,50 | 1,31–5,00 | Mezun olan kartın ilk kolaylık çarpanı. |
| **Kolay bonusu** | 1,30 | 1,00–5,00 | **Kolay** cevabının aralığa eklediği ek çarpan. |
| **Zor aralık çarpanı** | 1,20 | 0,50–1,30 | **Zor** cevabından sonraki aralığın çarpanı. |
| **Aralık düzenleyici** | 1,00 | 0,50–2,00 | Bütün tekrar aralıklarına uygulanan genel çarpan. |
| **Yeni aralık (%) — unutma sonrası** | 0 | 0–100 | Unutulan kartın eski aralığından korunan pay; 0'da kart en az aralıktan başlar. |

Anki'den aktarılan bir destede bu aralıkların dışında bir değer varsa değer değiştirilmedikçe
olduğu gibi kalmaktadır. Değişikliğin etkisinden emin olunmadığında varsayılanların korunması
önerilmektedir.

<a id="deck-description"></a>
## Deste açıklaması

**Deste açıklaması**, desteye ait serbest bir metin alanıdır. Yazılan metin destenin genel bakış ekranında **DESTE AÇIKLAMASI** başlığıyla,
çalışma ekranında ise kart yokken iki satır olarak görünmektedir. Açıklama **Kaydet** ile
kaydedilmekte ve **Desteler** sekmesindeki **••• › Açıklamayı düzenle** ile de
değiştirilebilmektedir.

<a id="saving"></a>
## Kaydetme

- Değişiklikler **Kaydet**'e basıldığında uygulanmaktadır. Düğme üstte, **Deste** kutusunun
  yanındadır ve **•••** menüsünün ilk satırı da aynı işi yapmaktadır. Kaydedilecek bir değişiklik
  yoksa düğmede **Kaydedildi** yazmaktadır.
- **Ayar grubu** satırının altındaki durum satırı **Kaydedilmemiş değişiklikler var.**, **N alanı
  düzeltmen gerekiyor.** veya kaydın sonucunu göstermektedir.
- Geçersiz bir değer (örneğin izin verilen aralığın dışında) alanın altında kırmızıyla yazılmakta ve
  düzeltilene kadar kaydedilmemektedir. Uyarı kutuları ise kaydetmeyi engellememektedir (bkz.
  [Uyarı kutuları](#warnings)).
- Kaydetmeden çıkılmak, başka desteye veya gruba geçilmek istendiğinde uygulama onay istemektedir.
  **Tamam** değişiklikleri bırakmakta, **İptal** ekranda kalmaktadır.
- Kaydedilen ayarlar deste listesinde ve çalışma ekranında hemen geçerli olmaktadır. FSRS açıkken
  bazı kayıtlar kartların hafıza durumunu yeniden hesapladığı için biraz sürebilmektedir.

Ayar grubu komutlarının bazıları **Kaydet** beklenmeden uygulanmaktadır; bkz. [Ayar grupları](#presets).

<a id="warnings"></a>
## Uyarı kutuları

Bazı alanların altında renkli bir kutu çıkmaktadır. Bu kutular öneri niteliğindedir ve kaydetmeyi
engellememektedir:

| Uyarı | Ne zaman çıkar? |
| --- | --- |
| Son öğrenme adımı mezuniyet aralığından uzun | Klasik zamanlayıcıda son adım, mezuniyet aralığından uzunsa. |
| Kolay aralığı mezuniyet aralığından kısa | **Kolay**, kartı **İyi**'den daha erken getirecekse. |
| FSRS açıkken bir gün veya daha uzun adımlar önerilmez | FSRS açıkken son öğrenme veya yeniden öğrenme adımı 1 gün ya da daha uzunsa. |
| Son yeniden öğrenme adımı en az aralıktan uzun | Klasik zamanlayıcıda **En az aralık** bu kartlar için bir şey değiştirmeyecekse. |
| Rastgele ekleme | **Ekleniş sırası** **Rastgele** seçildiğinde (bilgi). |
| Düşük / yüksek hedef | Hedeflenen hatırlama oranı 0,80'in altında veya 0,95'in üstündeyse. |
| Parametreler bir aydan uzun süredir optimize edilmedi | Son optimizasyondan 30 gün geçtiyse (bilgi). |
| On dakikanın üzerindeki süreler | **En fazla cevap süresi** 600 saniyeden uzunsa. |
| En az bir gün Normal kalmalı | Kolay günlerde hiç **Normal** gün kalmadıysa. |
| Değişiklik yalnızca bundan sonra hesaplanan aralıkları etkiler | Kolay günler değiştirildiğinde (bilgi). |
| En fazla aralık kısa | **En fazla aralık** 180 günden kısaysa; 50'nin altında kırmızı. |

## İlgili konular

- [Temel kavramlar](02-key-concepts.md)
- [Desteler](04-decks.md)
- [Çalışma ekranı](05-studying.md)
- [FSRS](07-fsrs.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [Ayarlar](16-settings.md)

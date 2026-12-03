---
id: browser
title: Kartlarım ve arama
summary: Kartlarım ekranında kartları bulma, filtreleme ve toplu düzenleme; arama terimleri ve Kart bilgisi ekranı.
order: 10
web_path: /yardim/kartlarim-ve-arama
app_help: help?article=browser
app_screens:
  - "Kartlarım — app/browser.tsx (parçaları components/browser/)"
  - "Kart bilgisi — app/card-info.tsx (çalışma ekranının ⋮ menüsünden)"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---


# Kartlarım ve arama

**Kartlarım**, koleksiyondaki kartların listelendiği, arandığı ve toplu olarak değiştirildiği
ekrandır. Taşıma, etiketleme, bayraklama, askıya alma ve silme işlemleri
bu ekranda yapılabilmektedir. Uygulama İngilizceyken ekranın adı **Card
Browser**'dır.

<a id="open-browser"></a>
## Kartlarım'ı açma

- **Desteler** sekmesinin alt çubuğundaki **Kartlarım** bütün koleksiyonu açmaktadır.
- Deste satırındaki **•••** › **Kartlara göz at** o desteyi ve alt destelerini
  açmaktadır.
- **İstatistikler**'deki **Eklenenler** grafiğinde bir sütuna dokunmak, o günlerde eklenen kartları
  arama kutusu doldurulmuş olarak açmaktadır.
- Bir kısayol `tusankim://x-callback-url/search?query=…` bağlantısıyla Kartlarım'ı bir aramayla
  açabilmektedir. Bkz. [Kısayollar ve otomasyon](18-shortcuts-and-automation.md).

Ekrandan sol üstteki geri düğmesiyle veya ekranın sol kenarından sağa kaydırılarak çıkılmaktadır.

> **Web sürümünde:** Pencere genişse (en az 768 piksel) çalışma ekranının solunda kenar çubuğu
> görünmekte, altındaki **Kartlarım** düğmesi ekranı çalışılan destede açmaktadır. iPhone'da bu
> kenar çubuğu bulunmamaktadır.

<a id="browser-layout"></a>
## Ekranın düzeni
<!-- Uygulamada: Kartlarım başlığının sağındaki ⓘ (yeni, app/browser.tsx:893) → help.browser.sheet → "Daha fazla bilgi" bu bölüm -->

1. **Deste seçici ve sayaç:** Görüntülenen desteyi (**Tüm koleksiyon** veya deste adı) ve listedeki
   kart sayısını göstermektedir. Yanında **＋ Yeni kart** ve **⋮** düğmeleri bulunmaktadır.
2. **Arama kutusu:** Yazıldıkça liste süzülmektedir. **✕** aramayı temizlemekte, **?** arama
   terimlerini açmaktadır.
3. **Filtre çipleri:** **Tümü**, **İşaretli** ve o an açık olan filtreler.
4. **Liste:** Her satırda kartın sorusu, destesi ve durum etiketi (**Öğrenme** veya **Tekrar**; yeni
   kartlarda etiket yoktur) görünmektedir. Yıldız notun işaretli olduğunu, renkli bayrak kartın
   bayrağını, duraklatma simgesi kartın askıda olduğunu göstermektedir. Askıdaki ve gömülü kartların
   satırları farklı bir zemin rengiyle ayrılmaktadır.

- Bir satıra dokunulduğunda satır açılmakta ve cevap, **Aralık**, **Kolaylık**, **Sonraki gösterim**
  ile **Askıya al** düğmesi görünmektedir.
- Kalem simgesi kartı düzenleyicide açmaktadır. Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).
- Bir satırı basılı tutmak seçimi başlatmaktadır. Bkz. [Kart seçme](#selecting).
- Liste aşağı çekilerek yenilenmekte, kaydırıldıkça sonraki kartlar yüklenmektedir.

<a id="deck-and-filters"></a>
## Deste seçimi ve filtreler

Deste seçiciden bir deste seçildiğinde liste yerinde güncellenmekte, arama ve filtreler
korunmaktadır. Alt desteler her zaman dahildir. **Tüm koleksiyon** bütün kartları göstermekte,
**＋** ile buradan yeni deste de oluşturulabilmektedir. Sayaç, deste, filtreler ve aramanın birlikte
bulduğu kart sayısını göstermektedir.

Filtreler **⋮** menüsünde yer almaktadır:

| Menü öğesi | Ne gösterir? |
| --- | --- |
| **İşaretlileri filtrele** | İşaretli (yıldızlı) notların kartları. **İşaretli** çipi de aynı işi yapar. |
| **Askıdakileri filtrele** | Askıya alınmış kartlar. |
| **Etikete göre filtrele** | Seçilen etiketlerden **herhangi birini** taşıyan notlar; alt etiketler dahildir. Yalnızca seçili destedeki etiketler listelenir. |
| **Bayrağa göre filtrele** | Açılan listeden seçilen bayraklardan herhangi biri olan kartlar. **Bayrak yok** da bir seçenektir; hiçbiri seçilmezse liste boş kalır. |

Açık her filtre arama kutusunun altında bir çip olarak görünmekte ve çipteki **×** o filtreyi
kaldırmaktadır. **Tümü** bütün filtreleri kaldırmakta, aramayı ve deste seçimini ise
değiştirmemektedir.

> **Dikkat:** Deste seçici ile aramaya yazılan `deck:` terimi birlikte uygulanmaktadır. Bir deste
> seçiliyken başka bir deste `deck:` ile arandığında sonuç çıkmamaktadır; bu durumda önce **Tüm
> koleksiyon** seçilmelidir.

<a id="cards-and-notes"></a>
## Kart ve not görünümü

Görünüm **⋮ › Seçenekler › Görünüm** bölümünden **Kartlar** veya **Notlar** olarak seçilmektedir.

- **Kartlar:** Her kart ayrı bir satırdır; ters kartlı bir not iki satır
  olmaktadır.
- **Notlar:** Her not tek satırdır. Satırda notun ilk kartı ve not türü görünmekte, sayaç notları
  saymaktadır. Bu görünümde yapılan her işlem notun **bütün kartlarına** uygulanmaktadır. Bayrak ve
  askı işaretleri satırda gösterilmemektedir.

Aynı penceredeki **Yanıt önizlemesini göster** her satıra cevabın kısa bir parçasını eklemekte,
**Zamanlama ayrıntıları** ise "Son: … · Sonraki: …" satırını açıp kapatmaktadır. Seçimler
hatırlanmaktadır. Varsayılan olarak açık olan **Görsel önizlemeleri göster** seçeneği görselli
satırlarda küçük resim göstermektedir. Küçük resme dokunulduğunda veya basılı tutulduğunda kart
önizlemesi doğrudan açılmakta, web'de sağ tıklama da aynı işi yapmaktadır. Önizlemede Kart Ekle'deki
gibi **Soru / Cevap** arasında geçilmekte ve her yüzün metni ile bütün görselleri kartın şablonuna
göre gösterilmektedir. Önizleme kapatıldığında arama, filtreler ve listedeki konum korunmaktadır.
Bu seçenek Kartlar ve Notlar görünümlerinde geçerlidir. Satırların yazı boyutu **Ayarlar**'daki
**Kart tarayıcısı › Yazı ölçeği** ile değiştirilmektedir.

<a id="sorting-and-columns"></a>
## Sıralama ve sütunlar

Sıralama **⋮ › Görüntüleme sırasını değiştir** ile **Artan** veya **Azalan** yön ve bir ölçüt
seçilerek belirlenmektedir. Seçim hatırlanmaktadır.

| Ölçüt | Neye göre sıralar? |
| --- | --- |
| **Sıralama alanı** | Notun sıralama alanı (çoğu not türünde ilk alan), alfabetik |
| **Kart türü** | Notun kaçıncı kartı olduğu (Kart 1, Kart 2…); Notlar görünümünde **Kart sayısı** |
| **Vade** | Önce yeni kartlar (konumlarına göre), sonra öğrenme, sonra tekrar kartları (vade gününe göre); Notlar görünümünde **En yakın vade** |
| **Deste** | Deste adı |
| **Oluşturulma** / **Değiştirilme** | Notun eklendiği zaman / kartın son değiştiği zaman |
| **Aralık**, **Kolaylık**, **Unutma sayısı**, **Tekrar sayısı** | Kartın bu değeri; Notlar görünümünde ortalama veya toplam |

Satırların düzeni sabittir ve sütun eklenip çıkarılamamaktadır; **Seçenekler**'den yalnızca görsel
ve yanıt önizlemeleri ile zamanlama ayrıntıları açılıp kapatılabilmektedir.

<a id="selecting"></a>
## Kart seçme ve toplu işlemler
<!-- Uygulamada: seçim çubuğundaki "Diğer" sayfasının altındaki "Daha fazla bilgi" (yeni, components/browser/BrowserMenus.tsx:224) → bu bölüm -->

1. Bir satır basılı tutulur; seçim başlar ve satır seçilir.
2. Eklenecek veya çıkarılacak satırlara dokunulur. Hepsini seçmek için **⋮ › Tümünü seç**
   kullanılır.
3. Alttaki çubuktan bir işlem seçilir: **Deste**, **Askı**, **Bayrak** veya **Diğer**.
4. İşlem bitince çubuğun solundaki **×** ile seçim kapatılır.

Liste kaydırıldıkça yüklendiği için uzun listelerde menüde **Yüklenenleri seç (N)** yazmakta ve
yalnızca yüklenmiş satırlar seçilmektedir. Bütün kartları seçmek için önce listenin sonuna
kaydırılması gerekmektedir.

**Diğer** menüsünde **Askıya al / askıdan çıkar**, **Göm / gömmeden çıkar**, **Not türünü
değiştir**, **Desteyi değiştir**, **Yeniden konumlandır**, **Vade tarihini ayarla**, **Etiketleri
düzenle**, **Şimdi derecelendir**, **Kartları sıfırla…**, **Önizle**, **Kartları dışa aktar** ve
**Notları sil** bulunmaktadır. Bu işlemler aşağıdaki bölümlerde anlatılmaktadır.

- Açıp kapatan işlemler (askı, gömme, bayrak) **en son dokunulan kartın** durumuna bakmaktadır: o
  kart askıdaysa bütün seçim askıdan çıkarılmakta, değilse hepsi askıya alınmaktadır.
- Hazır TUS kart paketindeki kartlar başka desteye taşınamaz, not türleri değiştirilemez,
  kartlar dışa aktarılamaz ve silinemez. Uygulama bu durumu **Katalog Korumalı** mesajıyla
  bildirmektedir. Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="undo"></a>
### Geri alma

| İşlem | Nasıl geri alınır? |
| --- | --- |
| **Notları sil** | Silmeden sonraki mesajda **Geri al** |
| **Not türünü değiştir** | Değişiklikten sonraki mesajda **Geri al** |
| **Desteyi değiştir** | Ekrandan çıkmadan **⋮ › Geri al: Deste güncelleme** (son taşıma) |
| **Yeniden konumlandır** | Pencere yeniden açıldığında **Geri al** (son konumlandırma) |

Askı, gömme, bayrak ve etiket değişiklikleri aynı işlemin tersi yapılarak düzeltilmektedir. **Vade
tarihini ayarla**, **Kartları sıfırla** ve **Şimdi derecelendir** geri alınamamaktadır.

> **Anki'den farkı:** Kartlarım'da genel bir geri alma komutu bulunmamakta, yalnızca yukarıdaki
> işlemler geri alınabilmektedir. **Bul ve değiştir** ile **Etiketi yeniden adlandır** önce bir yedek
> almaktadır; bu işlemler o yedeğin **Yedekler**'den geri yüklenmesiyle geri alınmaktadır. Masaüstü
> Anki'deki sütun seçimi ve kayıtlı aramalar bulunmamaktadır.

<a id="note-tools"></a>
## Bul ve değiştir, yinelenenler, etiketi yeniden adlandırma

- **Bul ve değiştir** (⋮ veya Diğer): **Bul**, **Şununla değiştir** ve **Konum** (tüm alanlar,
  etiketler veya bir alan) seçilir. Not seçiliyse yalnızca seçili notlar, değilse bütün
  koleksiyon değişmektedir. **Büyük/küçük harfi yok say** açık, **Düzenli ifade** kapalı
  başlamaktadır. Onay penceresi kaç notun değişeceğini göstermekte, değişiklik önce yedek alınarak
  tek seferde yapılmaktadır. Geçersiz bir düzenli ifade hiçbir şeyi değiştirmemektedir. Kilitli TUS
  kataloğu notları atlanmaktadır.
- **Yinelenenleri bul** (⋮): Bir alan seçilir ve gerekirse aramayla daraltılır; aynı metni
  taşıyan notlar gruplanmaktadır. Bir gruba dokunulduğunda o notlar listede gösterilmekte,
  **Yinelenenleri etiketle** ise onlara önce onay isteyerek `duplicate` etiketini eklemektedir.
- **Etiketi yeniden adlandırma:** **Etikete göre filtrele** listesinde etikete basılı tutulur. Alt
  etiketler de değişmekte, var olan bir ad verildiğinde iki etiket birleşmektedir. Boşluk içeren ad
  kabul edilmemektedir. Onay penceresi kaç notun değişeceğini göstermekte ve işlemden önce yedek
  alınmaktadır.

<a id="change-deck"></a>
## Desteyi değiştirme

1. Kartlar seçilir ve çubukta **Deste**'ye (veya **Diğer › Desteyi değiştir**'e) dokunulur.
2. **Seçili Kartların Destesi** listesinden hedef seçilir. Üstteki kutuyla desteler
   süzülebilmekte, **＋** ile yeni deste oluşturulup hemen seçilebilmektedir.

Kartlar onay sorulmadan taşınmakta, vade ve aralıkları değişmemektedir. Filtrelenmiş desteler ve TUS
kart paketinin desteleri hedef olarak listelenmemektedir. FSRS kullanılıyorsa taşınan kartların
hafıza bilgisi yeni destenin ayarlarıyla yeniden hesaplanmaktadır.

<a id="change-note-type"></a>
## Not türünü değiştirme

Kartlar seçilir, **Diğer › Not türünü değiştir**'e dokunulur ve yeni not türü seçilir. Alanlar ve
kartlar önce adına, sonra sırasına göre eşleştirilmektedir; karşılığı olmayan kartlar silinecekse
uygulama önce onay istemekte, işlemden sonra **Geri al** sunmaktadır. Ayrıntılar:
[Not türleri ve kart şablonları](09-note-types.md#change-note-type).

<a id="tags"></a>
## Etiketleri düzenleme

1. Kartlar seçilir ve **Diğer › Etiketleri düzenle**'ye dokunulur.
2. **Seçili notların etiketleri** penceresinde işaretli görünenler, seçili notların **hepsinde**
   ortak olan etiketlerdir.
3. İşaretlenen etiket bütün seçili notlara eklenmekte, işareti kaldırılan etiket hepsinden
   çıkarılmaktadır. Yalnızca bazı notlarda bulunan etiketler işaretsiz görünmekte ve
   değişmemektedir.
4. Yeni etiket için **＋**'ya dokunulur (birden fazla etiket boşlukla ayrılır), ardından **Onayla**
   seçilir.

Etiket nota aittir; bu nedenle bir kartın etiketinin değiştirilmesi aynı notun bütün kartlarını
etkilemektedir.

<a id="flags-and-marks"></a>
## Bayraklar ve işaret

Kartlar seçilir, çubukta **Bayrak**'a dokunulur ve bir renk seçilir; **Bayrak yok** bayrağı
kaldırmaktadır. En son dokunulan kartta zaten bulunan bayrak seçildiğinde bayrak bütün seçimden
kalkmaktadır. Bayrak adları değiştirilememektedir.

| Arama | Bayrak | Arama | Bayrak |
| --- | --- | --- | --- |
| `flag:0` | Bayrak yok | `flag:4` | Mavi bayrak |
| `flag:1` | Kırmızı bayrak | `flag:5` | Pembe bayrak |
| `flag:2` | Turuncu bayrak | `flag:6` | Turkuaz bayrak |
| `flag:3` | Yeşil bayrak | `flag:7` | Mor bayrak |

**İşaret** (yıldız) notun `marked` etiketidir. Kartlarım'da işaret düğmesi bulunmamaktadır; not
çalışma ekranında **⋮ › Notu işaretle** ile veya **Etiketleri düzenle** ile `marked` etiketi
eklenerek işaretlenmektedir. İşaretli notlar **İşaretli** çipiyle veya `tag:marked` aramasıyla
bulunmaktadır.

<a id="suspend-and-bury"></a>
## Askıya alma ve gömme

- **Askıya almak:** Çubuktaki **Askı**, **Diğer › Askıya al / askıdan çıkar** veya açılmış satırdaki
  **Askıya al** düğmesi kullanılmaktadır. Askıdaki kart **Askıdan çıkar**'a dokunulana kadar
  çalışmada gösterilmemektedir.
- **Gömmek:** **Diğer › Göm / gömmeden çıkar** kullanılmaktadır. Gömülü kart yalnızca o gün kenara
  konmakta ve sonraki çalışma günü kendiliğinden dönmektedir. Askıdaki kartlar gömülmemektedir.

<a id="reposition"></a>
## Yeni kartların sırasını değiştirme

Her yeni kartın bir **konum** numarası bulunmaktadır. Deste seçeneklerinin **Görüntüleme sırası**
kartında konuma göre bir sıra seçiliyse (ör. **Artan konum**) yeni kartlar bu numaralara göre
gelmektedir. Bkz. [Deste seçenekleri](06-deck-options.md).

1. Yeni kartlar seçilir ve **Diğer › Yeniden konumlandır**'a dokunulur.
2. **Başlangıç konumu** ve **Adım** yazılır: ilk not başlangıç numarasını, sonraki her not bir adım
   fazlasını almaktadır. İstenirse **Sırayı rastgele yap** işaretlenir.
3. **Mevcut kartların konumunu kaydır** işaretliyse başlangıçtaki ve sonrasındaki diğer yeni kartlar
   seçilen kart sayısı × adım kadar geriye itilmekte ve numaralar çakışmamaktadır. Pencere her
   açıldığında bu kutu işaretli gelmektedir; kaydırma istenmiyorsa işaret kaldırılır.
4. **Uygula** düğmesine dokunulur.

- Yalnızca yeni kartlar etkilenmektedir; seçimde yeni kart yoksa **Yeni kart yok** mesajı
  çıkmaktadır. Aynı notun kartları aynı konumu almaktadır.
- Kartlar listedeki sıralarıyla numaralanmaktadır; kartlar tek tek seçildiyse en son dokunulan kart
  başa alınmaktadır. Belirli bir sıra için önce liste sıralanmalı, ardından **⋮ › Tümünü seç** ile
  seçim yapılmalıdır.
- **Başlangıç konumu** ve **Adım** her seferinde 1'den başlamakta, **Sırayı rastgele yap** ise
  hatırlanmaktadır.

<a id="set-due-date"></a>
## Vade tarihini ayarlama

1. Kartlar seçilir ve **Diğer › Vade tarihini ayarla**'ya dokunulur.
2. Gün sayısı yazılıp **Uygula**'ya dokunulur:
   - `0` bugün, `1` yarın, `5` beş gün sonra anlamına gelmektedir.
   - `3-7` her karta 3 ile 7 gün arasında rastgele bir gün vermekte ve yük günlere yayılmaktadır.
   - Sona `!` eklendiğinde (`7!`) kartın aralığı da bu gün sayısına ayarlanmaktadır. FSRS açıkken
     `!` etkisizdir; aralık, karta son bakılan günden yeni vadeye kadar geçecek süreye göre
     belirlenmektedir.

Eksi sayı ve boşluk kabul edilmemekte, hatalı yazımda **Geçersiz vade** mesajı çıkmaktadır. Yeni
kartlar dahil bütün seçili kartlar belirlenen günde vadesi gelen **tekrar kartı** olmaktadır. Yeni kartın eski
konumu saklanmakta ve kart sıfırlandığında bu konuma dönebilmektedir. İşlem tekrar geçmişine **El
ile** satırı olarak yazılmakta ve geri alınamamaktadır.

<a id="forget-and-reset"></a>
## Kartları sıfırlama

**Diğer › Kartları sıfırla…** seçili kartları yeniden **Yeni** yapmaktadır (Anki'de "Reset").

- **Mümkünse ilk sırasına geri koy** (varsayılan açık): Kart ilk çalışılmadan önceki konumuna
  dönmekte, bu konum bilinmiyorsa yeni kartların sonuna eklenmektedir.
- **Tekrar ve unutma sayılarını sıfırla** (varsayılan kapalı): Sayaçları da sıfırlamaktadır.

**Sıfırla**'ya dokunulduğunda aralık, kolaylık ve FSRS hafıza bilgisi silinmekte; filtrelenmiş
destedeki kartlar kendi destelerine dönmektedir. Tekrar geçmişi korunmaktadır. Seçimler bir sonraki
kullanım için hatırlanmaktadır. İşlem geri alınamamaktadır.

<a id="grade-now"></a>
## Şimdi derecelendirme

**Diğer › Şimdi derecelendir** seçili kartları çalışma ekranında cevaplanmış gibi işlemektedir:
**Tekrar**, **Zor**, **İyi** veya **Kolay**'a dokunulduğu anda her kart zamanlanmaktadır. Bu cevaplar
istatistiklerde gerçek tekrar sayılmakta ve geri alınamamaktadır.

<a id="preview-and-export"></a>
## Önizleme ve dışa aktarma

- **Diğer › Önizle** kartları çalışma sırasında göründükleri gibi göstermektedir. **Cevap** /
  **Soru** ile yüz değiştirilmekte, **Önceki** / **Sonraki** ile kartlar arasında gezinilmekte ve
  önizleme aşağı kaydırılarak kapatılmaktadır.
- **Diğer › Kartları dışa aktar** (Notlar görünümünde **Notları dışa aktar**) seçimi **Dışa aktar**
  ekranında açmaktadır. Bkz. [İçe ve dışa aktarma](14-import-export.md).

<a id="delete-notes"></a>
## Notları silme

1. Kartlar seçilir ve **Diğer › Notları sil**'e dokunulur.
2. Onay penceresinde **Notları sil**'e dokunulur.

Silme **not** düzeyindedir: seçilen kartın notu ve o notun seçilmemiş kardeş kartları da
silinmektedir. Hemen sonra çıkan **Silindi** mesajındaki **Geri al** her şeyi geri getirmekte,
mesaj **Bitti** ile kapatıldıktan sonra ise geri alma olanağı kalmamaktadır. Tekrar geçmişi
silinmemektedir.

<a id="create-filtered-deck"></a>
## Aramadan filtrelenmiş deste oluşturma

**⋮ › Filtrelenmiş deste oluştur** ekrandaki deste seçimini, filtreleri ve aramayı tek bir aramada
birleştirmekte ve filtrelenmiş deste formunu bu aramayla Kartlarım'ın üzerinde açmaktadır.
**Oluştur** yeni destenin **Genel bakış** ekranını açmakta; form **×** ile kapatıldığında Kartlarım
bırakıldığı gibi kalmaktadır. Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

<a id="search-basics"></a>
## Arama: temel kullanım

- Düz kelimeler notun **alanlarındaki metinde** (soru, cevap ve diğer alanlar) aranmaktadır.
  Kelimenin parçası da eşleşmektedir: `kalp`, "kalpte"yi de bulmaktadır. Düz arama
  büyük/küçük harfe bakmamaktadır; Türkçe harflerde de böyledir: `ŞOK`, "şok"u bulmaktadır
  (bkz. [Türkçe harfler](#search-turkish)).
- Etiketler, deste adları ve konu düz kelimeyle aranmamaktadır; bunlar için `tag:` ve `deck:`
  kullanılmaktadır.
- Birden fazla kelime yazıldığında kartta hepsinin bulunması gerekmektedir. Kelimeleri yan yana
  aramak için tırnak kullanılmaktadır: `"beta bloker"`.
- Arama eksikse (örneğin `is:` yazılıp devamı getirilmediyse) kutunun altında **Son geçerli sonuçlar
  gösteriliyor.** yazmakta ve liste değişmemektedir.
- **?** sık kullanılan terimleri açmaktadır; dokunulan terim aramaya eklenmektedir. `deck:` gibi değer
  isteyen terimlerde açılan kutuya ad yazılıp **Aramaya ekle**’ye dokunulmaktadır. Filtre, mevcut
  aramadaki bütün alternatiflere uygulanmaktadır.
- Bir kelimenin ortasından biçimlendirme geçiyorsa (yalnızca birkaç harfi kalın gibi) kelime yalnızca
  notun sıralama alanında bulunmaktadır.

<a id="search-syntax"></a>
## Arama terimleri
<!-- Uygulamada: Kartlarım › arama kutusundaki ? (app/browser.tsx:978-986) → "Arama nasıl çalışır?" (components/browser/SearchHelpModal.tsx) → "Daha fazla bilgi" (yeni) bu bölüm -->

| Terim | Anlamı | Örnek |
| --- | --- | --- |
| `deck:ad` | Deste ve alt desteleri; boşluklu ad tırnağa alınır, alt deste `::` ile yazılır | `deck:"Farmakoloji::Otonom"` |
| `deck:current` | Son çalışmak için seçilen deste | `deck:current is:due` |
| `deck:filtered` | Bir filtrelenmiş destede bulunan kartlar | `-deck:filtered` |
| `tag:ad` | Etiket ve alt etiketleri | `tag:farmakoloji` |
| `tag:none` | Etiketi olmayan notlar | `tag:none` |
| `note:ad` | Not türü (kayıtlı adıyla, bkz. aşağısı) | `note:Basic` |
| `card:n` | Notun kaçıncı kartı | `card:2` |
| `preset:ad` | Destenin ayar grubu | `preset:"TUS Kartları"` |
| `is:new` / `is:learn` / `is:review` | Yeni durumundaki / öğrenme / tekrar kartları. Yeniden öğrenme son ikisine de girer. | `is:learn` |
| `is:due` | Vadesi gelmiş tekrarlar ve önden gösterim süresine giren öğrenme kartları | `is:due` |
| `is:suspended` / `is:buried` | Askıdaki / gömülü kartlar | `-is:suspended` |
| `flag:n` | Bayrak numarası (0 bayraksız, 1–7) | `flag:1` |
| `added:n` | Son n günde eklenen kartlar | `added:7` |
| `edited:n` | Son n günde düzenlenen notlar | `edited:3` |
| `rated:n` | Son n günde cevaplanan kartlar | `rated:1` |
| `rated:n:d` | d düğmesiyle cevaplanan (1 **Tekrar**, 2 **Zor**, 3 **İyi**, 4 **Kolay**) | `rated:7:1` |
| `introduced:n` | İlk kez son n günde çalışılan kartlar | `introduced:7` |
| `resched:n` | Vadesi son n günde elle değiştirilen kartlar | `resched:1` |
| `prop:ivl` | Aralık (gün) | `prop:ivl>=21` |
| `prop:due` | Vadeye kalan gün (0 bugün, eksi gecikmiş) | `prop:due<=3` |
| `prop:reps` / `prop:lapses` | Tekrar / unutma sayısı | `prop:lapses>=5` |
| `prop:ease` | Kolaylık (2.5 = %250; yeni kartlar 0 sayılır) | `prop:ease<2` |
| `prop:pos` | Yeni kartın konumu | `prop:pos<=100` |
| `prop:s` / `prop:d` / `prop:r` | FSRS hafıza gücü (gün) / zorluk (0–1) / hatırlanabilirlik (0–1) | `prop:r<0.8` |
| `nc:kelime` | Türkçe harf ve aksan farkını yok sayar | `nc:bobrek` |
| `w:kelime` | Yalnızca tam kelime | `w:kas` |
| `*` / `_` | Herhangi bir dizi / tek karakter | `hipo*emi` |
| `alan:metin` | Alanın tamamı; parçası için `*` eklenir | `front:*kalp*` |
| `alan:` | Boş alan | `back:` |
| `re:ifade` | Düzenli ifade (boşluk içeriyorsa tırnakla) | `"re:\d+ mg"` |
| `nid:` / `cid:` | Not / kart numarası (Kart bilgisinde yazar) | `cid:1712345678901` |

- `prop:` terimleri `=`, `!=`, `<`, `<=`, `>`, `>=` ile yazılmaktadır. Ondalık için virgül değil
  nokta kullanılmaktadır: `prop:d>0.7`.
- Günler çalışma gününe göre sayılmaktadır: `rated:1` bugün anlamına gelmektedir. Bkz.
  [Temel kavramlar](02-key-concepts.md#study-day).
- Kart bilgisindeki yüzdeler FSRS terimlerine 0–1 aralığında yazılmaktadır: **Zorluk** %70 için
  `prop:d>0.7` kullanılmaktadır.
- Yeniden öğrenilen kartlar `is:learn is:review` ile bulunmaktadır. `is:buried-manually`,
  `is:buried-sibling` ve `sc:` (boşluk doldurma işaretlerini okuyarak aramaktadır) da çalışmaktadır.
  `mid:`, `did:`, `dupe:`, `has-cd:` gibi ileri terimler uygulamada gösterilmeyen numaralar
  istediği için çoğu kullanıcıya gerekmemektedir.

<a id="search-combining"></a>
## Terimleri birleştirme

| Yazım | Anlamı | Örnek |
| --- | --- | --- |
| boşluk | Hepsi birden | `deck:Farmakoloji is:due` |
| `or` | Herhangi biri | `tag:antibiyotik or tag:antiviral` |
| `-` | Hariç tut | `-is:suspended` |
| `( )` | Gruplama | `deck:Farmakoloji (flag:1 or flag:2)` |
| `"…"` | Boşluklu değer veya ifade | `"deck:TUS Kartları"` |
| `\` | Sonraki karakteri düz metin yapar | `2\:1` |

Metindeki iki nokta üst üste bir alan araması başlatmaktadır: `2:1` yazıldığında "2" adlı bir alan
aranmakta ve tırnak bunu değiştirmemektedir; oranlar `2\:1` biçiminde yazılmalıdır. Yanlış yazılmış
bir terim adı (`dekc:`) da alan adı sayılmakta ve uyarı vermeden sonuçsuz kalmaktadır.

<a id="search-turkish"></a>
## Türkçe harfler
<!-- Uygulamada: Kartlarım boş sonuç ipucu help.browser.noResultsTip (yeni, app/browser.tsx:1050-1053) → bu bölüm -->

- Düz arama büyük/küçük harfe bakmamaktadır: `BÖBREK` ile `böbrek` aynı kartları bulmakta; I, İ, ı
  ve i tek harf sayılmaktadır (`SIK`, "sık"ı bulmaktadır). Aksanları yok saymak için `nc:`
  kullanılmaktadır: `nc:bobrek`, "böbrek"i de bulmaktadır.
- **ç, ğ, ö, ş, ü** karttaki gibi yazılmalıdır: `cografya`, "Coğrafya"yı bulmamaktadır. Harf farkını
  yok saymak için kelimenin başına `nc:` eklenmektedir: `nc:cografya`. Alan aramasında bu yazım
  `front:nc:*cografya*` şeklindedir.
- Deste seçicideki **Desteleri filtrele** kutusu farklı çalışmaktadır: bu harfleri kendiliğinden
  yok saymakta ve kelime başlarıyla eşleşmektedir.

<a id="search-stored-names"></a>
## Not türü, alan ve kart adları

Türkçe arayüz hazır not türlerinin adlarını çevirmekte, arama ise kayıtlı (İngilizce) adları
kullanmaktadır:

| Ekranda | Aramada |
| --- | --- |
| Temel | `note:Basic` |
| Temel (ve ters kart) | `note:"Basic (and reversed card)"` |
| Boşluklu | `note:Cloze` |
| **Ön** / **Arka** alanı | `front:` / `back:` |
| **Metin** alanı | `text:` |
| Kart 1, Kart 2 | `card:1`, `card:2` |

Kullanıcının oluşturduğu not türleri ve alanlar düzenleyicide görünen adla aranmaktadır. Kartlarım'daki
konu adı (ör. "Genel") aranamamaktadır.

<a id="search-differences"></a>
## Aramanın Anki'den farkları

> **Anki'den farkı:**
> - "Aramada aksanları yok say" ayarı bulunmamaktadır; bunun yerine `nc:` kullanılmaktadır.
> - Düzenli ifadeler yaygın Anki sınıflarını ve baştaki `i`, `m`, `s` bayraklarını desteklemektedir;
>   Rust’ın ileri düzey ifade özelliklerinde farklar bulunmaktadır.
> - Uygulamayı dondurabilen `(a+)+` gibi iç içe sınırsız tekrarlar geçersiz arama sayılmaktadır.
> - `dupe:` ilk alanı biçimlendirmesiz hâliyle tam olarak karşılaştırmaktadır.
> - Türkçe arayüzde görünen not türü ve alan adları aranmamakta, kayıtlı adlar kullanılmaktadır.

<a id="card-info"></a>
## Kart bilgisi
<!-- Uygulamada: Çalışma ekranı › ⋮ (Kart ve not seçenekleri) veya Araçlar › Kart bilgisi (components/CardOptionsMenu.tsx:360-362); ekranın ⓘ'si (yeni, app/card-info.tsx:207) → help.cardInfo.sheet → bu bölüm -->

Kart bilgisi, ekrandaki kartın bütün ayrıntılarını göstermektedir. Ekran, çalışma ekranında üstteki
**⋮** düğmesine (ayarlara göre dişli **Araçlar** düğmesine) dokunulup **Kart bilgisi** seçilerek
açılmaktadır. Kartlarım'da tek kart seçilip **Diğer › Kart bilgisi**'ne veya açılmış bir satırdaki
**ⓘ Kart bilgisi**'ne dokunularak da açılabilmektedir (not görünümünde notun ilk kartı
açılmaktadır).
Ekran aşağı kaydırılarak veya **Geri**'ye dokunularak kapatılmaktadır.

| Bölüm | Gösterdikleri |
| --- | --- |
| **Genel bilgi** | **Deste**, **Not türü**, **Oluşturulma** (notun eklendiği gün), **Değiştirilme** (kartın son değiştiği gün), **Kart ID** ve **Not ID** (aramada `cid:`, `nid:`) |
| **Etiketler ve bayrak** | Notun etiketleri ve kartın bayrağı (**Bayrak yok**) |
| **Zamanlama** | **Kart durumu** (Yeni, Öğrenme, Tekrar, Yeniden öğrenme), **Sıra** (şu an nerede beklediği: askıda, gömülü veya durumuyla aynı), **Sonraki gösterim**, **Aralık**, **Kolaylık** (yalnızca FSRS kapalıyken), **Tekrar sayısı**, **Unutma sayısı** |
| **FSRS hafıza durumu** | Ayrıntılar tablonun altındadır |
| **Teknik bilgi** | **İlk çalışma**, **Son çalışma**, **Ortalama süre** ve **Toplam süre** (yalnızca gerçek cevaplar), **Kart şablonu** (#2 = notun ikinci kartı) |
| **Çalışma geçmişi** | Eskiden yeniye her kayıt: **Tarih**, **Yanıt**, **Aralık**, **Kolaylık**, **Süre**, **Tür** |

**FSRS hafıza durumu**, kartın kayıtlı FSRS bilgisi varsa veya FSRS açıkken kart yeni değilse
görünmektedir. Kayıtlı bilgi yoksa değerler tekrar geçmişinden hesaplanmakta, ekranın açılması
kartı değiştirmemektedir.

- **Hafıza gücü (stability):** Hatırlama olasılığının %90'a düşmesi için geçecek tahmini gün sayısı.
- **Zorluk:** %0–100 arasında bir değer; yüksek değer kartın kullanıcı için zor olduğunu
  göstermektedir.
- **Hatırlanabilirlik:** Kartın şu anda hatırlanma olasılığı.
- **Hedeflenen hatırlama:** Kart için hedeflenen hatırlama oranı (0.90 = %90); karta kayıtlıysa
  görünmektedir.

**Çalışma geçmişi**ndeki **Tür** sütunu **Öğrenme**, **Tekrar**, **Yeniden öğrenme**,
**Filtrelenmiş** veya **El ile** değerini almaktadır. **El ile** satırları vade ayarlama ve sıfırlama
kayıtlarıdır; **Yanıt** sütununda `0` görünmekte ve bu satırlar cevap sayılmamaktadır. FSRS ile
verilen cevaplarda **Kolaylık** sütunu kartın o anki zorluğuna bağlı bir değer göstermektedir.
Başlıktaki sayı bu kayıtların hepsini saymaktadır.

Not **Sürekli Unutulan Kart** olarak etiketlendiyse en üstte **Sürekli Unutulan Kart nedir?**
kutusu çıkmaktadır. Bkz. [Temel kavramlar](02-key-concepts.md#leeches-and-siblings) ve [FSRS](07-fsrs.md).

## İlgili konular

- [Kart ekleme ve düzenleme](08-adding-and-editing.md)
- [Not türleri ve kart şablonları](09-note-types.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [Çalışma ekranı](05-studying.md)
- [FSRS](07-fsrs.md)

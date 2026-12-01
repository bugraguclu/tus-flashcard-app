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

**Kartlarım**, koleksiyonundaki kartları listelediğin, aradığın ve toplu olarak
değiştirdiğin ekrandır. Kartları başka desteye taşıyabilir, etiketleyebilir, bayraklayabilir,
askıya alabilir veya silebilirsin. Uygulama İngilizceyken ekranın adı **Card Browser**'dır.

<a id="open-browser"></a>
## Kartlarım'ı açma

- **Desteler** sekmesinin alt çubuğunda **Kartlarım**: bütün koleksiyon açılır.
- Deste satırındaki **•••** › **Kartlara göz at**: o deste ve alt desteleri açılır.
- **İstatistikler**'deki **Eklenenler** grafiğinde bir sütuna dokunmak: o günlerde eklenen kartlar,
  arama kutusu doldurulmuş olarak açılır.
- Bir kısayol `tusankim://x-callback-url/search?query=…` bağlantısıyla Kartlarım'ı bir aramayla
  açabilir. Bkz. [Kısayollar ve otomasyon](18-shortcuts-and-automation.md).

Çıkmak için sol üstteki geri düğmesine dokun veya ekranın sol kenarından sağa kaydır.

> **Web sürümünde:** Pencere genişse (en az 768 piksel) çalışma ekranının solunda kenar çubuğu
> görünür; altındaki **Kartlarım** düğmesi ekranı çalıştığın destede açar. iPhone'da bu kenar
> çubuğu yoktur.

<a id="browser-layout"></a>
## Ekranın düzeni
<!-- Uygulamada: Kartlarım başlığının sağındaki ⓘ (yeni, app/browser.tsx:893) → help.browser.sheet → "Daha fazla bilgi" bu bölüm -->

1. **Deste seçici ve sayaç:** Hangi destenin kartlarını gördüğünü (**Tüm koleksiyon** veya deste
   adı) ve listede kaç kart olduğunu gösterir. Yanında **＋ Yeni kart** ve **⋮** düğmeleri vardır.
2. **Arama kutusu:** Yazdıkça liste süzülür. **✕** aramayı temizler, **?** arama terimlerini açar.
3. **Filtre çipleri:** **Tümü**, **İşaretli** ve o an açık olan filtreler.
4. **Liste:** Her satırda kartın sorusu, destesi ve durum etiketi (**Öğrenme** veya **Tekrar**; yeni
   kartlarda etiket yoktur) görünür. Yıldız notun işaretli olduğunu, renkli bayrak kartın
   bayrağını, duraklatma simgesi kartın askıda olduğunu gösterir. Askıdaki ve gömülü kartların
   satırları farklı bir zemin rengiyle ayrılır.

- Bir satıra dokunduğunda açılır: cevap, **Aralık**, **Kolaylık**, **Sonraki gösterim** ve
  **Askıya al** düğmesi görünür.
- Kalem simgesi kartı düzenleyicide açar. Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).
- Bir satırı basılı tutmak seçimi başlatır. Bkz. [Kart seçme](#selecting).
- Listeyi aşağı çekerek yenilersin; kaydırdıkça sonraki kartlar yüklenir.

<a id="deck-and-filters"></a>
## Deste seçimi ve filtreler

Deste seçiciye dokunup bir deste seç; liste yerinde güncellenir, arama ve filtreler korunur. Alt
desteler her zaman dahildir. **Tüm koleksiyon** bütün kartları gösterir; **＋** ile buradan yeni
deste de oluşturabilirsin. Sayaç, deste, filtreler ve aramanın birlikte bulduğu kart sayısıdır.

Filtreler **⋮** menüsündedir:

| Menü öğesi | Ne gösterir? |
| --- | --- |
| **İşaretlileri filtrele** | İşaretli (yıldızlı) notların kartları. **İşaretli** çipi de aynı işi yapar. |
| **Askıdakileri filtrele** | Askıya alınmış kartlar. |
| **Etikete göre filtrele** | Seçtiğin etiketlerden **herhangi birini** taşıyan notlar; alt etiketler dahildir. Yalnızca seçili destedeki etiketler listelenir. |
| **Bayrağa göre filtrele** | Açılan listeden seçtiğin bayraklardan herhangi biri olan kartlar. **Bayrak yok** da bir seçenektir; hiçbirini seçmezsen liste boş kalır. |

Açık her filtre arama kutusunun altında bir çip olur; çipteki **×** o filtreyi kaldırır. **Tümü**
bütün filtreleri kaldırır ama aramayı ve deste seçimini değiştirmez.

> **Dikkat:** Deste seçici ile aramaya yazdığın `deck:` terimi birlikte uygulanır. Bir deste
> seçiliyken başka bir desteyi `deck:` ile ararsan sonuç çıkmaz; önce **Tüm koleksiyon**'u seç.

<a id="cards-and-notes"></a>
## Kart ve not görünümü

**⋮ › Seçenekler › Görünüm** bölümünden **Kartlar** veya **Notlar**'ı seç.

- **Kartlar:** Her kart ayrı satırdır; ters kartlı bir not iki satır olur.
- **Notlar:** Her not tek satırdır. Satırda notun ilk kartı ve not türü görünür, sayaç not sayar.
  Bu görünümde yaptığın her işlem notun **bütün kartlarına** uygulanır. Bayrak ve askı işaretleri
  satırda gösterilmez.

Aynı pencerede **Yanıt önizlemesini göster** her satıra cevabın kısa bir parçasını ekler,
**Zamanlama ayrıntıları** "Son: … · Sonraki: …" satırını açıp kapatır. Seçimlerin hatırlanır.
**Görsel önizlemelerini göster** seçeneği, görselli satırlarda küçük resim gösterir ve varsayılan
olarak açıktır. Küçük resme dokununca veya basılı tutunca kart önizlemesi doğrudan açılır;
web'de sağ tıklama da aynı işi yapar. Kart Ekle'deki gibi **Soru / Cevap** arasında geçiş yap:
her yüzün metni ve tüm görselleri kartın şablonuna göre gösterilir. Önizlemeyi kapatınca arama,
filtreler ve listedeki konumun korunur. Bu seçenek Kartlar ve Notlar'da geçerlidir.
Satırların yazı boyutunu **Ayarlar**'daki **Kart tarayıcısı › Yazı ölçeği** değiştirir.

<a id="sorting-and-columns"></a>
## Sıralama ve sütunlar

**⋮ › Görüntüleme sırasını değiştir**'e dokun; **Artan** veya **Azalan** yönü ve bir ölçüt seç.
Seçim hatırlanır.

| Ölçüt | Neye göre sıralar? |
| --- | --- |
| **Sıralama alanı** | Notun sıralama alanı (çoğu not türünde ilk alan), alfabetik |
| **Kart türü** | Notun kaçıncı kartı olduğu (Kart 1, Kart 2…); Notlar görünümünde **Kart sayısı** |
| **Vade** | Önce yeni kartlar (konumlarına göre), sonra öğrenme, sonra tekrar kartları (vade gününe göre); Notlar görünümünde **En yakın vade** |
| **Deste** | Deste adı |
| **Oluşturulma** / **Değiştirilme** | Notun eklendiği zaman / kartın son değiştiği zaman |
| **Aralık**, **Kolaylık**, **Unutma sayısı**, **Tekrar sayısı** | Kartın bu değeri; Notlar görünümünde ortalama veya toplam |

Satırların düzeni sabittir; sütun eklenip çıkarılamaz. **Seçenekler**'den görsel ve yanıt
önizlemeleri ile zamanlama ayrıntıları açılıp kapatılabilir.

<a id="selecting"></a>
## Kart seçme ve toplu işlemler
<!-- Uygulamada: seçim çubuğundaki "Diğer" sayfasının altındaki "Daha fazla bilgi" (yeni, components/browser/BrowserMenus.tsx:224) → bu bölüm -->

1. Bir satırı basılı tut; seçim başlar ve satır seçilir.
2. Eklemek veya çıkarmak istediğin satırlara dokun. Hepsi için **⋮ › Tümünü seç**.
3. Alttaki çubuktan bir işlem seç: **Deste**, **Askı**, **Bayrak** veya **Diğer**.
4. Bitince çubuğun solundaki **×** ile seçimi kapat.

Liste kaydırdıkça yüklendiği için uzun listelerde menüde **Yüklenenleri seç (N)** yazar: yalnızca
yüklenmiş satırlar seçilir. Hepsini seçmek için önce listenin sonuna kaydır.

**Diğer** menüsünde **Askıya al / askıdan çıkar**, **Göm / gömmeden çıkar**, **Not türünü
değiştir**, **Desteyi değiştir**, **Yeniden konumlandır**, **Vade tarihini ayarla**, **Etiketleri
düzenle**, **Şimdi derecelendir**, **Kartları sıfırla…**, **Önizle**, **Kartları dışa aktar** ve
**Notları sil** bulunur; her biri aşağıda anlatılır.

- Açıp kapatan işlemler (askı, gömme, bayrak) **en son dokunduğun kartın** durumuna bakar: o kart
  askıdaysa bütün seçim askıdan çıkar, değilse hepsi askıya alınır.
- Hazır TUS kart paketindeki kartlar başka desteye taşınamaz, not türleri değiştirilemez,
  dışa aktarılamaz ve silinemez; uygulama bunu **Katalog Korumalı** mesajıyla bildirir.
  Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

<a id="undo"></a>
### Geri alma

| İşlem | Nasıl geri alınır? |
| --- | --- |
| **Notları sil** | Silmeden sonraki mesajda **Geri al** |
| **Not türünü değiştir** | Değişiklikten sonraki mesajda **Geri al** |
| **Desteyi değiştir** | Ekrandan çıkmadan **⋮ › Geri al: Deste güncelleme** (son taşıma) |
| **Yeniden konumlandır** | Pencereyi yeniden açınca **Geri al** (son konumlandırma) |

Askı, gömme, bayrak ve etiket değişikliklerini aynı işlemi tersine yaparak düzeltirsin. **Vade
tarihini ayarla**, **Kartları sıfırla** ve **Şimdi derecelendir** geri alınamaz.

> **Anki'den farkı:** Kartlarım'da genel bir geri alma komutu yoktur; yalnızca yukarıdaki işlemler
> geri alınır. **Bul ve değiştir** ile **Etiketi yeniden adlandır** önce bir yedek alır; geri almak
> için o yedeği **Yedekler**'den geri yükle. Masaüstü Anki'deki sütun seçimi ve kayıtlı aramalar
> bulunmaz.

<a id="note-tools"></a>
## Bul ve değiştir, yinelenenler, etiketi yeniden adlandırma

- **Bul ve değiştir** (⋮ veya Diğer): **Bul**, **Şununla değiştir** ve **Konum**'u (tüm alanlar,
  etiketler veya bir alan) seç. Not seçiliyse yalnızca seçili notlar, değilse bütün koleksiyon
  değişir. **Büyük/küçük harfi yok say** açık, **Düzenli ifade** kapalı başlar. Onay penceresi kaç
  notun değişeceğini söyler; değişiklik önce alınan yedekle, tek seferde yapılır. Geçersiz bir
  düzenli ifade hiçbir şeyi değiştirmez. Kilitli TUS kataloğu notları atlanır.
- **Yinelenenleri bul** (⋮): bir alan seç, istersen aramayla daralt; aynı metni taşıyan notlar
  gruplanır. Bir gruba dokunmak o notları listede gösterir; **Yinelenenleri etiketle** onlara
  `duplicate` etiketini ekler (önce sorar).
- **Etiketi yeniden adlandırma:** **Etikete göre filtrele** listesinde etikete basılı tut.
  Alt etiketler de değişir; var olan bir adı verirsen iki etiket birleşir. Boşluk içeren ad
  kabul edilmez. Onay penceresi kaç notun değişeceğini söyler ve önce yedek alınır.

<a id="change-deck"></a>
## Desteyi değiştirme

1. Kartları seç ve çubukta **Deste**'ye (veya **Diğer › Desteyi değiştir**'e) dokun.
2. **Seçili Kartların Destesi** listesinden hedefi seç. Üstteki kutuyla desteleri süzebilir,
   **＋** ile yeni deste oluşturup hemen seçebilirsin.

Kartlar onay sorulmadan taşınır; vade ve aralıkları değişmez. Filtrelenmiş desteler ve TUS kart
paketinin desteleri hedef olarak listelenmez. FSRS kullanıyorsan taşınan kartların hafıza bilgisi
yeni destenin ayarlarıyla yeniden hesaplanır.

<a id="change-note-type"></a>
## Not türünü değiştirme

Kartları seç, **Diğer › Not türünü değiştir**'e dokun ve yeni not türünü seç. Alanlar ve
kartlar önce adına, sonra sırasına göre eşleştirilir; karşılığı olmayan kartlar silinecekse uygulama
önce sorar, sonra **Geri al** sunar. Ayrıntılar: [Not türleri ve kart şablonları](09-note-types.md#change-note-type).

<a id="tags"></a>
## Etiketleri düzenleme

1. Kartları seç ve **Diğer › Etiketleri düzenle**'ye dokun.
2. **Seçili notların etiketleri** penceresinde işaretli görünenler, seçili notların **hepsinde**
   ortak olan etiketlerdir.
3. İşaretlediğin etiket bütün seçili notlara eklenir, işaretini kaldırdığın etiket hepsinden
   çıkarılır. Yalnızca bazı notlarda olan etiketler işaretsiz görünür ve değişmez.
4. Yeni etiket için **＋**'ya dokun (birden fazla etiketi boşlukla ayır), sonra **Onayla**.

Etiket nota aittir: bir kartın etiketini değiştirmek aynı notun bütün kartlarını etkiler.

<a id="flags-and-marks"></a>
## Bayraklar ve işaret

Kartları seç, çubukta **Bayrak**'a dokun ve bir renk seç; **Bayrak yok** bayrağı kaldırır. En
son dokunduğun kartta zaten olan bayrağı seçersen bayrak bütün seçimden kalkar. Bayrak adları
değiştirilemez.

| Arama | Bayrak | Arama | Bayrak |
| --- | --- | --- | --- |
| `flag:0` | Bayrak yok | `flag:4` | Mavi bayrak |
| `flag:1` | Kırmızı bayrak | `flag:5` | Pembe bayrak |
| `flag:2` | Turuncu bayrak | `flag:6` | Turkuaz bayrak |
| `flag:3` | Yeşil bayrak | `flag:7` | Mor bayrak |

**İşaret** (yıldız) notun `marked` etiketidir. Kartlarım'da işaret düğmesi yoktur: notu çalışma
ekranında **⋮ › Notu işaretle** ile işaretle veya **Etiketleri düzenle** ile `marked` etiketini
ekle. İşaretli notları **İşaretli** çipiyle veya `tag:marked` aramasıyla bulursun.

<a id="suspend-and-bury"></a>
## Askıya alma ve gömme

- **Askıya almak:** Çubukta **Askı**, **Diğer › Askıya al / askıdan çıkar** veya açılmış satırdaki
  **Askıya al** düğmesi. Askıdaki kart, sen **Askıdan Çıkar**'a dokunana kadar çalışmaya gelmez.
- **Gömmek:** **Diğer › Göm / gömmeden çıkar**. Gömülü kart yalnızca o gün kenara konur ve sonraki
  çalışma günü kendiliğinden döner. Askıdaki kartlar gömülmez.

<a id="reposition"></a>
## Yeni kartların sırasını değiştirme

Her yeni kartın bir **konum** numarası vardır. Deste seçeneklerinin **Görüntüleme sırası** kartında
konuma göre bir sıra seçiliyse (ör. **Artan konum**) yeni kartlar bu numaralarla gelir.
Bkz. [Deste seçenekleri](06-deck-options.md).

1. Yeni kartları seç ve **Diğer › Yeniden konumlandır**'a dokun.
2. **Başlangıç konumu** ve **Adım**'ı yaz: ilk not başlangıç numarasını, sonraki her not bir adım
   fazlasını alır. İstersen **Sırayı rastgele yap**'ı işaretle.
3. **Mevcut kartların konumunu kaydır** işaretliyse, başlangıçta ve sonrasındaki diğer yeni kartlar
   seçtiğin kart sayısı × adım kadar geriye itilir; numaralar çakışmaz. Pencere her açıldığında
   bu kutu işaretli gelir; kaydırma istemiyorsan işareti kaldır.
4. **Uygula**'ya dokun.

- Yalnızca yeni kartlar etkilenir; seçimde yeni kart yoksa **Yeni kart yok** mesajı çıkar. Aynı
  notun kartları aynı konumu alır.
- Kartlar listedeki sıralarıyla numaralanır; tek tek seçtiysen en son dokunduğun kart başa
  alınır. Belirli bir sıra için önce listeyi sırala, sonra **⋮ › Tümünü seç** ile seç.
- **Başlangıç konumu** ve **Adım** her seferinde 1'den başlar; **Sırayı rastgele yap** hatırlanır.

<a id="set-due-date"></a>
## Vade tarihini ayarlama

1. Kartları seç ve **Diğer › Vade tarihini ayarla**'ya dokun.
2. Gün sayısını yazıp **Uygula**'ya dokun:
   - `0` bugün, `1` yarın, `5` beş gün sonra demektir.
   - `3-7` her karta 3 ile 7 gün arasında rastgele bir gün verir; yük günlere yayılır.
   - Sona `!` eklersen (`7!`) kartın aralığı da bu gün sayısına ayarlanır. FSRS açıkken `!`
     etkisizdir; aralık, karta son baktığın günden yeni vadeye kadar geçecek süreye göre belirlenir.

Eksi sayı ve boşluk kabul edilmez; hatalı yazarsan **Geçersiz vade** mesajı çıkar. Kartlar o gün
vadesi gelen **tekrar kartı** olur, yeni kartlar da. Yeni kartın eski konumu saklanır; sıfırlarsan
oraya dönebilir. İşlem tekrar geçmişine **El ile** satırı olarak yazılır ve geri alınamaz.

<a id="forget-and-reset"></a>
## Kartları sıfırlama

**Diğer › Kartları sıfırla…** seçili kartları yeniden **Yeni** yapar (Anki'de "Reset Card", eski
adıyla "Forget").

- **Mümkünse ilk sırasına geri koy** (varsayılan açık): kart, ilk çalışılmadan önceki konumuna döner;
  bilinmiyorsa yeni kartların sonuna eklenir.
- **Tekrar ve unutma sayılarını sıfırla** (varsayılan kapalı): sayaçları da sıfırlar.

**Sıfırla**'ya dokunduğunda aralık, kolaylık ve FSRS hafıza bilgisi silinir; filtrelenmiş destedeki
kartlar kendi destelerine döner. Tekrar geçmişi korunur. Seçimlerin bir dahaki sefere hatırlanır.
İşlem geri alınamaz.

<a id="grade-now"></a>
## Şimdi derecelendirme

**Diğer › Şimdi derecelendir**, seçili kartları çalışma ekranında cevaplamışsın gibi işler:
**Tekrar**, **Zor**, **İyi** veya **Kolay**'a dokunduğun anda her kart zamanlanır. Bu cevaplar
istatistiklerde gerçek tekrar sayılır ve geri alınamaz.

<a id="preview-and-export"></a>
## Önizleme ve dışa aktarma

- **Diğer › Önizle**, kartları çalışırken göründükleri gibi gösterir. **Cevap** / **Soru** ile yüz
  değiştirir, **Önceki** / **Sonraki** ile gezersin; aşağı kaydırarak kapatırsın.
- **Diğer › Kartları dışa aktar** (Notlar görünümünde **Notları dışa aktar**) seçimi **Dışa aktar**
  ekranında açar. Bkz. [İçe ve dışa aktarma](14-import-export.md).

<a id="delete-notes"></a>
## Notları silme

1. Kartları seç ve **Diğer › Notları sil**'e dokun.
2. Onay penceresinde **Notları sil**'e dokun.

Silme **not** düzeyindedir: seçtiğin kartın notu ve o notun seçmediğin kardeş kartları da
silinir. Hemen sonra çıkan **Silindi** mesajındaki **Geri al** her şeyi geri getirir; **Bitti** ile
kapattıktan sonra geri alma yoktur. Tekrar geçmişi silinmez.

<a id="create-filtered-deck"></a>
## Aramadan filtrelenmiş deste oluşturma

**⋮ › Filtrelenmiş deste oluştur**, ekrandaki deste seçimini, filtreleri ve aramayı tek bir aramada
birleştirir ve filtrelenmiş deste formunu bu aramayla Kartlarım'ın üzerinde açar. **Oluştur** yeni
destenin **Genel bakış**ını açar; formu **×** ile kapatırsan Kartlarım bıraktığın gibi kalır.
Bkz. [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md).

<a id="search-basics"></a>
## Arama: temel kullanım

- Düz kelimeler notun **alanlarındaki metinde** aranır (soru, cevap ve diğer alanlar). Kelimenin
  parçası da eşleşir: `kalp`, "kalpte"yi de bulur. Düz arama büyük/küçük harfe bakmaz; Türkçe harflerde de: `ŞOK`, "şok"u bulur.
- Etiketler, deste adları ve konu düz kelimeyle aranmaz; bunlar için `tag:` ve `deck:` kullan.
- Birden fazla kelime yazarsan kartta hepsi bulunmalıdır. Kelimeleri yan yana aramak için tırnak
  kullan: `"beta bloker"`.
- Arama eksikse (örneğin `is:` yazıp devamını getirmediysen) kutunun altında **Son geçerli sonuçlar gösteriliyor.** yazar ve liste değişmez.
- **?** sık kullanılan terimleri açar; bir terime dokunduğunda aramana eklenir. `deck:` gibi değer
  isteyen terimlerde açılan kutuya adı yazıp **Aramaya ekle**’ye dokun. Filtre, mevcut aramadaki bütün alternatiflere uygulanır.
- Bir kelimenin ortasından biçimlendirme geçiyorsa (yalnızca birkaç harfi kalın gibi) kelime yalnızca
  notun sıralama alanında bulunur.

<a id="search-syntax"></a>
## Arama terimleri
<!-- Uygulamada: Kartlarım › arama kutusundaki ? (app/browser.tsx:978-986) → "Arama nasıl çalışır?" (components/browser/SearchHelpModal.tsx) → "Daha fazla bilgi" (yeni) bu bölüm -->

| Terim | Anlamı | Örnek |
| --- | --- | --- |
| `deck:ad` | Deste ve alt desteleri; boşluklu adı tırnağa al, alt desteyi `::` ile yaz | `deck:"Farmakoloji::Otonom"` |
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
| `alan:metin` | Alanın tamamı; parçası için `*` ekle | `front:*kalp*` |
| `alan:` | Boş alan | `back:` |
| `re:ifade` | Düzenli ifade (boşluk içeriyorsa tırnakla) | `"re:\d+ mg"` |
| `nid:` / `cid:` | Not / kart numarası (Kart bilgisinde yazar) | `cid:1712345678901` |

- `prop:` terimleri `=`, `!=`, `<`, `<=`, `>`, `>=` ile yazılır. Ondalık için nokta kullan:
  `prop:d>0.7`, `0,7` değil.
- Günler çalışma gününe göre sayılır: `rated:1` bugün demektir. Bkz.
  [Temel kavramlar](02-key-concepts.md#study-day).
- Kart bilgisindeki yüzdeler FSRS terimlerine 0–1 olarak yazılır: **Zorluk** %70 → `prop:d>0.7`.
- Yeniden öğrenilen kartlar için `is:learn is:review` kullan. `is:buried-manually`, `is:buried-sibling` ve `sc:` (boşluk doldurma işaretlerini
  okuyarak arar) da çalışır. `mid:`, `did:`, `dupe:`, `has-cd:` gibi ileri terimler uygulamada
  gösterilmeyen numaralar istediği için çoğu kullanıcıya gerekmez.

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

Metindeki iki nokta üst üste bir alan araması başlatır: `2:1` yazarsan "2" adlı bir alan aranır,
tırnak da bunu değiştirmez; oranları `2\:1` diye yaz. Yanlış yazılmış bir terim adı (`dekc:`) de
alan adı sayılır ve uyarı vermeden sonuçsuz kalır.

<a id="search-turkish"></a>
## Türkçe harfler
<!-- Uygulamada: Kartlarım boş sonuç ipucu help.browser.noResultsTip (yeni, app/browser.tsx:1050-1053) → bu bölüm -->

- Düz arama büyük/küçük harfe bakmaz: `BÖBREK` ile `böbrek` aynı kartları bulur; I, İ, ı ve i tek harf sayılır (`SIK`, "sık"ı bulur). Aksanları yok saymak için `nc:` kullan: `nc:bobrek`, "böbrek"i de bulur.
- **ç, ğ, ö, ş, ü** karttaki gibi yazılmalıdır: `cografya`, "Coğrafya"yı bulmaz. Harf farkını yok
  saymak için kelimenin başına `nc:` ekle: `nc:cografya`. Alan aramasında: `front:nc:*cografya*`.
- Deste seçicideki **Desteleri filtrele** kutusu farklı çalışır: bu harfleri kendiliğinden yok sayar
  ve kelime başlarıyla eşleşir.

<a id="search-stored-names"></a>
## Not türü, alan ve kart adları

Türkçe arayüz hazır not türlerinin adlarını çevirir; arama ise kayıtlı (İngilizce) adları kullanır:

| Ekranda | Aramada |
| --- | --- |
| Temel | `note:Basic` |
| Temel (ve ters kart) | `note:"Basic (and reversed card)"` |
| Boşluklu | `note:Cloze` |
| **Ön** / **Arka** alanı | `front:` / `back:` |
| **Metin** alanı | `text:` |
| Kart 1, Kart 2 | `card:1`, `card:2` |

Kendi oluşturduğun not türleri ve alanlar düzenleyicide gördüğün adla aranır. Kartlarım'daki
konu adı (ör. "Genel") aranamaz.

<a id="search-differences"></a>
## Aramanın Anki'den farkları

> **Anki'den farkı:**
> - "Aramada aksanları yok say" ayarı yoktur; `nc:` kullan.
> - Düzenli ifadeler yaygın Anki sınıflarını ve baştaki `i`, `m`, `s` bayraklarını destekler. Rust’ın ileri düzey ifade özelliklerinde farklar vardır.
> - Uygulamayı dondurabilen `(a+)+` gibi iç içe sınırsız tekrarlar geçersiz arama sayılır.
> - `dupe:` ilk alanı biçimlendirmesiz hâliyle tam olarak karşılaştırır.
> - Türkçe arayüzde gördüğün not türü ve alan adları aranmaz; kayıtlı adları kullan.

<a id="card-info"></a>
## Kart bilgisi
<!-- Uygulamada: Çalışma ekranı › ⋮ (Kart ve not seçenekleri) veya Araçlar › Kart bilgisi (components/CardOptionsMenu.tsx:360-362); ekranın ⓘ'si (yeni, app/card-info.tsx:207) → help.cardInfo.sheet → bu bölüm -->

Kart bilgisi, çalışırken ekrandaki kartın bütün ayrıntılarını gösterir. Çalışma ekranında üstteki
**⋮** düğmesine (ayarlarına göre dişli **Araçlar** düğmesine) dokun ve **Kart bilgisi**'ni seç.
Kartlarım'da tek kart seçip **Diğer › Kart bilgisi**'ne veya açılmış bir satırdaki **ⓘ Kart
bilgisi**'ne dokunarak da açılır (not görünümünde notun ilk kartı). Kapatmak için aşağı kaydır
veya **Geri**'ye dokun.

| Bölüm | Gösterdikleri |
| --- | --- |
| **Genel bilgi** | **Deste**, **Not türü**, **Oluşturulma** (notun eklendiği gün), **Değiştirilme** (kartın son değiştiği gün), **Kart ID** ve **Not ID** (aramada `cid:`, `nid:`) |
| **Etiketler ve bayrak** | Notun etiketleri ve kartın bayrağı (**Bayrak yok**) |
| **Zamanlama** | **Kart durumu** (Yeni, Öğrenme, Tekrar, Yeniden öğrenme), **Sıra** (şu an nerede beklediği: askıda, gömülü veya durumuyla aynı), **Sonraki gösterim**, **Aralık**, **Kolaylık** (yalnızca FSRS kapalıyken), **Tekrar sayısı**, **Unutma sayısı** |
| **FSRS hafıza durumu** | Aşağıya bak |
| **Teknik bilgi** | **İlk çalışma**, **Son çalışma**, **Ortalama süre** ve **Toplam süre** (yalnızca gerçek cevaplar), **Kart şablonu** (#2 = notun ikinci kartı) |
| **Çalışma geçmişi** | Eskiden yeniye her kayıt: **Tarih**, **Yanıt**, **Aralık**, **Kolaylık**, **Süre**, **Tür** |

**FSRS hafıza durumu** kartın kayıtlı FSRS bilgisi varsa, ya da FSRS açıkken kart yeni değilse
görünür. Kayıtlı bilgi yoksa değerler tekrar geçmişinden hesaplanır; ekranı açmak kartı değiştirmez.

- **Hafıza gücü (stability):** Hatırlama olasılığının %90'a düşmesi için geçecek tahmini gün.
- **Zorluk:** %0–100; yüksek değer kartın senin için zor olduğunu gösterir.
- **Hatırlanabilirlik:** Kartı şu anda hatırlama olasılığın.
- **Hedeflenen hatırlama:** Kart için hedeflenen hatırlama oranı (0.90 = %90); karta kayıtlıysa görünür.

**Çalışma geçmişi**nde **Tür** sütunu **Öğrenme**, **Tekrar**, **Yeniden öğrenme**, **Filtrelenmiş**
veya **El ile** olur. **El ile** satırları vade ayarlama ve sıfırlama kayıtlarıdır; **Yanıt**
sütununda `0` görünür ve cevap sayılmaz. FSRS ile verilen cevaplarda **Kolaylık** sütunu kartın o
anki zorluğuna bağlı bir değer gösterir. Başlıktaki sayı bu kayıtların hepsini sayar.

Not **Sürekli Unutulan Kart** olarak etiketlendiyse en üstte **Sürekli Unutulan Kart nedir?**
kutusu çıkar. Bkz. [Temel kavramlar](02-key-concepts.md#leeches-and-siblings) ve [FSRS](07-fsrs.md).

## İlgili konular

- [Kart ekleme ve düzenleme](08-adding-and-editing.md)
- [Not türleri ve kart şablonları](09-note-types.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [Çalışma ekranı](05-studying.md)
- [FSRS](07-fsrs.md)

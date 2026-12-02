---
id: automation
title: Kısayollar ve otomasyon
summary: Deste kısayolları, tusankim:// bağlantılarıyla not ekleme ve arama, web sürümü ve klavye kısayolları.
order: 18
web_path: /yardim/kisayollar
app_help: help?article=automation
app_screens:
  - "Desteler › deste menüsü › Kısayol oluştur — app/(tabs)/decks.tsx"
  - "tusankim:// bağlantıları — app/_layout.tsx, lib/externalLinking.ts, lib/externalActionRoute.ts"
  - "Web otomasyon adresi — app/x-callback-url.tsx"
  - "Web sürümü — components/WebAppIntegrations.tsx, public/manifest.webmanifest"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Kısayollar ve otomasyon

Kısayollar ve otomasyon, TusAnkim'i daha hızlı açmanın ve başka uygulamalardan kullanmanın
yollarıdır. Bu makalede dört yol anlatılmaktadır: bir desteyi tek dokunuşla açan kısayollar, not
ekleyen veya arama yapan `tusankim://` bağlantıları, tarayıcıda çalışan web sürümü ve klavye
kısayolları.

<a id="deck-shortcuts"></a>
## Deste kısayolları

Sık çalışılan bir deste Apple **Kestirmeler** uygulamasına eklenebilmektedir:

1. **Desteler** ekranında destenin **•••** menüsü açılır ve **Kısayol oluştur**'a dokunulur.
2. iPhone'un açtığı sayfada kestirme eklenir.
3. Kestirme **Kestirmeler** uygulamasından, ana ekrana eklenen simgeden veya Siri'ye destenin adı
   söylenerek çalıştırılır. TusAnkim o desteyle doğrudan çalışma ekranında açılır.

Ayrıntılar: [Desteler](04-decks.md#deck-shortcut).

> **Web sürümünde:** **Kısayol oluştur**, desteyi doğrudan açan bağlantıyı panoya kopyalar. Bu
> bağlantı tarayıcının yer imlerine eklenebilir.

<a id="url-automation"></a>
## tusankim:// bağlantıları

iPhone'da `tusankim://` ile başlayan bir bağlantı TusAnkim'i açmaktadır. İki işlem desteklenir:

| İşlem | Bağlantı | Ne olur? |
| --- | --- | --- |
| Not ekleme | `tusankim://x-callback-url/addnote?…` | Not ekleme ekranı alanları doldurulmuş olarak açılır. |
| Arama | `tusankim://x-callback-url/search?query=…` | **Kartlarım** ekranı bu aramayla açılır. |

Bu bağlantılar Kestirmeler uygulamasındaki bir bağlantı açma eylemiyle, bir not uygulamasındaki
bağlantıyla veya başka bir uygulamanın "bağlantıyı aç" özelliğiyle kullanılabilmektedir.
Bağlantıdaki değerler URL kodlamasıyla yazılır: boşluk `%20`, alt deste ayıracı `::` ise `%3A%3A`
olur. Kestirmeler'in metni bağlantı için kodlayan eylemi bu dönüşümü kendiliğinden yapar.

> **Anki'den farkı:** AnkiMobile'ın bağlantı otomasyonuna benzer, ama adres `tusankim://` ile
> başlar ve yalnızca not ekleme ile arama vardır.

<a id="add-note-url"></a>
### Not ekleme bağlantısı

```text
tusankim://x-callback-url/addnote?type=Basic&deck=Farmakoloji&fldFront=Aspirin&fldBack=COX%20inhibit%C3%B6r%C3%BC&tags=farmako%20tus
```

| Değer | Gerekli mi? | Anlamı |
| --- | --- | --- |
| `type` | Evet | Not türünün adı; büyük-küçük harf fark etmez. Hazır türlerde İngilizce ad ya da arayüzde görünen Türkçe ad yazılır: `Basic` veya `Temel`, `Cloze` veya `Boşluklu`, `Basic (and reversed card)`, `Basic (optional reversed card)`, `Basic (type in the answer)`. |
| `deck` | Evet | Destenin adı; büyük-küçük harf fark etmez. Alt deste için `::` kullanılır: `TUS%3A%3AFarmakoloji`. Anki'deki gibi `Default`, **Varsayılan** desteyi açar. Filtrelenmiş bir deste olamaz. |
| `fld` + alan adı | En az bir alan | Alanın içeriği. Alan adı `fld`'nin hemen arkasına eklenir: `fldFront`, `fldBack`, `fldText`, `fldBack%20Extra`. Büyük-küçük harf fark etmez; hazır türlerde Türkçe arayüzde görünen ad da kullanılabilir (`fld%C3%96n` = **Ön**, `fldArka`, `fldMetin`, `fldArka%20Ek`). |
| `tags` | Hayır | Boşlukla ayrılmış etiketler. |
| `x-success` | Hayır | Not kaydedildikten sonra açılacak bağlantı. Bkz. [Geri dönüş bağlantısı](#x-callback). |

Bağlantı açıldığında şu adımlar izlenir:

1. **Not ekle** ekranı not türü, deste, alanlar ve etiketler doldurulmuş olarak açılır.
   **Kendiliğinden hiçbir şey kaydedilmez.**
2. Not kontrol edilir ve sağ üstteki **✓** (**Notu kaydet**) düğmesine dokunulur.
3. **Tamamlandı** penceresi kaç kart oluşturulduğunu bildirir. Bağlantıda `x-success` varsa
   **Tamam**'a dokunulduğunda o bağlantı açılır.

Boşluk doldurma notu için örnek bağlantı şudur:

```text
tusankim://x-callback-url/addnote?type=Cloze&deck=Farmakoloji&fldText=%7B%7Bc1%3A%3AAspirin%7D%7D%20COX%20enzimini%20inhibe%20eder&fldBack%20Extra=NSAID
```

TusAnkim şu durumlarda **Bağlantı açılamadı** uyarısıyla nedeni bildirir ve bulunduğu ekranda
kalır:

- Bağlantı eksiktir (`type`, `deck` veya hiç alan yoktur).
- Deste veya not türü bulunamamıştır ya da deste filtreli bir destedir.
- Alanlardan hiçbiri not türünde yoktur.

Eşleşmeyen alanlarda uyarı not türünün alanlarını da listeler. TUS Kartları paketindeki destelere
bağlantıyla not eklenemez; böyle bir deste adı verildiğinde de aynı uyarı çıkmaktadır.

<a id="search-url"></a>
### Arama bağlantısı

```text
tusankim://x-callback-url/search?query=deck%3AFarmakoloji%20is%3Adue
```

**Kartlarım** ekranı `query` değerindeki aramayla açılmaktadır; bu örnek Farmakoloji destesinde
zamanı gelmiş kartları getirir. Arama yazımı [Kartlarım ve arama](10-browser-and-search.md)
makalesinde anlatılmıştır.

<a id="x-callback"></a>
### Geri dönüş bağlantısı ve güvenlik

`x-success`, not kaydedildikten sonra başka bir yere, örneğin kestirmenin sonraki adımına
yönlendirmektedir. Güvenlik nedeniyle yalnızca iki tür bağlantı kabul edilir:

- `https://` ile başlayan bir web adresi (içinde kullanıcı adı veya parola olmadan),
- `shortcuts://x-callback-url/…` ile başlayan bir Kestirmeler bağlantısı.

Örnek: `x-success=shortcuts%3A%2F%2Fx-callback-url%2Frun-shortcut%3Fname%3DSonraki`

Başka her bağlantı (`http://`, `file:`, `data:`, yeniden `tusankim://` gibi) sessizce yok
sayılmaktadır; not yine kaydedilir, ancak geri dönüş olmaz. Not kaydedilmeden çıkılırsa geri
dönüş bağlantısı açılmaz. Tabloda olmayan değerler (ör. `x-error`, `x-cancel`, `dupes`)
kullanılmaz.

<a id="web-version"></a>
## Web sürümü

TusAnkim'in tarayıcıda çalışan bir önizlemesi bulunmaktadır: `tusankim.vercel.app`. Önizleme aynı
uygulamadır; koleksiyon tarayıcının kendi deposunda tutulur ve hiçbir yere yüklenmez. Asıl
uygulama iPhone uygulamasıdır. Web sürümünde farklı olanlar şunlardır:

- Deste kısayolları Apple Kestirmeler'e eklenmez, bağlantı olarak kopyalanır.
- Not ekleme ve arama bağlantıları şu adresle çalışır:
  `tusankim.vercel.app/x-callback-url?action=addnote&type=Basic&deck=Farmakoloji&fldFront=Aspirin&fldBack=COX`
  (`action=search&query=…` arama içindir). Eksik bir istek deste listesini açar.
- Geniş bir pencerede çalışma ekranının yanında bir kenar çubuğu görünür.
- Uygulama aynı anda iki sekmede açılırsa yalnızca ilk sekme kaydetmektedir. Öbür sekmenin üstünde
  **⚠️ Uygulama başka bir sekmede açık — değişiklikler bu sekmede kaydedilmez.** yazar. İlk sekme
  kapatıldığında öbür sekme yenilenip kaydeden sekme olur; o sırada yazılmakta olan not geri
  getirilir ve **Taslak geri yüklendi** mesajından sonra kaydedilebilir.
- Tarayıcının site verileri silindiğinde koleksiyon da silinir. Önemli çalışmaların
  [dışa aktarılarak](14-import-export.md) saklanması gerekmektedir.

<a id="install-web-app"></a>
### Ana ekrana veya masaüstüne yükleme

Web sürümü uygulama gibi yüklenebilmektedir: iPhone'da Safari'nin paylaş menüsünden ana ekrana
eklenir, bilgisayarda tarayıcının adres çubuğundaki veya menüsündeki yükleme seçeneği kullanılır.
Yüklenen uygulama kendi penceresinde açılır. Simgesinin kısayol menüsünde **Desteler**, **Kart
ekle** ve **İstatistikler** bulunur. Bilgisayarda yüklü uygulamayla bir `.apkg`, `.colpkg`,
`.csv`, `.tsv` veya `.txt` dosyası açıldığında **İçe aktar** ekranı o dosyayla açılmaktadır.

<a id="offline"></a>
### İnternetsiz açılış

Site bir kez açıldıktan sonra uygulama internet bağlantısı olmadan da başlamaktadır. Bağlantı
varken açıldığında yeni sürüm kendiliğinden gelir.

<a id="web-reminders"></a>
### Hatırlatmalar

Çalışma hatırlatması web sürümünde yalnızca uygulama bir sekmede açıkken gelmektedir (sekme arka
planda olabilir). İzin **Ayarlar › Bildirimler** anahtarı açılarak verilir. Bkz.
[Ayarlar](16-settings.md#notifications).

<a id="drag-and-drop"></a>
### Sürükleyip bırakarak içe aktarma

Bir deste dosyası tarayıcı penceresinin üstüne sürüklenir ve **İçe aktarmak için bırakın** yazısı
çıkınca bırakılır; **İçe aktar** ekranı o dosyayla açılır. `.apkg`, `.colpkg`, `.zip`, `.csv`,
`.tsv` ve `.txt` dosyaları kabul edilmektedir; başka bir dosya bırakıldığında **Bilinmeyen dosya
biçimi** uyarısı çıkar. Bkz. [İçe ve dışa aktarma](14-import-export.md).

<a id="web-panels"></a>
### Geniş pencerede paneller

iPhone'da alttan açılan ve aşağı çekilerek kapanan paneller, tarayıcı penceresi genişken
(bilgisayarda veya tablette) ekranın ortasında bir pencere olarak açılmaktadır. Pencere sağ
üstteki **×** ile, Esc tuşuyla veya pencerenin dışına tıklanarak kapatılır. Panelin içinde bir
liste ya da saat seçici açıksa Esc önce onu kapatır ve panel açık kalır. Dar bir pencerede (ör.
telefonun tarayıcısında) paneller iPhone'daki gibi alttan açılır.

<a id="keyboard"></a>
## Klavye kısayolları

Fiziksel bir klavyeyle çalışırken Boşluk cevabı gösterir, 1–4 cevap düğmelerini seçer; R sesi
yeniden oynatır, - kartı gömer, @ askıya alır, * notu işaretler. Esc çalışmadan çıkar, Z veya U
son işlemi geri alır. Web sürümünde Ctrl/Cmd+Z geri alır, Ctrl/Cmd+1–7 bayrak koyar.

- Tam liste: [Çalışma ekranı](05-studying.md#keyboard-shortcuts).
- Tuşların değiştirilmesi: [Ayarlar › Kontroller › Klavye](16-settings.md#keyboard).

<a id="web-keyboard"></a>
### Web sürümünde klavyeyle kullanım

Web sürümü fare kullanılmadan da kullanılabilmektedir. Tab ve Shift+Tab denetimler arasında
gezer, Enter veya Boşluk seçili düğmeyi çalıştırır; klavyeyle gezinirken seçili denetimin
çevresinde bir çerçeve görünür. Menülerde ↑ ↓, sekme gruplarında (ör. İstatistikler'deki dönem
seçimi) ← → ile ilerlenir; Esc menüyü veya pencereyi kapatır ve odağı açan düğmeye geri götürür.

Renk seçimi gibi seçenek grupları tek bir Tab durağıdır: Tab odağı seçili seçeneğe getirir, oklar
seçenekler arasında gezer, Boşluk veya Enter seçer. Üstünde açık bir pencere yokken Esc bir önceki
ekrana döner (başlıktaki geri düğmesi gibi). Dönülen ekranda odak bırakılan düğmededir; yeni açılan
bir ekranda ise ilk Tab ekranın ilk düğmesine gider ve ↑ ↓, Page Up/Down, Boşluk, Home ve End ekranı
kaydırır.

Bir metin alanında yazılmıyorken şu harfler her ekranda çalışır:

| Tuş | Ne yapar |
|---|---|
| D | Desteler |
| A | Kart ekle |
| B | Kartlarım |
| T | İstatistikler |
| K | Kronometre |
| Ctrl+, (Mac'te Cmd+,) | Ayarlar |
| / | Ekrandaki arama alanına gider |
| ? | Bütün kısayolların listesi |

**Not ekle** ekranı imleci ilk alana koymaktadır; Ctrl+Enter (Mac'te Cmd+Enter) notu kaydeder.
Kısayol listesi **Desteler › ••• › Klavye kısayolları** ile de açılır.

Bir desteyi sürüklemeden taşımak için satırındaki taşıma tutamacına Tab ile gelinir ve ↑ veya ↓
tuşuna basılır. Deste, kardeşleri arasında bir sıra yukarı veya aşağı gider. Sayı alanlarında ↑ ↓
değeri birer artırır veya azaltır.

## İlgili konular

- [Desteler](04-decks.md)
- [Kart ekleme ve düzenleme](08-adding-and-editing.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Ayarlar](16-settings.md)

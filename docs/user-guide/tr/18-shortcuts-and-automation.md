---
id: automation
title: Kısayollar ve otomasyon
summary: Deste kısayolları, tusankim:// bağlantılarıyla not ekleme ve arama, web sürümü ve klavye kısayolları.
order: 18
web_path: /yardim/kisayollar
app_help: help?article=automation
app_screens:
  - "Ana ekran araç takımı — modules/study-widget/widget/, lib/studyWidgetSnapshot.ts"
  - "Desteler › deste menüsü › Kısayol oluştur — app/(tabs)/decks.tsx"
  - "tusankim:// bağlantıları — app/_layout.tsx, lib/externalLinking.ts, lib/externalActionRoute.ts"
  - "Web otomasyon adresi — app/x-callback-url.tsx"
  - "Web sürümü — components/WebAppIntegrations.tsx, public/manifest.webmanifest"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Kısayollar ve otomasyon

Kısayollar ve otomasyon, TusAnkim'i daha hızlı açmanın ve başka uygulamalardan kullanmanın
yollarıdır. Bu makalede beş yol anlatılmaktadır: bir desteyi tek dokunuşla açan kısayollar, ana
ekrandaki araç takımı, not ekleyen veya arama yapan `tusankim://` bağlantıları, tarayıcıda çalışan web sürümü ve klavye
kısayolları.

<a id="deck-shortcuts"></a>
## Deste kısayolları

Sık çalışılan bir deste Apple **Kestirmeler** uygulamasına eklenebilmektedir:

1. **Desteler** ekranında destenin **•••** menüsü açılır ve **Kısayol oluştur**'a dokunulur.
2. iPhone'un açtığı sayfada kestirme eklenir.
3. Kestirme **Kestirmeler** uygulamasından, ana ekrana eklenen simgeden veya Siri'ye destenin adı
   söylenerek çalıştırılır. TusAnkim o desteyle doğrudan çalışma ekranında açılır.

Ayrıntılar: [Desteler](04-decks.md#deck-shortcut).

> **Web sürümünde:** **Kısayol oluştur**, desteyi doğrudan açan bağlantıyı panoya kopyalamaktadır;
> bu bağlantı tarayıcının yer imlerine eklenebilmektedir.

<a id="home-screen-widget"></a>
## Ana ekran araç takımı

iPhone'un ana ekranına veya kilit ekranına eklenen TusAnkim araç takımı, bugün kalan kartları
(**Yeni**, **Öğrenme**, **Tekrar**) ve çalışma serisini göstermektedir. Sayılar bütün destelerin
toplamıdır ve **Desteler** ekranındaki sayılarla aynıdır.

1. Ana ekranda boş bir yere basılı tutulur ve **Düzenle › Araç Takımı Ekle** seçilir.
2. **TusAnkim** bulunur; küçük veya orta boy seçilip **Araç Takımı Ekle**'ye dokunulur.
3. Kilit ekranı için kilit ekranına basılı tutulur, **Özelleştir** seçilir ve saatin çevresindeki
   alana TusAnkim eklenir.

Araç takımına dokunulduğunda bütün destelerin bugünkü kartları çalışma ekranında açılmaktadır.

- Sayılar uygulamadan her çıkışta yenilenmektedir.
- Yeni bir çalışma günü başladığında uygulama açılana kadar sayı yerine **Bugünün kartları için
  aç** yazmaktadır; önceki günün sayıları gösterilmez. Çalışma serisi yalnızca hâlâ sürüyorsa
  görünmektedir.
- Araç takımı kart içeriği ve deste adı göstermemektedir.

> **Web sürümünde:** Araç takımı bulunmamaktadır.

<a id="url-automation"></a>
## tusankim:// bağlantıları

iPhone'da `tusankim://` ile başlayan bir bağlantı TusAnkim'i açmaktadır. İki işlem desteklenir:

| İşlem | Bağlantı | Ne olur? |
| --- | --- | --- |
| Not ekleme | `tusankim://x-callback-url/addnote?…` | Not ekleme ekranı alanları doldurulmuş olarak açılır. |
| Arama | `tusankim://x-callback-url/search?query=…` | **Kartlarım** ekranı bu aramayla açılır. |

Bu bağlantılar Kestirmeler uygulamasındaki bir bağlantı açma eylemiyle, bir not uygulamasındaki
bağlantıyla veya başka bir uygulamanın "bağlantıyı aç" özelliğiyle kullanılabilmektedir.
Bağlantıdaki değerler URL kodlamasıyla yazılmaktadır: boşluk `%20`, alt deste ayıracı `::` ise
`%3A%3A` olur. Kestirmeler'in metni bağlantı için kodlayan eylemi bu dönüşümü kendiliğinden
yapmaktadır.

> **Anki'den farkı:** Bu bağlantılar AnkiMobile'ın bağlantı otomasyonuna benzemektedir; ancak
> adres `tusankim://` ile başlamakta ve yalnızca not ekleme ile arama bulunmaktadır.

<a id="add-note-url"></a>
### Not ekleme bağlantısı

```text
tusankim://x-callback-url/addnote?type=Basic&deck=Farmakoloji&fldFront=Aspirin&fldBack=COX%20inhibit%C3%B6r%C3%BC&tags=farmako%20tus
```

| Değer | Gerekli mi? | Anlamı |
| --- | --- | --- |
| `type` | Evet | Not türünün adı; büyük-küçük harf fark etmez. Hazır türlerde İngilizce ad ya da arayüzde görünen Türkçe ad yazılır: `Basic` veya `Temel`, `Cloze` veya `Boşluklu`, `Basic (and reversed card)`, `Basic (optional reversed card)`, `Basic (type in the answer)`. |
| `deck` | Evet | Destenin adı; büyük-küçük harf fark etmez. Alt deste için `::` kullanılır: `TUS%3A%3AFarmakoloji`. `Default`, **Varsayılan** desteyi açar. Filtrelenmiş bir deste olamaz. |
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

TusAnkim şu durumlarda **Bağlantı açılamadı** uyarısıyla nedeni bildirmekte ve bulunduğu ekranda
kalmaktadır:

- Bağlantı eksiktir (`type`, `deck` veya hiç alan yoktur).
- Deste veya not türü bulunamamıştır ya da deste filtreli bir destedir.
- Alanlardan hiçbiri not türünde yoktur.

Eşleşmeyen alanlarda uyarı not türünün alanlarını da listelemektedir. TUS Kartları paketindeki destelere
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

- Deste kısayolları Apple Kestirmeler'e eklenmemekte, bağlantı olarak kopyalanmaktadır.
- Not ekleme ve arama bağlantıları şu adresle çalışır:
  `tusankim.vercel.app/x-callback-url?action=addnote&type=Basic&deck=Farmakoloji&fldFront=Aspirin&fldBack=COX`
  (`action=search&query=…` arama içindir). Eksik bir istek deste listesini açmaktadır.
- Geniş bir pencerede çalışma ekranının yanında bir kenar çubuğu görünmektedir.
- Uygulama aynı anda iki sekmede açılırsa yalnızca ilk sekme kaydetmektedir. Öbür sekmenin üstünde
  **Uygulama başka bir sekmede açık — değişiklikler bu sekmede kaydedilmez.** uyarısı
  görünmektedir. İlk sekme kapatıldığında öbür sekme yenilenip kaydeden sekme olmakta; o sırada
  yazılmakta olan not geri getirilmekte ve **Taslak geri yüklendi** mesajından sonra
  kaydedilebilmektedir.
- Tarayıcının site verileri silindiğinde koleksiyon da silinmektedir. Önemli çalışmaların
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

iPhone'da alttan açılan ve aşağı çekilerek kapanan paneller, pencere genişken (iPad'de ve
bilgisayarın tarayıcısında) ekranın ortasında bir pencere olarak açılmaktadır. Pencere sağ
üstteki **×** ile, Esc tuşuyla veya pencerenin dışına tıklanarak kapatılır. Panelin içinde bir
liste ya da saat seçici açıksa Esc önce onu kapatır ve panel açık kalır. Dar bir pencerede (ör.
telefonun tarayıcısında) paneller iPhone'daki gibi alttan açılır.

<a id="keyboard"></a>
## Klavye kısayolları

Fiziksel bir klavyede Boşluk cevabı göstermekte, 1–4 cevap düğmelerini seçmektedir; R sesi
yeniden oynatmakta, - kartı gömmekte, @ kartı askıya almakta, * notu işaretlemektedir. Esc
çalışmadan çıkmakta, Z veya U son işlemi geri almaktadır. Web sürümünde Ctrl/Cmd+Z geri almakta,
Ctrl/Cmd+1–7 bayrak koymaktadır.

- Tam liste: [Çalışma ekranı](05-studying.md#keyboard-shortcuts).
- Tuşların değiştirilmesi: [Ayarlar › Kontroller › Klavye](16-settings.md#keyboard).

<a id="web-keyboard"></a>
### Web sürümünde klavyeyle kullanım

Web sürümü fare kullanılmadan da kullanılabilmektedir. Tab ve Shift+Tab denetimler arasında
gezinmekte, Enter veya Boşluk seçili düğmeyi çalıştırmaktadır; klavyeyle gezinirken seçili
denetimin çevresinde bir çerçeve görünmektedir. Menülerde ↑ ↓, sekme gruplarında (ör.
İstatistikler'deki dönem seçimi) ← → ile ilerlenmektedir; Esc menüyü veya pencereyi kapatmakta ve
odağı açan düğmeye geri götürmektedir.

Renk seçimi gibi seçenek grupları tek bir Tab durağıdır: Tab odağı seçili seçeneğe getirmekte,
oklar seçenekler arasında gezinmekte, Boşluk veya Enter seçmektedir. Üstünde açık bir pencere
yokken Esc, başlıktaki geri düğmesi gibi bir önceki ekrana dönmektedir. Dönülen ekranda odak
bırakılan düğmededir; yeni açılan bir ekranda ise ilk Tab ekranın ilk düğmesine gitmekte ve ↑ ↓,
Page Up/Down, Boşluk, Home ve End ekranı kaydırmaktadır.

Bir metin alanında yazılmıyorken şu tuşlar **Not ekle** dışındaki her ekranda çalışmaktadır;
**Not ekle** ekranında yalnızca Ayarlar kısayolu geçerlidir:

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

Bir desteyi sürüklemeden taşımak için, taşıma ayarı açıkken satırındaki taşıma tutamacına Tab ile gelinir ve ↑ veya ↓
tuşuna basılır; deste kardeşleri arasında bir sıra yukarı veya aşağı gider. Sayı alanlarında ↑ ↓
değeri birer artırır veya azaltır.

## İlgili konular

- [Desteler](04-decks.md)
- [Kart ekleme ve düzenleme](08-adding-and-editing.md)
- [Kartlarım ve arama](10-browser-and-search.md)
- [Ayarlar](16-settings.md)

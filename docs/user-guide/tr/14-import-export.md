---
id: import-export
title: İçe ve dışa aktarma
summary: Anki paketlerini ve CSV/TSV/TXT dosyalarını içe aktarma, desteleri ve koleksiyonu dışa aktarma, koleksiyonu yeni cihaza taşıma.
order: 14
web_path: /yardim/ice-disa-aktarma
app_help: help?article=import-export
app_screens:
  - "İçe aktar — app/import.tsx"
  - "İçe aktarma günlüğü — components/ImportLogView.tsx"
  - "Dışa aktar — app/export.tsx, components/DeckExportSelector.tsx"
  - "Dosya devri (Paylaş › TusAnkim) — app/_layout.tsx; web: components/WebAppIntegrations.tsx"
  - "Ayarlar › Veri yönetimi › İçe ve dışa aktar — components/settings/SettingsScreen.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# İçe ve dışa aktarma

Bu makale, başka bir yerde hazırlanmış kartların TusAnkim'e alınmasını (içe aktarma) ve
destelerin bir dosyaya kaydedilmesini (dışa aktarma) anlatmaktadır. TusAnkim, Anki'nin `.apkg` ve
`.colpkg` paketleriyle ve CSV/TSV/TXT metin dosyalarıyla çalışmaktadır. Hesap eşitlemesi açık
değilse bir cihazdan diğerine geçişte de bu dosyalar kullanılmaktadır.

<a id="import"></a>
## İçe aktarma
<!-- Uygulamada: İçe aktar ekranı başlığındaki ⓘ (yeni, app/import.tsx:643-647) → help.import.sheet → "Daha fazla bilgi" → bu bölüm -->

**İçe aktar** ekranı bütün dosya türlerini içe aktarmaktadır. Ekran şu yollarla açılır:

- **Desteler** ekranında sağ üstteki **•••** düğmesi › **İçe aktar**
- **Ayarlar › Veri yönetimi › Deste ve verileri içe aktar**
- Dosyanın başka bir uygulamadan TusAnkim'e gönderilmesi (bkz. [aşağıda](#open-from-files)).

1. **Dosya seç**'e dokunulur ve dosya seçilir.
2. Uygulama dosyanın türünü uzantısından anlar ve o türün seçeneklerini gösterir. Başka bir dosya
   seçmek için **Değiştir**'e dokunulur.
3. Seçenekler gözden geçirilir ve alttaki **İçe aktar** düğmesine dokunulur.
4. İşlem bitince **İçe aktarma günlüğü** açılır. **Tamamlandı** önceki ekrana döndürür.

| Dosya | Ne olur? |
| --- | --- |
| `.apkg` | Deste paketi: desteler, not türleri, medya ve isteğe bağlı çalışma geçmişi koleksiyona **eklenir**. Adı `.zip` olarak değişmiş paketler de böyle açılır. |
| `.colpkg` | Koleksiyon paketi: bütün koleksiyonun **yerine geçer**. |
| `.csv`, `.tsv`, `.txt` | Metin dosyası: her satır bir not olur. |

Başka bir dosya türü seçildiğinde **Bilinmeyen dosya biçimi** uyarısı çıkmaktadır. Büyük
paketlerin içe aktarılması zaman alabilir; düğmedeki gösterge dönerken uygulamanın açık tutulması
gerekmektedir. Her paket içe aktarmasından önce otomatik bir güvenlik yedeği alınır (bkz.
[Yedekler ve bakım](15-backups-and-maintenance.md#backup-safety)).

<a id="open-from-files"></a>
## Dosyalar, Mail veya AirDrop'tan açma
<!-- Uygulamada: dosya devri app/_layout.tsx:596-620; iOS belge türleri app.json:25-75; web sürükle-bırak components/WebAppIntegrations.tsx:58-116 -->

iPhone'da bir `.apkg`, `.colpkg`, `.csv`, `.tsv` veya `.txt` dosyası doğrudan TusAnkim'e
gönderilebilmektedir. **Dosyalar** uygulamasında dosyaya basılı tutulur (Mail'deki ekte ve
AirDrop'la gelen dosyada da aynı yol izlenir), **Paylaş**'a dokunulur ve listeden **TusAnkim**
seçilir. **İçe aktar** ekranı dosya seçilmiş olarak açılır. `.zip` uzantılı bir paket ise
uygulamanın içinden **Dosya seç** ile açılmaktadır.

> **Web sürümünde:** Dosya tarayıcı penceresinin üzerine sürüklenip bırakılmaktadır; bu sırada
> **İçe aktarmak için bırakın** yazısı görünmektedir. Uygulama bilgisayara yüklendiyse desteklenen
> dosyalar dosya yöneticisinin **Birlikte aç** menüsünden de açılabilmektedir.

<a id="import-apkg"></a>
## Deste paketi (.apkg)
<!-- Uygulamada: İçe aktar › İÇE AKTARMA SEÇENEKLERİ (.apkg) app/import.tsx:878-915 -->

Paylaşılan desteler ile Anki'den veya TusAnkim'den dışa aktarılan desteler bu biçimdedir. Paketin
içeriği koleksiyona eklenmekte, var olan kartlardan hiçbiri silinmemektedir. Seçenekler şunlardır:

- **Çalışma ilerlemesini içe aktar** (açık): Kartlar paketteki tarihleri, aralıkları ve tekrar
  geçmişiyle gelmektedir. Kapalıysa kartlar yeni kart olarak gelmekte ve yeni kartların sonuna
  eklenmekte; bayraklar, `marked` ve `leech` etiketleri ve paketin tekrar geçmişi
  alınmamaktadır. Başkasının
  paylaştığı bir destenin sıfırdan çalışılması için bu seçenek kapatılmalıdır.
- **Deste ayarlarını içe aktar** (açık): Paketteki [ayar gruplarını](02-key-concepts.md#presets)
  getirmektedir. Koleksiyonda aynı ayarlara sahip bir grup varsa o grup kullanılmaktadır.
  Kapalıysa yeni desteler varsayılan ayar grubuyla açılmakta, var olan destelerin ayarları
  değişmemektedir.
- **GÜNCELLEMELER › Notları güncelle** ve **Not türlerini güncelle**: Paketteki bir not veya not
  türü koleksiyonda da varsa ne olacağını belirlemektedir. **Yeniyse** (varsayılan) yalnızca
  paketteki sürüm koleksiyondakinden sonra değiştirilmişse günceller. **Her zaman** her durumda
  paketteki sürümü yazar. **Asla** koleksiyondaki sürümü olduğu gibi bırakır.

| Paketteki öğe | Ne olur? |
| --- | --- |
| Koleksiyonda olmayan not | Kartlarıyla birlikte paketteki deste yapısına eklenir. Eksik üst desteler oluşturulur. |
| Koleksiyonda da olan not | **Notları güncelle** seçimine göre alanları ve etiketleri güncellenir. Var olan kartların çalışma durumu hiçbir seçimde değişmez; pakette yeni olan kartlar eklenir. |
| Koleksiyonda da olan ama not türü değişmiş not | Güncellenmez; günlükte **Not türü değişmiş olanlar** grubunda görünür. |
| Koleksiyondakiyle aynı adlı deste | Kartlar koleksiyondaki desteye eklenir (büyük/küçük harf fark etmez). |
| Aynı adlı ama yapısı farklı not türü | Paketin türü ayrı bir kopya olarak, adının sonuna `(Imported)` eklenerek gelir. |
| Medya dosyası | Kopyalanır. Aynı adlı ama içeriği farklı bir dosya varsa paketteki dosya yeni bir adla eklenir ve notlar o dosyaya bağlanır. |

> **Anki'den farkı:** Not türlerini birleştirme seçeneği bulunmamaktadır. Alanları veya kart
> şablonları değişmiş bir not türü koleksiyondakiyle birleştirilmemekte, ayrı bir kopya olarak
> eklenmekte ve koleksiyondaki notlar değişmeden kalmaktadır.

<a id="import-colpkg"></a>
## Koleksiyon paketi (.colpkg)
<!-- Uygulamada: İçe aktar › .colpkg uyarısı app/import.tsx:916-923; Koleksiyon değiştirilsin mi? onayı app/import.tsx:449-458 -->

Koleksiyon paketi, [koleksiyonun](02-key-concepts.md#collection) tamamının yerine geçmektedir:
desteler, notlar, kartlar, not türleri, ayar grupları ve tekrar geçmişi paketteki hâline
dönmektedir. Anki'de olduğu gibi koleksiyon kendi **Sonraki günün başlangıcı**, ileriden öğrenme
sınırı, zaman kutusu, FSRS anahtarı ve günlük sınır kurallarını da getirmektedir. Bu cihazdaki medya dosyaları, diğer
uygulama ayarları, Kronometre kayıtları ve yedekler olduğu gibi kalmaktadır.

1. Dosya seçilir; seçenekler yerine bir uyarı görünür.
2. **İçe aktar**'a dokunulur ve **Koleksiyon değiştirilsin mi?** sorusu **Tamam** ile onaylanır.
3. İşlem başlamadan önce bir güvenlik yedeği alınmaktadır. Değişiklikten vazgeçilirse bu yedek
   **Yedekler** ekranından geri yüklenebilir (bkz.
   [Yedeği geri yükleme](15-backups-and-maintenance.md#restore)).

Koleksiyonda okunamayan satırlar varsa işlem başlamadan durmakta ve **Önce onar** uyarısı
çıkmaktadır.
Bu durumda **Onar ve optimize et** çalıştırıldıktan sonra işlem yeniden denenmelidir (bkz.
[Onar ve optimize et](15-backups-and-maintenance.md#repair)).

<a id="import-text"></a>
## Metin dosyaları (CSV, TSV, TXT)
<!-- Uygulamada: İçe aktar › metin dosyası seçenekleri app/import.tsx:708-876 -->

Metin dosyasında her satır bir not, her sütun bir alandır. Dosya Excel, Numbers veya Google
E-Tablolar ile hazırlanabilmektedir:

- Türkçe karakterlerin doğru görünmesi için dosya **UTF-8** olarak kaydedilmelidir (Excel'de
  **CSV UTF-8** biçimi).
- İlk satır "Soru, Cevap, Etiket" gibi sütun adlarıysa **İlk satır sütun adları** seçeneği
  kendiliğinden açılmakta ve bu satır not olarak eklenmemektedir. Tahmin yanlışsa seçenek elle
  değiştirilebilir; önizleme hemen güncellenir. "Etiket" adlı sütun etiketlere eşlenmektedir.
- `#` ile başlayan satırlar not sayılmamaktadır.
- `.tsv` dosyalarında sütunlar sekmeyle ayrılmaktadır. `.csv` ve `.txt` dosyalarında ayırıcıyı uygulama
  tahmin etmektedir.

Dosyanın başına `#` ile başlayan satırlar yazılarak seçenekler önceden belirlenebilir:

| Satır | Ne yapar? |
| --- | --- |
| `#separator:tab` | Ayırıcıyı belirler: `tab`, `comma`, `semicolon`, `pipe`, `colon`, `space` veya karakterin kendisi. |
| `#html:true` | Alanlar HTML olarak okunur (kalın yazı, resim gibi). |
| `#deck:Farmakoloji` | **Deste** satırında bu deste seçili gelir. Böyle bir deste yoksa satırın altında **Yeni deste oluşturulacak: Farmakoloji** yazar; deste ancak **İçe aktar**'a dokunulduğunda oluşturulur. Başka bir deste de seçilebilir. |
| `#notetype:Basic` | Bu adda bir not türü varsa seçili gelir (büyük/küçük harf fark etmez). **Temel** türünün dosyadaki adı `Basic`'tir. |
| `#tags:deneme-1` | Bütün notlara etiket ekler. |
| `#tags column:3` | Etiketleri 3. sütundan okur. |
| `#deck column:4`, `#notetype column:5` | Her satırın destesini veya not türünü o sütundan okur. Olmayan desteler oluşturulur. |
| `#guid column:1` | Her notun benzersiz kimliğini o sütundan okur; yeniden içe aktarmada aynı not güncellenir. |
| `#columns:…` | Sütunlara ad verir; adı bir alanınkiyle aynı olan sütun o alana eşlenir. |
| `#if matches:keep current`, `#match scope:notetype + deck` | **Mevcut notlar** ve **Eşleşme kapsamı** seçimlerini önceden ayarlar. |

Örnek bir dosya (sütunlar sekmeyle ayrılmıştır):

```
#separator:tab
#html:false
#tags column:3
Atropinin etki mekanizması?	Muskarinik reseptör antagonisti	farmakoloji
```

<a id="import-options"></a>
## Metin içe aktarma seçenekleri
<!-- Uygulamada: İÇE AKTARMA SEÇENEKLERİ app/import.tsx:710-778; ALAN EŞLEMESİ 780-839; ÖNİZLEME 841-874 -->

- **Alanları ayıran:** Uygulama ayırıcıyı tahmin etmekte ve satırda **(tahmin)** ibaresi
  görünmektedir. Önizlemede
  sütunlar yanlış bölünmüşse buradan **Virgül**, **Noktalı virgül**, **Sekme** gibi doğru ayırıcı
  seçilmelidir. Metinde iki nokta (`:`) veya noktalı virgül bulunması tahmini yanıltabilmektedir.
- **Kapanmayan tırnak:** Bir alan `"` ile başlayıp tırnak kapanmazsa sonraki satırların tümü o
  alanın içinde kalmaktadır. Uygulama bu durumda tırnağın bulunduğu satırı bildirmektedir; tırnak
  dosyada kapatılmalı veya silinmeli, ardından dosya yeniden seçilmelidir.
- **Alanlarda HTML'e izin ver:** Kapalıyken metin yazıldığı gibi görünmekte ve satır sonları
  korunmaktadır.
  Açıkken `<b>` gibi etiketler biçimlendirme olarak okunmaktadır. Dosyada HTML varsa seçenek
  kendiliğinden açılmaktadır.
- **Not türü** ve **Deste:** Notların hangi türle ve hangi desteye ekleneceğini belirlemektedir.
  Dosyada `#notetype:` ve `#deck:` satırları varsa bu seçimler onlarla başlamakta ve
  değiştirilebilmektedir. Deste
  listesinden yeni bir deste de oluşturulabilmektedir. Dosya bunları bir sütundan veriyorsa satırda
  **Dosyadan (sütun N)** ibaresi görünmektedir.
- **Mevcut notlar:** Aynı not türünde ilk alanı aynı olan bir not (dosyada kimlik sütunu varsa aynı
  kimlikli not) koleksiyonda zaten varsa uygulanacak işlemi belirlemektedir. **Güncelle**
  (varsayılan) dosyadaki içeriği yazmakta, eşlenmemiş alanlar ve etiket sütunu yoksa etiketler
  korunmaktadır. **Koru** satırı atlamakta, **Kopyala** ise yine de yeni not eklemektedir.
- **Eşleşme kapsamı:** **Not türü** bütün destelerde eşleşme aramakta, **Not türü ve deste** ise
  yalnızca seçilen destede kartı olan notları eşleşmiş saymaktadır.
- **Tüm notları etiketle** ve **Güncellenen notları etiketle:** Etiketler boşlukla ayrılarak
  yazılmaktadır. İkinci alandaki etiketler (ör. `guncellendi-ekim`) yalnızca güncellenen notlara
  eklenmektedir.
- **ALAN EŞLEMESİ:** Her sütunun hangi alana gideceği seçilmektedir; **Etiketler** sütunu etiket
  olarak okunmakta, **Yok sayıldı** sütunu alınmamaktadır. İlk alan bir sütuna eşlenmeli, bir alan ise yalnızca bir
  sütundan gelmelidir.
- **ÖNİZLEME:** İlk satırların nasıl bölündüğünü göstermektedir.

**İçe aktar**'a dokunulduğunda var olan notlardan bazıları güncellenecekse uygulama önce **Mevcut
notlar güncellensin mi?** sorusuyla kaç notun ekleneceğini, güncelleneceğini ve atlanacağını
gösterir ve onaydan sonra bir güvenlik yedeği alır. Yalnızca yeni not ekleyen bir içe aktarma
yedek almamaktadır.

<a id="import-log"></a>
## İçe aktarma günlüğü
<!-- Uygulamada: components/ImportLogView.tsx:84-197; paket satırları app/import.tsx:532-586 -->

İçe aktarma bitince dosyada kaç not bulunduğu, kaçının eklendiği ve kaçının atlandığı
gösterilmektedir. Her
grup başlığına dokunularak grubun açıklaması ve metin dosyalarında o gruptaki notlar (grup başına
ilk 200 not) görülebilmektedir.

| Grup | Anlamı |
| --- | --- |
| **Eklenen notlar** | Yeni not olarak eklendi. |
| **Güncellenen notlar** | Var olan bir not dosyadaki içerikle güncellendi. |
| **Zaten mevcut olanlar** | Koleksiyonda zaten vardı; değiştirilmedi. |
| **İlk alanı eşleşenler** | İlk alanı var olan bir notla aynıydı: **Koru** seçiliyken atlandı, **Kopyala** seçiliyken yine de eklendi. |
| **Not türü değişmiş olanlar** | Eşleşen not başka bir not türünde olduğu için güncellenmedi. |
| **Not türü bulunamayanlar** | Satırın istediği not türü koleksiyonda yok; atlandı. |
| **İlk alanı boş olanlar** | İlk alan boş olduğu için kart üretilemedi; atlandı. |

Paketlerde günlük yalnızca sayıları göstermekte, notları tek tek listelememektedir. Ek satırlar
kaç kartın ilerlemesiyle geldiğini, kaç tekrar kaydının ve medya dosyasının eklendiğini
bildirmektedir.
Turuncu satırlar dikkat gerektiren durumları göstermektedir: atlanan medya dosyaları ya da paketin
deste ve not türü bilgisi okunamadığı için notların basit not türleriyle içe aktarılması.

<a id="export"></a>
## Dışa aktarma
<!-- Uygulamada: Dışa aktar ekranı başlığındaki ⓘ (yeni, app/export.tsx:228-232) → help.export.sheet → "Daha fazla bilgi" → bu bölüm -->

**Dışa aktar** ekranı dört yoldan açılmaktadır:

- **Desteler › ••• › Dışa aktar:** Bütün desteler seçili gelmektedir.
- Bir destenin satırındaki **•••** › **Desteyi dışa aktar:** O deste ve alt desteleri seçili
  gelmektedir.
- **Ayarlar › Veri yönetimi › Verileri dışa aktar.**
- **Kartlarım** ekranında kartlar seçilip **Diğer** › **Kartları dışa aktar** (notlar görünümünde
  **Notları dışa aktar**) kullanılır. Seçilen kartların notlarındaki diğer kartlar da dosyaya
  eklenmektedir.

1. **Dışa aktarma biçimi** seçilir (aşağıda).
2. Deste paketi veya metin dosyası için **Dışa aktarılacak desteler** listesinde desteler
   işaretlenir. Bir üst desteye dokunmak alt destelerini de seçer; **Tümünü seç** ve **Temizle**
   hepsini birden değiştirir. Koleksiyon paketi her zaman koleksiyonun tamamı olduğu için bu liste
   gösterilmez.
3. **Dahil et** seçenekleri belirlenir (aşağıda) ve **Dışa aktar**'a dokunulur. iPhone'da paylaşım
   sayfası açılır; dosya **Dosyalar'a Kaydet** ile saklanabilir ya da AirDrop veya Mail ile
   gönderilebilir. Ekranda kaç not, kart ve medya dosyasının dışa aktarıldığı yazar.

TUS Kartları paketi ve filtrelenmiş desteler bu listede yer almamaktadır. Dışa aktarılan dosya
şifrelenmez; bu nedenle yalnızca güvenilen kişilere ve yerlere gönderilmelidir.

> **Web sürümünde:** Dosya bilgisayara indirilmektedir. Telefon veya tablet tarayıcısında paylaşım
> sayfası açılabilmektedir.

<a id="export-formats"></a>
## Dışa aktarma biçimleri
<!-- Uygulamada: Dışa aktarma biçimi seçici app/export.tsx:260-264, liste 352-365 -->

| Biçim | İçinde ne var? | Ne zaman kullanılır? |
| --- | --- | --- |
| **Anki Koleksiyon Paketi (.colpkg)** | Bütün koleksiyon; çalışma ilerlemesi, tekrar geçmişi, ayar grupları, koleksiyon ayarları ve bütün medya dosyalarıyla. | Yeni cihaza geçerken. **Kartlarım** ekranından açıldığında yoktur. |
| **Anki Deste Paketi (.apkg)** | Seçilen desteler veya kartlar, kullandıkları not türleri ve medya. | Bir desteyi paylaşırken veya bir bölümünü taşırken. |
| **Düz Metin Notları (.txt)** | Her not bir satırda, alanlar sekmeyle ayrılmış, başta `#` satırları. | Tabloda düzenleyip geri içe aktarmak için. |
| **Düz Metin Kartları (.txt)** | Her kart bir satırda: soru ve cevap, kartta göründüğü hâliyle. | Okumak veya yazdırmak için; not türü bilgisi taşımaz. |

Dosya adı seçime göre verilmektedir: bütün koleksiyon için `koleksiyon.colpkg`, bir deste için
destenin adı, **Kartlarım** seçimi için `secili-kartlar.apkg`; metin dosyalarında adın sonuna
`-notlar` veya `-kartlar` eklenir.

<a id="export-options"></a>
## Dahil edilecekler
<!-- Uygulamada: Dahil et: app/export.tsx:266-326 -->

Paketlerde şu seçenekler bulunmaktadır:

- **Medyayı dahil et** (açık): Kartların kullandığı ve bu cihazda bulunan resim ve ses dosyaları
  pakete eklenir.
- **Çalışma programını dahil et** (yalnızca .apkg; açık, ekran tek bir desteden açıldığında
  kapalı): Açıkken kartlar ilerlemeleri, tekrar geçmişleri ve bayraklarıyla gitmektedir.
  Kapalıyken kartlar yeni kart olarak gitmekte; geçmiş, bayraklar, `marked` ve `leech` etiketleri
  çıkarılmaktadır.
  Kişisel ilerlemenin taşınmasında açık, destenin başkasıyla paylaşılmasında kapalı olmalıdır.
- **Deste ayarlarını dahil et** (yalnızca .apkg, kapalı): Destelerin ayar grupları da pakete
  girmektedir.
- **Eski Anki sürümlerini destekle** (kapalı): Paketi, 2.1.50'den eski Anki sürümlerinin de
  açabileceği biçimde yazmaktadır.
- **.colpkg** her zaman ilerleme, ayar grupları ve koleksiyon ayarlarıyla birlikte dışa
  aktarılmaktadır.

Metin dosyalarında şu seçenekler bulunmaktadır:

- **HTML ve medya referanslarını dahil et** (açık): Kapalıyken alanlar düz metne çevrilmekte, resim
  ve ses referansları çıkarılmaktadır.
- **Düz Metin Notları** için ayrıca **Etiketleri dahil et** (açık), **Deste adını dahil et**,
  **Not türü adını dahil et** ve **Benzersiz kimliği dahil et** (kapalı) seçenekleri
  bulunmaktadır. Benzersiz kimlik açıkken dosya sonradan geri içe aktarıldığında aynı notlar
  güncellenmekte ve kopyalar oluşmamaktadır.

Dışa aktarılan paketler Anki'nin paket biçiminde yazılmaktadır. Otomatik testler, bir paketin
TusAnkim ile Anki arasında 100 kez gidip geldikten sonra değişmeden kaldığını denetlemektedir.

<a id="move-to-new-device"></a>
## Koleksiyonu yeni bir cihaza taşıma
<!-- Uygulamada: Dışa aktar (colpkg) app/export.tsx; İçe aktar (colpkg) app/import.tsx:449-458 -->

Hesapta eşitleme açıldığında koleksiyon, notlardaki fotoğraf ve seslerle birlikte iPhone ile web
arasında eşitlenmektedir. Eşitleme kullanılmıyorsa koleksiyon bir dosyayla taşınmaktadır.

1. Eski cihazda **Desteler › ••• › Dışa aktar** açılır. Bütün desteler seçili kalır, biçim
   **Anki Koleksiyon Paketi (.colpkg)** olarak seçilir ve **Medyayı dahil et** açık bırakılır.
2. **Dışa aktar**'a dokunulur. Dosya paylaşım sayfasında AirDrop ile yeni cihaza gönderilir ya da
   **Dosyalar'a Kaydet** ile iCloud Drive'a kaydedilir.
3. Yeni cihazda TusAnkim kurulur, dosya **Paylaş › TusAnkim** ile açılır, **İçe aktar**'a
   dokunulur ve **Koleksiyon değiştirilsin mi?** sorusu onaylanır.
4. Desteler ve birkaç kart kontrol edilir. Eski cihazdaki koleksiyon ancak bu kontrolden sonra
   silinmelidir.

Taşınanlar desteler, notlar, kartlar, not türleri, ayar grupları, medya, çalışma ilerlemesi ve
tekrar geçmişidir. Uygulama ayarları (dil, tema, bildirimler), Kronometre kayıtları, yedekler ve
TUS Kartları paketi taşınmamaktadır. TUS Kartları paketi yeni cihazda yeniden kurulur; paketteki
kartların çalışma durumu bu yolla taşınmaz.

Yeni cihaza daha önce eklenmiş kartlar bu işlemde silinmektedir. Bu kartların korunması için
bulundukları desteler önce **.apkg** olarak dışa aktarılmalı, taşımadan sonra geri içe
aktarılmalıdır. Eski
cihazdaki bir yedek de aynı yolla taşınır (bkz.
[Yedeği paylaşma](15-backups-and-maintenance.md#share-backup)). Anki'den geçiş
[Anki ile birlikte kullanma](19-using-with-anki.md) makalesinde anlatılmıştır.

> **Anki'den farkı:** AnkiWeb hesabıyla eşitleme yoktur. TusAnkim hesabı kullanılmıyorsa taşıma
> bir dosyayla yapılmakta ve hedef cihazdaki koleksiyonun yerine geçmektedir.

<a id="share-with-others"></a>
## Bir desteyi başkasıyla paylaşma

1. Destenin satırındaki **•••** › **Desteyi dışa aktar**'a dokunulur. Biçim **Anki Deste Paketi
   (.apkg)** olarak gelir.
2. Alıcının desteyi sıfırdan çalışması için **Çalışma programını dahil et** kapalı, **Medyayı
   dahil et** açık bırakılır.
3. **Dışa aktar**'a dokunulur ve dosya gönderilir.

Alıcı dosyayı TusAnkim'de **İçe aktar** ile açabilmektedir; Anki de bu paketleri açar. Kişisel not
veya etiket içeren destelerin paylaşılmadan önce gözden geçirilmesi gerekmektedir. TUS Kartları
paketindeki desteler paylaşılamaz.

<a id="limits"></a>
## Sınırlar
<!-- Uygulamada: boyut uyarısı app/import.tsx:268-278; sınırlar lib/importApkg.ts:43-58, lib/importApkgMedia.ts:19-25, lib/archiveSecurity.ts:7-10, app/import.tsx:59-66 -->

| Ne? | Sınır |
| --- | --- |
| Deste veya koleksiyon paketi | En fazla 400 MB |
| Paketteki tek bir medya dosyası | En fazla 100 MB; daha büyükler atlanır ve günlükte belirtilir |
| Paketteki bütün dosyalar | Açıldığında toplam 2 GB ve 200.000 dosya |
| Paketteki kayıtlar | 1 milyon not, 2 milyon kart, 5 milyon tekrar kaydı |
| Metin dosyası | En fazla 50 MB |
| Önizleme ve alan eşlemesi | İlk 5 satır; en fazla 24 sütun |

Dosyanın kendisi sınırı aşıyorsa **Dosya çok büyük. Paketler en fazla 400 MB, metin dosyaları en
fazla 50 MB olabilir.** uyarısı, paketin içindeki bir sınır aşılıyorsa **Paket veya içindeki bir
dosya güvenli boyut sınırını aşıyor.** uyarısı çıkmaktadır. İki durumda da koleksiyon değişmez.

TUS Kartları paketinden kart içeren bir dosya içe aktarılamaz; paket yalnızca uygulamanın içinden
kurulmaktadır (bkz. [TUS Kartları paketi](17-tus-card-pack.md)). **Yedekler** ekranındaki
yedekler bu ekrandan değil, kendi ekranlarından geri yüklenir.

## İlgili konular

- [Yedekler ve bakım](15-backups-and-maintenance.md)
- [Anki ile birlikte kullanma](19-using-with-anki.md)
- [Desteler](04-decks.md)
- [Not türleri ve kart şablonları](09-note-types.md)
- [Kartlarım ve arama](10-browser-and-search.md)

---
id: decks
title: Desteler
summary: Deste listesi ve sayıların anlamı; deste ve alt deste oluşturma, taşıma, silme, deste menüsü, genel bakış ve deste kısayolu.
order: 4
web_path: /yardim/desteler
app_help: help?article=decks
app_screens:
  - "Desteler sekmesi — app/(tabs)/decks.tsx"
  - "Deste satırı ve sütunlar — components/decks/DeckListTable.tsx"
  - "Genel bakış — app/deck-overview.tsx"
  - "Deste seçici — components/DeckPickerModal.tsx"
  - "Kenar çubuğu (yalnızca geniş web penceresi) — components/Sidebar.tsx"
verified_against: local d6b3cf3 (2026-11-27; copy audit docs/claims/decks-help-claims.md)
---

# Desteler

Uygulamanın normal başlangıç ekranı **Desteler**'dir. Hesap sunucusu tanımlı bir derlemenin ilk
açılışında önce isteğe bağlı giriş ekranı çıkabilir; **Hesapsız devam et** ile geçebilirsiniz.
Deste açan bir bağlantı veya kestirme farklı bir ekranla başlayabilir. Desteler'de kart sayılarını
görür, bir deste adına dokunarak çalışmaya geçersiniz. Deste oluşturma, adlandırma, taşıma ve silme
de buradan yapılır.

<a id="deck-list"></a>
## Deste listesi

Ekranı yukarıdan aşağıya şöyle okursunuz:

- **Başlık:** **Desteler** yazısı, sayıları yeniden hesaplayan **↻** düğmesi ve sağ üstte
  **⋮** (Diğer seçenekler) düğmesi.
- **Sütun başlıkları:** **DESTE**, **Yeni**, **Öğrenme**, **Tekrar**.
- **Deste satırları.** Her satırda soldan sağa:
  - alt destesi olan destelerde açma/kapama oku (alt destesi yoksa bu sütun boş kalır),
  - destenin adı,
  - üç sayı (bkz. [Sayılar ne anlama gelir?](#deck-counts)),
  - **⠿** taşıma tutamacı,
  - **•••** deste menüsü.
- **Alt çubuk:** ekranın altında yüzen araç çubuğu. Solda **Kartlarım** ve **Kronometre**, sağda **İstatistik** ve
  **Ayarlar**; ortadaki **Ekle** düğmesi deste, filtrelenmiş deste veya kart ekler.
  Dar ekranda uzun listeyi aşağı kaydırdığınızda çubuk gizlenebilir. Biraz yukarı kaydırınca, listenin
  başına veya sonuna yaklaşınca ve bu ekrana dönüşte geri gelir; süre dolunca kendiliğinden açılmaz.
  Ekran okuyucu açıkken gizlenmez.

Alt destelerin açık veya kapalı durumu kaydedilir ve yeniden açılışta kullanılır. Filtrelenmiş
desteler mavi eğik adlarıyla ayırt edilir; adlarının solunda ayrı bir deste simgesi yoktur.

**TUS Kartları paketi** kurulu değilse listenin üstünde kilitli paket satırı görünür:
**TUS Kartları**, "9.575 kart · 12 ders · 106 alt deste" ve **Ücretsiz aç**. Buradaki 12 grup,
11 temel/klinik çalışma alanı ile **Deneme ve Soru** grubudur. Satır paket ekranını açar; kurulum
sürerken ilerleme metni gösterilebilir. Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

İlk koleksiyonda **Varsayılan** destesi bulunur. Kart eklerken seçilen hedef düzenleyicide
görünür; mevcut deste veya yeni kart hedefi ayarı kullanılabilir. Boş Varsayılan'ın alt destesi
yoksa ve başka bir üst düzey deste varsa liste onu gizler. İçine kart gelince görünür; kart ekleme
seçicisinde hedef olarak sunulmaya devam eder.

TUS paketi dışında kartınız yoksa ve karşılama kartını kapatmadıysanız **Hoş geldiniz** kartı
görünür. **Kart ekle** ve **İçe aktar** seçeneklerini, paket henüz kurulu değilse ayrıca
**TUS paketini aç** seçeneğini sunar. Kendi yazdığınız veya içe aktardığınız kartlar kartı gizler;
kapatma tercihi yerel koleksiyonda saklanır. Koleksiyon sıfırlama/geri yükleme bu tercihi değiştirebilir.

<a id="deck-counts"></a>
## Sayılar ne anlama gelir?

| Sütun | Gösterdiği |
| --- | --- |
| **Yeni** | Normal destede çalışmaya uygun yeni-kuyruk kartları; sıfırlanmış kartlar da olabilir. Günlük yeni kart kotası uygulanmaz. |
| **Öğrenme** | Şimdi veya önceden öğrenme sınırı içinde vadesi gelen gün içi öğrenme/yeniden öğrenme; bugün vadesi gelen günlük öğrenme de tekrar limitinden pay kullanır. |
| **Tekrar** | Bugün vadesi gelen/geciken uygun tekrar kartları; günlük öğrenmenin de kullandığı kalan tekrar limitiyle sınırlıdır. Ayara göre üst deste limitleri de etkileyebilir. |

- Üst destenin satırı alt destelerindeki uygun kartları da kapsar; limitler ve kardeş kartları gömme ayarları sayıyı etkileyebilir.
- Askıya alınmış ve gömülü kartlar sayılmaz.
- Filtrelenmiş destenin ayırdığı kartlar kendi destesinin uygun sayısından çıkarılır. Filtre
  satırı kendi oturum/kuyruk kurallarıyla sayar; önizleme modu kartları tekrar olarak sayabilir.
- Sayılar ekran her açıldığında yeniden hesaplanır. Liste açıkken bir öğrenme kartının sırası
  gelirse **↻** ile yenileyin.
- "Birkaç dakika", **Ayarlar**'daki **Önceden öğrenme sınırı** kadardır (varsayılan 20 dakika).

> **Anki'den farkı:** TusAnkiM normal destelerde uygun yeni kartlara günlük kota uygulamaz;
> **Yeni** sayısı TUS paketinde binlerce olabilir. Askı, gömme ve filtre rezervasyonu gibi uygunluk
> kuralları sürer. **Tekrar** günlük limitlerle sınırlıdır. Filtrelenmiş oturumların ayrıca kendi
> sayım ve toplama sınırları vardır. Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).

<a id="open-and-study"></a>
## Bir desteyi açmak ve çalışmak

Deste adına dokunun: çalışma ekranı o desteyle açılır; uygun alt deste kartları da kapsama girer.
Hazır kart yoksa bekleme veya tamamlanma ekranı çıkabilir. Normal deste listesi akışında geri
düğmesi veya iOS geri hareketi listeye döner; açık dallar ve liste konumu korunur.

Destenin açıklamasını, bugünkü sayılarını ve gömülü kartlarını görmek isterseniz önce
**••• › Genel bakış**'ı açın (bkz. [Genel bakış](#deck-overview)).

> **Anki'den farkı:** Anki masaüstü önce Genel bakış ve **Şimdi çalış** düğmesini gösterir.
> TusAnkiM'de AnkiMobile'daki gibi deste adına dokunmak çalışma ekranını açar; hazır kart varsa
> sorusu gösterilir.

Çalışma ekranının kendisi için bkz. [Çalışma ekranı](05-studying.md).

<a id="create-deck"></a>
## Deste oluşturmak

1. Alt çubuğun ortasındaki **＋** düğmesine dokunun.
2. **Deste oluştur**'u seçin.
3. **Deste adı** alanına adı yazın ve **Oluştur**'a dokunun.

- Adın içine `::` yazarsanız alt deste oluşur: `Farmakoloji::Antibiyotikler`, **Farmakoloji**'nin
  altında açılır. Henüz olmayan üst desteler de birlikte oluşturulur.
- Aynı adda bir deste zaten varsa (büyük/küçük harf farkı gözetilmez) yeni deste açılmaz; mevcut
  deste kullanılır.
- Yeni deste kardeşlerinin en sonuna eklenir ve varsayılan ayar grubuyla başlar. Farklı limit ve
  adımlar için bkz. [Deste seçenekleri](06-deck-options.md#presets).

Kart eklerken, içe aktarırken veya kart taşırken açılan deste seçicilerden de yeni deste
oluşturabilirsiniz (bkz. [Deste seçici](#deck-picker)).

<a id="subdecks"></a>
## Alt desteler

Bir desteyi başka bir destenin altına şu yollarla koyabilirsiniz:

- Adına `::` yazarak (oluştururken veya yeniden adlandırırken),
- **••• › Alt deste oluştur** ile,
- **⠿** tutamacıyla veya deste adını basılı tutup sürükleyerek bir destenin ortasına bırakarak
  (bkz. [Taşımak](#rename-and-move)).

Üst desteyi çalışmak uygun alt deste kartlarını da kapsar. Yeni bir alt deste, üst destenin ayar
grubunu otomatik almaz; normal oluşturma akışında varsayılan ayar grubuyla başlar.

Filtrelenmiş desteler alt deste olamaz ve altlarına deste alamaz. TUS Kartları paketinin
destelerinin altına kendi destenizi koyamazsınız.

<a id="add-menu"></a>
## ＋ menüsü

Alt çubuğun ortasındaki **＋** üç seçenek açar. Menüyü kapatmak için ekranın boş bir yerine dokunun.

- **Filtrelenmiş deste oluştur:** Bir aramaya uyan kartları geçici bir destede toplar.
  Bkz. [Filtrelenmiş deste oluşturmak](11-filtered-decks.md#create-filtered-deck).
- **Deste oluştur:** Bkz. [Deste oluşturmak](#create-deck).
- **Kart ekle:** Düzenleyiciyi açar. Hedef, yeni kart hedefi ayarı ve mevcut/hatırlanan desteye göre
  seçilir; uygun normal deste yoksa **Varsayılan** kullanılır. Filtrelenmiş ve korumalı TUS
  destelerine yeni kişisel kart eklenmez. Ekranda hedefi değiştirebilirsiniz.
  Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).

<a id="more-menu"></a>
## Diğer seçenekler (⋮)

Sağ üstteki **⋮** düğmesi koleksiyonun tamamıyla ilgili işlemleri açar:

- **Boş kartlar:** Ön yüzü boş kalan kartları incelemek ve onaylayarak silmek için ilgili ekranı
  açar; menüye dokunmak tek başına silmez. Bkz. [Boş kartlar](15-backups-and-maintenance.md#empty-cards).
- **İçe aktar:** Desteklenen `.apkg`, `.colpkg` ve metin dosyaları için içe aktarma ekranını açar.
  Koleksiyon değiştiren `.colpkg` işlemi ayrıca onay ve geri yüklenebilir güvenlik yedeği gerektirir.
  Bkz. [İçe ve dışa aktarma](14-import-export.md).
- **Dışa aktar:** Desteklenen kişisel deste veya koleksiyon içeriğini dosyaya aktarma ekranını açar;
  hazır TUS paketi ve paket ilerlemesi dışa aktarılmaz.
- **Yedek oluştur:** Yerel yedek oluşturmayı başlatır. Başarılı olursa mesajdaki **Yedeklerimi yönet**,
  **Yedekler** ekranını açar; hata olursa başarı mesajı verilmez.
- **Yedekten geri yükle:** **Yedekler** ekranını açar. Orada bir yedeği adlandırıp alır veya geri
  yüklersiniz.
  Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).
- **Klavye kısayolları:** Yalnız webde kısayol yardımını açar. Bu menüde genel **Yardım** maddesi
  mevcut değildir; bu rehber webdeki Yardım bölümündedir.

<a id="deck-menu"></a>
## Deste menüsü (•••)

Her satırın sağındaki **•••** o deste için bir menü açar. Menünün başlığında destenin tam yolu
yazar (örneğin "Farmakoloji › Antibiyotikler"). Hangi maddelerin görüneceği deste türüne bağlıdır:

| Madde | Ne yapar? | Nerede görünür? |
| --- | --- | --- |
| **Genel bakış** | Destenin özet ekranını açar. | Hepsi |
| **Kart ekle** | Kendi normal destenizde hedef o destedir; TUS satırında kişisel hedefe yönelir. | Filtrelenmiş desteler hariç |
| **Kartlara göz at** | **Kartlarım**'ı bu deste ve alt desteleriyle açar. | Hepsi |
| **Desteyi yeniden adlandır** | Bkz. [Yeniden adlandırmak](#rename-and-move). | TUS Kartları hariç |
| **Alt deste oluştur** | Bu destenin altına deste ekler. | Normal kendi desteleriniz |
| **Deste seçenekleri** | Limitler, adımlar, ayar grubu. Bkz. [Deste seçenekleri](06-deck-options.md). | Filtrelenmiş desteler hariç |
| **Özel çalışma** | Bkz. [Özel çalışma](11-filtered-decks.md#custom-study). | Filtrelenmiş desteler hariç |
| **Desteyi dışa aktar** | Dışa aktarma ekranını bu desteyle açar. | Normal kendi desteleriniz |
| **Filtre seçenekleri**, **Yeniden oluştur**, **Desteyi boşalt** | Bkz. [Filtrelenmiş deste](11-filtered-decks.md#rebuild-and-empty). | Yalnızca filtrelenmiş desteler |
| **Gömülüleri aç**, **Kısayol oluştur** | İlki gömülü kartları açma seçimi; ikincisi [Deste kısayolu](#deck-shortcut). | İlki gömülü kart varken; kısayol hepsinde |
| **Açıklamayı düzenle** | Bkz. [Deste açıklaması](#deck-description). | Kendi normal desteleriniz; filtrelenmiş ve TUS desteleri hariç |
| **Desteyi sil** | Bkz. [Deste silmek](#delete-deck). | TUS Kartları hariç |

TUS Kartları paketinin desteleri korunur: yeniden adlandırılamaz, taşınamaz, silinemez ve dışa
aktarılamaz.

<a id="rename-and-move"></a>
## Yeniden adlandırmak ve taşımak

**Yeniden adlandırmak:** **••• › Desteyi yeniden adlandır**'ı açın. **Yeni ad** alanında tam
`Üst::Alt` yolu vardır; yolu değiştirerek deste ve alt ağacını başka bir üst desteye taşıyabilirsiniz.
Olmayan üst desteler oluşturulur. Hedef ad doluysa uygun olana kadar `+` eklenir; kendi altına,
filtrelenmiş veya korumalı TUS destesinin altına taşıma reddedilir. **Yeniden adlandır** ile uygulayın.

**Taşımak:** Başka bir üst desteye veya ana seviyeye taşımak için **⠿** tutamacını sürükleyin;
normal bir deste adını yaklaşık 450 ms basılı tutup sürüklemek de aynı işlemi başlatır:

1. Satırın **⠿** tutamacına dokunun ve parmağınızı kaldırmadan sürükleyin.
2. Bırakacağınız yeri seçin:
   - bir satırın **üst kenarı**: o destenin üstüne yerleşir,
   - **alt kenarı**: altına yerleşir,
   - **ortası**: o destenin alt destesi olur.
3. Kapalı bir üst destenin ortasında bir an beklerseniz açılır; daha derindeki desteye
   ulaşabilirsiniz.
4. Bir alt desteyi ana seviyeye çıkarmak için listenin üstünde beliren
   **↑ Ana seviyeye bırak** şeridine bırakın.

Sürüklerken hedef ekranda yazılır. Üst veya alt kenara yaklaşınca liste kendiliğinden kayar.
Deste alt desteleriyle birlikte gider; hedefte ad çakışırsa uygun olana kadar adına `+` eklenir.

Filtrelenmiş desteler ve TUS Kartları desteleri sürüklenemez; tutamaçları soluk görünür. Taşımanın
geri alma düğmesi yoktur: yanlış yere bıraktıysanız desteyi yeniden sürükleyin.

> **Anki'den farkı:** Resmî Anki masaüstü kılavuzu deste listesini alfabetik anlatır. TusAnkiM'de
> aynı düzeydeki uygun desteleri sürükleyerek sıralayabilirsiniz; yeni desteler sona eklenir.

> **Web sürümünde:** Sürükleme fareyle de çalışır. Tutamacın üzerinde durunca bırakma kuralları
> ipucu olarak görünür.

<a id="delete-deck"></a>
## Deste silmek

1. **••• › Desteyi sil**'i seçin.
2. Uyarıyı okuyun ve **Tamam**'a dokunun.
3. **Deste silindi** penceresi etkilenen kart sayısını gösterir. **Geri al** silmeyi geri getirmeyi
   dener; araya giren değişiklikler yüzünden reddedilebilir. **Bitti** sonrası bu tek kullanımlık
   geri alma sunulmaz; bu durum eski bir yedekten geri yükleme olanağını kaldırmaz.

Silinenler: deste, bütün alt desteleri ve içlerindeki kartlar; kartı kalmayan notlar da silinir.
Başka bir destede kardeş kartı olan notlar korunur. Tekrar geçmişiniz silinmez.

- Filtrelenmiş bir desteyi silmek kartlarınızı silmez; kartlar kendi destelerine döner.
  Bkz. [Filtrelenmiş desteyi silmek](11-filtered-decks.md#delete-filtered-deck).
- **Varsayılan** (ID 1) tamamen kaldırılamaz: kartları ve alt desteleri silinir, boş deste normalde
  **Default** adıyla kalır. Bu ad başka bir eski destede doluysa boş bir `+` eki kullanılır.
- TUS Kartları desteleri silinemez ve paket tek başına kaldırılamaz. Bkz.
  [Paketi kaldırma](17-tus-card-pack.md#remove-the-pack).

> **Dikkat:** Deste silme işlemi kendi ön yedeğini oluşturmaz; dönemsel otomatik yedeğin o anı
> kapsadığı varsayılmaz. Önemli bir silme öncesi **⋮ › Yedek oluştur** ile yedek alıp başarılı
> olduğunu kontrol edin. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="deck-overview"></a>
## Genel bakış
<!-- Uygulamada: Desteler › ••• › Genel bakış (app/(tabs)/decks.tsx:1443) ve Genel bakış sayılar kartı ⓘ (yeni, app/deck-overview.tsx:219) → bu bölüm -->

**••• › Genel bakış** destenin özetini açar. Desteler'den yeni filtrelenmiş deste oluşturunca ve
Çalışma Takvimi/Kronometre oturumundaki **Bu desteye git** ile de açılır. Özel çalışma oturumunun
nerede açılacağı başlatıldığı ekrana bağlıdır; mevcut çalışma ekranında doğrudan başlayabilir.

Yukarıdan aşağıya:

- Destenin adı ve (alt desteyse) tam yolu; varsa **DESTE AÇIKLAMASI**.
- Bugünkü **Yeni**, **Öğrenme** ve **Tekrar** sayıları; destenin ayarları ve uygun limit kapsamıyla hesaplanır.
- Gömülü kart varsa **… gömülü kartı şimdi aç**. Elle gömülen ve kardeş gömme birlikte varsa
  hangisini açacağınız sorulur. Çalışma günü değişince gömme kalkar; kartın hemen sıraya girmesi
  vade, limit ve diğer uygunluk koşullarına da bağlıdır (bkz. [Temel kavramlar](02-key-concepts.md#study-day)).
- **Şimdi çalış · … kart**; hazır kart yoksa **Çalışma ekranını aç**. Boşaltılmış filtrelenmiş
  destede düğme **Deste boş — yeniden oluşturun** olarak pasiftir. Genel bakıştan başlatılan
  normal akışta çalışma ekranının geri düğmesi Desteler'e döner.
- Normal destede **Özel çalışma** ve **Deste seçenekleri**; **Deste istatistikleri** filtrelenmiş
  destede de bulunur.

Sağ üstteki **•••** bu ekranda doğrudan **Deste seçenekleri**'ni açar. Filtrelenmiş destelerin
genel bakışında bunların yerine kayıtlı arama ve **Yeniden oluştur**, **Boşalt**, **Filtre
seçenekleri** düğmeleri vardır; bkz.
[Yeniden oluşturmak ve boşaltmak](11-filtered-decks.md#rebuild-and-empty).

<a id="deck-description"></a>
## Deste açıklaması

**••• › Açıklamayı düzenle**, kendi normal destenizin açıklamasını düzenler. Genel bakış desteklenen
kalın/italik/altı çizili yazıyı, listeyi ve güvenli HTTP(S) bağlantılarını gösterebilir. Açıklama
boşsa kutusu görünmez. Filtrelenmiş ve korumalı TUS destelerinde bu düzenleme sunulmaz.

İçe aktarılmış HTML açıklamasında desteklenen biçimler yerel metne dönüştürülür; betikler,
stiller ve güvenli olmayan bağlantılar atılır. Düzenleme alanı kaynak metnini gösterir.
**Markdown olarak yorumla** açıkken desteklenen Markdown biçimleri işlenir; bütün HTML/CSS
özelliklerinin tarayıcıdaki gibi çizileceği anlamına gelmez.

<a id="deck-shortcut"></a>
## Deste kısayolu
<!-- Uygulamada: Desteler › ••• › Kısayol oluştur (app/(tabs)/decks.tsx:1486) → bu bölüm; 18-shortcuts-and-automation.md buraya bağlanır -->

iPhone uygulamasında bir deste için Apple Kestirmeler kaydı oluşturmak için:

1. **••• › Kısayol oluştur**'u seçin.
2. Deste adıyla kestirme ekleme penceresi açılırsa onaylayın. Açılamazsa bir uyarı görebilirsiniz;
   daha sonra yeniden deneyin.
3. Başarılı ekleme sonrasında **Kestirme eklendi** mesajı çıkar; kestirme **Kestirmeler** uygulamasındadır.

Kestirmeyi çalıştırmak ilgili deste bağlantısını TusAnkiM'e iletir. Ekleme penceresini iptal
etmek kestirme oluşturmaz. Siri/ana ekran kullanımı için bkz. [Kısayollar ve otomasyon](18-shortcuts-and-automation.md).

> **Web sürümünde:** **Kısayol oluştur**, panoya yazma başarılıysa deste bağlantısını kopyalar.
> Bağlantıyı yer imi olarak kaydedebilirsiniz; tarayıcı izinleri işlemi engelleyebilir.

<a id="deck-picker"></a>
## Deste seçici

Çalışma, düzenleyici, Kartlarım, İstatistikler, içe aktarma, Deste seçenekleri ve filtrelenmiş
deste formu ortak deste seçiciyi kullanır. Gösterilen desteler ve seçimin etkisi işleme göre değişir:

- Çağıran ekranın aktif/seçili deste dalı başa alınır ve açılır; hedef yoksa köklerin alt katmanı
  gösterilir. Diğer destelerin göreli sırası deste listesinden gelir.
- **Büyüteç** ile arama yaparsınız. Arama kelimelerin başına bakar, büyük/küçük harf ve Türkçe
  karakter farkını önemsemez ve destenin tam yolunda arar: `tus anatomi` yazmak
  "TUS Kartları › Anatomi"yi bulur.
- **＋**, geçerli bir adla oluşturma başarılıysa desteyi burada oluşturur ve mevcut işlem için
  seçer. Aynı ad varsa mevcut deste kullanılır; `::` alt deste oluşturabilir. Korumalı/filtrelenmiş
  bir hedef altına oluşturma gibi geçersiz işlemler hata gösterir.
- Bazı yerlerde listenin başında **Tüm desteler** veya **Tüm koleksiyon** satırı bulunur.

<a id="navigation"></a>
## Uygulamada gezinme

- Normal başlangıç hedefi **Desteler**'dir; isteğe bağlı ilk giriş, dış bağlantı ve kestirmeler
  farklı başlayabilir. Geri düğmesi ve iOS geri hareketi gezinme yığınındaki önceki ekrana döner;
  her ekranın doğrudan Desteler'e döndüğü varsayılmaz.
- Alt çubuktaki **Kartlarım** bütün koleksiyonu açar. Yalnızca bir desteye bakmak için
  **••• › Kartlara göz at**'ı kullanın. Bkz. [Kartlarım ve arama](10-browser-and-search.md).
- **İstatistik** bütün koleksiyonun istatistiklerini açar; bir destenin istatistikleri için
  **Genel bakış › Deste istatistikleri**. **Kronometre** İstatistikler ekranındaki **Günlük seri**
  kartından, **Çalışma Takvimi** de Kronometre'den açılır. Bkz. [İstatistikler](12-statistics.md) ve
  [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).
- **Not türleri** kart ekleme ekranındaki not türü seçicisinden, **Not türlerini yönet…** ile
  açılır. Bkz. [Not türleri ve kart şablonları](09-note-types.md).

> **Web sürümünde:** En az 768 CSS px genişlikte çalışma ekranının solunda kalıcı kenar çubuğu
> bulunur. Üstteki **TusAnkiM** Desteler'e döner. Ortada aktif deste ağacı (rozetleri toplam kart
> sayısıdır) veya deste seçili değilken **Tüm dersler** ve dersler görünür. Alt bölümde
> **Kartlarım**, **İstatistik**, **Kronometre**, **Çalışma Takvimi**, **Desteler** ve **Ayarlar**
> bağlantıları vardır. Dar ekranda kalıcı çubuk yoktur; ayara ve ekrana göre açılır gezinme
> çekmecesi bulunabilir. iPhone portre yayın düzeni kalıcı geniş çubuğu kullanmaz.

## İlgili konular

- [Çalışma ekranı](05-studying.md)
- [Deste seçenekleri](06-deck-options.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [TUS Kartları paketi](17-tus-card-pack.md)
- [İçe ve dışa aktarma](14-import-export.md)
- [Kısayollar ve otomasyon](18-shortcuts-and-automation.md)

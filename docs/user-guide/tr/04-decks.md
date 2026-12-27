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

Uygulamanın normal başlangıç ekranı **Desteler**'dir. Hesap özelliği bulunan sürümlerde ilk
açılışta isteğe bağlı giriş ekranı çıkabilmekte ve **Hesapsız devam et** ile geçilebilmektedir.
Deste açan bir bağlantı veya kestirme ise uygulamayı farklı bir ekranla başlatabilmektedir.
Desteler ekranı kart sayılarını göstermektedir; bir deste adına dokunulduğunda çalışma
başlamaktadır. Desteler bu ekranda oluşturulmakta, yeniden adlandırılmakta, taşınmakta ve
silinmektedir.

<a id="deck-list"></a>
## Deste listesi

Ekran yukarıdan aşağıya şu öğelerden oluşmaktadır:

- **Başlık:** **Desteler** yazısı, sayıları yeniden hesaplayan **↻** düğmesi ve sağ üstte
  **⋮** (Diğer seçenekler) düğmesi.
- **Sütun başlıkları:** **DESTE**, **Yeni**, **Öğrenme**, **Tekrar**.
- **Deste satırları.** Her satırda soldan sağa şunlar bulunmaktadır:
  - alt destesi olan destelerde açma/kapama oku (alt destesi yoksa bu sütun boş kalmaktadır),
  - destenin adı,
  - üç sayı (bkz. [Sayılar ne anlama gelir?](#deck-counts)),
  - **Destelerini taşımaya izin ver** ayarı açıksa **⠿** taşıma tutamacı,
  - **•••** deste menüsü.
- **Alt çubuk:** Ekranın altında yüzen araç çubuğudur. Solda **Kartlarım** ve **Kronometre**, sağda
  **İstatistik** ve **Ayarlar** yer almakta, ortadaki **Ekle** düğmesi deste, filtrelenmiş deste
  veya kart eklemektedir. Dar ekranda uzun liste aşağı kaydırıldığında çubuk gizlenebilmektedir.
  Çubuk biraz yukarı kaydırıldığında, listenin başına veya sonuna yaklaşıldığında ve bu ekrana
  dönüldüğünde geri gelmekte, süre dolduğunda kendiliğinden açılmamaktadır. Ekran okuyucu açıkken
  çubuk gizlenmemektedir.

Alt destelerin açık veya kapalı durumu kaydedilmekte ve yeniden açılışta kullanılmaktadır.
Filtrelenmiş desteler mavi eğik adlarıyla ayırt edilmektedir; adlarının solunda ayrı bir deste
simgesi bulunmamaktadır.

**TUS Kartları paketi** kurulu değilse listenin üstünde kilitli paket satırı görünmektedir:
**TUS Kartları** ve "9.575 kart · 12 ders · 106 alt deste". Buradaki 12 grup, 11
temel ve klinik çalışma alanı ile **Deneme ve Soru** grubudur. Satır paket ekranını açmakta, kurulum
sürerken ilerleme metni gösterebilmektedir. Bkz. [TUS Kartları paketi](17-tus-card-pack.md).

İlk koleksiyonda **Varsayılan** destesi bulunmaktadır. Kart eklenirken seçilen hedef düzenleyicide
görünmekte; hedef olarak mevcut deste veya yeni kart hedefi ayarı kullanılabilmektedir. Boş
Varsayılan'ın alt destesi yoksa ve başka bir üst düzey deste varsa liste onu gizlemektedir. Deste, içine kart geldiğinde yeniden görünmekte ve gizliyken de kart ekleme seçicisinde hedef olarak
sunulmaktadır.

Koleksiyonda TUS paketi dışında hiç kart yokken **Varsayılan**'ın altındaki kısa not, deste
seçilmeden eklenen kartların bu desteye gideceğini belirtmektedir. Kart edinmenin üç yolunu sunan
**Hoş geldin** sayfası ise yalnızca ilk açılışta, listeden önce bir kez gösterilmektedir.

<a id="deck-counts"></a>
## Sayılar ne anlama gelir?

| Sütun | Gösterdiği |
| --- | --- |
| **Yeni** | Normal destede çalışmaya uygun yeni-kuyruk kartları; sıfırlanmış kartlar da olabilir. Günlük yeni kart kotası uygulanmaz. |
| **Öğrenme** | Şimdi veya önceden öğrenme sınırı içinde vadesi gelen gün içi öğrenme/yeniden öğrenme; bugün vadesi gelen günlük öğrenme de tekrar limitinden pay kullanır. |
| **Tekrar** | Bugün vadesi gelen/geciken uygun tekrar kartları; günlük öğrenmenin de kullandığı kalan tekrar limitiyle sınırlıdır. Ayara göre üst deste limitleri de etkileyebilir. |

- Üst destenin satırı alt destelerindeki uygun kartları da kapsamaktadır; limitler ve kardeş
  kartları gömme ayarları sayıyı etkileyebilmektedir.
- Askıya alınmış ve gömülü kartlar sayılmamaktadır.
- Filtrelenmiş destenin ayırdığı kartlar kendi destesinin uygun sayısından çıkarılmaktadır.
  Filtrelenmiş destenin satırı kendi oturum ve kuyruk kurallarıyla saymakta, önizleme modu ise
  kartları tekrar olarak sayabilmektedir.
- Sayılar ekran her açıldığında yeniden hesaplanmaktadır. Liste açıkken bir öğrenme kartının
  sırası gelirse sayılar **↻** ile yenilenmektedir. Bu sürenin ölçüsü **Ayarlar**'daki **Önceden
  öğrenme sınırı**'dır (varsayılan 20 dakika).

> **Anki'den farkı:** TusAnkim normal destelerde uygun yeni kartlara günlük kota
> uygulamamaktadır; bu nedenle **Yeni** sayısı TUS paketinde binlerce olabilmektedir. Askı, gömme
> ve filtre rezervasyonu gibi uygunluk kuralları geçerliliğini korumaktadır. **Tekrar** günlük
> limitlerle sınırlıdır ve filtrelenmiş oturumların kendi sayım ve toplama sınırları bulunmaktadır.
> Bkz. [Deste seçenekleri](06-deck-options.md#daily-limits).

<a id="open-and-study"></a>
## Bir desteyi açmak ve çalışmak

Deste adına dokunulduğunda çalışma ekranı o desteyle açılmakta ve uygun alt deste kartları da
kapsama girmektedir. Hazır kart yoksa bekleme veya tamamlanma ekranı çıkabilmektedir. Normal deste
listesi akışında geri düğmesi veya iOS geri hareketi listeye dönmekte; açık dallar ve liste konumu
korunmaktadır.

Destenin açıklaması, bugünkü sayıları ve gömülü kartları önce **••• › Genel bakış** ile
görülebilmektedir (bkz. [Genel bakış](#deck-overview)).

> **Anki'den farkı:** Anki masaüstü önce Genel bakış ve **Şimdi çalış** düğmesini
> göstermektedir. TusAnkim'de AnkiMobile'daki gibi deste adına dokunmak çalışma ekranını açmakta,
> hazır kart varsa sorusu doğrudan gösterilmektedir.

Çalışma ekranının kendisi için bkz. [Çalışma ekranı](05-studying.md).

<a id="create-deck"></a>
## Deste oluşturmak

1. Alt çubuğun ortasındaki **＋** düğmesine dokunulur.
2. **Deste oluştur** seçilir.
3. **Deste adı** alanına ad yazılır ve **Oluştur** düğmesine dokunulur.

- Adın içine `::` yazıldığında alt deste oluşmaktadır: `Farmakoloji::Antibiyotikler`,
  **Farmakoloji**'nin altında açılmaktadır. Henüz olmayan üst desteler de birlikte
  oluşturulmaktadır.
- Aynı adda bir deste zaten varsa (büyük/küçük harf farkı gözetilmez) yeni deste açılmamakta,
  mevcut deste kullanılmaktadır.
- Yeni deste kardeşlerinin en sonuna eklenmekte ve varsayılan ayar grubuyla başlamaktadır. Farklı
  limit ve adımlar için bkz. [Deste seçenekleri](06-deck-options.md#presets).

Kart eklerken, içe aktarırken veya kart taşırken açılan deste seçicilerden de yeni deste
oluşturulabilmektedir (bkz. [Deste seçici](#deck-picker)).

<a id="subdecks"></a>
## Alt desteler

Bir deste başka bir destenin altına şu yollarla konabilmektedir:

- Adına `::` yazarak (oluştururken veya yeniden adlandırırken),
- **••• › Alt deste oluştur** ile,
- **⠿** tutamacıyla veya deste adını basılı tutup sürükleyerek bir destenin ortasına bırakarak
  (bkz. [Taşımak](#rename-and-move)).

Üst deste çalışıldığında uygun alt deste kartları da kapsama girmektedir. Yeni bir alt deste üst
destenin ayar grubunu otomatik olarak almamakta, normal oluşturma akışında varsayılan ayar grubuyla
başlamaktadır.

Filtrelenmiş desteler alt deste olamamakta ve altlarına deste alamamaktadır. TUS Kartları paketinin
destelerinin altına kişisel deste konamamaktadır.

<a id="add-menu"></a>
## ＋ menüsü

Alt çubuğun ortasındaki **＋** üç seçenek açmaktadır; menü ekranın boş bir yerine dokunularak
kapatılmaktadır.

- **Filtrelenmiş deste oluştur:** Bir aramaya uyan kartları geçici bir destede toplamaktadır.
  Bkz. [Filtrelenmiş deste oluşturmak](11-filtered-decks.md#create-filtered-deck).
- **Deste oluştur:** Bkz. [Deste oluşturmak](#create-deck).
- **Kart ekle:** Düzenleyiciyi açmaktadır. Hedef deste, yeni kart hedefi ayarına ve mevcut ya da
  hatırlanan desteye göre seçilmekte, uygun normal deste yoksa **Varsayılan** kullanılmaktadır.
  Filtrelenmiş ve korumalı TUS destelerine yeni kişisel kart eklenmemektedir. Hedef düzenleyicide
  değiştirilebilmektedir. Bkz. [Kart ekleme ve düzenleme](08-adding-and-editing.md).

<a id="more-menu"></a>
## Diğer seçenekler (⋮)

Sağ üstteki **⋮** düğmesi koleksiyonun tamamıyla ilgili işlemleri açmaktadır:

- **Boş kartlar:** Ön yüzü boş kalan kartları incelemek ve onaylanarak silmek için ilgili ekranı
  açmaktadır; menüye dokunmak tek başına kart silmemektedir.
  Bkz. [Boş kartlar](15-backups-and-maintenance.md#empty-cards).
- **İçe aktar:** Desteklenen `.apkg`, `.colpkg` ve metin dosyaları için içe aktarma ekranını
  açmaktadır. Koleksiyonu değiştiren `.colpkg` işlemi ayrıca onay ve geri yüklenebilir güvenlik
  yedeği gerektirmektedir. Bkz. [İçe ve dışa aktarma](14-import-export.md).
- **Dışa aktar:** Desteklenen kişisel deste veya koleksiyon içeriğini dosyaya aktarma ekranını
  açmaktadır; hazır TUS paketi ve paket ilerlemesi dışa aktarılmamaktadır.
- **Yedek oluştur:** Yerel yedek oluşturmayı başlatmaktadır. İşlem başarılı olursa mesajdaki
  **Yedeklerimi yönet** **Yedekler** ekranını açmakta, hata olursa başarı mesajı verilmemektedir.
- **Yedekten geri yükle:** Bir yedeğin adlandırılıp alındığı veya geri yüklendiği **Yedekler**
  ekranını açmaktadır. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).
- **Yardım Merkezi:** Bu kılavuzun makalelerini uygulama içinde açmaktadır.
- **Klavye kısayolları:** Yalnızca webde kısayol yardımını açmaktadır.

<a id="deck-menu"></a>
## Deste menüsü (•••)

Her satırın sağındaki **•••** o deste için bir menü açmaktadır. Menünün başlığında destenin tam yolu
yazmaktadır (örneğin "Farmakoloji › Antibiyotikler"). Görünen maddeler deste türüne bağlıdır:

| Madde | Ne yapar? | Nerede görünür? |
| --- | --- | --- |
| **Genel bakış** | Destenin özet ekranını açar. | Hepsi |
| **Kart ekle** | Kişisel normal destede hedef o destedir; TUS satırında kişisel hedefe yönelir. | Filtrelenmiş desteler hariç |
| **Kartlara göz at** | **Kartlarım**'ı bu deste ve alt desteleriyle açar. | Hepsi |
| **Desteyi yeniden adlandır** | Bkz. [Yeniden adlandırmak](#rename-and-move). | TUS Kartları hariç |
| **Alt deste oluştur** | Bu destenin altına deste ekler. | Kişisel normal desteler |
| **Deste seçenekleri** | Limitler, adımlar, ayar grubu. Bkz. [Deste seçenekleri](06-deck-options.md). | Filtrelenmiş desteler hariç |
| **Özel çalışma** | Bkz. [Özel çalışma](11-filtered-decks.md#custom-study). | Filtrelenmiş desteler hariç |
| **Desteyi dışa aktar** | Dışa aktarma ekranını bu desteyle açar. | Kişisel normal desteler |
| **Filtre seçenekleri**, **Yeniden oluştur**, **Desteyi boşalt** | Bkz. [Filtrelenmiş deste](11-filtered-decks.md#rebuild-and-empty). | Yalnızca filtrelenmiş desteler |
| **Gömülüleri aç**, **Kısayol oluştur** | İlki gömülü kartları açma seçimi; ikincisi [Deste kısayolu](#deck-shortcut). | İlki gömülü kart varken; kısayol hepsinde |
| **Açıklamayı düzenle** | Bkz. [Deste açıklaması](#deck-description). | Kişisel normal desteler; filtrelenmiş ve TUS desteleri hariç |
| **Desteyi sil** | Bkz. [Deste silmek](#delete-deck). | TUS Kartları hariç |

TUS Kartları paketinin desteleri korunmaktadır: yeniden adlandırılamamakta, taşınamamakta,
silinememekte ve dışa aktarılamamaktadır.

<a id="rename-and-move"></a>
## Yeniden adlandırmak ve taşımak

**Yeniden adlandırmak:** **••• › Desteyi yeniden adlandır** açıldığında **Yeni ad** alanında tam `Üst::Alt` yolu görünmektedir. Yol değiştirilerek deste alt ağacıyla birlikte başka bir üst desteye
taşınabilmektedir. Olmayan üst desteler oluşturulmakta, hedef ad doluysa uygun olana kadar `+`
eklenmektedir. Destenin kendi altına, filtrelenmiş veya korumalı TUS destesinin altına taşınması
reddedilmektedir. Değişiklik **Yeniden adlandır** ile uygulanmaktadır.

**Taşımak:** Taşıma, **Ayarlar › Genel › Desteler › Destelerini taşımaya izin ver** açıldığında kullanılabilmektedir; tutamaçlar da o zaman görünmektedir. Başka bir üst desteye veya ana seviyeye taşıma **⠿** tutamacı sürüklenerek yapılmaktadır. Normal bir deste adını yaklaşık 450 ms basılı tutup sürüklemek de aynı işlemi
başlatmaktadır:

1. Satırın **⠿** tutamacına dokunulur ve parmak kaldırılmadan sürüklenir.
2. Bırakılacak yer seçilir:
   - bir satırın **üst kenarı**: o destenin üstüne yerleşir,
   - **alt kenarı**: altına yerleşir,
   - **ortası**: o destenin alt destesi olur.
3. Kapalı bir üst destenin ortasında bir an beklendiğinde deste açılır ve daha derindeki desteye
   ulaşılabilir.
4. Bir alt desteyi ana seviyeye çıkarmak için deste listenin üstünde beliren
   **↑ Ana seviyeye bırak** şeridine bırakılır.

Sürükleme sırasında hedef ekranda yazmakta, üst veya alt kenara yaklaşıldığında liste kendiliğinden
kaymaktadır. Deste alt desteleriyle birlikte taşınmakta, hedefte ad çakışırsa uygun olana kadar
adına `+` eklenmektedir.

Filtrelenmiş desteler ve TUS Kartları desteleri sürüklenememekte, tutamaçları soluk görünmektedir.
Taşımanın geri alma düğmesi yoktur; yanlış yere bırakılan deste yeniden sürüklenerek
düzeltilmektedir.

> **Not:** Aynı düzeydeki uygun desteler sürüklenerek sıralanabilmekte ve yeni desteler sona
> eklenmektedir.

> **Web sürümünde:** Sürükleme fareyle de çalışmaktadır. İmleç tutamacın üzerinde durduğunda
> bırakma kuralları ipucu olarak görünmektedir.

<a id="delete-deck"></a>
## Deste silmek

1. **••• › Desteyi sil** seçilir.
2. Uyarı okunur ve **Tamam** düğmesine dokunulur.
3. **Deste silindi** penceresi etkilenen kart sayısını göstermektedir. **Geri al** silmeyi geri
   getirmeyi denemekte, araya giren değişiklikler varsa reddedilebilmektedir. **Bitti**
   seçildikten sonra bu tek kullanımlık geri alma sunulmamakta, eski bir yedekten geri yükleme
   olanağı ise devam etmektedir.

Silme işlemi desteyi, bütün alt destelerini ve içlerindeki kartları kapsamakta; kartı kalmayan
notlar da silinmektedir. Başka bir destede kardeş kartı olan notlar ve tekrar geçmişi
korunmaktadır.

- Filtrelenmiş bir destenin silinmesi kartları silmemekte, kartlar kendi destelerine dönmektedir.
  Bkz. [Filtrelenmiş desteyi silmek](11-filtered-decks.md#delete-filtered-deck).
- **Varsayılan** (ID 1) tamamen kaldırılamamaktadır: kartları ve alt desteleri silinmekte, boş
  deste normalde **Default** adıyla kalmaktadır. Bu ad başka bir eski destede kullanılıyorsa boş
  bir `+` eki eklenmektedir.
- TUS Kartları desteleri silinememekte ve paket tek başına kaldırılamamaktadır. Bkz.
  [Paketi kaldırma](17-tus-card-pack.md#remove-the-pack).

> **Dikkat:** Deste silme işlemi kendi ön yedeğini oluşturmamaktadır ve dönemsel otomatik yedeğin
> o anı kapsadığı varsayılamaz. Önemli bir silme öncesinde **⋮ › Yedek oluştur** ile yedek alınmalı
> ve yedeğin başarılı olduğu kontrol edilmelidir. Bkz. [Yedekler ve bakım](15-backups-and-maintenance.md).

<a id="deck-overview"></a>
## Genel bakış
<!-- Uygulamada: Desteler › ••• › Genel bakış (app/(tabs)/decks.tsx:1443) ve Genel bakış sayılar kartı ⓘ (yeni, app/deck-overview.tsx:219) → bu bölüm -->

**••• › Genel bakış** destenin özetini açmaktadır. Aynı ekran Desteler'den yeni filtrelenmiş deste
oluşturulduğunda ve Çalışma Takvimi veya Kronometre oturumundaki **Bu desteye git** ile de
açılmaktadır. Özel çalışma oturumunun açıldığı yer başlatıldığı ekrana bağlıdır; oturum mevcut
çalışma ekranında doğrudan başlayabilmektedir.

Ekran yukarıdan aşağıya şu öğeleri içermektedir:

- Destenin adı ve (alt desteyse) tam yolu; varsa **DESTE AÇIKLAMASI**.
- Destenin ayarları ve uygun limit kapsamıyla hesaplanan bugünkü **Yeni**, **Öğrenme** ve
  **Tekrar** sayıları.
- Gömülü kart varsa **… gömülü kartı şimdi aç**. Elle gömülen ve kardeş gömme birlikte varsa
  hangisinin açılacağı sorulmaktadır. Çalışma günü değişince gömme kalkmakta; kartın hemen sıraya
  girmesi vade, limit ve diğer uygunluk koşullarına da bağlı olmaktadır
  (bkz. [Temel kavramlar](02-key-concepts.md#study-day)).
- **Şimdi çalış · … kart**; hazır kart yoksa **Çalışma ekranını aç**. Boşaltılmış filtrelenmiş
  destede düğme **Deste boş — yeniden oluşturun** olarak pasiftir. Genel bakıştan başlatılan normal
  akışta çalışma ekranının geri düğmesi Desteler'e dönmektedir.
- Normal destede **Özel çalışma** ve **Deste seçenekleri**; **Deste istatistikleri** filtrelenmiş
  destede de bulunmaktadır.

Sağ üstteki **•••** bu ekranda doğrudan **Deste seçenekleri**'ni açmaktadır. Filtrelenmiş
destelerin genel bakışında bunların yerine kayıtlı arama ve **Yeniden oluştur**, **Boşalt**,
**Filtre seçenekleri** düğmeleri yer almaktadır; bkz.
[Yeniden oluşturmak ve boşaltmak](11-filtered-decks.md#rebuild-and-empty).

<a id="deck-description"></a>
## Deste açıklaması

**••• › Açıklamayı düzenle** kişisel normal destenin açıklamasını düzenlemektedir. Genel bakış
desteklenen kalın, italik ve altı çizili yazıyı, listeyi ve güvenli HTTP(S) bağlantılarını
gösterebilmekte, açıklama boşsa kutuyu göstermemektedir. Filtrelenmiş ve korumalı TUS destelerinde
bu düzenleme sunulmamaktadır.

İçe aktarılmış HTML açıklamasında desteklenen biçimler yerel metne dönüştürülmekte; betikler,
stiller ve güvenli olmayan bağlantılar atılmaktadır. Düzenleme alanı kaynak metni göstermektedir.
**Markdown olarak yorumla** açıkken desteklenen Markdown biçimleri işlenmektedir; bu, bütün HTML ve
CSS özelliklerinin tarayıcıdaki gibi çizileceği anlamına gelmemektedir.

<a id="deck-shortcut"></a>
## Deste kısayolu
<!-- Uygulamada: Desteler › ••• › Kısayol oluştur (app/(tabs)/decks.tsx:1486) → bu bölüm; 18-shortcuts-and-automation.md buraya bağlanır -->

iPhone uygulamasında bir deste için Apple Kestirmeler kaydı şu adımlarla oluşturulmaktadır:

1. **••• › Kısayol oluştur** seçilir.
2. Deste adıyla kestirme ekleme penceresi açılırsa onaylanır. Pencere açılamazsa bir uyarı
   görülebilir; işlem daha sonra yeniden denenebilir.
3. Başarılı eklemeden sonra **Kestirme eklendi** mesajı çıkar ve kestirme **Kestirmeler**
   uygulamasında yer alır.

Kestirme çalıştırıldığında ilgili deste bağlantısı TusAnkim'e iletilmektedir. Ekleme penceresi iptal
edildiğinde kestirme oluşturulmamaktadır. Siri ve ana ekran kullanımı için bkz.
[Kısayollar ve otomasyon](18-shortcuts-and-automation.md).

> **Web sürümünde:** **Kısayol oluştur**, panoya yazma başarılıysa deste bağlantısını
> kopyalamaktadır. Bağlantı yer imi olarak kaydedilebilmektedir; tarayıcı izinleri işlemi
> engelleyebilmektedir.

<a id="deck-picker"></a>
## Deste seçici

Çalışma ekranı, düzenleyici, Kartlarım, İstatistikler, içe aktarma, Deste seçenekleri ve
filtrelenmiş deste formu ortak deste seçiciyi kullanmaktadır. Gösterilen desteler ve seçimin etkisi
işleme göre değişmektedir:

- Çağıran ekranın aktif veya seçili deste dalı başa alınmakta ve açılmaktadır; hedef yoksa
  köklerin alt katmanı gösterilmektedir. Diğer destelerin göreli sırası deste listesindeki sıradır.
- **Büyüteç** ile arama yapılmaktadır. Arama kelimelerin başına bakmakta, büyük/küçük harf ve Türkçe
  karakter farkını önemsememekte ve destenin tam yolunda aramaktadır: `tus anatomi` yazıldığında
  "TUS Kartları › Anatomi" bulunmaktadır.
- **＋**, geçerli bir adla oluşturma başarılıysa desteyi seçicinin içinde oluşturmakta ve mevcut
  işlem için seçmektedir. Aynı ad varsa mevcut deste kullanılmakta, `::` ile alt deste
  oluşturulabilmektedir. Korumalı veya filtrelenmiş bir hedefin altına oluşturma gibi geçersiz
  işlemler hata göstermektedir.
- Bazı yerlerde listenin başında **Tüm desteler** veya **Tüm koleksiyon** satırı bulunmaktadır.

<a id="navigation"></a>
## Uygulamada gezinme

- Normal başlangıç hedefi **Desteler**'dir; isteğe bağlı ilk giriş, dış bağlantı ve kestirmeler
  uygulamayı farklı bir ekranla başlatabilmektedir. Geri düğmesi ve iOS geri hareketi gezinme
  yığınındaki önceki ekrana dönmektedir; her ekranın doğrudan Desteler'e döndüğü varsayılamaz.
- Alt çubuktaki **Kartlarım** bütün koleksiyonu açmaktadır; yalnızca bir desteye bakmak için
  **••• › Kartlara göz at** kullanılmaktadır. Bkz. [Kartlarım ve arama](10-browser-and-search.md).
- **İstatistik** bütün koleksiyonun istatistiklerini, **Genel bakış › Deste istatistikleri** ise
  tek destenin istatistiklerini açmaktadır. **Kronometre** İstatistikler ekranındaki **Günlük seri**
  kartından, **Çalışma Takvimi** de Kronometre'den açılmaktadır. Bkz. [İstatistikler](12-statistics.md) ve
  [Kronometre ve çalışma takvimi](13-stopwatch-and-calendar.md).
- **Not türleri** kart ekleme ekranındaki not türü seçicisinden, **Not türlerini yönet…** ile
  açılmaktadır. Bkz. [Not türleri ve kart şablonları](09-note-types.md).

> **iPad'de ve web sürümünde:** En az 768 punto genişlikte çalışma ekranının solunda kalıcı kenar çubuğu
> bulunmaktadır. Üstteki **TusAnkim** Desteler'e dönmektedir. Ortada aktif deste ağacı (rozetler
> toplam kart sayısını gösterir) veya deste seçili değilken **Tüm dersler** ve dersler
> görünmektedir. Alt bölümde **Kartlarım**, **İstatistik**, **Kronometre**, **Çalışma Takvimi**,
> **Desteler** ve **Ayarlar** bağlantıları ile **Yardım Merkezi** düğmesi yer almaktadır. Dar ekranda kalıcı çubuk bulunmamakta,
> ayara ve ekrana göre açılır bir gezinme çekmecesi bulunabilmektedir. iPhone'da
> kalıcı çubuk bulunmamaktadır.

## İlgili konular

- [Çalışma ekranı](05-studying.md)
- [Deste seçenekleri](06-deck-options.md)
- [Filtrelenmiş deste ve özel çalışma](11-filtered-decks.md)
- [TUS Kartları paketi](17-tus-card-pack.md)
- [İçe ve dışa aktarma](14-import-export.md)
- [Kısayollar ve otomasyon](18-shortcuts-and-automation.md)

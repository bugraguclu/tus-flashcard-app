# Desteler — overview, tr

[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)

## DECKS-TR-090

[docs/user-guide/tr/04-decks.md:251](../../docs/user-guide/tr/04-decks.md#L251) — **Metin/kapsam düzeltildi**.

Metin: **••• › Genel bakış** destenin özetini açar. Desteler'den yeni filtrelenmiş deste oluşturunca ve Çalışma Takvimi/Kronometre oturumundaki **Bu desteye git** ile de açılır. Özel çalışma oturumunun nerede açılacağı başlatıldığı ekrana bağlıdır; mevcut çalışma ekranında doğrudan başlayabilir.

Filtered Create, Calendar ve Stopwatch overview'a bağlanır. Custom Study bağlama göre reviewer'da başlayabildiğinden koşulsuz overview iddiası düzeltildi.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

Önce: **••• › Genel bakış** destenin özet ekranını açar. Filtrelenmiş deste veya Özel çalışma oturumu oluşturduğunuzda, Çalışma Takvimi ve Kronometre'deki bir oturumdan "Bu desteye git" dediğinizde de bu ekran açılır.

## DECKS-TR-091

[docs/user-guide/tr/04-decks.md:255](../../docs/user-guide/tr/04-decks.md#L255) — **Yönlendirme/etiket**.

Metin: Yukarıdan aşağıya:

Görünüm sırasını tanıtan düzenleme cümlesi; ayrı sonuç iddiası yok.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

## DECKS-TR-092

[docs/user-guide/tr/04-decks.md:257](../../docs/user-guide/tr/04-decks.md#L257) — **Kod ve testle karşılaştırıldı**.

Metin: - Destenin adı ve (alt desteyse) tam yolu; varsa **DESTE AÇIKLAMASI**.

Title/path ve açıklama koşullu render; filtered kendi saved description yerine sabit açıklama kullanır.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

## DECKS-TR-093

[docs/user-guide/tr/04-decks.md:258](../../docs/user-guide/tr/04-decks.md#L258) — **Metin/kapsam düzeltildi**.

Metin: - Bugünkü **Yeni**, **Öğrenme** ve **Tekrar** sayıları; destenin ayarları ve uygun limit kapsamıyla hesaplanır.

Overview deck-specific settings ile queue preview yapar; parent-limit scope açık ve sınırsız yeni politika korunur.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: - Bugünkü **Yeni**, **Öğrenme** ve **Tekrar** sayıları; destenin kendi limitleriyle hesaplanır.

## DECKS-TR-094

[docs/user-guide/tr/04-decks.md:259](../../docs/user-guide/tr/04-decks.md#L259) — **Metin/kapsam düzeltildi**.

Metin: - Gömülü kart varsa **… gömülü kartı şimdi aç**. Elle gömülen ve kardeş gömme birlikte varsa hangisini açacağınız sorulur. Çalışma günü değişince gömme kalkar; kartın hemen sıraya girmesi vade, limit ve diğer uygunluk koşullarına da bağlıdır (bkz. Temel kavramlar).

Unbury manual/sibling/all seçimi ve gün devri var; gömmenin kalkması anında vade/limit uygunluğu garantisi değildir.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [START-STATE](decks-help-evidence.md#start-state).

Önce: - Gömülü kart varsa **💤 … gömülü kartı şimdi aç**. Hem elle gömdüğünüz hem kardeşi yüzünden gömülen kartlar varsa hangisini açmak istediğiniz sorulur. Gömülü kartlar normalde bir sonraki çalışma gününde kendiliğinden geri gelir (bkz. Temel kavramlar).

## DECKS-TR-095

[docs/user-guide/tr/04-decks.md:262](../../docs/user-guide/tr/04-decks.md#L262) — **Metin/kapsam düzeltildi**.

Metin: - **Şimdi çalış · … kart**; hazır kart yoksa **Çalışma ekranını aç**. Boşaltılmış filtrelenmiş destede düğme **Deste boş — yeniden oluşturun** olarak pasiftir. Genel bakıştan başlatılan normal akışta çalışma ekranının geri düğmesi Desteler'e döner.

Ready/empty filtered ayrımı ve disabled label eklendi. dismissTo normal study akışının desteler yığınını kullanır.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: - **Şimdi çalış · … kart** (hazır kart yoksa **Çalışma ekranını aç**). Çalışma bitince geri düğmesi sizi deste listesine götürür.

## DECKS-TR-096

[docs/user-guide/tr/04-decks.md:265](../../docs/user-guide/tr/04-decks.md#L265) — **Metin/kapsam düzeltildi**.

Metin: - Normal destede **Özel çalışma** ve **Deste seçenekleri**; **Deste istatistikleri** filtrelenmiş destede de bulunur.

CustomStudy/DeckOptions nonfiltered; DeckStats filtered'da da render edilir. Önceki genel düğme listesi daraltıldı.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

Önce: - **Özel çalışma**, **Deste seçenekleri** ve **Deste istatistikleri** düğmeleri.

## DECKS-TR-097

[docs/user-guide/tr/04-decks.md:268](../../docs/user-guide/tr/04-decks.md#L268) — **Kod ve testle karşılaştırıldı**.

Metin: Sağ üstteki **•••** bu ekranda doğrudan **Deste seçenekleri**'ni açar. Filtrelenmiş destelerin genel bakışında bunların yerine kayıtlı arama ve **Yeniden oluştur**, **Boşalt**, **Filtre seçenekleri** düğmeleri vardır; bkz. Yeniden oluşturmak ve boşaltmak.

Üst options action nonfiltered, filtered saved search ve rebuild/empty/options kendi bölümünde; parametreli route/sheet yolları ayrıdır.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-098

[docs/user-guide/tr/04-decks.md:276](../../docs/user-guide/tr/04-decks.md#L276) — **Metin/kapsam düzeltildi**.

Metin: **••• › Açıklamayı düzenle**, kendi normal destenizin açıklamasını düzenler. Genel bakış desteklenen kalın/italik/altı çizili yazıyı, listeyi ve güvenli HTTP(S) bağlantılarını gösterebilir. Açıklama boşsa kutusu görünmez. Filtrelenmiş ve korumalı TUS destelerinde bu düzenleme sunulmaz.

Plain-text-only iddiası yanlıştı; desteklenen bold/italic/underline/list/http(s) yerel runs olarak korunur. Her HTML/CSS özelliği değil.

Kanıt: [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

Önce: **••• › Açıklamayı düzenle** ile desteye bir not yazabilirsiniz; örneğin hangi kaynaktan hazırlandığı. Açıklama **Genel bakış**'ta **DESTE AÇIKLAMASI** kutusunda düz metin olarak görünür. Alanı boşaltıp kaydederseniz kutu kaybolur.

## DECKS-TR-099

[docs/user-guide/tr/04-decks.md:280](../../docs/user-guide/tr/04-decks.md#L280) — **Metin/kapsam düzeltildi**.

Metin: İçe aktarılmış HTML açıklamasında desteklenen biçimler yerel metne dönüştürülür; betikler, stiller ve güvenli olmayan bağlantılar atılır. Düzenleme alanı kaynak metnini gösterir. **Markdown olarak yorumla** açıkken desteklenen Markdown biçimleri işlenir; bütün HTML/CSS özelliklerinin tarayıcıdaki gibi çizileceği anlamına gelmez.

HTML güvenlik filtresi ve Interpret as Markdown alt kümesi var; düzenleme kaynak metnidir. 'Çoğu zaman' ölçülmüş ithal koleksiyon istatistiği çıkarıldı.

Kanıt: [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

Önce: Anki'den gelen destelerin açıklaması çoğu zaman biçimlidir (HTML). Genel bakış bunu okunur düz metne çevirir: satır sonları ve madde işaretleri kalır, diğer biçimler gösterilmez. Düzenleme alanında ise açıklamanın HTML kodlarını görürsünüz.

## DECKS-TR-100

[docs/user-guide/tr/04-decks.md:289](../../docs/user-guide/tr/04-decks.md#L289) — **Metin/kapsam düzeltildi**.

Metin: iPhone uygulamasında bir deste için Apple Kestirmeler kaydı oluşturmak için:

Kısayol oluşturma yönergesi iPhone uygulamasıyla sınırlandı. Tek dokunuş başarı/platform garantisi çıkarıldı.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: Sık çalıştığınız bir desteyi tek dokunuşla açmak için:

## DECKS-TR-101

[docs/user-guide/tr/04-decks.md:291](../../docs/user-guide/tr/04-decks.md#L291) — **Kod ve testle karşılaştırıldı**.

Metin: 1. **••• › Kısayol oluştur**'u seçin.

Create shortcut eylemi native request veya web clipboard yolunu seçer.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

## DECKS-TR-102

[docs/user-guide/tr/04-decks.md:292](../../docs/user-guide/tr/04-decks.md#L292) — **Metin/kapsam düzeltildi**.

Metin: 2. Deste adıyla kestirme ekleme penceresi açılırsa onaylayın. Açılamazsa bir uyarı görebilirsiniz; daha sonra yeniden deneyin.

Native modül/presenter uygunluğu koşullu; pencerenin her seferinde açılma garantisi kaldırıldı. Gerçek iPhone smoke'u bu kaynak kontrolünde yapılmadı.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: 2. iPhone'un kestirme ekleme penceresi destenin adıyla açılır. Pencereyi onaylayın.

## DECKS-TR-103

[docs/user-guide/tr/04-decks.md:294](../../docs/user-guide/tr/04-decks.md#L294) — **Metin/kapsam düzeltildi**.

Metin: 3. Başarılı ekleme sonrasında **Kestirme eklendi** mesajı çıkar; kestirme **Kestirmeler** uygulamasındadır.

created status sonrası success alert var; cancelled/unavailable başarı sayılmaz. Gerçek Shortcuts kitaplığı bu tur ölçülmedi.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: 3. **Kestirme eklendi** mesajı çıkar. Kestirme artık **Kestirmeler** uygulamasındadır.

## DECKS-TR-104

[docs/user-guide/tr/04-decks.md:296](../../docs/user-guide/tr/04-decks.md#L296) — **Metin/kapsam düzeltildi**.

Metin: Kestirmeyi çalıştırmak ilgili deste bağlantısını TusAnkim'e iletir. Ekleme penceresini iptal etmek kestirme oluşturmaz. Siri/ana ekran kullanımı için bkz. Kısayollar ve otomasyon.

NSUserActivity deckURL route'u iletilir; cancel completion shortcut oluşturmaz. Siri/HomeScreen çalışma biçimi bağlı makalede ayrıca incelenecek.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut); [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: Kestirmeyi çalıştırdığınızda TusAnkim doğrudan o destenin çalışma ekranıyla açılır. Pencereyi kapatırsanız hiçbir şey değişmez. Kestirmeyi Siri'yle veya ana ekrandan çalıştırmak için bkz. Kısayollar ve otomasyon.

## DECKS-TR-105

[docs/user-guide/tr/04-decks.md:299](../../docs/user-guide/tr/04-decks.md#L299) — **Metin/kapsam düzeltildi**.

Metin: > **Web sürümünde:** **Kısayol oluştur**, panoya yazma başarılıysa deste bağlantısını kopyalar. > Bağlantıyı yer imi olarak kaydedebilirsiniz; tarayıcı izinleri işlemi engelleyebilir.

Web await Clipboard.setStringAsync başarılıysa alert; hata catch'e gider. Kopyalamanın her tarayıcıda garantisi yok.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: > **Web sürümünde:** **Kısayol oluştur** desteyi açan bir bağlantıyı panoya kopyalar. Bağlantıyı > yer imi olarak kaydedebilirsiniz.

## DECKS-TR-106

[docs/user-guide/tr/04-decks.md:305](../../docs/user-guide/tr/04-decks.md#L305) — **Metin/kapsam düzeltildi**.

Metin: Çalışma, düzenleyici, Kartlarım, İstatistikler, içe aktarma, Deste seçenekleri ve filtrelenmiş deste formu ortak deste seçiciyi kullanır. Gösterilen desteler ve seçimin etkisi işleme göre değişir:

Ortak component call siteleri mevcut; shown decks/effect caller'a bağlı olduğundan her yerde aynı seçenekler genellemesi daraltıldı.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: Bir deste seçmeniz gereken her yerde (çalışma ekranı, kart ekleme, **Kartlarım**, İstatistikler, içe aktarma, Deste seçenekleri, filtrelenmiş deste) aynı pencere açılır:

## DECKS-TR-107

[docs/user-guide/tr/04-decks.md:308](../../docs/user-guide/tr/04-decks.md#L308) — **Metin/kapsam düzeltildi**.

Metin: - Çağıran ekranın aktif/seçili deste dalı başa alınır ve açılır; hedef yoksa köklerin alt katmanı gösterilir. Diğer destelerin göreli sırası deste listesinden gelir.

activeDeckName/selectedDeckName caller-owned; priority ve expansion tests. Her yerde global current deck'i zorlamaz.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: - Üzerinde çalıştığınız deste listenin başında ve açık gelir; diğer desteler deste listesindeki sırayla durur.

## DECKS-TR-108

[docs/user-guide/tr/04-decks.md:310](../../docs/user-guide/tr/04-decks.md#L310) — **Kod ve testle karşılaştırıldı**.

Metin: - **Büyüteç** ile arama yaparsınız. Arama kelimelerin başına bakar, büyük/küçük harf ve Türkçe karakter farkını önemsemez ve destenin tam yolunda arar: `tus anatomi` yazmak "TUS Kartları › Anatomi"yi bulur.

matchesSearch normalize/token-prefix AND kullanır; full path :: boşluğa çevrilir ve Türkçe ASCII sorgu testleri var.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

## DECKS-TR-109

[docs/user-guide/tr/04-decks.md:313](../../docs/user-guide/tr/04-decks.md#L313) — **Metin/kapsam düzeltildi**.

Metin: - **＋**, geçerli bir adla oluşturma başarılıysa desteyi burada oluşturur ve mevcut işlem için seçer. Aynı ad varsa mevcut deste kullanılır; `::` alt deste oluşturabilir. Korumalı/filtrelenmiş bir hedef altına oluşturma gibi geçersiz işlemler hata gösterir.

submitCreate onCreateDeck ardından onSelect yapar; duplicate current path seçilir; protected/filter child error inline gösterilir.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: - **＋** ile yeni deste oluşturursunuz. Deste oluşturulur ve seçilir; bulunduğunuz ekrandan ayrılmazsınız. Aynı adda bir deste varsa o deste seçilir. Adın içine `::` yazarak alt deste oluşturabilirsiniz.

## DECKS-TR-110

[docs/user-guide/tr/04-decks.md:316](../../docs/user-guide/tr/04-decks.md#L316) — **Kod ve testle karşılaştırıldı**.

Metin: - Bazı yerlerde listenin başında **Tüm desteler** veya **Tüm koleksiyon** satırı bulunur.

allDecksLabel prop'u koşullu üst all-row sunar; her picker için iddia edilmez.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

## DECKS-TR-111

[docs/user-guide/tr/04-decks.md:321](../../docs/user-guide/tr/04-decks.md#L321) — **Metin/kapsam düzeltildi**.

Metin: - Normal başlangıç hedefi **Desteler**'dir; isteğe bağlı ilk giriş, dış bağlantı ve kestirmeler farklı başlayabilir. Geri düğmesi ve iOS geri hareketi gezinme yığınındaki önceki ekrana döner; her ekranın doğrudan Desteler'e döndüğü varsayılmaz.

İlk giriş/deep-link istisnaları ve stack'e göre geri dönüş açıklandı; her ekranın doğrudan Decks'e dönme iddiası kaldırıldı.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [START-ACCOUNT](decks-help-evidence.md#start-account).

Önce: - Uygulama her zaman **Desteler** ile açılır. Diğer ekranlardan sol üstteki geri düğmesiyle veya ekranın sol kenarından kaydırarak dönersiniz.

## DECKS-TR-112

[docs/user-guide/tr/04-decks.md:324](../../docs/user-guide/tr/04-decks.md#L324) — **Kod ve testle karşılaştırıldı**.

Metin: - Alt çubuktaki **Kartlarım** bütün koleksiyonu açar. Yalnızca bir desteye bakmak için **••• › Kartlara göz at**'ı kullanın. Bkz. Kartlarım ve arama.

Dock /browser koleksiyon başlangıcı; row action deck paramı. Hedef browser'ın bütün filtre sonuçlarının semantik onayı değil.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-113

[docs/user-guide/tr/04-decks.md:326](../../docs/user-guide/tr/04-decks.md#L326) — **Kod ve testle karşılaştırıldı**.

Metin: - **İstatistik** bütün koleksiyonun istatistiklerini açar; bir destenin istatistikleri için **Genel bakış › Deste istatistikleri**. **Kronometre** İstatistikler ekranındaki **Günlük seri** kartından, **Çalışma Takvimi** de Kronometre'den açılır. Bkz. İstatistikler ve Kronometre ve çalışma takvimi.

Dock /stats, overview deck paramı, stats streak /stopwatch ve stopwatch /study-calendar call siteleri; metin aktarımı fiziksel etkileşim onayı değil.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-114

[docs/user-guide/tr/04-decks.md:330](../../docs/user-guide/tr/04-decks.md#L330) — **Kod ve testle karşılaştırıldı**.

Metin: - **Not türleri** kart ekleme ekranındaki not türü seçicisinden, **Not türlerini yönet…** ile açılır. Bkz. Not türleri ve kart şablonları.

Editor note-type picker manage route'u mevcut; başlıktaki ellipsis glyph birebir UI drawing iddiası değildir.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker); [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-115

[docs/user-guide/tr/04-decks.md:333](../../docs/user-guide/tr/04-decks.md#L333) — **Metin/kapsam düzeltildi**.

Metin: > **Web sürümünde:** En az 768 CSS px genişlikte çalışma ekranının solunda kalıcı kenar çubuğu > bulunur. Üstteki **TusAnkim** Desteler'e döner. Ortada aktif deste ağacı (rozetleri toplam kart > sayısıdır) veya deste seçili değilken **Tüm dersler** ve dersler görünür. Alt bölümde > **Kartlarım**, **İstatistik**, **Kronometre**, **Çalışma Takvimi**, **Desteler** ve **Ayarlar** > bağlantıları vardır. Dar ekranda kalıcı çubuk yoktur; ayara ve ekrana göre açılır gezinme > çekmecesi bulunabilir. iPhone portre yayın düzeni kalıcı geniş çubuğu kullanmaz.

>=768 width ve Sidebar tree/navigation/badge kodu; dar drawer ayarı iPhone'da hiçsidebar yok genellemesini sınırlar. Geniş portrait release target ayrıdır.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: > **Web sürümünde:** Pencere en az 768 piksel genişse çalışma ekranının solunda kalıcı bir kenar > çubuğu görünür. Üstteki **TusAnkim** yazısı Desteler'e döner. Ortada çalıştığınız destenin > ağacı (rozetler toplam kart sayısını gösterir) veya deste seçili değilken **Tüm dersler** ve > dersler bulunur. Altta **Kartlarım**, **İstatistik**, **Kronometre**, **Çalışma Takvimi**, > **Desteler** ve **Ayarlar** düğmeleri vardır. iPhone'da bu çubuk yoktur.

## DECKS-TR-116

[docs/user-guide/tr/04-decks.md:342](../../docs/user-guide/tr/04-decks.md#L342) — **Yönlendirme/etiket**.

Metin: - Çalışma ekranı

Studying yardım yönlendirmesi; hedef makalenin tüm iddiaları henüz onaylanmadı.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-117

[docs/user-guide/tr/04-decks.md:343](../../docs/user-guide/tr/04-decks.md#L343) — **Yönlendirme/etiket**.

Metin: - Deste seçenekleri

Deck options yardım yönlendirmesi; hedef makale tam onaylı sayılmaz.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-118

[docs/user-guide/tr/04-decks.md:344](../../docs/user-guide/tr/04-decks.md#L344) — **Yönlendirme/etiket**.

Metin: - Filtrelenmiş deste ve özel çalışma

Filtered decks yardım yönlendirmesi; mevcut capability alt kümesi sınırları sürer.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-119

[docs/user-guide/tr/04-decks.md:345](../../docs/user-guide/tr/04-decks.md#L345) — **Yönlendirme/etiket**.

Metin: - TUS Kartları paketi

TUS pack yardım yönlendirmesi; hedefteki bütün fiyat/format beyanları onaylanmış değildir.

Kanıt: [START-PACK](decks-help-evidence.md#start-pack).

## DECKS-TR-120

[docs/user-guide/tr/04-decks.md:346](../../docs/user-guide/tr/04-decks.md#L346) — **Yönlendirme/etiket**.

Metin: - İçe ve dışa aktarma

Import/export yardım yönlendirmesi; kaynak/test kanıtı desteklenen alt küme içindir.

Kanıt: [START-IMPORT](decks-help-evidence.md#start-import).

## DECKS-TR-121

[docs/user-guide/tr/04-decks.md:347](../../docs/user-guide/tr/04-decks.md#L347) — **Yönlendirme/etiket**.

Metin: - Kısayollar ve otomasyon

Shortcuts yardım yönlendirmesi; gerçek iPhone ekleme/çalıştırma smoke'u ayrıca açık.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

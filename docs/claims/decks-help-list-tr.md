# Desteler — list, tr

[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)

## DECKS-TR-001

[docs/user-guide/tr/04-decks.md:19](../../docs/user-guide/tr/04-decks.md#L19) — **Metin/kapsam düzeltildi**.

Metin: Uygulamanın normal başlangıç ekranı **Desteler**'dir. Hesap sunucusu tanımlı bir derlemenin ilk açılışında önce isteğe bağlı giriş ekranı çıkabilir; **Hesapsız devam et** ile geçebilirsiniz. Deste açan bir bağlantı veya kestirme farklı bir ekranla başlayabilir. Desteler'de kart sayılarını görür, bir deste adına dokunarak çalışmaya geçersiniz. Deste oluşturma, adlandırma, taşıma ve silme de buradan yapılır.

Normal başlangıç, ilk isteğe bağlı giriş ve deep-link istisnaları ayrıldı; her açılış Desteler garantisi kaldırıldı.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [START-ACCOUNT](decks-help-evidence.md#start-account).

Önce: Uygulama her açılışta **Desteler** ekranıyla başlar. Burada bütün destelerinizi ve bugün çalışabileceğiniz kart sayılarını görür, bir desteye dokunarak çalışmaya başlarsınız. Deste oluşturma, adlandırma, taşıma ve silme de bu ekrandan yapılır.

## DECKS-TR-002

[docs/user-guide/tr/04-decks.md:28](../../docs/user-guide/tr/04-decks.md#L28) — **Yönlendirme/etiket**.

Metin: Ekranı yukarıdan aşağıya şöyle okursunuz:

Bölümü tanıtan düzenleme cümlesi; ayrı ürün/sonuç iddiası yok.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-003

[docs/user-guide/tr/04-decks.md:30](../../docs/user-guide/tr/04-decks.md#L30) — **Kod ve testle karşılaştırıldı**.

Metin: - **Başlık:** **Desteler** yazısı, sayıları yeniden hesaplayan **↻** düğmesi ve sağ üstte **⋮** (Diğer seçenekler) düğmesi.

Başlık, yenileme ve overflow düğmeleri render ve refresh eylemiyle eşleşir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-004

[docs/user-guide/tr/04-decks.md:32](../../docs/user-guide/tr/04-decks.md#L32) — **Kod ve testle karşılaştırıldı**.

Metin: - **Sütun başlıkları:** **DESTE**, **Yeni**, **Öğrenme**, **Tekrar**.

Dört sütun etiketi ortak DeckListTable tanımında bulunur.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-005

[docs/user-guide/tr/04-decks.md:33](../../docs/user-guide/tr/04-decks.md#L33) — **Yönlendirme/etiket**.

Metin: - **Deste satırları.** Her satırda soldan sağa:

Satır düzenini tanıtan etiket; alt maddeler ayrı kaydedildi.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-006

[docs/user-guide/tr/04-decks.md:34](../../docs/user-guide/tr/04-decks.md#L34) — **Metin/kapsam düzeltildi**.

Metin: - alt destesi olan destelerde açma/kapama oku (alt destesi yoksa bu sütun boş kalır),

Yapraktaki küçük nokta iddiası yanlıştı; kod boş açıklık sütunu kullanır.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

Önce: - alt destesi olan destelerde açma/kapama oku (alt destesi yoksa küçük bir nokta),

## DECKS-TR-007

[docs/user-guide/tr/04-decks.md:35](../../docs/user-guide/tr/04-decks.md#L35) — **Yönlendirme/etiket**.

Metin: - destenin adı,

Satır adı DeckNameButton içinde render edilir; eylem ayrı incelendi.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-008

[docs/user-guide/tr/04-decks.md:36](../../docs/user-guide/tr/04-decks.md#L36) — **Yönlendirme/etiket**.

Metin: - üç sayı (bkz. Sayılar ne anlama gelir?),

Üç sayaç ile toplam kart kavramı ayrıdır; bölüm bağlantısı korunur.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-TR-009

[docs/user-guide/tr/04-decks.md:37](../../docs/user-guide/tr/04-decks.md#L37) — **Kod ve testle karşılaştırıldı**.

Metin: - **⠿** taşıma tutamacı,

Taşıma tutamacı mevcut; filtre/katalog kısıtları aşağıda ayrı kaydedilir.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-010

[docs/user-guide/tr/04-decks.md:38](../../docs/user-guide/tr/04-decks.md#L38) — **Kod ve testle karşılaştırıldı**.

Metin: - **•••** deste menüsü.

Satır overflow düğmesi o deste için openMenu çağırır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-011

[docs/user-guide/tr/04-decks.md:39](../../docs/user-guide/tr/04-decks.md#L39) — **Metin/kapsam düzeltildi**.

Metin: - **Alt çubuk:** ekranın altında yüzen araç çubuğu. Solda **Kartlarım** ve **Kronometre**, sağda **İstatistik** ve **Ayarlar**; ortadaki **Ekle** düğmesi deste, filtrelenmiş deste veya kart ekler. Dar ekranda uzun listeyi aşağı kaydırdığınızda çubuk gizlenebilir. Biraz yukarı kaydırınca, listenin başına veya sonuna yaklaşınca ve bu ekrana dönüşte geri gelir; süre dolunca kendiliğinden açılmaz. Ekran okuyucu açıkken gizlenmez.

Sabit beyaz görünüm yerine tema bağımsız araç çubuğu anlatıldı; dar ekran, scroll/focus ve screen-reader koşulları kod/test düzeyinde destekli. Fiziksel VoiceOver testi değildir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

Önce: - **Alt çubuk:** ekranın altında yüzen beyaz çubuk. Solda **Kartlarım** ve **Kronometre**, sağda **İstatistik** ve **Ayarlar**; ortadaki çentikte yükseltilmiş **＋ Ekle** düğmesi deste, filtrelenmiş deste veya kart ekler. Uzun bir listede bilerek aşağı kaydırdığınızda çubuk yer açmak için aşağı çekilir. Biraz yukarı kaydırınca, listenin başına ya da sonuna gelince ve bu ekrana her dönüşünüzde geri gelir; kendiliğinden, bir süre sonra geri gelmez, böylece dokunmak üzere olduğunuz satırın üstüne kaymaz. VoiceOver açıkken hiç gizlenmez.

## DECKS-TR-012

[docs/user-guide/tr/04-decks.md:45](../../docs/user-guide/tr/04-decks.md#L45) — **Metin/kapsam düzeltildi**.

Metin: Alt destelerin açık veya kapalı durumu kaydedilir ve yeniden açılışta kullanılır. Filtrelenmiş desteler mavi eğik adlarıyla ayırt edilir; adlarının solunda ayrı bir deste simgesi yoktur.

Sahte simge kaldırıldı; filtrelenmiş ad info rengi/eğik, disclosure veritabanında saklı. Bütün yeniden açılış durumlarının cihaz smoke onayı değildir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: Alt destelerin açık veya kapalı durumu hatırlanır; uygulamayı yeniden açtığınızda liste aynı görünür. Filtrelenmiş desteler eğik ve mavi yazıyla, adlarının solunda **⧉** işaretiyle görünür.

## DECKS-TR-013

[docs/user-guide/tr/04-decks.md:48](../../docs/user-guide/tr/04-decks.md#L48) — **Metin/kapsam düzeltildi**.

Metin: **TUS Kartları paketi** kurulu değilse listenin üstünde kilitli paket satırı görünür: **TUS Kartları**, "9.575 kart · 12 ders · 106 alt deste" ve **Ücretsiz aç**. Buradaki 12 grup, 11 temel/klinik çalışma alanı ile **Deneme ve Soru** grubudur. Satır paket ekranını açar; kurulum sürerken ilerleme metni gösterilebilir. Bkz. TUS Kartları paketi.

Güncel manifest sayısı ve satır eylemi kodla eşleşir. 12 grup 12 tıp dalı değildir; ücretsiz satır mevcut kopyadır, bütün gelecek ödeme yapılandırmaları garantisi değil.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen); [START-PACK](decks-help-evidence.md#start-pack).

Önce: **TUS Kartları paketi** kurulu değilse listenin en üstünde kesik çizgili, kilitli bir satır görürsünüz: **TUS Kartları**, altında "9.575 kart · 12 ders · 106 alt deste" ve **Ücretsiz aç**. Satıra dokunduğunuzda paket ekranı açılır. Bkz. TUS Kartları paketi.

## DECKS-TR-014

[docs/user-guide/tr/04-decks.md:53](../../docs/user-guide/tr/04-decks.md#L53) — **Metin/kapsam düzeltildi**.

Metin: İlk koleksiyonda **Varsayılan** destesi bulunur. Kart eklerken seçilen hedef düzenleyicide görünür; mevcut deste veya yeni kart hedefi ayarı kullanılabilir. Boş Varsayılan'ın alt destesi yoksa ve başka bir üst düzey deste varsa liste onu gizler. İçine kart gelince görünür; kart ekleme seçicisinde hedef olarak sunulmaya devam eder.

Varsayılan gizlemede çocuk olmaması ve başka üst düzey deste koşulu var. Editör hedefi daima Default değildir; bu genelleme düzeltildi.

Kanıt: [DECK-FIRST](decks-help-evidence.md#deck-first); [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: İlk açılışta listede bir de **Varsayılan** destesi bulunur. Kart eklerken deste seçmezseniz kartlar buraya gider. Anki'deki gibi, boşken ve başka desteleriniz varken listede gizlenir; içine bir kart eklendiğinde yeniden görünür. Kart eklerken deste seçicide her zaman yer alır.

## DECKS-TR-015

[docs/user-guide/tr/04-decks.md:58](../../docs/user-guide/tr/04-decks.md#L58) — **Metin/kapsam düzeltildi**.

Metin: TUS paketi dışında kartınız yoksa ve karşılama kartını kapatmadıysanız **Hoş geldiniz** kartı görünür. **Kart ekle** ve **İçe aktar** seçeneklerini, paket henüz kurulu değilse ayrıca **TUS paketini aç** seçeneğini sunar. Kendi yazdığınız veya içe aktardığınız kartlar kartı gizler; kapatma tercihi yerel koleksiyonda saklanır. Koleksiyon sıfırlama/geri yükleme bu tercihi değiştirebilir.

Yazılmış/import edilmiş kişisel kartlar sayılır; kurulu pakette Unlock eylemi yok. Dismiss flag veritabanındadır, reset/restore sonrası sonsuza kadar kalma garantisi kaldırıldı.

Kanıt: [DECK-FIRST](decks-help-evidence.md#deck-first).

Önce: Koleksiyonunuzda TUS paketi dışında hiç kart yokken listenin başında **Hoş geldiniz** kartı durur: **TUS paketini aç**, **Kart ekle** ve **İçe aktar**. İlk kendi kartınızı eklediğinizde kendiliğinden kaybolur; **×** ile kapatırsanız bu cihazda bir daha görünmez.

## DECKS-TR-016

[docs/user-guide/tr/04-decks.md:66](../../docs/user-guide/tr/04-decks.md#L66) — **Yönlendirme/etiket**.

Metin: | Sütun | Gösterdiği |

Tablonun sütun başlığı; ayrı sayısal iddia yok.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-TR-017

[docs/user-guide/tr/04-decks.md:68](../../docs/user-guide/tr/04-decks.md#L68) — **Metin/kapsam düzeltildi**.

Metin: | **Yeni** | Normal destede çalışmaya uygun yeni-kuyruk kartları; sıfırlanmış kartlar da olabilir. Günlük yeni kart kotası uygulanmaz. |

New kuyruk durumudur; hiç görülmedi anlamına gelmez. Reset, uygunluk ve normal/filtrelenmiş ayrımı eklendi.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count); [START-STATE](decks-help-evidence.md#start-state).

Önce: | **Yeni** | Destede henüz hiç görmediğiniz kartların **tamamı**. |

## DECKS-TR-018

[docs/user-guide/tr/04-decks.md:69](../../docs/user-guide/tr/04-decks.md#L69) — **Metin/kapsam düzeltildi**.

Metin: | **Öğrenme** | Şimdi veya önceden öğrenme sınırı içinde vadesi gelen gün içi öğrenme/yeniden öğrenme; bugün vadesi gelen günlük öğrenme de tekrar limitinden pay kullanır. |

Gün içi öğrenme now+learn-ahead ile sınırlı; interday öğrenme tekrar limitinden önce pay kullanır. Türkçe bir günden uzun koşulu düzeltilir.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: | **Öğrenme** | Şu anda veya birkaç dakika içinde sırası gelecek öğrenme ve yeniden öğrenme kartları, ayrıca bugün vadesi gelen ve bir günden uzun adımı olan öğrenme kartları. |

## DECKS-TR-019

[docs/user-guide/tr/04-decks.md:70](../../docs/user-guide/tr/04-decks.md#L70) — **Metin/kapsam düzeltildi**.

Metin: | **Tekrar** | Bugün vadesi gelen/geciken uygun tekrar kartları; günlük öğrenmenin de kullandığı kalan tekrar limitiyle sınırlıdır. Ayara göre üst deste limitleri de etkileyebilir. |

Review vade/uygunluk ve kalan limit; interday payı ve limitsStartFromTop koşulu açıklandı.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: | **Tekrar** | Bugün vadesi gelen veya geciken tekrar kartları; bugünkü tekrar limitinizden geriye kalan kadar. |

## DECKS-TR-020

[docs/user-guide/tr/04-decks.md:72](../../docs/user-guide/tr/04-decks.md#L72) — **Metin/kapsam düzeltildi**.

Metin: - Üst destenin satırı alt destelerindeki uygun kartları da kapsar; limitler ve kardeş kartları gömme ayarları sayıyı etkileyebilir.

Alt ağaç toplamı uygun kartlar üzerinden kurulur; kardeş gömme ve limit nedeniyle tüm fiziksel kartların toplamı değildir.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: - Üst destenin satırı alt destelerinin kartlarını da sayar.

## DECKS-TR-021

[docs/user-guide/tr/04-decks.md:73](../../docs/user-guide/tr/04-decks.md#L73) — **Kod ve testle karşılaştırıldı**.

Metin: - Askıya alınmış ve gömülü kartlar sayılmaz.

Negatif suspended/buried queue değerleri uygun çalışma sayısına katılmaz. Toplam fiziksel kart sayısıyla karıştırılmaz.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-TR-022

[docs/user-guide/tr/04-decks.md:74](../../docs/user-guide/tr/04-decks.md#L74) — **Metin/kapsam düzeltildi**.

Metin: - Filtrelenmiş destenin ayırdığı kartlar kendi destesinin uygun sayısından çıkarılır. Filtre satırı kendi oturum/kuyruk kurallarıyla sayar; önizleme modu kartları tekrar olarak sayabilir.

Rezervasyon ana destedeki uygun katkıyı çıkarır; filtrelenmiş counted/status ve preview kuralları ayrı. Her rezervasyonu olduğu gibi normal New sayma genellemesi kaldırıldı.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: - Bir kart filtrelenmiş bir desteye alındıysa kendi destesinin sayısından düşülür ve filtrelenmiş destenin satırında görünür.

## DECKS-TR-023

[docs/user-guide/tr/04-decks.md:76](../../docs/user-guide/tr/04-decks.md#L76) — **Kod ve testle karşılaştırıldı**.

Metin: - Sayılar ekran her açıldığında yeniden hesaplanır. Liste açıkken bir öğrenme kartının sırası gelirse **↻** ile yenileyin.

Focus-scoped snapshot ve Refresh yeniden hesaplar; açık ekranda süre dolunca elle yenileme yönlendirmesi geçerli.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen); [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-TR-024

[docs/user-guide/tr/04-decks.md:78](../../docs/user-guide/tr/04-decks.md#L78) — **Kod ve testle karşılaştırıldı**.

Metin: - "Birkaç dakika", **Ayarlar**'daki **Önceden öğrenme sınırı** kadardır (varsayılan 20 dakika).

learnAheadMinutes varsayılan20 ve Settings Stepper etiketi kaynakla eşleşir. Kişinin değiştirdiği değer varsayılandan farklı olabilir.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-TR-025

[docs/user-guide/tr/04-decks.md:80](../../docs/user-guide/tr/04-decks.md#L80) — **Metin/kapsam düzeltildi**.

Metin: > **Anki'den farkı:** TusAnkiM normal destelerde uygun yeni kartlara günlük kota uygulamaz; > **Yeni** sayısı TUS paketinde binlerce olabilir. Askı, gömme ve filtre rezervasyonu gibi uygunluk > kuralları sürer. **Tekrar** günlük limitlerle sınırlıdır. Filtrelenmiş oturumların ayrıca kendi > sayım ve toplama sınırları vardır. Bkz. Deste seçenekleri.

Uncapped-new ürün politikası normal uygun kartlar içindir; filtrelenmiş build/9999 sayım sınırları ayrıca var. Tüm Anki kuyruk eşitliği iddia edilmez.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: > **Anki'den farkı:** TusAnkiM'de yeni kartlar için günlük sınır yoktur. Bu yüzden **Yeni** > sütunu destedeki yeni kartların hepsini gösterir; TUS Kartları paketinde bu sayı binlerce > olabilir. **Tekrar** sütunu ise Anki'deki gibi günlük tekrar limitine göre kesilir. > Bkz. Deste seçenekleri.

## DECKS-TR-026

[docs/user-guide/tr/04-decks.md:88](../../docs/user-guide/tr/04-decks.md#L88) — **Metin/kapsam düzeltildi**.

Metin: Deste adına dokunun: çalışma ekranı o desteyle açılır; uygun alt deste kartları da kapsama girer. Hazır kart yoksa bekleme veya tamamlanma ekranı çıkabilir. Normal deste listesi akışında geri düğmesi veya iOS geri hareketi listeye döner; açık dallar ve liste konumu korunur.

Tap çalışma açar; hazır kart, uygun alt deste ve normal geri dönüş kapsamı eklendi. Gerçek iOS kaydırma smoke'u açık.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: Deste adına dokunun: çalışma ekranı o desteyle açılır. Üst bir desteye dokunursanız alt destelerinin kartları da gelir. Geri düğmesiyle veya ekranın sol kenarından kaydırarak listeye dönersiniz; açtığınız alt desteler ve listedeki yeriniz korunur.

## DECKS-TR-027

[docs/user-guide/tr/04-decks.md:92](../../docs/user-guide/tr/04-decks.md#L92) — **Kod ve testle karşılaştırıldı**.

Metin: Destenin açıklamasını, bugünkü sayılarını ve gömülü kartlarını görmek isterseniz önce **••• › Genel bakış**'ı açın (bkz. Genel bakış).

Overview route'u açıklama/sayı/Unbury sunar; koşullu içerikler kendi maddelerinde sınırlandırıldı.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

## DECKS-TR-028

[docs/user-guide/tr/04-decks.md:95](../../docs/user-guide/tr/04-decks.md#L95) — **Metin/kapsam düzeltildi**.

Metin: > **Anki'den farkı:** Anki masaüstü önce Genel bakış ve **Şimdi çalış** düğmesini gösterir. > TusAnkiM'de AnkiMobile'daki gibi deste adına dokunmak çalışma ekranını açar; hazır kart varsa > sorusu gösterilir.

Anki masaüstü Study Overview ile resmî AnkiMobile tap-to-study metni karşılaştırıldı. Boş kuyrukta soru garantisi yok.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: > **Anki'den farkı:** Anki masaüstünde desteye tıklamak önce özet ekranını açar. TusAnkiM'de, > AnkiMobile'da olduğu gibi, dokunduğunuz anda çalışma başlar.

## DECKS-TR-029

[docs/user-guide/tr/04-decks.md:99](../../docs/user-guide/tr/04-decks.md#L99) — **Yönlendirme/etiket**.

Metin: Çalışma ekranının kendisi için bkz. Çalışma ekranı.

İlgili yardım makalesine yönlendirme; URL/fragment yapısal kontrolde sınanır, hedef makalenin tamamının semantik onayı değil.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

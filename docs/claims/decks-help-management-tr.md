# Desteler — management, tr

[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)

## DECKS-TR-030

[docs/user-guide/tr/04-decks.md:104](../../docs/user-guide/tr/04-decks.md#L104) — **Kod ve testle karşılaştırıldı**.

Metin: 1. Alt çubuğun ortasındaki **＋** düğmesine dokunun.

Ekle menüsünün açılma adımı; gerçek glyph çizimi ürün kodundan gelir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-031

[docs/user-guide/tr/04-decks.md:105](../../docs/user-guide/tr/04-decks.md#L105) — **Kod ve testle karşılaştırıldı**.

Metin: 2. **Deste oluştur**'u seçin.

DeckAddMenu Create deck eylemini doğru adlandırır.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-032

[docs/user-guide/tr/04-decks.md:106](../../docs/user-guide/tr/04-decks.md#L106) — **Kod ve testle karşılaştırıldı**.

Metin: 3. **Deste adı** alanına adı yazın ve **Oluştur**'a dokunun.

Ad alanı/Create diyaloğu mevcut; geçersiz ad/hata ve başarılı oluşturma ayrımı sonraki maddede.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names); [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-033

[docs/user-guide/tr/04-decks.md:108](../../docs/user-guide/tr/04-decks.md#L108) — **Kod ve testle karşılaştırıldı**.

Metin: - Adın içine `::` yazarsanız alt deste oluşur: `Farmakoloji::Antibiyotikler`, **Farmakoloji**'nin altında açılır. Henüz olmayan üst desteler de birlikte oluşturulur.

:: üst yolları top-down oluşturur; korumalı/filtered ata kısıtları ayrıca belirtilir.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-034

[docs/user-guide/tr/04-decks.md:110](../../docs/user-guide/tr/04-decks.md#L110) — **Kod ve testle karşılaştırıldı**.

Metin: - Aynı adda bir deste zaten varsa (büyük/küçük harf farkı gözetilmez) yeni deste açılmaz; mevcut deste kullanılır.

canonicalDeckPath/getDeckByName harf varyantını mevcut desteye çözer; create aynı desteyi döndürür. Rename çakışması farklı davranır.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-035

[docs/user-guide/tr/04-decks.md:112](../../docs/user-guide/tr/04-decks.md#L112) — **Kod ve testle karşılaştırıldı**.

Metin: - Yeni deste kardeşlerinin en sonuna eklenir ve varsayılan ayar grubuyla başlar. Farklı limit ve adımlar için bkz. Deste seçenekleri.

Normal create configId1 ve nextSiblingSortOrderForAppend kullanır; mevcut destenin presetini değiştirmez.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-036

[docs/user-guide/tr/04-decks.md:115](../../docs/user-guide/tr/04-decks.md#L115) — **Kod ve testle karşılaştırıldı**.

Metin: Kart eklerken, içe aktarırken veya kart taşırken açılan deste seçicilerden de yeni deste oluşturabilirsiniz (bkz. Deste seçici).

Paylaşılan picker onCreateDeck ile ekranda oluşturur; farklı iş akışına push yapılmaz.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

## DECKS-TR-037

[docs/user-guide/tr/04-decks.md:121](../../docs/user-guide/tr/04-decks.md#L121) — **Metin/kapsam düzeltildi**.

Metin: Bir desteyi başka bir destenin altına şu yollarla koyabilirsiniz:

Yolları tanıtan kapsam cümlesi; ad-basılı-tut sürükle de mevcut olduğundan tam üç fiziksel hareket iddiası kaldırıldı.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names); [DECK-DRAG](decks-help-evidence.md#deck-drag).

Önce: Bir desteyi başka bir destenin altına üç yolla koyarsınız:

## DECKS-TR-038

[docs/user-guide/tr/04-decks.md:123](../../docs/user-guide/tr/04-decks.md#L123) — **Kod ve testle karşılaştırıldı**.

Metin: - Adına `::` yazarak (oluştururken veya yeniden adlandırırken),

Create ve Rename tam :: yolunu kabul eder; rename başka parent'a taşıyabilir.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-039

[docs/user-guide/tr/04-decks.md:124](../../docs/user-guide/tr/04-decks.md#L124) — **Kod ve testle karşılaştırıldı**.

Metin: - **••• › Alt deste oluştur** ile,

Create Subdeck eylemi normal kişisel destede sunulur ve fullName ile oluşturur.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-040

[docs/user-guide/tr/04-decks.md:125](../../docs/user-guide/tr/04-decks.md#L125) — **Metin/kapsam düzeltildi**.

Metin: - **⠿** tutamacıyla veya deste adını basılı tutup sürükleyerek bir destenin ortasına bırakarak (bkz. Taşımak).

Handle ve450ms ad hold aynı begin/move/drop yolunu kullanır; filtre/katalogda drag yok.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

Önce: - **⠿** tutamacıyla sürükleyip bir destenin ortasına bırakarak (bkz. Taşımak).

## DECKS-TR-041

[docs/user-guide/tr/04-decks.md:128](../../docs/user-guide/tr/04-decks.md#L128) — **Metin/kapsam düzeltildi**.

Metin: Üst desteyi çalışmak uygun alt deste kartlarını da kapsar. Yeni bir alt deste, üst destenin ayar grubunu otomatik almaz; normal oluşturma akışında varsayılan ayar grubuyla başlar.

Parent study uygun alt kart kapsamıdır. Normal create parent presetini otomatik miras almaz.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: Bir üst desteyi çalıştığınızda alt destelerinin kartları da gelir. Yeni bir alt deste, üst destenin ayar grubunu almaz; varsayılan ayar grubuyla başlar.

## DECKS-TR-042

[docs/user-guide/tr/04-decks.md:131](../../docs/user-guide/tr/04-decks.md#L131) — **Kod ve testle karşılaştırıldı**.

Metin: Filtrelenmiş desteler alt deste olamaz ve altlarına deste alamaz. TUS Kartları paketinin destelerinin altına kendi destenizi koyamazsınız.

Filtered ata/çocuk ve korumalı katalog altına kişisel deste kısıtları codeguard ve SQLite testlerinde mevcut.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-043

[docs/user-guide/tr/04-decks.md:137](../../docs/user-guide/tr/04-decks.md#L137) — **Kod ve testle karşılaştırıldı**.

Metin: Alt çubuğun ortasındaki **＋** üç seçenek açar. Menüyü kapatmak için ekranın boş bir yerine dokunun.

Ekle menüsünde üç eylem ve backdrop dismiss var; gerçek iOS hareket testi sayılmaz.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-044

[docs/user-guide/tr/04-decks.md:139](../../docs/user-guide/tr/04-decks.md#L139) — **Kod ve testle karşılaştırıldı**.

Metin: - **Filtrelenmiş deste oluştur:** Bir aramaya uyan kartları geçici bir destede toplar. Bkz. Filtrelenmiş deste oluşturmak.

Filtrelenmiş üyelik arama ile oluşturulur; bu yönlendirme desteklenen alt kümedir, her Anki filtresine tam eşitlik değil.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-045

[docs/user-guide/tr/04-decks.md:141](../../docs/user-guide/tr/04-decks.md#L141) — **Yönlendirme/etiket**.

Metin: - **Deste oluştur:** Bkz. Deste oluşturmak.

Aynı makaledeki Create bölümüne yönlendirme; yeni olgusal iddia yok.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-TR-046

[docs/user-guide/tr/04-decks.md:142](../../docs/user-guide/tr/04-decks.md#L142) — **Metin/kapsam düzeltildi**.

Metin: - **Kart ekle:** Düzenleyiciyi açar. Hedef, yeni kart hedefi ayarı ve mevcut/hatırlanan desteye göre seçilir; uygun normal deste yoksa **Varsayılan** kullanılır. Filtrelenmiş ve korumalı TUS destelerine yeni kişisel kart eklenmez. Ekranda hedefi değiştirebilirsiniz. Bkz. Kart ekleme ve düzenleme.

Editor newCardDeckMode, current/remembered ve uygun-deck fallback koşulları eklendi; son çalışılan desteye koşulsuz ekleme iddiası kaldırıldı.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: - **Kart ekle:** Kart ekleme ekranını açar. Kart, en son çalıştığınız desteye gider; böyle bir deste yoksa (veya bu bir TUS Kartları destesiyse) **Varsayılan**'a. Desteyi ekranda değiştirebilirsiniz. Bkz. Kart ekleme ve düzenleme.

## DECKS-TR-047

[docs/user-guide/tr/04-decks.md:150](../../docs/user-guide/tr/04-decks.md#L150) — **Kod ve testle karşılaştırıldı**.

Metin: Sağ üstteki **⋮** düğmesi koleksiyonun tamamıyla ilgili işlemleri açar:

Collection overflow ile deste-satırı menüsü ayrılır; render edilen eylemler aşağıda ayrı.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-048

[docs/user-guide/tr/04-decks.md:152](../../docs/user-guide/tr/04-decks.md#L152) — **Metin/kapsam düzeltildi**.

Metin: - **Boş kartlar:** Ön yüzü boş kalan kartları incelemek ve onaylayarak silmek için ilgili ekranı açar; menüye dokunmak tek başına silmez. Bkz. Boş kartlar.

Empty Cards kendi ekranını açar; silme ayrı confirm/restorable-backup akışıdır. Menü dokunuşunun otomatik temizlemediği düzeltildi.

Kanıt: [DECK-TRANSFER](decks-help-evidence.md#deck-transfer).

Önce: - **Boş kartlar:** Şablonu artık bir şey göstermeyen kartları bulur ve temizler. Bkz. Boş kartlar.

## DECKS-TR-049

[docs/user-guide/tr/04-decks.md:154](../../docs/user-guide/tr/04-decks.md#L154) — **Metin/kapsam düzeltildi**.

Metin: - **İçe aktar:** Desteklenen `.apkg`, `.colpkg` ve metin dosyaları için içe aktarma ekranını açar. Koleksiyon değiştiren `.colpkg` işlemi ayrıca onay ve geri yüklenebilir güvenlik yedeği gerektirir. Bkz. İçe ve dışa aktarma.

Desteklenen package/text import alt kümesi; colpkg için ayrı destructive onay ve safety backup koşulları eklendi. Import kodu değiştirilmedi.

Kanıt: [START-IMPORT](decks-help-evidence.md#start-import).

Önce: - **İçe aktar:** `.apkg`, `.colpkg` ve metin dosyalarını getirir. Bkz. İçe ve dışa aktarma.

## DECKS-TR-050

[docs/user-guide/tr/04-decks.md:157](../../docs/user-guide/tr/04-decks.md#L157) — **Metin/kapsam düzeltildi**.

Metin: - **Dışa aktar:** Desteklenen kişisel deste veya koleksiyon içeriğini dosyaya aktarma ekranını açar; hazır TUS paketi ve paket ilerlemesi dışa aktarılmaz.

Export kişisel içerik alt kümesidir; korumalı hazır paket ve katalog ilerlemesi dışlanır, tüm uygulama yedeği değildir.

Kanıt: [START-IMPORT](decks-help-evidence.md#start-import).

Önce: - **Dışa aktar:** Desteleri veya koleksiyonu dosya olarak kaydeder.

## DECKS-TR-051

[docs/user-guide/tr/04-decks.md:159](../../docs/user-guide/tr/04-decks.md#L159) — **Metin/kapsam düzeltildi**.

Metin: - **Yedek oluştur:** Yerel yedek oluşturmayı başlatır. Başarılı olursa mesajdaki **Yedeklerimi yönet**, **Yedekler** ekranını açar; hata olursa başarı mesajı verilmez.

createBackupNow beklenir; başarı ve hata ayrı mesajdır. Yedeğin her koşulda anında oluşacağı garantisi kaldırıldı.

Kanıt: [START-BACKUP](decks-help-evidence.md#start-backup); [DECK-MENU](decks-help-evidence.md#deck-menu).

Önce: - **Yedek oluştur:** Hemen bir yedek alır; çıkan mesajdaki **Yedeklerimi yönet** **Yedekler** ekranını açar.

## DECKS-TR-052

[docs/user-guide/tr/04-decks.md:161](../../docs/user-guide/tr/04-decks.md#L161) — **Kod ve testle karşılaştırıldı**.

Metin: - **Yedekten geri yükle:** **Yedekler** ekranını açar. Orada bir yedeği adlandırıp alır veya geri yüklersiniz. Bkz. Yedekler ve bakım.

Restore overflow /backups açar; geri yükleme menüye dokunmakla başlamaz, ilgili akışa geçilir.

Kanıt: [START-BACKUP](decks-help-evidence.md#start-backup); [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-053

[docs/user-guide/tr/04-decks.md:164](../../docs/user-guide/tr/04-decks.md#L164) — **Metin/kapsam düzeltildi**.

Metin: - **Klavye kısayolları:** Yalnız webde kısayol yardımını açar. Bu menüde genel **Yardım** maddesi mevcut değildir; bu rehber webdeki Yardım bölümündedir.

Uygulanmamış genel Help menüsü kaldırıldı. Mevcut web-only Keyboard shortcuts yazıldı; app_help metadata'sı rota kanıtı değil.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [START-HELP](decks-help-evidence.md#start-help).

Önce: - **Yardım:** Bu kılavuzu açar.

## DECKS-TR-054

[docs/user-guide/tr/04-decks.md:170](../../docs/user-guide/tr/04-decks.md#L170) — **Kod ve testle karşılaştırıldı**.

Metin: Her satırın sağındaki **•••** o deste için bir menü açar. Menünün başlığında destenin tam yolu yazar (örneğin "Farmakoloji › Antibiyotikler"). Hangi maddelerin görüneceği deste türüne bağlıdır:

DeckRowMenu başlığı tam yolu ayırıcıyla gösterir; eylem listesi deckRowMenuActions'tan gelir.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-055

[docs/user-guide/tr/04-decks.md:173](../../docs/user-guide/tr/04-decks.md#L173) — **Yönlendirme/etiket**.

Metin: | Madde | Ne yapar? | Nerede görünür? |

Tablo başlığı; özellik veya sayı iddiası yok.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-056

[docs/user-guide/tr/04-decks.md:175](../../docs/user-guide/tr/04-decks.md#L175) — **Kod ve testle karşılaştırıldı**.

Metin: | **Genel bakış** | Destenin özet ekranını açar. | Hepsi |

Overview her türde ilk eylem olarak var.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

## DECKS-TR-057

[docs/user-guide/tr/04-decks.md:176](../../docs/user-guide/tr/04-decks.md#L176) — **Metin/kapsam düzeltildi**.

Metin: | **Kart ekle** | Kendi normal destenizde hedef o destedir; TUS satırında kişisel hedefe yönelir. | Filtrelenmiş desteler hariç |

Katalog row Add parametresiz editör açar, korumalı desteye yazmaz; normal deckId hedefi farklıdır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: | **Kart ekle** | Bu desteye kart ekleme ekranını açar. | Filtrelenmiş desteler hariç |

## DECKS-TR-058

[docs/user-guide/tr/04-decks.md:177](../../docs/user-guide/tr/04-decks.md#L177) — **Kod ve testle karşılaştırıldı**.

Metin: | **Kartlara göz at** | **Kartlarım**'ı bu deste ve alt desteleriyle açar. | Hepsi |

Browser initial route scope bu deste/alt ağaçtır; sonradan filtre değişimi yerel durum olarak sürer.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-TR-059

[docs/user-guide/tr/04-decks.md:178](../../docs/user-guide/tr/04-decks.md#L178) — **Kod ve testle karşılaştırıldı**.

Metin: | **Desteyi yeniden adlandır** | Bkz. Yeniden adlandırmak. | TUS Kartları hariç |

Rename korumalı katalogda yok, normal/filtered destelerde var; filtered alt deste olamaz.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-060

[docs/user-guide/tr/04-decks.md:179](../../docs/user-guide/tr/04-decks.md#L179) — **Kod ve testle karşılaştırıldı**.

Metin: | **Alt deste oluştur** | Bu destenin altına deste ekler. | Normal kendi desteleriniz |

CreateSubdeck yalnız normal kişisel destelerde listelenir.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-TR-061

[docs/user-guide/tr/04-decks.md:180](../../docs/user-guide/tr/04-decks.md#L180) — **Kod ve testle karşılaştırıldı**.

Metin: | **Deste seçenekleri** | Limitler, adımlar, ayar grubu. Bkz. Deste seçenekleri. | Filtrelenmiş desteler hariç |

Normal Options eylemi filtrelenmiş destede yok; onun ayrı Filter Options eylemi var.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-062

[docs/user-guide/tr/04-decks.md:181](../../docs/user-guide/tr/04-decks.md#L181) — **Kod ve testle karşılaştırıldı**.

Metin: | **Özel çalışma** | Bkz. Özel çalışma. | Filtrelenmiş desteler hariç |

CustomStudy normal ve katalog destelerinde var, filtered listesinde yok; içerik normal full-parity iddiası değil.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-063

[docs/user-guide/tr/04-decks.md:182](../../docs/user-guide/tr/04-decks.md#L182) — **Kod ve testle karşılaştırıldı**.

Metin: | **Desteyi dışa aktar** | Dışa aktarma ekranını bu desteyle açar. | Normal kendi desteleriniz |

Export yalnız kişisel normal deck route'u; protected catalog export API tarafından da reddedilir.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [START-IMPORT](decks-help-evidence.md#start-import).

## DECKS-TR-064

[docs/user-guide/tr/04-decks.md:183](../../docs/user-guide/tr/04-decks.md#L183) — **Kod ve testle karşılaştırıldı**.

Metin: | **Filtre seçenekleri**, **Yeniden oluştur**, **Desteyi boşalt** | Bkz. Filtrelenmiş deste. | Yalnızca filtrelenmiş desteler |

Filter options/rebuild/empty sadece filtered eylem dalında; kayıtlı üyelik ve arama alt makalede.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-TR-065

[docs/user-guide/tr/04-decks.md:184](../../docs/user-guide/tr/04-decks.md#L184) — **Metin/kapsam düzeltildi**.

Metin: | **Gömülüleri aç**, **Kısayol oluştur** | İlki gömülü kartları açma seçimi; ikincisi Deste kısayolu. | İlki gömülü kart varken; kısayol hepsinde |

Eksik Unbury eylemi eklendi; buriedCount>0 koşulu. Shortcut tüm deck türlerinde listelenir ama başarı platforma bağlıdır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: | **Kısayol oluştur** | Bkz. Deste kısayolu. | Hepsi |

## DECKS-TR-066

[docs/user-guide/tr/04-decks.md:185](../../docs/user-guide/tr/04-decks.md#L185) — **Metin/kapsam düzeltildi**.

Metin: | **Açıklamayı düzenle** | Bkz. Deste açıklaması. | Kendi normal desteleriniz; filtrelenmiş ve TUS desteleri hariç |

Edit Description filtered'da da sunulmaz; eski TUS-hariç ifadesi bu yüzden eksikti.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

Önce: | **Açıklamayı düzenle** | Bkz. Deste açıklaması. | TUS Kartları hariç |

## DECKS-TR-067

[docs/user-guide/tr/04-decks.md:186](../../docs/user-guide/tr/04-decks.md#L186) — **Kod ve testle karşılaştırıldı**.

Metin: | **Desteyi sil** | Bkz. Deste silmek. | TUS Kartları hariç |

Delete katalogda yok, filtered ve regular kişisel destelerde var; destructive sonuçlar ayrı incelendi.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-TR-068

[docs/user-guide/tr/04-decks.md:188](../../docs/user-guide/tr/04-decks.md#L188) — **Kod ve testle karşılaştırıldı**.

Metin: TUS Kartları paketinin desteleri korunur: yeniden adlandırılamaz, taşınamaz, silinemez ve dışa aktarılamaz.

Katalog deck name/place/delete/export guard'ları mevcut. UI gizlemesi tek başına güvenlik kanıtı sayılmadı.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names); [START-PACK](decks-help-evidence.md#start-pack).

## DECKS-TR-069

[docs/user-guide/tr/04-decks.md:194](../../docs/user-guide/tr/04-decks.md#L194) — **Metin/kapsam düzeltildi**.

Metin: **Yeniden adlandırmak:** **••• › Desteyi yeniden adlandır**'ı açın. **Yeni ad** alanında tam `Üst::Alt` yolu vardır; yolu değiştirerek deste ve alt ağacını başka bir üst desteye taşıyabilirsiniz. Olmayan üst desteler oluşturulur. Hedef ad doluysa uygun olana kadar `+` eklenir; kendi altına, filtrelenmiş veya korumalı TUS destesinin altına taşıma reddedilir. **Yeniden adlandır** ile uygulayın.

Tam-yol rename, olmayan parent create ve + çakışma çözümü kaynak/testle karşılaştırıldı; önceki leaf-only/refusal metni yanlıştı.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: **Yeniden adlandırmak:** **••• › Desteyi yeniden adlandır**'ı seçin, **Yeni ad** alanını değiştirin ve **Yeniden adlandır**'a dokunun. Yalnızca destenin kendi adı değişir; bulunduğu üst deste ve alt desteleri aynı kalır. Yeni adın içine `::` yazarsanız deste bulunduğu yerde bir düzey daha içeri girer. Aynı yerde aynı adlı bir deste varsa ad kabul edilmez ve bunu söyleyen bir mesaj çıkar.

## DECKS-TR-070

[docs/user-guide/tr/04-decks.md:199](../../docs/user-guide/tr/04-decks.md#L199) — **Metin/kapsam düzeltildi**.

Metin: **Taşımak:** Başka bir üst desteye veya ana seviyeye taşımak için **⠿** tutamacını sürükleyin; normal bir deste adını yaklaşık 450 ms basılı tutup sürüklemek de aynı işlemi başlatır:

Handle dışında ad hold450ms eklendi; hareket öncesi normal scroll/cancel korumaları testte.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

Önce: **Taşımak:** Bir desteyi başka bir üst desteye veya ana seviyeye götürmek için **⠿** tutamacını kullanın:

## DECKS-TR-071

[docs/user-guide/tr/04-decks.md:202](../../docs/user-guide/tr/04-decks.md#L202) — **Kod ve testle karşılaştırıldı**.

Metin: 1. Satırın **⠿** tutamacına dokunun ve parmağınızı kaldırmadan sürükleyin.

Handle PanResponder begin/move/complete yolu; sadece basmak hedef taşımaya yeterli değil.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-072

[docs/user-guide/tr/04-decks.md:203](../../docs/user-guide/tr/04-decks.md#L203) — **Yönlendirme/etiket**.

Metin: 2. Bırakacağınız yeri seçin:

Drop yerlerini tanıtan işlem etiketi; geometrik karar alt maddelerde.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-073

[docs/user-guide/tr/04-decks.md:204](../../docs/user-guide/tr/04-decks.md#L204) — **Kod ve testle karşılaştırıldı**.

Metin: - bir satırın **üst kenarı**: o destenin üstüne yerleşir,

Satır üst çeyreği before, geçerli hedeflerde reorder; korumalı/own subtree hedefleri reddedilir.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-074

[docs/user-guide/tr/04-decks.md:205](../../docs/user-guide/tr/04-decks.md#L205) — **Kod ve testle karşılaştırıldı**.

Metin: - **alt kenarı**: altına yerleşir,

Alt çeyrek after hedefi; düğüm kardeş sırasına yazılır.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-075

[docs/user-guide/tr/04-decks.md:206](../../docs/user-guide/tr/04-decks.md#L206) — **Kod ve testle karşılaştırıldı**.

Metin: - **ortası**: o destenin alt destesi olur.

Uygun normal satır ortası inside/nest; filtered/katalog hedeflerinin child alma kısıtı sürer.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-076

[docs/user-guide/tr/04-decks.md:207](../../docs/user-guide/tr/04-decks.md#L207) — **Kod ve testle karşılaştırıldı**.

Metin: 3. Kapalı bir üst destenin ortasında bir an beklerseniz açılır; daha derindeki desteye ulaşabilirsiniz.

Hover-expand timer kapalı parent dalını açar; gerçek dokunma ulaşılabilirliği iPhone smoke'u ister.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-077

[docs/user-guide/tr/04-decks.md:209](../../docs/user-guide/tr/04-decks.md#L209) — **Kod ve testle karşılaştırıldı**.

Metin: 4. Bir alt desteyi ana seviyeye çıkarmak için listenin üstünde beliren **↑ Ana seviyeye bırak** şeridine bırakın.

ROOT_DROP_TARGET şeridi alt desteyi köke taşır; kendi-köke zaten kök olan davranışı ayrı guard'lı.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-078

[docs/user-guide/tr/04-decks.md:212](../../docs/user-guide/tr/04-decks.md#L212) — **Metin/kapsam düzeltildi**.

Metin: Sürüklerken hedef ekranda yazılır. Üst veya alt kenara yaklaşınca liste kendiliğinden kayar. Deste alt desteleriyle birlikte gider; hedefte ad çakışırsa uygun olana kadar adına `+` eklenir.

Drag feedback/autoscroll/subtree move mevcut; eski (1) eki + ile düzeltildi. İsim bulunana kadar tekrarlanır.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: Sürüklerken ne olacağı ekranda yazar; örneğin "Anatomi, Patoloji destesinin alt destesi olacak". Ekranın üst veya alt kenarına yaklaşınca liste kendiliğinden kayar. Taşınan deste alt desteleriyle birlikte gider. Hedefte aynı adlı bir deste varsa taşınan destenin adına " (1)" eklenir.

## DECKS-TR-079

[docs/user-guide/tr/04-decks.md:215](../../docs/user-guide/tr/04-decks.md#L215) — **Kod ve testle karşılaştırıldı**.

Metin: Filtrelenmiş desteler ve TUS Kartları desteleri sürüklenemez; tutamaçları soluk görünür. Taşımanın geri alma düğmesi yoktur: yanlış yere bıraktıysanız desteyi yeniden sürükleyin.

Rendered dragResponder sadece nonfiltered/noncatalog; undo butonu yok, tekrar taşıma gerekir.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-080

[docs/user-guide/tr/04-decks.md:218](../../docs/user-guide/tr/04-decks.md#L218) — **Metin/kapsam düzeltildi**.

Metin: > **Anki'den farkı:** Resmî Anki masaüstü kılavuzu deste listesini alfabetik anlatır. TusAnkim'de > aynı düzeydeki uygun desteleri sürükleyerek sıralayabilirsiniz; yeni desteler sona eklenir.

Resmî Getting Started alfabetik listeyi tarif eder; her eklenti/gelecek sürüm için her zaman genellemesi kaldırıldı. TusAnkim sibling order farklıdır.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: > **Anki'den farkı:** Anki masaüstü desteleri her zaman alfabetik sıralar. TusAnkim'de aynı > düzeydeki desteleri sürükleyerek istediğiniz sıraya koyabilirsiniz; yeni desteler en sona > eklenir.

## DECKS-TR-081

[docs/user-guide/tr/04-decks.md:221](../../docs/user-guide/tr/04-decks.md#L221) — **Kod ve testle karşılaştırıldı**.

Metin: > **Web sürümünde:** Sürükleme fareyle de çalışır. Tutamacın üzerinde durunca bırakma kuralları > ipucu olarak görünür.

Web pointer handler ve webTitle tooltip metni mevcut; bütün pointer/tarayıcı sürümlerinin onayı değil.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-TR-082

[docs/user-guide/tr/04-decks.md:227](../../docs/user-guide/tr/04-decks.md#L227) — **Kod ve testle karşılaştırıldı**.

Metin: 1. **••• › Desteyi sil**'i seçin.

Delete eylemi kendi destructive onayını başlatır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-TR-083

[docs/user-guide/tr/04-decks.md:228](../../docs/user-guide/tr/04-decks.md#L228) — **Kod ve testle karşılaştırıldı**.

Metin: 2. Uyarıyı okuyun ve **Tamam**'a dokunun.

confirm destructive:true ile OK adımı mevcut; kullanıcı onayı olmadan deletion çağrılmaz.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-TR-084

[docs/user-guide/tr/04-decks.md:229](../../docs/user-guide/tr/04-decks.md#L229) — **Metin/kapsam düzeltildi**.

Metin: 3. **Deste silindi** penceresi etkilenen kart sayısını gösterir. **Geri al** silmeyi geri getirmeyi dener; araya giren değişiklikler yüzünden reddedilebilir. **Bitti** sonrası bu tek kullanımlık geri alma sunulmaz; bu durum eski bir yedekten geri yükleme olanağını kaldırmaz.

Etkilenen-card sayısı, tek seferlik Undo ve intervening-write refusal eklendi; Done bütün geri-yükleme yollarını sonsuza kadar kaldırmaz.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

Önce: 3. **Deste silindi** penceresinde kaç kartın silindiği yazar. Vazgeçtiyseniz hemen **Geri al**'a dokunun; **Bitti** dediğinizde geri alma artık mümkün değildir.

## DECKS-TR-085

[docs/user-guide/tr/04-decks.md:233](../../docs/user-guide/tr/04-decks.md#L233) — **Kod ve testle karşılaştırıldı**.

Metin: Silinenler: deste, bütün alt desteleri ve içlerindeki kartlar; kartı kalmayan notlar da silinir. Başka bir destede kardeş kartı olan notlar korunur. Tekrar geçmişiniz silinmez.

Normal deck subtree cards ve orphan notes silinir; kardeş kartı kalan not ve lifetime revlog korunur. Raw history varlığı deleted cards'ı canlı tutmaz.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-TR-086

[docs/user-guide/tr/04-decks.md:236](../../docs/user-guide/tr/04-decks.md#L236) — **Kod ve testle karşılaştırıldı**.

Metin: - Filtrelenmiş bir desteyi silmek kartlarınızı silmez; kartlar kendi destelerine döner. Bkz. Filtrelenmiş desteyi silmek.

Filtered deletion kartları home'a döndürür ve membership'i temizler; normal deck silme ile aynı sonuç değildir.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-TR-087

[docs/user-guide/tr/04-decks.md:238](../../docs/user-guide/tr/04-decks.md#L238) — **Metin/kapsam düzeltildi**.

Metin: - **Varsayılan** (ID 1) tamamen kaldırılamaz: kartları ve alt desteleri silinir, boş deste normalde **Default** adıyla kalır. Bu ad başka bir eski destede doluysa boş bir `+` eki kullanılır.

ID1 korunur; normal Default rename ve legacy collision + istisnası eklendi. Undo eski adı/çocukları geri getirir.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

Önce: - **Varsayılan** destesi tamamen kaldırılamaz: kartları ve alt desteleri silinir, deste boş olarak **Default** adıyla kalır.

## DECKS-TR-088

[docs/user-guide/tr/04-decks.md:240](../../docs/user-guide/tr/04-decks.md#L240) — **Kod ve testle karşılaştırıldı**.

Metin: - TUS Kartları desteleri silinemez ve paket tek başına kaldırılamaz. Bkz. Paketi kaldırma.

Katalog silme koruması var; paket kaldırma ayrı tam reset sınırına bağlı. Kaldırma alt makalesinin tümü onaylanmadı.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete); [START-PACK](decks-help-evidence.md#start-pack).

## DECKS-TR-089

[docs/user-guide/tr/04-decks.md:243](../../docs/user-guide/tr/04-decks.md#L243) — **Metin/kapsam düzeltildi**.

Metin: > **Dikkat:** Deste silme işlemi kendi ön yedeğini oluşturmaz; dönemsel otomatik yedeğin o anı > kapsadığı varsayılmaz. Önemli bir silme öncesi **⋮ › Yedek oluştur** ile yedek alıp başarılı > olduğunu kontrol edin. Bkz. Yedekler ve bakım.

Deck deletion kendi pre-backup'ını çağırmaz. Periyodik backup ile garanti karıştırılmadı; yedek alma önleyici öneridir.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete); [START-BACKUP](decks-help-evidence.md#start-backup).

Önce: > **Dikkat:** Silmeden önce otomatik yedek alınmaz. Büyük bir desteyi silmeden önce > **⋮ › Yedek oluştur** ile bir yedek alın. Bkz. Yedekler ve bakım.

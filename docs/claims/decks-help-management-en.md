# Desteler — management, en

[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)

## DECKS-EN-030

[docs/user-guide/en/04-decks.md:103](../../docs/user-guide/en/04-decks.md#L103) — **Kod ve testle karşılaştırıldı**.

Metin: 1. Tap the **＋** button in the middle of the bottom bar.

Ekle menüsünün açılma adımı; gerçek glyph çizimi ürün kodundan gelir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-031

[docs/user-guide/en/04-decks.md:104](../../docs/user-guide/en/04-decks.md#L104) — **Kod ve testle karşılaştırıldı**.

Metin: 2. Choose **Create deck**.

DeckAddMenu Create deck eylemini doğru adlandırır.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-032

[docs/user-guide/en/04-decks.md:105](../../docs/user-guide/en/04-decks.md#L105) — **Kod ve testle karşılaştırıldı**.

Metin: 3. Type the name in the **Name** field and tap **Create**.

Ad alanı/Create diyaloğu mevcut; geçersiz ad/hata ve başarılı oluşturma ayrımı sonraki maddede.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names); [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-033

[docs/user-guide/en/04-decks.md:107](../../docs/user-guide/en/04-decks.md#L107) — **Kod ve testle karşılaştırıldı**.

Metin: - A name with `::` creates a subdeck: `Pharmacology::Antibiotics` opens under **Pharmacology**. Parent decks that do not exist yet are created too.

:: üst yolları top-down oluşturur; korumalı/filtered ata kısıtları ayrıca belirtilir.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-034

[docs/user-guide/en/04-decks.md:109](../../docs/user-guide/en/04-decks.md#L109) — **Kod ve testle karşılaştırıldı**.

Metin: - If a deck with the same name already exists (upper/lower case is ignored), no new deck is created; the existing one is used.

canonicalDeckPath/getDeckByName harf varyantını mevcut desteye çözer; create aynı desteyi döndürür. Rename çakışması farklı davranır.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-035

[docs/user-guide/en/04-decks.md:111](../../docs/user-guide/en/04-decks.md#L111) — **Kod ve testle karşılaştırıldı**.

Metin: - A new deck is added at the end of its siblings and starts on the default preset. For other limits and steps, see Deck options.

Normal create configId1 ve nextSiblingSortOrderForAppend kullanır; mevcut destenin presetini değiştirmez.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-036

[docs/user-guide/en/04-decks.md:114](../../docs/user-guide/en/04-decks.md#L114) — **Kod ve testle karşılaştırıldı**.

Metin: You can also create a deck from the deck pickers that open while adding, importing or moving cards (see Deck picker).

Paylaşılan picker onCreateDeck ile ekranda oluşturur; farklı iş akışına push yapılmaz.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

## DECKS-EN-037

[docs/user-guide/en/04-decks.md:120](../../docs/user-guide/en/04-decks.md#L120) — **Metin/kapsam düzeltildi**.

Metin: You can put a deck under another deck in these ways:

Yolları tanıtan kapsam cümlesi; ad-basılı-tut sürükle de mevcut olduğundan tam üç fiziksel hareket iddiası kaldırıldı.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names); [DECK-DRAG](decks-help-evidence.md#deck-drag).

Önce: You can put a deck under another deck in three ways:

## DECKS-EN-038

[docs/user-guide/en/04-decks.md:122](../../docs/user-guide/en/04-decks.md#L122) — **Kod ve testle karşılaştırıldı**.

Metin: - by typing `::` in its name (when creating or renaming it),

Create ve Rename tam :: yolunu kabul eder; rename başka parent'a taşıyabilir.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-039

[docs/user-guide/en/04-decks.md:123](../../docs/user-guide/en/04-decks.md#L123) — **Kod ve testle karşılaştırıldı**.

Metin: - with **••• › Create subdeck**,

Create Subdeck eylemi normal kişisel destede sunulur ve fullName ile oluşturur.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-040

[docs/user-guide/en/04-decks.md:124](../../docs/user-guide/en/04-decks.md#L124) — **Metin/kapsam düzeltildi**.

Metin: - by dragging its **⠿** handle, or holding and dragging its name, onto the middle of another deck (see Moving).

Handle ve450ms ad hold aynı begin/move/drop yolunu kullanır; filtre/katalogda drag yok.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

Önce: - by dragging its **⠿** handle onto the middle of another deck (see Moving).

## DECKS-EN-041

[docs/user-guide/en/04-decks.md:127](../../docs/user-guide/en/04-decks.md#L127) — **Metin/kapsam düzeltildi**.

Metin: Studying a parent includes eligible subdeck cards. A new subdeck does not automatically inherit its parent's preset; the normal create flow starts it on the default preset.

Parent study uygun alt kart kapsamıdır. Normal create parent presetini otomatik miras almaz.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: Studying a parent deck includes the cards of its subdecks. A new subdeck does not take over its parent's preset; it starts on the default preset.

## DECKS-EN-042

[docs/user-guide/en/04-decks.md:130](../../docs/user-guide/en/04-decks.md#L130) — **Kod ve testle karşılaştırıldı**.

Metin: Filtered decks cannot be subdecks and cannot have subdecks. You cannot put your own decks under the decks of the TUS Kartları pack.

Filtered ata/çocuk ve korumalı katalog altına kişisel deste kısıtları codeguard ve SQLite testlerinde mevcut.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-043

[docs/user-guide/en/04-decks.md:136](../../docs/user-guide/en/04-decks.md#L136) — **Kod ve testle karşılaştırıldı**.

Metin: The **＋** in the middle of the bottom bar opens three options. Tap an empty part of the screen to close it.

Ekle menüsünde üç eylem ve backdrop dismiss var; gerçek iOS hareket testi sayılmaz.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-044

[docs/user-guide/en/04-decks.md:138](../../docs/user-guide/en/04-decks.md#L138) — **Kod ve testle karşılaştırıldı**.

Metin: - **Create filtered deck:** gathers the cards matching a search into a temporary deck. See Creating a filtered deck.

Filtrelenmiş üyelik arama ile oluşturulur; bu yönlendirme desteklenen alt kümedir, her Anki filtresine tam eşitlik değil.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-045

[docs/user-guide/en/04-decks.md:140](../../docs/user-guide/en/04-decks.md#L140) — **Yönlendirme/etiket**.

Metin: - **Create deck:** see Creating a deck.

Aynı makaledeki Create bölümüne yönlendirme; yeni olgusal iddia yok.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-046

[docs/user-guide/en/04-decks.md:141](../../docs/user-guide/en/04-decks.md#L141) — **Metin/kapsam düzeltildi**.

Metin: - **Add note:** opens the editor. The new-card destination setting and current/remembered deck determine its target; without a suitable regular deck it falls back to **Varsayılan**. Filtered and protected TUS decks are not personal-note destinations. You can change the target in the editor. See Adding and editing cards.

Editor newCardDeckMode, current/remembered ve uygun-deck fallback koşulları eklendi; son çalışılan desteye koşulsuz ekleme iddiası kaldırıldı.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: - **Add note:** opens the add-card screen. The card goes into the deck you studied last; if there is none (or it is a TUS Kartları deck), into **Varsayılan**. You can change the deck on that screen. See Adding and editing cards.

## DECKS-EN-047

[docs/user-guide/en/04-decks.md:149](../../docs/user-guide/en/04-decks.md#L149) — **Kod ve testle karşılaştırıldı**.

Metin: The **⋮** button at the top right holds actions for the whole collection:

Collection overflow ile deste-satırı menüsü ayrılır; render edilen eylemler aşağıda ayrı.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-048

[docs/user-guide/en/04-decks.md:151](../../docs/user-guide/en/04-decks.md#L151) — **Metin/kapsam düzeltildi**.

Metin: - **Empty Cards:** opens the screen for inspecting cards with empty fronts and confirming deletion; tapping the menu item does not itself delete them. See Empty Cards.

Empty Cards kendi ekranını açar; silme ayrı confirm/restorable-backup akışıdır. Menü dokunuşunun otomatik temizlemediği düzeltildi.

Kanıt: [DECK-TRANSFER](decks-help-evidence.md#deck-transfer).

Önce: - **Empty Cards:** finds and cleans up cards whose template no longer shows anything. See Empty Cards.

## DECKS-EN-049

[docs/user-guide/en/04-decks.md:153](../../docs/user-guide/en/04-decks.md#L153) — **Metin/kapsam düzeltildi**.

Metin: - **Import:** opens import for supported `.apkg`, `.colpkg` and text files. A collection-replacing `.colpkg` requires separate confirmation and a restorable safety backup. See Import and export.

Desteklenen package/text import alt kümesi; colpkg için ayrı destructive onay ve safety backup koşulları eklendi. Import kodu değiştirilmedi.

Kanıt: [START-IMPORT](decks-help-evidence.md#start-import).

Önce: - **Import:** brings in `.apkg`, `.colpkg` and text files. See Import and export.

## DECKS-EN-050

[docs/user-guide/en/04-decks.md:156](../../docs/user-guide/en/04-decks.md#L156) — **Metin/kapsam düzeltildi**.

Metin: - **Export:** opens export for supported personal deck or collection content; the ready-made TUS pack and its progress are excluded.

Export kişisel içerik alt kümesidir; korumalı hazır paket ve katalog ilerlemesi dışlanır, tüm uygulama yedeği değildir.

Kanıt: [START-IMPORT](decks-help-evidence.md#start-import).

Önce: - **Export:** saves decks or the whole collection as a file.

## DECKS-EN-051

[docs/user-guide/en/04-decks.md:158](../../docs/user-guide/en/04-decks.md#L158) — **Metin/kapsam düzeltildi**.

Metin: - **Create Backup:** starts a local backup. On success, **Manage my backups** in the message opens **Backups**; a failure does not produce the success message.

createBackupNow beklenir; başarı ve hata ayrı mesajdır. Yedeğin her koşulda anında oluşacağı garantisi kaldırıldı.

Kanıt: [START-BACKUP](decks-help-evidence.md#start-backup); [DECK-MENU](decks-help-evidence.md#deck-menu).

Önce: - **Create Backup:** makes a backup at once; **Manage my backups** in the message that follows opens the **Backups** screen.

## DECKS-EN-052

[docs/user-guide/en/04-decks.md:160](../../docs/user-guide/en/04-decks.md#L160) — **Kod ve testle karşılaştırıldı**.

Metin: - **Restore from Backup:** opens the **Backups** screen, where you name and create a backup or restore one. See Backups and maintenance.

Restore overflow /backups açar; geri yükleme menüye dokunmakla başlamaz, ilgili akışa geçilir.

Kanıt: [START-BACKUP](decks-help-evidence.md#start-backup); [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-053

[docs/user-guide/en/04-decks.md:162](../../docs/user-guide/en/04-decks.md#L162) — **Metin/kapsam düzeltildi**.

Metin: - **Keyboard shortcuts:** opens shortcut help on web only. This menu has no general **Help** item; this guide is in the website's Help section.

Uygulanmamış genel Help menüsü kaldırıldı. Mevcut web-only Keyboard shortcuts yazıldı; app_help metadata'sı rota kanıtı değil.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [START-HELP](decks-help-evidence.md#start-help).

Önce: - **Help:** opens this guide.

## DECKS-EN-054

[docs/user-guide/en/04-decks.md:168](../../docs/user-guide/en/04-decks.md#L168) — **Kod ve testle karşılaştırıldı**.

Metin: The **•••** at the right of each row opens a menu for that deck. Its title shows the deck's full path (for example "Pharmacology › Antibiotics"). Which items appear depends on the kind of deck:

DeckRowMenu başlığı tam yolu ayırıcıyla gösterir; eylem listesi deckRowMenuActions'tan gelir.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-055

[docs/user-guide/en/04-decks.md:171](../../docs/user-guide/en/04-decks.md#L171) — **Yönlendirme/etiket**.

Metin: | Item | What it does | Shown for |

Tablo başlığı; özellik veya sayı iddiası yok.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-056

[docs/user-guide/en/04-decks.md:173](../../docs/user-guide/en/04-decks.md#L173) — **Kod ve testle karşılaştırıldı**.

Metin: | **Overview** | Opens the deck's summary screen. | All decks |

Overview her türde ilk eylem olarak var.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

## DECKS-EN-057

[docs/user-guide/en/04-decks.md:174](../../docs/user-guide/en/04-decks.md#L174) — **Metin/kapsam düzeltildi**.

Metin: | **Add note** | Targets your regular deck; from a TUS row it opens a personal destination. | All except filtered decks |

Katalog row Add parametresiz editör açar, korumalı desteye yazmaz; normal deckId hedefi farklıdır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: | **Add note** | Opens the add-card screen for this deck. | All except filtered decks |

## DECKS-EN-058

[docs/user-guide/en/04-decks.md:175](../../docs/user-guide/en/04-decks.md#L175) — **Kod ve testle karşılaştırıldı**.

Metin: | **Browse cards** | Opens **Card Browser** on this deck and its subdecks. | All decks |

Browser initial route scope bu deste/alt ağaçtır; sonradan filtre değişimi yerel durum olarak sürer.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-059

[docs/user-guide/en/04-decks.md:176](../../docs/user-guide/en/04-decks.md#L176) — **Kod ve testle karşılaştırıldı**.

Metin: | **Rename deck** | See Renaming. | All except TUS Kartları |

Rename korumalı katalogda yok, normal/filtered destelerde var; filtered alt deste olamaz.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-060

[docs/user-guide/en/04-decks.md:177](../../docs/user-guide/en/04-decks.md#L177) — **Kod ve testle karşılaştırıldı**.

Metin: | **Create subdeck** | Adds a deck under this one. | Your own regular decks |

CreateSubdeck yalnız normal kişisel destelerde listelenir.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-NAMES](decks-help-evidence.md#deck-names).

## DECKS-EN-061

[docs/user-guide/en/04-decks.md:178](../../docs/user-guide/en/04-decks.md#L178) — **Kod ve testle karşılaştırıldı**.

Metin: | **Deck options** | Limits, steps, preset. See Deck options. | All except filtered decks |

Normal Options eylemi filtrelenmiş destede yok; onun ayrı Filter Options eylemi var.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-062

[docs/user-guide/en/04-decks.md:179](../../docs/user-guide/en/04-decks.md#L179) — **Kod ve testle karşılaştırıldı**.

Metin: | **Custom study** | See Custom Study. | All except filtered decks |

CustomStudy normal ve katalog destelerinde var, filtered listesinde yok; içerik normal full-parity iddiası değil.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-063

[docs/user-guide/en/04-decks.md:180](../../docs/user-guide/en/04-decks.md#L180) — **Kod ve testle karşılaştırıldı**.

Metin: | **Export deck** | Opens the export screen with this deck. | Your own regular decks |

Export yalnız kişisel normal deck route'u; protected catalog export API tarafından da reddedilir.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [START-IMPORT](decks-help-evidence.md#start-import).

## DECKS-EN-064

[docs/user-guide/en/04-decks.md:181](../../docs/user-guide/en/04-decks.md#L181) — **Kod ve testle karşılaştırıldı**.

Metin: | **Filtered deck options**, **Rebuild**, **Empty deck** | See Filtered decks. | Filtered decks only |

Filter options/rebuild/empty sadece filtered eylem dalında; kayıtlı üyelik ve arama alt makalede.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-065

[docs/user-guide/en/04-decks.md:182](../../docs/user-guide/en/04-decks.md#L182) — **Metin/kapsam düzeltildi**.

Metin: | **Unbury**, **Create shortcut** | The first offers unbury choices; the second is Deck shortcut. | Unbury while cards are buried; shortcut for all |

Eksik Unbury eylemi eklendi; buriedCount>0 koşulu. Shortcut tüm deck türlerinde listelenir ama başarı platforma bağlıdır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: | **Create shortcut** | See Deck shortcut. | All decks |

## DECKS-EN-066

[docs/user-guide/en/04-decks.md:183](../../docs/user-guide/en/04-decks.md#L183) — **Metin/kapsam düzeltildi**.

Metin: | **Edit description** | See Deck description. | Your regular decks; excludes filtered and TUS decks |

Edit Description filtered'da da sunulmaz; eski TUS-hariç ifadesi bu yüzden eksikti.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

Önce: | **Edit description** | See Deck description. | All except TUS Kartları |

## DECKS-EN-067

[docs/user-guide/en/04-decks.md:184](../../docs/user-guide/en/04-decks.md#L184) — **Kod ve testle karşılaştırıldı**.

Metin: | **Delete deck** | See Deleting a deck. | All except TUS Kartları |

Delete katalogda yok, filtered ve regular kişisel destelerde var; destructive sonuçlar ayrı incelendi.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-EN-068

[docs/user-guide/en/04-decks.md:186](../../docs/user-guide/en/04-decks.md#L186) — **Kod ve testle karşılaştırıldı**.

Metin: The decks of the TUS Kartları pack are protected: they cannot be renamed, moved, deleted or exported.

Katalog deck name/place/delete/export guard'ları mevcut. UI gizlemesi tek başına güvenlik kanıtı sayılmadı.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names); [START-PACK](decks-help-evidence.md#start-pack).

## DECKS-EN-069

[docs/user-guide/en/04-decks.md:192](../../docs/user-guide/en/04-decks.md#L192) — **Metin/kapsam düzeltildi**.

Metin: **Renaming:** open **••• › Rename deck**. The **New name** field contains the full `Parent::Child` path; editing it can move the deck and its subtree under a different parent. Missing parents are created. A taken target name gets `+` appended until it is free. Moving under itself, a filtered deck or a protected TUS deck is refused. Tap **Rename** to apply.

Tam-yol rename, olmayan parent create ve + çakışma çözümü kaynak/testle karşılaştırıldı; önceki leaf-only/refusal metni yanlıştı.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: **Renaming:** choose **••• › Rename deck**, change the **New name** field and tap **Rename**. Only the deck's own name changes; its parent and subdecks stay as they are. Typing `::` in the new name moves the deck one level deeper where it is. If a deck with that name already exists in the same place, the name is refused with a message saying so.

## DECKS-EN-070

[docs/user-guide/en/04-decks.md:197](../../docs/user-guide/en/04-decks.md#L197) — **Metin/kapsam düzeltildi**.

Metin: **Moving:** drag the **⠿** handle to move under a different parent or to the top level. Holding a regular deck name for about 450 ms and then dragging starts the same operation:

Handle dışında ad hold450ms eklendi; hareket öncesi normal scroll/cancel korumaları testte.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

Önce: **Moving:** to put a deck under another parent or at the top level, use its **⠿** handle:

## DECKS-EN-071

[docs/user-guide/en/04-decks.md:200](../../docs/user-guide/en/04-decks.md#L200) — **Kod ve testle karşılaştırıldı**.

Metin: 1. Touch the row's **⠿** handle and drag without lifting your finger.

Handle PanResponder begin/move/complete yolu; sadece basmak hedef taşımaya yeterli değil.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-072

[docs/user-guide/en/04-decks.md:201](../../docs/user-guide/en/04-decks.md#L201) — **Yönlendirme/etiket**.

Metin: 2. Choose where to drop:

Drop yerlerini tanıtan işlem etiketi; geometrik karar alt maddelerde.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-073

[docs/user-guide/en/04-decks.md:202](../../docs/user-guide/en/04-decks.md#L202) — **Kod ve testle karşılaştırıldı**.

Metin: - on a row's **top edge**: the deck goes above it,

Satır üst çeyreği before, geçerli hedeflerde reorder; korumalı/own subtree hedefleri reddedilir.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-074

[docs/user-guide/en/04-decks.md:203](../../docs/user-guide/en/04-decks.md#L203) — **Kod ve testle karşılaştırıldı**.

Metin: - on its **bottom edge**: below it,

Alt çeyrek after hedefi; düğüm kardeş sırasına yazılır.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-075

[docs/user-guide/en/04-decks.md:204](../../docs/user-guide/en/04-decks.md#L204) — **Kod ve testle karşılaştırıldı**.

Metin: - on its **middle**: it becomes that deck's subdeck.

Uygun normal satır ortası inside/nest; filtered/katalog hedeflerinin child alma kısıtı sürer.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-076

[docs/user-guide/en/04-decks.md:205](../../docs/user-guide/en/04-decks.md#L205) — **Kod ve testle karşılaştırıldı**.

Metin: 3. Hold for a moment over the middle of a collapsed parent to open it and reach deeper decks.

Hover-expand timer kapalı parent dalını açar; gerçek dokunma ulaşılabilirliği iPhone smoke'u ister.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-077

[docs/user-guide/en/04-decks.md:206](../../docs/user-guide/en/04-decks.md#L206) — **Kod ve testle karşılaştırıldı**.

Metin: 4. To bring a subdeck to the top level, drop it on the **↑ Drop at top level** strip that appears above the list.

ROOT_DROP_TARGET şeridi alt desteyi köke taşır; kendi-köke zaten kök olan davranışı ayrı guard'lı.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-078

[docs/user-guide/en/04-decks.md:209](../../docs/user-guide/en/04-decks.md#L209) — **Metin/kapsam düzeltildi**.

Metin: The screen names the proposed destination while you drag and scrolls near the top or bottom edge. The subtree moves together; a name collision adds `+` until the target name is free.

Drag feedback/autoscroll/subtree move mevcut; eski (1) eki + ile düzeltildi. İsim bulunana kadar tekrarlanır.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: While you drag, the screen says what will happen, for example "Anatomy will become a subdeck of Pathology". The list scrolls by itself near the top or bottom edge. The deck moves together with its subdecks. If the destination already has a deck with the same name, " (1)" is added to the moved deck's name.

## DECKS-EN-079

[docs/user-guide/en/04-decks.md:212](../../docs/user-guide/en/04-decks.md#L212) — **Kod ve testle karşılaştırıldı**.

Metin: Filtered decks and TUS Kartları decks cannot be dragged; their handles are dimmed. A move has no undo button: if you dropped a deck in the wrong place, drag it again.

Rendered dragResponder sadece nonfiltered/noncatalog; undo butonu yok, tekrar taşıma gerekir.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-080

[docs/user-guide/en/04-decks.md:215](../../docs/user-guide/en/04-decks.md#L215) — **Metin/kapsam düzeltildi**.

Metin: > **Different from Anki:** The official desktop Anki manual describes an alphabetical deck list. > TusAnkim lets you reorder eligible siblings by dragging; new decks are appended.

Resmî Getting Started alfabetik listeyi tarif eder; her eklenti/gelecek sürüm için her zaman genellemesi kaldırıldı. TusAnkim sibling order farklıdır.

Kanıt: [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: > **Different from Anki:** Anki on the desktop always sorts decks alphabetically. In TusAnkim you > can drag decks on the same level into any order you like; new decks are added at the end.

## DECKS-EN-081

[docs/user-guide/en/04-decks.md:218](../../docs/user-guide/en/04-decks.md#L218) — **Kod ve testle karşılaştırıldı**.

Metin: > **In the web version:** Dragging also works with the mouse. Hovering over the handle shows the > drop rules as a tooltip.

Web pointer handler ve webTitle tooltip metni mevcut; bütün pointer/tarayıcı sürümlerinin onayı değil.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-082

[docs/user-guide/en/04-decks.md:224](../../docs/user-guide/en/04-decks.md#L224) — **Kod ve testle karşılaştırıldı**.

Metin: 1. Choose **••• › Delete deck**.

Delete eylemi kendi destructive onayını başlatır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-EN-083

[docs/user-guide/en/04-decks.md:225](../../docs/user-guide/en/04-decks.md#L225) — **Kod ve testle karşılaştırıldı**.

Metin: 2. Read the warning and tap **OK**.

confirm destructive:true ile OK adımı mevcut; kullanıcı onayı olmadan deletion çağrılmaz.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-EN-084

[docs/user-guide/en/04-decks.md:226](../../docs/user-guide/en/04-decks.md#L226) — **Metin/kapsam düzeltildi**.

Metin: 3. **Deck deleted** shows the affected card count. **Undo** attempts to restore it and can refuse conflicting intervening edits. **Done** ends this one-shot undo; it does not rule out restoring an earlier backup.

Etkilenen-card sayısı, tek seferlik Undo ve intervening-write refusal eklendi; Done bütün geri-yükleme yollarını sonsuza kadar kaldırmaz.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

Önce: 3. The **Deck deleted** window says how many cards were deleted. If you change your mind, tap **Undo** right away; after **Done** the deletion can no longer be undone.

## DECKS-EN-085

[docs/user-guide/en/04-decks.md:230](../../docs/user-guide/en/04-decks.md#L230) — **Kod ve testle karşılaştırıldı**.

Metin: What is deleted: the deck, all its subdecks and the cards in them; notes left without any card are deleted too. Notes that still have a sibling card in another deck are kept. Your review history is not deleted.

Normal deck subtree cards ve orphan notes silinir; kardeş kartı kalan not ve lifetime revlog korunur. Raw history varlığı deleted cards'ı canlı tutmaz.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-EN-086

[docs/user-guide/en/04-decks.md:234](../../docs/user-guide/en/04-decks.md#L234) — **Kod ve testle karşılaştırıldı**.

Metin: - Deleting a filtered deck does not delete your cards; they go back to their own decks. See Deleting a filtered deck.

Filtered deletion kartları home'a döndürür ve membership'i temizler; normal deck silme ile aynı sonuç değildir.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

## DECKS-EN-087

[docs/user-guide/en/04-decks.md:236](../../docs/user-guide/en/04-decks.md#L236) — **Metin/kapsam düzeltildi**.

Metin: - **Varsayılan** (ID 1) cannot be removed completely: its cards and subdecks are deleted, and the empty deck normally remains as **Default**. A legacy name collision gets a free `+` suffix.

ID1 korunur; normal Default rename ve legacy collision + istisnası eklendi. Undo eski adı/çocukları geri getirir.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete).

Önce: - The **Varsayılan** deck cannot be removed completely: its cards and subdecks are deleted, and the deck stays, empty, under the name **Default**.

## DECKS-EN-088

[docs/user-guide/en/04-decks.md:238](../../docs/user-guide/en/04-decks.md#L238) — **Kod ve testle karşılaştırıldı**.

Metin: - TUS Kartları decks cannot be deleted, and the pack cannot be removed on its own. See Removing the pack.

Katalog silme koruması var; paket kaldırma ayrı tam reset sınırına bağlı. Kaldırma alt makalesinin tümü onaylanmadı.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete); [START-PACK](decks-help-evidence.md#start-pack).

## DECKS-EN-089

[docs/user-guide/en/04-decks.md:241](../../docs/user-guide/en/04-decks.md#L241) — **Metin/kapsam düzeltildi**.

Metin: > **Warning:** Deck deletion does not create its own pre-operation backup; do not assume a > periodic automatic backup covers that moment. Before an important deletion, use > **⋮ › Create Backup** and check it succeeded. See Backups and maintenance.

Deck deletion kendi pre-backup'ını çağırmaz. Periyodik backup ile garanti karıştırılmadı; yedek alma önleyici öneridir.

Kanıt: [DECK-DELETE](decks-help-evidence.md#deck-delete); [START-BACKUP](decks-help-evidence.md#start-backup).

Önce: > **Warning:** No automatic backup is made before a deletion. Before deleting a large deck, make > a backup with **⋮ › Create Backup**. See Backups and maintenance.

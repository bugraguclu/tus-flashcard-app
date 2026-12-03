# Desteler — list, en

[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)

## DECKS-EN-001

[docs/user-guide/en/04-decks.md:19](../../docs/user-guide/en/04-decks.md#L19) — **Metin/kapsam düzeltildi**.

Metin: The normal starting screen is **Decks**. On first launch, a build with an account server may show the optional sign-in screen first; **Continue without an account** skips it. A deck link or shortcut may open a different screen. Decks shows card counts and lets you enter study by tapping a deck name, and create, rename, move or delete decks.

Normal başlangıç, ilk isteğe bağlı giriş ve deep-link istisnaları ayrıldı; her açılış Desteler garantisi kaldırıldı.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [START-ACCOUNT](decks-help-evidence.md#start-account).

Önce: The app always opens on the **Decks** screen. Here you see all your decks and how many cards you can study today, and you start studying by tapping a deck. Creating, renaming, moving and deleting decks also happens here.

## DECKS-EN-002

[docs/user-guide/en/04-decks.md:27](../../docs/user-guide/en/04-decks.md#L27) — **Yönlendirme/etiket**.

Metin: From top to bottom:

Bölümü tanıtan düzenleme cümlesi; ayrı ürün/sonuç iddiası yok.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-003

[docs/user-guide/en/04-decks.md:29](../../docs/user-guide/en/04-decks.md#L29) — **Kod ve testle karşılaştırıldı**.

Metin: - **Header:** the **Decks** title, the **↻** button that recounts the numbers, and the **⋮** (More options) button at the top right.

Başlık, yenileme ve overflow düğmeleri render ve refresh eylemiyle eşleşir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-004

[docs/user-guide/en/04-decks.md:31](../../docs/user-guide/en/04-decks.md#L31) — **Kod ve testle karşılaştırıldı**.

Metin: - **Column headers:** **DECK**, **New**, **Learn**, **Review**.

Dört sütun etiketi ortak DeckListTable tanımında bulunur.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-005

[docs/user-guide/en/04-decks.md:32](../../docs/user-guide/en/04-decks.md#L32) — **Yönlendirme/etiket**.

Metin: - **Deck rows.** Each row, from left to right:

Satır düzenini tanıtan etiket; alt maddeler ayrı kaydedildi.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-006

[docs/user-guide/en/04-decks.md:33](../../docs/user-guide/en/04-decks.md#L33) — **Metin/kapsam düzeltildi**.

Metin: - an arrow to show or hide subdecks (the column stays empty if the deck has none),

Yapraktaki küçük nokta iddiası yanlıştı; kod boş açıklık sütunu kullanır.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

Önce: - an arrow to show or hide subdecks (a small dot if the deck has none),

## DECKS-EN-007

[docs/user-guide/en/04-decks.md:34](../../docs/user-guide/en/04-decks.md#L34) — **Yönlendirme/etiket**.

Metin: - the deck name,

Satır adı DeckNameButton içinde render edilir; eylem ayrı incelendi.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

## DECKS-EN-008

[docs/user-guide/en/04-decks.md:35](../../docs/user-guide/en/04-decks.md#L35) — **Yönlendirme/etiket**.

Metin: - three numbers (see What the numbers mean),

Üç sayaç ile toplam kart kavramı ayrıdır; bölüm bağlantısı korunur.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-EN-009

[docs/user-guide/en/04-decks.md:36](../../docs/user-guide/en/04-decks.md#L36) — **Kod ve testle karşılaştırıldı**.

Metin: - the **⠿** move handle,

Taşıma tutamacı mevcut; filtre/katalog kısıtları aşağıda ayrı kaydedilir.

Kanıt: [DECK-DRAG](decks-help-evidence.md#deck-drag).

## DECKS-EN-010

[docs/user-guide/en/04-decks.md:37](../../docs/user-guide/en/04-decks.md#L37) — **Kod ve testle karşılaştırıldı**.

Metin: - the **•••** deck menu.

Satır overflow düğmesi o deste için openMenu çağırır.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-011

[docs/user-guide/en/04-decks.md:38](../../docs/user-guide/en/04-decks.md#L38) — **Metin/kapsam düzeltildi**.

Metin: - **Bottom bar:** a floating toolbar. **Card Browser** and **Stopwatch** are on the left, **Stats** and **Settings** on the right; the middle **Add** button adds a deck, filtered deck or note. On a narrow screen, scrolling down a long list can hide the bar. Scrolling up a little, nearing either end of the list or returning to this screen brings it back; it has no timed reappearance. It stays visible while a screen reader is enabled.

Sabit beyaz görünüm yerine tema bağımsız araç çubuğu anlatıldı; dar ekran, scroll/focus ve screen-reader koşulları kod/test düzeyinde destekli. Fiziksel VoiceOver testi değildir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen).

Önce: - **Bottom bar:** a white bar floating at the bottom of the screen. **Card Browser** and **Stopwatch** on the left, **Stats** and **Settings** on the right; the raised **＋ Add** button in the notch at its middle adds a deck, a filtered deck or a card. When you deliberately scroll down a long list, the bar moves down out of the way. It comes back when you scroll up a little, reach the top or the end of the list, or return to this screen; it never comes back on its own after a while, so it cannot slide over the row you are about to tap. With VoiceOver on it never moves.

## DECKS-EN-012

[docs/user-guide/en/04-decks.md:44](../../docs/user-guide/en/04-decks.md#L44) — **Metin/kapsam düzeltildi**.

Metin: Expanded and collapsed subdeck states are saved and reused when you reopen the app. Filtered decks have blue italic names; there is no separate deck icon to the left of the name.

Sahte simge kaldırıldı; filtrelenmiş ad info rengi/eğik, disclosure veritabanında saklı. Bütün yeniden açılış durumlarının cihaz smoke onayı değildir.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: Which subdecks are shown or hidden is remembered, so the list looks the same next time. Filtered decks appear in blue italics with a **⧉** mark on the left.

## DECKS-EN-013

[docs/user-guide/en/04-decks.md:47](../../docs/user-guide/en/04-decks.md#L47) — **Metin/kapsam düzeltildi**.

Metin: If the **TUS Kartları** pack is not installed, a locked pack row appears near the top: **TUS Kartları**, "9,575 cards · 12 courses · 106 subdecks" and **Unlock free**. The 12 groups are 11 basic/clinical study areas plus **Deneme ve Soru** (mixed practice questions). Tapping opens the pack screen; installation can show progress text. See TUS card pack.

Güncel manifest sayısı ve satır eylemi kodla eşleşir. 12 grup 12 tıp dalı değildir; ücretsiz satır mevcut kopyadır, bütün gelecek ödeme yapılandırmaları garantisi değil.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen); [START-PACK](decks-help-evidence.md#start-pack).

Önce: If the **TUS Kartları** pack is not installed, a locked row with a dashed outline sits at the top of the list: **TUS Kartları**, "9,575 cards · 12 courses · 106 subdecks" and **Unlock free**. Tapping it opens the pack screen. See TUS card pack.

## DECKS-EN-014

[docs/user-guide/en/04-decks.md:52](../../docs/user-guide/en/04-decks.md#L52) — **Metin/kapsam düzeltildi**.

Metin: A fresh collection has the **Varsayılan** (Default) deck. The editor shows the chosen destination; it can use the current deck or the new-card destination setting. The list hides an empty Default with no subdecks when another top-level deck exists. A card in it brings it back, and the add-note picker continues to offer it as a destination.

Varsayılan gizlemede çocuk olmaması ve başka üst düzey deste koşulu var. Editör hedefi daima Default değildir; bu genelleme düzeltildi.

Kanıt: [DECK-FIRST](decks-help-evidence.md#deck-first); [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: On first launch the list also contains a deck named **Varsayılan** (Turkish for "Default"). Cards you add without choosing a deck go there. As in Anki, it is hidden from the list while it is empty and you have other decks, and it comes back once a card goes into it. The deck picker always offers it when you add a card.

## DECKS-EN-015

[docs/user-guide/en/04-decks.md:57](../../docs/user-guide/en/04-decks.md#L57) — **Metin/kapsam düzeltildi**.

Metin: The **Welcome** card appears while there are no cards outside the TUS pack and it has not been dismissed. It offers **Add note** and **Import**, plus **Unlock the TUS pack** if the pack is not installed. Cards you write or import hide it. The dismissal preference is stored in the local collection; resetting or restoring that collection can change the preference.

Yazılmış/import edilmiş kişisel kartlar sayılır; kurulu pakette Unlock eylemi yok. Dismiss flag veritabanındadır, reset/restore sonrası sonsuza kadar kalma garantisi kaldırıldı.

Kanıt: [DECK-FIRST](decks-help-evidence.md#deck-first).

Önce: While your collection has no cards outside the TUS pack, a **Welcome** card sits at the top of the list: **Unlock the TUS pack**, **Add note** and **Import**. It goes away by itself once you add your first own card; if you close it with **×**, it does not come back on this device.

## DECKS-EN-016

[docs/user-guide/en/04-decks.md:65](../../docs/user-guide/en/04-decks.md#L65) — **Yönlendirme/etiket**.

Metin: | Column | Shows |

Tablonun sütun başlığı; ayrı sayısal iddia yok.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-EN-017

[docs/user-guide/en/04-decks.md:67](../../docs/user-guide/en/04-decks.md#L67) — **Metin/kapsam düzeltildi**.

Metin: | **New** | Eligible new-queue cards in a regular deck, which can include reset cards. No daily new-card quota applies. |

New kuyruk durumudur; hiç görülmedi anlamına gelmez. Reset, uygunluk ve normal/filtrelenmiş ayrımı eklendi.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count); [START-STATE](decks-help-evidence.md#start-state).

Önce: | **New** | **All** cards in the deck you have never seen. |

## DECKS-EN-018

[docs/user-guide/en/04-decks.md:68](../../docs/user-guide/en/04-decks.md#L68) — **Metin/kapsam düzeltildi**.

Metin: | **Learn** | Intraday learning/relearning due now or within learn ahead; day-learning due today also consumes the review allowance. |

Gün içi öğrenme now+learn-ahead ile sınırlı; interday öğrenme tekrar limitinden önce pay kullanır. Türkçe bir günden uzun koşulu düzeltilir.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: | **Learn** | Learning and relearning cards due now or within a few minutes, plus learning cards due today whose step is a day or longer. |

## DECKS-EN-019

[docs/user-guide/en/04-decks.md:69](../../docs/user-guide/en/04-decks.md#L69) — **Metin/kapsam düzeltildi**.

Metin: | **Review** | Eligible due/overdue review cards, capped by the allowance remaining after day-learning. Parent limits can also apply, depending on settings. |

Review vade/uygunluk ve kalan limit; interday payı ve limitsStartFromTop koşulu açıklandı.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: | **Review** | Review cards due today or overdue, up to what is left of today's review limit. |

## DECKS-EN-020

[docs/user-guide/en/04-decks.md:71](../../docs/user-guide/en/04-decks.md#L71) — **Metin/kapsam düzeltildi**.

Metin: - A parent row includes eligible subdeck cards; limits and sibling-bury settings can affect the count.

Alt ağaç toplamı uygun kartlar üzerinden kurulur; kardeş gömme ve limit nedeniyle tüm fiziksel kartların toplamı değildir.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: - A parent deck's row includes its subdecks.

## DECKS-EN-021

[docs/user-guide/en/04-decks.md:72](../../docs/user-guide/en/04-decks.md#L72) — **Kod ve testle karşılaştırıldı**.

Metin: - Suspended and buried cards are not counted.

Negatif suspended/buried queue değerleri uygun çalışma sayısına katılmaz. Toplam fiziksel kart sayısıyla karıştırılmaz.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-EN-022

[docs/user-guide/en/04-decks.md:73](../../docs/user-guide/en/04-decks.md#L73) — **Metin/kapsam düzeltildi**.

Metin: - Cards reserved by a filtered deck are removed from their home deck's eligible counts. The filtered row uses its session/queue rules; preview mode can count the cards as reviews.

Rezervasyon ana destedeki uygun katkıyı çıkarır; filtrelenmiş counted/status ve preview kuralları ayrı. Her rezervasyonu olduğu gibi normal New sayma genellemesi kaldırıldı.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: - A card gathered into a filtered deck is taken out of its own deck's count and shown on the filtered deck's row instead.

## DECKS-EN-023

[docs/user-guide/en/04-decks.md:75](../../docs/user-guide/en/04-decks.md#L75) — **Kod ve testle karşılaştırıldı**.

Metin: - The numbers are recalculated each time the screen opens. If a learning card falls due while the list is open, tap **↻**.

Focus-scoped snapshot ve Refresh yeniden hesaplar; açık ekranda süre dolunca elle yenileme yönlendirmesi geçerli.

Kanıt: [DECK-SCREEN](decks-help-evidence.md#deck-screen); [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-EN-024

[docs/user-guide/en/04-decks.md:77](../../docs/user-guide/en/04-decks.md#L77) — **Kod ve testle karşılaştırıldı**.

Metin: - "A few minutes" is the **Learn ahead limit** in **Settings** (20 minutes by default).

learnAheadMinutes varsayılan20 ve Settings Stepper etiketi kaynakla eşleşir. Kişinin değiştirdiği değer varsayılandan farklı olabilir.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

## DECKS-EN-025

[docs/user-guide/en/04-decks.md:79](../../docs/user-guide/en/04-decks.md#L79) — **Metin/kapsam düzeltildi**.

Metin: > **Different from Anki:** TusAnkim applies no daily quota to eligible new cards in regular decks; > **New** may number in the thousands in the TUS pack. Suspension, burying and filtered reservations > still affect eligibility. **Review** has daily caps. Filtered sessions have their own gathering > and count limits. See Deck options.

Uncapped-new ürün politikası normal uygun kartlar içindir; filtrelenmiş build/9999 sayım sınırları ayrıca var. Tüm Anki kuyruk eşitliği iddia edilmez.

Kanıt: [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: > **Different from Anki:** TusAnkim has no daily limit for new cards. The **New** column therefore > shows every new card in the deck; for the TUS Kartları pack it can be in the thousands. The > **Review** column is capped by the daily review limit as in Anki. > See Deck options.

## DECKS-EN-026

[docs/user-guide/en/04-decks.md:87](../../docs/user-guide/en/04-decks.md#L87) — **Metin/kapsam düzeltildi**.

Metin: Tap a deck name to open its study screen, including eligible subdeck cards. With no ready card, you may see a waiting or completion screen. In the normal deck-list flow, the back button or iOS back gesture returns to the list, keeping its open branches and scroll position.

Tap çalışma açar; hazır kart, uygun alt deste ve normal geri dönüş kapsamı eklendi. Gerçek iOS kaydırma smoke'u açık.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: Tap a deck name: the study screen opens on that deck. Tapping a parent deck also brings in the cards of its subdecks. Use the back button or swipe from the left edge of the screen to return to the list; the subdecks you had open and your place in the list are kept.

## DECKS-EN-027

[docs/user-guide/en/04-decks.md:91](../../docs/user-guide/en/04-decks.md#L91) — **Kod ve testle karşılaştırıldı**.

Metin: To see the deck's description, today's numbers and buried cards first, open **••• › Overview** (see Overview).

Overview route'u açıklama/sayı/Unbury sunar; koşullu içerikler kendi maddelerinde sınırlandırıldı.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

## DECKS-EN-028

[docs/user-guide/en/04-decks.md:94](../../docs/user-guide/en/04-decks.md#L94) — **Metin/kapsam düzeltildi**.

Metin: > **Different from Anki:** Desktop Anki first shows the overview and **Study Now** button. > As in AnkiMobile, tapping a deck name in TusAnkim opens study; a ready card's question appears > if one is available.

Anki masaüstü Study Overview ile resmî AnkiMobile tap-to-study metni karşılaştırıldı. Boş kuyrukta soru garantisi yok.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: > **Different from Anki:** In Anki on the desktop, clicking a deck first shows its overview. In > TusAnkim, as in AnkiMobile, studying starts as soon as you tap.

## DECKS-EN-029

[docs/user-guide/en/04-decks.md:98](../../docs/user-guide/en/04-decks.md#L98) — **Yönlendirme/etiket**.

Metin: For the study screen itself, see Studying.

İlgili yardım makalesine yönlendirme; URL/fragment yapısal kontrolde sınanır, hedef makalenin tamamının semantik onayı değil.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

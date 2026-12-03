# Desteler — overview, en

[Kapsam ve dizin](decks-help-claims.md) · [Kanıtlar](decks-help-evidence.md)

## DECKS-EN-090

[docs/user-guide/en/04-decks.md:249](../../docs/user-guide/en/04-decks.md#L249) — **Metin/kapsam düzeltildi**.

Metin: **••• › Overview** opens the deck summary. Creating a filtered deck from Decks and choosing **Go to this deck** in a Study Calendar/Stopwatch session also opens it. A Custom Study session's destination depends on where it started; it can begin directly in the existing reviewer.

Filtered Create, Calendar ve Stopwatch overview'a bağlanır. Custom Study bağlama göre reviewer'da başlayabildiğinden koşulsuz overview iddiası düzeltildi.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

Önce: **••• › Overview** opens the deck's summary screen. It also opens after you create a filtered deck or a Custom Study session, and when you choose "Go to this deck" on a session in the Study Calendar or the Stopwatch.

## DECKS-EN-091

[docs/user-guide/en/04-decks.md:253](../../docs/user-guide/en/04-decks.md#L253) — **Yönlendirme/etiket**.

Metin: From top to bottom:

Görünüm sırasını tanıtan düzenleme cümlesi; ayrı sonuç iddiası yok.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

## DECKS-EN-092

[docs/user-guide/en/04-decks.md:255](../../docs/user-guide/en/04-decks.md#L255) — **Kod ve testle karşılaştırıldı**.

Metin: - The deck name and, for a subdeck, its full path; the **DECK DESCRIPTION** if there is one.

Title/path ve açıklama koşullu render; filtered kendi saved description yerine sabit açıklama kullanır.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

## DECKS-EN-093

[docs/user-guide/en/04-decks.md:256](../../docs/user-guide/en/04-decks.md#L256) — **Metin/kapsam düzeltildi**.

Metin: - Today's **New**, **Learn** and **Review** counts, using the deck's settings and applicable limit scope.

Overview deck-specific settings ile queue preview yapar; parent-limit scope açık ve sınırsız yeni politika korunur.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-COUNT](decks-help-evidence.md#deck-count).

Önce: - Today's **New**, **Learn** and **Review** numbers, calculated with the deck's own limits.

## DECKS-EN-094

[docs/user-guide/en/04-decks.md:257](../../docs/user-guide/en/04-decks.md#L257) — **Metin/kapsam düzeltildi**.

Metin: - If cards are buried, **Unbury … cards now** appears. With both manual and sibling buries, you choose which to unbury. Burying clears at the next study day; due dates, limits and other eligibility rules still determine when cards enter study (see Key concepts).

Unbury manual/sibling/all seçimi ve gün devri var; gömmenin kalkması anında vade/limit uygunluğu garantisi değildir.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [START-STATE](decks-help-evidence.md#start-state).

Önce: - If cards are buried, **💤 Unbury … cards now**. If some were buried by you and others because of a sibling, you are asked which ones to bring back. Buried cards normally come back on their own on the next study day (see Key concepts).

## DECKS-EN-095

[docs/user-guide/en/04-decks.md:260](../../docs/user-guide/en/04-decks.md#L260) — **Metin/kapsam düzeltildi**.

Metin: - **Study Now · … cards**, or **Open Study Screen** with no ready cards. For an emptied filtered deck the disabled button reads **Deck is empty — rebuild it**. In the normal flow started from Overview, the reviewer's back button returns to Decks.

Ready/empty filtered ayrımı ve disabled label eklendi. dismissTo normal study akışının desteler yığınını kullanır.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: - **Study Now · … cards** (or **Open Study Screen** when nothing is ready). After studying, the back button takes you to the deck list.

## DECKS-EN-096

[docs/user-guide/en/04-decks.md:263](../../docs/user-guide/en/04-decks.md#L263) — **Metin/kapsam düzeltildi**.

Metin: - **Custom Study** and **Deck Options** for a regular deck; **Deck Statistics** is also available for a filtered deck.

CustomStudy/DeckOptions nonfiltered; DeckStats filtered'da da render edilir. Önceki genel düğme listesi daraltıldı.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview).

Önce: - The **Custom Study**, **Deck Options** and **Deck Statistics** buttons.

## DECKS-EN-097

[docs/user-guide/en/04-decks.md:266](../../docs/user-guide/en/04-decks.md#L266) — **Kod ve testle karşılaştırıldı**.

Metin: On this screen the **•••** at the top right opens **Deck Options** directly. The overview of a filtered deck shows its saved search and the **Rebuild**, **Empty** and **Filtered Deck Options** buttons instead; see Rebuilding and emptying.

Üst options action nonfiltered, filtered saved search ve rebuild/empty/options kendi bölümünde; parametreli route/sheet yolları ayrıdır.

Kanıt: [DECK-OVERVIEW](decks-help-evidence.md#deck-overview); [DECK-MENU](decks-help-evidence.md#deck-menu).

## DECKS-EN-098

[docs/user-guide/en/04-decks.md:273](../../docs/user-guide/en/04-decks.md#L273) — **Metin/kapsam düzeltildi**.

Metin: **••• › Edit description** edits your own regular deck's description. Overview can preserve supported bold, italic, underline, lists and safe HTTP(S) links. An empty description has no box. Filtered and protected TUS decks do not offer this editor.

Plain-text-only iddiası yanlıştı; desteklenen bold/italic/underline/list/http(s) yerel runs olarak korunur. Her HTML/CSS özelliği değil.

Kanıt: [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

Önce: With **••• › Edit description** you can attach a note to a deck, for example the source it was made from. The description appears as plain text in the **DECK DESCRIPTION** box of the **Overview**. Clear the field and save to remove the box.

## DECKS-EN-099

[docs/user-guide/en/04-decks.md:277](../../docs/user-guide/en/04-decks.md#L277) — **Metin/kapsam düzeltildi**.

Metin: Supported formatting in imported HTML is converted to native text; scripts, styles and unsafe links are dropped. The editor shows the source text. **Interpret as Markdown** processes the supported Markdown subset; this does not render every HTML/CSS feature as a browser would.

HTML güvenlik filtresi ve Interpret as Markdown alt kümesi var; düzenleme kaynak metnidir. 'Çoğu zaman' ölçülmüş ithal koleksiyon istatistiği çıkarıldı.

Kanıt: [DECK-DESCRIPTION](decks-help-evidence.md#deck-description).

Önce: Decks from Anki often have a formatted (HTML) description. The Overview turns it into readable plain text: line breaks and bullet points are kept, other formatting is not shown. In the edit field you see the description's HTML code.

## DECKS-EN-100

[docs/user-guide/en/04-decks.md:285](../../docs/user-guide/en/04-decks.md#L285) — **Metin/kapsam düzeltildi**.

Metin: To create an Apple Shortcuts entry for a deck in the iPhone app:

Kısayol oluşturma yönergesi iPhone uygulamasıyla sınırlandı. Tek dokunuş başarı/platform garantisi çıkarıldı.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: To open a deck you study often with a single tap:

## DECKS-EN-101

[docs/user-guide/en/04-decks.md:287](../../docs/user-guide/en/04-decks.md#L287) — **Kod ve testle karşılaştırıldı**.

Metin: 1. Choose **••• › Create shortcut**.

Create shortcut eylemi native request veya web clipboard yolunu seçer.

Kanıt: [DECK-MENU](decks-help-evidence.md#deck-menu); [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

## DECKS-EN-102

[docs/user-guide/en/04-decks.md:288](../../docs/user-guide/en/04-decks.md#L288) — **Metin/kapsam düzeltildi**.

Metin: 2. Confirm the deck-named add-shortcut window if it opens. If it cannot open, you may see a warning; try again later.

Native modül/presenter uygunluğu koşullu; pencerenin her seferinde açılma garantisi kaldırıldı. Gerçek iPhone smoke'u bu kaynak kontrolünde yapılmadı.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: 2. The iPhone's add-shortcut window opens with the deck's name. Confirm it.

## DECKS-EN-103

[docs/user-guide/en/04-decks.md:290](../../docs/user-guide/en/04-decks.md#L290) — **Metin/kapsam düzeltildi**.

Metin: 3. A successful addition shows **Shortcut added**; the entry is in the **Shortcuts** app.

created status sonrası success alert var; cancelled/unavailable başarı sayılmaz. Gerçek Shortcuts kitaplığı bu tur ölçülmedi.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: 3. The **Shortcut added** message appears. The shortcut is now in the **Shortcuts** app.

## DECKS-EN-104

[docs/user-guide/en/04-decks.md:292](../../docs/user-guide/en/04-decks.md#L292) — **Metin/kapsam düzeltildi**.

Metin: Running the shortcut passes the deck link to TusAnkim. Cancelling the add sheet creates no shortcut. See Shortcuts and automation for Siri/Home Screen use.

NSUserActivity deckURL route'u iletilir; cancel completion shortcut oluşturmaz. Siri/HomeScreen çalışma biçimi bağlı makalede ayrıca incelenecek.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut); [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: Running the shortcut opens TusAnkim straight on that deck's study screen. If you close the window instead, nothing changes. To run the shortcut with Siri or from the Home Screen, see Shortcuts and automation.

## DECKS-EN-105

[docs/user-guide/en/04-decks.md:295](../../docs/user-guide/en/04-decks.md#L295) — **Metin/kapsam düzeltildi**.

Metin: > **In the web version:** **Create shortcut** copies the deck link if the clipboard write > succeeds. You can bookmark the link; browser permissions may prevent copying.

Web await Clipboard.setStringAsync başarılıysa alert; hata catch'e gider. Kopyalamanın her tarayıcıda garantisi yok.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

Önce: > **In the web version:** **Create shortcut** copies a link that opens the deck to the clipboard. > You can save it as a bookmark.

## DECKS-EN-106

[docs/user-guide/en/04-decks.md:301](../../docs/user-guide/en/04-decks.md#L301) — **Metin/kapsam düzeltildi**.

Metin: Study, the editor, Card Browser, Statistics, import, Deck Options and the filtered-deck form use the shared deck picker. Available decks and the effect of selection depend on the operation:

Ortak component call siteleri mevcut; shown decks/effect caller'a bağlı olduğundan her yerde aynı seçenekler genellemesi daraltıldı.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: Wherever you need to choose a deck (study screen, adding cards, **Card Browser**, Statistics, import, Deck Options, filtered decks), the same window opens:

## DECKS-EN-107

[docs/user-guide/en/04-decks.md:304](../../docs/user-guide/en/04-decks.md#L304) — **Metin/kapsam düzeltildi**.

Metin: - The caller's active/selected branch is prioritized and expanded; without a target, roots show their first child level. Other decks keep their relative deck-list order.

activeDeckName/selectedDeckName caller-owned; priority ve expansion tests. Her yerde global current deck'i zorlamaz.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

Önce: - The deck you are working on is at the top and opened; the other decks keep their order from the deck list.

## DECKS-EN-108

[docs/user-guide/en/04-decks.md:306](../../docs/user-guide/en/04-decks.md#L306) — **Kod ve testle karşılaştırıldı**.

Metin: - The **magnifier** searches. The search matches the beginning of words, ignores upper/lower case and accents, and looks at the deck's full path: typing `tus anatomi` finds "TUS Kartları › Anatomi".

matchesSearch normalize/token-prefix AND kullanır; full path :: boşluğa çevrilir ve Türkçe ASCII sorgu testleri var.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

## DECKS-EN-109

[docs/user-guide/en/04-decks.md:309](../../docs/user-guide/en/04-decks.md#L309) — **Metin/kapsam düzeltildi**.

Metin: - **＋** creates a valid new deck in place and selects it for the current operation on success. An existing name selects that deck; `::` can create subdecks. Invalid operations, such as creating under a protected or filtered target, show an error.

submitCreate onCreateDeck ardından onSelect yapar; duplicate current path seçilir; protected/filter child error inline gösterilir.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker); [DECK-NAMES](decks-help-evidence.md#deck-names).

Önce: - **＋** creates a new deck. It is created and selected, and you stay on the screen you were on. If a deck with that name exists, that deck is selected. Type `::` in the name for a subdeck.

## DECKS-EN-110

[docs/user-guide/en/04-decks.md:312](../../docs/user-guide/en/04-decks.md#L312) — **Kod ve testle karşılaştırıldı**.

Metin: - Some pickers start with an **All decks** or **Whole Collection** row.

allDecksLabel prop'u koşullu üst all-row sunar; her picker için iddia edilmez.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker).

## DECKS-EN-111

[docs/user-guide/en/04-decks.md:317](../../docs/user-guide/en/04-decks.md#L317) — **Metin/kapsam düzeltildi**.

Metin: - **Decks** is the normal starting destination; optional first sign-in, external links and shortcuts can start elsewhere. Back buttons and iOS back gestures follow the navigation stack; they do not always jump directly to Decks.

İlk giriş/deep-link istisnaları ve stack'e göre geri dönüş açıklandı; her ekranın doğrudan Decks'e dönme iddiası kaldırıldı.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav); [START-ACCOUNT](decks-help-evidence.md#start-account).

Önce: - The app always opens on **Decks**. From other screens, go back with the back button at the top left or by swiping from the left edge of the screen.

## DECKS-EN-112

[docs/user-guide/en/04-decks.md:320](../../docs/user-guide/en/04-decks.md#L320) — **Kod ve testle karşılaştırıldı**.

Metin: - **Card Browser** in the bottom bar opens the whole collection. To look at one deck only, use **••• › Browse cards**. See Card Browser and search.

Dock /browser koleksiyon başlangıcı; row action deck paramı. Hedef browser'ın bütün filtre sonuçlarının semantik onayı değil.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-113

[docs/user-guide/en/04-decks.md:322](../../docs/user-guide/en/04-decks.md#L322) — **Kod ve testle karşılaştırıldı**.

Metin: - **Stats** opens statistics for the whole collection; for one deck use **Overview › Deck Statistics**. The **Stopwatch** opens from the daily streak card on the Statistics screen, and the **Study Calendar** from the Stopwatch. See Statistics and Stopwatch and study calendar.

Dock /stats, overview deck paramı, stats streak /stopwatch ve stopwatch /study-calendar call siteleri; metin aktarımı fiziksel etkileşim onayı değil.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-114

[docs/user-guide/en/04-decks.md:326](../../docs/user-guide/en/04-decks.md#L326) — **Kod ve testle karşılaştırıldı**.

Metin: - **Note types** open from the note type picker on the add-card screen, with **Manage note types…**. See Note types and card templates.

Editor note-type picker manage route'u mevcut; başlıktaki ellipsis glyph birebir UI drawing iddiası değildir.

Kanıt: [DECK-PICKER](decks-help-evidence.md#deck-picker); [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-115

[docs/user-guide/en/04-decks.md:329](../../docs/user-guide/en/04-decks.md#L329) — **Metin/kapsam düzeltildi**.

Metin: > **In the web version:** At least 768 CSS px of width shows a permanent sidebar beside study. > **TusAnkim** at the top returns to Decks. The middle shows the active deck tree (badges are total > cards), or **All Subjects** and subjects with no deck selected. The lower section links to > **Card Browser**, **Stats**, **Stopwatch**, **Study Calendar**, **Decks** and **Settings**. > Narrow screens have no permanent bar; a navigation drawer can be available depending on > settings and screen. The portrait iPhone release layout does not use the permanent wide bar.

>=768 width ve Sidebar tree/navigation/badge kodu; dar drawer ayarı iPhone'da hiçsidebar yok genellemesini sınırlar. Geniş portrait release target ayrıdır.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

Önce: > **In the web version:** If the window is at least 768 pixels wide, a permanent sidebar appears to > the left of the study screen. **TusAnkim** at the top returns to Decks. In the middle is the > tree of the deck you are studying (badges show total card counts), or **All Subjects** and the > subjects when no deck is selected. At the bottom are **Card Browser**, **Stats**, **Stopwatch**, > **Study Calendar**, **Decks** and **Settings**. The iPhone app has no sidebar.

## DECKS-EN-116

[docs/user-guide/en/04-decks.md:338](../../docs/user-guide/en/04-decks.md#L338) — **Yönlendirme/etiket**.

Metin: - Studying

Studying yardım yönlendirmesi; hedef makalenin tüm iddiaları henüz onaylanmadı.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-117

[docs/user-guide/en/04-decks.md:339](../../docs/user-guide/en/04-decks.md#L339) — **Yönlendirme/etiket**.

Metin: - Deck options

Deck options yardım yönlendirmesi; hedef makale tam onaylı sayılmaz.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-118

[docs/user-guide/en/04-decks.md:340](../../docs/user-guide/en/04-decks.md#L340) — **Yönlendirme/etiket**.

Metin: - Filtered decks and Custom Study

Filtered decks yardım yönlendirmesi; mevcut capability alt kümesi sınırları sürer.

Kanıt: [DECK-NAV](decks-help-evidence.md#deck-nav).

## DECKS-EN-119

[docs/user-guide/en/04-decks.md:341](../../docs/user-guide/en/04-decks.md#L341) — **Yönlendirme/etiket**.

Metin: - TUS card pack

TUS pack yardım yönlendirmesi; hedefteki bütün fiyat/format beyanları onaylanmış değildir.

Kanıt: [START-PACK](decks-help-evidence.md#start-pack).

## DECKS-EN-120

[docs/user-guide/en/04-decks.md:342](../../docs/user-guide/en/04-decks.md#L342) — **Yönlendirme/etiket**.

Metin: - Import and export

Import/export yardım yönlendirmesi; kaynak/test kanıtı desteklenen alt küme içindir.

Kanıt: [START-IMPORT](decks-help-evidence.md#start-import).

## DECKS-EN-121

[docs/user-guide/en/04-decks.md:343](../../docs/user-guide/en/04-decks.md#L343) — **Yönlendirme/etiket**.

Metin: - Shortcuts and automation

Shortcuts yardım yönlendirmesi; gerçek iPhone ekleme/çalıştırma smoke'u ayrıca açık.

Kanıt: [DECK-SHORTCUT](decks-help-evidence.md#deck-shortcut).

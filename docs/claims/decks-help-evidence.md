# Desteler rehberi: kanıt kapsamı

[Kararlar ve kapsam](decks-help-claims.md).

## DECK-SCREEN

Deste listesinin kaynak/test düzeyi görünümü; fiziksel ekran okuyucu veya bütün temalar için manuel onay değildir.

Yerel kanıt: [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — renderDeckRow, header, locked pack row, overflow, Dock actions, useFocusEffect; [components/decks/DeckListTable.tsx](../../components/decks/DeckListTable.tsx) — Shared deck/new/learn/review columns; [components/decks/DeckAddMenu.tsx](../../components/decks/DeckAddMenu.tsx) — Three add actions, backdrop close; [hooks/useDockScroll.ts](../../hooks/useDockScroll.ts) — enabled guard, reveal and scroll events; [lib/dockScroll.ts](../../lib/dockScroll.ts) — Thresholds, no timer; [lib/dockScroll.test.ts](../../lib/dockScroll.test.ts) — Down/up, near ends and jitter vectors.

## DECK-COUNT

Normal uygun kart sayımı, günlük review limitleri ve filtrelenmiş sayım kuralları; lifetime total aynı sayı değildir.

Yerel kanıt: [lib/deckListSnapshot.ts](../../lib/deckListSnapshot.ts) — getDeckListSnapshot; reservation subtraction and filtered counts; [lib/deckTree.ts](../../lib/deckTree.ts) — buildDeckTree and aggregate/capped counts; [lib/deckListCounts.test.ts](../../lib/deckListCounts.test.ts) — Interday spending, learn ahead, limits start from top; [lib/studyQueue.dailyLimits.test.ts](../../lib/studyQueue.dailyLimits.test.ts) — Uncapped eligible regular new cards; [lib/filteredDeckServing.ts](../../lib/filteredDeckServing.ts) — capFilteredDeckCounts, preview classification; [lib/filteredDeckServing.test.ts](../../lib/filteredDeckServing.test.ts) — Recorded count/queue vectors; [lib/settingsStore.ts](../../lib/settingsStore.ts) — learnAheadMinutes=20; [components/settings/SettingsScreen.tsx](../../components/settings/SettingsScreen.tsx) — Learn ahead limit Stepper.

## DECK-FIRST

Welcome ve Default görünürlüğü yerel koleksiyon koşullarına bağlıdır.

Yerel kanıt: [lib/deckListFirstRun.ts](../../lib/deckListFirstRun.ts) — withoutEmptyDefaultDeck, countOwnCards, shouldShowFirstRunCard, dismissal setting; [lib/deckListFirstRun.test.ts](../../lib/deckListFirstRun.test.ts) — Default hiding and imported/personal cards; [components/decks/DeckListWelcome.tsx](../../components/decks/DeckListWelcome.tsx) — showCatalog conditional, three/two actions.

## DECK-NAMES

Create/rename/move ve sıra kalıcılığı kaynak ve gerçek SQLite testleriyle karşılaştırıldı; Anki uygulama kodu kopyalanmadı.

Yerel kanıt: [lib/deckStore.ts](../../lib/deckStore.ts) — createDeck L440; renameDeck L330; getAvailableDeckSubtreeName; moveDeckUnder L531; [lib/deckManager.options.test.ts](../../lib/deckManager.options.test.ts) — Full path rename, + collisions, default preset, new sibling append; [lib/deckNames.safety.test.ts](../../lib/deckNames.safety.test.ts) — Unicode/case normalization, exact subtree, retained Default; [lib/deckStore.legacyNames.test.ts](../../lib/deckStore.legacyNames.test.ts) — Batched legacy names and collisions.

[Anki Manual — Getting Started, Decks](https://docs.ankiweb.net/manual/getting-started) — Decks bölümü okundu; :: hierarchy, Default hiding and alphabetical list; TusAnkim new-card quota farklıdır.

## DECK-DRAG

Sürükleme kaynak kodu ve deterministik gesture/drop testleri; gerçek iPhone dokunma smoke onayı değildir.

Yerel kanıt: [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — dragResponders, hover expansion, edge autoscroll, root strip, webTitle; [lib/deckDropTarget.ts](../../lib/deckDropTarget.ts) — Row quarters, invalid targets, root encoding; [lib/deckDropTarget.test.ts](../../lib/deckDropTarget.test.ts) — All placements and invalid targets; [lib/deckNameButton.test.ts](../../lib/deckNameButton.test.ts) — 450ms hold, tap, scroll/cancel/re-render/native accessibility; [lib/deckManager.options.test.ts](../../lib/deckManager.options.test.ts) — Relative reorder and subtree move.

## DECK-MENU

Menüde render edilen mevcut eylemler/koşullar; planlanan help metadata mevcut feature sayılmaz.

Yerel kanıt: [lib/deckRowMenu.ts](../../lib/deckRowMenu.ts) — deckRowMenuActions and bilingual labels; [lib/deckRowMenu.test.ts](../../lib/deckRowMenu.test.ts) — Regular, filtered, catalog and Unbury conditions; [components/decks/DeckRowMenu.tsx](../../components/decks/DeckRowMenu.tsx) — Full path title and action rows; [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — handleDeckMenuAction and overflow routes.

## DECK-DELETE

Delete/undo kapsamı ve review-history korunması; gerçek kullanıcı koleksiyonu bu denetimde silinmedi.

Yerel kanıt: [lib/deckStore.ts](../../lib/deckStore.ts) — deleteDeck; normal subtree vs filtered return; ID1 name collision; [lib/noteDeletion.ts](../../lib/noteDeletion.ts) — captureDeletion, stale-state guard, deleteCardRows deliberately preserves revlog; [lib/noteDeletion.test.ts](../../lib/noteDeletion.test.ts) — Undo, stale ID refusal, rollback and history; [lib/deckNames.safety.test.ts](../../lib/deckNames.safety.test.ts) — Default deck content deletion and undo; [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — confirm destructive, one-shot result, no createBackupNow before delete.

## DECK-DESCRIPTION

Destenin açıklaması desteklenen HTML/Markdown alt kümesiyle yerel text runs olarak gösterilir.

Yerel kanıt: [lib/deckDescription.ts](../../lib/deckDescription.ts) — deckDescriptionRuns, deckDescriptionHtml and markdownDescriptionHtml; [lib/deckDescription.test.ts](../../lib/deckDescription.test.ts) — Bold/italic/underline/links, script/style drop, markdown and filtered fixed text; [app/deck-overview.tsx](../../app/deck-overview.tsx) — descriptionRuns native Text runs; [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — description source field and Markdown switch.

## DECK-OVERVIEW

Overview bağlama ve deck türüne göre farklı kontrol sunar.

Yerel kanıt: [app/deck-overview.tsx](../../app/deck-overview.tsx) — studyDisabled, ready label, nonfiltered options, stats, filtered actions, dismissTo; [lib/deckOverviewParity.test.ts](../../lib/deckOverviewParity.test.ts) — Unbury kinds and description; [lib/queueScopeOrder.test.ts](../../lib/queueScopeOrder.test.ts) — Overview uses selected deck settings; [lib/unburyChoice.test.ts](../../lib/unburyChoice.test.ts) — Manual/sibling/all/cancel choice.

## DECK-PICKER

Ortak picker caller-owned hedefi, Türkçe word-prefix search ve yerinde create/select; bütün caller seçenekleri aynı değildir.

Yerel kanıt: [components/DeckPickerModal.tsx](../../components/DeckPickerModal.tsx) — targetDeckName, submitCreate/onSelect, query and allDecksLabel; [lib/deckPickerExpansion.ts](../../lib/deckPickerExpansion.ts) — Priority, expansion and filterDeckTree; [lib/deckPickerExpansion.test.ts](../../lib/deckPickerExpansion.test.ts) — Active branch, no target, Türkçe ASCII search; [lib/searchText.ts](../../lib/searchText.ts) — normalizeSearchText, token AND/prefix; [lib/searchText.test.ts](../../lib/searchText.test.ts) — Turkish/ASCII/diacritic and prefix vectors; [app/editor.tsx](../../app/editor.tsx) — targetDeckId initialization and newCardDeckMode; note-type picker; [app/import.tsx](../../app/import.tsx) — Picker create callback; [app/deck-options.tsx](../../app/deck-options.tsx) — Picker create callback; [components/FilteredDeckOptionsModal.tsx](../../components/FilteredDeckOptionsModal.tsx) — Picker callback and new filtered deck creation.

## DECK-SHORTCUT

iPhone native uygulama yolu ve web clipboard kaynakları; gerçek iPhone/Siri/HomeScreen sonucu bu tur ölçülmedi.

Yerel kanıt: [modules/deck-shortcuts/ios/DeckShortcutsModule.swift](../../modules/deck-shortcuts/ios/DeckShortcutsModule.swift) — NSUserActivity deckURL; AddVoiceShortcut created/cancelled/unavailable; [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — handleCreateShortcut status/clipboard/catch paths; [lib/externalActionRoute.test.ts](../../lib/externalActionRoute.test.ts) — Deck route resolution; [lib/incomingUrl.test.ts](../../lib/incomingUrl.test.ts) — Incoming URL single opening; [docs/IOS_RELEASE_CHECKLIST.md](../../docs/IOS_RELEASE_CHECKLIST.md) — Named Apple Shortcuts add/run smoke remains separate.

## DECK-NAV

Kaynakta normal route/geri dönüş ve sidebar kapsamı; gerçek native geri hareketi ayrıca denenmelidir.

Yerel kanıt: [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — handleStudyDeck, browser/stats/stopwatch/settings routes; [app/(tabs)/_layout.tsx](../../app/(tabs)/_layout.tsx) — isWide>=768, sidebarVisible and navigation drawer; [components/Sidebar.tsx](../../components/Sidebar.tsx) — Total badges, tree and destination links; [app/deck-overview.tsx](../../app/deck-overview.tsx) — handleStudyNow dismissTo; [app/stopwatch.tsx](../../app/stopwatch.tsx) — Session Go to deck route; [app/study-calendar.tsx](../../app/study-calendar.tsx) — Session Go to deck route; [app/editor.tsx](../../app/editor.tsx) — Manage note types route.

[AnkiMobile Manual — The Deck List](https://docs.ankiweb.net/ankimobile/deck-list) — Deck list tap-to-study bölümü okundu; Deste adına dokunma study mode; TusAnkim menu düzeniyle birebir tasarım iddiası değil.

[AnkiMobile Manual — The Study Screen](https://docs.ankiweb.net/ankimobile/study-screen) — İlk paragraf okundu; Bekleyen kart varsa sorusu gösterilir.

[Anki Manual — Studying](https://docs.ankiweb.net/manual/studying) — Decks ve Study Overview bölümleri okundu; Desktop overview and Study Now.

## DECK-TRANSFER

Empty Cards menüsü yalnız ekranı açar; deletion ayrı güvenli akıştır.

Yerel kanıt: [app/empty-cards.tsx](../../app/empty-cards.tsx) — deleteOne/deleteAll confirmation; [lib/emptyCardsWorkflow.ts](../../lib/emptyCardsWorkflow.ts) — deleteEmptyCardsWithBackup; [lib/emptyCardsWorkflow.test.ts](../../lib/emptyCardsWorkflow.test.ts) — Required restorable pre-backup and deletion rollback.

## START-STATE

Kart türü/durumu ile bugünkü kuyruk uygunluğu farklıdır; reset geçmişi mutlaka silmez.

Yerel kanıt: [lib/ankiState.ts](../../lib/ankiState.ts) — Card type/queue mapping and day number; [lib/ankiState.test.ts](../../lib/ankiState.test.ts) — Queue/state vectors; [lib/resetCards.test.ts](../../lib/resetCards.test.ts) — Reset queue and optional counts; [lib/studyDayRollover.test.ts](../../lib/studyDayRollover.test.ts) — Rollover unbury and queue refresh; [lib/deckListCounts.test.ts](../../lib/deckListCounts.test.ts) — Deck counts vs current queue; [lib/queueBuild.test.ts](../../lib/queueBuild.test.ts) — Sibling-bury choices.

[Anki Manual — Getting Started](https://docs.ankiweb.net/manual/getting-started) — Key Concepts, Card States ve Decks okundu; Review öğrenmeyi bitirmiştir; due olması ayrı koşuldur; Default deck hiding.

## START-ACCOUNT

İsteğe bağlı hesap yalnız hesap sunucusu tanımlı derlemede; yerel koleksiyon eşitlemesi sunulmaz. Bağımsız ağ trafiği denetimi değildir.

Yerel kanıt: [lib/accountConfig.ts](../../lib/accountConfig.ts) — Build-time API URL configuration; [lib/accountConfig.test.ts](../../lib/accountConfig.test.ts) — Unconfigured production and configured cases; [contexts/AccountContext.tsx](../../contexts/AccountContext.tsx) — firstRunPrompt and skip; [components/account/AccountFirstRunGate.tsx](../../components/account/AccountFirstRunGate.tsx) — Welcome before navigator; continue without account; [lib/accountApi.ts](../../lib/accountApi.ts) — Account request payloads; [lib/accountContract.ts](../../lib/accountContract.ts) — Account types and no collection payload.

## START-PACK

Paket sayımı ve ücretsiz beta build varsayılanı; ödeme bayrağı açılmış farklı build için ücretsiz ürün vaadi değildir.

Yerel kanıt: [website/src/data/generated/catalog.json](../../website/src/data/generated/catalog.json) — 9575 cards; 11 basic/clinical areas + Deneme ve Soru; [lib/catalogPurchases.ts](../../lib/catalogPurchases.ts) — CATALOG_PAYMENT_REQUIRED and local-access simulation default; [lib/catalogPurchases.test.ts](../../lib/catalogPurchases.test.ts) — Free/default and payment-gated paths; [lib/bkaCatalog.install.test.ts](../../lib/bkaCatalog.install.test.ts) — Install guards and protected personal rows; [lib/catalogProtection.ts](../../lib/catalogProtection.ts) — Catalogue operations and export boundary; [app/catalog.tsx](../../app/catalog.tsx) — Unlock button and success flow.

[ÖSYM 2026/2 TUS başvuru kılavuzu](https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf) — Kapak ve §1.2 okundu; paket sayımı bu belgeden türetilmez; Tıpta Uzmanlık Eğitimi Giriş Sınavı resmî adı.

## START-BACKUP

Yerel JSON yedek ile Anki paketi kapsamları farklıdır. Otomatik yedek ayarı/aralığı ve çalışma penceresi koşulludur.

Yerel kanıt: [lib/backup.ts](../../lib/backup.ts) — Auto backup enabled, change token and interval; [lib/backupWindow.ts](../../lib/backupWindow.ts) — Eligible idle/foreground window; [lib/backupWindow.test.ts](../../lib/backupWindow.test.ts) — No backup during active study; [lib/backupSnapshot.ts](../../lib/backupSnapshot.ts) — Canonical snapshot and catalogue overlay/progress; [lib/exportAnkiPackage.ts](../../lib/exportAnkiPackage.ts) — scopedData excludes catalogue; Anki schema export excludes Stopwatch sessions; [lib/backupExport.test.ts](../../lib/backupExport.test.ts) — Stored snapshot to package without replacing collection; [lib/backupSafety.test.ts](../../lib/backupSafety.test.ts) — Safety snapshot guards.

## START-IMPORT

Test edilen kişisel paket/metin alt kümesi; gerçek iPhone Files hand-off bu tur çalıştırılmadı.

Yerel kanıt: [app/import.tsx](../../app/import.tsx) — colpkg confirmAsync and importPackageWithBackup; [lib/packageImportWorkflow.ts](../../lib/packageImportWorkflow.ts) — Durable pre-import safety snapshot; [lib/destructiveBackupSafety.test.ts](../../lib/destructiveBackupSafety.test.ts) — Refuse destructive import without restorable backup; [lib/ankiPackageRoundtrip.test.ts](../../lib/ankiPackageRoundtrip.test.ts) — Personal package subset and catalogue export refusals; [lib/exportNotes.test.ts](../../lib/exportNotes.test.ts) — Delimited text export; [app.json](../../app.json) — iPhone file types; [app/_layout.tsx](../../app/_layout.tsx) — Incoming document handling.

## START-HELP

Türkçe web rehberi uygulanmış; İngilizce web yolları ve uygulama Help Center metadata’sı ayrı kapsamdır.

Yerel kanıt: [website/src/lib/helpDocs.ts](../../website/src/lib/helpDocs.ts) — Turkish Markdown source and link rewriting; [website/src/pages/yardim/[slug].astro](../../website/src/pages/yardim/[slug].astro) — Expandable groups and anchors; [docs/user-guide/README.md](../../docs/user-guide/README.md) — Section 9: Help Center not implemented; [website/scripts/verify-search-output.mjs](../../website/scripts/verify-search-output.mjs) — Rendered start-help scope assertions.

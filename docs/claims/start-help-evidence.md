# Başlangıç rehberleri: kanıt kapsamı

[Metin kararları](start-help-claims.md).

## START-REVIEW

Mevcut yorumlama/grade/undo ve kuyruk davranışı; kişisel öğrenme veya fiziksel iPhone doğrulaması değildir.

Yerel kanıt: [lib/reviewerPresentation.ts](../../lib/reviewerPresentation.ts) — visibleReviewerGrades; Again failing, other grades passing; [lib/reviewerPresentation.test.ts](../../lib/reviewerPresentation.test.ts) — two-button mode and undo availability; [app/(tabs)/index.tsx](../../app/(tabs)/index.tsx) — showNextReviewTimes and answer controls; [lib/reviewerUndoSafety.test.ts](../../lib/reviewerUndoSafety.test.ts) — Undo durable/stale-step safety; [lib/studyQueue.dailyLimits.test.ts](../../lib/studyQueue.dailyLimits.test.ts) — Due limits and unlimited new cards.

[Anki Manual — Studying](https://docs.ankiweb.net/manual/studying) — Answer Buttons ve Fuzz bölümleri okundu; Again/Hard/Good/Easy anlamı; bütün TusAnkiM seçeneklerinin uygulandığı anlamına gelmez.

## START-MODEL

Klasik ve FSRS-6 aralık hesabı modeldir. Aralık her cevapta büyümez; unutma anı ölçülmüş sayılmaz.

Yerel kanıt: [lib/scheduler.ts](../../lib/scheduler.ts) — Classic grade-dependent intervals; [lib/fsrsScheduler.ts](../../lib/fsrsScheduler.ts) — Learning, relearning, review and interval constraints; [lib/fsrs.ts](../../lib/fsrs.ts) — 21 parameters, model memory/retention; [lib/fsrsScheduler.test.ts](../../lib/fsrsScheduler.test.ts) — short-term, caps and learning vectors; [lib/sm2AnkiParity.test.ts](../../lib/sm2AnkiParity.test.ts) — Recorded classic interval vectors.

## START-LEARNING

Genel öğrenme desteği ile kişiye/TUS’a ait ölçülmüş etki ayrılır. Günlük çalışma bir öneridir.

Yerel kanıt: [lib/queueBuild.ts](../../lib/queueBuild.ts) — Due items and ordering; [lib/studyQueue.dailyLimits.test.ts](../../lib/studyQueue.dailyLimits.test.ts) — Eligible future/new/review queue behavior.

[Dunlosky ve ark. (2013), DOI 10.1177/1529100612453266](https://www.wku.edu/senate/documents/improving_student_learning_dunlosky_2013.pdf) — PDF kimlik, Summary ve utility assessments okundu; PDF s.1–2; genel test etme/dağıtılmış çalışma, TUS veya günlük program deneyi değil.

## START-EDITOR

Not/alan/şablon ile kart üretimi ve düzenleyicinin Kaydet davranışı; örnek Basic alanları doludur.

Yerel kanıt: [lib/templates.ts](../../lib/templates.ts) — extractClozeNumbers, clozeNumbersForNote, empty-field behavior; [lib/templates.test.ts](../../lib/templates.test.ts) — Template and cloze fixtures; [lib/noteTemplates.parity.test.ts](../../lib/noteTemplates.parity.test.ts) — Recorded note/card generation cases; [lib/noteTypeCardGeneration.ts](../../lib/noteTypeCardGeneration.ts) — generateMissingCardsForNoteType; [lib/editorDraft.ts](../../lib/editorDraft.ts) — isAddScreenFinished after notesAdded>0, unpinned fields; [lib/editorDraft.test.ts](../../lib/editorDraft.test.ts) — Cleared, pinned and never-added form cases; [app/editor.tsx](../../app/editor.tsx) — handleSave, flushFieldEdits, note-added card count and field clearing.

## START-DECKS

Deste ağacı, uygun alt deste kapsamı ve ilk açılış kartı kaynak/testleri. Tüm kartların aynı anda gösterildiği anlamına gelmez.

Yerel kanıt: [lib/deckTree.ts](../../lib/deckTree.ts) — Parent/subdeck grouping; [lib/queueScopeOrder.test.ts](../../lib/queueScopeOrder.test.ts) — Selected deck/subdeck queue scope; [lib/deckListFirstRun.ts](../../lib/deckListFirstRun.ts) — shouldShowFirstRunCard, countOwnCards, withoutEmptyDefaultDeck; [lib/deckListFirstRun.test.ts](../../lib/deckListFirstRun.test.ts) — Imported/personal vs catalogue cards and default hiding; [components/decks/DeckListWelcome.tsx](../../components/decks/DeckListWelcome.tsx) — Three actions and dismissal; [components/decks/DeckAddMenu.tsx](../../components/decks/DeckAddMenu.tsx) — Add note/Create deck labels; [app/(tabs)/decks.tsx](../../app/(tabs)/decks.tsx) — Deck-name study action, overview menu, floating tools bar.

## START-STATE

Kart türü/durumu ile bugünkü kuyruk uygunluğu farklıdır; reset geçmişi mutlaka silmez.

Yerel kanıt: [lib/ankiState.ts](../../lib/ankiState.ts) — Card type/queue mapping and day number; [lib/ankiState.test.ts](../../lib/ankiState.test.ts) — Queue/state vectors; [lib/resetCards.test.ts](../../lib/resetCards.test.ts) — Reset queue and optional counts; [lib/studyDayRollover.test.ts](../../lib/studyDayRollover.test.ts) — Rollover unbury and queue refresh; [lib/deckListCounts.test.ts](../../lib/deckListCounts.test.ts) — Deck counts vs current queue; [lib/queueBuild.test.ts](../../lib/queueBuild.test.ts) — Sibling-bury choices.

[Anki Manual — Getting Started](https://docs.ankiweb.net/manual/getting-started) — Key Concepts, Card States ve Decks okundu; Review öğrenmeyi bitirmiştir; due olması ayrı koşuldur; Default deck hiding.

## START-PRESET

Paylaşılan ayar, deste istisnası ve koleksiyon anahtarı ayrılır.

Yerel kanıt: [lib/settingsResolver.ts](../../lib/settingsResolver.ts) — resolveSettingsForDeck; [lib/deckSubdeckOptions.test.ts](../../lib/deckSubdeckOptions.test.ts) — Per-deck overrides; [lib/deckOptionsRules.ts](../../lib/deckOptionsRules.ts) — Scheduler-specific fields and warnings; [app/deck-options.tsx](../../app/deck-options.tsx) — Retention scopes and collection-wide FSRS switch; [lib/settingsStore.ts](../../lib/settingsStore.ts) — dayRolloverHour=4, showNextReviewTimes and hideHardAndEasy defaults.

## START-LABELS

Etiket not düzeyi, bayrak kart düzeyi, marked not etiketi. Örnek etiket kullanımları öneridir.

Yerel kanıt: [lib/noteTagStore.ts](../../lib/noteTagStore.ts) — Tag APIs and hierarchy; [lib/studyAnswer.ts](../../lib/studyAnswer.ts) — Flag/mark operations; [lib/noteManager.catalogTags.test.ts](../../lib/noteManager.catalogTags.test.ts) — Tag changes with protected catalogue content; [lib/tagRename.test.ts](../../lib/tagRename.test.ts) — Nested tag rename semantics.

## START-ACCOUNT

İsteğe bağlı hesap yalnız hesap sunucusu tanımlı derlemede; yerel koleksiyon eşitlemesi sunulmaz. Bağımsız ağ trafiği denetimi değildir.

Yerel kanıt: [lib/accountConfig.ts](../../lib/accountConfig.ts) — Build-time API URL configuration; [lib/accountConfig.test.ts](../../lib/accountConfig.test.ts) — Unconfigured production and configured cases; [contexts/AccountContext.tsx](../../contexts/AccountContext.tsx) — firstRunPrompt and skip; [components/account/AccountFirstRunGate.tsx](../../components/account/AccountFirstRunGate.tsx) — Welcome before navigator; continue without account; [lib/accountApi.ts](../../lib/accountApi.ts) — Account request payloads; [lib/accountContract.ts](../../lib/accountContract.ts) — Account types and no collection payload.

## START-STORAGE

iPhone veritabanı/web deposu ve paket varlığı. İlk web yüklemesi/indirme ağ gerektirebilir; bütün cihazlarda offline smoke değildir.

Yerel kanıt: [lib/db.ts](../../lib/db.ts) — Native database initialization; [lib/webDb.ts](../../lib/webDb.ts) — IndexedDB persistence; [lib/webDb.test.ts](../../lib/webDb.test.ts) — Durable browser write/reload safety; [lib/bkaCatalog.ts](../../lib/bkaCatalog.ts) — loadBundledPackage and asset.downloadAsync; [lib/bkaCatalogAsset.ts](../../lib/bkaCatalogAsset.ts) — Bundled tuspack require; [docs/IOS_RELEASE_CHECKLIST.md](../../docs/IOS_RELEASE_CHECKLIST.md) — Named offline/native release checks remain separate.

[Apple — iPhone/iPad storage](https://support.apple.com/en-us/108429) — ABD resmî sayfasında Use your device to check its storage okundu; en-gb denemesi 429 verdi; Offload App veri korur; Delete App uygulama ve ilgili veriyi siler. Gerçek TusAnkiM cihaz silme testi değildir.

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

## START-STATS

Kaydedilen süre ve review istatistiği; süre tek başına öğrenme veya puan başarısı değildir.

Yerel kanıt: [app/stats.tsx](../../app/stats.tsx) — Streak, retention counts and deck sections; [lib/statsScreen.test.ts](../../lib/statsScreen.test.ts) — Stats scope/UI fixtures; [lib/stopwatch.ts](../../lib/stopwatch.ts) — Study time state machine; [lib/studyCalendar.ts](../../lib/studyCalendar.ts) — Review/session calendar merge; [lib/studyCalendar.test.ts](../../lib/studyCalendar.test.ts) — Calendar/session fixtures.

## START-NOTIFY

Açık ayar, izin, platform ve due eşiği koşulları; teslim garantisi değildir.

Yerel kanıt: [lib/studyNotifications.ts](../../lib/studyNotifications.ts) — Permission, supported platform and sync; [lib/studyNotifications.web.test.ts](../../lib/studyNotifications.web.test.ts) — Browser support/permission behavior; [lib/studyNotifications.native.test.ts](../../lib/studyNotifications.native.test.ts) — Native schedule fixtures; [lib/studyNotificationPolicy.test.ts](../../lib/studyNotificationPolicy.test.ts) — Due threshold and timing; [components/settings/SettingsScreen.tsx](../../components/settings/SettingsScreen.tsx) — Notifications toggle and Reminder time.

## START-HELP

Türkçe web rehberi uygulanmış; İngilizce web yolları ve uygulama Help Center metadata’sı ayrı kapsamdır.

Yerel kanıt: [website/src/lib/helpDocs.ts](../../website/src/lib/helpDocs.ts) — Turkish Markdown source and link rewriting; [website/src/pages/yardim/[slug].astro](../../website/src/pages/yardim/[slug].astro) — Expandable groups and anchors; [docs/user-guide/README.md](../../docs/user-guide/README.md) — Section 9: Help Center not implemented; [website/scripts/verify-search-output.mjs](../../website/scripts/verify-search-output.mjs) — Rendered start-help scope assertions.

## START-PUBLISHER

Amaç, bağımsız kimlik ve destek kanalı yayıncı beyanlarıdır; tıbbi onay/hukuki uygunluk ya da e-posta teslimi ölçümü değildir.

Yerel kanıt: [README.md](../../README.md) — Independent local-first product declaration; [website/src/components/Footer.astro](../../website/src/components/Footer.astro) — Independent-product disclaimer; [docs/privacy.html](../../docs/privacy.html) — Privacy statement; [components/settings/SettingsScreen.tsx](../../components/settings/SettingsScreen.tsx) — Language setting and About/Support link; [lib/i18n.ts](../../lib/i18n.ts) — Turkish/English UI copy.

# TusAnkim engineering contract

This file applies to the entire repository. Every AI agent and human contributor must read
`docs/ANKI_COMPATIBILITY.md` and `docs/IOS_RELEASE_CHECKLIST.md` before changing product
behaviour, scheduling, storage, import/export, or iOS configuration; of
`docs/ANKI_COMPATIBILITY_NOTES.md`, read only the section for the area being changed. Treat
`docs/anki-reference-sources.json` as the canonical source registry.

## Where things live

- Screens are expo-router routes in `app/`: the reviewer is `app/(tabs)/index.tsx`, the deck list
  `app/(tabs)/decks.tsx`, the root layout (startup, error screen) `app/_layout.tsx`; every other
  screen is `app/<name>.tsx` (`editor`, `browser`, `deck-options`, `deck-overview`, `import`,
  `export`, `stats`, `settings`, `backups`, `catalog`, `note-types`, `empty-cards`, `stopwatch`,
  `study-calendar`, ...). Settings and the Detailed Plan wizard are stacks of their own
  (`app/settings/`, `app/study-plan-wizard/`): each `_layout.tsx` holds the draft its pages share,
  and the pages render `components/settings/SettingsScreen.tsx` and
  `components/stopwatch/StudyPlanWizardScreen.tsx`.
- A screen's pieces (hooks, dialogs, rows, toolbars, styles) live in `components/<feature>/`:
  `reviewer`, `decks`, `settings`, `startup` (the splash hand-over, gates and error screen of the root
  layout), `editor`, `deck-options`, `browser`, `photo-editor`, `import`, `stats`, `stopwatch`. Shared
  components sit in `components/`. The reviewer, deck list, Kartlarım, note editor and Settings screens are a list
  of hooks called in a fixed order: each returns one object (`session`, `studyQueue`, `answering`, ...)
  that later ones take whole, so add state to the hook it belongs to, not to the route.
  In the editor that order is also the order its effects need: a recovered draft goes over the loaded card.
- Study data: `lib/studyRepository.ts` re-exports `studyQueue` (today's queue), `studyAnswer`
  (answer, undo, suspend, bury), `resetCards` (Reset Card), `filteredDeckQueue`, `browserRepository` (browser queries),
  `studyCardRows` and `studySearchSql` (search to SQL). Queue ordering is `lib/queueBuild.ts`,
  review logging `lib/reviewLogger.ts`.
- Kronometre (study stopwatch, opened from the deck list's bottom bar and the Statistics streak
  card): `lib/stopwatch.ts` (pure state machine, preferences, display), `lib/stopwatchStore.ts`
  (the `study_sessions` table, its preferences and the running stopwatch),
  `lib/stopwatchNotifications*.ts` (block reminders), `lib/stopwatchBlockStatus.ts` (time left, in
  words), `lib/manualSession.ts` (hand entry), `components/stopwatch/useFinishFlow.ts` (how a session ends);
  its Live Activity (lock screen, Dynamic Island): `lib/stopwatchActivity.ts` (what it says, when one
  starts or ends), `lib/stopwatchActivitySync.ts`, `hooks/useStopwatchActivitySync.ts`;
  `lib/studyCalendar.ts` merges its sessions with card sessions for the timeline and the calendar.
  Its study tools (the orange button on the Kronometre and the calendar): `lib/studyPlans.ts` and
  `lib/studyPlanStore.ts` (Çalışma Planlama, routes `study-plans`, `study-plan-wizard`),
  `lib/studyAnalysis.ts` (Çalışma Analizin, `study-analysis`) and `clearStudySessions` in
  `lib/stopwatchStore.ts` (Çalışmaları Temizle, `study-clear`).
- iPhone widget (today's cards and the streak): `lib/studyWidgetSnapshot.ts` (pure: everything the
  widget says, the next day turns included), `lib/studyWidget.ts` (reads the collection),
  `lib/studyWidgetSchedule.ts` and `hooks/useStudyWidget.ts` (when it is written: on leaving the app,
  never while cards are answered), `lib/widgetLink.ts` (what a tap opens). The native half, shared
  with the Live Activity, is `modules/study-widget`: `ios/` is the Expo module, `widget/` the SwiftUI
  extension, `plugin/` the config plugin that adds the extension target at prebuild. Its one shared
  file holds counts and words only; never put card content there.
- Kart Planı (the third row of Çalışma Planlama, and where the website's "Web uygulamasında aç"
  link lands): `lib/cardPlan.ts` (pure planner on the website's FSRS-6 kernels, `lib/cardPlanData.ts`),
  `lib/cardPlanStore.ts` (apply to the decks' own limits and retention, undo), the five-page stack
  `app/card-plan/` and `components/card-plan/`. It writes nothing until "Planı uygula".
- Scheduling: `lib/scheduler.ts` (classic), `lib/fsrs*.ts` (FSRS), `lib/ankiState.ts` (card state,
  day numbers). Reviewer behaviour: `lib/reviewer*.ts`; card rendering `components/CardWebView.tsx`
  with `lib/templates.ts` (clozes in `lib/templateCloze.ts`) and `lib/cardAppearance.ts`.
- Decks: `lib/deckManager.ts` re-exports `deckStore`, `deckPresets`, `deckLimits`, `filteredDecks`
  (with Custom Study sessions) and `deckTree`. Notes and cards: `lib/noteManager.ts` re-exports
  `noteStore`, `noteTypeStore`, `noteTagStore` and `tusCards` (the editor's save path).
- Import/export: `lib/importApkg.ts` (with `importApkgLossless`, `importApkgMedia`, `apkgFormat`),
  `lib/importNotes.ts`, `lib/importDelimited.ts`, `lib/importFile.ts`, `lib/importLog.ts`,
  `lib/exportAnkiPackage.ts`, `lib/exportNotes.ts`.
- Storage: `lib/db.ts` (SQLite, schema, migrations); `lib/storage.ts` re-exports `settingsStore`
  and `backupData`; backups `lib/backup*.ts`; database check `lib/maintenance*.ts`.
- Error log (Settings › Data Management › Error log, route `error-log`): `lib/errorRedaction.ts` (what
  an error may say: a fixed list of technical words, everything else becomes "…"), `lib/errorLog.ts`
  (the bounded log and its text), `lib/errorLogStorage*.ts` (a cache file, `localStorage` on the web)
  and `lib/errorReporter.ts` (the global handlers, installed by the root layout's first import).
  Nothing is sent; it is outside the collection, so sync and backups do not carry it. Never write to
  it without `describeError`.
- Optional accounts (sign-in screen ported from Yemek Takibi, `docs/HESAP_GIRIS.md`):
  `lib/accountContract.ts` (rules, error codes and wire types shared with the server — keep it
  import-free), `lib/accountApi.ts`, `lib/accountVault*.ts` (Keychain), `contexts/AccountContext.tsx`,
  routes `sign-in` and `account`, pieces in `components/account/`, and the dependency-free Node
  server in `server/account/`. Accounts never block local study. Collection data reaches the server
  only when the learner turns on two-way sync (`docs/HESAP_SENKRON.md`): `lib/syncContract.ts`
  (wire format shared with the server, import-free), `lib/sync/` (capture triggers, codecs, apply,
  repairs, the round and the app loop), `contexts/SyncContext.tsx`,
  `components/account/AccountSyncSection.tsx`, and `server/account/sync*.ts`. A write path needs no
  sync code: triggers capture every write. A build without `EXPO_PUBLIC_ACCOUNT_API_URL` hides
  accounts and sync entirely.
- Catalog and purchases: `lib/bkaCatalog.ts`, `lib/catalog*.ts`, `lib/catalogProtection.ts`,
  `lib/purchasesSdk.ts`. The free Gold week and invites (`docs/DENEME_VE_DAVET.md`):
  `lib/trialContract.ts` (import-free, shared with `server/account/trial.ts`), `lib/goldTrial.ts`,
  `contexts/GoldTrialContext.tsx`, `components/gold/`, `lib/cardCopyGuard.ts`. App-wide state: `contexts/AppContext.tsx`. Theme: `constants/theme.ts`.
  Copy: `lib/i18n.ts` keys and inline `l('Türkçe', 'English')`. Web-only code is in `*.web.ts`.
- Response times: how fast each kind of operation must be, when a loading indicator appears and how
  long a notice stays are in `lib/responseTime.ts`; `docs/YANIT_SURELERI.md` has the table, the
  research and the measuring script.
- Motion: the rules and numbers in `lib/motion.ts`, as easings and springs in
  `constants/motion.ts`; `hooks/useReduceMotion.ts`, `hooks/usePresence.ts` (keep a surface
  mounted while it leaves), `components/Popover.tsx` (menus that grow from their button),
  `components/PressableScale.tsx` (buttons that sink under the finger) and
  `hooks/useChartEntrance.ts` with `components/stats/ChartEntrance.tsx` (a statistics chart growing
  the first time it is in view; timing in `lib/chartEntrance.ts`).
- App Store rating: `lib/ratingPrompt.ts` (when Apple's prompt may be asked for),
  `lib/ratingPromptStore.ts` (its memory and the request), `components/reviewer/useRatingPrompt.ts`
  (after a finished study only) and `lib/interruptions.ts` (dialogs, sheets and notices call
  `noteInterruption`, which keeps the prompt away). `lib/appStoreLink.ts` opens the review page.
- Design system: `components/ui/` holds one part per UI job (buttons, icon buttons, rows, cards,
  sections, chips, segmented controls, fields, steppers, notices, sheets, dialogs, menus, control
  icons) on the tokens in `constants/theme.ts`; `components/ScreenHeader.tsx` is every routed
  screen's header. `docs/DESIGN_SYSTEM.md` says which part does which job. Build UI from these
  parts and extend a part for everyone instead of styling a copy in a screen;
  `lib/designSystem.test.ts` rejects colour literals and text characters drawn as icons.
- Brand (logo, app icon, favicons, social covers): `docs/BRAND.md` says which file is used where and
  how to regenerate them; source SVGs and the Logo Stüdyosu project are in `assets/brand/`.
- Icons: `components/icons/IconFrame.tsx` sets the grid, stroke and paint every glyph uses; the
  drawings are `components/UiGlyphs.tsx` and the `components/*Glyph.tsx` files. The kit's control
  icons (`components/ui/icons.tsx`) and the feature icon files reuse them. Draw a missing icon
  there; never use an emoji or a text symbol (✓ › × ☰) as one.

## Working in this repository

- Search with `rg` or `git grep`. A plain `grep -r` from the root also walks `node_modules`, `ios`
  and the worktrees (over 100,000 files). `.ignore` keeps `package-lock.json`, the catalog manifest
  and the catalog correction patches out of `rg`.
- Keep files under about 800 lines. Move a growing screen's pieces into `components/<feature>/`,
  never into `app/`, where every file is a route. Split a growing `lib/` module by concern; if other
  code imports it, keep it re-exporting its old API, and never let the new modules import the file
  that re-exports them (an import cycle can hand a module an undefined constant at load time).
- Start agent sessions from the repository root, not from `ios/TusAnkiM`.

## Code graph (Graphify)

- Each checkout keeps a code graph in `graphify-out/` (gitignored), built from the AST with no
  LLM. A SessionStart hook builds or refreshes it in the background (about 10 s);
  `docs/CODE_GRAPH.md` covers setup and troubleshooting.
- For a codebase question, orient with the graph before the first `rg` or whole-file read, then
  read only the lines it points to: `graphify query "<question>"`, `graphify explain "<file or
  symbol>"` (imports, dependents, line numbers), `graphify path "<A>" "<B>"`, and
  `graphify affected "<symbol>"` (what a change reaches). Give subagents that explore code the
  same rule.
- `graphify-out/GRAPH_REPORT.md` is about 19,000 tokens: open it only for a broad architecture
  review.
- The graph shows the code as it was when it was built. After adding, moving or renaming code,
  run `graphify update .` (a few seconds) before querying that area again. If `graphify` is not on
  `PATH`, use `~/.local/bin/graphify`; if neither exists, search with `rg` as before.
- The graph is a map, not the source of truth: confirm behaviour in the code before changing it.

## Product direction

- TusAnkim is an independent, local-first alternative to Anki, not an Anki-branded product.
- iPhone and iPad are the release targets, as one app. Preserve iOS safe areas, native back
  gestures, file hand-off, keyboard behaviour, accessibility labels, and recoverable data flows.
- iPhone comes first: it stays portrait, and work for iPad must not change how it looks. An iPad
  turns to all four orientations and its window can have any size (Split View, Stage Manager), so
  read the size from `useWindowDimensions` or `onLayout` on every render and decide the layout by
  width, never by the device. A wide window uses the web's wide layout (`docs/DESIGN_SYSTEM.md`);
  there is no separate iPad layout.
- Keep web working as the local/CI regression target. `vercel.json` also publishes it as the
  public browser preview linked from the README; that preview is not a release target. Android is
  not a shipped target; retained Android code must not dictate the iOS interaction model.
- Prefer behavioural and package compatibility over copying another client's visual design.
- Do not claim full Anki parity. A capability is “compatible” only when the matrix records it
  as implemented and an automated or named manual test supports the claim.
- Anki is a competitor, never our authority. User-facing text (app copy, help guide, website,
  store listing, e-mails) must not cite Anki, AnkiMobile or AnkiDroid as a source, a reason or a
  model: no “Anki kılavuzuna göre”, “Anki’deki gibi”, “Anki önerir”, “as Anki does”, “inspired by
  AnkiDroid”, and no link to `docs.ankiweb.net` or `docs.ankimobile.net` as a source. State the
  behaviour in our own words; when a claim needs a source, cite research, the open FSRS project or
  our own help pages. Naming the file formats we read and write (.apkg, .colpkg, “Anki’den deste
  getir”) and the independence disclaimer stay. Code comments, tests and `docs/ANKI_*` may still
  name the Anki behaviour they were checked against.

## Interaction architecture

- Treat changes to deck, tag, flag, time range, sort order, and search inside an existing data
  view as local filter/scope state. They must update the query in place and preserve the other
  active controls; do not implement them with `router.push()` or `router.replace()`.
- A row that drills into a deeper level of the same screen (a subdeck in Statistics' Decks list,
  a Settings category, a wizard's next step) is navigation, not a filter: push it, so the iOS back
  swipe and browser Back return to the level it was opened from, with its scroll position and
  filters. The header back control must go where the back swipe goes. Keep a draft that such
  pages share in a layout above them (as `app/settings/_layout.tsx` does), never in one page's
  state, and never `router.replace()` the screen a back control should return to.
- Route parameters may establish an entry/deep-link scope. After the screen is open, use
  `useRouteDeckScope` (or the same route-initial/local-afterward model) for scope changes.
- Use navigation only when the user's task actually changes screens: opening an editor, deck
  options/overview, import/export, or another distinct workflow. Selecting a destination for a
  move/import is an operation, not a filter, and may keep its confirmation modal.
- Do not duplicate one scope control with a second breadcrumb/chip filter strip. When a data
  view already has a compact deck selector, keep the hierarchy and search inside that selector;
  changing its value must still update the current view in place.
- Do not route through the Desteler tab merely to reveal a modal. Deck creation launched from a
  picker must complete inside that picker and return the created deck to the original operation.
  Filtered-deck options and Custom Study launched from a deck overview must open over that
  overview, preserve its context, and return there when dismissed.
- On iPhone, routed utility screens that are presented as dismissible sheets must use the native
  form-sheet grabber and pull-down gesture. Custom bottom sheets must use `SwipeDismissSheet` so
  the grabber is both visible and functional; present one over a dimmed backdrop with
  `BottomSheetModal`, never `Modal animationType="slide"`, which carries the dimming up with the
  sheet. Do not add grabbers to centered dialogs, popovers, side panels, or full-screen work surfaces.
- Motion follows `lib/motion.ts`: entrances ease out, on-screen moves ease in and out, exits take
  80% of their entrance, menus open in 150–250 ms from 95% at the button that opened them, and
  everyday springs never overshoot. Respect Reduce Motion (`useReduceMotion`): cross-fade or jump
  instead of moving, growing or stretching. A menu on `PopoverModal` stays presented while it
  animates out, so an action that opens another modal must wait for its `onDismiss`; a menu whose
  actions open alerts or sheets at once keeps a natively fading `Modal` and only grows its card in
  (`usePopoverItemStyle`). Do not animate what a learner repeats all day beyond press feedback:
  the study screen's grades and Show Answer change instantly.
- A sheet with a grabber has no close ×, Done or Close button: the grabber, a pull-down and the
  backdrop close it. Its title sits centred under the grabber (the `title` and `subtitle` of
  `AppSheet`, which hands them to `SwipeDismissSheet`; no eyebrow). The whole sheet pulls down except what
  scrolls or edits text: a sheet's scrolling body is a `SheetScrollView` and a multi-line field
  sits in `SheetNoDrag`. A `SheetScrollView` already at its top also pulls the sheet down, as a
  system sheet's list does. On a window 720 points or wider (desktop web, a tablet;
  `lib/sheetPresentation.ts`) the same `AppSheet` is a centred dialog instead: no grabber or
  pull-down, `AppDialog`'s header with a close ×. A sheet's own Cancel is `cancelLabel`, which that
  × replaces; never draw a grabber or a sheet-only control there by hand.
- Import and export are canonical full-screen workflows. Every entry point, including Settings
  and the Decks overflow menu, must open `/import` or `/export`; do not implement a second
  import/export path inside the calling screen.

## Source and licensing rules

1. Use the current official Anki manual for behaviour and file-format semantics.
2. Use the AnkiMobile manual for iPhone/iPad interaction decisions.
3. Use `ankitects/anki` for difficult scheduler/package questions and `ankidroid/Anki-Android`
   for Android behaviour only.
4. Anki and AnkiDroid are GPL-family projects. Study their behaviour and formats, but do not
   paste or mechanically translate their implementation into this MIT repository. Record any
   independently derived algorithm with a focused test and source link.
5. Preserve the independent-product disclaimer and never use Anki trademarks as our product
   identity.

## Change discipline

- Scheduling, queue ordering, review logging, import, restore, and catalog ownership are
  data-safety boundaries. Add focused tests before changing them and run `npm run quality`.
- Never silently reinterpret persisted scheduling units or overwrite a collection. A
  destructive import/restore requires a pre-operation backup and explicit user confirmation.
- Imported templates, stable note GUIDs, media references, and review history must survive a
  round trip unless a documented incompatibility says otherwise.
- Keep the app usable offline. Network features must fail closed without blocking local study.
- Use the minimum live-test ladder in `docs/IOS_RELEASE_CHECKLIST.md`; do not substitute a
  simulator tap-through for deterministic unit and integration coverage.
- Update the compatibility matrix row, its section in `docs/ANKI_COMPATIBILITY_NOTES.md` and the
  source registry in the same change when adding or changing an Anki-facing capability.

## Required verification

Run at least:

```bash
npm run quality
```

A change to a screen in the eight daily flows (first run, study, undo, add, search, deck
options, import, export) also runs the screen tests: `npm run build:web && npm run test:e2e`
(`e2e/`, `docs/E2E_TESTS.md`). CI runs them on every push.

For release-impacting UI, package import, notifications, purchases, or native configuration,
also follow the targeted iPhone and iPad smoke tests in `docs/IOS_RELEASE_CHECKLIST.md`.

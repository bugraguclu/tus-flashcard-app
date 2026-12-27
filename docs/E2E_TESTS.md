# Screen tests (e2e)

`npm run test:e2e` drives the finished web export in Chromium at iPhone size, Turkish locale and
Reduce Motion, one fresh installation per test. Unit tests (`npm test`) prove the logic; these
prove that the screens a learner uses every day still reach it.

## Run

```bash
npm run build:web
```

```bash
npm run test:e2e
```

`e2e/server.mjs` serves `dist/` (or `E2E_DIST`) on port 4391 (`E2E_PORT`) the way the hosting
does. The first run on a machine needs the browser once: `npx playwright install --only-shell chromium`.
CI runs them after the web build (`.github/workflows/ci.yml`); the 60 take about 45 s, the
browser install about 30 s. Failure screenshots and traces land in `outputs/e2e-results/`
(gitignored): `npx playwright show-trace <trace.zip>`.

The account tests need a second export, about 30 s; without it a local run leaves them out (CI
does not):

```bash
npm run build:e2e-account
```

It goes to `outputs/e2e-account-dist/` with a Metro cache of its own, because Metro keeps
`EXPO_PUBLIC_*` values in the cache and would hand this address to the next ordinary build.
Playwright then starts the real account server (`server/account/main.ts`) on port 4491 with its
databases in a temporary folder, and serves the export on 4492. The published page may only call
its own origin or an HTTPS server, so `e2e/server.mjs` passes `/v1/…` on instead of the policy
being loosened for the tests.

Two checkouts can test at once: give one of them other ports, for the build and the run alike,
with `E2E_ACCOUNT_PORT=4592` (the account server takes the port below it) and `E2E_PORT=4427`.

## The nine daily flows (`e2e/flows.spec.ts`)

1. First run: Skip opens the deck list with the sample decks, and a reload does not bring the
   welcome back.
2. Study: a graded card leaves the queue and is still answered after a reload.
3. Undo: the last answer comes back as a new card.
4. Add a card: text typed key by key stays in order, and the saved note appears in its deck
   and in a Kartlarım search.
5. Search: Kartlarım narrows to the matching card; clearing brings every card back.
6. Deck options: a saved daily limit survives a reload.
7. Import: an Anki package (`test/fixtures/anki-26.09-roundtrip-legacy.apkg`) brings 11 notes,
   17 cards and 9 review-log entries.
8. Export: a deck leaves as a `.apkg` with a collection and media map, and a second installation
   imports it.
9. Finished deck: after the last card of a deck, "Bugünlük bitti" offers the next deck that still
   has cards, and one tap studies it in place.

## The other files

- `reviewer.spec.ts`: suspend, bury, flag, mark, delete, card info, Tekrar's learning card, and
  burying straight after a grade.
- `decks.spec.ts`: create, rename, delete, filtered decks, custom study, empty cards.
- `browser.spec.ts`: suspending, moving, deleting and editing notes in Kartlarım.
- `content.spec.ts`: five-option questions graded by the app, note types, replacing the collection
  with a `.colpkg`, reset, keyboard study, find and replace.
- `data.spec.ts`: backup and restore, database check, CSV import, Statistics.
- `settings.spec.ts`: theme, language, settings search, hidden counts, Kart Planı applied and undone,
  and an unknown address.
- `stopwatch.spec.ts`: Kronometre with a break, across a reload, past sessions, daily goal, study
  plans. The page's clock is Playwright's, so 45 minutes pass at once.
- `robustness.spec.ts`: a card that is gone, a link to a deleted deck, a damaged package, the answer
  of a long card scrolled into view, a new study day on a screen left open, and the 320 pt iPhone
  (dock captions, a note type's field buttons, and no cut or broken label at the largest text size),
  impatient taps on create and save buttons, a photo renamed to `.txt`, and searches that would freeze
  the app.
- `recovery.spec.ts`: a damaged collection in the browser, replaced by a backup after a confirmation
  and kept as it was when the chosen file is no backup.
- `account.spec.ts`: a refused and an accepted sign-in, and sync between two browsers.
- `account-media.spec.ts`: pictures between two browsers (two files of one name, a lost upload) and
  a note over the size limit that is named while the rest syncs.

## Writing a question (`e2e/editor.spec.ts`)

Fifteen tests for what only a real browser does: a picture pasted right before saving, several
photos picked at once, Word's text with a
picture of itself, pictures written into pasted HTML, a dropped file, resizing and removing a tapped
picture with undo, a callout, a table and a link around selected text, the Insert tab's
attachment button, a whole question spread over its fields, the caret after a refused save, a note
that survives a reload, and stray letters that must not leave the screen.

Every test also fails on any uncaught error in the page (`e2e/helpers.ts`).

## Running them in another checkout or browser

A server already listening on port 4391 is reused, even one another worktree started on its own
export. Pass a free port: `E2E_PORT=4481 npm run test:e2e`. Playwright's WebKit is no judge of two
things: its throw-away profiles cannot store a Blob in IndexedDB (use a persistent context), and
headless it undoes several edits in one step where iOS undoes one.

## Writing one

- Find controls by what VoiceOver reads (`getByLabel`, `getByRole`) or visible text; the app has
  no test ids. Stacked screens stay in the DOM on web, so wrap lookups in `visible()`.
- A grade tapped within a second of Show Answer is ignored on purpose (double-tap guard): use
  `revealAndGrade`.
- Deleting something opens a second dialog that offers Geri al: close it with Bitti (`deleteDeck`),
  since its last button is the undo.
- The web collection reaches IndexedDB 250 ms after a write. Call `settle(page)` before a reload.
- The editor's fields are same-origin iframes (`iframe[title="Ön yaz…"]`, `#editor`).

## App bugs found by these tests

Card info dated every sample card 11.01.1970: a card's id is read as the time it was added, and the
sample cards have fixed ids. They now show no date (`cardCreatedAt` in `lib/cardInfo.ts`).

Typing into an editor field key by key at machine speed (about 1 in 2 runs under load, 1 in 16
even at 30 ms a key) moved the caret to the start of the field mid-word, so the saved front read
`reKalsitonini salgılayan hüc`. Each keystroke reaches the screen as an edit; a render could still
carry an earlier one, and `components/RichTextEditor.tsx` took it for a value set from outside and
wrote it over the field with `__tusEditorSetHtml`, which resets the caret. The field now keeps
the edits the screen has not confirmed and ignores one of them coming back late
(`lib/richTextEditorTypingEcho.test.ts`). Flow 4 types key by key and checks each field's text
to keep it fixed.

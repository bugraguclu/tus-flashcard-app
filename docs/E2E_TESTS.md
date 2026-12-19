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
CI runs them after the web build (`.github/workflows/ci.yml`); the nine take about 8 s, the
browser install about 30 s. Failure screenshots and traces land in `outputs/e2e-results/`
(gitignored): `npx playwright show-trace <trace.zip>`.

## The nine flows (`e2e/flows.spec.ts`)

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

Every test also fails on any uncaught error in the page (`e2e/helpers.ts`).

## Writing one

- Find controls by what VoiceOver reads (`getByLabel`, `getByRole`) or visible text; the app has
  no test ids. Stacked screens stay in the DOM on web, so wrap lookups in `visible()`.
- A grade tapped within a second of Show Answer is ignored on purpose (double-tap guard): use
  `revealAndGrade`.
- The web collection reaches IndexedDB 250 ms after a write. Call `settle(page)` before a reload.
- The editor's fields are same-origin iframes (`iframe[title="Ön yaz…"]`, `#editor`).

## App bug found by these tests

Typing into an editor field key by key at machine speed (about 1 in 2 runs under load, 1 in 16
even at 30 ms a key) moved the caret to the start of the field mid-word, so the saved front read
`reKalsitonini salgılayan hüc`. Each keystroke reaches the screen as an edit; a render could still
carry an earlier one, and `components/RichTextEditor.tsx` took it for a value set from outside and
wrote it over the field with `__tusEditorSetHtml`, which resets the caret. The field now keeps
the edits the screen has not confirmed and ignores one of them coming back late
(`lib/richTextEditorTypingEcho.test.ts`). Flow 4 types key by key and checks each field's text
to keep it fixed.

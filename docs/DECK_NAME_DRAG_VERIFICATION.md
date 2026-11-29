# Deck row movement verification

Date: 2026-11-29.

Deck movement is a local, default-off preference (`deckMovementEnabled`). Holding a
personal deck's name/count area for 450 ms uses the existing move/reorder flow after
opting in. Before opt-in it shows “Destelerini taşıma kapalı”; “Ayara git” pushes
`/settings/general?setting=deckMovementEnabled` to the switch. Catalog holds show a
short immovable notice regardless of purchase or opt-in. The handle and the menu
share this gate. The menu's searchable destination picker also offers Top level.
The app still writes through `moveDeckUnder` / `reorderDeckRelative` / `renameDeck`.

## Automated verification

- `npm run quality`, Node 24: passed; 372 passing test files / 3955 passing tests,
  2 skipped files / 5 skipped tests, TypeScript and iOS/source registry validation.
- `lib/deckMovementSafety.test.ts`: real SQLite covers trial/full/legacy-full
  catalog locks, a legacy personal ancestor containing catalog descendants, no
  target-parent creation on refusal, immutable catalog sibling metadata and
  ordering, subtree nesting/promotion/cycles and the settings round trip.
- `lib/deckMovementUi.test.ts`: locked notice takes precedence over opt-in,
  exact Settings push, safe picker parents, repository-backed move/promotion.
- `lib/deckNameButton.test.ts`: short tap, hold, movement beyond the initial
  target, final drop position, stationary release, pre-hold scroll, termination,
  re-render/unmount, keyboard/accessibility activation and blocked-hold release.
- `lib/demoDeckMovement.test.ts`: the tablet demo's catalog locks, cycles,
  nesting/promotion/reordering and picker hierarchy/order projection.
- App web export: passed (`/tmp/tus-deck-moving-web-final`).
- Website `npm run build`: passed, Astro check and 34 pages. Website changes are
  confined to `src/components/demo/*` and `src/scripts/demoDeck*.ts`.
- `npm run verify:sources`: 196/196 registry URLs passed HTTP/content/fragment
  checks. `node scripts/verify-app-store-pages.mjs`: public legal pages passed.
- iPhone 17 Pro / iOS 26.4 native build: succeeded with 0 errors and 0 warnings;
  installed and launched. A simulator screenshot confirms the real deck list
  opens, with the catalog row and native safe areas.

## Observed app web flow

In Chrome against the exported app, create Deneme A, hold its name for 650 ms with
movement off, confirm the exact warning and that study did not open on release.
Choose Ayara git: the URL is the direct setting route and the movement switch is
visible at the top. Enable and Save, then browser Back returns to the deck list.
A stationary enabled hold does not open study. Create Deneme B; drag A's existing
handle onto B, then open A's menu: its title is Deneme B › Deneme A. Choose Desteyi
taşı and Ana seviye: A returns to the root. This live run preceded the final
extension of the hold area to include counts; the final app bundle also builds.

## Remaining live verification

The computer-use runtime stopped initializing after the workspace permission
profile changed: the configured writable repository root is a symbolic link.
The native Simulator app is also unavailable to the app-control API in this
execution environment. Therefore the iPhone long-press/warning/Settings gesture
flow, native back swipe, VoiceOver/large-text/Reduce Motion smoke, and the tablet
demo's final pointer flow are **not claimed as passed**. A fresh native build and
a screenshot do not establish those gesture results. Run the Deck name drag row
in `IOS_RELEASE_CHECKLIST.md` once native/browser control is available.

An earlier simulator binary lacked RNGoogleSignin; rebuilding resolved startup.
Two overlapping full-suite runs during the native build were stopped after scale
tests exceeded their ordinary time limit. The final serial Node 24 quality run
above passed with the normal time limits, without weakening tests.

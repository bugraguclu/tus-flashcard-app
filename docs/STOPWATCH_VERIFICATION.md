# Kronometre verification — 24–25 November 2026

Reference: the owner's installed TUSBuddy 11.7.0 on macOS. Only public UI behavior was
observed; no implementation was read or translated. Canonical source:
`tusbuddy-stopwatch-observed-11-7` in `anki-reference-sources.json`.

## Observed behavior

- Start offers Serbest, Sabit Süreli and Oturumlu, subject and study type.
- Study lengths run from 15 to 150 minutes in five-minute steps. Break choices are 1, 3,
  5 minutes and then five-minute steps through 150. The initial fixed program is 60/15.
- An early break preserves the current planned study block's remaining active time.
  Completed ordered study blocks are marked as elapsed study reaches their boundary;
  the phase does not have to be changed to mark the next study block.
- A live ordered program can be extended and its remaining lengths edited. Completed
  blocks show their duration and progress. Adding a gap retains the selected break length.
- Timer and new manual sessions need five minutes. New manual sessions must have started
  within the last 24 hours. Existing measured times are preserved by a note-only edit.
- Break reminders recur one, three and five minutes past the planned end.

The reference's temporary timer/manual-test data was removed. Its original 60-minute study /
15-minute break selection was restored, and it was left idle with no test session saved.

## Deterministic coverage

- `lib/stopwatch.test.ts`: study/break totals, clock changes, note limits, manual validation,
  overlap boundaries, display and reminder arithmetic.
- `lib/stopwatchProgram.test.ts`: the three modes, bounds and short-break steps, early pauses,
  automatic ordered-block progress, relaunch serialization and remembered gap length.
- `lib/stopwatchStore.test.ts`: real SQLite; atomic start/finish, exact five-minute boundary,
  read/write failures, failed clear rollback and repeated Finish without duplicate rows.
- `lib/useStopwatch.test.ts`: real SQLite and the React hook; queued rapid actions, stale
  callbacks, foreground reload, delayed durable commit, quota failure/retry and read-only tabs.
- `lib/stopwatchWrites.test.ts`: failed manual insertion, edit and deletion roll back without
  losing the original row, id, source or fields.
- `lib/manualSession.test.ts`: overlap on whole minutes and the free time a new entry opens on.
- `lib/stopwatchBlockStatus.test.ts`: the time left, overrun and program end shown under the clock.
- `lib/stopwatchInAppSignal.test.ts`: which reminders the screen shows itself, and when starting a
  timed program asks for permission.
- `lib/stopwatchForms.render.test.ts`: failed overlap lookup blocks saving, a pending Save
  cannot run twice or dismiss the form, and older measured recordings remain editable.
- `lib/studyNotifications.native.test.ts` and `lib/stopwatchAlerts.render.test.ts`: quiet
  provisional delivery remains limited, an explicit tap requests alert permission, permission
  denial offers Settings, and startup never adds an out-of-context prompt.
- `lib/stopwatchNotifications.test.ts`: native schedule payload and route, chosen block
  duration, remaining time after an early pause, overrun dates, cancellation and permission.

## Browser regression

Chrome, isolated profile, Turkish, 390 × 844:

1. Continue without an account; open Kronometre and the start form.
2. Reach the 15-minute study bound, select Oturumlu, add a second block and start.
3. Advance six minutes, pause, advance two break minutes, enter a note and resume.
4. Add a third live block; reload immediately and verify program and note survive.
5. Advance ten more study minutes: the first block has 100% accessible progress, its editor
   is replaced by its completed duration, and the second block has started.
6. Finish, then reload immediately. Exactly one session shows 16 minutes study, two minutes
   break, one break and the note. No uncaught browser errors.

Result: PASS. Evidence is in `output/stopwatch-verification-2026-11-25/`:
`web-e2e.log`, `web-saved-session.png` and `web-program-progress.png`.
The test waits for the deferred session snapshot before inspecting saved content.

## Native iPhone screen regression

Release 1.0.0 (2), iPhone 17 Pro simulator, iOS 26.5; a real XCTest UI runner:

1. Open the stopwatch from the deck list and select Oturumlu.
2. Build five study blocks, scrolling the start sheet to its Start button.
3. Start, open the note control, type with the native keyboard and save the note.
4. Pause, resume, terminate the app and launch it again. The same stopwatch continues.
5. Finish the short test and confirm Delete. The stopwatch returns to idle.

Result: PASS (41.131 seconds). The test exposed and fixed a native-only layout defect:
centering the note button against the entire growing program placed it below the screen;
it now stays beside the metadata and uses the shared 44-point IconButton.
The source, XCTest output and screenshot attachment are retained beside the browser evidence.

## Native notification permission regression

The first clean-device run exposed a real permission defect: provisional authorization was
shown as full alert permission when iOS reported `allowsAlert: true`. The app now retains a
limited/quiet state and offers an explicit permission action plus Settings. That action waits
for the system prompt before rearming reminders. The regression failed before the fix and
passes with it. Startup still does not prompt for full access.

Source: [Apple notification authorization](https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications)
(registry `apple-notification-authorization`).

## Native background notification regression

Release build, a fresh iPhone 17 Pro simulator on iOS 26.5, without injected notifications:

1. Open the reminder panel and request full notification permission; accept the iOS prompt.
2. Select Sabit Süreli and step the break through 15, 10, 5, 3 and 1 minute.
3. Start, pause and send the app to the background with the Home button.
4. Wait for iOS to show “Mola süren bitti, çalışma zamanı”.
5. Tap the actual notification. The app returns to the running stopwatch's break.
6. Finish and delete only this short test; the screen returns to idle.

Result: PASS (89.032 seconds). `iphone-notification-smoke.log`, the XCTest source and
`notification-attachments/` retain the evidence. The disposable simulator was removed after
the test; no existing simulator data was erased. Physical lock-screen delivery remains unverified; the owner waived that check for this task
as recorded below.

## Physical iPhone test — skipped at owner request

The paired iPhone 13 reports iOS 26.6.2 and Developer Mode enabled. A current Release device
build has been prepared with the existing development team. This Personal Team profile does
not support remote APNs, so the **local test build only** uses a temporary entitlement file
without `aps-environment`; `NSFileProtectionComplete` is retained. Repository entitlements
were not changed.

The development build was installed successfully on the paired phone, retaining its
collection. Earlier attempts were blocked by its screen lock and then unavailable connectivity.
On 2026-11-25 the owner explicitly requested skipping the iPhone 13 test. This physical-device
check is therefore excluded from completion of this task, rather than recorded as passed.
Physical foreground/lock/background notification delivery remains unverified; the passing
simulator and deterministic results above cover their stated environments only.

## Verification commands

- `npm run quality`: PASS — 3,928 tests passed; five intentionally skipped. TypeScript, the source registry and iOS configuration checks passed.
- `npm run build:web`: PASS — final production export, including the permission fix.
- Native Release build and the five-block keyboard/relaunch XCTest: passed as recorded above.

Anki card-time integration and the collection's study-day rollover remain TusAnkim product
rules. This record establishes the listed stopwatch flows, not complete Anki compatibility or
all OS integrations offered by another application.

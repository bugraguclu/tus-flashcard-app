# Study Calendar day and range selection

24 November 2026. This is a local study-history presentation change; scheduling, stored sessions,
review history and Anki interchange semantics are unchanged.

## Automated verification

- `npm run quality`: TypeScript, 361 test files / 3,882 tests passed, iOS configuration and source
  registry verified (two test files / five tests intentionally skipped).
- `lib/studyCalendarScreen.test.ts`: seven rendered-screen tests exercise recorded sessions and
  plans together, no-selection month, day selection/toggle, an empty selected day, Statistics day
  deep links, period paging, mode changes, cancelled drafts, inclusive range endpoints and a
  single-day range.
- `lib/dateRangeCalendar.test.ts`: seven rendered-picker tests cover draft-only changes, Apply,
  same-day/reversed endpoints, endpoint editing, Today, month/year choices and period navigation.
- `lib/studyCalendarView.test.ts`: three date-scope tests cover year boundaries, leap days,
  single-day periods and exclusion of neighbouring-month cells.
- `lib/designSystem.test.ts`: shared controls, theme colours and icon rules pass.
- `npm run build:web`: production export passed.

## Browser smoke

Playwright Chromium in an isolated local profile, Turkish locale, 24 November 2026:

- At 390 × 844, the date heading opens the range calendar as a bottom sheet with its grabber.
- Choosing 10 November disables Apply until an end is chosen. Choosing 20 November then Apply
  shows the inclusive 10–20 November period in place.
- Selecting 12 November shows the empty-day message. Selecting it again restores the whole
  period and its range message. Deterministic screen tests separately verify populated data.
- At 1440 × 960 the same picker is a centred dialog with its close button. Month and year grids
  open; Escape dismisses the draft and retains the applied range.
- Widths 320, 390, 540 and 1440 have no horizontal page overflow.
- Phone sheet, phone range strip and wide dialog screenshots were inspected. No browser runtime
  errors occurred.

## Native smoke still required

The browser checks do not verify UIKit gestures or VoiceOver. On the smallest supported iPhone,
run the Study Calendar row in `IOS_RELEASE_CHECKLIST.md`, including sheet pull-down/backdrop,
Light/Dark, larger text and VoiceOver. Record device, iOS version and build when performed.

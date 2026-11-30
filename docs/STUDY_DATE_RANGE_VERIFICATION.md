# Study form date range verification — 2026-11-30

The Simple Plan, Detailed Plan and Clear Sessions forms use the Study Calendar's shared
`DateRangeCalendar`. Each date row opens the corresponding endpoint and month. Apply transfers
both calendar days to the form together; closing discards the calendar draft. Simple Plan keeps
one native modal and returns to its form when the calendar closes. `AppSheet.pageKey` resets the
pull-down state when changing between these surfaces.

## Automated checks

- `npm run quality`: 373 test files passed, 2 skipped; 3,959 tests passed, 5 skipped.
- Focused coverage: `studyDateRangeFields.test.ts`, `dateRangeCalendar.test.ts` and
  `modalHandoffSurfaces.test.ts` cover cancellation, endpoint entry, cross-year day conversion,
  atomic form updates and returning from a completed pull-down without leaving the modal hidden.
- `npm run build:web`: production bundle exported successfully.

Browser captures and results are in `output/date-range-2026-11-30/`. Browser tests use isolated
collections and do not save or delete study sessions. The local development account server's
unrelated `/v1/session` CORS failures are excluded from the WebKit page-error assertion.

## Native check still required

On a physical iPhone, open both plan forms and Clear Sessions. Select across a month boundary,
apply, reopen either endpoint, change a date and dismiss by the grabber, pull-down and backdrop.
The previous dates must remain. In Simple Plan the form must return with its other fields intact
and remain dismissible. Repeat with VoiceOver, larger text and Reduce Motion. Browser phone
widths and deterministic animation tests do not establish native gesture or VoiceOver behavior.

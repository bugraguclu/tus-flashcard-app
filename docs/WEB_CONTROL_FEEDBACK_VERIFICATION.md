# Web control feedback verification

Verified 2026-11-25. The reported calendar rectangle was the mouse hover tint on the full
transparent day target; the purple rounded border was the selected day, not a keyboard ring.

The shared `focusFaceProps` marker places hover tint and keyboard rings on the visible day box,
standalone checkbox and floating-button face. The full target still receives presses. A passive
checkbox inside `CheckRow` deliberately has no marker, so its complete row keeps feedback.
Chips round the appropriate outer corners of the body and optional remove action. `AppSwitch`
rounds its web input and removes React Native Web's separate thumb focus halo.

## Browser evidence

The saved browser check is
[`verify.cjs`](../output/focus-before-after-2026-11-25/verify.cjs). It exercises the actual routed
app in a fresh, isolated browser profile, including one disposable note to open Reset Card's
standalone switches; it never submits Reset. The temporary baseline copy retained the owner's
existing calendar/theme work and removed only this task's control feedback changes. The main
working tree was never reverted for the baseline capture.

- Chromium: 1440-point dark, 390-point dark, 390-point light.
- WebKit: 1440-point dark, 390-point light.
- All 30 scenario groups passed, with geometry and computed-style assertions plus interaction
  checks. See [results](../output/focus-before-after-2026-11-25/after-verification.json).
- Calendar hover stays on the day face; keyboard mode draws one ring there. Clicking the wide
  margin still selects and deselects the day locally, and a pointer click clears the keyboard ring.
- Statistics' week strip uses the same feedback face.
- The tag picker's standalone checkbox retains its 44-point target around its 22-point face;
  hover and focus affect the face.
- Theme filter chips retain rounded hover and focus corners.
- Passive `SwitchRow` retains one Tab stop on the complete row. Standalone Reset Card switches
  have pill feedback, no extra thumb halo after a pointer click, and still toggle with Space.

A real Tab event enables keyboard mode before each focus screenshot. The helper restores focus
programmatically if WebKit's platform reverse-Tab policy skips a custom control, isolating
feedback geometry from that browser preference. This is a visual/activation check, not a claim
of exhaustive Safari keyboard or VoiceOver coverage.

[Before/after gallery](../output/focus-before-after-2026-11-25/index.html) ·
[Comparison image](../output/focus-before-after-2026-11-25/comparison.png).
The gallery uses real screenshots of the baseline and changed app, with identical viewports,
theme and isolated fixture data. Individual source screenshots remain alongside the gallery.

## Repository checks and scope

- `npm run quality`: passed; 368 test files passed, 2 skipped; 3,928 tests passed, 5 skipped;
  TypeScript, iOS configuration and the Anki source registry passed.
- `npm run build:web`: passed (production export).
- `git diff --check`: passed.

The initial sandboxed test run could not bind account-server test sockets (`listen EPERM`);
rerunning with localhost access passed the complete quality gate. The calendar screen test's
React Native mock now includes `Platform`, required by the shared platform-scoped helper.

This task changes web hover/focus geometry and the existing chip corner shapes. It does not
change scheduling, storage, native configuration or keyboard handlers. No physical-iPhone smoke
was run for these browser-only feedback changes; existing release/device gates remain in the
iOS release checklist. Listening with VoiceOver on macOS Safari remains the compatibility gate.

## Follow-up audit (2026-11-25)

The wider audit found and fixed four additional control families:

- SearchField's 20-point clear circle now carries the face marker inside its original 44×42
  target. Hover and keyboard rings follow the circle; Space clears the query in the same screen.
- PasswordField uses the kit's round 44-point IconButton for show/hide. Its value, secure-entry
  toggle and AutoFill configuration remain intact.
- The recorder's 48-point pause/resume/redo circle carries the face marker. Its caption remains
  clickable, Space activates the action, and the recording state machine is unchanged.
- The running stopwatch's message had an extra unnamed `tabindex=0` beside the named note
  button. It is now `tabindex=-1` and `aria-hidden`, matching the existing native hiding props;
  a pointer can still open the note from either place. The retained note button is painted above
  the decorative timeline node so its focus ring remains complete.

[Follow-up gallery](../output/focus-followup-2026-11-25/index.html) and
[comparison image](../output/focus-followup-2026-11-25/comparison.png) show real before/after
captures from the same local app and isolated test data. The stopwatch pair explicitly compares
the removed unnamed stop with the retained named action, rather than presenting them as the same
focus state.

[`verify.cjs`](../output/focus-followup-2026-11-25/verify.cjs) passed 10 scenario groups:
Chromium at 1000-point dark and 390-point light (search, password and recorder), and WebKit at
1000-point dark and 390-point light (search and password). Recording used Chromium's synthetic
microphone; no real microphone, recording save or account submission was used. A real Tab event
enabled keyboard-origin feedback; as in the earlier pass, the helper can restore focus after
WebKit skips a custom target, so this is geometry/activation coverage rather than an exhaustive
Safari Tab-policy test. See [results](../output/focus-followup-2026-11-25/after-verification.json).
The separate [stopwatch script](../output/focus-followup-2026-11-25/live-session-verify.cjs)
uses actual Tab traversal and pointer activation to verify the removed duplicate and retained
named control.

`npm run quality` passed again (3,928 tests passed; 5 skipped); `npm run build:web` and
`git diff --check` passed. The plain note-type field test now mocks the unused password accessory
button dependency, keeping its existing field-renaming assertions isolated from animation setup.
No physical-iPhone or VoiceOver listening pass was run; the existing native release gates remain.

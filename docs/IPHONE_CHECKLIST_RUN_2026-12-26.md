# iPhone checklist run, 26 December 2026

The rows of [IOS_RELEASE_CHECKLIST.md](IOS_RELEASE_CHECKLIST.md) that a simulator can answer, run on
a Release build of the simulator: iPhone, iOS 26.4, Turkish, light and dark. The collection was the
starter decks plus an imported package with history, media, a filtered subdeck and its own presets.

## Passed

| Area | What was done |
| --- | --- |
| First run | Fresh install, welcome page, deck list |
| Study | New, learning and review cards; grade, undo, card menu, Card info; background and back; left-edge back swipe; day change at 04:00 |
| Card content | MathJax with chemistry, an invalid formula and a formula wider than the card; a typed answer with a missing letter and its marks |
| Backups | A backup restored: the two notes added after it were gone |
| Reviewer controls | Swipes turned on in Controls; a swipe left opened the tools |
| Timebox | One minute passed on an unanswered card: the prompt waited for the grade; Bitir opened the deck list and a back swipe showed no second list |
| Import and export | A package with history, media and safety backup; a file opened while the app was closed, over the editor and over a sheet; the export share sheet |
| Decks | A deck dragged into another; a deck's menu; Custom Study; options edited and saved; FSRS evaluate and simulator |
| Filtered deck | Options of an imported filtered subdeck saved; rebuilt; studied |
| Kartlarım | Search, selection, bulk sheet closed by a pull, cards and notes views, preview, a note moved with the deck picker, duplicate search, flag filter, find and replace with its safety backup |
| Editor | A note with bold text; a drawing; an Image Occlusion note from picking the picture to saving, with photo access denied |
| Kronometre | Start, break, restart of the app while it runs, reminder delivered with the app closed and opened by a tap, save, short-session question, back swipe from mid-screen |
| Settings and Statistics | Search, a changed setting kept across a relaunch, back swipes, charts |
| Text size | Ten screens at the system's `accessibility-large` size |

## Found and fixed

- Image Occlusion could not be finished: its header lay under the status bar, where touches do not
  arrive, so Tamam did nothing.
- Choosing a picture asked for the whole photo library, and a refusal ended the task. The system
  picker needs no permission.
- A file, Shortcut or reminder did not open over some screens, or at launch.
- Enlarged text could lose its last line (`modules/deck-shortcuts/ios/TextLastLine.m`).
- The options of an imported filtered subdeck could not be saved.
- An imported easy day of 0.9 read "Yok" though the scheduler treats it as reduced.
- Kronometre's "Çalışma ekle" ran off the screen at large text sizes; chart labels were cut.
- VoiceOver said a choice's state in English, a deck's counts without their names, and a stepper's
  field without its number.

## Still needs a physical iPhone

Media inside the card's sandbox, camera and microphone, the App Store purchase flow, file protection
while locked, installed speech voices, iCloud files, running a Shortcut added from a deck, and
listening to VoiceOver itself (here only its texts were read).

Not run: leech notice, text-to-speech, a 200–400 MB package, startup failure screens, accounts and
sync.

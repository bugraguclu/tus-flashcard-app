---
id: editing
title: Adding and editing cards
summary: The Add note screen, fields, formatting, cloze deletions, images, audio, drawings, tags and saving.
order: 8
web_path: /en/help/adding-and-editing
app_help: help?article=editing
app_screens:
  - "Add note / Edit Card — app/editor.tsx"
  - "Formatting toolbar — components/editor/EditorFormattingToolbar.tsx"
  - "••• menu — components/editor/EditorOverflowMenu.tsx"
  - "Preview — components/editor/EditorPreviewModal.tsx"
  - "Add Attachment — components/MediaAttachButton.tsx"
  - "Record Audio — components/AudioRecordModal.tsx"
  - "Edit Photo — components/photo-editor/PhotoEditorModal.tsx"
  - "Drawing — components/drawing/DrawingPadModal.tsx"
  - "Tags — components/TagPickerModal.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Adding and editing cards

You write your cards on the **Add note** screen. You write a note, and the app makes one or more
cards from it depending on its note type (see [Key concepts](02-key-concepts.md#notes-and-cards)).
The same screen opens as **Edit Card** when you change an existing note.

<a id="open-editor"></a>
## Opening the screen
<!-- In the app: ••• menu › Help row (new, components/editor/EditorOverflowMenu.tsx after :111), the info sheet's "Learn more" link → this section -->

To add a new note:

- On the **Decks** tab, tap the **＋** button in the middle of the bottom bar › **Add note**.
- A deck's **•••** button › **Add note**: the note goes straight into that deck.
- In the **Card Browser**, tap **＋ New Note** (or **＋ New Card**).
- While studying, tap **⋮** at the top or **Tools** › **Add note**.

To edit an existing note, tap the pencil on its row in the **Card Browser**, or choose **⋮** ›
**Edit note** while studying.

The screen opens full screen; leave it with the back arrow at the top left. If you have unsaved
changes, you are asked **Discard Changes?**. An empty new note never asks.

You can go to another app in the middle of a note. If the iPhone closes TusAnkim meanwhile, the
unfinished note is kept, and it is back in its fields, with **Unfinished note restored**, the next
time you open **Add note**. An unfinished edit comes back when you open the same card, unless the
note has been changed elsewhere since; then the newer text stays.

<a id="note-type-and-deck"></a>
## Note type and deck

Two rows sit at the top of the screen:

- **Type:** On a new note this row is a two-part switch: **Multiple choice** for a five-option
  question, and the other type in use (**Basic** at first); one tap changes the question type. The
  chevron in the second part opens the other types, such as **Cloze**, under the switch.
  **Manage note types…** at the bottom of the list takes you to the
  [Note Types](09-note-types.md#note-types-list) screen. What you wrote under one type stays in its
  fields when you look at another and come back. A new note opens on the side chosen in
  **Settings › General › Editing › Question type for new cards** (**Classic card** or
  **Five-option**), which the first-run flow also asks about. On the classic side the app
  remembers the type you last used for each deck (such as **Basic** or **Cloze**).
- **Deck:** The deck the cards go to. Tapping it opens the deck tree; you can search, or tap **＋**
  to create a deck and select it at once. Filtered decks and TUS card pack decks are not listed.

Which deck does the screen start with? The deck whose menu you came from; otherwise, depending on
**Settings › General › Editing › Deck for new cards**, either the deck you are studying
(**Current deck**) or the deck named `Varsayılan` (**Default**).

You cannot change the type of an existing note here; see
[Changing the note type](09-note-types.md#change-note-type). If you change the deck while editing,
**only the card you opened** moves; the note's other cards stay in their decks.

<a id="fields"></a>
## Fields

You see one box per field of the note type: **Front** and **Back** for **Basic**. A box grows as you
type; a long field scrolls inside itself after a certain height. To scroll the page, drag over the
field names or the space between fields. The 📌 next to a field name is [pinning](#sticky-fields)
and the 📎 is [attachments](#images).

To save, you must fill in enough fields to make at least one card. Which field makes which card
depends on the type; for example, **Basic (optional reversed card)** only makes the reverse card if
you type something (such as `y`) in **Add Reverse**. Details:
[Built-in note types](09-note-types.md#stock-types).

A new note needs text in its first field. When a note cannot be saved because a field is missing, the
cursor goes to that field once you close the warning.

While you type, **Next** above the keyboard moves the caret to the next field and **Done** closes
the keyboard.

<a id="formatting"></a>
## Formatting

The toolbar at the bottom has three tabs:

- **Home:** **Undo** and **Redo**, bold, italic, underline, strikethrough, subscript and
  superscript, font and font size, colour, change case, clear formatting and alignment.
- **Styles:** Normal text, three heading levels, quote, code block, lists, indent and line spacing.
- **Insert:** [Picture or file](#images), table, link, callout, horizontal line, MathJax,
  **HTML source** and your own buttons.
  **＋** creates a button that wraps the selected text in HTML of your choice; ready-made presets and
  **Help** are in that window. Press and hold one of your buttons to edit or delete it.

With text selected, the link button turns it into a link, and a callout or a table takes it in.
Highlight and callout colours stay readable in the light and dark themes; **None** in the colour
window removes a highlight.

While the keyboard is up, **Done** appears to the right of the tabs, and the line you are typing stays
above the keyboard. On a card, only links that start
with `https://` open. **HTML source** opens the source of the field you last tapped; the source is
stored exactly as you write it. A ◈ sign in a field marks something the editor cannot show but keeps
(for example an imported script or SVG).

With a hardware keyboard, using Cmd (or Ctrl): B bold, I italic, U underline, Z undo, Shift+Z redo,
Shift+7 and Shift+8 lists, L/E/R/J alignment, Alt+1…3 headings. Shift+F3 changes case.

> **Formulas:** the MathJax button inserts `\( … \)` (inline) or `\[ … \]` (display). Cards draw the
> formulas offline with MathJax in the card's text colour; `\ce{…}` works for chemistry. A formula with
> an error shows its source. `[latex]` image formulas are not supported.
>
> **Different from Anki:** For an Image Occlusion note,
> choose the Image Occlusion type and draw masks over a picture; colours come from a short palette rather than a colour picker. Scripts (JavaScript), SVG, MathML and form elements in fields and templates are
> neither run nor shown on cards. Shortcuts follow word processors rather than Anki, and there is no
> cloze shortcut.

<a id="cloze"></a>
## Cloze deletions
<!-- In the app: ⓘ next to the Text field name on a cloze type (new, app/editor.tsx:1213-1234), the info sheet's "Learn more" link → this section -->

A cloze card hides part of a sentence and asks you to recall it.

1. Choose **Cloze** in the **Type:** row.
2. Write your sentence in the **Text** field and select the part to hide.
3. Tap **[…]** at the start of the **Home** tab. The selection becomes `{{c1::…}}`.
4. The next tap gives `c2`, then `c3`. Each number makes its own card. Press and hold the button to
   reuse the same number; deletions with the same number are hidden together on one card.

You can also type a deletion yourself: with `{{c1::atropine::anticholinergic}}` the question shows
the hint `[anticholinergic]` in place of the hidden part. The **Back Extra** field holds extra
information shown on the answer side. **[…]** appears only on cloze note types and only while the
toolbar is shown. If you save without any deletion, you are asked **No Cloze Deletion**; if you
confirm, the note is saved with one card.

<a id="multiple-choice"></a>
## Five-option questions (multiple choice)

A multiple-choice note makes one card with a question stem and options A–E, the way TUS asks.

1. Choose **Multiple choice** in the **Type** switch.
2. Write the stem in **Question** and the options in **A**–**E**. At least two options are needed;
   empty options are left off the card.
3. Pick the correct letter in the **Correct option** row.
4. The optional **Explanation** appears under the correct option on the answer side.

If you copied the question together with its options, paste it all into **Question**. When the option
fields are empty and the text has at least three options written as A), B), C)…, a **Fill in the
options** button appears above the toolbar. It puts each option in its own field, and the correct answer and
the explanation too if the text gives them. **Undo** brings the text back until you change a field.

If fewer than two options are written, no correct letter is chosen, or the letter chosen points to
an empty option, the app shows a warning and does not save the note.

While studying, tapping an option marks the correct one green and a wrong pick red. After **Show
Answer** the correct option and the explanation appear, and the card is graded with the answer
buttons like any other. With **Settings › New study screen › Grade multiple-choice cards
automatically** on, one **Continue** button replaces the four: the card counts as **Good** when the
first option picked is correct, and as **Again** when it is wrong or none was picked (see
[Settings](16-settings.md#new-study-screen)).

Multiple-choice and classic cards can be studied together in the same deck. The note type uses only
Anki template syntax, HTML and CSS, so exported decks show the same card in Anki.

<a id="images"></a>
## Images, video and files

The 📎 next to a field name opens **Add Attachment**. **Add picture or file** on the toolbar's
**Insert** tab opens the same sheet for the field you last tapped. The attachment goes where the cursor is in that
field; the keyboard stays down, so tap the field to carry on typing.

- **Choose Photo** / **Take Photo:** Choose Photo opens Photos without asking for permission
  and takes up to 10 photos at once, added in the order you tapped them. Then
  choose **Insert as is** (full resolution) or **Crop & edit** ([Editing a photo](#photo-editor)).
- **Draw on Blank Canvas:** opens a [drawing page](#drawing-page).
- **Record Audio** and **Attach Audio Clip:** see [Recording audio](#audio-recording).
- **Attach Video Clip:** on iPhone, choose from **Gallery** or **Files**.
- **Attach File:** the file is stored with the note and exported, but it cannot be opened from the
  card.

If the app asks for permission, use **Open Settings** to allow camera or microphone access in iPhone
Settings.

**Pasting:** you can paste an image from the clipboard into a field; it is saved as a JPEG, or as a
PNG when **Settings › General › Editing › Paste clipboard images as PNG** is on. If you save right
after pasting, saving waits until the image is in the field. Text copied from an app such as Word
arrives as text, not as a picture of it. In a browser on a computer you can also drop an image file on
a field. Images copied from a web page together with text are not downloaded and appear blank; save the
image and attach it instead. The app tells you when a picture could not be added.

**Changing a picture:** tap a picture in a field to frame it, then tap **•••** in its corner:

- **Width on the card:** **Small**, **Medium** and **Large** show it at about a third, a half and three
  quarters of the card's width; **Original** goes back to its own size.
- **Crop & edit:** opens it in the [photo editor](#photo-editor) and puts the result in the same place.
  Animated GIFs and SVG drawings do not have this row.
- **Remove picture:** takes it out of the field.

**Undo** takes back each of these in one step.

<a id="audio-recording"></a>
## Recording audio

1. Tap 📎 › **Record Audio** and press the microphone.
2. Speak; the timer shows the length.
3. Tap the stop button. The recording is added to the field right away.

There is no step to listen or re-record before it is added. If you do not like it, delete the player
from the field and record again. **Cancel** or a tap outside the window closes it without adding
anything. The speed button next to a player in a field is only for listening; it is not saved with
the note. How audio plays while you study: [Studying](05-studying.md#audio-and-tts).

<a id="photo-editor"></a>
## Editing a photo
<!-- In the app: ⓘ next to the Edit Photo title (new, components/photo-editor/PhotoEditorModal.tsx, header), the info sheet's "Learn more" link → this section -->

**Crop & edit** opens the photo in an editor laid out like the [drawing page](#drawing-page): the
top bar holds **Cancel**, ↶ and ↷ to undo and redo any step, the clock button that goes back to the
original photo, and **Add**; three tabs sit at the bottom. The photo opens on **Crop** and, while it
is not cropped, keeps its place and size from tab to tab.

- **Crop:** drag a corner or an edge of the frame to resize it, or drag inside it to move it; the
  part that is cut away is dimmed. Pick **Free**, **Original**, **Square**, **4:3**, **3:4**,
  **16:9** or **9:16** to lock the frame's shape. **Rotate Left** and **Rotate Right** turn the photo
  a quarter turn, **Mirror** flips it left to right, and **Reset** brings back the whole photo,
  upright.
- **Adjust:** **Filters** holds ready-made looks: **Original**, **Vivid**, **Document** (a
  photographed page turns white, its writing black), **Mono**, **Warm** and **Cool**.
  **Brightness**, **Contrast**, **Saturation** and **Warmth** each have a slider; tap the number
  beside it to set it back to 0, and a dot marks a slider that has been moved. Press and hold the
  photo to see it without the adjustments.
- **Draw:** the drawing page's **Pen**, **Highlighter**, **Eraser** and **Text**, with **Arrow**,
  **Rectangle**, **Ellipse** and **Cover** (a solid box that hides an area) under **More**. A label
  can be **Outlined**, a **Tag** on a coloured plate, or **Plain**. Tap a label to change it, drag it
  to move it, and remove it with the 🗑 on its corner.

The tabs can be used in any order and revisited: a crop can be widened again, and drawings move and
turn with the photo. Drawings outside the crop are left out of the added image. The clock button in
the top bar goes back to the original photo (this can be undone too). **Add** puts the photo in
the field: an unchanged photo is added as picked, at full resolution, and an edited one at most 2000
pixels on its long side. **Cancel** asks before discarding changes.

<a id="drawing-page"></a>
## Drawing on a blank page

📎 › **Draw on Blank Canvas** opens the drawing page straight away, on the paper your last drawing
used. Draw with a finger; the bar at the bottom has **Pen**, a see-through **Highlighter**, an
**Eraser** that rubs out what it passes over, **Text** and **More**. Below them sit the colours and
three sizes; each tool keeps its own colour and size. ↶ and ↷ above the page undo and redo, and 🗑
asks, then clears the page (that can be undone too).

With **Text** chosen, tap the page, type and tap **Add**. Drag a label to move it and tap it to
change it; the colours and sizes below restyle the selected label, and the 🗑 on its corner removes
it. **More** holds **Arrow**, **Rectangle**, **Ellipse**, **Cover** (a solid box that hides an area)
and **Add Picture** from the library. Drag on the page to draw a shape. A picture is moved by
dragging, resized with the three sizes below and removed with the 🗑 on its corner; the eraser leaves
pictures alone.

Tap the page line under the title (for example **Plain · White · Landscape**) to change the
**Paper** (Plain, Grid, Lined, Dotted), **Page colour** (White, Cream, Dark) and **Shape**
(Landscape, Square, Portrait). The drawing stays on the page; a new shape fits it in without
stretching. Your choice is remembered for the next drawing. **Add** puts the drawing in the field as
a PNG; an empty page cannot be added. **Cancel** asks before throwing a drawing away. To crop or
turn a photo, add it with **Choose Photo** and pick **Crop & edit**.

<a id="tags"></a>
## Tags

Tap the **Tags:** row. Tick tags in the list, filter them with the search box, or tap **＋** to type
new ones; separate several tags with spaces. Use `::` for a sub-tag: `pharmacology::antibiotics`
appears as **pharmacology › antibiotics**. The tag `marked` stars (marks) the note. **Confirm**
applies your choice to the note; tags are stored when the note is saved and carry over to the next
note you write after saving.

<a id="sticky-fields"></a>
## Pinned fields

If you write a run of similar notes (for example a field where you always name the same source), tap
the 📌 next to the field. A pinned field is not cleared after saving, and it comes back with its last
value even after you restart the app; images and audio in it are kept too. Pinning only works when
adding notes and is stored for that field of the note type, so it applies to every new note of that
type. On the editing screen the 📌 is dimmed and disabled.

<a id="duplicates"></a>
## Duplicate note warning

If the first field matches the first field of another note of the same type, **Duplicate first field
found** appears under the field together with that note's deck. The warning does not stop you from
saving. To find the existing note, search for the text in the [Card Browser](10-browser-and-search.md).

<a id="preview"></a>
## Preview

The eye button at the top shows the note as it will look on a card. Switch between **Question** and
**Answer**. The preview shows only the note's first card (not the reverse card or a `c2` deletion)
and has no type-in box.

<a id="save-and-undo"></a>
## Saving and undo

Tap the check mark at the top right. Once a new note is saved, the screen stays open for the next
one: pinned fields, deck, type and tags are kept, the other fields are cleared and the
cursor goes back to the first field. **Note added · N cards** shows briefly at the top; there is no
window to dismiss. When you are done, leave with **‹** at the top left. After you have added at
least one note, tapping the check mark on the empty form closes the screen as well.

When you edit a note and save it, the change applies to all of its cards and the screen goes back to
where you opened it, without a further message. If a field you filled in now needs a new card, the card is added; cards whose fields became empty are not
deleted. Remove them with **Decks › ••• › Empty Cards**
(see [Backups and maintenance](15-backups-and-maintenance.md#empty-cards)).

While typing, **Undo** and **Redo** undo changes in the field. A saved note cannot be undone; but
after **Delete note**, **Undo** in the window that follows brings the note and its cards back. That
window is the only chance; once you tap **Done**, it cannot be undone.

<a id="editor-menu"></a>
## The ••• menu

- **Clear fields:** empties every field, pinned ones included. It cannot be undone.
- **Delete note:** shown only while editing; deletes the note and every card made from it. Review
  history is kept.
- **Editor text size:** only the size of text on this screen; it does not change how cards look. Some
  imported note types use their own field size.
- **Capitalize sentences**, **Show toolbar**, **Scroll toolbar:** preferences saved at once. Hiding
  the toolbar also hides **[…]** and **Undo**. With scrolling off, the toolbar wraps onto several
  rows.

<a id="catalog-notes"></a>
## Notes from the TUS card pack

You cannot move notes of the TUS card pack to another deck, change their type or delete them. If the
pack is not fully installed, only their tags can be changed; the fields are read-only. Details:
[TUS card pack](17-tus-card-pack.md#editing).

## Related topics

- [Note types and card templates](09-note-types.md)
- [Card Browser and search](10-browser-and-search.md)
- [Studying](05-studying.md)
- [Key concepts](02-key-concepts.md)

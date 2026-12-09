---
id: quick-start
title: Quick start
summary: From first launch to your first study session: install the card pack, add decks and cards, bring in Anki decks, study.
order: 3
web_path: /en/help/quick-start
app_help: help?article=quick-start
app_screens:
  - "Decks tab (first launch) — app/(tabs)/decks.tsx"
  - "First-run card — components/decks/DeckListWelcome.tsx"
verified_against: local d6b3cf3 (2026-11-27; content audit, docs/claims/start-help-claims.md)
---

# Quick start

This page gives example steps to start studying; completion time depends on the device and the
operations you choose. For details, follow the link at
the end of each step.

<a id="first-screen"></a>
## 1. The first screen: Decks

On first launch the app opens on a plain **Welcome** page. Under the app's mark and one sentence on
what it does are the three ways to get cards: **Ready-made TUS cards**,
**Write my own card** and **Bring a deck from Anki**. The one you pick opens over Decks; **Skip for
now** at the bottom goes straight to
Decks. The page is shown once.

From then on the app opens on the **Decks** screen. Before your first card you see:

- **TUS Kartları** — the ready-made pack, with a lock icon and the line "9,575 cards · 12 courses ·
  106 subdecks". It is not on your device yet; tapping it opens its introduction screen.
- **Varsayılan** — an empty deck (its name means "Default"). Cards you add without choosing another
  deck go here. Once you have other decks it is hidden while empty and comes back as
  soon as a card goes into it.

A bar floating at the bottom of the screen holds the **Card Browser**, **Stopwatch**, **Stats** and **Settings**
buttons, with the raised **＋ Add** button in its middle for adding a new deck or card; at the top right is the
**⋮** (More options) menu. While you scroll down a long list the bar moves out of the way; scroll up a little
and it comes back.

<a id="get-cards"></a>
## 2. Get some cards

You can use any or all of these three ways.

<a id="install-tus-pack"></a>
### Install the ready-made TUS pack

1. In the deck list, tap the **TUS Kartları** row.
2. Look through what the pack contains and tap the main button. The pack comes with the
   Çalışma Kartları plan (a one-off 2,000 TL); the button shows the price and **Buy**.
3. Wait for installation; time depends on the device and, on web, downloading conditions. After
   closing the success message, you see 11 basic/clinical areas and **Deneme ve Soru**, with subdecks.

The **Add ready-made TUS cards** button on the **This Deck is Empty** screen, which
appears when you open an empty deck, installs the pack too; once it is done the study screen opens
straight on **TUS Kartları**.

The package shipped with the iPhone app can be installed locally; web may need internet to
download it. See [TUS card pack](17-tus-card-pack.md).

<a id="create-own-cards"></a>
### Write your own cards

1. Create a deck with **＋ › Create deck**, for example `Pharmacology`. For a subdeck, type the
   name as `Pharmacology::Antibiotics`.
2. Open the editor with **＋ › Add note**. Choose the note type (for example **Basic**) in the
   **Type:** row at the top and the deck in the **Deck:** row.
3. Type the question in the **Front** field and the answer in the **Back** field. For a
   five-option question, choose **Multiple choice** in the **Type** switch and type the stem,
   options A–E and the correct option. See
   [Five-option questions](08-adding-and-editing.md#multiple-choice).
4. Use the save button at the top right. With **Basic**, this example shows **Note added · 1 card**;
   unpinned fields clear. Card count depends on the note type and fields. Leave with the back
   button; after adding at least one note, saving the empty form also finishes adding.

See [Adding and editing cards](08-adding-and-editing.md).

<a id="bring-anki-decks"></a>
### Bring in your Anki deck

1. Move the `.apkg` file you exported from Anki to your iPhone (AirDrop, iCloud Drive, Files).
2. In the **Files** app, tap the file and choose TusAnkim from the share menu. Or, in TusAnkim,
   go to **⋮ › Import › Choose File**.
3. Check the options and tap **Import**.

If you want to move your whole Anki collection, read
[Using TusAnkim with Anki](19-using-with-anki.md#move-whole-collection) first: a collection
replacement replaces the existing cards. Check options and the affected scope; the app requires
a safety backup and explicit confirmation before replacing the collection.

<a id="first-study"></a>
## 3. Study

1. In the deck list, tap a deck's **name**. The study screen opens with that deck and its
   subdecks.
2. Read the question and answer it in your head.
3. Tap **Show Answer**.
4. Depending on how well you remembered, tap **Again**, **Hard**, **Good** or **Easy**.
   If you tapped by mistake, you can undo your last answer.
5. Completing the current queue shows the finished screen; waiting learning cards or a daily
   review limit can produce a different wait/limit screen. Return with **Back to Decks**.

For what the buttons mean, see [Key concepts](02-key-concepts.md#answer-buttons); for all the
tools on the screen, see [Studying](05-studying.md).

> **Different from Anki:** Tapping a deck's name starts studying straight away. To see the deck's
> summary, choose **Overview** from the row's **•••** menu.

<a id="daily-habit"></a>
## 4. A little every day

- You can try short daily study blocks; this is not a universal best-schedule claim. Unfinished
  due reviews keep waiting on later days.
- There is no daily limit for new cards; you decide how many new cards to open. New cards can
  add future review load, so choose your pace accordingly.
- For a daily reminder, enable **Settings › Notifications**, grant permission and choose the
  **Reminder time**. Platform support, the due-card threshold and system conditions affect
  notification delivery; delivery every day is not guaranteed.
  See [Settings](16-settings.md#notifications).
- You can follow your progress on the **Stats** screen and your study time with the
  **Stopwatch**. See [Statistics](12-statistics.md) and
  [Stopwatch and study calendar](13-stopwatch-and-calendar.md).

<a id="protect-your-data"></a>
## 5. Protect your data

With automatic backups enabled, changes are backed up locally at the configured interval and an
eligible study window. Keep a backup outside the device against device loss. **⋮ › Export** also
saves personal cards to `.colpkg`; the ready-made TUS pack, its progress and all app data are not
carried in this file.
See [Backups and maintenance](15-backups-and-maintenance.md).

## Related topics

- [Key concepts](02-key-concepts.md)
- [Decks](04-decks.md)
- [Studying](05-studying.md)
- [FAQ and troubleshooting](20-faq.md)

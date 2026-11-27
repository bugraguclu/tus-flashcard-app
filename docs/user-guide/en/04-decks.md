---
id: decks
title: Decks
summary: The deck list and what its numbers mean; creating decks and subdecks, moving, deleting, the deck menu, the overview and deck shortcuts.
order: 4
web_path: /en/help/decks
app_help: help?article=decks
app_screens:
  - "Decks tab — app/(tabs)/decks.tsx"
  - "Deck rows and columns — components/decks/DeckListTable.tsx"
  - "Overview — app/deck-overview.tsx"
  - "Deck picker — components/DeckPickerModal.tsx"
  - "Sidebar (wide web window only) — components/Sidebar.tsx"
verified_against: local d6b3cf3 (2026-11-27; copy audit docs/claims/decks-help-claims.md)
---

# Decks

The normal starting screen is **Decks**. On first launch, a build with an account server may
show the optional sign-in screen first; **Continue without an account** skips it. A deck link or
shortcut may open a different screen. Decks shows card counts and lets you enter study by tapping
a deck name, and create, rename, move or delete decks.

<a id="deck-list"></a>
## The deck list

From top to bottom:

- **Header:** the **Decks** title, the **↻** button that recounts the numbers, and the **⋮**
  (More options) button at the top right.
- **Column headers:** **DECK**, **New**, **Learn**, **Review**.
- **Deck rows.** Each row, from left to right:
  - an arrow to show or hide subdecks (the column stays empty if the deck has none),
  - the deck name,
  - three numbers (see [What the numbers mean](#deck-counts)),
  - the **⠿** move handle,
  - the **•••** deck menu.
- **Bottom bar:** a floating toolbar. **Card Browser** and **Stopwatch** are on the left,
  **Stats** and **Settings** on the right; the middle **Add** button adds a deck, filtered deck or note.
  On a narrow screen, scrolling down a long list can hide the bar. Scrolling up a little, nearing
  either end of the list or returning to this screen brings it back; it has no timed reappearance.
  It stays visible while a screen reader is enabled.

Expanded and collapsed subdeck states are saved and reused when you reopen the app. Filtered
decks have blue italic names; there is no separate deck icon to the left of the name.

If the **TUS Kartları** pack is not installed, a locked pack row appears near the top:
**TUS Kartları**, "9,575 cards · 12 courses · 106 subdecks" and **Unlock free**. The 12 groups
are 11 basic/clinical study areas plus **Deneme ve Soru** (mixed practice questions). Tapping opens
the pack screen; installation can show progress text. See [TUS card pack](17-tus-card-pack.md).

A fresh collection has the **Varsayılan** (Default) deck. The editor shows the chosen destination;
it can use the current deck or the new-card destination setting. The list hides an empty Default
with no subdecks when another top-level deck exists. A card in it brings it back, and the add-note
picker continues to offer it as a destination.

The **Welcome** card appears while there are no cards outside the TUS pack and it has not been
dismissed. It offers **Add note** and **Import**, plus **Unlock the TUS pack** if the pack is not
installed. Cards you write or import hide it. The dismissal preference is stored in the local
collection; resetting or restoring that collection can change the preference.

<a id="deck-counts"></a>
## What the numbers mean

| Column | Shows |
| --- | --- |
| **New** | Eligible new-queue cards in a regular deck, which can include reset cards. No daily new-card quota applies. |
| **Learn** | Intraday learning/relearning due now or within learn ahead; day-learning due today also consumes the review allowance. |
| **Review** | Eligible due/overdue review cards, capped by the allowance remaining after day-learning. Parent limits can also apply, depending on settings. |

- A parent row includes eligible subdeck cards; limits and sibling-bury settings can affect the count.
- Suspended and buried cards are not counted.
- Cards reserved by a filtered deck are removed from their home deck's eligible counts. The
  filtered row uses its session/queue rules; preview mode can count the cards as reviews.
- The numbers are recalculated each time the screen opens. If a learning card falls due while
  the list is open, tap **↻**.
- "A few minutes" is the **Learn ahead limit** in **Settings** (20 minutes by default).

> **Different from Anki:** TusAnkiM applies no daily quota to eligible new cards in regular decks;
> **New** may number in the thousands in the TUS pack. Suspension, burying and filtered reservations
> still affect eligibility. **Review** has daily caps. Filtered sessions have their own gathering
> and count limits. See [Deck options](06-deck-options.md#daily-limits).

<a id="open-and-study"></a>
## Opening a deck and studying

Tap a deck name to open its study screen, including eligible subdeck cards. With no ready card,
you may see a waiting or completion screen. In the normal deck-list flow, the back button or
iOS back gesture returns to the list, keeping its open branches and scroll position.

To see the deck's description, today's numbers and buried cards first, open
**••• › Overview** (see [Overview](#deck-overview)).

> **Different from Anki:** Desktop Anki first shows the overview and **Study Now** button.
> As in AnkiMobile, tapping a deck name in TusAnkiM opens study; a ready card's question appears
> if one is available.

For the study screen itself, see [Studying](05-studying.md).

<a id="create-deck"></a>
## Creating a deck

1. Tap the **＋** button in the middle of the bottom bar.
2. Choose **Create deck**.
3. Type the name in the **Name** field and tap **Create**.

- A name with `::` creates a subdeck: `Pharmacology::Antibiotics` opens under **Pharmacology**.
  Parent decks that do not exist yet are created too.
- If a deck with the same name already exists (upper/lower case is ignored), no new deck is
  created; the existing one is used.
- A new deck is added at the end of its siblings and starts on the default preset. For other
  limits and steps, see [Deck options](06-deck-options.md#presets).

You can also create a deck from the deck pickers that open while adding, importing or moving
cards (see [Deck picker](#deck-picker)).

<a id="subdecks"></a>
## Subdecks

You can put a deck under another deck in these ways:

- by typing `::` in its name (when creating or renaming it),
- with **••• › Create subdeck**,
- by dragging its **⠿** handle, or holding and dragging its name, onto the middle of another deck
  (see [Moving](#rename-and-move)).

Studying a parent includes eligible subdeck cards. A new subdeck does not automatically inherit
its parent's preset; the normal create flow starts it on the default preset.

Filtered decks cannot be subdecks and cannot have subdecks. You cannot put your own decks under
the decks of the TUS Kartları pack.

<a id="add-menu"></a>
## The ＋ menu

The **＋** in the middle of the bottom bar opens three options. Tap an empty part of the screen to close it.

- **Create filtered deck:** gathers the cards matching a search into a temporary deck.
  See [Creating a filtered deck](11-filtered-decks.md#create-filtered-deck).
- **Create deck:** see [Creating a deck](#create-deck).
- **Add note:** opens the editor. The new-card destination setting and current/remembered deck
  determine its target; without a suitable regular deck it falls back to **Varsayılan**. Filtered
  and protected TUS decks are not personal-note destinations. You can change the target in the
  editor. See [Adding and editing cards](08-adding-and-editing.md).

<a id="more-menu"></a>
## More options (⋮)

The **⋮** button at the top right holds actions for the whole collection:

- **Empty Cards:** opens the screen for inspecting cards with empty fronts and confirming
  deletion; tapping the menu item does not itself delete them. See [Empty Cards](15-backups-and-maintenance.md#empty-cards).
- **Import:** opens import for supported `.apkg`, `.colpkg` and text files. A collection-replacing
  `.colpkg` requires separate confirmation and a restorable safety backup.
  See [Import and export](14-import-export.md).
- **Export:** opens export for supported personal deck or collection content; the ready-made
  TUS pack and its progress are excluded.
- **Create Backup:** starts a local backup. On success, **Manage my backups** in the message opens
  **Backups**; a failure does not produce the success message.
- **Restore from Backup:** opens the **Backups** screen, where you name and create a backup or
  restore one. See [Backups and maintenance](15-backups-and-maintenance.md).
- **Keyboard shortcuts:** opens shortcut help on web only. This menu has no general **Help**
  item; this guide is in the website's Help section.

<a id="deck-menu"></a>
## The deck menu (•••)

The **•••** at the right of each row opens a menu for that deck. Its title shows the deck's full
path (for example "Pharmacology › Antibiotics"). Which items appear depends on the kind of deck:

| Item | What it does | Shown for |
| --- | --- | --- |
| **Overview** | Opens the deck's summary screen. | All decks |
| **Add note** | Targets your regular deck; from a TUS row it opens a personal destination. | All except filtered decks |
| **Browse cards** | Opens **Card Browser** on this deck and its subdecks. | All decks |
| **Rename deck** | See [Renaming](#rename-and-move). | All except TUS Kartları |
| **Create subdeck** | Adds a deck under this one. | Your own regular decks |
| **Deck options** | Limits, steps, preset. See [Deck options](06-deck-options.md). | All except filtered decks |
| **Custom study** | See [Custom Study](11-filtered-decks.md#custom-study). | All except filtered decks |
| **Export deck** | Opens the export screen with this deck. | Your own regular decks |
| **Filtered deck options**, **Rebuild**, **Empty deck** | See [Filtered decks](11-filtered-decks.md#rebuild-and-empty). | Filtered decks only |
| **Unbury**, **Create shortcut** | The first offers unbury choices; the second is [Deck shortcut](#deck-shortcut). | Unbury while cards are buried; shortcut for all |
| **Edit description** | See [Deck description](#deck-description). | Your regular decks; excludes filtered and TUS decks |
| **Delete deck** | See [Deleting a deck](#delete-deck). | All except TUS Kartları |

The decks of the TUS Kartları pack are protected: they cannot be renamed, moved, deleted or
exported.

<a id="rename-and-move"></a>
## Renaming and moving

**Renaming:** open **••• › Rename deck**. The **New name** field contains the full `Parent::Child`
path; editing it can move the deck and its subtree under a different parent. Missing parents
are created. A taken target name gets `+` appended until it is free. Moving under itself, a
filtered deck or a protected TUS deck is refused. Tap **Rename** to apply.

**Moving:** drag the **⠿** handle to move under a different parent or to the top level. Holding
a regular deck name for about 450 ms and then dragging starts the same operation:

1. Touch the row's **⠿** handle and drag without lifting your finger.
2. Choose where to drop:
   - on a row's **top edge**: the deck goes above it,
   - on its **bottom edge**: below it,
   - on its **middle**: it becomes that deck's subdeck.
3. Hold for a moment over the middle of a collapsed parent to open it and reach deeper decks.
4. To bring a subdeck to the top level, drop it on the **↑ Drop at top level** strip that appears
   above the list.

The screen names the proposed destination while you drag and scrolls near the top or bottom
edge. The subtree moves together; a name collision adds `+` until the target name is free.

Filtered decks and TUS Kartları decks cannot be dragged; their handles are dimmed. A move has no
undo button: if you dropped a deck in the wrong place, drag it again.

> **Different from Anki:** The official desktop Anki manual describes an alphabetical deck list.
> TusAnkiM lets you reorder eligible siblings by dragging; new decks are appended.

> **In the web version:** Dragging also works with the mouse. Hovering over the handle shows the
> drop rules as a tooltip.

<a id="delete-deck"></a>
## Deleting a deck

1. Choose **••• › Delete deck**.
2. Read the warning and tap **OK**.
3. **Deck deleted** shows the affected card count. **Undo** attempts to restore it and can refuse
   conflicting intervening edits. **Done** ends this one-shot undo; it does not rule out restoring
   an earlier backup.

What is deleted: the deck, all its subdecks and the cards in them; notes left without any card are
deleted too. Notes that still have a sibling card in another deck are kept. Your review history
is not deleted.

- Deleting a filtered deck does not delete your cards; they go back to their own decks.
  See [Deleting a filtered deck](11-filtered-decks.md#delete-filtered-deck).
- **Varsayılan** (ID 1) cannot be removed completely: its cards and subdecks are deleted, and the
  empty deck normally remains as **Default**. A legacy name collision gets a free `+` suffix.
- TUS Kartları decks cannot be deleted, and the pack cannot be removed on its own. See
  [Removing the pack](17-tus-card-pack.md#remove-the-pack).

> **Warning:** Deck deletion does not create its own pre-operation backup; do not assume a
> periodic automatic backup covers that moment. Before an important deletion, use
> **⋮ › Create Backup** and check it succeeded. See [Backups and maintenance](15-backups-and-maintenance.md).

<a id="deck-overview"></a>
## Overview
<!-- In the app: Decks › ••• › Overview (app/(tabs)/decks.tsx:1443) and the ⓘ in the Overview counts card (new, app/deck-overview.tsx:219) → this section -->

**••• › Overview** opens the deck summary. Creating a filtered deck from Decks and choosing
**Go to this deck** in a Study Calendar/Stopwatch session also opens it. A Custom Study session's
destination depends on where it started; it can begin directly in the existing reviewer.

From top to bottom:

- The deck name and, for a subdeck, its full path; the **DECK DESCRIPTION** if there is one.
- Today's **New**, **Learn** and **Review** counts, using the deck's settings and applicable limit scope.
- If cards are buried, **Unbury … cards now** appears. With both manual and sibling buries, you
  choose which to unbury. Burying clears at the next study day; due dates, limits and other
  eligibility rules still determine when cards enter study (see [Key concepts](02-key-concepts.md#study-day)).
- **Study Now · … cards**, or **Open Study Screen** with no ready cards. For an emptied filtered
  deck the disabled button reads **Deck is empty — rebuild it**. In the normal flow started
  from Overview, the reviewer's back button returns to Decks.
- **Custom Study** and **Deck Options** for a regular deck; **Deck Statistics** is also available
  for a filtered deck.

On this screen the **•••** at the top right opens **Deck Options** directly. The overview of a
filtered deck shows its saved search and the **Rebuild**, **Empty** and **Filtered Deck Options**
buttons instead; see [Rebuilding and emptying](11-filtered-decks.md#rebuild-and-empty).

<a id="deck-description"></a>
## Deck description

**••• › Edit description** edits your own regular deck's description. Overview can preserve
supported bold, italic, underline, lists and safe HTTP(S) links. An empty description has no
box. Filtered and protected TUS decks do not offer this editor.

Supported formatting in imported HTML is converted to native text; scripts, styles and unsafe
links are dropped. The editor shows the source text. **Interpret as Markdown** processes the
supported Markdown subset; this does not render every HTML/CSS feature as a browser would.

<a id="deck-shortcut"></a>
## Deck shortcut
<!-- In the app: Decks › ••• › Create shortcut (app/(tabs)/decks.tsx:1486) → this section; 18-shortcuts-and-automation.md links here -->

To create an Apple Shortcuts entry for a deck in the iPhone app:

1. Choose **••• › Create shortcut**.
2. Confirm the deck-named add-shortcut window if it opens. If it cannot open, you may see a
   warning; try again later.
3. A successful addition shows **Shortcut added**; the entry is in the **Shortcuts** app.

Running the shortcut passes the deck link to TusAnkiM. Cancelling the add sheet creates no
shortcut. See [Shortcuts and automation](18-shortcuts-and-automation.md) for Siri/Home Screen use.

> **In the web version:** **Create shortcut** copies the deck link if the clipboard write
> succeeds. You can bookmark the link; browser permissions may prevent copying.

<a id="deck-picker"></a>
## Deck picker

Study, the editor, Card Browser, Statistics, import, Deck Options and the filtered-deck form
use the shared deck picker. Available decks and the effect of selection depend on the operation:

- The caller's active/selected branch is prioritized and expanded; without a target, roots show
  their first child level. Other decks keep their relative deck-list order.
- The **magnifier** searches. The search matches the beginning of words, ignores upper/lower case
  and accents, and looks at the deck's full path: typing `tus anatomi` finds
  "TUS Kartları › Anatomi".
- **＋** creates a valid new deck in place and selects it for the current operation on success.
  An existing name selects that deck; `::` can create subdecks. Invalid operations, such as
  creating under a protected or filtered target, show an error.
- Some pickers start with an **All decks** or **Whole Collection** row.

<a id="navigation"></a>
## Getting around the app

- **Decks** is the normal starting destination; optional first sign-in, external links and
  shortcuts can start elsewhere. Back buttons and iOS back gestures follow the navigation stack;
  they do not always jump directly to Decks.
- **Card Browser** in the bottom bar opens the whole collection. To look at one deck only, use
  **••• › Browse cards**. See [Card Browser and search](10-browser-and-search.md).
- **Stats** opens statistics for the whole collection; for one deck use
  **Overview › Deck Statistics**. The **Stopwatch** opens from the daily streak card on the
  Statistics screen, and the **Study Calendar** from the Stopwatch. See [Statistics](12-statistics.md)
  and [Stopwatch and study calendar](13-stopwatch-and-calendar.md).
- **Note types** open from the note type picker on the add-card screen, with
  **Manage note types…**. See [Note types and card templates](09-note-types.md).

> **In the web version:** At least 768 CSS px of width shows a permanent sidebar beside study.
> **TusAnkiM** at the top returns to Decks. The middle shows the active deck tree (badges are total
> cards), or **All Subjects** and subjects with no deck selected. The lower section links to
> **Card Browser**, **Stats**, **Stopwatch**, **Study Calendar**, **Decks** and **Settings**.
> Narrow screens have no permanent bar; a navigation drawer can be available depending on
> settings and screen. The portrait iPhone release layout does not use the permanent wide bar.

## Related topics

- [Studying](05-studying.md)
- [Deck options](06-deck-options.md)
- [Filtered decks and Custom Study](11-filtered-decks.md)
- [TUS card pack](17-tus-card-pack.md)
- [Import and export](14-import-export.md)
- [Shortcuts and automation](18-shortcuts-and-automation.md)

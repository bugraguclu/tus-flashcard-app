---
id: concepts
title: Key concepts
summary: Spaced repetition, notes, cards, decks, note types, card states and the answer buttons in brief.
order: 2
web_path: /en/help/key-concepts
app_help: help?article=concepts
app_screens:
  - "Help center — app/help.tsx (new)"
  - "First-run introduction — help.firstRun.* (see in-app/01-decks.md)"
verified_against: local d6b3cf3 (2026-11-27; content audit, docs/claims/start-help-claims.md)
---

# Key concepts

This page explains the words you will meet all over the app. If you have used Anki, most of them
will be familiar; the places where TusAnkim differs are pointed out.

<a id="spaced-repetition"></a>
## How spaced repetition works

General learning research supports self-testing and distributing study over time. This does not
mean the app knows your exact forgetting moment or produces a particular TUS score improvement.
TusAnkim calculates review times from your answers and settings:

1. You see the question on the card and try to answer it in your head.
2. You reveal the answer with **Show Answer** and tap a button to say how well you remembered.
3. The next interval depends on card state, your answer and settings; not every successful answer
   necessarily lengthens it, and a forgotten card is not guaranteed to return immediately in every setup.

Due reviews you do not complete keep waiting on later days. Choose a new-card pace that fits your
time; studying daily is a routine suggestion, not a proven best schedule for everyone.

<a id="notes-and-cards"></a>
## Notes, fields and cards

- A **note** is the piece of information itself. You write it in **fields**; for example, the
  question in the **Front** field and the answer in the **Back** field.
- A **card** is a question generated from a note by a template. Fields and templates control
  generation; these are typical examples with populated fields, and a note need not have any cards:
  - A basic note produces one card (front → back).
  - A "reversed" note produces two cards (front → back and back → front).
  - A cloze note produces one card per distinct valid cloze number; reusing a number does not
    create a separate card.
  - A multiple-choice (five-option) note produces one card: the question and options A–E → the
    correct option and the explanation. See
    [Five-option questions](08-adding-and-editing.md#multiple-choice).
- Cards made from the same note are called **siblings**. When you edit a note, all of its siblings
  are updated together.

You can write a piece of information once and test it through different cards.

<a id="note-types"></a>
## Note type

A **note type** sets which fields a note has, and which cards are made from those fields and how
they look. You can start with the built-in types that come with the app, or create your own. See
[Note types and card templates](09-note-types.md).

<a id="decks"></a>
## Decks and subdecks

- A **deck** is a group of cards you want to study together; for example, "Pharmacology".
- Decks can be nested. A deck whose name contains `::` is a subdeck:
  `Pharmacology::Autonomic nervous system` appears under the "Pharmacology" deck.
- Selecting a parent deck also puts eligible subdeck cards in the study scope.
- Every card is in exactly one deck. Sibling cards from the same note can be in different decks.

See [Decks](04-decks.md).

<a id="collection"></a>
## Collection

Your **collection** comprises decks, notes, cards, note types and review history. Local JSON backups
and Anki `.colpkg` packages have different scopes. A `.colpkg` does not carry all app data;
the ready-made TUS pack, its progress and Stopwatch sessions are excluded from that export.

<a id="tags-flags-marks"></a>
## Tags, flags and marks

- A **tag** is a free-form label you give to notes; for example, `high-yield` or `mock-exam-3`.
  Tags can also be nested with `::`: `pharmacology::antibiotics`. Use tags to group cards without
  moving them to another deck.
- A **flag** is a colored marker you put on a single card (red, orange, green, blue…). Flags
  suit personal lists such as "look at this later" or "ask my teacher".
- A **mark** (star) is a quick way to highlight a note; behind the scenes it is stored as the
  `marked` tag.

<a id="card-states"></a>
## Card states

| State | What it means |
| --- | --- |
| **New** | An unstudied card, or one reset into the new queue. |
| **Learning** | A card you have just seen, repeated in short steps (for example, 1 minute, 10 minutes). |
| **Review** | A card that has finished learning; it stays in this state even if its due date is in the future. |
| **Relearning** | A card you forgot during review that is being studied again in short steps. |
| **Suspended** | A card that is never shown until you turn it back on. |
| **Buried** | A card set aside until the study day changes; unburying does not guarantee immediate availability if other restrictions apply. |

The numbers in the deck list are split by these states: the new, learning and review cards you can
study today.

> **Two words for one in Turkish:** In English, **Review** is a card state (a card you already
> learned, whether due or not) and **Again** is the answer button you tap when you could not remember.
> In the Turkish interface both are called "Tekrar", so keep this in mind if you switch the app's
> language or read Turkish help.

<a id="answer-buttons"></a>
## Answer buttons

By default there are four grading buttons; **Hide Hard and Easy buttons** shows only Again and Good.
With next-review times enabled, the planned
delay appears above each button (for example, 10m, 3d, 1.5mo).

| Button | When to tap it |
| --- | --- |
| **Again** | You could not remember, or remembered wrongly. |
| **Hard** | You remembered correctly but struggled. |
| **Good** | You remembered correctly with some thought. |
| **Easy** | You remembered correctly without effort. |

Compare your answer with the revealed answer. **Hard** means you recalled correctly with effort;
if you forgot or answered incorrectly, choose **Again**.

<a id="scheduler"></a>
## The scheduler: classic and FSRS

The **scheduler** works out when a card comes back. The app offers two options:

- **Classic scheduler:** Intervals use ease, the answer, elapsed time and settings; not every
  successful answer simply multiplies by ease.
- **FSRS-6:** Updates a stability/difficulty model from past answers and calculates intervals for
  the target recall rate. Model predictions do not guarantee actual recall.

You choose in the deck settings. See [Deck options](06-deck-options.md) and [FSRS](07-fsrs.md).

<a id="presets"></a>
## Presets

Learning steps and many options are shared through a **preset**. Review limits and desired
retention also support per-deck overrides; the FSRS on/off switch is collection-wide. To separate
other options, assign a different preset. See
[Deck options](06-deck-options.md#presets).

<a id="study-day"></a>
## The study day

The study day changes at the configurable **Start of next day** hour (**04:00** by default).
At the default setting, studying at 01:00 belongs to the previous study day. Daily limits, the return of buried
cards and "today" in the statistics all follow this hour. You can change it under
**Settings › Reviewing**.

<a id="leeches-and-siblings"></a>
## Leeches and burying siblings

- If you forget a card many times, the app marks it as a **Leech**. The card
  may benefit from a review of its wording; the mark does not prove the card is written wrongly.
  The threshold and suspension action are configurable. See [Deck options](06-deck-options.md#lapses).
- If sibling cards from the same note come one after another on the same day, one can give away
  the other's answer. So, depending on your settings, when one sibling is shown the others can be
  **buried** until the next day.

<a id="filtered-decks"></a>
## Filtered decks

A **filtered deck** is a special deck that temporarily gathers the cards matching a search; for
example, "cards I forgot in the last 7 days" or "cards tagged pharmacology that are flagged".
In TusAnkim the home deck does not change; finishing or emptying ends the temporary membership.
See [Filtered decks and Custom Study](11-filtered-decks.md).

> **Different from Anki:** TusAnkim has no daily limit for new cards; you can open as many new
> cards as you want to study. Review limits are applied; supported scope and differences are documented separately.
> See [Deck options](06-deck-options.md#daily-limits).

## Related topics

- [Quick start](03-quick-start.md)
- [Studying](05-studying.md)
- [Glossary](21-glossary.md)

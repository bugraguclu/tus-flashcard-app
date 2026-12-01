---
id: fsrs
title: FSRS
summary: Turning on the FSRS scheduler, desired retention, optimizing the parameters and rescheduling cards.
order: 7
web_path: /en/help/fsrs
app_help: help?article=fsrs
app_screens:
  - "Deck Options › FSRS card — app/deck-options.tsx"
  - "FSRS setting guide (the FSRS card's ? button) — components/deck-options/deckOptionsCopy.ts"
  - "Card Info (memory values) — app/card-info.tsx"
verified_against: local d6b3cf3 (2026-11-27; content audit, docs/claims/fsrs-help-claims.md)
---

# FSRS

FSRS-6 is an alternative scheduler that calculates when your cards come back. It builds a recall
model from your review history and sets the interval according to the desired retention you
choose. Its settings are in the **FSRS** card on the **Deck Options** screen.
See [Deck options](06-deck-options.md#fsrs).

<a id="what-is-fsrs"></a>
## What is FSRS?
<!-- Intended app link: Deck Options › FSRS card's ? button → this section. The web guide is published; app_help is not evidence of an implemented in-app Help Center route. -->

The classic scheduler uses ease, the answer and other settings to calculate intervals; it does not
simply multiply by ease after every successful answer. FSRS-6 keeps two model values for each card:

- **Stability:** the number of days until the model's recall probability falls to 90%; it is not a
  directly measured personal forgetting time. Answers update it.
- **Difficulty:** the model's value for the card, from 1 to 10; answers update it.

FSRS estimates **Retrievability** from stability and time since the last review. It selects a base
interval for your **Desired retention**; rounding, maximum interval and day distribution can change
the actual due date. The target does not guarantee actual recall or exam results. You can see a
card's values on the **Card Info** screen; see
[Card Browser and search](10-browser-and-search.md#card-info).

Configured learning and relearning steps are used. With an empty steps field and parameters that
support short-term scheduling, FSRS can also choose a within-day interval; an empty field does not
guarantee a short interval.

<a id="turn-on-fsrs"></a>
## Turning FSRS on and off

A newly created collection starts with FSRS on. A collection that was created earlier, imported or
restored from a backup keeps its own setting; there you turn FSRS on yourself:

1. Open **Deck Options** for a normal deck; filtered decks have different settings.
2. In the **FSRS** card, turn on **Use the FSRS scheduler**.
3. Tap **Save**.

The switch applies to **the whole collection**: turning it on in one deck turns it on for every
deck. Desired retention and the parameters belong to the preset; each preset uses its own values.

When you save, eligible non-new cards' memory states are calculated from their review history.
With **Reschedule cards on change** off, existing due dates do not change; the new values are used
from your next answer on. To recalculate the existing due
dates as well, see [Rescheduling cards](#reschedule).

With FSRS on, **Graduating interval**, **Easy interval**, **Minimum interval** and the ease
multipliers in the **Advanced** card are hidden; their saved values are not deleted. Keep your
learning steps shorter than a day: the app shows advice for steps of a day or longer, because
choosing the day-scale interval is FSRS's job.

To **turn it off**, turn the same switch off and tap **Save**. Cards go back to the classic
scheduler, their due dates stay where they are, and the cards' FSRS memory information is removed.
If you turn it on again, the information is calculated again from the review history. If **Review
sort order** is a retrievability order, it becomes **Relative overdueness** when FSRS is turned off.

> **Note:** Turning the switch on or off affects the cards of the whole collection. You may want to
> make a backup before a big change. See [Backups and maintenance](15-backups-and-maintenance.md).

<a id="desired-retention"></a>
## Desired retention

**Desired retention** (default **0.90**) is your target chance of still remembering a card when it
comes back. You can enter a value from 0.70 to 0.99.

- A **higher value** targets more frequent reviews and less forgetting in the model; actual results
  and workload changes vary. The app shows advice above 0.95.
- A **lower value** targets fewer reviews and more forgetting in the model. Advice appears below 0.80.

There are two tabs above the field: **Preset** is the preset's shared value; **This deck** gives
this deck a value of its own. If **This deck** is empty, the preset's value applies. This field has
no **Today only** tab.

When you change the value and save, the relevant deck or preset uses this target. With rescheduling
off, new intervals are calculated with it from the next answer on.

**Example:** Before raising a deck's target from 0.90 to 0.95, you can compare the workload in the
simulator. The **This deck** tab applies it to just one deck; actual workload and recall vary.

<a id="optimize"></a>
## Optimizing the parameters
<!-- Code counterpart: app/deck-options.tsx handleOptimizeFsrs and the FSRS parameters field. -->

FSRS-6 models recall with a list of 21 **parameters**. At first it uses default values
shipped with the app. **Optimize parameters** recalculates these numbers from your own review
history.

1. In the **FSRS** card, tap **Optimize parameters**. While it runs, the button shows the progress
   (**Optimizing… 40% (stop)**). Tap the button again to stop.
2. The result appears in a dialog:
   - **Parameters updated:** new parameters were computed. The dialog shows old and new prediction
     error (log loss) on the same history; a lower value means a better fit to that data. A special
     adoption rule with multiple same-day relearning steps means the error does not always decrease.
     This value does not measure future success.
   - **Parameters unchanged:** the result matches the current parameters to four decimal places;
     nothing changed. This does not prove they are the best among all possible parameters.
   - **No reviews to train on:** the cards in this preset have no reviews that can be used yet.
3. Tap **Save** to apply the result. If you leave without saving, the new parameters are not used.

Optimizing uses the history of the unsuspended cards in every deck that uses this preset. With very
little data it may use defaults or initial stability estimates, or keep your current parameters.
You can try again as your reviews add up. The date of the last optimization is shown under the
**FSRS parameters** field, and a month
later the app suggests optimizing again.

You can paste 17, 19 or 21 numbers from elsewhere into the **FSRS parameters** field, separated by
commas or spaces. Empty the field to return to the defaults. Numbers outside the allowed bounds are
brought to the bound when you save.

<a id="evaluate-and-simulate"></a>
## Evaluating parameters and the simulator

**Evaluate parameters** (FSRS section) shows how well the parameters in the field fit your review
history, as **log loss** and **RMSE(bins)**; smaller is better. It reads the same history Optimize
trains on. A second tap stops it while it runs.

The **FSRS simulator** estimates daily reviews, study time and memorized cards for the days and
limits you choose, as weekly or monthly bars and totals. As there is no daily limit for new cards,
it uses the value stored in the preset (20 by default) for the estimate. Neither changes any
setting or card.

<a id="reschedule"></a>
## Rescheduling cards

The **Reschedule cards on change** switch makes your next **Save** recalculate the existing due
dates too. It starts off every time the screen opens and applies only to that save.

- **While off**, existing due dates are preserved; new intervals are used on future answers.
- **While on**, saving recalculates the due dates of review cards in the decks whose parameters or
  desired retention (and, when it is on, Easy Days) change in this save. The new due date counts
  from the card's last review and is spread evenly across days; Easy Days are respected.
- Suspended cards, new cards and cards in learning are not rescheduled.
- Turning on only the switch and saving without other changes does nothing.

For each rescheduled card, a row of type **Manual** is added to its review history on the **Card
Info** screen. This cannot be undone automatically; it is a good idea to make a backup before a
change that affects many cards.

<a id="memory-state"></a>
## How the memory state is calculated

- When you turn FSRS on, or change the parameters or target and save, eligible non-new cards in the
  affected scope have their memory states recalculated from history. Answers update them as you study.
- A new card's memory state starts with your first answer.
- For older cards with incomplete history and a stored interval, memory state can be estimated
  from interval and ease when needed. **Historical retention** (default 0.90;
  0.50–1.00) is the assumption of how much you remembered in the past for this estimate.
- **Ignore reviews before** (YYYY-MM-DD, empty by default): reviews before this date are not taken
  into account. This helps, for example, when you started studying the cards from scratch after a
  long break. A date after today is changed to today; an empty field applies no date cutoff.
  Other history eligibility rules still apply.
- Changing these two fields on their own does not recalculate the cards right away. Optimization
  uses the date cutoff immediately; **Historical retention** is not an optimization data input,
  and is used to estimate memory states from incomplete history.
- When you move a card to another deck with FSRS on, its memory state is recalculated with the
  target deck's settings.

<a id="when-to-use"></a>
## When to use FSRS

Both schedulers study your cards with spaced repetition; which one you choose is up to you.

- **Desired retention** adjusts the model's review/forgetting tradeoff; other settings and study
  habits also affect the result.
- As your review history grows, optimizing tunes the parameters to you. If you are just starting,
  you can begin with the defaults. Look at usable review history rather than weeks elapsed when
  deciding to try again; a few weeks alone do not guarantee enough data.
- If you are happy with the classic scheduler, you do not have to switch. You can try FSRS and turn
  it off again; your due dates stay where they are.
- The switch affects the whole collection; you cannot study one deck with FSRS and another with the
  classic scheduler. Use the **This deck** tab to give decks different targets.

<a id="differences"></a>
## What differs from Anki

> **Different from Anki:**
> - Statistics has no FSRS-specific retention charts. The simulator has no "Help me decide" button
>   and shows one run at a time.
> - You optimize presets one at a time; there is no command that optimizes them all at once.
> - FSRS does not change the daily limit for new cards: TusAnkim has no daily limit for new cards.
>   See [Deck options](06-deck-options.md#daily-limits).
> - The calculations are tested against a specific Anki version; very small numerical differences
>   are still possible.

In decks you bring from Anki, the parameters, the desired and historical retention and the
**Ignore reviews before** date are kept; 17- or 19-number parameter lists from older FSRS versions
are converted to 21 numbers. See [Using TusAnkim with Anki](19-using-with-anki.md).

## Related topics

- [Deck options](06-deck-options.md)
- [Key concepts](02-key-concepts.md#scheduler)
- [Card Browser and search](10-browser-and-search.md)
- [Backups and maintenance](15-backups-and-maintenance.md)
- [Using TusAnkim with Anki](19-using-with-anki.md)

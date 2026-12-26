---
id: stopwatch
title: Stopwatch and study calendar
summary: Timing study with the Stopwatch, breaks, the daily goal, exam date, reminders, and sessions in the Study Calendar.
order: 13
web_path: /en/help/stopwatch
app_help: help?article=stopwatch
app_screens:
  - "Stopwatch — app/stopwatch.tsx"
  - "Stopwatch sheets — components/stopwatch/ (StudyStartSheet, StudyPickers, SessionEditorSheet, RunningSessionSheet, StopwatchSettingsSheet, StopwatchAlertsSheet, SessionActionsMenu)"
  - "Study Calendar — app/study-calendar.tsx"
verified_against: claude/zen-tu-bbdc99 (2026-11-08)
---

# Stopwatch and study calendar

The **Stopwatch** times the study you do away from the cards (reading, question practice, mock
exams) and adds it to your daily goal. The **Study Calendar** lists your card study and stopwatch
sessions day by day. Open the Stopwatch with the **Stopwatch** button in the bottom bar of the
**Decks** screen, or by tapping the **Study streak** card on **Statistics**; the calendar button in
the Stopwatch's header opens the Study Calendar.

> **Different from Anki:** The Stopwatch and the Study Calendar are TusAnkim's own; Anki has
> nothing like them. Stopwatch sessions are not part of `.apkg` packages; they are kept in TusAnkim
> backups.

> **In the web version:** In a wide browser window, the sidebar next to the study screen also has
> **⏱️ Stopwatch** and **Study Calendar** buttons.

<a id="stopwatch"></a>
## The Stopwatch screen
<!-- In the app: the new ⓘ in the Stopwatch header (app/stopwatch.tsx:324-341), "Learn more" link of its info sheet → this section -->

- **Ring:** Shows your total study time today and fills towards the daily goal. **Daily Goal** and
  the **Start** button sit next to it.
- **While the stopwatch runs**, the top changes: **Today** and **Goal** with a bar that fills
  towards the goal, the subject, this session's study time as a large clock, the time left until
  the break (for example **Break in 20 min**), and the **Finish** and **Break** buttons. Once the
  time is up the line says **Time for a break** and by how much, or **Program complete** after the
  last session of a Sessions program. The **Stopwatch** button of the **Decks** screen shows the
  session's time too, or **Break** on a break.
- **Recent Study:** Today and yesterday, each day's latest session first. Earlier days are one tap
  away on the **Your Study Calendar** card at the bottom of the list. The top of the screen and the
  **Recent Study** heading stay in place; only the list scrolls.
- Session and plan cards show a picture of the course (books for Karışık, a stethoscope for
  Dahiliye and so on); a subject you typed yourself shows its first letter instead.
- The header has a bell (reminders), a calendar (Study Calendar) and a gear (stopwatch settings);
  the study tools button is at the bottom right. It opens the **Study Calendar**, **Your
  Study Analysis**, **Study Planning** and **Clear Sessions** cards.

Stopwatch sessions do not appear in the Statistics charts or in the **Time** of the
**Today** card, but they do count for the **Study streak**. See
[Study streak](12-statistics.md#streak).

<a id="start-and-break"></a>
## Starting and taking breaks

1. Tap **Start**.
2. On **Start Studying**, tap **Subject**, pick the subject in the grid; the grid closes as you pick. The grid
   shows each course with its picture and Turkish name: Karışık (mixed), Anatomi, Biyokimya,
   Dahiliye, Farmakoloji, Fizyoloji, Mikrobiyoloji, Patoloji, Genel Cerrahi, Kadın Doğum, Pediatri,
   Küçük Stajlar, then Histoloji ve Embriyoloji, Tıbbi Biyoloji ve Genetik and any other subject
   you have used. For a subject not in the list, type its name in the box under the grid and tap
   **Choose**.
3. Tap **Type** and pick one: **Pass 1**–**Pass 8**, past TUS questions, past YDUS questions, question practice, prep
   course, video lesson, mock exam or a type of your own. The **Search** box above filters the
   list. Add your own type with **＋ Add** in a plan's **Type** row; its **×** takes it off the
   lists (what was saved with it keeps it).
4. Choose **Free** for no time limit, **Fixed** to repeat chosen study/break lengths, or
   **Sessions** for an ordered program. Study blocks range from 15 to 150 minutes, breaks start at 1, 3 or 5 minutes and then increase in five-minute steps to 150. Add a session or remove the last one.
5. Tap **Start**. The last mode and lengths are remembered. A running Sessions program can
   be edited or extended on its live card. An early break keeps the same block's remaining
   study time; completed blocks are marked as active study accumulates.

The sheet opens on the subject and type you last started (Karışık and **Pass 1** the first time).
Choosing a subject continues its pass from that subject's latest "Pass N" session.

- **Break:** Study time stops and break time starts; the break's time and what is left of it, or how far it
  has run over, appear under the large clock. **Resume** takes you back to studying.
- The running session has its own card at the top of **Today**: its **Study** and **Break** times,
  **Session time** and how far the study block has gone, for example **60% · 20 min left**. Once
  the block is over it says by how much (**15 min over**, or **1 h 15 min over** past an hour). On a break the card shows **Break
  time**, "Enjoy your break" and how far the break has gone; past its length it says, for example,
  **Break over by 3 min**. The stopwatch never stops or pauses by itself.
- **Correcting the running session and adding a note:** Tap the running session's card, or the
  pencil button left of it, to open **Running session**. Change the **Subject** or **Type** if you
  started on the wrong one, write a **Study note** (up to 100 characters) and tap **Save**. The
  stopwatch keeps running and the time measured does not change. The note shows on the card in place
  of "Happy studying" and is saved with the session.

<a id="finish"></a>
## Finishing

Tap **Finish** to see **Finish the Session**: it says the session will be finished, that a finished
session cannot be continued, and the study and break totals that will be saved. **Finish** saves the
session, **Cancel** keeps the stopwatch running. The session ends when you first tap **Finish**, so
the time saved is the time the dialog showed, however long you take to confirm. The saved session appears under **Today** and in
the Study Calendar, and counts for the daily goal and the **Study streak**.

Sessions shorter than five minutes are not saved: on **Short session**, **Delete** resets the stopwatch
without saving. When the session is longer than five minutes with its breaks, the question also offers
**Correct the time**: if you studied during the break, correct the end and the total break and save
it. If you do not want to keep a longer session, finish it and then delete it (see
[Sessions](#sessions)).

If you leave the stopwatch untouched for four hours (no break, no resume, no change to the subject, type,
note or program), it asks **Did you leave the stopwatch running?** — at once if the Stopwatch screen is
open, otherwise when you come back to it; with reminders on, a **The stopwatch is still running**
notification arrives at that moment too.

- **Yes, I forgot:** the session is saved as ending when the question came up; the hours after it
  do not count. Left on a break, it ends when that break began. The session editor then opens, so
  you can move **End** to when you really stopped.
- **No, I am still studying:** the stopwatch carries on as if nothing happened and asks again four
  hours later. Asked from **Finish** or from a plan's **Start**, that action's usual confirmation
  follows.

<a id="sessions"></a>
## Recent Study and sessions

The timeline shows two kinds of sessions, both marked ✓ on the line:

- **Card sessions:** Created automatically when you answer cards; see
  [How card sessions are made](#card-sessions).
- **Stopwatch sessions:** Timed with the stopwatch or added by hand; **Session details** says
  which.

Each session card shows the subject, a type label, the **Study** and **Break** times (with the
number of breaks), its note if it has one, and the **Time range**. On a stopwatch session the label
is the type you chose (**Pass 2**, question practice...); on a card session it is **Session N**,
the Nth session of that subject that day.

The **•••** button left of the card:

- Stopwatch session: **Edit**, **Session details**, **Delete session**. Deleting is permanent; if
  it was the day's only study, the day drops out of your streak.
- Card session: **Go to this deck** (opens the deck's overview) and **Session details** (cards,
  answers, deck). Card sessions come from your answers, so they cannot be edited or deleted.

If you did not study yesterday, it says "No study this day!", so a gap in your streak is easy to
see.

<a id="add-session"></a>
## Adding a session by hand

If you forgot to start the stopwatch, add the session afterwards:

1. Tap **Add Session** next to the **Recent Study** heading; **Add a Past Session** opens.
2. Choose the subject and type with **Subject** and **Type**, as when you start the stopwatch.
3. Tap **Start** and **End**: date and time wheels open at the bottom; **Done** takes the time you
   chose and **Cancel** leaves the field as it was. The sheet opens on the part of the last
   hour no other session takes up, or on the free hour before it.
4. Enter the **Breaks** and, minute by minute, the **Total break**; **Study time** under them shows
   what is left. Add a **Study Note** if you like
   (up to 100 characters; the counter shows how many are left).
5. Tap **Add Session**.

The study time is the time from start to end less the total break. A session cannot end in the
future or be longer than 24 hours (the date wheel starts 24 hours back); its breaks cannot be longer than that span and must leave at
least five minutes of study. Entering break time sets the breaks to one, and setting the breaks to
zero clears the break time. Anything wrong
is shown under the button. If the session's time overlaps another stopwatch session or the running
stopwatch, **Sessions overlap** names the other session and the session is not added, so the same
time is never counted twice. Overlapping card sessions is allowed. A session added by hand counts
that day for the **Study streak**. The 24-hour limit is for adding only: a saved session's start and
end can be corrected with **•••** › **Edit** however old it is.

To change an existing session, use **•••** › **Edit**, which opens the same sheet (**Edit Your
Session**). If you leave its start, end and breaks alone, the times it measured are kept to the
second, and a session whose start and end you leave alone is not checked for overlaps again.

<a id="daily-goal"></a>
## Daily goal and total time

The ring's **Total Study Time** for today adds up:

- the time spent on card answers (each answer counted up to the **Maximum answer time**),
- the stopwatch sessions you saved,
- a stopwatch started today that is still running.

Cards you answer while the stopwatch runs are not counted twice. Cards you answer on a break are
not part of the stopwatch's time, so they count as card study of their own. For this the session
also records when its breaks were taken; a session added by hand, or one whose break total you
changed, has no such record, and its whole span counts as the stopwatch's.

If the phone's clock is set back, the stopwatch does not stand still: it keeps the time it has
counted and goes on from the new time. On Statistics, **Today** ›
**Time** counts card answers only and follows the selected deck, so the total here is usually
higher. The day changes at the **Start of next day** hour.

Change the **Daily Goal** in half-hour steps with **−** and **+** next to the ring (00:30 to 16:00,
default 08:00). The same setting is in **Stopwatch settings** behind the gear button. While the
stopwatch runs, today's total and the goal are in **Today** and **Goal** at the top, with the bar
under them showing your progress.

<a id="plan"></a>
## Today's plans

The plans from **Study Planning** that fall on today appear as cards under today's sessions:

- A card shows the subject, the type and the time **Left** (for example **Left: 8 h**): the planned
  time less what you have studied of that subject today, a running stopwatch included. Once it is
  covered, it says **Done ✓**. The plan's hours are under the card. In the Study Calendar, other
  days' plan cards show the **Planned** time.
- **Start**, next to the time left, starts the stopwatch on the plan's subject and type. If another
  subject is running, **Switch subject** asks first; **OK** saves the running session and starts
  the plan. The stopwatch starts in the mode you last chose on **Start Studying**. A running
  session shorter than five minutes is not saved: the confirmation says so, and **Delete and
  start** drops it. While you study the same subject, the button is hidden. With VoiceOver, **Start** is
  among the card's actions.
- The gear left of the card, and the card itself, open **Study Planning**.

With no plans at all, today shows **You have no study plan!** ("Create a study plan and let
TusAnkim tell you what to study each day."); **Create** opens the plan wizard.
With plans for other days only, the card says **Nothing planned for today!** and **Plans** opens
them.

<a id="exam-date"></a>
## Exam date

The hourglass label to the right of the **Today** heading counts down to the TUS you are aiming
for: **45 days left**, and **Exam day** on the day itself. Until you choose one, the nearest TUS (on
ÖSYM's calendar) is chosen. Tap the label to open **Your target TUS**: pick one of the listed TUS
dates, or set your own with **Another date**. Days are counted by study day: the count drops at the same hour as **Today** (the day change,
04:00 by default). **Hide** leaves only
the hourglass in the label's place; tap it to show the days again.

<a id="reminders"></a>
## Study and break reminders
<!-- In the app: Stopwatch › bell button in the header › Reminders sheet (components/stopwatch/StopwatchAlertsSheet.tsx) -->

Choose block lengths in **Start studying**: study blocks range from 15 to 150 minutes,
breaks offer 1, 3, 5, then five-minute steps up to 150. **Free** mode has no time limit or block reminders.
The running **Sessions** program can also be edited and extended on its live card.

On the **Reminders** sheet (bell button), the **Study and break reminders** switch (on by default)
controls notifications. While it is on, the iPhone shows "Study time is up, time for a break!" when
a block ends and "Your break is over, time to study!" when a break ends; tapping the notification
opens the Stopwatch.

- An early break preserves the current block's remaining study time. In **Sessions** mode,
  reminders for the later study blocks are scheduled as well; pausing, editing or finishing
  replaces the pending reminders.
- After the last session of a **Sessions** program, the notification says "Your study program is
  complete".
- If you stay on a break, you are reminded again 1, 3 and 5 minutes after it ends ("Your break ran
  1 minute over!"). **Resume** removes the reminders still pending.
- The iPhone asks for notification permission when you first start a session with set times, or when
  you turn the switch on. If notifications arrive quietly, each reminder also shows on the screen
  while the Stopwatch is open. If reminders are already on but
  permission has not been requested, tap **Allow notifications**. If notifications are turned off for the
  app, the sheet says so and shows **Open Settings**; the bell is dimmed, and while the Stopwatch
  screen is open each reminder shows as a notice at its top, closed with **OK**.
- Even with reminders off, the running session's card tells you when a block is over.

> **In the web version:** Reminders arrive while the app is open in a browser tab, on any page; the
> browser asks for permission.

<a id="background"></a>
## When you leave the app

The stopwatch keeps running if you leave the screen, lock the phone or close the app; the time is
worked out from when it started, so nothing is lost. If you are on a break, break time keeps
counting too.

- On iPhone a running stopwatch also shows on the Lock Screen and, on models that have it, in the
  Dynamic Island (see [The stopwatch on the Lock Screen](#lock-screen)). It never stops by itself. If
  you forgot to finish, it asks after four untouched hours (see [Finishing](#finish)); for a shorter
  slip, finish the session and correct its time with **•••** › **Edit**.
- A session belongs to the study day it started on. A stopwatch started before the day turned and
  still running stays at the top of **Today**, but its time counts on the day it started: it is
  not added to **Today**'s total, so finishing it never takes time off today.
- Saved sessions and your stopwatch settings are included in TusAnkim backups; a stopwatch that is
  still running is not. See [Backups and maintenance](15-backups-and-maintenance.md).

<a id="lock-screen"></a>
### The stopwatch on the Lock Screen

While the stopwatch runs, the Lock Screen shows the subject, the running time and the time the block
ends. On a break it counts the break and keeps your study time so far beside it. When the block or the
break is over, **Study time is up** or **Your break is over** takes the place of the end time. Tap it
to open the Stopwatch; it goes away when you **Finish** the session.

- If you swipe it away, the stopwatch keeps running, and it comes back with your next break or study
  block.
- iPhone removes it by itself after eight hours at the latest. The stopwatch is not affected.
- To turn it off, use the **Live Activities** switch for TusAnkim in the iPhone's **Settings** app.
  Only the subject and the times appear on the Lock Screen, never your study note.

<a id="study-calendar"></a>
## Study Calendar
<!-- In the app: the new ⓘ in the Study Calendar header (app/study-calendar.tsx:327-334), "Learn more" link of its info sheet → this section -->

Open it with the calendar button in the Stopwatch's header, the **Your Study Calendar** card under
the timeline, or the **Study Calendar** card of the study tools button.

- At the top are the **Weekly** / **Monthly** / **Range** views and the previous and next arrows; the calendar
  opens on **Weekly** with the list at today. Tap a day to scroll the list below to it; tap a dimmed
  day of the neighbouring month to switch to that month.
- In **Weekly** view a chart under the days shows the hours studied on each day.
- Under each day is its total study time as `H:MM`; see [Day totals](#day-totals).
- Below the calendar is every day of the month or week shown, oldest first: its sessions, then
  its plans. A day up to today without study says **No study this day!**, and a day from today on
  with nothing planned says **Nothing planned!**. Today and yesterday read **Today** and
  **Yesterday**. As you
  scroll the list, the day at its top is marked on the calendar; in **Range** view the day strip
  moves to it.
- The **•••** menu: **Go to this deck** on card sessions (opens the deck's overview);
  **Session details** and **Open this day in the weekly view** on all sessions; **Edit** and
  **Delete session** on stopwatch sessions.
- The chart icon at the top right opens **Statistics**; the study tools button at the bottom right
  opens the Stopwatch.

A stopwatch that is still running is added to the calendar once you finish it.

<a id="card-sessions"></a>
## How card sessions are made

Card sessions are made from your answers automatically:

- Answers are grouped by day and by top-level deck: a card in `Pharmacology::Autonomic` goes into a
  "Pharmacology" session. In the ready-made TUS package the subject is the deck right below the
  package: a card under `TUS Kartları::Pediatri` goes into a "Pediatri" session. Cards answered in
  a filtered deck or Custom Study count under their own deck.
- If more than 30 minutes pass between two answers, a new session starts.
- **Study** is the time spent on answers (each counted up to the **Maximum answer time**);
  **Break** is the idle time between answers within the session. In mixed study, the time spent on
  other subjects' cards or on the stopwatch in between is not counted as a break.
- Answers you give during a saved stopwatch session count inside that session and do not show up as
  a separate card session.

Example: you answered Pharmacology cards between 09:00 and 09:40 and spent 25 minutes on the
answers in total. The session shows **Study 25m** and **Break 15m**.

<a id="day-totals"></a>
## Day totals

The time under each day in the calendar is the sum of that day's **Study** times from card sessions
and stopwatch sessions; breaks are not included. On Statistics, the **Reviews › Time** chart counts
card answers only. Dimmed days of neighbouring months show no total.

## Related topics

- [Statistics](12-statistics.md)
- [Studying](05-studying.md)
- [Key concepts](02-key-concepts.md#study-day)
- [Backups and maintenance](15-backups-and-maintenance.md)

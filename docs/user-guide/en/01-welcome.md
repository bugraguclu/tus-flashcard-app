---
id: welcome
title: What is TusAnkim?
summary: What TusAnkim is for, where your data is kept and how to use this guide.
order: 1
web_path: /en/help/what-is-tusankim
app_help: help?article=welcome
app_screens:
  - "Help center opening article — app/help.tsx (new)"
  - "Settings › About — components/settings/SettingsScreen.tsx (renderAbout)"
verified_against: local d6b3cf3 (2026-11-27; content audit, docs/claims/start-help-claims.md)
---

# What is TusAnkim?

TusAnkim is a flashcard app made for people preparing for TUS, the Turkish medical specialty exam.
Its spaced-repetition scheduler plans cards from your answers and settings; it does not measure
the exact moment you will forget. You can
write your own cards, import decks you made in Anki, or install the ready-made TUS card pack for
free.

<a id="what-you-can-do"></a>
## What you can do

- **Study:** You see the question on a card, reveal the answer and tell the app how well you
  remembered with a grading button. The app uses your answer to work out when the card comes
  back. See [Studying](05-studying.md).
- **Write cards:** Formatting, images, audio recordings, drawing on photos and fill-in-the-blank
  (cloze) cards are supported. Besides classic cards you can write five-option questions, as in
  the TUS. See [Adding and editing cards](08-adding-and-editing.md) and
  [Five-option questions](08-adding-and-editing.md#multiple-choice).
- **Organize decks:** You can sort cards into subject and topic decks and subdecks, and give each
  deck its own study settings. See [Decks](04-decks.md) and [Deck options](06-deck-options.md).
- **Search and act on many cards at once:** In the **Card Browser** you can search all your
  cards and tag, flag, move or suspend them. Some editing and moving operations are restricted
  for ready-made TUS cards.
  See [Card Browser and search](10-browser-and-search.md).
- **Track your progress:** Statistics, your daily streak, the study calendar and the
  **Stopwatch**, which measures how long you study. See [Statistics](12-statistics.md) and
  [Stopwatch and study calendar](13-stopwatch-and-calendar.md).
- **Exchange data with Anki:** You can import/export supported personal `.apkg` and `.colpkg`
  packages and text files; the ready-made TUS pack and its progress are not exported.
  See format and scope limits in [Import and export](14-import-export.md) and
  [Using TusAnkim with Anki](19-using-with-anki.md).

<a id="your-data"></a>
## Where is your data kept?

- Your collection is in a local database on iPhone or browser storage in the web preview. You can
  study without an account. Builds configured with an account server offer optional accounts that
  send name, email and account information to that server. Cards and study history reach the
  server, and sync between iPhone and web, only after you choose **Turn on sync** on the
  **Account** screen (the first row of **Settings**). The photos and audio in your notes sync too;
  the content and pictures of the ready-made TUS pack are not sent, only your progress on its cards
  and the text of the ones you edit.
- Local study with installed cards works **offline**. Web first load/caching and downloading the
  ready-made pack may need internet; account operations and sync also use the network.
- **Delete App on iPhone** removes the app's local collection; **Offload App** is a different
  operation that preserves data. Export personal cards and keep backups outside the device before
  deleting the app.
- Without sync turned on, you move your cards to another device by exporting your collection and
  importing it on the other device.
  See [Import and export](14-import-export.md).
- With automatic backups enabled, changes are backed up locally at the configured interval and
  an eligible study window. You can also save personal cards as `.colpkg` with **⋮ › Export**;
  this file does not contain the ready-made TUS pack, its progress or all application data.
  See [Backups and maintenance](15-backups-and-maintenance.md#share-backup).

> **In the web version:** There is also a preview of the app that runs in the browser
> (`tusankim.vercel.app`). Unless sync is turned on, the collection lives only in browser storage,
> so clearing site data can lose it. The web preview does not validate every iPhone device behavior;
> iPhone is the sole release target.

<a id="tus-card-pack"></a>
## The ready-made TUS card pack

The deck list offers an optional pack with 9,575 cards across 11 basic/clinical study areas and
the **Deneme ve Soru** group. The pack comes with the Çalışma Kartları plan
(a one-off 2,000 TL); personal cards are protected during installation. See [TUS card pack](17-tus-card-pack.md).

<a id="important"></a>
## Good to know

- **For education only.** TusAnkim and the cards in it are for learning and exam preparation
  only. They are not medical advice, diagnosis, treatment recommendations or clinical decision
  support. For clinical decisions, rely on current official sources and qualified healthcare
  professionals.
- **An independent project.** TusAnkim works with Anki packages but is not part of Anki. It is not
  affiliated with or endorsed by Anki or Ankitects. Places where the app behaves differently from
  Anki are marked in this guide with **Different from Anki** notes.
- **Language:** The app is available in Turkish and English. You change the language under
  **Settings › General › Language**.

<a id="using-this-guide"></a>
## Using this guide

- In the web guide, use the **In this guide** menu and expandable topic groups. In the app, the
  whole guide opens from **⋮ › Help Center** on the Decks screen and from **Settings › About ›
  Help and user guide**. Some screens have **?** buttons with a short explanation and a
  **Learn more** link to the matching article.
- If you are just starting, read [Key concepts](02-key-concepts.md) and then
  [Quick start](03-quick-start.md).
- If something goes wrong, see [FAQ and troubleshooting](20-faq.md). If you cannot find a
  solution there, you can write to us through the **Settings › About › Support** link. Do not put
  personal health information or passwords in a support request.

## Related topics

- [Key concepts](02-key-concepts.md)
- [Quick start](03-quick-start.md)
- [Using TusAnkim with Anki](19-using-with-anki.md)
- [Glossary](21-glossary.md)

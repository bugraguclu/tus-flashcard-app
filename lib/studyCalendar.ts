// Study calendar ("Çalışma Takvimi"): day totals and study sessions from two sources — answers in
// the review log, and the Kronometre's stopwatch and hand-entered sessions.
//
// The whole aggregation is a pure function of plain rows so it can be unit tested without a
// database. The fetch functions below are the only parts that touch SQL.

import { dayNumberToYmd, localDayNumber, nextRolloverMs, ymdToLocalDayNumber } from './ankiState';
import { getBkaCatalogRootDeckName } from './bkaCatalog';
import { getDB } from './db';
import type { SupportedLocale } from './i18n';
import { formatStudyTotal, studySubjectKey, type RunningStopwatch, type StudyKind, type StudySessionRecord, type StudySessionSource } from './stopwatch';
import { studySpans } from './studyBreakSpans';
import { fetchStudySessionsBetween } from './stopwatchStore';

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;

/**
 * Idle time that ends a study session.
 *
 * Two consecutive answers for the same subject on the same study day belong to the same session
 * when the gap between them is at or below this threshold; a longer gap starts a new session.
 * Thirty minutes is the same order of magnitude as a real study break and is comfortably longer
 * than any single answer (the reviewer caps one answer at the deck's max-answer-time, 60s by
 * default), so an ordinary pause to think never splits a session.
 */
export const SESSION_GAP_MS = 30 * MINUTE_MS;

/** One answer, as stored in `revlog`, joined to the deck it was answered in. */
export interface StudyReviewRow {
    /** Epoch ms at which the answer was recorded (`revlog.id`). */
    atMs: number;
    /** Time spent on the answer (`revlog.time`), already clamped to the deck's max answer time. */
    timeMs: number;
    cardId: number;
    /** Full deck name, e.g. `TUS::Mikrobiyoloji::Viroloji`. */
    deckName: string;
}

/**
 * One study session: a run of answers for a single subject with no long idle gap, or a session the
 * Kronometre recorded.
 *
 * Time accounting, chosen so the three figures are always consistent:
 * - `studyMs` ("Çalışma") is the sum of the answers' own durations — the active study time.
 * - `spanMs` is the session's wall-clock span, from the moment the first answer was started
 *   (`atMs - timeMs`) to the moment the last one was recorded, never shorter than `studyMs`.
 * - `breakMs` ("Mola") is the idle remainder inside that span: neither this subject's answers nor
 *   other study. Mixed reviews answer several subjects in turn, so their sessions overlap; the
 *   minutes spent on Pediatri are study, not a break from Patoloji.
 *
 * `studyMs + breakMs` is therefore `spanMs` for a session nothing else was studied during, and
 * less for one that shared its time. Both parts are never negative. A Kronometre session counts
 * what its stopwatch measured, and its span is the time between start and stop.
 */
export interface StudySession {
    /** Stable list key. */
    key: string;
    /** `cards` sessions are derived from answers; the others come from the Kronometre. */
    source: 'cards' | StudySessionSource;
    /** Study day the session belongs to, respecting the collection's rollover hour. */
    dayNumber: number;
    /** Top-level deck name, e.g. `Mikrobiyoloji` — TusBuddy groups the timeline by subject. */
    subject: string;
    /** Full deck name of the session's first answer; the "jump to this deck" target. Empty for a Kronometre session. */
    deckName: string;
    /** Start of the first answer. */
    startMs: number;
    /** Timestamp of the last answer. */
    endMs: number;
    spanMs: number;
    studyMs: number;
    breakMs: number;
    reviewCount: number;
    /** Distinct cards answered in the session. */
    cardCount: number;
    /** 1-based index of this session among the subject's sessions that day ("N. Tekrar"). */
    repeatIndex: number;
    /** A Kronometre session's pass through its subject ("N. Tekrar"); null for card sessions. */
    pass: number | null;
    /** A Kronometre session's type ("Tür"); null for card sessions. */
    kind: StudyKind | null;
    /** Breaks a Kronometre session recorded ("Mola Sayısı"); null for card sessions. */
    breakCount: number | null;
    /** A Kronometre session's note ("Çalışma Notu"); empty when there is none. */
    note: string;
    /** The `study_sessions` row behind a Kronometre session; null for card sessions. */
    recordId: number | null;
}

/** A day of the timeline: its sessions plus the day's total active study time. */
export interface StudyDayGroup {
    dayNumber: number;
    /** YYYY-MM-DD of the study day. */
    ymd: string;
    studyMs: number;
    sessions: StudySession[];
}

/** One cell of the calendar grid. */
export interface CalendarCell {
    dayNumber: number;
    year: number;
    /** 0-based, as in `Date#getMonth`. */
    month: number;
    day: number;
    /** False for the leading/trailing days borrowed from the neighbouring months. */
    inRange: boolean;
}

export interface StudyCalendarAggregate {
    /** Timeline groups, oldest study day first, containing only days that have sessions. */
    days: StudyDayGroup[];
    /** Total active study time per study day number, for the calendar cells. */
    totalsByDay: Map<number, number>;
}

/**
 * The part of a running stopwatch's study time that Today's total counts.
 *
 * A running stopwatch is what the learner is doing now, so its card sits at the top of Today even
 * when it was started before the day turned. Its time counts where its session will be filed: on
 * the day it began, as every session is. One started today adds its study time to Today; one
 * started before the day turned adds nothing, so finishing it never takes time back off Today.
 */
export function liveStudyMsToday(startedAtMs: number, studyMs: number, nowMs: number, rolloverHour: number): number {
    const dayStartMs = nextRolloverMs(nowMs, rolloverHour) - DAY_MS;
    return startedAtMs >= dayStartMs ? Math.max(0, studyMs) : 0;
}

/**
 * The "subject"/ders a card session is attributed to: the deck's top-level name.
 *
 * The ready-made TUS package keeps every course under one root (`TUS Kartları::Pediatri::…`). That
 * root holds the courses, it is not one of them: with it as the subject, a morning of Pediatri and
 * an afternoon of Anatomi were one session called "TUS Kartları", and a planned Pediatri block
 * never saw the cards studied for it. Below `containerRoot` the course is the subject.
 *
 * TUS's two tests are groups of courses too (`TUS Kartları::Temel Bilimler::Anatomi`, and the
 * starter decks' `Temel Bilimler::Anatomi`): the deck under one of them is the course. Without
 * this an hour of Anatomi was logged as "Temel Bilimler" and merged with Biyokimya's.
 */
const COURSE_GROUPS = new Set(['Temel Bilimler', 'Klinik Bilimler']);

export function subjectOfDeck(deckName: string, containerRoot?: string | null): string {
    const parts = (deckName ?? '').split('::').map((part) => part.trim());
    let at = containerRoot && parts[0] === containerRoot.trim() && parts[1] ? 1 : 0;
    if (COURSE_GROUPS.has(parts[at] ?? '') && parts[at + 1]) at += 1;
    const head = parts[at];
    return head && head.length > 0 ? head : (deckName ?? '');
}

function toYmd(year: number, month: number, day: number): string {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function cellFor(date: Date, inRange: boolean, rolloverHour: number): CalendarCell {
    const year = date.getFullYear();
    const month = date.getMonth();
    const day = date.getDate();
    return {
        year,
        month,
        day,
        // Reuse the collection's day math rather than re-deriving it here.
        dayNumber: ymdToLocalDayNumber(toYmd(year, month, day), 0, rolloverHour),
        inRange,
    };
}

/** Days from Monday back to the given weekday (`Date#getDay`, 0 = Sunday). */
function daysSinceMonday(weekday: number): number {
    return (weekday + 6) % 7;
}

/**
 * Monday-first month grid: whole weeks covering `month`, with the leading/trailing days of the
 * neighbouring months marked `inRange: false`.
 */
export function buildMonthGrid(year: number, month: number, rolloverHour: number): CalendarCell[] {
    const first = new Date(year, month, 1);
    const gridStart = new Date(year, month, 1 - daysSinceMonday(first.getDay()));
    const lastDay = new Date(year, month + 1, 0).getDate();
    const last = new Date(year, month, lastDay);
    const trailing = 6 - daysSinceMonday(last.getDay());

    const cells: CalendarCell[] = [];
    const total = daysSinceMonday(first.getDay()) + lastDay + trailing;
    for (let i = 0; i < total; i += 1) {
        const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        cells.push(cellFor(date, date.getMonth() === month && date.getFullYear() === year, rolloverHour));
    }
    return cells;
}

/** Monday-first single week containing the given date. Every cell is in range. */
export function buildWeekGrid(
    year: number,
    month: number,
    day: number,
    rolloverHour: number,
): CalendarCell[] {
    const anchor = new Date(year, month, day);
    const start = new Date(year, month, day - daysSinceMonday(anchor.getDay()));
    const cells: CalendarCell[] = [];
    for (let i = 0; i < 7; i += 1) {
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        cells.push(cellFor(date, true, rolloverHour));
    }
    return cells;
}

/**
 * Epoch-ms window to query for a grid. Deliberately one day wider on each side: the exact study
 * day of a review is decided by `localDayNumber` during aggregation, so the query only has to be
 * a superset of the grid, never an exact boundary computation.
 */
export function calendarQueryRangeMs(cells: CalendarCell[]): { startMs: number; endMs: number } {
    if (cells.length === 0) return { startMs: 0, endMs: 0 };
    const first = cells[0]!;
    const last = cells[cells.length - 1]!;
    return {
        startMs: new Date(first.year, first.month, first.day).getTime() - DAY_MS,
        endMs: new Date(last.year, last.month, last.day).getTime() + 2 * DAY_MS,
    };
}

interface AggregateOptions {
    rolloverHour: number;
    /** Study day numbers to keep. Reviews outside it are dropped (the query window is wider). */
    dayNumbers: Set<number>;
    /** Overridable for tests; defaults to `SESSION_GAP_MS`. */
    gapMs?: number;
    /** Kronometre sessions in or around the window. */
    timerSessions?: StudySessionRecord[];
    /**
     * A stopwatch still running: answers in its study time already count towards it, while those
     * on its breaks, the one it may be on now included, are card sessions of their own.
     */
    running?: RunningStudyTime | null;
    /** The installed TUS package's root deck, whose subdecks are the subjects (see `subjectOfDeck`). */
    catalogRootDeckName?: string | null;
}

interface TimeSpan {
    startMs: number;
    endMs: number;
}

/** What the calendar needs of a running stopwatch: when it started and when it was on a break. */
export type RunningStudyTime = Pick<RunningStopwatch, 'startedAtMs' | 'phase' | 'phaseStartedAtMs' | 'breakSpans'>;

/** The running stopwatch's study time so far, open-ended while it studies. */
function runningStudySpans(running: RunningStudyTime): TimeSpan[] {
    const breaks = [
        ...(running.breakSpans ?? []),
        ...(running.phase === 'break' ? [{ startMs: running.phaseStartedAtMs, endMs: Number.POSITIVE_INFINITY }] : []),
    ];
    return studySpans(running.startedAtMs, Number.POSITIVE_INFINITY, breaks);
}

/** Sort spans and merge the ones that overlap, so a lookup can binary-search them. */
function mergeSpans(spans: TimeSpan[]): TimeSpan[] {
    const sorted = spans
        .filter((span) => Number.isFinite(span.startMs) && span.endMs >= span.startMs)
        .sort((a, b) => a.startMs - b.startMs);
    const merged: TimeSpan[] = [];
    for (const span of sorted) {
        const last = merged[merged.length - 1];
        if (last && span.startMs <= last.endMs) last.endMs = Math.max(last.endMs, span.endMs);
        else merged.push({ ...span });
    }
    return merged;
}

/** How much of a range the merged spans cover; the running total makes each question a search. */
function coveredTimeWithin(spans: TimeSpan[]): (startMs: number, endMs: number) => number {
    const before: number[] = [0];
    for (const span of spans) before.push(before[before.length - 1]! + (span.endMs - span.startMs));
    const coveredUntil = (atMs: number) => {
        // The first span that starts after `atMs`.
        let low = 0;
        let high = spans.length;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (spans[middle]!.startMs <= atMs) low = middle + 1;
            else high = middle;
        }
        if (low === 0) return 0;
        const last = spans[low - 1]!;
        return before[low - 1]! + Math.min(atMs, last.endMs) - last.startMs;
    };
    return (startMs, endMs) => Math.max(0, coveredUntil(endMs) - coveredUntil(startMs));
}

function isInsideSpans(atMs: number, spans: TimeSpan[]): boolean {
    let low = 0;
    let high = spans.length - 1;
    while (low <= high) {
        const middle = (low + high) >> 1;
        const span = spans[middle]!;
        if (atMs < span.startMs) high = middle - 1;
        else if (atMs > span.endMs) low = middle + 1;
        else return true;
    }
    return false;
}

/**
 * Group reviews into per-subject sessions and per-day totals, then add the Kronometre's sessions.
 *
 * Rows may arrive in any order. Sessions are split whenever the idle gap between one answer and
 * the start of the next exceeds the threshold, and are numbered per subject per day.
 *
 * An answer given while a stopwatch was counting study is already part of that stopwatch's study
 * time, so it is left out of the card sessions instead of being counted twice. An answer given on
 * one of its breaks is not: the break is not study time, so the cards studied then count on
 * their own. A session entered by hand, or saved before break times were kept, covers its whole
 * span: the learner said what they did in that time.
 */
export function aggregateStudyCalendar(
    rows: StudyReviewRow[],
    options: AggregateOptions,
): StudyCalendarAggregate {
    const gapMs = options.gapMs ?? SESSION_GAP_MS;
    const { rolloverHour, dayNumbers } = options;
    const timerSessions = options.timerSessions ?? [];
    const coveredSpans = mergeSpans([
        ...timerSessions.flatMap(({ startMs, endMs, breakSpans }) => studySpans(startMs, endMs, breakSpans)),
        ...(options.running ? runningStudySpans(options.running) : []),
    ]);

    // Bucket by study day + subject, so a session never spans a rollover boundary or two subjects.
    const buckets = new Map<string, { dayNumber: number; subject: string; rows: StudyReviewRow[] }>();
    for (const row of rows) {
        if (!Number.isFinite(row.atMs)) continue;
        if (isInsideSpans(row.atMs, coveredSpans)) continue;
        const dayNumber = localDayNumber(row.atMs, rolloverHour);
        if (!dayNumbers.has(dayNumber)) continue;
        const subject = subjectOfDeck(row.deckName, options.catalogRootDeckName);
        const key = `${dayNumber}|${subject}`;
        const bucket = buckets.get(key);
        if (bucket) bucket.rows.push(row);
        else buckets.set(key, { dayNumber, subject, rows: [row] });
    }

    // Every answer's own time and every stopwatch's: what a card session's break must leave out.
    const studiedWithin = coveredTimeWithin(mergeSpans([
        ...coveredSpans,
        ...rows.map((row) => ({ startMs: row.atMs - Math.max(0, row.timeMs), endMs: row.atMs })),
    ]));

    const sessions: StudySession[] = [];
    for (const bucket of buckets.values()) {
        const ordered = [...bucket.rows].sort((a, b) => a.atMs - b.atMs || a.cardId - b.cardId);
        let run: StudyReviewRow[] = [];
        const runs: StudyReviewRow[][] = [];
        for (const row of ordered) {
            const previous = run[run.length - 1];
            const idleMs = previous
                ? Math.max(0, row.atMs - Math.max(0, row.timeMs) - previous.atMs)
                : 0;
            if (previous && idleMs > gapMs) {
                runs.push(run);
                run = [];
            }
            run.push(row);
        }
        if (run.length > 0) runs.push(run);

        runs.forEach((runRows, index) => {
            sessions.push(buildSession(runRows, bucket.dayNumber, bucket.subject, index + 1, studiedWithin));
        });
    }

    for (const record of timerSessions) {
        // A Kronometre session belongs to the study day it started on, as one answer does.
        const dayNumber = localDayNumber(record.startMs, rolloverHour);
        if (dayNumbers.has(dayNumber)) sessions.push(timerSession(record, dayNumber));
    }

    sessions.sort((a, b) => a.startMs - b.startMs);

    const totalsByDay = new Map<number, number>();
    const groups = new Map<number, StudyDayGroup>();
    for (const session of sessions) {
        totalsByDay.set(session.dayNumber, (totalsByDay.get(session.dayNumber) ?? 0) + session.studyMs);
        const group = groups.get(session.dayNumber);
        if (group) {
            group.sessions.push(session);
            group.studyMs += session.studyMs;
        } else {
            groups.set(session.dayNumber, {
                dayNumber: session.dayNumber,
                ymd: dayNumberToYmd(session.dayNumber, rolloverHour),
                studyMs: session.studyMs,
                sessions: [session],
            });
        }
    }

    return {
        days: [...groups.values()].sort((a, b) => a.dayNumber - b.dayNumber),
        totalsByDay,
    };
}

function buildSession(
    rows: StudyReviewRow[],
    dayNumber: number,
    subject: string,
    repeatIndex: number,
    studiedWithin: (startMs: number, endMs: number) => number,
): StudySession {
    const first = rows[0]!;
    const last = rows[rows.length - 1]!;
    const studyMs = rows.reduce((sum, row) => sum + Math.max(0, row.timeMs), 0);
    const startMs = first.atMs - Math.max(0, first.timeMs);
    const endMs = last.atMs;
    // Clamped so a mid-session clock change or overlapping answer can never yield a negative break.
    const spanMs = Math.max(endMs - startMs, studyMs);
    const cardIds = new Set<number>();
    for (const row of rows) cardIds.add(row.cardId);

    return {
        key: `${dayNumber}:${subject}:${repeatIndex}:${first.atMs}`,
        source: 'cards',
        dayNumber,
        subject,
        deckName: first.deckName,
        startMs,
        endMs,
        spanMs,
        studyMs,
        breakMs: spanMs - Math.max(studyMs, Math.min(spanMs, studiedWithin(startMs, endMs))),
        reviewCount: rows.length,
        cardCount: cardIds.size,
        repeatIndex,
        pass: null,
        kind: null,
        breakCount: null,
        note: '',
        recordId: null,
    };
}

function timerSession(record: StudySessionRecord, dayNumber: number): StudySession {
    return {
        key: `timer:${record.id}`,
        source: record.source,
        dayNumber,
        subject: record.subject,
        deckName: '',
        startMs: record.startMs,
        endMs: record.endMs,
        spanMs: record.endMs - record.startMs,
        studyMs: record.studyMs,
        breakMs: record.breakMs,
        reviewCount: 0,
        cardCount: 0,
        repeatIndex: record.pass,
        pass: record.pass,
        kind: record.kind,
        breakCount: record.breakCount,
        note: record.note,
        recordId: record.id,
    };
}

/**
 * The Kronometre's "Son Çalışmaların": today and the days before it, newest day first, each
 * with its latest session first, as TUSBuddy's stopwatch lists them. Days without study are kept,
 * so the timeline can say so instead of skipping them.
 */
export function recentStudyDays(
    aggregate: StudyCalendarAggregate,
    todayDayNumber: number,
    dayCount: number,
): { dayNumber: number; studyMs: number; sessions: StudySession[] }[] {
    const byDay = new Map(aggregate.days.map((day) => [day.dayNumber, day]));
    return Array.from({ length: Math.max(0, dayCount) }, (_, index) => {
        const dayNumber = todayDayNumber - index;
        const day = byDay.get(dayNumber);
        return { dayNumber, studyMs: day?.studyMs ?? 0, sessions: [...(day?.sessions ?? [])].reverse() };
    });
}

/**
 * Study time per subject in a list of sessions, keyed by `studySubjectKey`, so a day's planned
 * blocks can count what has been studied of them.
 */
export function studyMsBySubject(sessions: readonly Pick<StudySession, 'subject' | 'studyMs'>[]): Map<string, number> {
    const totals = new Map<string, number>();
    for (const session of sessions) {
        const key = studySubjectKey(session.subject);
        totals.set(key, (totals.get(key) ?? 0) + Math.max(0, session.studyMs));
    }
    return totals;
}

// --- Formatting ---

/** Calendar-cell total: `H:MM`. Empty string for a day with no study, so the cell stays bare. */
export function formatDayTotalHhMm(ms: number): string {
    if (!Number.isFinite(ms) || ms <= 0) return '';
    // Under a minute still counts as a minute: "0:00" on a studied day reads as no study.
    const minutes = Math.max(1, Math.floor(ms / MINUTE_MS));
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * Session duration in the Kronometre's one way of writing time (`formatStudyTotal`): `1 sa 39 dk`,
 * `36 dk`, `2 sa`, `0 dk` (`1 h 39 min`, `36 min`, `2 h`).
 *
 * A real but sub-minute duration is reported in seconds (`45 sn` / `45 s`) rather than floored to
 * `0 dk`, which would make a short session indistinguishable from no study at all. Only a true
 * zero — the common case for the "Mola" column — renders as `0 dk`, as TusBuddy does.
 */
export function formatSessionDuration(ms: number, locale: SupportedLocale): string {
    const safeMs = Number.isFinite(ms) && ms > 0 ? ms : 0;
    if (safeMs > 0 && safeMs < MINUTE_MS) return `${Math.max(1, Math.floor(safeMs / 1000))} ${locale === 'tr' ? 'sn' : 's'}`;
    return formatStudyTotal(safeMs, locale);
}

/** Local wall clock as `HH:MM`. */
export function formatClockHhMm(atMs: number): string {
    const date = new Date(atMs);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// --- SQL access (the only impure part) ---

interface StudyReviewSqlRow {
    atMs: number;
    timeMs: number;
    cardId: number;
    deckName: string | null;
}

/**
 * Read the answers in a window, attributed to the deck that owns the card.
 *
 * A card sitting in a filtered deck (Custom Study and friends) has `deckId` pointing at the
 * filtered deck and its home deck in `odid`, which lives in the card JSON rather than in a
 * mirrored column. Attributing by `deckId` alone would file every Custom Study answer under the
 * filtered deck's name instead of the subject the learner actually studied, so the home deck
 * wins whenever it still exists. `odid` can name a deck the user has since deleted, in which
 * case the card's current deck is the best remaining answer; only a review whose card has no
 * surviving deck at all is dropped, because it cannot be attributed to a subject.
 */
export function fetchStudyReviewRows(startMs: number, endMs: number): StudyReviewRow[] {
    if (!(endMs > startMs)) return [];
    const db = getDB();
    const rows = db.getAllSync<StudyReviewSqlRow>(
        `SELECT r.id AS atMs, r.time AS timeMs, r.cardId AS cardId,
                COALESCE(home.name, held.name) AS deckName
         FROM revlog r
         JOIN anki_cards c ON c.id = r.cardId
         LEFT JOIN decks home ON home.id = NULLIF(json_extract(c.data, '$.odid'), 0)
         LEFT JOIN decks held ON held.id = c.deckId
         WHERE r.id >= ? AND r.id <= ? AND r.ease != 0
         ORDER BY r.id ASC`,
        startMs,
        endMs,
    );
    return rows
        .filter((row) => typeof row.deckName === 'string' && row.deckName.length > 0)
        .map((row) => ({
            atMs: row.atMs,
            timeMs: row.timeMs,
            cardId: row.cardId,
            deckName: row.deckName as string,
        }));
}

/** Screen-level loader: read the window a grid covers and aggregate it. */
export function getStudyCalendarSnapshot(
    cells: CalendarCell[],
    rolloverHour: number,
): StudyCalendarAggregate {
    const { startMs, endMs } = calendarQueryRangeMs(cells);
    return aggregateStudyCalendar(fetchStudyReviewRows(startMs, endMs), {
        rolloverHour,
        dayNumbers: new Set(cells.map((cell) => cell.dayNumber)),
        timerSessions: fetchStudySessionsBetween(startMs, endMs),
        catalogRootDeckName: getBkaCatalogRootDeckName(),
    });
}

/**
 * The Kronometre's loader: today and the `dayCount - 1` days before it. Answers given in the
 * study time of the stopwatch still `running` are left to it, whose time the screen adds itself,
 * so today's total never counts them twice; answers on its breaks count as card sessions.
 */
export function getRecentStudySnapshot(
    todayDayNumber: number,
    dayCount: number,
    rolloverHour: number,
    running: RunningStudyTime | null,
): StudyCalendarAggregate {
    const toLocalMidnight = (dayNumber: number) => {
        const [year, month, day] = dayNumberToYmd(dayNumber).split('-').map(Number);
        return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1).getTime();
    };
    const firstDay = todayDayNumber - Math.max(1, dayCount) + 1;
    const startMs = toLocalMidnight(firstDay) - DAY_MS;
    const endMs = toLocalMidnight(todayDayNumber) + 2 * DAY_MS;
    const dayNumbers = new Set<number>();
    for (let day = firstDay; day <= todayDayNumber; day += 1) dayNumbers.add(day);
    return aggregateStudyCalendar(fetchStudyReviewRows(startMs, endMs), {
        rolloverHour,
        dayNumbers,
        timerSessions: fetchStudySessionsBetween(startMs, endMs),
        running,
        catalogRootDeckName: getBkaCatalogRootDeckName(),
    });
}

/**
 * The card sessions of the study days `ymds` (each `YYYY-MM-DD`), for "Çalışma Analizin": the
 * same card time the calendar counts, so the analysis and the calendar give one total. Answers
 * inside a Kronometre session are left to it, as everywhere else.
 */
export function getCardStudySessions(ymds: readonly string[], rolloverHour: number): StudySession[] {
    if (ymds.length === 0) return [];
    const noon = (ymd: string) => {
        const [year, month, day] = ymd.split('-').map(Number);
        return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12).getTime();
    };
    const dayNumbers = new Set(ymds.map((ymd) => localDayNumber(noon(ymd), rolloverHour)));
    const startMs = noon(ymds[0]!) - 2 * DAY_MS;
    const endMs = noon(ymds[ymds.length - 1]!) + 2 * DAY_MS;
    return aggregateStudyCalendar(fetchStudyReviewRows(startMs, endMs), {
        rolloverHour,
        dayNumbers,
        timerSessions: fetchStudySessionsBetween(startMs, endMs),
        catalogRootDeckName: getBkaCatalogRootDeckName(),
    }).days.flatMap((day) => day.sessions).filter((session) => session.source === 'cards');
}

/**
 * The letter on a subject's tile in the Kronometre and its study tools: the subject's own first
 * letter, with no emoji, so every tile reads the same way.
 */
export function studySubjectInitial(subject: string): string {
    const first = (subject ?? '').trim().charAt(0);
    return first ? first.toLocaleUpperCase('tr') : '?';
}

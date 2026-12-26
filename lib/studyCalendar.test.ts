import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';
import { localDayNumber } from './ankiState';

const dbHolder = vi.hoisted(() => ({ db: null as any }));

vi.mock('./db', () => ({ getDB: () => dbHolder.db }));

import {
    SESSION_GAP_MS,
    aggregateStudyCalendar,
    buildMonthGrid,
    buildWeekGrid,
    calendarQueryRangeMs,
    fetchStudyReviewRows,
    formatClockHhMm,
    formatDayTotalHhMm,
    formatSessionDuration,
    getRecentStudySnapshot,
    recentStudyDays,
    studyMsBySubject,
    liveStudyMsToday,
    subjectOfDeck,
    type RunningStudyTime,
    type StudyReviewRow,
} from './studyCalendar';
import { type StudySessionRecord } from './stopwatch';

const ROLLOVER = 4;
const MINUTE = 60_000;

/** An answer recorded at a local wall-clock time, taking `seconds`. */
function review(
    isoLocal: string,
    seconds: number,
    deckName: string,
    cardId = 1,
): StudyReviewRow {
    return {
        atMs: new Date(isoLocal).getTime(),
        timeMs: seconds * 1000,
        cardId,
        deckName,
    };
}

function aggregate(rows: StudyReviewRow[], gapMs?: number) {
    const dayNumbers = new Set(rows.map((row) => localDayNumber(row.atMs, ROLLOVER)));
    return aggregateStudyCalendar(rows, { rolloverHour: ROLLOVER, dayNumbers, gapMs });
}

describe('liveStudyMsToday', () => {
    const at = (iso: string) => new Date(iso).getTime();
    const HOUR = 3_600_000;

    it('is the whole study time of a stopwatch started today', () => {
        expect(liveStudyMsToday(at('2026-10-03T14:00:00'), 50 * 60_000, at('2026-10-03T15:00:00'), ROLLOVER)).toBe(50 * 60_000);
    });

    it('adds nothing to Today for a stopwatch started before the day turned, as its session is filed then', () => {
        // Started 03:30, still running at 04:20 with a 04:00 rollover: the session belongs to yesterday.
        expect(liveStudyMsToday(at('2026-10-03T03:30:00'), 50 * 60_000, at('2026-10-03T04:20:00'), 4)).toBe(0);
        // Left on since 23:00 the evening before, read at 10:00: saved under that evening, so Today
        // does not show six hours that would vanish when it is finished.
        expect(liveStudyMsToday(at('2026-10-02T23:00:00'), 11 * HOUR, at('2026-10-03T10:00:00'), 4)).toBe(0);
        // Past midnight but before the rollover, it is still the same study day.
        expect(liveStudyMsToday(at('2026-10-02T23:00:00'), 2 * HOUR, at('2026-10-03T01:00:00'), 4)).toBe(2 * HOUR);
    });

    it('never counts negative study time', () => {
        expect(liveStudyMsToday(at('2026-10-03T14:00:00'), 0, at('2026-10-03T15:00:00'), 4)).toBe(0);
    });
});

describe('subjectOfDeck', () => {
    it('uses the top-level deck name as the subject', () => {
        expect(subjectOfDeck('TUS::Mikrobiyoloji::Viroloji')).toBe('TUS');
        expect(subjectOfDeck('Mikrobiyoloji')).toBe('Mikrobiyoloji');
        expect(subjectOfDeck('  Anatomi  ::Kemik')).toBe('Anatomi');
        expect(subjectOfDeck('')).toBe('');
    });

    it('names the course under the TUS package root, which only holds the courses', () => {
        expect(subjectOfDeck('TUS Kartları::Pediatri::Yenidoğan', 'TUS Kartları')).toBe('Pediatri');
        expect(subjectOfDeck('TUS Deneme::Anatomi', 'TUS Deneme')).toBe('Anatomi');
        // A card left on the root itself, and decks outside the package, keep their top level.
        expect(subjectOfDeck('TUS Kartları', 'TUS Kartları')).toBe('TUS Kartları');
        expect(subjectOfDeck('Farmakoloji::Otonom', 'TUS Kartları')).toBe('Farmakoloji');
        expect(subjectOfDeck('TUS Kartları 2::Pediatri', 'TUS Kartları')).toBe('TUS Kartları 2');
    });

    it('reads the course under a TUS test group, not the group', () => {
        expect(subjectOfDeck('TUS Kartları::Temel Bilimler::Anatomi::Baş ve Boyun', 'TUS Kartları')).toBe('Anatomi');
        expect(subjectOfDeck('TUS Kartları::Klinik Bilimler::Pediatri', 'TUS Kartları')).toBe('Pediatri');
        expect(subjectOfDeck('Temel Bilimler::Anatomi')).toBe('Anatomi');
        // A card that sits in the group deck itself has no course to name.
        expect(subjectOfDeck('TUS Kartları::Temel Bilimler', 'TUS Kartları')).toBe('Temel Bilimler');
        expect(subjectOfDeck('Klinik Bilimler')).toBe('Klinik Bilimler');
        expect(subjectOfDeck('TUS Kartları::Deneme ve Soru::Genel', 'TUS Kartları')).toBe('Deneme ve Soru');
    });

    it('splits a day of the package into one session per course', () => {
        const rows = [
            review('2026-10-03T09:00:00', 30, 'TUS Kartları::Pediatri::Yenidoğan', 1),
            review('2026-10-03T09:01:00', 30, 'TUS Kartları::Pediatri', 2),
            review('2026-10-03T09:02:00', 30, 'TUS Kartları::Anatomi::Kemik', 3),
        ];
        const dayNumbers = new Set(rows.map((row) => localDayNumber(row.atMs, ROLLOVER)));
        const subjectsWith = (catalogRootDeckName?: string) => aggregateStudyCalendar(rows, { rolloverHour: ROLLOVER, dayNumbers, catalogRootDeckName })
            .days.flatMap((day) => day.sessions.map((session) => session.subject)).sort();

        expect(subjectsWith('TUS Kartları')).toEqual(['Anatomi', 'Pediatri']);
        expect(subjectsWith()).toEqual(['TUS Kartları']);
    });
});

describe('session segmentation', () => {
    it('keeps answers separated by less than the gap threshold in one session', () => {
        const { days } = aggregate([
            review('2026-08-06T14:53:00', 30, 'Mikrobiyoloji'),
            review('2026-08-06T15:20:00', 30, 'Mikrobiyoloji'),
            review('2026-08-06T15:40:00', 30, 'Mikrobiyoloji'),
        ]);
        expect(days).toHaveLength(1);
        expect(days[0]!.sessions).toHaveLength(1);
        expect(days[0]!.sessions[0]!.reviewCount).toBe(3);
    });

    it('starts a new session once the idle gap exceeds the threshold', () => {
        const start = new Date('2026-08-06T14:00:00').getTime();
        const rows: StudyReviewRow[] = [
            { atMs: start, timeMs: 10_000, cardId: 1, deckName: 'Mikrobiyoloji' },
            // Idle gap of exactly the threshold: still the same session.
            { atMs: start + SESSION_GAP_MS + 10_000, timeMs: 10_000, cardId: 2, deckName: 'Mikrobiyoloji' },
            // One millisecond more than the threshold: a new session.
            { atMs: start + 2 * SESSION_GAP_MS + 20_001, timeMs: 10_000, cardId: 3, deckName: 'Mikrobiyoloji' },
        ];
        const sessions = aggregate(rows).days[0]!.sessions;
        expect(sessions).toHaveLength(2);
        expect(sessions[0]!.reviewCount).toBe(2);
        expect(sessions[1]!.reviewCount).toBe(1);
    });

    it('never merges two subjects into one session', () => {
        const sessions = aggregate([
            review('2026-08-06T09:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-06T09:05:00', 60, 'Anatomi'),
        ]).days[0]!.sessions;
        expect(sessions.map((session) => session.subject).sort()).toEqual(['Anatomi', 'Mikrobiyoloji']);
    });

    it('orders and groups unsorted input', () => {
        const sessions = aggregate([
            review('2026-08-06T15:40:00', 30, 'Mikrobiyoloji', 3),
            review('2026-08-06T14:53:00', 30, 'Mikrobiyoloji', 1),
            review('2026-08-06T15:20:00', 30, 'Mikrobiyoloji', 2),
        ]).days[0]!.sessions;
        expect(sessions).toHaveLength(1);
        expect(formatClockHhMm(sessions[0]!.startMs)).toBe('14:52');
        expect(formatClockHhMm(sessions[0]!.endMs)).toBe('15:40');
    });
});

describe('Çalışma / Mola accounting', () => {
    it('splits the session span into active study time and idle break time', () => {
        const sessions = aggregate([
            review('2026-08-06T10:00:00', 60, 'Mikrobiyoloji', 1),
            // Started 10 minutes after the previous answer finished.
            review('2026-08-06T10:11:00', 60, 'Mikrobiyoloji', 2),
        ]).days[0]!.sessions;
        const session = sessions[0]!;
        expect(session.studyMs).toBe(2 * 60_000);
        expect(session.breakMs).toBe(10 * MINUTE);
        expect(session.studyMs + session.breakMs).toBe(session.spanMs);
    });

    it('reports a zero break for a single uninterrupted answer', () => {
        const session = aggregate([review('2026-08-06T10:00:00', 45, 'Anatomi')]).days[0]!.sessions[0]!;
        expect(session.breakMs).toBe(0);
        expect(session.spanMs).toBe(45_000);
    });

    it('never produces a negative break when answers overlap', () => {
        const at = new Date('2026-08-06T10:00:00').getTime();
        const session = aggregate([
            { atMs: at, timeMs: 60_000, cardId: 1, deckName: 'Anatomi' },
            { atMs: at + 1_000, timeMs: 60_000, cardId: 2, deckName: 'Anatomi' },
        ]).days[0]!.sessions[0]!;
        expect(session.breakMs).toBe(0);
        expect(session.studyMs + session.breakMs).toBe(session.spanMs);
    });

    it('does not call the time spent on other subjects a break', () => {
        // Mixed reviews from the package's root: three subjects in turn for half an hour, one
        // answer a minute, with one real two-minute pause in the middle.
        const subjects = ['Patoloji', 'Pediatri', 'Dahiliye'];
        const start = new Date('2026-08-06T10:00:00').getTime();
        const rows = Array.from({ length: 30 }, (_, index) => ({
            atMs: start + (index + 1) * MINUTE + (index >= 15 ? 2 * MINUTE : 0),
            timeMs: MINUTE,
            cardId: index,
            deckName: subjects[index % 3]!,
        }));
        const { sessions } = aggregate(rows).days[0]!;
        expect(sessions).toHaveLength(3);
        for (const session of sessions) {
            expect(session.studyMs).toBe(10 * MINUTE);
            expect(session.breakMs).toBe(2 * MINUTE);
        }
        // The day is what it was: thirty answers of a minute each.
        expect(aggregate(rows).days[0]!.studyMs).toBe(30 * MINUTE);
    });

    it('does not call a stopwatch session inside a card session a break', () => {
        const at = (time: string) => new Date(`2026-08-06T${time}:00`).getTime();
        const sessions = aggregateStudyCalendar([
            { atMs: at('10:00'), timeMs: MINUTE, cardId: 1, deckName: 'Anatomi' },
            { atMs: at('10:26'), timeMs: MINUTE, cardId: 2, deckName: 'Anatomi' },
        ], {
            rolloverHour: ROLLOVER,
            dayNumbers: new Set([localDayNumber(at('10:00'), ROLLOVER)]),
            timerSessions: [{
                id: 1, subject: 'Patoloji', kind: 'pass', pass: 1, startMs: at('10:02'), endMs: at('10:22'),
                studyMs: 20 * MINUTE, breakMs: 0, breakCount: 0, note: '', source: 'timer',
            }],
        }).days[0]!.sessions;
        const cards = sessions.find((session) => session.source === 'cards')!;
        // 10:00–10:02 and 10:22–10:25; the stopwatch's twenty minutes were study.
        expect(cards.breakMs).toBe(5 * MINUTE);
    });

    it('counts distinct cards, not answers', () => {
        const session = aggregate([
            review('2026-08-06T10:00:00', 10, 'Anatomi', 1),
            review('2026-08-06T10:01:00', 10, 'Anatomi', 1),
            review('2026-08-06T10:02:00', 10, 'Anatomi', 2),
        ]).days[0]!.sessions[0]!;
        expect(session.reviewCount).toBe(3);
        expect(session.cardCount).toBe(2);
    });
});

describe('"N. Tekrar" numbering', () => {
    it('numbers a subject\'s sessions within the day, independently per subject', () => {
        const sessions = aggregate([
            review('2026-08-06T09:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-06T11:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-06T13:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-06T11:30:00', 60, 'Anatomi'),
        ]).days[0]!.sessions;

        const micro = sessions.filter((session) => session.subject === 'Mikrobiyoloji');
        expect(micro.map((session) => session.repeatIndex)).toEqual([1, 2, 3]);
        const anatomi = sessions.filter((session) => session.subject === 'Anatomi');
        expect(anatomi.map((session) => session.repeatIndex)).toEqual([1]);
    });

    it('restarts the numbering on the next study day', () => {
        const { days } = aggregate([
            review('2026-08-06T09:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-07T09:00:00', 60, 'Mikrobiyoloji'),
        ]);
        expect(days.map((day) => day.sessions[0]!.repeatIndex)).toEqual([1, 1]);
    });
});

describe('rollover-hour day bucketing', () => {
    it('files a post-midnight answer under the previous study day', () => {
        const rows = [
            review('2026-08-06T23:30:00', 60, 'Mikrobiyoloji'),
            review('2026-08-07T02:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-07T05:00:00', 60, 'Mikrobiyoloji'),
        ];
        const dayNumbers = new Set(rows.map((row) => localDayNumber(row.atMs, 4)));
        const { days } = aggregateStudyCalendar(rows, { rolloverHour: 4, dayNumbers });
        expect(days.map((day) => day.ymd)).toEqual(['2026-08-06', '2026-08-07']);
        expect(days.find((day) => day.ymd === '2026-08-06')!.sessions).toHaveLength(2);
    });

    it('honours a midnight rollover instead', () => {
        const rows = [
            review('2026-08-06T23:30:00', 60, 'Mikrobiyoloji'),
            review('2026-08-07T02:00:00', 60, 'Mikrobiyoloji'),
        ];
        const dayNumbers = new Set(rows.map((row) => localDayNumber(row.atMs, 0)));
        const { days } = aggregateStudyCalendar(rows, { rolloverHour: 0, dayNumbers });
        expect(days.map((day) => day.ymd)).toEqual(['2026-08-06', '2026-08-07']);
        expect(days.every((day) => day.sessions.length === 1)).toBe(true);
    });

    it('drops reviews outside the requested days', () => {
        const rows = [
            review('2026-08-06T10:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-07T10:00:00', 60, 'Mikrobiyoloji'),
        ];
        const dayNumbers = new Set([localDayNumber(rows[0]!.atMs, ROLLOVER)]);
        const { days, totalsByDay } = aggregateStudyCalendar(rows, { rolloverHour: ROLLOVER, dayNumbers });
        expect(days).toHaveLength(1);
        expect(totalsByDay.size).toBe(1);
    });
});

describe('day totals', () => {
    it('sums each day\'s active study time', () => {
        const { days, totalsByDay } = aggregate([
            review('2026-08-06T09:00:00', 60, 'Mikrobiyoloji'),
            review('2026-08-06T14:00:00', 60, 'Anatomi'),
        ]);
        const dayNumber = days[0]!.dayNumber;
        expect(totalsByDay.get(dayNumber)).toBe(120_000);
        expect(days[0]!.studyMs).toBe(120_000);
    });

    it('returns nothing for an empty range', () => {
        const { days, totalsByDay } = aggregateStudyCalendar([], {
            rolloverHour: ROLLOVER,
            dayNumbers: new Set([20_000]),
        });
        expect(days).toEqual([]);
        expect(totalsByDay.size).toBe(0);
    });
});

describe('duration formatting', () => {
    it('formats session durations bilingually', () => {
        expect(formatSessionDuration(99 * MINUTE, 'tr')).toBe('1 sa 39 dk');
        expect(formatSessionDuration(99 * MINUTE, 'en')).toBe('1 h 39 min');
        expect(formatSessionDuration(36 * MINUTE, 'tr')).toBe('36 dk');
        expect(formatSessionDuration(36 * MINUTE, 'en')).toBe('36 min');
        expect(formatSessionDuration(0, 'tr')).toBe('0 dk');
        expect(formatSessionDuration(-5, 'en')).toBe('0 min');
        expect(formatSessionDuration(2 * 60 * MINUTE, 'tr')).toBe('2 sa');
    });

    it('reports a real sub-minute session in seconds instead of a misleading 0 dk', () => {
        expect(formatSessionDuration(45_000, 'tr')).toBe('45 sn');
        expect(formatSessionDuration(45_000, 'en')).toBe('45 s');
        expect(formatSessionDuration(59_900, 'tr')).toBe('59 sn');
        // Anything above zero stays visible; only a true zero reads as "0 dk".
        expect(formatSessionDuration(400, 'tr')).toBe('1 sn');
        expect(formatSessionDuration(0, 'tr')).toBe('0 dk');
        expect(formatSessionDuration(MINUTE, 'tr')).toBe('1 dk');
    });

    it('formats calendar totals as H:MM and leaves an unstudied day blank', () => {
        expect(formatDayTotalHhMm(135 * MINUTE)).toBe('2:15');
        expect(formatDayTotalHhMm(77 * MINUTE)).toBe('1:17');
        // A studied day never reads as no study.
        expect(formatDayTotalHhMm(45_000)).toBe('0:01');
        expect(formatDayTotalHhMm(0)).toBe('');
        expect(formatDayTotalHhMm(5 * MINUTE)).toBe('0:05');
        expect(formatDayTotalHhMm(0)).toBe('');
        expect(formatDayTotalHhMm(Number.NaN)).toBe('');
    });

    it('formats a local wall clock', () => {
        expect(formatClockHhMm(new Date('2026-08-06T14:53:00').getTime())).toBe('14:53');
        expect(formatClockHhMm(new Date('2026-08-06T09:05:00').getTime())).toBe('09:05');
    });
});

describe('calendar grids', () => {
    it('builds a Monday-first month grid with dimmed leading and trailing days', () => {
        // 1 August 2026 is a Saturday, 31 August is a Monday.
        const cells = buildMonthGrid(2026, 7, ROLLOVER);
        expect(cells.length % 7).toBe(0);
        expect(cells).toHaveLength(42);
        expect(cells[0]).toMatchObject({ year: 2026, month: 6, day: 27, inRange: false });
        expect(cells[5]).toMatchObject({ year: 2026, month: 7, day: 1, inRange: true });
        expect(cells[35]).toMatchObject({ year: 2026, month: 7, day: 31, inRange: true });
        expect(cells[41]).toMatchObject({ year: 2026, month: 8, day: 6, inRange: false });
        expect(cells.filter((cell) => cell.inRange)).toHaveLength(31);
    });

    it('does not pad a month that already starts on Monday and ends on Sunday', () => {
        // February 2027 runs Monday 1 to Sunday 28.
        const cells = buildMonthGrid(2027, 1, ROLLOVER);
        expect(cells).toHaveLength(28);
        expect(cells.every((cell) => cell.inRange)).toBe(true);
    });

    it('numbers consecutive grid cells with consecutive day numbers', () => {
        const cells = buildMonthGrid(2026, 7, ROLLOVER);
        for (let i = 1; i < cells.length; i += 1) {
            expect(cells[i]!.dayNumber - cells[i - 1]!.dayNumber).toBe(1);
        }
    });

    it('builds the Monday-first week containing a date', () => {
        // 6 August 2026 is a Thursday.
        const cells = buildWeekGrid(2026, 7, 6, ROLLOVER);
        expect(cells).toHaveLength(7);
        expect(cells[0]).toMatchObject({ month: 7, day: 3, inRange: true });
        expect(cells[6]).toMatchObject({ month: 7, day: 9, inRange: true });
    });

    it('lets a week span two months', () => {
        const cells = buildWeekGrid(2026, 7, 31, ROLLOVER);
        expect(cells[0]).toMatchObject({ month: 7, day: 31 });
        expect(cells[6]).toMatchObject({ month: 8, day: 6 });
        expect(cells.every((cell) => cell.inRange)).toBe(true);
    });

    it('queries a window that strictly contains the grid', () => {
        const cells = buildMonthGrid(2026, 7, ROLLOVER);
        const { startMs, endMs } = calendarQueryRangeMs(cells);
        expect(startMs).toBeLessThan(new Date(2026, 6, 27).getTime());
        expect(endMs).toBeGreaterThan(new Date(2026, 8, 7).getTime());
    });

    it('returns an empty window for an empty grid', () => {
        expect(calendarQueryRangeMs([])).toEqual({ startMs: 0, endMs: 0 });
    });

    it('keeps the query window around every cell across DST transitions', () => {
        // The grid itself is built with local-date arithmetic (`new Date(y, m, d + i)`), which is
        // DST-safe, but `calendarQueryRangeMs` adds whole 24h days. March and October are the
        // northern-hemisphere transition months; the day of slack on each side must absorb the
        // shifted hour whatever the machine's zone is.
        for (const [year, month] of [[2026, 2], [2026, 9], [2027, 2], [2027, 9]] as const) {
            const cells = buildMonthGrid(year, month, ROLLOVER);
            const { startMs, endMs } = calendarQueryRangeMs(cells);
            for (const cell of cells) {
                const dayStart = new Date(cell.year, cell.month, cell.day).getTime();
                const dayEnd = new Date(cell.year, cell.month, cell.day + 1).getTime() - 1;
                expect(startMs).toBeLessThan(dayStart);
                expect(endMs).toBeGreaterThan(dayEnd);
            }
            // Local-date arithmetic must still produce exactly whole weeks of consecutive days.
            expect(cells.length % 7).toBe(0);
            for (let i = 1; i < cells.length; i += 1) {
                expect(cells[i]!.dayNumber - cells[i - 1]!.dayNumber).toBe(1);
            }
        }
    });
});

describe('deck attribution (real SQLite)', () => {
    let SQL: Awaited<ReturnType<typeof initSqlJs>>;
    let db: SyncDb;

    beforeAll(async () => {
        SQL = await initSqlJs();
    });

    beforeEach(() => {
        db = createAppDb(SQL);
        dbHolder.db = db;
    });

    afterEach(() => {
        db.close();
        dbHolder.db = null;
    });

    function addDeck(id: number, name: string) {
        db.runSync('INSERT INTO decks (id, name, data) VALUES (?, ?, ?)', id, name, '{}');
    }

    /** `odid` is not a mirrored column — it lives in the card JSON, as the app writes it. */
    function addCard(id: number, deckId: number, odid: number) {
        db.runSync(
            'INSERT INTO anki_cards (id, noteId, deckId, ord, data) VALUES (?, ?, ?, ?, ?)',
            id,
            1,
            deckId,
            0,
            JSON.stringify({ id, deckId, odid }),
        );
    }

    function addReview(id: number, cardId: number) {
        db.runSync(
            `INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type)
             VALUES (?, ?, -1, 3, 1, 0, 2500, 30000, 1)`,
            id,
            cardId,
        );
    }

    /** A rating-less bookkeeping row: what Forget and Set Due Date leave behind. */
    function addManualEntry(id: number, cardId: number, type: 4 | 5) {
        db.runSync(
            `INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type)
             VALUES (?, ?, -1, 0, 0, 0, 0, 0, ?)`,
            id,
            cardId,
            type,
        );
    }

    const WINDOW = { startMs: 1_000, endMs: 9_000_000 };

    it('attributes a filtered-deck review to the card\'s home deck, not the filtered deck', () => {
        addDeck(1, 'Mikrobiyoloji::Viroloji');
        addDeck(2, 'Özel Çalışma Oturumu');
        addCard(10, 2, 1);
        addReview(5_000, 10);

        const rows = fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs);
        expect(rows).toHaveLength(1);
        expect(rows[0]!.deckName).toBe('Mikrobiyoloji::Viroloji');
        expect(subjectOfDeck(rows[0]!.deckName)).toBe('Mikrobiyoloji');
    });

    it('uses the current deck when the card is not in a filtered deck', () => {
        addDeck(1, 'Anatomi::Kemik');
        addCard(10, 1, 0);
        addReview(5_000, 10);

        expect(fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs)[0]!.deckName).toBe('Anatomi::Kemik');
    });

    it('ignores the rating-less rows a reschedule leaves behind', () => {
        addDeck(1, 'Mikrobiyoloji');
        addCard(10, 1, 0);
        // Forgetting a card and pushing its due date are not study; counting them would invent a
        // session the learner never sat through, and give it a zero duration.
        addManualEntry(4_000, 10, 4);
        addManualEntry(6_000, 10, 5);

        expect(fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs)).toHaveLength(0);
    });

    it('keeps a real answer that sits between two bookkeeping rows', () => {
        addDeck(1, 'Mikrobiyoloji');
        addCard(10, 1, 0);
        addManualEntry(4_000, 10, 4);
        addReview(5_000, 10);
        addManualEntry(6_000, 10, 5);

        const rows = fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs);
        expect(rows).toHaveLength(1);
        expect(rows[0]!.atMs).toBe(5_000);
    });

    it('falls back to the current deck when the home deck has been deleted', () => {
        addDeck(2, 'Özel Çalışma Oturumu');
        // odid 99 names a deck the user has since deleted.
        addCard(10, 2, 99);
        addReview(5_000, 10);

        const rows = fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs);
        expect(rows).toHaveLength(1);
        expect(rows[0]!.deckName).toBe('Özel Çalışma Oturumu');
    });

    it('drops a review whose card has no surviving deck at all', () => {
        addCard(10, 77, 99);
        addReview(5_000, 10);

        expect(fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs)).toEqual([]);
    });

    it('honours the query window and returns nothing for an inverted one', () => {
        addDeck(1, 'Farmakoloji');
        addCard(10, 1, 0);
        addReview(500, 10);
        addReview(5_000, 10);

        expect(fetchStudyReviewRows(WINDOW.startMs, WINDOW.endMs)).toHaveLength(1);
        expect(fetchStudyReviewRows(9_000_000, 1_000)).toEqual([]);
    });

    it('feeds the aggregate so a Custom Study session is filed under its subject', () => {
        addDeck(1, 'Mikrobiyoloji::Viroloji');
        addDeck(2, 'Özel Çalışma Oturumu');
        addCard(10, 2, 1);
        const at = new Date('2026-08-06T10:00:00').getTime();
        addReview(at, 10);

        const rows = fetchStudyReviewRows(at - MINUTE, at + MINUTE);
        const { days } = aggregateStudyCalendar(rows, {
            rolloverHour: ROLLOVER,
            dayNumbers: new Set([localDayNumber(at, ROLLOVER)]),
        });
        expect(days[0]!.sessions[0]!.subject).toBe('Mikrobiyoloji');
        expect(days[0]!.sessions[0]!.deckName).toBe('Mikrobiyoloji::Viroloji');
    });
});

describe('Kronometre sessions', () => {
    function timer(id: number, isoStart: string, studyMinutes: number, breakMinutes = 0, subject = 'Fizyoloji', pass = 1): StudySessionRecord {
        const startMs = new Date(isoStart).getTime();
        return {
            id,
            subject,
            pass,
            startMs,
            endMs: startMs + (studyMinutes + breakMinutes) * MINUTE,
            studyMs: studyMinutes * MINUTE,
            breakMs: breakMinutes * MINUTE,
            source: 'timer',
            kind: 'pass',
            breakCount: breakMinutes > 0 ? 1 : 0,
            note: '',
        };
    }

    function aggregateWith(rows: StudyReviewRow[], timerSessions: StudySessionRecord[], running?: RunningStudyTime) {
        const dayNumbers = new Set([
            ...rows.map((row) => localDayNumber(row.atMs, ROLLOVER)),
            ...timerSessions.map((session) => localDayNumber(session.startMs, ROLLOVER)),
        ]);
        return aggregateStudyCalendar(rows, { rolloverHour: ROLLOVER, dayNumbers, timerSessions, running });
    }
    const at = (iso: string) => new Date(iso).getTime();

    it('adds a stopwatch session to its day and the day total', () => {
        const session = timer(7, '2026-10-03T10:00:00', 50, 10, 'Fizyoloji', 2);
        const { days, totalsByDay } = aggregateWith([], [session]);
        expect(days).toHaveLength(1);
        expect(days[0]!.sessions[0]).toMatchObject({
            key: 'timer:7',
            source: 'timer',
            subject: 'Fizyoloji',
            studyMs: 50 * MINUTE,
            breakMs: 10 * MINUTE,
            spanMs: 60 * MINUTE,
            pass: 2,
            kind: 'pass',
            breakCount: 1,
            note: '',
            recordId: 7,
        });
        expect(totalsByDay.get(days[0]!.dayNumber)).toBe(50 * MINUTE);
    });

    it('carries a session type, break count and note onto the timeline, and none onto a card session', () => {
        const session = { ...timer(8, '2026-10-03T10:00:00', 40, 15, 'Farmakoloji', 3), kind: 'questions' as const, breakCount: 2, note: '30 soru çözdüm' };
        const { days } = aggregateWith([review('2026-10-03T14:00:00', 30, 'TUS Kartları', 1)], [session]);
        expect(days[0]!.sessions.map(({ source, kind, pass, breakCount, note }) => ({ source, kind, pass, breakCount, note }))).toEqual([
            { source: 'timer', kind: 'questions', pass: 3, breakCount: 2, note: '30 soru çözdüm' },
            { source: 'cards', kind: null, pass: null, breakCount: null, note: '' },
        ]);
    });

    it('does not count an answer twice when it was given while a stopwatch ran', () => {
        const session = timer(1, '2026-10-03T10:00:00', 60);
        const rows = [
            review('2026-10-03T10:20:00', 30, 'TUS Kartları', 1),
            review('2026-10-03T12:00:00', 30, 'TUS Kartları', 2),
        ];
        const { days, totalsByDay } = aggregateWith(rows, [session]);
        const sessions = days[0]!.sessions;
        expect(sessions.map((item) => item.source)).toEqual(['timer', 'cards']);
        expect(sessions[1]!.reviewCount).toBe(1);
        expect(totalsByDay.get(days[0]!.dayNumber)).toBe(60 * MINUTE + 30_000);
    });

    it('leaves answers given since a still-running stopwatch began to that stopwatch', () => {
        const rows = [
            review('2026-10-03T09:00:00', 20, 'TUS Kartları', 1),
            review('2026-10-03T11:00:00', 20, 'TUS Kartları', 2),
        ];
        const { days } = aggregateWith(rows, [], { startedAtMs: at('2026-10-03T10:30:00'), phase: 'study', phaseStartedAtMs: at('2026-10-03T10:30:00') });
        expect(days[0]!.sessions).toHaveLength(1);
        expect(days[0]!.sessions[0]!.reviewCount).toBe(1);
    });

    it('counts cards answered on a saved session\'s break as a card session of their own', () => {
        const session = {
            ...timer(4, '2026-10-03T10:00:00', 50, 10),
            breakSpans: [{ startMs: at('2026-10-03T10:30:00'), endMs: at('2026-10-03T10:40:00') }],
        };
        const rows = [
            review('2026-10-03T10:20:00', 30, 'TUS Kartları', 1),
            review('2026-10-03T10:35:00', 30, 'TUS Kartları', 2),
            review('2026-10-03T10:50:00', 30, 'TUS Kartları', 3),
        ];
        const { days, totalsByDay } = aggregateWith(rows, [session]);
        const cards = days[0]!.sessions.filter((item) => item.source === 'cards');
        expect(cards).toHaveLength(1);
        expect(cards[0]!.reviewCount).toBe(1);
        expect(cards[0]!.startMs).toBe(at('2026-10-03T10:35:00') - 30_000);
        expect(totalsByDay.get(days[0]!.dayNumber)).toBe(50 * MINUTE + 30_000);
    });

    it('still covers the whole span of a session with no break times (hand entry or older)', () => {
        const rows = [review('2026-10-03T10:35:00', 30, 'TUS Kartları', 2)];
        const { days } = aggregateWith(rows, [timer(5, '2026-10-03T10:00:00', 50, 10)]);
        expect(days[0]!.sessions.map((item) => item.source)).toEqual(['timer']);
    });

    it('counts cards answered on the running stopwatch\'s breaks, past and current', () => {
        const rows = [
            review('2026-10-03T10:10:00', 20, 'TUS Kartları', 1),
            review('2026-10-03T10:25:00', 20, 'TUS Kartları', 2),
            review('2026-10-03T10:45:00', 20, 'TUS Kartları', 3),
            review('2026-10-03T11:05:00', 20, 'TUS Kartları', 4),
        ];
        const { days } = aggregateWith(rows, [], {
            startedAtMs: at('2026-10-03T10:00:00'),
            phase: 'break',
            phaseStartedAtMs: at('2026-10-03T11:00:00'),
            breakSpans: [{ startMs: at('2026-10-03T10:20:00'), endMs: at('2026-10-03T10:30:00') }],
        });
        const counted = days[0]!.sessions.filter((item) => item.source === 'cards').reduce((sum, item) => sum + item.reviewCount, 0);
        expect(counted).toBe(2);
    });

    it('files a session that starts before the rollover under the previous study day', () => {
        const late = timer(3, '2026-10-04T03:30:00', 20);
        const { days } = aggregateWith([], [late]);
        expect(days[0]!.ymd).toBe('2026-10-03');
    });

    it('lists the last days newest first, keeping the days without study', () => {
        const today = localDayNumber(new Date('2026-10-03T12:00:00').getTime(), ROLLOVER);
        const aggregateResult = aggregateWith([], [timer(9, '2026-10-02T10:00:00', 30)]);
        const recent = recentStudyDays(aggregateResult, today, 3);
        expect(recent.map((day) => day.dayNumber)).toEqual([today, today - 1, today - 2]);
        expect(recent.map((day) => day.sessions.length)).toEqual([0, 1, 0]);
        expect(recent[1]!.studyMs).toBe(30 * MINUTE);
    });

    it('lists a day\'s latest session first, as TUSBuddy\'s stopwatch does', () => {
        const today = localDayNumber(new Date('2026-10-03T12:00:00').getTime(), ROLLOVER);
        const aggregateResult = aggregateWith([], [
            timer(1, '2026-10-03T08:00:00', 30),
            timer(2, '2026-10-03T11:00:00', 30),
            timer(3, '2026-10-03T09:30:00', 30),
        ]);
        const recent = recentStudyDays(aggregateResult, today, 1);
        expect(recent[0]!.sessions.map((session) => session.recordId)).toEqual([2, 3, 1]);
        // The calendar keeps its own order.
        expect(aggregateResult.days[0]!.sessions.map((session) => session.recordId)).toEqual([1, 3, 2]);
    });

    it('adds up a day\'s study by subject, whatever its capitals', () => {
        const totals = studyMsBySubject([
            { subject: 'Fizyoloji', studyMs: 30 * MINUTE },
            { subject: 'FİZYOLOJİ', studyMs: 15 * MINUTE },
            { subject: 'Anatomi', studyMs: 10 * MINUTE },
        ]);
        expect(totals.get('fizyoloji')).toBe(45 * MINUTE);
        expect(totals.get('anatomi')).toBe(10 * MINUTE);
    });
});

describe('getRecentStudySnapshot', () => {
    let SQL: Awaited<ReturnType<typeof initSqlJs>>;
    let db: SyncDb;

    beforeAll(async () => {
        SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
    });

    beforeEach(() => {
        dbHolder.db = createAppDb(SQL);
        db = dbHolder.db;
        db.runSync("INSERT INTO decks (id, name, data) VALUES (1, 'Anatomi', '{}')");
        db.runSync("INSERT INTO anki_cards (id, noteId, deckId, ord, type, queue, due, ivl, factor, reps, lapses, \"left\", flags, data) VALUES (10, 1, 1, 0, 2, 2, 0, 1, 2500, 1, 0, 0, 0, '{}')");
    });

    afterEach(() => {
        db.close();
    });

    it('reads cards and Kronometre sessions of the last days from the database', () => {
        const now = Date.now();
        const today = localDayNumber(now, ROLLOVER);
        const startMs = now - 2 * 60 * MINUTE;
        db.runSync(
            'INSERT INTO study_sessions (id, subject, kind, pass, startMs, endMs, studyMs, breakMs, breakCount, note, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            1, 'Fizyoloji', 'video', 1, startMs, startMs + 30 * MINUTE, 30 * MINUTE, 0, 0, 'Böbrek fizyolojisi', 'manual',
        );
        // One answer inside the session, one after it.
        for (const atMs of [startMs + 5 * MINUTE, startMs + 60 * MINUTE]) {
            db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (?, 10, -1, 3, 1, 0, 2500, 15000, 1)', atMs);
        }
        const snapshot = getRecentStudySnapshot(today, 7, ROLLOVER, null);
        const sessions = snapshot.days.flatMap((day) => day.sessions);
        expect(sessions.map((session) => session.source).sort()).toEqual(['cards', 'manual']);
        expect(sessions.find((session) => session.source === 'cards')!.reviewCount).toBe(1);
        expect(sessions.find((session) => session.source === 'manual')).toMatchObject({ kind: 'video', note: 'Böbrek fizyolojisi' });
    });
});

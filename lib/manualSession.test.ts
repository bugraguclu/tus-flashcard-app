import { describe, expect, it } from 'vitest';
import { freeEntrySpan, overlappingSession } from './manualSession';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** 11:00 of an arbitrary day, on a whole minute. */
const NOW = Math.floor(1_800_000_000_000 / MINUTE) * MINUTE;
const span = (startMinutesAgo: number, endMinutesAgo: number) => ({ startMs: NOW - startMinutesAgo * MINUTE, endMs: NOW - endMinutesAgo * MINUTE });

describe('overlappingSession on whole minutes', () => {
    it('lets an entry start in the minute a measured session ended in', () => {
        const measured = { id: 1, startMs: NOW - HOUR + 12_000, endMs: NOW + 37_000 };
        expect(overlappingSession({ startMs: NOW, endMs: NOW + HOUR }, [measured], null)).toBeNull();
        expect(overlappingSession({ startMs: NOW - MINUTE, endMs: NOW + HOUR }, [measured], null)).toBe(measured);
    });
});

describe('the time a new entry opens on', () => {
    it('is the hour that has just ended when it is free', () => {
        expect(freeEntrySpan(NOW + 30_000, [])).toEqual(span(60, 0));
        expect(freeEntrySpan(NOW, [span(200, 100)])).toEqual(span(60, 0));
    });

    it('starts where the last session ended when that was within the hour', () => {
        expect(freeEntrySpan(NOW, [span(120, 25)])).toEqual(span(25, 0));
    });

    it('goes back before the running stopwatch and past gaps too short to study in', () => {
        expect(freeEntrySpan(NOW, [span(40, 0)])).toEqual(span(100, 40));
        expect(freeEntrySpan(NOW, [span(40, 0), span(90, 43), span(300, 110)])).toEqual(span(110, 90));
    });

    it('never clashes with the sessions it was given', () => {
        const sessions = [span(40, 2), span(100, 45), span(170, 100), span(900, 180)].map((entry, id) => ({ id, ...entry }));
        expect(overlappingSession(freeEntrySpan(NOW, sessions), sessions, null)).toBeNull();
    });

    it('falls back to the last hour when the whole day is taken', () => {
        expect(freeEntrySpan(NOW, [span(25 * 60, 0)])).toEqual(span(60, 0));
    });
});

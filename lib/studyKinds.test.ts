import { describe, expect, it } from 'vitest';
import {
    MAX_CUSTOM_KINDS,
    STUDY_KINDS,
    addCustomKind,
    customKindName,
    customStudyKind,
    isStudyKind,
    normalizeCustomKinds,
    normalizeStudyKind,
    studyKindOrder,
} from './studyKinds';
import { isValidStudySessionRecord, normalizeStopwatchPrefs, startStopwatch } from './stopwatch';

describe('study kinds', () => {
    it('keeps built-in kinds and own kinds, and reads anything else as a pass', () => {
        expect(normalizeStudyKind('mockExam')).toBe('mockExam');
        expect(normalizeStudyKind('custom:Vaka Çalışması')).toBe('custom:Vaka Çalışması');
        expect(normalizeStudyKind('custom:')).toBe('pass');
        expect(normalizeStudyKind('custom:  spaced  ')).toBe('pass');
        expect(normalizeStudyKind(`custom:${'x'.repeat(33)}`)).toBe('pass');
        expect(normalizeStudyKind('nap')).toBe('pass');
        expect(isStudyKind(42)).toBe(false);
    });

    it('tidies an own kind\'s name and reads it back', () => {
        expect(customStudyKind('  Vaka   Çalışması ')).toBe('custom:Vaka Çalışması');
        expect(customStudyKind('   ')).toBeNull();
        expect(customKindName('custom:Atlas')).toBe('Atlas');
        expect(customKindName('video')).toBeNull();
    });

    it('adds a name once, whatever its case', () => {
        const first = addCustomKind([], 'İlaç Kartları')!;
        expect(first.kinds).toEqual(['custom:İlaç Kartları']);
        const again = addCustomKind(first.kinds, 'ilaç kartları')!;
        expect(again.kind).toBe('custom:İlaç Kartları');
        expect(again.kinds).toHaveLength(1);
        expect(addCustomKind(first.kinds, '')).toBeNull();
    });

    it('keeps at most twenty own kinds, valid and distinct', () => {
        const many = Array.from({ length: 25 }, (_, index) => `custom:Tür ${index}`);
        expect(normalizeCustomKinds(many)).toHaveLength(MAX_CUSTOM_KINDS);
        expect(normalizeCustomKinds(['custom:A', 'custom:a', 'video', 'custom:', 7])).toEqual(['custom:A']);
        expect(addCustomKind(normalizeCustomKinds(many), 'Bir tane daha')).toBeNull();
    });

    it('keeps an own kind through a running stopwatch and a backed-up session', () => {
        expect(startStopwatch('Patoloji', 1, 1_000, 'custom:Atlas').kind).toBe('custom:Atlas');
        const row = { id: 1, subject: 'Patoloji', pass: 1, startMs: 1_000, endMs: 400_000, studyMs: 399_000, breakMs: 0, source: 'manual' };
        expect(isValidStudySessionRecord({ ...row, kind: 'custom:Atlas' })).toBe(true);
        expect(isValidStudySessionRecord({ ...row, kind: 'custom:' })).toBe(false);
    });

    it('keeps past YDUS questions as a kind of its own, next to past TUS questions', () => {
        expect(isStudyKind('pastYdusQuestions')).toBe(true);
        expect(normalizeStudyKind('pastYdusQuestions')).toBe('pastYdusQuestions');
        expect(studyKindOrder('pastYdusQuestions')).toBe(studyKindOrder('pastQuestions') + 1);
        // Stored ids never change: the older kinds keep theirs.
        expect(STUDY_KINDS).toEqual(expect.arrayContaining(['pass', 'pastQuestions', 'questions', 'course', 'video', 'mockExam']));
        const row = { id: 1, subject: 'Dahiliye', pass: 1, startMs: 1_000, endMs: 400_000, studyMs: 399_000, breakMs: 0, source: 'manual' };
        expect(isValidStudySessionRecord({ ...row, kind: 'pastYdusQuestions' })).toBe(true);
    });

    it('sorts own kinds after the built-in ones', () => {
        expect(studyKindOrder('pass')).toBe(0);
        expect(studyKindOrder('custom:Atlas')).toBeGreaterThan(studyKindOrder('mockExam'));
    });

    it('keeps own kinds and the hidden countdown in the preferences, off for older ones', () => {
        expect(normalizeStopwatchPrefs({})).toMatchObject({ customKinds: [], examHidden: false });
        expect(normalizeStopwatchPrefs({ customKinds: ['custom:Atlas', 'bad'], examHidden: true }))
            .toMatchObject({ customKinds: ['custom:Atlas'], examHidden: true });
    });
});

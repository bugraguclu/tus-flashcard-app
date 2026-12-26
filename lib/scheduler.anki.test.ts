import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { getScheduler, formatMinutes, formatDays, withClassicReviewContext, addDaysLocalYMD } from './scheduler';
import type { AppSettings, CardState, Grade } from './types';

// A learning step that crosses the 04:00 day change is counted in days, so these ran red for the
// quarter of an hour before it.
beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 11, 12) }); });
afterAll(() => { vi.useRealTimers(); });

const defaultSettings: AppSettings = {
    language: 'system',
    themeMode: 'system',
    keyBindings: { showAnswer: ' ', again: '1', hard: '2', good: '3', easy: '4', replayAudio: 'r', buryCard: '-', suspendCard: '@', markNote: '*' },
    autoAdvance: false,
    interruptAudioOnAnswer: true,
    showRemainingCount: true,
    showNextReviewTimes: true,
    dailyNewLimit: 20,
    dailyReviewLimit: 200,
    learningSteps: [1, 10],
    lapseSteps: [10],
    graduatingInterval: 1,
    easyInterval: 4,
    startingEase: 2.5,
    lapseIntervalMultiplier: 0,
    minLapseInterval: 1,
    queueOrder: 'after',
    newCardOrder: 'sequential',
    newCardGatherOrder: 'deck',
    reviewSortOrder: 'dueRandom',
    autoPlayAudio: true,
    easyDays: [1, 1, 1, 1, 1, 1, 1],
    hardIntervalMultiplier: 1.2,
    easyBonus: 1.3,
    intervalModifier: 1.0,
    maxInterval: 36500,
    dayRolloverHour: 4,
    learnAheadMinutes: 0,
    algorithm: 'ANKI_V3',
};

function makeNewCard(): CardState {
    return {
        cardId: 101,
        interval: 0,
        repetition: 0,
        dueDate: '2026-03-11',
        dueTime: 0,
        status: 'new',
        suspended: false,
        buried: false,
        easeFactor: 2.5,
        learningStep: 0,
        relearningStep: -1,
        lastReviewedAtMs: 0,
        elapsedDays: 0,
        lapses: 0,
    };
}

function makeReviewCard(overrides: Partial<CardState> = {}): CardState {
    return {
        cardId: 202,
        interval: 10,
        repetition: 4,
        dueDate: '2026-03-11',
        dueTime: 0,
        status: 'review',
        suspended: false,
        buried: false,
        easeFactor: 2.5,
        learningStep: -1,
        relearningStep: -1,
        lastReviewedAtMs: Date.now() - 10 * 86400000,
        elapsedDays: 0,
        lapses: 0,
        ...overrides,
    };
}

const engine = getScheduler('ANKI_V3');

describe('ANKI_V3 scheduler', () => {
    it('uses configured learning steps for new card Again', () => {
        const result = engine.schedule(makeNewCard(), 1 as Grade, defaultSettings);
        expect(result.isLearning).toBe(true);
        expect(result.minutesUntilDue).toBe(1);
        expect(result.stateUpdates.learningStep).toBe(0);
    });

    it('graduates new card after final learning step on Good', () => {
        const card = { ...makeNewCard(), status: 'learning' as const, learningStep: 1 };
        const result = engine.schedule(card, 3 as Grade, defaultSettings);

        expect(result.isLearning).toBe(false);
        expect(result.interval).toBe(1);
        expect(result.stateUpdates.status).toBe('review');
        expect(result.stateUpdates.learningStep).toBe(-1);
    });

    it('sets easeFactor to startingEase on learning graduation (Anki behavior)', () => {
        // Good graduation: easeFactor should be explicitly set to startingEase
        const card = { ...makeNewCard(), status: 'learning' as const, learningStep: 1 };
        const result = engine.schedule(card, 3 as Grade, defaultSettings);
        expect(result.stateUpdates.easeFactor).toBe(defaultSettings.startingEase);

        // Easy graduation: same — Anki uses initial_ease_factor, no +0.15 bonus
        const easyResult = engine.schedule(makeNewCard(), 4 as Grade, defaultSettings);
        expect(easyResult.stateUpdates.easeFactor).toBe(defaultSettings.startingEase);
    });

    it('uses lapseIntervalMultiplier=0 (Anki default: reset to 1 day) on review Again', () => {
        const card = makeReviewCard({ interval: 20 });
        const result = engine.schedule(card, 1 as Grade, defaultSettings);

        expect(result.isLearning).toBe(true);
        expect(result.minutesUntilDue).toBe(10); // lapseSteps[0]
        // lapseIntervalMultiplier=0 means 20*0=0, clamped to 1
        expect(result.stateUpdates.interval).toBe(1);
        expect(result.stateUpdates.relearningStep).toBe(0);
        expect(result.stateUpdates.lapses).toBe(1);
    });

    it('uses custom lapseIntervalMultiplier when set', () => {
        const card = makeReviewCard({ interval: 20 });
        const settings70 = { ...defaultSettings, lapseIntervalMultiplier: 0.7 };
        const result = engine.schedule(card, 1 as Grade, settings70);

        expect(result.stateUpdates.interval).toBe(14); // 20 * 0.7
    });

    it('review Again with no relearning steps returns to review, not relearning (Anki again_review)', () => {
        const card = makeReviewCard({ interval: 20, easeFactor: 2.5, lapses: 1 });
        const noRelearn = { ...defaultSettings, lapseSteps: [], lapseIntervalMultiplier: 0.5 };
        const result = engine.schedule(card, 1 as Grade, noRelearn);

        // Stays a review card with the reduced interval; no relearning demotion.
        expect(result.isLearning).toBe(false);
        expect(result.minutesUntilDue).toBeUndefined();
        expect(result.stateUpdates.status).toBe('review');
        expect(result.stateUpdates.relearningStep).toBe(-1);
        expect(result.stateUpdates.interval).toBe(10); // 20 * 0.5
        // Lapse is still counted and ease still drops by 0.20.
        expect(result.stateUpdates.lapses).toBe(2);
        expect(result.stateUpdates.easeFactor).toBeCloseTo(2.3, 5);
    });

    it('preview labels Again in days when there are no relearning steps', () => {
        const card = makeReviewCard({ interval: 20 });
        const noRelearn = { ...defaultSettings, lapseSteps: [], lapseIntervalMultiplier: 0.5 };
        const preview = engine.previewIntervals(card, noRelearn);

        expect(preview.again).toBe(formatDays(10)); // 20 * 0.5 days, not "1dk"
    });

    it('uses lapseSteps (not learningSteps) during relearning', () => {
        const card = makeReviewCard({
            status: 'learning',
            learningStep: -1,
            relearningStep: 0,
            interval: 7,
        });

        const resultAgain = engine.schedule(card, 1 as Grade, defaultSettings);
        expect(resultAgain.minutesUntilDue).toBe(10);

        const resultGood = engine.schedule(card, 3 as Grade, defaultSettings);
        expect(resultGood.isLearning).toBe(false);
        expect(resultGood.stateUpdates.status).toBe('review');
        expect(resultGood.stateUpdates.interval).toBe(7);
    });

    it('relearning Easy graduates to ivl+1 (Anki behavior)', () => {
        const card = makeReviewCard({
            status: 'learning',
            learningStep: -1,
            relearningStep: 0,
            interval: 10,
        });

        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const good = engine.schedule(card, 3 as Grade, defaultSettings, now).interval;
        const easy = engine.schedule(card, 4 as Grade, defaultSettings, now).interval;

        expect(good).toBe(10);
        expect(easy).toBe(11); // ivl + 1
    });

    it('does not change ease factor during relearning graduation', () => {
        const card = makeReviewCard({
            status: 'learning',
            learningStep: -1,
            relearningStep: 0,
            interval: 10,
            easeFactor: 2.5,
        });

        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const easyResult = engine.schedule(card, 4 as Grade, defaultSettings, now);
        // Anki does NOT change ease during relearning graduation
        expect(easyResult.stateUpdates.easeFactor).toBeUndefined();
    });

    it('keeps review interval ordering hard < good < easy', () => {
        const card = makeReviewCard({ interval: 12, easeFactor: 2.3 });
        const hard = engine.schedule(card, 2 as Grade, defaultSettings).interval;
        const good = engine.schedule(card, 3 as Grade, defaultSettings).interval;
        const easy = engine.schedule(card, 4 as Grade, defaultSettings).interval;

        expect(hard).toBeGreaterThan(0);
        expect(good).toBeGreaterThan(hard);
        expect(easy).toBeGreaterThan(good);
    });

    it('adds overdue bonus for Good and Easy (Anki overdue delay)', () => {
        // Card with interval=10, reviewed 15 days ago (5 days overdue)
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const lastReview = now - 15 * 86400000;
        const card = makeReviewCard({
            interval: 10,
            easeFactor: 2.5,
            lastReviewedAtMs: lastReview, dueDate: '2026-03-07',
            cardId: 999,
        });

        // On-time card (reviewed exactly at interval)
        const onTimeLastReview = now - 10 * 86400000;
        const onTimeCard = makeReviewCard({
            interval: 10,
            easeFactor: 2.5,
            lastReviewedAtMs: onTimeLastReview, dueDate: '2026-03-12',
            cardId: 999,
        });

        const overdueGood = engine.schedule(card, 3 as Grade, defaultSettings, now);
        const onTimeGood = engine.schedule(onTimeCard, 3 as Grade, defaultSettings, now);

        // Overdue card should get a larger interval due to delay/2 bonus
        expect(overdueGood.interval).toBeGreaterThan(onTimeGood.interval);
    });

    it('uses early review formulas for cards reviewed before due date (Anki early review)', () => {
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();

        // Card with interval=10, reviewed after 5 days (5 days early)
        const earlyCard = makeReviewCard({
            interval: 10,
            easeFactor: 2.5,
            lastReviewedAtMs: now - 5 * 86400000, dueDate: '2026-03-17',
            cardId: 500,
        });

        // Same card reviewed on-time (10 days)
        const onTimeCard = makeReviewCard({
            interval: 10,
            easeFactor: 2.5,
            lastReviewedAtMs: now - 10 * 86400000, dueDate: '2026-03-12',
            cardId: 500,
        });

        const earlyGood = engine.schedule(withClassicReviewContext(earlyCard, true), 3 as Grade, defaultSettings, now);
        const onTimeGood = engine.schedule(onTimeCard, 3 as Grade, defaultSettings, now);

        // Early review should produce a shorter interval than on-time
        expect(earlyGood.interval).toBeLessThan(onTimeGood.interval);
    });

    it('maintains hard <= good <= easy ordering for early reviews', () => {
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const card = makeReviewCard({
            interval: 20,
            easeFactor: 2.5,
            lastReviewedAtMs: now - 7 * 86400000, dueDate: '2026-03-25', // 13 days early
            cardId: 600,
        });

        const hard = engine.schedule(withClassicReviewContext(card, true), 2 as Grade, defaultSettings, now).interval;
        const good = engine.schedule(withClassicReviewContext(card, true), 3 as Grade, defaultSettings, now).interval;
        const easy = engine.schedule(withClassicReviewContext(card, true), 4 as Grade, defaultSettings, now).interval;

        expect(hard).toBeGreaterThan(0);
        expect(good).toBeGreaterThanOrEqual(hard);
        expect(easy).toBeGreaterThanOrEqual(good);
    });

    it('uses reduced easy bonus for early reviews (Anki behavior)', () => {
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const card = makeReviewCard({
            interval: 20,
            easeFactor: 2.5,
            lastReviewedAtMs: now - 8 * 86400000, dueDate: '2026-03-24', // 12 days early
            cardId: 700,
        });

        const good = engine.schedule(withClassicReviewContext(card, true), 3 as Grade, defaultSettings, now).interval;
        const easy = engine.schedule(withClassicReviewContext(card, true), 4 as Grade, defaultSettings, now).interval;

        // Easy should be larger than good, but the bonus is reduced
        // reducedBonus = 1.3 - (1.3 - 1.0) / 2 = 1.15 (vs full 1.3)
        expect(easy).toBeGreaterThanOrEqual(good);
        // The gap between easy and good should be modest due to reduced bonus
        expect(easy).toBeLessThan(good * 1.3);
    });

    it('applies intervalModifier to all grades including Hard (Anki behavior)', () => {
        const card = makeReviewCard({ interval: 20, easeFactor: 2.5, cardId: 314 });
        const lowModifier = { ...defaultSettings, intervalModifier: 0.5, hardIntervalMultiplier: 1.2 };
        const neutralModifier = { ...defaultSettings, intervalModifier: 1.0, hardIntervalMultiplier: 1.2 };

        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();

        const hardWithLowModifier = engine.schedule(card, 2 as Grade, lowModifier, now).interval;
        const hardWithNeutralModifier = engine.schedule(card, 2 as Grade, neutralModifier, now).interval;
        const goodWithLowModifier = engine.schedule(card, 3 as Grade, lowModifier, now).interval;
        const goodWithNeutralModifier = engine.schedule(card, 3 as Grade, neutralModifier, now).interval;

        // Anki applies intervalModifier to all grades equally (verified against Rust source)
        expect(hardWithLowModifier).toBeLessThan(hardWithNeutralModifier);
        expect(goodWithLowModifier).toBeLessThan(goodWithNeutralModifier);
    });

    it('rounds intervals the way Anki does in 32-bit floats', () => {
        // Recorded from Anki 26.09.3: a filtered-deck review 933 days early with Hard 1.3 and an
        // interval modifier of 2. 1535 × 1.3 / 2 × 2 is 1995.5 in f64 but 1995.4999 in f32.
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const settings = { ...defaultSettings, hardIntervalMultiplier: 1.3, intervalModifier: 2.0, easyBonus: 2.0 };
        const card = withClassicReviewContext(makeReviewCard({
            interval: 1535, easeFactor: 4.0, dueDate: addDaysLocalYMD(933, new Date(now), 4),
        }), true);
        const intervals = ([2, 3, 4] as const).map((grade) => engine.schedule(card, grade, settings, now).interval);
        expect(intervals).toEqual([1995, 4816, 7224]);
    });

    it('counts days late and the minimums from a stored interval of 0, as Anki does', () => {
        // Set Due Date under FSRS leaves a review card at ivl 0; with FSRS off, Anki takes a day as
        // the base but measures lateness and the Hard minimum from the 0 it stores.
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const card = makeReviewCard({ interval: 0, easeFactor: 2.5, dueDate: '2026-03-12' });
        expect(engine.schedule(card, 2 as Grade, defaultSettings, now).interval).toBe(1);
        expect(engine.schedule({ ...card, dueDate: '2026-03-08' }, 2 as Grade, defaultSettings, now).interval).toBe(1);
    });

    // Anki seeds review fuzz with `card id + reps` (`get_fuzz_seed`), so the pick depends on the
    // card and how often it has been answered, never on the clock.
    it('fuzzes deterministically from the card id and its review count', () => {
        const baseCard = makeReviewCard({ interval: 30, easeFactor: 2.5, cardId: 42, repetition: 5 });
        const now = new Date(2026, 2, 12, 13, 0, 0, 0).getTime();

        const first = engine.schedule(baseCard, 3 as Grade, defaultSettings, now).interval;
        const second = engine.schedule(baseCard, 3 as Grade, defaultSettings, now + 60_000).interval;
        expect(first).toBe(second);

        const differentCards = [77, 78, 79].map((cardId) => (
            engine.schedule({ ...baseCard, cardId }, 3 as Grade, defaultSettings, now).interval
        ));
        const differentReps = [6, 7, 8].map((repetition) => (
            engine.schedule({ ...baseCard, repetition }, 3 as Grade, defaultSettings, now).interval
        ));

        expect(differentCards.some((value) => value !== first)).toBe(true);
        expect(differentReps.some((value) => value !== first)).toBe(true);
    });

    it('never drops ease below 1.3', () => {
        const card = makeReviewCard({ easeFactor: 1.3 });
        const result = engine.schedule(card, 1 as Grade, defaultSettings);
        expect(result.stateUpdates.easeFactor).toBe(1.3);
    });

    it('tracks elapsedDays from the due day and interval in filtered review', () => {
        const now = new Date(2026, 2, 12, 12, 0, 0, 0).getTime();
        const lastReview = now - 3 * 86400000;
        const card = makeReviewCard({ lastReviewedAtMs: lastReview, cardId: 333, dueDate: '2026-03-19' });

        const result = engine.schedule(withClassicReviewContext(card, true), 3 as Grade, defaultSettings, now);
        expect(result.stateUpdates.elapsedDays).toBe(3);
    });

    it('preview uses relearning step durations', () => {
        const card = makeReviewCard({
            status: 'learning',
            learningStep: -1,
            relearningStep: 0,
            interval: 9,
        });
        const preview = engine.previewIntervals(card, defaultSettings);
        expect(preview.again).toBe('10dk');
        expect(preview.good).toContain('g');
    });

    it('Hard at last learning step repeats current delay (Anki v3)', () => {
        // At step 1 (last step, 10min) with steps [1, 10]
        const card = { ...makeNewCard(), status: 'learning' as const, learningStep: 1 };
        const preview = engine.previewIntervals(card, defaultSettings);
        // Anki v3: Hard at last step = current step delay (10min), NOT 1.5x (15min)
        expect(preview.hard).toBe('10dk');
        expect(preview.again).toBe('1dk');
        expect(preview.good).toBe('1 gün');
        expect(preview.easy).toBe(formatDays(engine.schedule(card, 4, defaultSettings).interval));

        // Also verify the actual scheduling gives 10min, not 15min
        const result = engine.schedule(card, 2 as Grade, defaultSettings);
        expect(result.minutesUntilDue).toBe(10);
    });

    it('Hard at first learning step uses avg(current, next) when next exists (Anki v3)', () => {
        // steps [1, 10], step 0: avg(1, 10) = 5.5 → round(6) = 6min
        const card = makeNewCard();
        const preview = engine.previewIntervals(card, defaultSettings);
        expect(preview.hard).toBe('6dk');
        expect(preview.again).toBe('1dk');
        expect(preview.good).toBe('10dk');
        expect(preview.easy).toBe(formatDays(engine.schedule(card, 4, defaultSettings).interval));
    });

    it('Hard at first learning step uses 150% when no next step exists (Anki v3)', () => {
        // steps [5], step 0: ceil(5 * 1.5) = 8min
        const card = makeNewCard();
        const singleStep = { ...defaultSettings, learningSteps: [5] };
        const preview = engine.previewIntervals(card, singleStep);
        expect(preview.hard).toBe('8dk');
    });

    it('rejects invalid grades at runtime', () => {
        const card = makeReviewCard();
        expect(() => engine.schedule(card, 0 as Grade, defaultSettings)).toThrow('Invalid grade');
        expect(() => engine.schedule(card, 5 as Grade, defaultSettings)).toThrow('Invalid grade');
    });

    it('formats minutes and days for button labels', () => {
        expect(formatMinutes(5)).toBe('5dk');
        // Anki's spans: the largest unit that fits, one decimal, no trailing ".0".
        expect(formatMinutes(90)).toBe('1.5sa');
        expect(formatDays(14)).toContain('14');
        expect(formatDays(30)).toBe('30 gün');
        expect(formatDays(45)).toBe('1.5 ay');
        expect(formatDays(31)).toBe('1 ay');
        expect(formatDays(400)).toBe('1.1 yıl');
    });
});

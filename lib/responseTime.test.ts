// What a learner can wait for has one set of numbers: nothing is held back, only what has to be
// seen or read has a minimum (docs/YANIT_SURELERI.md).
import { describe, expect, it } from 'vitest';
import { MotionDuration } from './motion';
import {
    CONFIRMATION_MS, noticeDuration, ResponseBudget, SEARCH_PAUSE_MS, WAIT_INDICATOR_DELAY_MS,
    WAIT_INDICATOR_MIN_MS, waitIndicatorHold,
} from './responseTime';

describe('the response budgets', () => {
    it('aim below their limits, and what the hand does itself is the quickest', () => {
        for (const { target, limit } of Object.values(ResponseBudget)) expect(target).toBeLessThan(limit);
        expect(ResponseBudget.direct.limit).toBeLessThan(ResponseBudget.update.target);
    });

    it('show an indicator only for what missed its target', () => {
        expect(WAIT_INDICATOR_DELAY_MS).toBeGreaterThanOrEqual(ResponseBudget.update.target);
        expect(WAIT_INDICATOR_DELAY_MS).toBeGreaterThanOrEqual(ResponseBudget.screen.target);
        expect(SEARCH_PAUSE_MS).toBeLessThan(ResponseBudget.update.target);
    });

    it('keep every transition between noticeable and slow', () => {
        for (const [name, ms] of Object.entries(MotionDuration)) {
            expect(ms, name).toBeGreaterThanOrEqual(100);
            expect(ms, name).toBeLessThanOrEqual(400);
        }
    });
});

describe('waitIndicatorHold', () => {
    it('adds nothing when the indicator never appeared', () => {
        expect(waitIndicatorHold(0)).toBe(0);
        expect(waitIndicatorHold(WAIT_INDICATOR_DELAY_MS)).toBe(0);
    });

    it('fills up the minimum of one that did, and no more', () => {
        expect(waitIndicatorHold(WAIT_INDICATOR_DELAY_MS + 1)).toBe(WAIT_INDICATOR_MIN_MS - 1);
        expect(waitIndicatorHold(700)).toBe(100);
        expect(waitIndicatorHold(5000)).toBe(0);
    });
});

describe('noticeDuration', () => {
    it('gives a short word the time to be noticed', () => {
        expect(noticeDuration('Not eklendi')).toBe(CONFIRMATION_MS);
    });

    it('gives a sentence the time to be read', () => {
        const leech = 'Kart “Sürekli Unutulan Kart” olarak işaretlendi ve askıya alındı.';
        expect(noticeDuration(leech)).toBe(1000 + leech.length * 60);
    });

    it('never keeps a message for longer than six seconds', () => {
        expect(noticeDuration('a'.repeat(500))).toBe(6000);
    });
});

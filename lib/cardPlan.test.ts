import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
    CARD_PLAN_COURSES, CARD_PLAN_LIMITS, addDaysToYmd, cardPlanFromLink, cardPlanScopeOf, clampCardPlanInput,
    daysUntilYmd, recommendedCardPlanPace, runCardPlan,
} from './cardPlan';
import { CARD_PLAN_DATA } from './cardPlanData';

describe('card plan data', () => {
    it('is the website planner\'s kernels and course counts, unchanged', () => {
        const site = JSON.parse(readFileSync(join(__dirname, '..', 'website', 'src', 'data', 'generated', 'fsrs-planner.json'), 'utf8'));
        expect(CARD_PLAN_DATA.kernels).toEqual(site.kernels);
        expect(CARD_PLAN_DATA.scales).toEqual(site.scales);
        expect(CARD_PLAN_DATA.maxDays).toBe(site.maxDays);
        expect(CARD_PLAN_DATA.courses).toEqual(site.courses.map((c: any) => ({ id: c.id, name: c.name, group: c.group, cards: c.cards })));
    });

    it('covers the 9,575-card pack in curriculum order', () => {
        expect(CARD_PLAN_COURSES).toHaveLength(12);
        expect(CARD_PLAN_COURSES.reduce((sum, course) => sum + course.cards, 0)).toBe(9575);
        expect(CARD_PLAN_COURSES[0].name).toBe('Anatomi');
        expect(CARD_PLAN_COURSES[11].group).toBe('karma');
    });
});

describe('card plan', () => {
    it('gives the numbers the website shows for the same plan', () => {
        // The home page's default at 113 days: 97 new cards a day, first pass on day 99.
        const plan = runCardPlan({ days: 113, newPerDay: 97, scope: 'all', retention: 90, weekDays: 7 });
        expect(plan.totalCards).toBe(9575);
        expect(plan.recommendedPace).toBe(97);
        expect(plan.finishDay).toBe(99);
        expect(plan.avgCards).toBe(531);
        expect(plan.peakCards).toBe(726);
        expect(plan.avgMinutes).toBe(174);
        expect(plan.peakMinutes).toBe(230);
        expect(plan.memorized).toBe(9076);
        expect(plan.memorizedPct).toBe(94.8);
        expect(plan.tone).toBe('warn');
        expect(plan.dailyCards).toHaveLength(113);
    });

    it('says so when the pace cannot reach the exam', () => {
        const plan = runCardPlan({ days: 60, newPerDay: 20, scope: 'all' });
        expect(plan.finishDay).toBeNull();
        expect(plan.introduced).toBe(20 * (60 - CARD_PLAN_LIMITS.bufferDays));
        expect(plan.tone).toBe('bad');
        expect(plan.recommendedPace).toBeGreaterThan(CARD_PLAN_LIMITS.maxPace);
    });

    it('opens no new card on rest days or in the last two weeks', () => {
        expect(recommendedCardPlanPace(1000, 114, 7)).toBe(10);
        expect(recommendedCardPlanPace(1000, 114, 5)).toBe(14);
        const plan = runCardPlan({ days: 114, newPerDay: 15, scope: 'custom', courseIds: ['bka-anatomi', 'bka-fhe'], weekDays: 5 });
        expect(plan.totalCards).toBe(1074);
        expect(plan.bufferDays).toBe(14);
        expect(plan.finishDay).not.toBeNull();
        expect(plan.finishDay!).toBeLessThanOrEqual(100);
    });

    it('fits the pace into a daily time budget', () => {
        const plan = runCardPlan({ days: 113, mode: 'time', minutes: 120, scope: 'temel', retention: 85 });
        expect(plan.fitsMinutes).toBe(true);
        expect(plan.pace).toBe(160);
        expect(plan.avgMinutes).toBeLessThanOrEqual(120);
        const tight = runCardPlan({ days: 400, mode: 'time', minutes: 30, scope: 'all', retention: 93 });
        expect(tight.avgMinutes <= 30).toBe(tight.fitsMinutes);
    });

    it('a lower target retention means fewer reviews', () => {
        const at = (retention: 85 | 90 | 93) => runCardPlan({ days: 180, newPerDay: 60, retention }).avgCards;
        expect(at(85)).toBeLessThan(at(90));
        expect(at(90)).toBeLessThan(at(93));
    });

    it('clamps what it is given', () => {
        const input = clampCardPlanInput({ days: 5, newPerDay: 9999, retention: 70 as any, weekDays: 3 as any, scope: 'nope' as any });
        expect(input).toMatchObject({ days: 30, newPerDay: 160, retention: 90, weekDays: 7, scope: 'all' });
        expect(input.courseIds).toHaveLength(12);
    });

    it('reads the plan the website hands over', () => {
        expect(cardPlanFromLink({})).toBeNull();
        expect(cardPlanFromLink({ gun: '113', hiz: '97', hafta: '7', hedef: '90', kapsam: 'all' }))
            .toMatchObject({ days: 113, newPerDay: 97, weekDays: 7, retention: 90, scope: 'all', mode: 'new' });
        const custom = cardPlanFromLink({ gun: '200', hiz: '30', hafta: '5', hedef: '85', kapsam: 'custom', dersler: 'anatomi,fhe,yok' });
        expect(custom).toMatchObject({ scope: 'custom', weekDays: 5, retention: 85, courseIds: ['bka-anatomi', 'bka-fhe'] });
        expect(cardPlanFromLink({ gun: 'abc', hiz: '<script>', kapsam: 'custom', dersler: '' }))
            .toMatchObject({ days: 180, newPerDay: 60, scope: 'all' });
    });

    it('names a whole group by its scope', () => {
        expect(cardPlanScopeOf(CARD_PLAN_COURSES.map((c) => c.id))).toBe('all');
        expect(cardPlanScopeOf(CARD_PLAN_COURSES.filter((c) => c.group === 'temel').map((c) => c.id))).toBe('temel');
        expect(cardPlanScopeOf(['bka-anatomi'])).toBe('custom');
    });

    it('counts days between dates', () => {
        expect(daysUntilYmd('2026-12-04', '2027-03-27')).toBe(113);
        expect(daysUntilYmd('2026-12-04', 'x')).toBeNull();
        expect(addDaysToYmd('2026-12-04', 98)).toBe('2027-03-12');
    });
});

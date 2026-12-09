// The first-run flow's rules (components/welcome/OnboardingFlow.tsx): which screens let the learner
// on, the ÖSYM figures they show, and which settings the answers become.
import { describe, expect, it } from 'vitest';
import {
    ONBOARDING_SCREENS,
    UNDECIDED_BRANCH,
    accusativeSuffix,
    branchFacts,
    canContinue,
    daysUntilExam,
    examDateLabel,
    examMonthLabel,
    formatScore,
    formatWhole,
    initialOnboardingAnswers,
    newCardsByExam,
    onboardingCardZoom,
    onboardingProfile,
    onboardingSettingsPatch,
    parseOnboardingProfile,
    previousScreenIndex,
    rulerShare,
    scoreDistance,
    searchBranches,
    timelineGrade,
} from './onboarding';
import { ONBOARDING_ALL_BRANCHES, ONBOARDING_BRANCHES } from './onboardingBranches';

const fresh = () => initialOnboardingAnswers('light', null);

describe('the screens', () => {
    it('are eighteen, and only the branch, the exam date and the question type hold the learner until answered', () => {
        expect(ONBOARDING_SCREENS).toHaveLength(18);
        expect(ONBOARDING_SCREENS.slice(8, 11)).toEqual(['timeline', 'questionType', 'daily']);
        expect(ONBOARDING_SCREENS.slice(11, 14)).toEqual(['look', 'accent', 'cardText']);
        const answers = fresh();
        const held = ONBOARDING_SCREENS.filter((screen) => !canContinue(screen, answers));
        expect(held).toEqual(['branch', 'exam', 'questionType']);
        expect(canContinue('questionType', { ...answers, questionType: 'multipleChoice' })).toBe(true);
        expect(canContinue('branch', { ...answers, branchId: UNDECIDED_BRANCH })).toBe(true);
        expect(canContinue('exam', { ...answers, examYmd: '2027-03-27' })).toBe(true);
    });

    it('go back over the screen that moves on by itself', () => {
        const goalCard = ONBOARDING_SCREENS.indexOf('goalCard');
        expect(ONBOARDING_SCREENS[previousScreenIndex(goalCard)]).toBe('reminder');
        expect(previousScreenIndex(1)).toBe(0);
        expect(previousScreenIndex(0)).toBe(0);
    });
});

describe('the target branch', () => {
    it('keeps every branch inside the period’s own range, placed never above quota', () => {
        expect(ONBOARDING_BRANCHES.length).toBeGreaterThan(20);
        for (const branch of ONBOARDING_BRANCHES) {
            expect(branch.placed).toBeLessThanOrEqual(branch.quota);
            expect(branch.minScore).toBeGreaterThanOrEqual(ONBOARDING_ALL_BRANCHES.minScore);
            expect(branch.maxScore).toBeLessThanOrEqual(ONBOARDING_ALL_BRANCHES.maxScore);
            expect(branch.minScore).toBeLessThan(branch.maxScore);
        }
        expect(new Set(ONBOARDING_BRANCHES.map((branch) => branch.id)).size).toBe(ONBOARDING_BRANCHES.length);
    });

    it('shows ÖSYM’s Radyoloji row as published, and the whole table for an open target', () => {
        expect(branchFacts('radyoloji')).toMatchObject({ quota: 326, placed: 324, minScore: 59.71836, maxScore: 79.64883, programs: 97, general: false });
        expect(branchFacts(UNDECIDED_BRANCH)).toMatchObject({ quota: 8637, placed: 7625, programs: 2941, minScore: 45.01272, maxScore: 85, general: true });
        expect(branchFacts(null).general).toBe(true);
    });

    it('searches by everyday name, official name and alias, in Turkish order and case', () => {
        expect(searchBranches('').map((branch) => branch.name).slice(0, 2)).toEqual(['Acil Tıp', 'Aile Hekimliği']);
        expect(searchBranches('dahiliye').map((branch) => branch.id)).toEqual(['ic']);
        expect(searchBranches('İÇ HAST').map((branch) => branch.id)).toEqual(['ic']);
        expect(searchBranches('zührevi').map((branch) => branch.id)).toEqual(['dermatoloji']);
        expect(searchBranches('yok böyle')).toEqual([]);
    });

    it('writes numbers the Turkish way', () => {
        expect(formatScore(59.71836)).toBe('59,72');
        expect(formatScore(85)).toBe('85,00');
        expect(formatWhole(8637)).toBe('8.637');
        expect([324, 113, 98, 62, 837, 40, 100, 256, 169].map(accusativeSuffix)).toEqual(['ü', 'ü', 'i', 'si', 'si', 'ı', 'ü', 'sı', 'u']);
    });
});

describe('the exam date', () => {
    it('counts the days to the exam morning in Türkiye', () => {
        expect(daysUntilExam('2027-03-27', new Date('2027-03-26T10:15:00+03:00'))).toBe(1);
        expect(daysUntilExam('2027-03-27', new Date('2027-03-27T08:00:00+03:00'))).toBe(1);
        expect(daysUntilExam('2027-03-27', new Date('2027-04-01T00:00:00+03:00'))).toBe(0);
        expect(daysUntilExam('nonsense')).toBe(0);
    });

    it('names the date without a time zone', () => {
        expect(examDateLabel('2027-03-27', 'tr')).toBe('27 Mart 2027');
        expect(examDateLabel('2027-08-22', 'en')).toBe('22 August 2027');
        expect(examMonthLabel('2027-08-22', 'tr')).toBe('Ağustos 2027');
    });
});

describe('the distance to the target', () => {
    it('places scores on the 40–90 ruler', () => {
        expect(rulerShare(40)).toBe(0);
        expect(rulerShare(65)).toBe(0.5);
        expect(rulerShare(120)).toBe(1);
    });

    it('measures the gap below the branch’s smallest score, and none above it', () => {
        const below = scoreDistance({ branchId: 'radyoloji', score: 55, noScore: false });
        expect(below.above).toBe(false);
        expect(below.gap).toBeCloseTo(4.71836, 5);
        expect(below.gapWidth).toBeCloseTo(below.bandStart - below.dot, 10);
        const above = scoreDistance({ branchId: 'acil', score: 60, noScore: false });
        expect(above.above).toBe(true);
        expect(above.gapWidth).toBe(0);
        expect(scoreDistance({ branchId: 'acil', score: 60, noScore: true })).toMatchObject({ hasScore: false, gapWidth: 0 });
    });
});

describe('what the answers become', () => {
    it('draws the learner’s grades, or a sample for a card that was not graded', () => {
        expect(timelineGrade({ grade1: 'again', grade2: null }, 1)).toBe('again');
        expect(timelineGrade({ grade1: 'again', grade2: null }, 2)).toBe('easy');
    });

    it('changes no setting for the daily goal, and sets the reminder only when iOS allowed it', () => {
        const answers = { ...fresh(), dailyNew: 40 as const, reminderTime: '22:30' as const };
        expect(onboardingSettingsPatch(answers)).toEqual({});
        expect(onboardingSettingsPatch({ ...answers, reminder: 'off' })).toEqual({});
        expect(onboardingSettingsPatch({ ...answers, reminder: 'on' })).toEqual({
            studyNotificationsEnabled: true,
            studyNotificationHour: 22,
            studyNotificationMinute: 30,
        });
        expect(newCardsByExam(100, 20)).toBe(2000);
    });

    it('writes the card text size only when the slider was moved, on a step Settings accepts', () => {
        expect(onboardingSettingsPatch({ ...fresh(), cardZoom: 130 })).toEqual({ cardZoomPercent: 130 });
        expect(onboardingSettingsPatch({ ...fresh(), questionType: 'multipleChoice' })).toEqual({ newCardQuestionType: 'multipleChoice' });
        expect(onboardingSettingsPatch({ ...fresh(), questionType: 'classic', reminder: 'on' })).toMatchObject({ newCardQuestionType: 'classic', studyNotificationsEnabled: true });
        expect(onboardingSettingsPatch({ ...fresh(), cardZoom: 120, reminder: 'on' })).toMatchObject({ cardZoomPercent: 120, studyNotificationsEnabled: true });
        expect([undefined, 100, 175, 50, 114].map(onboardingCardZoom)).toEqual([100, 100, 150, 80, 110]);
    });

    it('starts from the accent in use and falls back to the app’s own for an unknown one', () => {
        expect(initialOnboardingAnswers('dark', null, '#AB12CD').accentColor).toBe('#ab12cd');
        expect(initialOnboardingAnswers('dark', null, 'nope').accentColor).toBe('teal');
        expect(fresh().cardZoom).toBeNull();
    });

    it('keeps the branch and the mock score, and reads back only what it knows', () => {
        expect(onboardingProfile({ ...fresh(), branchId: 'radyoloji', score: 61, dailyNew: 40 })).toEqual({ branchId: 'radyoloji', score: 61, dailyNew: 40 });
        expect(onboardingProfile({ ...fresh(), branchId: UNDECIDED_BRANCH, noScore: true })).toEqual({ branchId: null, score: null, dailyNew: 20 });
        expect(parseOnboardingProfile('{"branchId":"radyoloji","score":61,"dailyNew":10}')).toEqual({ branchId: 'radyoloji', score: 61, dailyNew: 10 });
        expect(parseOnboardingProfile('{"branchId":"uydurma","score":999,"dailyNew":7}')).toEqual({ branchId: null, score: null, dailyNew: 20 });
        expect(parseOnboardingProfile('not json')).toBeNull();
        expect(parseOnboardingProfile(null)).toBeNull();
    });
});

/**
 * The first-run flow's rules, with no React and no storage: which screens there are, when a screen
 * lets the learner go on, and every number the screens show. `components/welcome/` draws it and
 * `lib/onboardingApply.ts` writes the answers to the settings the rest of the app reads.
 */
import {
    ONBOARDING_ALL_BRANCHES,
    ONBOARDING_BRANCHES,
    type OnboardingBranch,
} from './onboardingBranches';
import { DEFAULT_ACCENT, normalizeAccentColor } from './accentTheme';
import { DEFAULT_STUDY_PET, type StudyPet } from './pets';

export const ONBOARDING_SCREENS = [
    'welcome', 'branch', 'branchFacts', 'exam', 'score', 'distance', 'card1', 'card2',
    'timeline', 'questionType', 'daily', 'look', 'accent', 'cardText', 'reminder', 'preparing', 'goalCard', 'plans',
] as const;
export type OnboardingScreen = typeof ONBOARDING_SCREENS[number];

export type OnboardingGrade = 'again' | 'hard' | 'good' | 'easy';
export type OnboardingThemeMode = 'light' | 'dark' | 'system';
/** The question type new cards open with: Settings › Editing › Question type for new cards. */
export type OnboardingQuestionType = 'classic' | 'multipleChoice';

/** "Henüz karar vermedim": the learner goes on with the whole placement table. */
export const UNDECIDED_BRANCH = 'none';

export const DAILY_NEW_CHOICES = [10, 20, 40] as const;
export type DailyNewChoice = typeof DAILY_NEW_CHOICES[number];

export const REMINDER_TIMES = ['08:00', '13:00', '20:00', '22:30'] as const;
export type ReminderTime = typeof REMINDER_TIMES[number];

/** The card text sizes the flow offers, as the percent Settings › Card zoom holds. */
export const CARD_ZOOM_MIN = 80;
export const CARD_ZOOM_MAX = 150;
export const CARD_ZOOM_STEP = 10;
/** The size card text is drawn at 100%: the default note types' 20 px. */
export const CARD_TEXT_BASE = 20;

/** A stored card zoom brought onto the flow's steps. */
export function onboardingCardZoom(value: unknown): number {
    const percent = Number(value);
    if (!Number.isFinite(percent)) return 100;
    const stepped = Math.round(percent / CARD_ZOOM_STEP) * CARD_ZOOM_STEP;
    return Math.max(CARD_ZOOM_MIN, Math.min(CARD_ZOOM_MAX, stepped));
}

export const SCORE_MIN = 40;
export const SCORE_MAX = 80;
/** The score ruler runs past the slider, up to the highest placement scores. */
const RULER_MIN = 40;
const RULER_MAX = 90;

export interface OnboardingAnswers {
    /** A branch id, `UNDECIDED_BRANCH`, or null until the learner picks. */
    branchId: string | null;
    /** YYYY-MM-DD of the TUS the learner sits, or null until picked. */
    examYmd: string | null;
    score: number;
    /** "Henüz deneme çözmedim". */
    noScore: boolean;
    grade1: OnboardingGrade | null;
    grade2: OnboardingGrade | null;
    /** The question type the learner wants to write; null until picked. */
    questionType: OnboardingQuestionType | null;
    dailyNew: DailyNewChoice;
    /** Whether the learner touched the daily choice; the bear only reacts to a choice made. */
    dailyTouched: boolean;
    themeMode: OnboardingThemeMode;
    /** A preset id or `#rrggbb` (lib/accentTheme.ts); saved the moment it is picked. */
    accentColor: string;
    /** Card text size as a percent, null until the learner moves the slider. */
    cardZoom: number | null;
    pet: StudyPet;
    reminderTime: ReminderTime;
    /** Whether iOS granted notifications on the reminder screen; null if it was skipped. */
    reminder: 'on' | 'off' | null;
}

export function initialOnboardingAnswers(
    themeMode: OnboardingThemeMode,
    pet: StudyPet | null,
    accentColor: string = DEFAULT_ACCENT,
): OnboardingAnswers {
    return {
        branchId: null,
        examYmd: null,
        score: 55,
        noScore: false,
        grade1: null,
        grade2: null,
        questionType: null,
        dailyNew: 20,
        dailyTouched: false,
        themeMode,
        accentColor: normalizeAccentColor(accentColor),
        cardZoom: null,
        pet: pet ?? DEFAULT_STUDY_PET,
        reminderTime: '20:00',
        reminder: null,
    };
}

/** Whether the screen's main button is live. Screens that only inform always let the learner on. */
export function canContinue(screen: OnboardingScreen, answers: OnboardingAnswers): boolean {
    if (screen === 'branch') return answers.branchId !== null;
    if (screen === 'exam') return answers.examYmd !== null;
    if (screen === 'questionType') return answers.questionType !== null;
    return true;
}

/** The screen Back returns to: the preparing screen moves on by itself, so Back skips over it. */
export function previousScreenIndex(index: number): number {
    const previous = Math.max(0, index - 1);
    return ONBOARDING_SCREENS[previous] === 'preparing' ? previous - 1 : previous;
}

/* ---------- target branch ---------- */

export interface BranchFacts {
    id: string;
    name: string;
    officialName: string;
    quota: number;
    placed: number;
    minScore: number;
    maxScore: number;
    programs: number;
    /** True for the whole table shown to a learner who has not picked a branch. */
    general: boolean;
}

export function branchFacts(branchId: string | null): BranchFacts {
    const branch = ONBOARDING_BRANCHES.find((item) => item.id === branchId);
    if (branch) return { ...branch, general: false };
    return {
        id: UNDECIDED_BRANCH,
        name: '',
        officialName: '',
        quota: ONBOARDING_ALL_BRANCHES.quota,
        placed: ONBOARDING_ALL_BRANCHES.placed,
        minScore: ONBOARDING_ALL_BRANCHES.minScore,
        maxScore: ONBOARDING_ALL_BRANCHES.maxScore,
        programs: ONBOARDING_ALL_BRANCHES.programs,
        general: true,
    };
}

const trLower = (text: string): string => text.toLocaleLowerCase('tr');

/** The branches in Turkish alphabetical order, narrowed by what the learner typed. */
export function searchBranches(query: string): OnboardingBranch[] {
    const needle = trLower(query.trim());
    return [...ONBOARDING_BRANCHES]
        .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
        .filter((branch) => !needle || trLower(`${branch.name} ${branch.officialName} ${branch.aliases}`).includes(needle));
}

/** A placement score as ÖSYM prints it in Turkish: two decimals, a comma. */
export function formatScore(value: number): string {
    return value.toFixed(2).replace('.', ',');
}

/** Whole numbers with the Turkish thousands dot: 8.637. */
export function formatWhole(value: number): string {
    return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * The accusative ending a Turkish number takes, by how its last word is read: 324'ü, 113'ü,
 * 98'i, 62'si, 40'ı, 100'ü.
 */
export function accusativeSuffix(value: number): string {
    const ones = value % 10;
    const tens = Math.floor((value % 100) / 10);
    if (ones) return ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][ones];
    if (tens) return ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][tens];
    return 'ü';
}

/* ---------- exam date ---------- */

const DAY_MS = 86_400_000;

/** Days left to the exam morning (10:15 in Türkiye), counting today; never below zero. */
export function daysUntilExam(examYmd: string, now: Date = new Date()): number {
    const exam = Date.parse(`${examYmd}T10:15:00+03:00`);
    if (!Number.isFinite(exam)) return 0;
    return Math.max(0, Math.ceil((exam - now.getTime()) / DAY_MS));
}

const TR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "27 Mart 2027" / "27 March 2027" from YYYY-MM-DD, without going through a time zone. */
export function examDateLabel(examYmd: string, locale: 'tr' | 'en'): string {
    const [year, month, day] = examYmd.split('-').map(Number);
    const months = locale === 'tr' ? TR_MONTHS : EN_MONTHS;
    return `${day} ${months[month - 1] ?? ''} ${year}`;
}

/** "Mart 2027": how the bear names the exam the learner picked. */
export function examMonthLabel(examYmd: string, locale: 'tr' | 'en'): string {
    return examDateLabel(examYmd, locale).split(' ').slice(1).join(' ');
}

/** Where the days left sit on a bar whose full width is one year; it only compares two dates. */
export function yearShare(days: number): number {
    return Math.min(1, days / 365);
}

/* ---------- distance to the target ---------- */

/** A score's place on the 40–90 ruler, as a share of its width. */
export function rulerShare(score: number): number {
    return (Math.max(RULER_MIN, Math.min(RULER_MAX, score)) - RULER_MIN) / (RULER_MAX - RULER_MIN);
}

export interface ScoreDistance {
    hasScore: boolean;
    /** Points between the learner's last mock exam and the branch's smallest placement score. */
    gap: number;
    /** True when the mock score is already at or above that smallest score. */
    above: boolean;
    /** Ruler shares: the placed band, the learner's dot and the dashed gap between them. */
    bandStart: number;
    bandEnd: number;
    dot: number;
    gapStart: number;
    gapWidth: number;
}

export function scoreDistance(answers: Pick<OnboardingAnswers, 'branchId' | 'score' | 'noScore'>): ScoreDistance {
    const facts = branchFacts(answers.branchId);
    const hasScore = !answers.noScore;
    const diff = facts.minScore - answers.score;
    const bandStart = rulerShare(facts.minScore);
    const dot = rulerShare(answers.score);
    return {
        hasScore,
        gap: Math.abs(diff),
        above: diff <= 0,
        bandStart,
        bandEnd: rulerShare(facts.maxScore),
        dot,
        gapStart: Math.min(dot, bandStart),
        gapWidth: hasScore && diff > 0 ? bandStart - dot : 0,
    };
}

/* ---------- demo cards ---------- */

/**
 * When a brand-new card comes back after each grade with the app's default steps (1 min, 10 min;
 * Hard is their mean, Easy graduates at 4 days), and where that sits on the four-stop timeline.
 */
export const GRADE_TIMELINE: Record<OnboardingGrade, { share: number }> = {
    again: { share: 0.25 },
    hard: { share: 0.5 },
    good: { share: 0.75 },
    easy: { share: 1 },
};

/** The grade drawn on the timeline: the learner's, or a sample when a card was skipped by link. */
export function timelineGrade(answers: Pick<OnboardingAnswers, 'grade1' | 'grade2'>, card: 1 | 2): OnboardingGrade {
    return (card === 1 ? answers.grade1 : answers.grade2) ?? (card === 1 ? 'good' : 'easy');
}

/* ---------- daily pace and reminder ---------- */

/** New cards studied by exam day at this pace, if the goal is met every day. */
export function newCardsByExam(days: number, dailyNew: number): number {
    return days * dailyNew;
}

export function reminderClock(time: ReminderTime): { hour: number; minute: number } {
    const [hour, minute] = time.split(':').map(Number);
    return { hour, minute };
}

/* ---------- what is kept ---------- */

/** The part of the answers no existing setting holds, stored as one JSON row. */
export interface OnboardingProfile {
    branchId: string | null;
    /** The last mock-exam score, or null for "not yet". */
    score: number | null;
    /**
     * The new cards a day the learner aims for. A goal, not a limit: the study queue has no daily
     * new-card cap (`NEW_CARD_WINDOW` in `studyQueue.ts`), so no setting could hold it.
     */
    dailyNew: DailyNewChoice;
}

export function onboardingProfile(answers: OnboardingAnswers): OnboardingProfile {
    return {
        branchId: answers.branchId && answers.branchId !== UNDECIDED_BRANCH ? answers.branchId : null,
        score: answers.noScore ? null : answers.score,
        dailyNew: answers.dailyNew,
    };
}

export function parseOnboardingProfile(raw: string | null): OnboardingProfile | null {
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw) as Partial<OnboardingProfile> | null;
        if (!parsed || typeof parsed !== 'object') return null;
        const known = typeof parsed.branchId === 'string' && ONBOARDING_BRANCHES.some((branch) => branch.id === parsed.branchId);
        const score = typeof parsed.score === 'number' && parsed.score >= SCORE_MIN && parsed.score <= SCORE_MAX ? parsed.score : null;
        const dailyNew = DAILY_NEW_CHOICES.find((choice) => choice === parsed.dailyNew) ?? 20;
        return { branchId: known ? parsed.branchId as string : null, score, dailyNew };
    } catch {
        return null;
    }
}

/**
 * The app settings the flow changes at its end: the card text size if the learner moved its
 * slider, and the reminder only when iOS allowed it. Everything else in the settings stays as it
 * was (the appearance and the accent colour are saved the moment they are picked).
 */
export function onboardingSettingsPatch(answers: OnboardingAnswers): {
    cardZoomPercent?: number;
    studyNotificationsEnabled?: true;
    studyNotificationHour?: number;
    studyNotificationMinute?: number;
    newCardQuestionType?: OnboardingQuestionType;
} {
    const zoom = {
        ...(answers.cardZoom === null ? {} : { cardZoomPercent: onboardingCardZoom(answers.cardZoom) }),
        ...(answers.questionType === null ? {} : { newCardQuestionType: answers.questionType }),
    };
    if (answers.reminder !== 'on') return zoom;
    const { hour, minute } = reminderClock(answers.reminderTime);
    return {
        ...zoom,
        studyNotificationsEnabled: true,
        studyNotificationHour: hour,
        studyNotificationMinute: minute,
    };
}

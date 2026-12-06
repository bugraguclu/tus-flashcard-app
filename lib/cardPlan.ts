/**
 * Kart Planı: how many new cards a day reach the exam, and what that costs in daily reviews.
 *
 * The same arithmetic as the website's planner (website/src/lib/studyPlanner.ts): a day's reviews
 * are the new cards of every earlier day multiplied by a precomputed FSRS-6 kernel (reviews,
 * seconds and recall per card by age in days, lib/cardPlanData.ts). Pure: no storage, no clock —
 * the caller passes today. The numbers are an estimate for the hazır kart paketi's 12 courses.
 */
import { CARD_PLAN_DATA, type CardPlanCourseRow } from './cardPlanData';

export type CardPlanScope = 'all' | 'temel' | 'klinik' | 'custom';
export type CardPlanWeekDays = 5 | 6 | 7;
export type CardPlanRetention = 85 | 90 | 93;
export type CardPlanMode = 'new' | 'time';
export type CardPlanTone = 'good' | 'warn' | 'bad';

export const CARD_PLAN_LIMITS = {
    minDays: 30,
    maxDays: CARD_PLAN_DATA.maxDays,
    minPace: 5,
    maxPace: 160,
    minMinutes: 30,
    maxMinutes: 240,
    /** The last days before the exam open no new card: reviews and mock exams only. */
    bufferDays: 14,
} as const;

export const CARD_PLAN_RETENTIONS: readonly CardPlanRetention[] = [85, 90, 93];

const TEMEL_ORDER = ['Anatomi', 'FHE', 'Biyokimya', 'Mikrobiyoloji', 'Patoloji', 'Farmakoloji'];
const KLINIK_ORDER = ['Dahiliye', 'Pediatri', 'Genel Cerrahi', 'Kadın Doğum', 'Küçük Stajlar'];
function courseRank(name: string): number {
    const temel = TEMEL_ORDER.indexOf(name);
    if (temel !== -1) return temel;
    const klinik = KLINIK_ORDER.indexOf(name);
    return klinik !== -1 ? 10 + klinik : 99;
}

export interface CardPlanCourse extends CardPlanCourseRow { group: 'temel' | 'klinik' | 'karma' }

/** The 12 courses in curriculum order: basic sciences, clinical sciences, then the mixed deck. */
export const CARD_PLAN_COURSES: readonly CardPlanCourse[] = [...CARD_PLAN_DATA.courses]
    .sort((a, b) => courseRank(a.name) - courseRank(b.name))
    .map((course) => ({ ...course, group: course.group === 'temel' || course.group === 'klinik' ? course.group : 'karma' }));

export const CARD_PLAN_COURSE_IDS: readonly string[] = CARD_PLAN_COURSES.map((course) => course.id);
const COURSE_ID_SET = new Set(CARD_PLAN_COURSE_IDS);

export interface CardPlanInput {
    /** Days until the exam, today included. */
    days: number;
    weekDays: CardPlanWeekDays;
    scope: CardPlanScope;
    /** Read when the scope is 'custom'. */
    courseIds: readonly string[];
    mode: CardPlanMode;
    newPerDay: number;
    /** The average daily minutes the 'time' mode fits the pace into. */
    minutes: number;
    retention: CardPlanRetention;
}

export const DEFAULT_CARD_PLAN_INPUT: CardPlanInput = {
    days: 180,
    weekDays: 7,
    scope: 'all',
    courseIds: CARD_PLAN_COURSE_IDS,
    mode: 'new',
    newPerDay: 60,
    minutes: 120,
    retention: 90,
};

export interface CardPlanResult {
    input: CardPlanInput;
    totalCards: number;
    courseCount: number;
    /** The pace the plan runs at: the chosen one, or the one the time budget allows. */
    pace: number;
    /** The lowest pace that opens every card before the buffer; may exceed the maximum pace. */
    recommendedPace: number;
    /** False when even the lowest pace needs more than the minutes given ('time' mode). */
    fitsMinutes: boolean;
    bufferDays: number;
    /** 1-based day the last new card opens, or null when the exam comes first. */
    finishDay: number | null;
    introduced: number;
    avgCards: number;
    avgMinutes: number;
    peakCards: number;
    peakMinutes: number;
    peakDay: number;
    /** Cards expected to be recalled on the exam day, and their share of the scope. */
    memorized: number;
    memorizedPct: number;
    tone: CardPlanTone;
    /** Total cards (new and reviews) of each day, for the load curve. */
    dailyCards: number[];
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
}

export function cardPlanCourses(scope: CardPlanScope, courseIds: readonly string[]): CardPlanCourse[] {
    if (scope === 'all') return [...CARD_PLAN_COURSES];
    if (scope === 'temel' || scope === 'klinik') return CARD_PLAN_COURSES.filter((course) => course.group === scope);
    const picked = new Set(courseIds);
    return CARD_PLAN_COURSES.filter((course) => picked.has(course.id));
}

/** The scope a set of course ids amounts to: a whole group reads as that group. */
export function cardPlanScopeOf(courseIds: readonly string[]): CardPlanScope {
    const picked = new Set(courseIds.filter((id) => COURSE_ID_SET.has(id)));
    const same = (list: readonly CardPlanCourse[]) => list.length === picked.size && list.every((course) => picked.has(course.id));
    if (same(CARD_PLAN_COURSES)) return 'all';
    if (same(cardPlanCourses('temel', []))) return 'temel';
    if (same(cardPlanCourses('klinik', []))) return 'klinik';
    return 'custom';
}

export function clampCardPlanInput(raw: Partial<CardPlanInput>): CardPlanInput {
    const base = DEFAULT_CARD_PLAN_INPUT;
    const scope: CardPlanScope = raw.scope === 'temel' || raw.scope === 'klinik' || raw.scope === 'custom' ? raw.scope : 'all';
    const ids = Array.isArray(raw.courseIds) ? [...new Set(raw.courseIds.filter((id) => COURSE_ID_SET.has(id)))] : [...base.courseIds];
    return {
        days: clampInt(raw.days, CARD_PLAN_LIMITS.minDays, CARD_PLAN_LIMITS.maxDays, base.days),
        weekDays: raw.weekDays === 5 || raw.weekDays === 6 ? raw.weekDays : 7,
        scope,
        courseIds: scope === 'custom' ? ids : cardPlanCourses(scope, []).map((course) => course.id),
        mode: raw.mode === 'time' ? 'time' : 'new',
        newPerDay: clampInt(raw.newPerDay, CARD_PLAN_LIMITS.minPace, CARD_PLAN_LIMITS.maxPace, base.newPerDay),
        minutes: clampInt(raw.minutes, CARD_PLAN_LIMITS.minMinutes, CARD_PLAN_LIMITS.maxMinutes, base.minutes),
        retention: raw.retention === 85 || raw.retention === 93 ? raw.retention : 90,
    };
}

function isNewCardDay(dayIndex: number, weekDays: CardPlanWeekDays): boolean {
    return weekDays >= 7 || dayIndex % 7 < weekDays;
}

function effectiveBuffer(days: number): number {
    return Math.min(CARD_PLAN_LIMITS.bufferDays, Math.max(0, days - 7));
}

/** The lowest daily pace that opens `cards` on the new-card days before the buffer. */
export function recommendedCardPlanPace(cards: number, days: number, weekDays: CardPlanWeekDays): number {
    if (cards <= 0) return CARD_PLAN_LIMITS.minPace;
    const window = Math.max(1, days - effectiveBuffer(days));
    let active = 0;
    for (let day = 0; day < window; day++) if (isNewCardDay(day, weekDays)) active++;
    return Math.max(CARD_PLAN_LIMITS.minPace, Math.ceil(cards / Math.max(1, active)));
}

interface Simulation {
    finishDay: number | null;
    introduced: number;
    avgCards: number;
    avgMinutes: number;
    peakCards: number;
    peakMinutes: number;
    peakDay: number;
    memorized: number;
    dailyCards: number[];
}

function simulate(cards: number, days: number, pace: number, weekDays: CardPlanWeekDays, retention: CardPlanRetention): Simulation {
    const kernel = CARD_PLAN_DATA.kernels[String(retention)] ?? CARD_PLAN_DATA.kernels['90'];
    const { rev: revScale, sec: secScale, mem: memScale } = CARD_PLAN_DATA.scales;
    const window = Math.max(1, days - effectiveBuffer(days));
    const fresh = new Array<number>(days).fill(0);
    let remaining = Math.max(0, cards);
    let introduced = 0;
    let finishDay: number | null = remaining === 0 ? 1 : null;
    for (let day = 0; day < window && remaining > 0; day++) {
        if (!isNewCardDay(day, weekDays)) continue;
        const take = Math.min(pace, remaining);
        fresh[day] = take;
        remaining -= take;
        introduced += take;
        if (remaining === 0) finishDay = day + 1;
    }

    const dailyCards = new Array<number>(days).fill(0);
    let sumCards = 0;
    let sumSeconds = 0;
    let peakCards = 0;
    let peakSeconds = 0;
    let peakDay = 1;
    for (let day = 0; day < days; day++) {
        let reviews = 0;
        let seconds = 0;
        for (let start = 0; start <= day; start++) {
            const opened = fresh[start];
            if (opened === 0) continue;
            reviews += opened * (kernel.rev[day - start] / revScale);
            seconds += opened * (kernel.sec[day - start] / secScale);
        }
        const total = reviews + fresh[day];
        dailyCards[day] = Math.round(total);
        sumCards += total;
        sumSeconds += seconds;
        if (total > peakCards) { peakCards = total; peakDay = day + 1; }
        if (seconds > peakSeconds) peakSeconds = seconds;
    }
    let memorized = 0;
    for (let start = 0; start < days; start++) {
        if (fresh[start] !== 0) memorized += fresh[start] * (kernel.mem[days - 1 - start] / memScale);
    }
    return {
        finishDay,
        introduced,
        avgCards: Math.round(sumCards / days),
        avgMinutes: Math.round(sumSeconds / days / 60),
        peakCards: Math.round(peakCards),
        peakMinutes: Math.round(peakSeconds / 60),
        peakDay,
        memorized: Math.round(memorized),
        dailyCards,
    };
}

/** The website planner's "yoğun tempo" thresholds, so both give the same verdict. */
const HEAVY_PEAK_MINUTES = 165;
const HEAVY_AVG_MINUTES = 135;
const HEAVY_PACE = 100;

export function runCardPlan(raw: Partial<CardPlanInput>): CardPlanResult {
    const input = clampCardPlanInput(raw);
    const courses = cardPlanCourses(input.scope, input.courseIds);
    const totalCards = courses.reduce((sum, course) => sum + course.cards, 0);
    const recommendedPace = recommendedCardPlanPace(totalCards, input.days, input.weekDays);

    let pace = input.newPerDay;
    let fitsMinutes = true;
    if (input.mode === 'time') {
        // The highest pace whose average day still fits the minutes given.
        let low: number = CARD_PLAN_LIMITS.minPace;
        let high: number = CARD_PLAN_LIMITS.maxPace;
        pace = low;
        fitsMinutes = false;
        while (low <= high) {
            const middle = Math.floor((low + high) / 2);
            if (simulate(totalCards, input.days, middle, input.weekDays, input.retention).avgMinutes <= input.minutes) {
                pace = middle;
                fitsMinutes = true;
                low = middle + 1;
            } else {
                high = middle - 1;
            }
        }
    }
    const sim = simulate(totalCards, input.days, pace, input.weekDays, input.retention);
    const tone: CardPlanTone = sim.finishDay === null || !fitsMinutes
        ? 'bad'
        : sim.peakMinutes >= HEAVY_PEAK_MINUTES || sim.avgMinutes >= HEAVY_AVG_MINUTES || pace >= HEAVY_PACE ? 'warn' : 'good';
    return {
        input,
        totalCards,
        courseCount: courses.length,
        pace,
        recommendedPace,
        fitsMinutes,
        bufferDays: effectiveBuffer(input.days),
        ...sim,
        memorizedPct: Number(((sim.memorized / Math.max(1, totalCards)) * 100).toFixed(1)),
        tone,
    };
}

/**
 * A plan handed over by the website's "Web uygulamasında aç" link:
 * `card-plan?gun=113&hiz=97&hafta=7&hedef=90&kapsam=all[&dersler=anatomi,fhe]`.
 * Returns null when no plan parameter is present; unknown values fall back to the defaults.
 */
export function cardPlanFromLink(params: Record<string, string | string[] | undefined>): CardPlanInput | null {
    const one = (key: string): string | undefined => {
        const value = params[key];
        return Array.isArray(value) ? value[0] : value;
    };
    if (one('gun') === undefined && one('hiz') === undefined) return null;
    const scopeParam = one('kapsam');
    const scope: CardPlanScope = scopeParam === 'temel' || scopeParam === 'klinik' || scopeParam === 'custom' ? scopeParam : 'all';
    const courseIds = (one('dersler') ?? '').split(',').map((slug) => `bka-${slug.trim()}`).filter((id) => COURSE_ID_SET.has(id));
    const week = Number(one('hafta'));
    const retention = Number(one('hedef'));
    return clampCardPlanInput({
        days: Number(one('gun')),
        newPerDay: Number(one('hiz')),
        weekDays: week === 5 || week === 6 ? week : 7,
        retention: retention === 85 || retention === 93 ? retention : 90,
        scope: scope === 'custom' && courseIds.length === 0 ? 'all' : scope,
        courseIds,
        mode: 'new',
    });
}

/** Whole days from `todayYmd` to `examYmd` (both YYYY-MM-DD), or null when either is malformed. */
export function daysUntilYmd(todayYmd: string, examYmd: string): number | null {
    const parse = (ymd: string): number | null => {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
        return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
    };
    const from = parse(todayYmd);
    const to = parse(examYmd);
    return from === null || to === null ? null : Math.round((to - from) / 86_400_000);
}

/** `todayYmd` plus `offsetDays`, as YYYY-MM-DD. */
export function addDaysToYmd(todayYmd: string, offsetDays: number): string {
    const [year, month, day] = todayYmd.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day + offsetDays)).toISOString().slice(0, 10);
}

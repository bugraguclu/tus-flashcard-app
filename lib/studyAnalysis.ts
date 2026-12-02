/**
 * "Çalışma Analizin": the Kronometre's sessions summed by pass and type ("Tekrarlar"), and by
 * week or month — study and break time, the daily average, active days, the plan's minutes, each
 * day's study and the share of each course and of the basic and clinical sciences.
 *
 * The repetitions count Kronometre sessions only, since a card session has no pass or type. The
 * week and month also count card sessions, as the Study Calendar does, so both give one total;
 * answers given inside a Kronometre session are left to it, never counted twice. A session belongs to the study day
 * it started on — the day turns over at the learner's rollover hour, as the stopwatch's "today"
 * and the Study Calendar do. Every function here is pure.
 */

import { localDayNumber } from './ankiState';
import { TUS_STUDY_SUBJECTS, studySubjectKey, type StudyKind, type StudySessionRecord } from './stopwatch';
import { studyKindOrder } from './studyKinds';
import { addDaysYmd, plannedMinutes, ymdFromDayIndex, ymdRange, ymdWeekday, type StudyPlanBlock } from './studyPlans';

const MINUTE_MS = 60_000;

export type StudyAnalysisPeriod = 'week' | 'month';
export type StudyScienceGroup = 'basic' | 'clinical' | 'other';

/** A subject folded for comparison: `Fizyoloji`, `FİZYOLOJİ` and ` fizyoloji ` are one course. */
const fold = (value: string) => studySubjectKey(value);

/**
 * The name one course is listed under however its sessions spell it: the TUS course's own
 * spelling, or for another subject the spelling first met.
 */
function subjectNamer(): (subject: string) => string {
    const names = new Map<string, string>(TUS_STUDY_SUBJECTS.map((course) => [fold(course), course]));
    return (subject) => {
        const key = fold(subject);
        const known = names.get(key);
        if (known) return known;
        names.set(key, subject);
        return subject;
    };
}

const BASIC_SCIENCES = new Set([
    'Anatomi', 'Fizyoloji', 'Histoloji ve Embriyoloji', 'Biyokimya', 'Mikrobiyoloji', 'Patoloji', 'Farmakoloji',
    'Tıbbi Biyoloji ve Genetik', 'Histoloji', 'Tıbbi Biyoloji', 'FHE',
].map(fold));
const CLINICAL_SCIENCES = new Set([
    'Dahiliye', 'Pediatri', 'Genel Cerrahi', 'Kadın Hastalıkları ve Doğum', 'Kadın Doğum', 'Küçük Stajlar',
].map(fold));

/** The study day (`YYYY-MM-DD`) a moment belongs to. */
export function studyDayYmd(atMs: number, rolloverHour: number): string {
    return ymdFromDayIndex(localDayNumber(atMs, rolloverHour));
}

/** TUS's two tests: "Temel Bilimler" and "Klinik Bilimler"; anything else is "Diğer". */
export function studyScienceGroup(subject: string): StudyScienceGroup {
    const key = fold(subject);
    if (BASIC_SCIENCES.has(key)) return 'basic';
    if (CLINICAL_SCIENCES.has(key)) return 'clinical';
    return 'other';
}

/** The days of the week (Monday first) or the month that holds `anchorYmd`. */
export function analysisDays(period: StudyAnalysisPeriod, anchorYmd: string): string[] {
    if (period === 'week') {
        const offset = (ymdWeekday(anchorYmd) + 6) % 7;
        const monday = addDaysYmd(anchorYmd, -offset);
        return ymdRange(monday, addDaysYmd(monday, 6));
    }
    const [year, month] = anchorYmd.split('-').map(Number);
    const first = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextMonth = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;
    return ymdRange(first, addDaysYmd(nextMonth, -1));
}

/** The same day a week or a month earlier or later; a month keeps the first of the month. */
export function shiftAnalysisAnchor(period: StudyAnalysisPeriod, anchorYmd: string, direction: 1 | -1): string {
    if (period === 'week') return addDaysYmd(anchorYmd, direction * 7);
    const [year, month] = anchorYmd.split('-').map(Number);
    const index = year * 12 + (month - 1) + direction;
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}-01`;
}

export interface StudyPeriodAnalysis {
    days: string[];
    sessions: StudySessionRecord[];
    studyMs: number;
    breakMs: number;
    breakCount: number;
    /** Days with at least one session. */
    activeDays: number;
    /** Days of the period up to and including today; the daily average divides by these. */
    elapsedDays: number;
    /** Study time per elapsed day, rounded to the minute. */
    dailyAverageMs: number;
    plannedMinutes: number;
    /** Study time of each day of `days`, in order. */
    dayStudyMs: number[];
    /** The part of `studyMs` from card sessions. */
    cardStudyMs: number;
    /** Courses with study time, most first. */
    subjects: { subject: string; studyMs: number }[];
    sciences: { group: StudyScienceGroup; studyMs: number }[];
}

export interface StudyPeriodOptions {
    period: StudyAnalysisPeriod;
    anchorYmd: string;
    todayYmd: string;
    /** One course only, or null for all. */
    subject: string | null;
    rolloverHour: number;
}

/**
 * A card session as the analysis counts it: its subject, when it began and its study time.
 * `dayNumber` is the study day the calendar filed it under (by its answers, not by `startMs`,
 * which reaches back before the first answer and can fall on the day before the rollover).
 */
export interface CardStudyTime {
    subject: string;
    startMs: number;
    studyMs: number;
    dayNumber?: number;
}

export function analyzeStudyPeriod(
    sessions: readonly StudySessionRecord[],
    plans: readonly StudyPlanBlock[],
    { period, anchorYmd, todayYmd, subject, rolloverHour }: StudyPeriodOptions,
    cardSessions: readonly CardStudyTime[] = [],
): StudyPeriodAnalysis {
    const days = analysisDays(period, anchorYmd);
    const first = days[0];
    const last = days[days.length - 1];
    const onlyKey = subject === null ? null : fold(subject);
    const nameOf = subjectNamer();
    const inPeriod = sessions.filter((session) => {
        const day = studyDayYmd(session.startMs, rolloverHour);
        return day >= first && day <= last && (onlyKey === null || fold(session.subject) === onlyKey);
    });
    const byDay = new Map<string, number>();
    const bySubject = new Map<string, number>();
    let studyMs = 0;
    let breakMs = 0;
    let breakCount = 0;
    for (const session of inPeriod) {
        const day = studyDayYmd(session.startMs, rolloverHour);
        byDay.set(day, (byDay.get(day) ?? 0) + session.studyMs);
        const name = nameOf(session.subject);
        bySubject.set(name, (bySubject.get(name) ?? 0) + session.studyMs);
        studyMs += session.studyMs;
        breakMs += session.breakMs;
        breakCount += session.breakCount;
    }
    let cardStudyMs = 0;
    for (const card of cardSessions) {
        const day = card.dayNumber === undefined ? studyDayYmd(card.startMs, rolloverHour) : ymdFromDayIndex(card.dayNumber);
        if (day < first || day > last || (onlyKey !== null && fold(card.subject) !== onlyKey)) continue;
        const ms = Math.max(0, card.studyMs);
        byDay.set(day, (byDay.get(day) ?? 0) + ms);
        const name = nameOf(card.subject);
        bySubject.set(name, (bySubject.get(name) ?? 0) + ms);
        studyMs += ms;
        cardStudyMs += ms;
    }
    const elapsedDays = days.filter((day) => day <= todayYmd).length;
    // Each course is shown in whole minutes; shared out so they add up to the total shown, rather
    // than each losing its own seconds and the list falling a minute or two short of it.
    const subjectEntries = [...bySubject.entries()];
    const subjectMinutes = apportion(subjectEntries.map(([, ms]) => ms), MINUTE_MS);
    const subjects = subjectEntries
        .map(([name], index) => ({ subject: name, studyMs: subjectMinutes[index]! }))
        .sort((left, right) => right.studyMs - left.studyMs || left.subject.localeCompare(right.subject, 'tr'));
    const scienceMs = new Map<StudyScienceGroup, number>([['basic', 0], ['clinical', 0], ['other', 0]]);
    for (const entry of subjects) {
        const group = studyScienceGroup(entry.subject);
        scienceMs.set(group, (scienceMs.get(group) ?? 0) + entry.studyMs);
    }
    return {
        days,
        sessions: inPeriod,
        studyMs,
        breakMs,
        breakCount,
        activeDays: byDay.size,
        elapsedDays,
        dailyAverageMs: elapsedDays === 0 ? 0 : Math.round(studyMs / elapsedDays / MINUTE_MS) * MINUTE_MS,
        plannedMinutes: plannedMinutes(plans, days, subject),
        dayStudyMs: days.map((day) => byDay.get(day) ?? 0),
        cardStudyMs,
        subjects,
        sciences: (['basic', 'clinical', 'other'] as const).map((group) => ({ group, studyMs: scienceMs.get(group) ?? 0 })),
    };
}

/** Whole percent of `part` in `total`; 0 when there is no total. */
export function sharePercent(part: number, total: number): number {
    return total > 0 ? Math.round((part / total) * 100) : 0;
}

/**
 * `values` in whole `unit`s that add up to their total in whole units, as far as the total goes:
 * each keeps its whole units and the units their remainders make up go to the largest remainders
 * (the earlier value on a tie). A list rounded one by one can add up to a unit or two off.
 */
export function apportion(values: readonly number[], unit: number): number[] {
    const safe = values.map((value) => (Number.isFinite(value) && value > 0 ? value / unit : 0));
    const whole = safe.map(Math.floor);
    let left = Math.floor(safe.reduce((sum, value) => sum + value, 0) + 1e-9) - whole.reduce((sum, value) => sum + value, 0);
    const order = safe
        .map((value, index) => ({ index, remainder: value - whole[index]! }))
        .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
    for (const { index, remainder } of order) {
        if (left <= 0 || remainder <= 0) break;
        whole[index]! += 1;
        left -= 1;
    }
    return whole.map((count) => count * unit);
}

/**
 * Whole percents of `parts` in `total` that add up to 100 when the parts make up the total, so a
 * list of shares never reads 99 % or 101 %. A part is never shown as more than its own share
 * rounded up.
 */
export function sharePercents(parts: readonly number[], total: number): number[] {
    if (!(total > 0)) return parts.map(() => 0);
    const exact = parts.map((part) => (Number.isFinite(part) && part > 0 ? (part / total) * 100 : 0));
    const sum = exact.reduce((acc, value) => acc + value, 0);
    // Parts that fall short of the total (a list showing some courses) keep plain rounding.
    if (Math.abs(sum - 100) > 1e-6) return exact.map((value) => Math.round(value));
    return apportion(exact, 1);
}

export interface RepetitionSubject {
    subject: string;
    studyMs: number;
    /** Distinct days the course was studied in this group. */
    days: number;
    lastStartMs: number;
}

export interface RepetitionGroup {
    kind: StudyKind;
    /** The pass for `kind` `pass`; 0 for the other kinds. */
    pass: number;
    days: number;
    studyMs: number;
    subjects: RepetitionSubject[];
}

const subjectOrder = (subject: string) => {
    const index = TUS_STUDY_SUBJECTS.findIndex((course) => fold(course) === fold(subject));
    return index < 0 ? TUS_STUDY_SUBJECTS.length : index;
};

/**
 * "Tekrarlar": every session grouped by its type — each pass ("1. Tekrar", "2. Tekrar"…) on its
 * own, then the other kinds — with each course's time, its distinct days and when it was last
 * studied.
 */
export function repetitionGroups(sessions: readonly StudySessionRecord[], rolloverHour: number): RepetitionGroup[] {
    const groups = new Map<string, { kind: StudyKind; pass: number; days: Set<string>; studyMs: number; subjects: Map<string, { studyMs: number; days: Set<string>; lastStartMs: number }> }>();
    const nameOf = subjectNamer();
    for (const session of sessions) {
        const pass = session.kind === 'pass' ? session.pass : 0;
        const key = `${session.kind}:${pass}`;
        const group = groups.get(key) ?? { kind: session.kind, pass, days: new Set(), studyMs: 0, subjects: new Map() };
        const day = studyDayYmd(session.startMs, rolloverHour);
        group.days.add(day);
        group.studyMs += session.studyMs;
        const name = nameOf(session.subject);
        const course = group.subjects.get(name) ?? { studyMs: 0, days: new Set(), lastStartMs: 0 };
        course.studyMs += session.studyMs;
        course.days.add(day);
        course.lastStartMs = Math.max(course.lastStartMs, session.startMs);
        group.subjects.set(name, course);
        groups.set(key, group);
    }
    return [...groups.values()]
        .sort((left, right) => studyKindOrder(left.kind) - studyKindOrder(right.kind) || left.kind.localeCompare(right.kind, 'tr') || left.pass - right.pass)
        .map((group) => ({
            kind: group.kind,
            pass: group.pass,
            days: group.days.size,
            studyMs: group.studyMs,
            subjects: [...group.subjects.entries()]
                .map(([subject, course]) => ({ subject, studyMs: course.studyMs, days: course.days.size, lastStartMs: course.lastStartMs }))
                .sort((left, right) => subjectOrder(left.subject) - subjectOrder(right.subject) || left.subject.localeCompare(right.subject, 'tr')),
        }));
}

/**
 * The groups as TUSBuddy's "Tekrarlar" lists them: "1. Tekrar" is there before any session, and
 * every pass names each TUS course, a course not studied yet at 0 hours.
 */
export function withEveryCourse(groups: readonly RepetitionGroup[]): RepetitionGroup[] {
    const all = groups.some((group) => group.kind === 'pass' && group.pass === 1)
        ? [...groups]
        : [{ kind: 'pass' as const, pass: 1, days: 0, studyMs: 0, subjects: [] }, ...groups];
    return all.map((group) => {
        if (group.kind !== 'pass') return group;
        const studied = new Set(group.subjects.map((course) => fold(course.subject)));
        const missing = TUS_STUDY_SUBJECTS
            .filter((subject) => !studied.has(fold(subject)))
            .map((subject) => ({ subject, studyMs: 0, days: 0, lastStartMs: 0 }));
        return {
            ...group,
            subjects: [...group.subjects, ...missing]
                .sort((left, right) => subjectOrder(left.subject) - subjectOrder(right.subject) || left.subject.localeCompare(right.subject, 'tr')),
        };
    });
}

export interface ScienceCourses {
    group: StudyScienceGroup;
    studyMs: number;
    courses: { subject: string; studyMs: number }[];
}

/**
 * The period's courses as TUSBuddy's weekly and monthly analysis lists them: under Temel Bilimler,
 * Klinik Bilimler and Diğer, every TUS course of the group — at 0 until it is studied — and any
 * other subject studied, the most studied first. With `onlySubject`, just that course.
 */
export function coursesByScience(
    subjects: readonly { subject: string; studyMs: number }[],
    onlySubject: string | null = null,
): ScienceCourses[] {
    const studied = new Map(subjects.map((entry) => [fold(entry.subject), entry]));
    const listed = onlySubject !== null
        ? [{ subject: onlySubject, studyMs: studied.get(fold(onlySubject))?.studyMs ?? 0 }]
        : [
            ...TUS_STUDY_SUBJECTS.map((subject) => ({ subject, studyMs: studied.get(fold(subject))?.studyMs ?? 0 })),
            ...subjects.filter((entry) => !TUS_STUDY_SUBJECTS.some((subject) => fold(subject) === fold(entry.subject))),
        ];
    return (['basic', 'clinical', 'other'] as const)
        .map((group) => {
            const courses = listed
                .filter((entry) => studyScienceGroup(entry.subject) === group)
                .sort((left, right) => right.studyMs - left.studyMs || subjectOrder(left.subject) - subjectOrder(right.subject));
            return { group, studyMs: courses.reduce((sum, entry) => sum + entry.studyMs, 0), courses };
        })
        .filter((entry) => entry.courses.length > 0);
}

/**
 * How the Kronometre writes its times and dates: clocks, durations, progress, the study day and
 * the exam countdown. Pure and free of the stopwatch's own types, so `stopwatch.ts` re-exports it
 * without an import cycle.
 */

import type { SupportedLocale } from './i18n';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** A YYYY-MM-DD string naming a real calendar date, or null. */
export function normalizeYmd(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return value;
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/** A goal as a clock face, `08:00`. */
export function formatGoalClock(minutes: number): string {
    const safe = Math.max(0, Math.round(minutes));
    return `${pad2(Math.floor(safe / 60))}:${pad2(safe % 60)}`;
}

/** Elapsed time as `00:12:34`; the hours stay shown so the digits do not jump at the hour. */
export function formatStopwatchClock(ms: number): string {
    const seconds = Math.floor(Math.max(0, Number.isFinite(ms) ? ms : 0) / 1000);
    return `${pad2(Math.floor(seconds / 3600))}:${pad2(Math.floor(seconds / 60) % 60)}:${pad2(seconds % 60)}`;
}

/**
 * Time as the Kronometre's hero writes it: the same whole-minute words as every other total
 * (`formatStudyTotal`), `45 dk`, `8 sa`, `4 sa 55 dk`, so the hero, the session cards, the plans
 * and the analysis read one way.
 */
export function formatHeroDuration(ms: number, locale: SupportedLocale): string {
    return formatStudyTotal(ms, locale);
}

/** How far the current study block or break has gone against its set length. */
export interface BlockProgress {
    /** Share of the block done, from 0 to 1. */
    share: number;
    /** Time left in the block; 0 once it is over. */
    remainingMs: number;
    /** Time past the block's end; 0 until it is over. */
    overMs: number;
}

/** The current phase against its length; null when that length is off (0). */
export function blockProgress(phaseMs: number, blockMinutes: number): BlockProgress | null {
    if (!(blockMinutes > 0)) return null;
    const blockMs = blockMinutes * MINUTE_MS;
    const elapsedMs = Math.max(0, Number.isFinite(phaseMs) ? phaseMs : 0);
    return {
        share: Math.min(1, elapsedMs / blockMs),
        remainingMs: Math.max(0, blockMs - elapsedMs),
        overMs: Math.max(0, elapsedMs - blockMs),
    };
}

/** Whole-minute total: `0 dk`, `45 dk`, `1 sa 20 dk` (`0 min`, `45 min`, `1 h 20 min`). */
export function formatStudyTotal(ms: number, locale: SupportedLocale): string {
    const minutes = Math.floor(Math.max(0, Number.isFinite(ms) ? ms : 0) / MINUTE_MS);
    const minuteUnit = locale === 'tr' ? 'dk' : 'min';
    const hours = Math.floor(minutes / 60);
    if (hours === 0) return `${minutes} ${minuteUnit}`;
    const rest = minutes % 60;
    const hourUnit = locale === 'tr' ? 'sa' : 'h';
    return rest === 0 ? `${hours} ${hourUnit}` : `${hours} ${hourUnit} ${rest} ${minuteUnit}`;
}

/** Today's progress towards the goal, from 0 to 1. */
export function goalProgress(studiedMs: number, goalMinutes: number): number {
    if (!(goalMinutes > 0) || !(studiedMs > 0)) return 0;
    return Math.min(1, studiedMs / (goalMinutes * MINUTE_MS));
}

/** Local calendar date of a timestamp as YYYY-MM-DD. */
export function localYmd(atMs: number): string {
    const date = new Date(atMs);
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Days from today until the exam: 0 on the day itself, negative once it has passed, null without
 * a date. "Today" is the study day, which turns at `rolloverHour` (04:00 by default) like the
 * Kronometre's "Bugün", so the count and today's study time change together rather than four
 * hours apart. On the exam's own date both have turned by the morning.
 */
export function examDaysLeft(examYmd: string | null, nowMs: number, rolloverHour = 0): number | null {
    const exam = normalizeYmd(examYmd);
    if (!exam) return null;
    const toUtcDay = (ymd: string) => {
        const [year, month, day] = ymd.split('-').map(Number);
        return Date.UTC(year!, month! - 1, day!) / DAY_MS;
    };
    return Math.round(toUtcDay(exam) - toUtcDay(studyDayYmd(nowMs, rolloverHour)));
}

/** The study day a moment belongs to, as YYYY-MM-DD: before `rolloverHour` it is still yesterday. */
export function studyDayYmd(atMs: number, rolloverHour = 0): string {
    const date = new Date(atMs);
    if (date.getHours() < rolloverHour) date.setDate(date.getDate() - 1);
    return localYmd(date.getTime());
}

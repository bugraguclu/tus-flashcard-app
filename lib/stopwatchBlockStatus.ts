/**
 * How far the current study block or break has gone, in words: the short line on the running
 * session's card and the one under the Kronometre's clock. Pure.
 */

import type { SupportedLocale } from './i18n';
import { stopwatchBlockElapsed, stopwatchElapsed, type RunningStopwatch, type StopwatchPrefs } from './stopwatch';
import { blockProgress, formatStudyTotal, type BlockProgress } from './stopwatchDisplay';
import { programPhasePosition, stopwatchBlockMinutes } from './stopwatchProgram';

const MINUTE_MS = 60_000;

/** What follows the block: a break, more study (the block is a break) or nothing (the program ends). */
export type BlockThen = 'break' | 'study' | 'end';

export interface BlockStatusText {
    /** On the card, beside the percentage: "20 dk kaldı", "15 dk aşıldı", "Mola aşımı: 3 dk". */
    card: string;
    /** Under the clock, on its own: "Molaya 20 dk", "Mola zamanı · 15 dk aşıldı"; on a break "10 dk kaldı". */
    hero: string;
    /** The block's set time is over. */
    over: boolean;
}

/** The words for a block's progress; null when its length is off. Every time reads "1 sa 20 dk". */
export function blockStatusText(progress: BlockProgress | null, then: BlockThen, locale: SupportedLocale): BlockStatusText | null {
    if (!progress) return null;
    const l = (turkish: string, english: string) => (locale === 'tr' ? turkish : english);
    if (progress.remainingMs > 0) {
        // Rounded up, so the last minute reads "1 dk", not "0 dk".
        const left = formatStudyTotal(Math.ceil(progress.remainingMs / MINUTE_MS) * MINUTE_MS, locale);
        const card = l(`${left} kaldı`, `${left} left`);
        const hero = then === 'break' ? l(`Molaya ${left}`, `Break in ${left}`)
            : then === 'end' ? l(`Programın bitmesine ${left}`, `Program ends in ${left}`)
                : card;
        return { card, hero, over: false };
    }
    const over = progress.overMs >= MINUTE_MS ? formatStudyTotal(progress.overMs, locale) : null;
    if (then === 'study') {
        return {
            card: over ? l(`Mola aşımı: ${over}`, `Break over by ${over}`) : l('Süresi doldu', "Time's up"),
            hero: over ? l(`${over} aşıldı`, `${over} over`) : l('süresi doldu', "time's up"),
            over: true,
        };
    }
    const title = then === 'end' ? l('Program tamamlandı', 'Program complete') : l('Mola zamanı', 'Time for a break');
    const past = over ? l(`${over} aşıldı`, `${over} over`) : null;
    return {
        card: then === 'end' ? (past ? `${title} · ${past}` : title) : past ?? l('Süresi doldu', "Time's up"),
        hero: past ? `${title} · ${past}` : title,
        over: true,
    };
}

export interface RunningBlock {
    /** Which study session of an ordered program is running; undefined without a program. */
    programIndex: number | undefined;
    progress: BlockProgress | null;
    status: BlockStatusText | null;
}

/** Where the running stopwatch's study block or break stands at `nowMs`. */
export function runningBlock(
    running: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
    nowMs: number,
    locale: SupportedLocale,
): RunningBlock {
    const { studyMs } = stopwatchElapsed(running, nowMs);
    const programIndex = running.program ? programPhasePosition(running.program, 'study', studyMs)?.index : undefined;
    // A break is counted from the breaks already finished, so it keeps the length it began with.
    const minutes = stopwatchBlockMinutes(running.phase === 'study' ? { ...running, studyMs } : running, prefs);
    const progress = blockProgress(stopwatchBlockElapsed(running, nowMs), minutes);
    const last = running.program?.mode === 'sessions' && programIndex === running.program.studyMinutes.length - 1;
    const then: BlockThen = running.phase === 'break' ? 'study' : last ? 'end' : 'break';
    return { programIndex, progress, status: blockStatusText(progress, then, locale) };
}

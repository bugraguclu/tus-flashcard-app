/**
 * The Kronometre on the lock screen and in the Dynamic Island: what its Live Activity says and
 * when one is started, updated or ended. Pure; `stopwatchActivitySync.ts` carries it out.
 *
 * iOS draws the running time by itself from a start date, so nothing is sent while a phase runs:
 * the app hands over a new state only when the learner changes something. The words for the end of
 * the block are handed over with it, and iOS swaps them in at that moment even if the app is
 * closed. The sound at the end of a block stays with the reminders (`stopwatchNotifications.ts`).
 */

import type { LiveStudyActivity, StudyActivityContent, StudyActivityState } from '../modules/study-widget';
import type { SupportedLocale } from './i18n';
import {
    forgottenAtMs,
    formatStopwatchClock,
    looksForgotten,
    stopwatchAlerts,
    type RunningStopwatch,
    type StopwatchPrefs,
} from './stopwatch';

export type { StudyActivityContent, StudyActivityState } from '../modules/study-widget';

/** One stopwatch from Start to Finish. */
export const stopwatchSessionKey = (state: RunningStopwatch) => String(state.startedAtMs);
/** One study block or break of it. */
export const stopwatchPhaseKey = (state: RunningStopwatch) => `${state.startedAtMs}:${state.phase}:${state.phaseStartedAtMs}`;

export function stopwatchActivityContent(
    state: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
    locale: SupportedLocale,
    nowMs: number,
): StudyActivityContent {
    const l = (turkish: string, english: string) => (locale === 'tr' ? turkish : english);
    const onBreak = state.phase === 'break';
    // A programme studied straight through has one end after another: show the one still ahead.
    const ends = stopwatchAlerts(state, prefs).filter((alert) => alert.kind !== 'breakOver');
    const end = ends.find((alert) => alert.atMs > nowMs) ?? ends[ends.length - 1];
    const endMs = end?.atMs ?? null;
    const status = onBreak ? l('Mola', 'Break') : l('Çalışma', 'Study');
    return {
        onBreak,
        title: state.subject,
        status,
        // The same clocks as the Kronometre: the whole session's study time, or this break's own.
        timerStartMs: onBreak ? state.phaseStartedAtMs : state.phaseStartedAtMs - state.studyMs,
        detail: onBreak ? l(
            `Çalışma ${formatStopwatchClock(state.studyMs)}`,
            `Study ${formatStopwatchClock(state.studyMs)}`,
        ) : null,
        endMs,
        endLabel: l('Bitiş', 'Ends'),
        dueLabel: onBreak
            ? l('Mola süren bitti', 'Your break is over')
            : end?.kind === 'done' ? l('Programın tamamlandı', 'Program complete') : l('Çalışma süresi doldu', 'Study time is up'),
        // A block already over has nothing left to announce but the forgotten stopwatch.
        staleMs: endMs !== null && endMs > nowMs ? endMs : forgottenAtMs(state),
        staleLabel: l('Kronometre hâlâ açık', 'The stopwatch is still running'),
        spoken: onBreak
            ? l(`Kronometre: ${state.subject}, molada`, `Stopwatch: ${state.subject}, on a break`)
            : l(`Kronometre: ${state.subject} çalışılıyor`, `Stopwatch: studying ${state.subject}`),
    };
}

export type StopwatchActivityStep =
    | { kind: 'end'; id: string }
    | { kind: 'update'; id: string }
    | { kind: 'start' };

/**
 * What to do so that exactly the running stopwatch is on the lock screen.
 *
 * An activity of another stopwatch, or any when none runs (it was finished, or a restore removed
 * it), is ended. A running stopwatch without one gets one once per phase: if the learner swiped it
 * away or iOS ended it after eight hours, coming back to the app does not bring it back, but the
 * next break or study block does. One that looks forgotten is not started until it is confirmed.
 * The card of an activity iOS ended stays on the lock screen for hours; it goes with its stopwatch,
 * or when a new activity takes its place.
 */
export function stopwatchActivitySteps(
    running: RunningStopwatch | null,
    current: StudyActivityState,
    nowMs: number,
): StopwatchActivityStep[] {
    const end = (activity: LiveStudyActivity): StopwatchActivityStep => ({ kind: 'end', id: activity.id });
    if (!running) return [...current.live, ...current.ended].map(end);
    const sessionKey = stopwatchSessionKey(running);
    const own = current.live.filter((activity) => activity.sessionKey === sessionKey);
    const others = current.live.filter((activity) => activity.sessionKey !== sessionKey);
    const leftovers = current.ended.filter((activity) => activity.sessionKey !== sessionKey);
    const steps = [...others, ...own.slice(1), ...leftovers].map(end);
    if (own.length > 0) return [...steps, { kind: 'update', id: own[0].id }];
    const mayStart = current.enabled
        && current.lastStartedPhaseKey !== stopwatchPhaseKey(running)
        && !looksForgotten(running, nowMs);
    if (!mayStart) return steps;
    const replaced = current.ended.filter((activity) => activity.sessionKey === sessionKey);
    return [...steps, ...replaced.map(end), { kind: 'start' }];
}

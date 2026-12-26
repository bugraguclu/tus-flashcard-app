/**
 * A study session entered or corrected by hand ("Geçmiş Çalışmanı Ekle"): what the form holds, what
 * stops it from being saved, which sessions it overlaps and the free time a new entry opens on.
 *
 * Pure. `stopwatch.ts` re-exports it, so only types come from there.
 */

import type { StudySessionDraft } from './stopwatch';
import type { StudyKind } from './studyKinds';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** A newly entered session also needs five minutes of active study. */
export const MIN_MANUAL_STUDY_MS = 5 * MINUTE_MS;
/** Longest session one hand entry may hold, from its start to its end. */
export const MAX_MANUAL_SESSION_MS = DAY_MS;

const startOfMinute = (ms: number) => Math.floor(ms / MINUTE_MS) * MINUTE_MS;

/**
 * A session as the hand-entry form holds it: when it started and ended, and the total break
 * ("Toplam Mola Süresi") inside that span. The study time is what the breaks leave of the span.
 */
export interface ManualSessionEntry {
    subject: string;
    kind: StudyKind;
    pass: number;
    startMs: number;
    endMs: number;
    breakMs: number;
    breakCount: number;
    note: string;
}

/**
 * `order`: it does not end after it starts. `future`: it ends later than now. `tooLong`: it spans
 * more than a day. `break`: the breaks are longer than the span. `tooShort`: less than a minute of
 * study is left once the breaks are taken out. `breakCount`: a total break is entered with no
 * break counted, which TUSBuddy refuses too ("Mola süresi girildiği için mola sayısı sıfırdan büyük
 * olmalıdır.").
 */
export type ManualSessionProblem = 'order' | 'future' | 'tooLong' | 'break' | 'tooShort' | 'breakCount' | 'past';

/**
 * What stops a hand entry from being saved, or null. The end may lie up to a minute past `nowMs`,
 * because the form's clocks show whole minutes and "now" is the minute that has just begun. The
 * break count is only checked when it is given.
 */
export function manualSessionProblem(
    entry: Pick<ManualSessionEntry, 'startMs' | 'endMs' | 'breakMs'> & { breakCount?: number },
    nowMs: number,
    allowPastStart = false,
): ManualSessionProblem | null {
    const spanMs = entry.endMs - entry.startMs;
    if (!(spanMs > 0)) return 'order';
    if (entry.endMs > nowMs + MINUTE_MS) return 'future';
    if (spanMs > MAX_MANUAL_SESSION_MS) return 'tooLong';
    if (!allowPastStart && entry.startMs < Math.floor(nowMs / MINUTE_MS) * MINUTE_MS - DAY_MS) return 'past';
    if (!(entry.breakMs >= 0) || entry.breakMs > spanMs) return 'break';
    if (spanMs - entry.breakMs < MIN_MANUAL_STUDY_MS) return 'tooShort';
    if (entry.breakCount !== undefined && entry.breakCount <= 0 && entry.breakMs >= MINUTE_MS) return 'breakCount';
    return null;
}

/** A span of time a session takes up, with the id of the stored session it belongs to, if any. */
export interface SessionSpan {
    id: number | null;
    startMs: number;
    endMs: number;
}

/**
 * The first of `sessions` whose time overlaps `[startMs, endMs)`, leaving out the session with
 * `excludeId` (the one being edited), or null. Sessions that only touch — one ending the minute
 * the other starts — do not overlap: the form and the cards show whole minutes, so a session that
 * ended at 11:00:37 reads "11:00" and one entered from 11:00 follows it. A hand entry that overlaps another session would count the
 * same time twice, so the form refuses it, as TUSBuddy does ("…var olan başka bir çalışma ile
 * çakışıyor!").
 */
export function overlappingSession<T extends SessionSpan>(
    span: Pick<SessionSpan, 'startMs' | 'endMs'>,
    sessions: readonly T[],
    excludeId: number | null,
): T | null {
    const startMs = startOfMinute(span.startMs);
    const endMs = startOfMinute(span.endMs);
    for (const session of sessions) {
        if (excludeId !== null && session.id === excludeId) continue;
        if (startOfMinute(session.startMs) < endMs && startMs < startOfMinute(session.endMs)) return session;
    }
    return null;
}

/** The session a valid hand entry saves: its span less its breaks is the study time. */
export function draftFromManualEntry(entry: ManualSessionEntry): StudySessionDraft {
    const breakMs = Math.max(0, entry.breakMs);
    return {
        subject: entry.subject,
        kind: entry.kind,
        pass: entry.pass,
        startMs: entry.startMs,
        endMs: entry.endMs,
        studyMs: Math.max(0, entry.endMs - entry.startMs - breakMs),
        breakMs,
        breakCount: entry.breakCount,
        note: entry.note,
    };
}

/**
 * What a new entry opens as: the hour that has just ended, cut to the time no other session takes
 * up, so the form is valid as it opens and does not clash with the session finished a while ago.
 * With that hour taken (the stopwatch is running, say), the latest free hour before it within the
 * last day; if there is none, the hour just ended, and saving then names the session in the way.
 */
export function freeEntrySpan(nowMs: number, sessions: readonly Pick<SessionSpan, 'startMs' | 'endMs'>[]): { startMs: number; endMs: number } {
    const nowMinute = startOfMinute(nowMs);
    const earliestMs = nowMinute - DAY_MS;
    const lastHour = { startMs: nowMinute - 60 * MINUTE_MS, endMs: nowMinute };
    const latestFirst = sessions
        .map((session) => ({ startMs: startOfMinute(session.startMs), endMs: startOfMinute(session.endMs) }))
        .sort((a, b) => b.endMs - a.endMs);
    let endMs = nowMinute;
    for (const session of latestFirst) {
        if (session.startMs >= endMs) continue;
        if (endMs - session.endMs >= MIN_MANUAL_STUDY_MS) break;
        endMs = session.startMs;
    }
    const before = latestFirst.filter((session) => session.startMs < endMs).map((session) => session.endMs);
    const startMs = Math.max(endMs - 60 * MINUTE_MS, earliestMs, ...before);
    return endMs - startMs >= MIN_MANUAL_STUDY_MS ? { startMs, endMs } : lastHour;
}

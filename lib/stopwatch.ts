/**
 * Kronometre: the study stopwatch's state machine, its preferences and the arithmetic its screen
 * shows (daily goal, time left, exam countdown).
 *
 * Every function here is pure and takes the clock as an argument, so the screen, the notification
 * scheduler and the tests share one definition of how a running stopwatch becomes a saved study
 * session. Reading and writing them is `stopwatchStore.ts`.
 */

import { isStudyKind, normalizeCustomKinds, normalizeStudyKind, type CustomStudyKind, type StudyKind } from './studyKinds';
import { normalizeStopwatchProgram, programPhasePosition, stopwatchBlockMinutes, type StopwatchProgram } from './stopwatchProgram';
import { normalizeYmd } from './stopwatchDisplay';
import { MAX_BREAK_SPANS, normalizeBreakSpans, validBreakSpans, type StudyBreakSpan } from './studyBreakSpans';
import { normalizeStudyPet, type StudyPet } from './pets';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** Longest subject name kept; a deck-length name is still readable on a session card. */
export const MAX_SUBJECT_LENGTH = 80;
/** Highest pass through a subject ("N. Tekrar") the plan and the session editor offer. */
export const MAX_STUDY_PASS = 20;
/** Passes the type pickers list ("1. Tekrar" to "8. Tekrar"), as TUSBuddy's do. */
export const LISTED_STUDY_PASSES = 8;
/** A stopwatch stopped sooner than this is discarded rather than saved as a session. */
export const MIN_SESSION_MS = 5 * MINUTE_MS;
/** A newly entered session also needs five minutes of active study. */
export const MIN_MANUAL_STUDY_MS = 5 * MINUTE_MS;
/** Longest session one hand entry may hold, from its start to its end. */
export const MAX_MANUAL_SESSION_MS = DAY_MS;
/** Longest study note ("Çalışma Notu"), in UTF-16 units as the text field counts them. */
export const MAX_STUDY_NOTE_LENGTH = 100;
/** Most breaks ("Mola Sayısı") one session records. */
export const MAX_BREAK_COUNT = 99;

export {
    STUDY_KINDS,
    isStudyKind,
    normalizeStudyKind,
    type BuiltinStudyKind,
    type CustomStudyKind,
    type StudyKind,
} from './studyKinds';

export type StopwatchPhase = 'study' | 'break';

/**
 * A stopwatch that is counting study time or sitting on a break.
 *
 * Time is kept as the totals of the finished phases plus the start of the current one, never as a
 * ticking counter. Whatever the clock says when the app comes back from the background, from a
 * locked phone or from being closed is therefore the elapsed time, with nothing to catch up on.
 */
export interface RunningStopwatch {
    program?: StopwatchProgram;
    programIndex?: number;
    programStudyOffsetMs?: number;
    programBreakOffsetMs?: number;
    subject: string;
    kind: StudyKind;
    /** The pass through the subject this session belongs to ("N. Tekrar"). */
    pass: number;
    startedAtMs: number;
    /** Study time in the study phases already finished. */
    studyMs: number;
    /** Break time in the break phases already finished. */
    breakMs: number;
    /** Breaks taken so far, the current one included. */
    breakCount: number;
    phase: StopwatchPhase;
    phaseStartedAtMs: number;
    /** The note written while it runs ("Çalışma Notu"), saved with the session; empty for none. */
    note: string;
    /**
     * The last time the learner showed they were there without changing the phase: answered "Hayır,
     * unutmadım", wrote the note or changed the program. The forgotten-stopwatch check counts from
     * here or from the phase's start, whichever is later. Absent until then.
     */
    touchedAtMs?: number;
    /** When the breaks already ended were taken, oldest first; absent until the first one ends. */
    breakSpans?: StudyBreakSpan[];
}

export interface StopwatchElapsed {
    studyMs: number;
    breakMs: number;
    /** Time spent in the current phase so far. */
    phaseMs: number;
}

/** A finished or hand-entered session, before it has a row id. */
export interface StudySessionDraft {
    subject: string;
    kind: StudyKind;
    /**
     * The pass through the subject ("N. Tekrar"). Kept for every kind, so a session of another
     * kind still says which pass it was part of, and a build that predates kinds still reads it.
     */
    pass: number;
    startMs: number;
    endMs: number;
    /** Active study time ("Çalışma"). */
    studyMs: number;
    /** Paused time inside the session ("Mola"). */
    breakMs: number;
    /** Number of breaks ("Mola Sayısı"). */
    breakCount: number;
    /** The learner's own note ("Çalışma Notu"); empty for none. */
    note: string;
    /**
     * When the breaks were taken, oldest first. Only a stopwatch knows them; a session entered by
     * hand, saved before they were kept or whose break total was edited has none.
     */
    breakSpans?: StudyBreakSpan[];
}

/** `timer` sessions were measured by the stopwatch; `manual` ones were entered by hand. */
export type StudySessionSource = 'timer' | 'manual';

/** A stored session, as kept in the `study_sessions` table and in backups. */
export interface StudySessionRecord extends StudySessionDraft {
    id: number;
    source: StudySessionSource;
}

/**
 * A stored session as a backup may carry it: one made before the type, the break count and the
 * note existed has none of them, and reads as "N. Tekrar" with no breaks counted and no note.
 */
export type StudySessionRow = Omit<StudySessionRecord, 'kind' | 'breakCount' | 'note' | 'breakSpans'>
    & Partial<Pick<StudySessionRecord, 'kind' | 'breakCount' | 'note'>>
    & { breakSpans?: StudyBreakSpan[] | string };

/** Trim and collapse whitespace; an empty result means "no subject". */
export function normalizeSubjectName(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_SUBJECT_LENGTH).trim();
}

/**
 * A subject folded for comparison, so `Fizyoloji`, `FİZYOLOJİ` and ` fizyoloji ` — a plan's
 * course, a session's subject and a deck's name — count as the same subject.
 */
export function studySubjectKey(subject: unknown): string {
    return normalizeSubjectName(subject).toLocaleLowerCase('tr');
}

export function clampPass(value: unknown): number {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return 1;
    return Math.max(1, Math.min(MAX_STUDY_PASS, number));
}

export function clampBreakCount(value: unknown): number {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return 0;
    return Math.max(0, Math.min(MAX_BREAK_COUNT, number));
}

/**
 * Trim a note and cut it to its longest length. A cut never splits a character written as two
 * UTF-16 units (an emoji), so what is stored is still valid text.
 */
export function normalizeStudyNote(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    let note = raw.trim();
    if (note.length > MAX_STUDY_NOTE_LENGTH) {
        note = note.slice(0, MAX_STUDY_NOTE_LENGTH);
        if (/[\uD800-\uDBFF]$/.test(note)) note = note.slice(0, -1);
        note = note.trimEnd();
    }
    return note;
}

export function startStopwatch(subject: string, pass: number, nowMs: number, kind: StudyKind = 'pass', program?: StopwatchProgram): RunningStopwatch {
    return {
        ...(program ? { program: normalizeStopwatchProgram(program) ?? undefined, programIndex: 0, programStudyOffsetMs: 0, programBreakOffsetMs: 0 } : {}),
        subject: normalizeSubjectName(subject),
        kind: normalizeStudyKind(kind),
        pass: clampPass(pass),
        startedAtMs: nowMs,
        studyMs: 0,
        breakMs: 0,
        breakCount: 0,
        phase: 'study',
        phaseStartedAtMs: nowMs,
        note: '',
    };
}

/** Write the running session's note; it is saved with the session when the stopwatch stops. */
export function setStopwatchNote(state: RunningStopwatch, note: string): RunningStopwatch {
    return { ...state, note: normalizeStudyNote(note) };
}

/** Time in the current phase. A clock set backwards counts as no time rather than negative time. */
function currentPhaseMs(state: RunningStopwatch, nowMs: number): number {
    return Math.max(0, nowMs - state.phaseStartedAtMs);
}

export function stopwatchElapsed(state: RunningStopwatch, nowMs: number): StopwatchElapsed {
    const phaseMs = currentPhaseMs(state, nowMs);
    return {
        studyMs: state.studyMs + (state.phase === 'study' ? phaseMs : 0),
        breakMs: state.breakMs + (state.phase === 'break' ? phaseMs : 0),
        phaseMs,
    };
}

/**
 * A stopwatch whose clock was set backwards, moved back with it. The time it had already counted
 * stays counted and it goes on counting from now; without this it would stand still until the
 * clock caught up with the moment its phase began. How long the clock jump hid is not known, so
 * that time is not counted. A stopwatch the clock has not gone behind is returned unchanged.
 */
export function alignStopwatchToClock(state: RunningStopwatch, nowMs: number): RunningStopwatch {
    const shiftMs = state.phaseStartedAtMs - nowMs;
    if (!(shiftMs > 0)) return state;
    const back = (atMs: number) => atMs - shiftMs;
    return {
        ...state,
        startedAtMs: back(state.startedAtMs),
        phaseStartedAtMs: nowMs,
        ...(state.touchedAtMs !== undefined ? { touchedAtMs: Math.min(nowMs, back(state.touchedAtMs)) } : {}),
        ...(state.breakSpans ? { breakSpans: state.breakSpans.map((span) => ({ startMs: back(span.startMs), endMs: back(span.endMs) })) } : {}),
    };
}

/** Close the current phase and open the other one; a break that ends is kept as a span. */
function switchPhase(current: RunningStopwatch, next: StopwatchPhase, nowMs: number): RunningStopwatch {
    if (current.phase === next) return current;
    const state = alignStopwatchToClock(current, nowMs);
    const { studyMs, breakMs } = stopwatchElapsed(state, nowMs);
    const endedBreak = state.phase === 'break' && nowMs > state.phaseStartedAtMs
        ? [{ startMs: state.phaseStartedAtMs, endMs: nowMs }]
        : [];
    const breakSpans = [...(state.breakSpans ?? []), ...endedBreak].slice(-MAX_BREAK_SPANS);
    return {
        ...state,
        studyMs,
        breakMs,
        phase: next,
        phaseStartedAtMs: nowMs,
        ...(breakSpans.length > 0 ? { breakSpans } : {}),
    };
}

/** Active time already spent in the current planned block, including study before an early break. */
export function stopwatchBlockElapsed(state: RunningStopwatch, nowMs: number): number {
    const elapsed = stopwatchElapsed(state, nowMs);
    if (!state.program || state.program.mode === 'free') return elapsed.phaseMs;
    if (state.program.mode === 'sessions') {
        if (state.phase === 'study') {
            return programPhasePosition(state.program, 'study', elapsed.studyMs)?.elapsedMs ?? elapsed.phaseMs;
        }
        // A break stays the break it began as: running past its end is that break's overrun
        // ("Mola aşımı"), which the next break then gives back, not time already in the next one.
        const atStart = programPhasePosition(state.program, 'break', state.breakMs);
        return atStart ? atStart.elapsedMs + elapsed.phaseMs : elapsed.phaseMs;
    }
    return Math.max(0, state.phase === 'study'
        ? elapsed.studyMs - (state.programStudyOffsetMs ?? 0)
        : elapsed.breakMs - (state.programBreakOffsetMs ?? 0));
}

/** Start a break ("Mola"), which counts one more. A stopwatch already on a break is returned unchanged. */
export function pauseStopwatch(state: RunningStopwatch, nowMs: number): RunningStopwatch {
    const next = switchPhase(state, 'break', nowMs);
    return next === state ? state : {
        ...next,
        ...(state.program ? { programBreakOffsetMs: next.breakMs } : {}),
        breakCount: clampBreakCount(state.breakCount + 1),
    };
}

/** End the break and count study time again. */
export function resumeStopwatch(state: RunningStopwatch, nowMs: number): RunningStopwatch {
    const next = switchPhase(state, 'study', nowMs);
    if (next === state || !state.program || state.program.mode === 'free') return next;
    if (state.program.mode === 'sessions') {
        return { ...next, programIndex: programPhasePosition(state.program, 'study', next.studyMs)?.index ?? 0 };
    }
    const completed = state.studyMs - (state.programStudyOffsetMs ?? 0) >= state.program.studyMinutes[0] * MINUTE_MS;
    return completed ? { ...next, programStudyOffsetMs: state.studyMs } : next;
}

/**
 * A phase this long with nothing touched is taken for a stopwatch that was left running: the
 * learner is asked whether they forgot it. TUSBuddy finishes such a stopwatch by itself after
 * about five hours; asking first keeps a long, real session from being cut short.
 */
export const FORGOTTEN_PHASE_MS = 4 * 60 * MINUTE_MS;

/** When the current phase starts to look forgotten: four hours after it began or was last touched. */
export function forgottenAtMs(state: RunningStopwatch): number {
    return Math.max(state.phaseStartedAtMs, state.touchedAtMs ?? 0) + FORGOTTEN_PHASE_MS;
}

/** Whether the stopwatch was probably left running, on study or on a break. */
export function looksForgotten(state: RunningStopwatch, nowMs: number): boolean {
    return nowMs >= forgottenAtMs(state);
}

/** Note that the learner is there ("Hayır, unutmadım"): the forgotten check starts over from now. */
export function touchStopwatch(current: RunningStopwatch, nowMs: number): RunningStopwatch {
    const state = alignStopwatchToClock(current, nowMs);
    return { ...state, touchedAtMs: Math.max(nowMs, state.touchedAtMs ?? 0) };
}

/**
 * Where a forgotten stopwatch's session ends: the moment it started to look forgotten. A
 * stopwatch left on a break ends when that break began, and the break it was left on is not
 * counted, since the study had ended there. The learner can move the end in the editor afterwards.
 */
export function finishForgottenStopwatch(state: RunningStopwatch): StudySessionDraft {
    if (state.phase === 'study') return finishStopwatch(state, forgottenAtMs(state));
    const breakStart = state.phaseStartedAtMs;
    return finishStopwatch(
        { ...state, phase: 'study', breakCount: clampBreakCount(state.breakCount - 1) },
        breakStart,
    );
}

/**
 * Turn a stopwatch into a session.
 *
 * The end is never earlier than the start plus the time counted, so `studyMs + breakMs` always
 * fits inside `[startMs, endMs]` — the invariant backups are validated against — even when the
 * clock was moved backwards while the stopwatch ran.
 */
export function finishStopwatch(current: RunningStopwatch, nowMs: number): StudySessionDraft {
    const state = alignStopwatchToClock(current, nowMs);
    const { studyMs, breakMs } = stopwatchElapsed(state, nowMs);
    const spans = [
        ...(state.breakSpans ?? []),
        ...(state.phase === 'break' && nowMs > state.phaseStartedAtMs ? [{ startMs: state.phaseStartedAtMs, endMs: nowMs }] : []),
    ];
    const endMs = Math.max(nowMs, state.startedAtMs + studyMs + breakMs);
    const breakSpans = normalizeBreakSpans(spans, state.startedAtMs, endMs, breakMs);
    return {
        subject: state.subject,
        kind: state.kind,
        pass: state.pass,
        startMs: state.startedAtMs,
        endMs,
        studyMs,
        breakMs,
        breakCount: state.breakCount,
        note: state.note,
        ...(breakSpans.length > 0 ? { breakSpans } : {}),
    };
}

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/** Read a persisted stopwatch back; anything malformed counts as no stopwatch at all. */
export function parseRunningStopwatch(raw: string | null): RunningStopwatch | null {
    if (!raw) return null;
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        return null;
    }
    if (!parsed || typeof parsed !== 'object') return null;
    const value = parsed as Record<string, unknown>;
    const subject = normalizeSubjectName(value.subject);
    if (!subject) return null;
    if (value.phase !== 'study' && value.phase !== 'break') return null;
    if (![value.startedAtMs, value.studyMs, value.breakMs, value.phaseStartedAtMs].every(isFiniteNumber)) return null;
    const program = normalizeStopwatchProgram(value.program);
    return {
        ...(program ? {
            program,
            programIndex: Math.max(0, Math.min(program.studyMinutes.length - 1, Math.floor(Number(value.programIndex) || 0))),
            programStudyOffsetMs: Math.max(0, Math.min(value.studyMs as number, Number(value.programStudyOffsetMs) || 0)),
            programBreakOffsetMs: Math.max(0, Math.min(value.breakMs as number, Number(value.programBreakOffsetMs) || 0)),
        } : {}),
        subject,
        kind: normalizeStudyKind(value.kind),
        pass: clampPass(value.pass),
        startedAtMs: value.startedAtMs as number,
        studyMs: Math.max(0, value.studyMs as number),
        breakMs: Math.max(0, value.breakMs as number),
        // A stopwatch saved before breaks were counted has had at least the one it is on.
        breakCount: isFiniteNumber(value.breakCount)
            ? clampBreakCount(value.breakCount)
            : value.phase === 'break' ? 1 : 0,
        phase: value.phase,
        phaseStartedAtMs: value.phaseStartedAtMs as number,
        // A stopwatch saved before notes could be written while it ran has none.
        note: normalizeStudyNote(value.note),
        ...(isFiniteNumber(value.touchedAtMs) ? { touchedAtMs: value.touchedAtMs } : {}),
        ...runningBreakSpans(value),
    };
}

/** A persisted stopwatch's ended breaks, as far as they are well-formed; none when there are none. */
function runningBreakSpans(value: Record<string, unknown>): { breakSpans?: StudyBreakSpan[] } {
    const startedAtMs = value.startedAtMs as number;
    const phaseStartedAtMs = value.phaseStartedAtMs as number;
    const spans = normalizeBreakSpans(value.breakSpans, startedAtMs, Math.max(startedAtMs, phaseStartedAtMs), Math.max(0, value.breakMs as number));
    return spans.length > 0 ? { breakSpans: spans } : {};
}

/**
 * Whether a row is a well-formed stored session. Backups are checked row by row with this. The
 * type, break count and note may be missing, as in a backup made before them, but a row that
 * has one must hold a valid one.
 */
export function isValidStudySessionRecord(value: unknown): value is StudySessionRow {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const row = value as Record<string, unknown>;
    const integers = [row.id, row.pass, row.startMs, row.endMs, row.studyMs, row.breakMs];
    if (!integers.every((item) => Number.isSafeInteger(item))) return false;
    const { id, pass, startMs, endMs, studyMs, breakMs } = row as Record<string, number>;
    return id > 0
        && typeof row.subject === 'string'
        && row.subject.length > 0
        && row.subject.length <= MAX_SUBJECT_LENGTH
        && pass >= 1 && pass <= MAX_STUDY_PASS
        && startMs > 0
        && endMs >= startMs
        && studyMs >= 0
        && breakMs >= 0
        && studyMs + breakMs <= endMs - startMs
        && (row.source === 'timer' || row.source === 'manual')
        && (row.kind === undefined || isStudyKind(row.kind))
        && (row.breakCount === undefined
            || (Number.isSafeInteger(row.breakCount) && (row.breakCount as number) >= 0 && (row.breakCount as number) <= MAX_BREAK_COUNT))
        && (row.note === undefined || (typeof row.note === 'string' && row.note.length <= MAX_STUDY_NOTE_LENGTH))
        // The table keeps the spans as text, read back by `withStudySessionDefaults`.
        && (row.breakSpans === undefined || typeof row.breakSpans === 'string' || validBreakSpans(row.breakSpans, startMs, endMs, breakMs));
}

/** A valid row with the type, break count and note an older row lacks filled in. */
export function withStudySessionDefaults(row: StudySessionRow): StudySessionRecord {
    const { breakSpans: rawSpans, ...rest } = row;
    const breakSpans = normalizeBreakSpans(rawSpans, row.startMs, row.endMs, row.breakMs);
    return {
        ...rest,
        kind: normalizeStudyKind(row.kind),
        breakCount: clampBreakCount(row.breakCount ?? 0),
        note: typeof row.note === 'string' ? row.note : '',
        ...(breakSpans.length > 0 ? { breakSpans } : {}),
    };
}

// --- Hand entry ("Geçmiş Çalışmanı Ekle") ---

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
 * the other starts — do not overlap. A hand entry that overlaps another session would count the
 * same time twice, so the form refuses it, as TUSBuddy does ("…var olan başka bir çalışma ile
 * çakışıyor!").
 */
export function overlappingSession<T extends SessionSpan>(
    span: Pick<SessionSpan, 'startMs' | 'endMs'>,
    sessions: readonly T[],
    excludeId: number | null,
): T | null {
    for (const session of sessions) {
        if (excludeId !== null && session.id === excludeId) continue;
        if (session.startMs < span.endMs && span.startMs < session.endMs) return session;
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

// --- Preferences ---

export interface StudyPlan {
    subject: string;
    kind: StudyKind;
    pass: number;
}

export interface StopwatchPrefs {
    /** Last chosen stopwatch mode and block lengths; absent in older backups. */
    program?: StopwatchProgram;
    /** Daily study target ("Günlük Hedef"). */
    dailyGoalMinutes: number;
    /** TUS date as YYYY-MM-DD, or null when the learner has not set one. */
    examDate: string | null;
    /** Length of a study block before a break is suggested; 0 turns the reminder off. */
    focusMinutes: number;
    /** Length of a break before the learner is called back; 0 turns the reminder off. */
    breakMinutes: number;
    /** Local notifications at the end of a study block or a break. */
    alertsEnabled: boolean;
    /**
     * The subject, type and pass the stopwatch last started with, which "Çalışmaya Başla" and the
     * hand-entry form offer first. Stored under its old name, from when it was today's plan.
     */
    plan: StudyPlan | null;
    /** The learner's own study types, added from a "Tür" list's ＋; absent in older backups. */
    customKinds: CustomStudyKind[];
    /** "Gizle": the timeline shows only an hourglass instead of the days left to the exam. */
    examHidden: boolean;
    /** The learner's study pet (lib/pets.ts); absent until one is chosen, when the panda is shown. */
    pet?: StudyPet;
}

const GOAL_STEP_MINUTES = 30;
export const MIN_GOAL_MINUTES = 30;
export const MAX_GOAL_MINUTES = 16 * 60;
const BLOCK_STEP_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 180;
export const MAX_BREAK_MINUTES = 60;

export const DEFAULT_STOPWATCH_PREFS: StopwatchPrefs = {
    dailyGoalMinutes: 8 * 60,
    examDate: null,
    focusMinutes: 50,
    breakMinutes: 10,
    alertsEnabled: true,
    plan: null,
    customKinds: [],
    examHidden: false,
};

function boundedMinutes(value: unknown, fallback: number, min: number, max: number, allowZero: boolean): number {
    const number = Math.round(Number(value));
    if (!Number.isFinite(number)) return fallback;
    if (allowZero && number <= 0) return 0;
    return Math.max(min, Math.min(max, number));
}

function normalizePlan(value: unknown): StudyPlan | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    const subject = normalizeSubjectName(raw.subject);
    return subject ? { subject, kind: normalizeStudyKind(raw.kind), pass: clampPass(raw.pass) } : null;
}

/** Fill in defaults and clamp every field, so stored or restored preferences are always usable. */
export function normalizeStopwatchPrefs(value: unknown): StopwatchPrefs {
    const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
    const defaults = DEFAULT_STOPWATCH_PREFS;
    const program = normalizeStopwatchProgram(raw.program);
    const pet = normalizeStudyPet(raw.pet);
    return {
        ...(program ? { program } : {}),
        ...(pet ? { pet } : {}),
        dailyGoalMinutes: boundedMinutes(raw.dailyGoalMinutes, defaults.dailyGoalMinutes, MIN_GOAL_MINUTES, MAX_GOAL_MINUTES, false),
        examDate: normalizeYmd(raw.examDate),
        focusMinutes: boundedMinutes(raw.focusMinutes, defaults.focusMinutes, BLOCK_STEP_MINUTES, MAX_FOCUS_MINUTES, true),
        breakMinutes: boundedMinutes(raw.breakMinutes, defaults.breakMinutes, BLOCK_STEP_MINUTES, MAX_BREAK_MINUTES, true),
        alertsEnabled: raw.alertsEnabled !== false,
        plan: normalizePlan(raw.plan),
        customKinds: normalizeCustomKinds(raw.customKinds),
        examHidden: raw.examHidden === true,
    };
}

/**
 * One press of the daily goal's − or + button: the next half hour on the grid, so a goal that
 * came in off the grid (a restored or hand-edited value) snaps onto it instead of staying odd.
 */
export function stepDailyGoal(minutes: number, direction: 1 | -1): number {
    const step = GOAL_STEP_MINUTES;
    const next = direction > 0
        ? Math.floor(minutes / step) * step + step
        : Math.ceil(minutes / step) * step - step;
    return Math.max(MIN_GOAL_MINUTES, Math.min(MAX_GOAL_MINUTES, next));
}

/**
 * One press on a block length. Zero means "off": stepping down from the shortest block turns the
 * reminder off, and stepping up from off starts at the shortest block.
 */
export function stepBlockMinutes(minutes: number, direction: 1 | -1, max: number): number {
    const step = BLOCK_STEP_MINUTES;
    if (direction > 0) return minutes <= 0 ? step : Math.min(max, Math.floor(minutes / step) * step + step);
    if (minutes <= step) return 0;
    return Math.ceil(minutes / step) * step - step;
}

// --- Block reminders ---

export interface StopwatchAlert {
    /**
     * `focus`: the study block is over, take a break. `break`: the break is over. `breakOver`: the
     * break has run `overMinutes` past its end ("Mola süreni 3 dakika aştın").
     */
    kind: 'focus' | 'break' | 'breakOver' | 'forgotten';
    atMs: number;
    /** Minutes past the break's end; 0 for the other kinds. */
    overMinutes: number;
    /** Stable identifier of an ordered study block, for native reminders scheduled ahead. */
    blockIndex?: number;
}

/** Minutes past a break's end at which TUSBuddy reminds the learner again, and so does TusAnkim. */
export const BREAK_OVERRUN_REMINDER_MINUTES: readonly number[] = [1, 3, 5];

/** When the current phase's reminder is due, or null when that reminder is turned off. */
export function nextStopwatchAlert(
    state: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
): StopwatchAlert | null {
    const minutes = stopwatchBlockMinutes(state, prefs);
    if (!(minutes > 0)) return null;
    return {
        kind: state.phase === 'study' ? 'focus' : 'break',
        atMs: state.phaseStartedAtMs + minutes * MINUTE_MS - stopwatchBlockElapsed(state, state.phaseStartedAtMs),
        overMinutes: 0,
    };
}

/** The words of the block reminders, in the learner's language; built by the Kronometre screen. */
export interface StopwatchAlertCopy {
    focusTitle: string;
    focusBody: string;
    breakTitle: string;
    breakBody: string;
    /** "Mola süreni 3 dakika aştın" for a break `minutes` past its end. */
    breakOverTitle: (minutes: number) => string;
    breakOverBody: string;
    /** "Kronometre hâlâ açık", when the stopwatch starts to look forgotten; none without it. */
    forgottenTitle?: string;
    forgottenBody?: string;
}

/** The title and body a reminder is shown with. */
export function stopwatchAlertContent(alert: StopwatchAlert, copy: StopwatchAlertCopy): { title: string; body: string } {
    if (alert.kind === 'focus') return { title: copy.focusTitle, body: copy.focusBody };
    if (alert.kind === 'break') return { title: copy.breakTitle, body: copy.breakBody };
    if (alert.kind === 'forgotten') return { title: copy.forgottenTitle ?? '', body: copy.forgottenBody ?? '' };
    return { title: copy.breakOverTitle(alert.overMinutes), body: copy.breakOverBody };
}

/**
 * Every reminder the current phase calls for, earliest first: the end of the study block, or the
 * end of the break followed by the reminders one, three and five minutes past it. Empty when the
 * phase has no length set.
 */
export function stopwatchAlerts(
    state: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
): StopwatchAlert[] {
    if (state.program?.mode === 'sessions' && state.phase === 'study') {
        let studyMs = 0;
        return state.program.studyMinutes.map((minutes, blockIndex) => {
            studyMs += minutes * MINUTE_MS;
            return { kind: 'focus' as const, atMs: state.phaseStartedAtMs + studyMs - state.studyMs, overMinutes: 0, blockIndex };
        });
    }
    const first = nextStopwatchAlert(state, prefs);
    if (!first) return [];
    if (first.kind !== 'break') return [first];
    return [
        first,
        ...BREAK_OVERRUN_REMINDER_MINUTES.map((minutes) => ({
            kind: 'breakOver' as const,
            atMs: first.atMs + minutes * MINUTE_MS,
            overMinutes: minutes,
        })),
    ];
}

/**
 * The reminders a running stopwatch calls for in all, earliest first: its phase's reminders and,
 * when the copy has words for it, the one asking whether it was left running.
 */
export function stopwatchReminders(
    state: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
    copy: Pick<StopwatchAlertCopy, 'forgottenTitle'>,
): StopwatchAlert[] {
    const alerts = stopwatchAlerts(state, prefs);
    if (copy.forgottenTitle) alerts.push({ kind: 'forgotten', atMs: forgottenAtMs(state), overMinutes: 0 });
    return alerts.sort((a, b) => a.atMs - b.atMs);
}

// --- Display ---

export {
    formatGoalClock,
    formatStopwatchClock,
    formatHeroDuration,
    type BlockProgress,
    blockProgress,
    formatStudyTotal,
    goalProgress,
    localYmd,
    examDaysLeft,
    studyDayYmd,
} from './stopwatchDisplay';

/**
 * The subject picker offers the exam's courses, "Karışık" for study spanning several courses,
 * and the extra deck names from TUS Kartları. FHE covers Fizyoloji, Histoloji ve Embriyoloji.
 * "Deneme ve Soru" is the deck name; question practice and mock exams are session types.
 */
export const TUS_STUDY_SUBJECTS: readonly string[] = [
    'Anatomi',
    'Fizyoloji',
    'Histoloji ve Embriyoloji',
    'Biyokimya',
    'Mikrobiyoloji',
    'Patoloji',
    'Farmakoloji',
    'Tıbbi Biyoloji ve Genetik',
    'Dahiliye',
    'Pediatri',
    'Genel Cerrahi',
    'Kadın Hastalıkları ve Doğum',
    'Küçük Stajlar',
    'Karışık',
    'FHE',
    'Deneme ve Soru',
];

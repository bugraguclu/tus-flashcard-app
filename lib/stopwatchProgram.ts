/** Independently observed in TUS Buddy 11.7.0: free, repeating fixed blocks and ordered sessions. */
export type StopwatchMode = 'free' | 'fixed' | 'sessions';
export interface StopwatchProgram {
    mode: StopwatchMode;
    studyMinutes: number[];
    /** The break after each study block; a finite program has no break after its last one. */
    breakMinutes: number[];
    /** Last chosen gap length, also kept while a single session has no gap yet. */
    nextBreakMinutes?: number;
}

export const DEFAULT_STOPWATCH_PROGRAM: StopwatchProgram = { mode: 'fixed', studyMinutes: [60], breakMinutes: [15] };
export const MAX_PROGRAM_SESSIONS = 20;
export const MIN_PROGRAM_STUDY_MINUTES = 15;
export const MIN_PROGRAM_BREAK_MINUTES = 1;
export const MAX_PROGRAM_BLOCK_MINUTES = 150;

export function normalizeStopwatchProgram(value: unknown): StopwatchProgram | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    if (raw.mode !== 'free' && raw.mode !== 'fixed' && raw.mode !== 'sessions') return null;
    if (!Array.isArray(raw.studyMinutes) || !Array.isArray(raw.breakMinutes)) return null;
    if (raw.studyMinutes.length < 1 || raw.studyMinutes.length > MAX_PROGRAM_SESSIONS) return null;
    const validMinutes = (minutes: unknown) => typeof minutes === 'number' && Number.isSafeInteger(minutes) && minutes >= 1 && minutes <= 1440;
    if (!raw.studyMinutes.every(validMinutes) || !raw.breakMinutes.every(validMinutes)) return null;
    const count = raw.mode === 'sessions' ? raw.studyMinutes.length : 1;
    const breaks = raw.mode === 'sessions' ? count - 1 : 1;
    if (raw.breakMinutes.length < breaks) return null;
    return {
        mode: raw.mode, studyMinutes: raw.studyMinutes.slice(0, count), breakMinutes: raw.breakMinutes.slice(0, breaks),
        ...(validMinutes(raw.nextBreakMinutes) ? { nextBreakMinutes: raw.nextBreakMinutes as number } : {}),
    };
}

export interface ProgramPhasePosition {
    index: number;
    elapsedMs: number;
    durationMs: number;
    completed: boolean;
}

/** Allocate measured study and break time separately, as the live ordered program does. */
export function programPhasePosition(program: StopwatchProgram, phase: 'study' | 'break', elapsedMs: number): ProgramPhasePosition | null {
    if (program.mode === 'free') return null;
    const durations = phase === 'study' ? program.studyMinutes : program.breakMinutes;
    if (durations.length === 0) return null;
    let remaining = Math.max(0, elapsedMs);
    for (let index = 0; index < durations.length; index += 1) {
        const durationMs = durations[index] * 60_000;
        if (remaining < durationMs || index === durations.length - 1) {
            return { index, elapsedMs: remaining, durationMs, completed: remaining >= durationMs };
        }
        remaining -= durationMs;
    }
    return null;
}

export function stopwatchBlockMinutes(
    running: { program?: StopwatchProgram; programIndex?: number; studyMs?: number; breakMs?: number; phase: 'study' | 'break' },
    prefs: { focusMinutes: number; breakMinutes: number },
): number {
    const program = running.program;
    if (!program) return running.phase === 'study' ? prefs.focusMinutes : prefs.breakMinutes;
    if (program.mode === 'free') return 0;
    if (program.mode === 'fixed') return (running.phase === 'study' ? program.studyMinutes : program.breakMinutes)[0] ?? 0;
    const elapsedMs = running.phase === 'study' ? running.studyMs ?? 0 : running.breakMs ?? 0;
    return (programPhasePosition(program, running.phase, elapsedMs)?.durationMs ?? 0) / 60_000;
}


/** Study uses a five-minute grid; short breaks have the observed one/three/five-minute choices. */
export function stepProgramMinutes(minutes: number, phase: 'study' | 'break', direction: 1 | -1): number {
    const steps = phase === 'study'
        ? Array.from({ length: 28 }, (_, index) => 15 + index * 5)
        : [1, 3, ...Array.from({ length: 30 }, (_, index) => 5 + index * 5)];
    return direction === 1
        ? steps.find((value) => value > minutes) ?? steps[steps.length - 1]
        : steps.slice().reverse().find((value) => value < minutes) ?? steps[0];
}

export function appendProgramSession(program: StopwatchProgram): StopwatchProgram {
    if (program.studyMinutes.length >= MAX_PROGRAM_SESSIONS) return program;
    const count = program.studyMinutes.length;
    const nextBreakMinutes = program.nextBreakMinutes ?? program.breakMinutes[program.breakMinutes.length - 1] ?? 15;
    return {
        ...program,
        studyMinutes: [...program.studyMinutes, 60],
        breakMinutes: [...program.breakMinutes.slice(0, count - 1), nextBreakMinutes],
        nextBreakMinutes,
    };
}

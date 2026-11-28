import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { commitStopwatchWrite } from '../lib/stopwatchWrites';
import { normalizeStopwatchProgram, programPhasePosition, type StopwatchProgram } from '../lib/stopwatchProgram';
import { useFocusEffect } from 'expo-router';
import {
    pauseStopwatch,
    resumeStopwatch,
    setStopwatchNote,
    stopwatchElapsed,
    type RunningStopwatch,
    type StopwatchPrefs,
    type StudyKind,
    type StudySessionRecord,
} from '../lib/stopwatch';
import {
    deleteStudySession,
    finishStoredStopwatch,
    startStoredStopwatch,
    loadRunningStopwatch,
    loadStopwatchPrefs,
    saveRunningStopwatch,
    saveStopwatchPrefs,
} from '../lib/stopwatchStore';
import {
    cancelStopwatchAlert,
    syncStopwatchAlert,
    type StopwatchAlertCopy,
} from '../lib/stopwatchNotifications';

/**
 * The Kronometre's live state: preferences, the running stopwatch and a clock that ticks every
 * second while it runs. Every change is written through to storage at once, so leaving the
 * screen, locking the phone or closing the app never loses a running session, and the block
 * reminder is rescheduled with it.
 */
export function useStopwatch(buildAlertCopy: (state: RunningStopwatch, prefs: StopwatchPrefs) => StopwatchAlertCopy) {
    const [prefs, setPrefs] = useState<StopwatchPrefs>(() => loadStopwatchPrefs());
    const [running, setRunning] = useState<RunningStopwatch | null>(() => loadRunningStopwatch());
    const [nowMs, setNowMs] = useState(() => Date.now());
    const activeWrite = useRef(false);
    const copyRef = useRef(buildAlertCopy);
    copyRef.current = buildAlertCopy;

    const syncAlert = useCallback((state: RunningStopwatch | null, nextPrefs: StopwatchPrefs) => {
        const task = state
            ? syncStopwatchAlert(state, nextPrefs, copyRef.current(state, nextPrefs))
            : cancelStopwatchAlert();
        void task.catch((error) => console.warn('[Stopwatch] reminder sync failed:', error));
    }, []);

    // Storage is the source of truth: a restore, or the same collection open in another web tab,
    // may have changed it while this screen was out of sight.
    const reload = useCallback(() => {
        if (activeWrite.current) return;
        const nextPrefs = loadStopwatchPrefs();
        const next = loadRunningStopwatch();
        setPrefs(nextPrefs);
        setRunning(next);
        setNowMs(Date.now());
        syncAlert(next, nextPrefs);
    }, [syncAlert]);

    useFocusEffect(reload);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') reload();
        });
        return () => subscription.remove();
    }, [reload]);

    const isRunning = running !== null;
    useFocusEffect(useCallback(() => {
        // A second is the stopwatch's resolution; while idle only "time left" and the date move.
        const timer = setInterval(() => setNowMs(Date.now()), isRunning ? 1000 : 30_000);
        return () => clearInterval(timer);
    }, [isRunning]));

    // Serialize durable writes, so a pause/note/finish queued while a web commit is pending
    // sees its predecessor's state and a retry never creates a second recording.
    const writes = useRef<Promise<unknown>>(Promise.resolve());
    const perform = useCallback(<T,>(write: () => T, undoSession?: (result: T) => void): Promise<T> => {
        const result = writes.current.then(async () => {
            activeWrite.current = true;
            let saved: T;
            try {
                saved = await commitStopwatchWrite(write, undoSession);
            } finally {
                activeWrite.current = false;
            }
            reload();
            return saved;
        });
        writes.current = result.catch(() => undefined);
        return result;
    }, [reload]);

    const updatePrefs = useCallback((patch: Partial<StopwatchPrefs> | ((current: StopwatchPrefs) => Partial<StopwatchPrefs>)) => perform(() => {
        const current = loadStopwatchPrefs();
        return saveStopwatchPrefs({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) });
    }), [perform]);

    const start = useCallback((subject: string, pass: number, kind: StudyKind, program?: StopwatchProgram) => {
        const now = Date.now();
        return perform(() => startStoredStopwatch(subject, pass, kind, now, program));
    }, [perform]);

    const changeRunning = useCallback((change: (state: RunningStopwatch) => RunningStopwatch) => perform(() => {
        const current = loadRunningStopwatch();
        if (current) saveRunningStopwatch(change(current));
    }), [perform]);

    const setProgram = useCallback((program: StopwatchProgram) => changeRunning((current) => {
        const next = normalizeStopwatchProgram(program);
        const currentIndex = current.program
            ? programPhasePosition(current.program, 'study', stopwatchElapsed(current, Date.now()).studyMs)?.index ?? 0
            : 0;
        if (!next || next.mode !== current.program?.mode || currentIndex >= next.studyMinutes.length) {
            throw new Error('Invalid stopwatch program');
        }
        return { ...current, program: next };
    }), [changeRunning]);

    const setNote = useCallback((note: string) => changeRunning((current) => setStopwatchNote(current, note)), [changeRunning]);

    const pause = useCallback(() => {
        const now = Date.now();
        return changeRunning((current) => pauseStopwatch(current, now));
    }, [changeRunning]);

    const resume = useCallback(() => {
        const now = Date.now();
        return changeRunning((current) => resumeStopwatch(current, now));
    }, [changeRunning]);

    const finish = useCallback((): Promise<StudySessionRecord | null> => {
        const now = Date.now();
        return perform(() => finishStoredStopwatch(now), (record) => {
            if (record) deleteStudySession(record.id);
        });
    }, [perform]);

    const discard = useCallback(() => perform(() => saveRunningStopwatch(null)), [perform]);

    return {
        prefs,
        running,
        nowMs,
        elapsed: running ? stopwatchElapsed(running, nowMs) : null,
        updatePrefs,
        start,
        pause,
        resume,
        setNote,
        setProgram,
        finish,
        discard,
        /** Read the preferences and the running stopwatch from storage again (pull-to-refresh). */
        reload,
    };
}

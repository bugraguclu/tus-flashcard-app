import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
    stopwatchAlertContent,
    stopwatchReminders,
    type RunningStopwatch,
    type StopwatchAlertCopy,
    type StopwatchPrefs,
} from '../lib/stopwatch';
import {
    getStopwatchAlertPermission,
    requestStopwatchAlertPermission,
    stopwatchAlertsSupported,
    type StopwatchAlertPermission,
} from '../lib/stopwatchNotifications';

export interface StopwatchSignal {
    title: string;
    body: string;
}

/**
 * Whether a reminder the system was asked for will be seen and heard as it falls due. A quiet
 * ("limited") permission only files it in the notification list, so the screen shows its own too.
 */
export function systemShowsReminders(permission: StopwatchAlertPermission | null): boolean {
    return permission?.state === 'granted';
}

/** Whether starting a timed program should ask iPhone for permission: only while its prompt can still appear. */
export function shouldAskForReminders(
    permission: StopwatchAlertPermission | null,
    alertsEnabled: boolean,
    timed: boolean,
): boolean {
    if (!alertsEnabled || !timed || permission === null) return false;
    return permission.state === 'undetermined' || (permission.state === 'limited' && permission.canAskAgain);
}

/**
 * The reminders that fell due between two ticks of the screen's clock, latest last. The question
 * about a forgotten stopwatch is left out: the screen asks it in a dialog of its own.
 */
export function remindersDueBetween(
    running: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
    copy: StopwatchAlertCopy,
    afterMs: number,
    throughMs: number,
) {
    return stopwatchReminders(running, prefs, copy)
        .filter((alert) => alert.kind !== 'forgotten' && alert.atMs > afterMs && alert.atMs <= throughMs);
}

/**
 * The Kronometre's own signal for a block reminder the system will not show — notifications not
 * allowed, or not available here — as TUSBuddy shows one in the app: the reminder's words in a
 * notice on the screen, while it is open. Also says whether the system shows them at all, so the
 * bell does not claim reminders are on when none can appear.
 */
export function useStopwatchInAppSignal(
    running: RunningStopwatch | null,
    prefs: StopwatchPrefs,
    nowMs: number,
    copy: (state: RunningStopwatch) => StopwatchAlertCopy,
) {
    const [permission, setPermission] = useState<StopwatchAlertPermission | null>(null);
    const [signal, setSignal] = useState<StopwatchSignal | null>(null);
    const lastTick = useRef(nowMs);

    const readPermission = useCallback(() => {
        if (!stopwatchAlertsSupported()) {
            setPermission({ state: 'unavailable', canAskAgain: false });
            return;
        }
        void getStopwatchAlertPermission().then(setPermission).catch(() => setPermission(null));
    }, []);
    useFocusEffect(readPermission);
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') readPermission();
        });
        return () => subscription.remove();
    }, [readPermission]);

    const systemShows = systemShowsReminders(permission);
    useEffect(() => {
        const afterMs = lastTick.current;
        lastTick.current = nowMs;
        if (!running) {
            setSignal(null);
            return;
        }
        // A reminder that fell due while the screen was open, or in a short spell away (a browser
        // slows a background tab's clock); one from long ago is old news, and the card shows
        // where the block stands.
        if (!prefs.alertsEnabled || systemShows || nowMs - afterMs > 10 * 60_000) return;
        const words = copy(running);
        const due = remindersDueBetween(running, prefs, words, afterMs, nowMs);
        const latest = due[due.length - 1];
        if (latest) setSignal(stopwatchAlertContent(latest, words));
    }, [nowMs, running, prefs, systemShows, copy]);

    // A new phase makes the last reminder old news.
    const phaseKey = running ? `${running.phase}:${running.phaseStartedAtMs}` : null;
    useEffect(() => { setSignal(null); }, [phaseKey]);

    /**
     * The learner has just started a program with set times: on iPhone, ask for the permission its
     * reminders need, once. True when the prompt was shown, so the reminders can be set again.
     */
    const askForPermission = async (timed: boolean): Promise<boolean> => {
        if (Platform.OS !== 'ios' || !shouldAskForReminders(permission, prefs.alertsEnabled, timed)) return false;
        try {
            setPermission(await requestStopwatchAlertPermission());
            return true;
        } catch (error) {
            console.warn('[Stopwatch] permission request failed:', error);
            return false;
        }
    };

    return { askForPermission, signal, dismissSignal: () => setSignal(null), permission, systemShows };
}

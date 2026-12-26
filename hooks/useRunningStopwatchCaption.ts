import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { formatStudyTotal, stopwatchElapsed } from '../lib/stopwatch';
import { loadRunningStopwatch } from '../lib/stopwatchStore';
import { useI18n } from './useI18n';

/** The caption shows minutes, so a few looks a minute keep it right. */
const REFRESH_MS = 10_000;

export interface RunningStopwatchCaption {
    /** Short, for a button's caption: "42 dk", "1 sa 5 dk", or "Mola" on a break. */
    caption: string;
    /** Spoken after the button's own name: "Dahiliye çalışılıyor, 42 dk". */
    spoken: string;
}

/**
 * What the button that opens the Kronometre says while it runs, so a running session is seen from
 * the deck list; null while nothing runs. Read from storage when the screen comes into view and
 * a few times a minute after that.
 */
export function useRunningStopwatchCaption(): RunningStopwatchCaption | null {
    const { l, locale } = useI18n();
    const [state, setState] = useState<{ subject: string; onBreak: boolean; minutes: number } | null>(null);

    useFocusEffect(useCallback(() => {
        const read = () => {
            let next: typeof state = null;
            try {
                const running = loadRunningStopwatch();
                if (running) {
                    const { studyMs } = stopwatchElapsed(running, Date.now());
                    next = { subject: running.subject, onBreak: running.phase === 'break', minutes: Math.floor(studyMs / 60_000) };
                }
            } catch {
                // The button opens the Kronometre either way, which reports what is wrong.
            }
            // The same words again must not render the whole deck list.
            setState((current) => (
                current?.subject === next?.subject && current?.onBreak === next?.onBreak && current?.minutes === next?.minutes ? current : next
            ));
        };
        read();
        const timer = setInterval(read, REFRESH_MS);
        const subscription = AppState.addEventListener('change', (appState) => {
            if (appState === 'active') read();
        });
        return () => {
            clearInterval(timer);
            subscription.remove();
        };
    }, []));

    if (!state) return null;
    const time = formatStudyTotal(state.minutes * 60_000, locale);
    return {
        caption: state.onBreak ? l('Mola', 'Break') : time,
        spoken: state.onBreak
            ? l(`${state.subject} çalışması molada, ${time}`, `${state.subject} session on a break, ${time}`)
            : l(`${state.subject} çalışılıyor, ${time}`, `Studying ${state.subject}, ${time}`),
    };
}

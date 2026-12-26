import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { SupportedLocale } from '../lib/i18n';
import { syncStopwatchActivity } from '../lib/stopwatchActivitySync';
import { loadRunningStopwatch, loadStopwatchPrefs } from '../lib/stopwatchStore';
import { studyActivities } from '../modules/study-widget';

/**
 * Checks the Kronometre's Live Activity against the stored stopwatch once the collection is open
 * and whenever the app comes back: one left over from a stopwatch that no longer runs is ended, and
 * a stopwatch that survived a restart gets its own back. The Kronometre updates it on every change.
 */
export function useStopwatchActivitySync(ready: boolean, locale: SupportedLocale): void {
    useEffect(() => {
        if (!ready || !studyActivities()) return undefined;
        const sync = () => {
            try {
                void syncStopwatchActivity(loadRunningStopwatch(), loadStopwatchPrefs(), locale);
            } catch (error) {
                console.warn('[Stopwatch] Live Activity sync failed:', error);
            }
        };
        sync();
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') sync();
        });
        return () => subscription.remove();
    }, [ready, locale]);
}

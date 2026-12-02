import { useEffect } from 'react';
import type { SupportedLocale } from '../lib/i18n';
import { stopwatchAlertCopy } from '../lib/stopwatchAlertCopy';
import { syncStopwatchAlert } from '../lib/stopwatchNotifications';
import { loadRunningStopwatch, loadStopwatchPrefs } from '../lib/stopwatchStore';

/**
 * A stopwatch left running keeps its reminders after a restart or a page reload, even when the
 * Kronometre is not opened (the screen reschedules them whenever it is). Runs once the collection
 * has opened, and again if the language changes the reminders' words.
 */
export function useStopwatchReminderSync(ready: boolean, locale: SupportedLocale): void {
    useEffect(() => {
        if (!ready) return;
        try {
            const running = loadRunningStopwatch();
            if (!running) return;
            void syncStopwatchAlert(running, loadStopwatchPrefs(), stopwatchAlertCopy(locale, running))
                .catch((error) => console.warn('[Stopwatch] reminder sync failed:', error));
        } catch (error) {
            console.warn('[Stopwatch] reminder sync failed:', error);
        }
    }, [ready, locale]);
}

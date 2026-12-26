import type { SupportedLocale } from './i18n';
import type { RunningStopwatch, StopwatchAlertCopy } from './stopwatch';

/**
 * The words of the Kronometre's reminders, after TUSBuddy's: the title says what is due, the body
 * adds the subject. Shared by the Kronometre screen and the app's start, which schedules the
 * reminders of a stopwatch left running even when the Kronometre is not opened.
 */
export function stopwatchAlertCopy(locale: SupportedLocale, state: RunningStopwatch): StopwatchAlertCopy {
    const l = (turkish: string, english: string) => (locale === 'tr' ? turkish : english);
    return {
        focusTitle: l('Çalışma süresi doldu, mola zamanı', 'Study time is up, time for a break'),
        focusBody: l(
            `${state.subject}: Çalışma bloğun doldu. Kısa bir mola verebilirsin.`,
            `${state.subject}: your study block is complete. Time for a short break.`,
        ),
        doneTitle: l('Çalışma programın tamamlandı', 'Your study program is complete'),
        doneBody: l(
            `${state.subject}: Son oturumun doldu. Kronometreyi sonlandırabilir veya çalışmaya devam edebilirsin.`,
            `${state.subject}: your last session is complete. Finish the stopwatch or keep studying.`,
        ),
        breakTitle: l('Mola süren bitti, çalışma zamanı', 'Your break is over, time to study'),
        breakBody: l(`${state.subject} çalışmana dönebilirsin.`, `You can get back to ${state.subject}.`),
        breakOverTitle: (minutes: number) => l(
            `Mola süreni ${minutes} dakika aştın`,
            minutes === 1 ? 'Your break ran 1 minute over' : `Your break ran ${minutes} minutes over`,
        ),
        breakOverBody: l(`${state.subject} çalışmana devam et.`, `Get back to ${state.subject}.`),
        forgottenTitle: l('Kronometre hâlâ açık', 'The stopwatch is still running'),
        forgottenBody: l(
            `${state.subject}: Kronometreyi kapatmayı mı unuttun? Açıp yanıtlarsan süre düzeltilir.`,
            `${state.subject}: did you forget to stop the stopwatch? Open it to correct the time.`,
        ),
    };
}

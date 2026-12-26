import { useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';
import { useAppSettings, useCollectionInvalidation } from '../contexts/AppContext';
import { isStudyActive } from '../lib/backupWindow';
import type { SupportedLocale } from '../lib/i18n';
import { studyWidgetSupported, updateStudyWidget } from '../lib/studyWidget';
import { StudyWidgetScheduler } from '../lib/studyWidgetSchedule';

/** Keeps the iPhone home-screen widget in step with the collection; does nothing elsewhere. */
export function useStudyWidget(ready: boolean, locale: SupportedLocale): void {
    const { settings } = useAppSettings();
    const { collectionVersion } = useCollectionInvalidation();
    const latest = useRef({ settings, locale });
    latest.current = { settings, locale };
    const enabled = ready && studyWidgetSupported();

    const scheduler = useMemo(() => new StudyWidgetScheduler({
        update: () => void updateStudyWidget(latest.current.settings, latest.current.locale),
        studyActive: isStudyActive,
        rolloverHour: () => latest.current.settings.dayRolloverHour,
    }), []);

    useEffect(() => {
        if (!enabled) return undefined;
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') scheduler.entered();
            else if (state === 'background') scheduler.leaving();
        });
        return () => {
            subscription.remove();
            scheduler.stop();
        };
    }, [enabled, scheduler]);

    // Also runs once after startup, and again when the rollover hour moves the day's end.
    useEffect(() => {
        if (enabled) scheduler.entered();
    }, [
        enabled, scheduler, collectionVersion, locale,
        settings.dayRolloverHour, settings.learnAheadMinutes, settings.limitsStartFromTop,
    ]);
}

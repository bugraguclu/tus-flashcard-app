import { publishStudyWidgetSnapshot, studyWidgetSupported } from '../modules/study-widget';
import { getDeckListSnapshot } from './deckListSnapshot';
import type { SupportedLocale } from './i18n';
import { getStudyStreak } from './reviewLogger';
import { buildStudyWidgetSnapshot, type StudyWidgetSnapshot } from './studyWidgetSnapshot';
import type { AppSettings } from './types';

export { studyWidgetSupported };

export type StudyWidgetSettings = Pick<AppSettings, 'dayRolloverHour' | 'learnAheadMinutes' | 'limitsStartFromTop'>;

/** The widget's snapshot from the collection: the deck list's own top-level counts, added up. */
export function readStudyWidgetSnapshot(
    settings: StudyWidgetSettings,
    locale: SupportedLocale,
    nowMs: number = Date.now(),
): StudyWidgetSnapshot {
    const counts = { new: 0, learning: 0, review: 0 };
    for (const root of getDeckListSnapshot(settings, nowMs).tree) {
        counts.new += root.newCount;
        counts.learning += root.learnCount;
        counts.review += root.reviewCount;
    }
    return buildStudyWidgetSnapshot({
        counts,
        streak: getStudyStreak(settings.dayRolloverHour),
        nowMs,
        rolloverHour: settings.dayRolloverHour,
        locale,
    });
}

/**
 * Bring the widget up to date. Never throws or rejects: the widget is a copy of what the app shows,
 * and a collection that cannot be read right now (the phone was just locked) is no reason to
 * disturb the learner. The next update writes it.
 */
export async function updateStudyWidget(settings: StudyWidgetSettings, locale: SupportedLocale): Promise<void> {
    if (!studyWidgetSupported()) return;
    try {
        await publishStudyWidgetSnapshot(JSON.stringify(readStudyWidgetSnapshot(settings, locale)));
    } catch (error) {
        console.warn('[Widget] update failed:', error);
    }
}

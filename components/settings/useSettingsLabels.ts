import { useCallback, useMemo } from 'react';
import { normalizeStudyNotificationThreshold, STUDY_NOTIFICATION_THRESHOLDS } from '../../lib/studyNotificationPolicy';
import { turkishAblative } from '../../lib/turkishSuffix';
import type { ReviewGestureAction, StudyNotificationThreshold } from '../../lib/types';

interface SettingsLabelsInput {
    l: (turkish: string, english: string) => string;
}

/**
 * The choices for a gesture and for the study reminder, and how each reads on its row.
 */
export function useSettingsLabels({ l }: SettingsLabelsInput) {
    const gestureActionOptions = useMemo<Array<{ value: ReviewGestureAction; label: string }>>(() => [
        { value: 'off', label: l('Eylem yok', 'No action') },
        { value: 'showAnswer', label: l('Cevabı göster', 'Show answer') },
        { value: 'again', label: l('Yanıtla: Tekrar', 'Answer: Again') },
        { value: 'hard', label: l('Yanıtla: Zor', 'Answer: Hard') },
        { value: 'good', label: l('Yanıtla: İyi', 'Answer: Good') },
        { value: 'easy', label: l('Yanıtla: Kolay', 'Answer: Easy') },
        { value: 'undo', label: l('Son işlemi geri al', 'Undo last action') },
        { value: 'addNote', label: l('Not ekle', 'Add note') },
        { value: 'edit', label: l('Notu düzenle', 'Edit note') },
        { value: 'mark', label: l('Notu işaretle / işareti kaldır', 'Mark / unmark note') },
        { value: 'bury', label: l('Kartı göm', 'Bury card') },
        { value: 'suspend', label: l('Kartı askıya al', 'Suspend card') },
        { value: 'replayAudio', label: l('Sesi yeniden oynat', 'Replay audio') },
        { value: 'flag', label: l('Bayrak seçiciyi aç', 'Open flag picker') },
        { value: 'tools', label: l('Araçları aç', 'Open tools') },
        { value: 'decks', label: l('Destelere dön', 'Return to decks') },
    ], [l]);

    const gestureActionLabel = useCallback((action: ReviewGestureAction | undefined) => (
        gestureActionOptions.find((option) => option.value === action)?.label
        ?? gestureActionOptions[0].label
    ), [gestureActionOptions]);

    const notificationThresholdOptions = useMemo<Array<{
        value: StudyNotificationThreshold | null;
        label: string;
    }>>(() => [
        { value: null, label: l('Asla bildirme', 'Never notify') },
        { value: 0, label: l('Bekleyen tekrar varsa', 'When reviews are waiting') },
        ...STUDY_NOTIFICATION_THRESHOLDS
            .filter((threshold) => threshold > 0)
            // Only review cards are counted, so the wording says reviews, not cards.
            .map((threshold) => ({
                value: threshold,
                label: l(
                    `${threshold}${turkishAblative(threshold)} fazla tekrar kartının zamanı geldiyse`,
                    `More than ${threshold} reviews are due`,
                ),
            })),
    ], [l]);

    const notificationThresholdLabel = (
        enabled: boolean | undefined,
        threshold: StudyNotificationThreshold | undefined,
    ) => {
        const value = enabled ? normalizeStudyNotificationThreshold(threshold) : null;
        return notificationThresholdOptions.find((option) => option.value === value)?.label
            ?? notificationThresholdOptions[1].label;
    };

    return {
        notificationThresholdLabel, gestureActionLabel, gestureActionOptions,
        notificationThresholdOptions,
    };
}

export type SettingsLabels = ReturnType<typeof useSettingsLabels>;

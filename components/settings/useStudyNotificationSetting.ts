import type { Dispatch, SetStateAction } from 'react';
import { Platform } from 'react-native';
import type { useI18n } from '../../hooks/useI18n';
import { alert } from '../../lib/confirm';
import { promptPermissionSettings } from '../../lib/permissions';
import { normalizeStudyNotificationThreshold } from '../../lib/studyNotificationPolicy';
import { disableStudyNotifications, requestStudyNotificationPermission, studyNotificationsSupported } from '../../lib/studyNotifications';
import type { AppSettings, StudyNotificationThreshold } from '../../lib/types';

interface StudyNotificationSettingInput {
    settings: AppSettings;
    l: (turkish: string, english: string) => string;
    updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
    updateSettings: (patch: Partial<AppSettings>) => void;
    t: ReturnType<typeof useI18n>['t'];
    setNotificationThresholdPickerVisible: Dispatch<SetStateAction<boolean>>;
}

/**
 * Turning the study reminder on and off, the iPhone's permission included.
 */
export function useStudyNotificationSetting({
    settings, l, updateSetting, updateSettings, t, setNotificationThresholdPickerVisible,
}: StudyNotificationSettingInput) {
    const handleStudyNotificationsToggle = async (
        enabled: boolean,
        threshold: StudyNotificationThreshold = normalizeStudyNotificationThreshold(settings.studyNotificationThreshold),
    ) => {
        if (!studyNotificationsSupported()) {
            alert(
                l('Bildirimler desteklenmiyor', 'Notifications not supported'),
                Platform.OS === 'web'
                    ? l('Bu tarayıcı site bildirimlerini desteklemiyor.', 'This browser does not support site notifications.')
                    : l('Bu ayar iOS bildirimleri içindir.', 'This setting controls iOS notifications.'),
            );
            return;
        }

        if (!enabled) {
            updateSetting('studyNotificationsEnabled', false);
            await disableStudyNotifications().catch((error) => console.warn('[Settings] notification disable failed:', error));
            return;
        }

        try {
            const permission = await requestStudyNotificationPermission();
            if (permission.state !== 'granted' && permission.state !== 'limited') {
                updateSettings({
                    studyNotificationsEnabled: false,
                    studyNotificationThreshold: threshold,
                });
                if (Platform.OS === 'web') {
                    // A page cannot open the browser's settings; it can only say where they are.
                    alert(
                        l('Bildirim izni gerekli', 'Notification permission required'),
                        l(
                            'Günlük çalışma hatırlatması için tarayıcının site ayarlarından bu siteye bildirim izni ver.',
                            'Allow notifications for this site in your browser’s site settings to enable the daily study reminder.',
                        ),
                    );
                    return;
                }
                await promptPermissionSettings({
                    title: l('Bildirim izni gerekli', 'Notification permission required'),
                    message: l(
                        'Günlük çalışma hatırlatmasını açmak için iOS Ayarları’nda bildirimlere izin ver.',
                        'Allow notifications in iOS Settings to enable the daily study reminder.',
                    ),
                    settingsLabel: l('Ayarları Aç', 'Open Settings'),
                    cancelLabel: t('common.cancel'),
                });
                return;
            }
            updateSettings({
                studyNotificationsEnabled: true,
                studyNotificationThreshold: threshold,
            });
        } catch (error) {
            console.warn('[Settings] notification permission failed:', error);
            await promptPermissionSettings({
                title: l('Bildirim açılamadı', 'Could not enable notifications'),
                message: l(
                    'Bildirim izni alınamadı. Lütfen iOS Ayarları’nı kontrol et.',
                    'Notification permission could not be obtained. Check iOS Settings.',
                ),
                settingsLabel: l('Ayarları Aç', 'Open Settings'),
                cancelLabel: t('common.cancel'),
            });
        }
    };

    const handleStudyNotificationPolicySelect = async (
        value: StudyNotificationThreshold | null,
    ) => {
        setNotificationThresholdPickerVisible(false);
        if (value === null) {
            await handleStudyNotificationsToggle(false);
            return;
        }
        await handleStudyNotificationsToggle(true, value);
    };

    return {
        handleStudyNotificationsToggle, handleStudyNotificationPolicySelect,
    };
}

export type StudyNotificationSetting = ReturnType<typeof useStudyNotificationSetting>;

import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { View } from 'react-native';
import { alert } from '../../lib/confirm';
import type { Deck } from '../../lib/models';
import { canGradeRevealedCard } from '../../lib/reviewerTouchControls';
import { studyNotificationsSupported } from '../../lib/studyNotifications';
import type { AppSettings } from '../../lib/types';
import { Text } from '../AppText';
import BoundedIntegerInput from '../BoundedIntegerInput';
import { SelectRow, ValueRow } from '../ui/Rows';
import { SettingAnchor, SettingsCard, SettingSwitchRow } from './SettingAnchor';
import { ChoiceRow, StepperRow } from './settingsRows';
import type { SettingsStyles } from './settingsStyles';
import type { SettingsLabels } from './useSettingsLabels';
import type { StudyNotificationSetting } from './useStudyNotificationSetting';

interface StudySettingsInput {
    reminder: StudyNotificationSetting;
    labels: SettingsLabels;
    l: (turkish: string, english: string) => string;
    settings: AppSettings;
    updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
    styles: SettingsStyles;
    setNotificationThresholdPickerVisible: Dispatch<SetStateAction<boolean>>;
}

/**
 * The New Study Screen, Reviewing and Notifications pages.
 */
export function useStudySettings({
    reminder, labels, l, settings, updateSetting, styles, setNotificationThresholdPickerVisible,
}: StudySettingsInput) {
    const { handleStudyNotificationsToggle } = reminder;
    const { notificationThresholdLabel } = labels;

    const renderNewStudy = () => (
        <>
            <SettingsCard divided title={l('Yeni çalışma ekranı', 'New study screen')}>
                <SettingSwitchRow
                    title={l('Yeni çalışma ekranını kullan', 'Use new study screen')}
                    summary={settings.showStudyTopBar === false
                        ? l(
                            'Yönlü yanıt geri bildirimini etkinleştirir. Yeni araç çubuğu, aşağıdaki "Araç çubuğunu göster" kapalı olduğu sürece gizli kalır.',
                            'Enables directional answer feedback. The new toolbar stays hidden while "Show toolbar" below is off.',
                        )
                        : l(
                            'Kalan kart sayılarını, süreyi ve tahmini bitişi gösteren yeni araç çubuğunu ve yönlü yanıt geri bildirimini etkinleştirir.',
                            'Enables the new toolbar with remaining counts, timer and estimated finish, and directional answer feedback.',
                        )}
                    value={Boolean(settings.newStudyScreenEnabled)}
                    onValueChange={(value) => updateSetting('newStudyScreenEnabled', value)}
                />
            </SettingsCard>
            <SettingsCard divided title={l('Ekran', 'Screen')}>
                <ChoiceRow
                    label={l('Çerçeve stili', 'Frame style')}
                    value={settings.studyFrameStyle ?? 'card'}
                    options={[{ value: 'card', label: l('Kart', 'Card') }, { value: 'plain', label: l('Yok', 'None') }]}
                    onChange={(value) => updateSetting('studyFrameStyle', value)}
                    styles={styles}
                />
                <SettingSwitchRow title={l('Kalan kart sayısını göster', 'Show remaining card count')} value={settings.showRemainingCount} onValueChange={(value) => updateSetting('showRemainingCount', value)} />
                <SettingSwitchRow title={l('Sesli kartlarda oynatma düğmelerini göster', 'Show play buttons on cards with audio')} value={settings.showAudioPlayButtons !== false} onValueChange={(value) => updateSetting('showAudioPlayButtons', value)} />
                <SettingSwitchRow title={l('Yanıt geri bildirimini göster', 'Show answer feedback')} summary={l('Tekrar yanıtında kırmızı çarpı, tüm yanıt düğmelerinde dokunsal geri bildirim gösterir.', 'Shows a red cross for Again and haptic feedback for all answer buttons.')} value={settings.showAnswerFeedback !== false} onValueChange={(value) => updateSetting('showAnswerFeedback', value)} />
                <SettingSwitchRow title={l('Ortaya hizala', 'Center align')} summary={l('Kart içeriğini dikey olarak ortalar.', 'Centers card content vertically.')} value={Boolean(settings.centerCardContent)} onValueChange={(value) => updateSetting('centerCardContent', value)} />
                <SettingSwitchRow title={l('Deste başlığını göster', 'Show deck title')} value={settings.showDeckTitle !== false} onValueChange={(value) => updateSetting('showDeckTitle', value)} />
                <SettingSwitchRow title={l('Kalan süreyi göster', 'Show remaining time')} summary={l('Mevcut hızla tahmini bitiş süresini gösterir.', 'Shows an estimated time remaining at the current pace.')} value={Boolean(settings.showRemainingTime)} onValueChange={(value) => updateSetting('showRemainingTime', value)} />
            </SettingsCard>
            <SettingsCard divided title={l('Araç çubuğu', 'Toolbar')}>
                <SettingSwitchRow title={l('Araç çubuğunu göster', 'Show toolbar')} also={[l('Araç çubuğu konumu', 'Toolbar position')]} summary={l('Geri, deste kapsamı, sayaçlar ve kart işlemlerini gösterir. Kapalıyken menüleri kaydırma hareketleriyle veya Yüzen Araçlar düğmesiyle açarsın; ikisini de Kontroller’de açabilirsin.', 'Shows back, deck scope, counts and card actions. When off, open the menus with swipe gestures or the floating Tools button; turn either on in Controls.')} value={settings.showStudyTopBar !== false} onValueChange={(value) => updateSetting('showStudyTopBar', value)} />
                {settings.showStudyTopBar !== false && Boolean(settings.newStudyScreenEnabled) ? (
                    <ChoiceRow
                        label={l('Araç çubuğu konumu', 'Toolbar position')}
                        value={settings.reviewerToolbarPosition ?? 'top'}
                        options={[
                            { value: 'top', label: l('Üst', 'Top') },
                            { value: 'bottom', label: l('Alt', 'Bottom') },
                        ]}
                        onChange={(value) => updateSetting('reviewerToolbarPosition', value)}
                        styles={styles}
                    />
                ) : null}
            </SettingsCard>
            <SettingsCard divided title={l('Yanıt düğmeleri', 'Answer buttons')}>
                <SettingSwitchRow
                    title={l('Yanıt düğmelerini göster', 'Show answer buttons')}
                    summary={l('Kapalıyken kartlar dokunma bölgeleri veya kaydırma hareketleriyle yanıtlanır.', 'When hidden, cards are answered with tap zones or swipe gestures.')}
                    value={settings.showAnswerButtons !== false}
                    onValueChange={(value) => {
                        if (!value && !canGradeRevealedCard({ ...settings, showAnswerButtons: false })) {
                            alert(
                                l('Dokunma veya kaydırmayı etkinleştir', 'Enable taps or swipes'),
                                l(
                                    'Yanıt düğmelerini gizlemeden önce Kontroller bölümünde bir dokunma bölgesine veya kaydırma yönüne Tekrar, Zor, İyi ya da Kolay ata.',
                                    'Before hiding the answer buttons, assign Again, Hard, Good, or Easy to a tap zone or swipe direction in Controls.',
                                ),
                            );
                            return;
                        }
                        updateSetting('showAnswerButtons', value);
                    }}
                />
                <SettingSwitchRow title={l('Sonraki inceleme süresini göster', 'Show next review time above answer buttons')} value={settings.showNextReviewTimes} onValueChange={(value) => updateSetting('showNextReviewTimes', value)} />
                <SettingSwitchRow title={l('Zor ve Kolay düğmelerini gizle', 'Hide Hard and Easy buttons')} summary={l('Yalnızca Tekrar ve İyi gösterilir.', 'Only Again and Good are shown.')} value={Boolean(settings.hideHardAndEasy)} onValueChange={(value) => updateSetting('hideHardAndEasy', value)} />
                <SettingSwitchRow
                    title={l('Çoktan seçmeli kartları otomatik değerlendir', 'Grade multiple-choice cards automatically')}
                    summary={l(
                        'Dört düğme yerine tek bir Devam düğmesi çıkar. İlk seçtiğin şık doğruysa kart İyi, yanlışsa ya da şık seçmediysen Tekrar sayılır.',
                        'One Continue button replaces the four. The card counts as Good when the first option you pick is correct, and as Again when it is wrong or you pick none.',
                    )}
                    value={Boolean(settings.multipleChoiceAutoGrade)}
                    onValueChange={(value) => updateSetting('multipleChoiceAutoGrade', value)}
                />
                <SettingSwitchRow title={l('Otomatik ilerleme', 'Auto advance')} summary={l('Deste seçeneklerindeki Otomatik ilerleme sürelerini çalıştırır. Süreleri her deste için Deste seçenekleri › Otomatik ilerleme bölümünde ver; 0 saniye kapalı demektir.', 'Runs the Auto Advance times set in deck options. Set them per deck in Deck Options › Auto Advance; 0 seconds means off.')} value={settings.autoAdvance} onValueChange={(value) => updateSetting('autoAdvance', value)} />
            </SettingsCard>
        </>
    );

    const renderReviewing = useCallback(() => (
        <>
            <SettingsCard divided title={l('Zamanlama', 'Scheduling')}>
                <StepperRow label={l('Sonraki günün başlangıcı', 'Start of next day')} summary={l('Günlük istatistikler ve limitler bu saatte yenilenir.', 'Daily statistics and limits reset at this hour.')} value={settings.dayRolloverHour} suffix=":00" minimumDigits={2} step={1} min={0} max={23} wrap onChange={(value) => updateSetting('dayRolloverHour', value)} styles={styles} />
                <StepperRow label={l('Önceden öğrenme sınırı', 'Learn ahead limit')} summary={l('Sırada başka kart kalmadığında öğrenme kartlarını erken gösterir.', 'Shows learning cards early when nothing else is queued.')} value={settings.learnAheadMinutes} suffix={l('dk.', 'mins')} step={5} min={0} max={120} onChange={(value) => updateSetting('learnAheadMinutes', value)} styles={styles} />
                <StepperRow label={l('Zaman kutusu sınırı', 'Timebox time limit')} summary={l('Her zaman kutusu sona erdiğinde çalıştığın kart sayısını gösterir; 0 özelliği kapatır.', 'Shows how many cards you studied when each timebox ends; 0 disables it.')} value={settings.timeboxMinutes ?? 0} suffix={l('dk.', 'mins')} step={1} min={0} max={9999} onChange={(value) => updateSetting('timeboxMinutes', value)} styles={styles} />
            </SettingsCard>
            <SettingsCard divided title={l('Gelişmiş', 'Advanced')}>
                <SettingSwitchRow title={l('Ekranı açık tut', 'Keep screen on')} summary={l('Çalışma sırasında ekran zaman aşımını devre dışı bırakır.', 'Disables screen timeout while reviewing.')} value={Boolean(settings.keepScreenOn)} onValueChange={(value) => updateSetting('keepScreenOn', value)} />
                <SettingSwitchRow title={l('Sesi otomatik oynat', 'Automatically play audio')} value={settings.autoPlayAudio} onValueChange={(value) => updateSetting('autoPlayAudio', value)} />
                <ChoiceRow
                    label={l('Ses oynatma hızı', 'Audio playback speed')}
                    summary={l('Varsayılan ayar grubunu ve kendi hızı olmayan desteleri etkiler. Bir ayar grubuna özel hız Deste seçenekleri › Ses bölümünden verilir.', 'Affects the Default preset and decks without a speed of their own. A preset’s own speed is set in Deck Options › Audio.')}
                    value={String(settings.audioPlaybackRate ?? 1.0)}
                    options={[
                        { label: '0.75x', value: '0.75' },
                        { label: '1.0x', value: '1' },
                        { label: '1.25x', value: '1.25' },
                        { label: '1.5x', value: '1.5' },
                        { label: '2.0x', value: '2' },
                    ]}
                    onChange={(value) => updateSetting('audioPlaybackRate', parseFloat(value))}
                    styles={styles}
                />
                <SettingSwitchRow title={l('Yanıtlarken sesi kes', 'Interrupt audio when answering')} summary={l('Cevap açılınca ya da sonraki karta geçilince çalan ses dosyasını ve metin okumayı keser. Kapalıyken ses dosyası sonuna kadar çalar, yeni yüzün sesleri onu bekler.', 'Stops the sound file or text-to-speech still playing when the answer is shown or the next card appears. When off, the sound file plays to its end and the new side’s audio follows it.')} value={settings.interruptAudioOnAnswer} onValueChange={(value) => updateSetting('interruptAudioOnAnswer', value)} />
            </SettingsCard>
        </>
    ), [l, settings, styles, updateSetting]);

    const renderNotifications = () => (
        <SettingsCard divided title={l('Bildirimler', 'Notifications')}>
            <SettingSwitchRow
                title={l('Bildirimler', 'Notifications')}
                value={Boolean(settings.studyNotificationsEnabled)}
                onValueChange={(value) => { void handleStudyNotificationsToggle(value); }}
            />
            <SettingAnchor names={[l('Şu durumda bildir', 'Notify when'), l('Hatırlatma saati', 'Reminder time')]}>
                <SelectRow
                    label={l('Şu durumda bildir', 'Notify when')}
                    value={notificationThresholdLabel(settings.studyNotificationsEnabled, settings.studyNotificationThreshold)}
                    onPress={() => setNotificationThresholdPickerVisible(true)}
                />
            </SettingAnchor>
            {settings.studyNotificationsEnabled && studyNotificationsSupported() ? (
                <ValueRow
                    label={l('Hatırlatma saati', 'Reminder time')}
                    summary={l('Her gün bu yerel saatte zamanı gelmiş kartlar kontrol edilir.', 'The reminder checks for due cards at this local time each day.')}
                >
                    <View style={styles.notificationTimeRow}>
                        <BoundedIntegerInput
                            value={settings.studyNotificationHour ?? 9}
                            min={0}
                            max={23}
                            wrap
                            minimumDigits={2}
                            onChange={(value) => updateSetting('studyNotificationHour', value)}
                            accessibilityLabel={l('Hatırlatma saati, saat', 'Reminder hour')}
                            style={styles.notificationTimeInput}
                        />
                        <Text style={styles.timeSeparator}>:</Text>
                        <BoundedIntegerInput
                            value={settings.studyNotificationMinute ?? 0}
                            min={0}
                            max={59}
                            wrap
                            minimumDigits={2}
                            onChange={(value) => updateSetting('studyNotificationMinute', value)}
                            accessibilityLabel={l('Hatırlatma saati, dakika', 'Reminder minute')}
                            style={styles.notificationTimeInput}
                        />
                    </View>
                </ValueRow>
            ) : null}
        </SettingsCard>
    );

    return {
        renderNewStudy, renderReviewing, renderNotifications,
    };
}

export type StudySettings = ReturnType<typeof useStudySettings>;

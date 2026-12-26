import type { Dispatch, SetStateAction } from 'react';
import React from 'react';
import { ScrollView, View } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import { DEFAULT_ANSWER_TAP_ACTIONS, DEFAULT_QUESTION_TAP_ACTIONS } from '../../lib/reviewerTouchControls';
import { normalizeStudyNotificationThreshold } from '../../lib/studyNotificationPolicy';
import type { AppSettings, ReviewGestureAction } from '../../lib/types';
import { Text } from '../AppText';
import { Button } from '../ui/Button';
import { Card, Divider, SectionLabel } from '../ui/Card';
import { AppDialog } from '../ui/Dialog';
import { Notice } from '../ui/Feedback';
import { ListRow } from '../ui/Rows';
import type { GesturePickerTarget } from './settingsRows';
import { type SwipeDirection, SwipeDirectionIcon } from './settingsRows';
import type { SettingsStyles } from './settingsStyles';
import type { SettingsLabels } from './useSettingsLabels';
import type { StudyNotificationSetting } from './useStudyNotificationSetting';

interface SettingsDialogsProps {
    labels: SettingsLabels;
    reminder: StudyNotificationSetting;
    controlsHelpVisible: boolean;
    setControlsHelpVisible: Dispatch<SetStateAction<boolean>>;
    l: (turkish: string, english: string) => string;
    styles: SettingsStyles;
    settings: AppSettings;
    colors: ColorScheme;
    gesturePickerTarget: GesturePickerTarget | null;
    setGesturePickerTarget: Dispatch<SetStateAction<GesturePickerTarget | null>>;
    updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
    notificationThresholdPickerVisible: boolean;
    setNotificationThresholdPickerVisible: Dispatch<SetStateAction<boolean>>;
}

/**
 * The Settings screen's dialogs: help for the controls, the gesture picker and the reminder picker.
 */
export function SettingsDialogs({
    labels, reminder, controlsHelpVisible, setControlsHelpVisible, l, styles, settings, colors,
    gesturePickerTarget, setGesturePickerTarget, updateSetting, notificationThresholdPickerVisible,
    setNotificationThresholdPickerVisible,
}: SettingsDialogsProps) {
    const { gestureActionLabel, gestureActionOptions, notificationThresholdOptions } = labels;
    const { handleStudyNotificationPolicySelect } = reminder;
    return (
        <>
            {controlsHelpVisible ? (
                <AppDialog
                    visible
                    onClose={() => setControlsHelpVisible(false)}
                    title={l('Dokunma ve kaydırma ayarları', 'Customize taps and swipes')}
                    closeButton
                    closeLabel={l('Yardımı kapat', 'Close help')}
                    actions={<Button label={l('Anladım', 'Got it')} onPress={() => setControlsHelpVisible(false)} />}
                >
                    <ScrollView
                        style={styles.helpScroll}
                        contentContainerStyle={styles.helpContent}
                        showsVerticalScrollIndicator={false}
                    >
                        <SectionLabel>{l('Çalışma kontrolleri', 'Reviewer controls')}</SectionLabel>
                        <Text style={styles.helpIntro}>
                            {l(
                                'Kartın dokuz bölgesi ve dört kaydırma yönü, en sık kullanılan işlemlere bağlanabilmektedir. Bu seçimler yalnızca çalışma ekranında geçerlidir.',
                                'Connect the card’s nine tap zones and four swipe directions to the actions you use most. Your choices apply only while studying.',
                            )}
                        </Text>

                        <Notice title={l('9 noktalı dokunma', '9-point touch')}>
                            {l(
                                'Soru tarafında varsayılan olarak her bölge cevabı göstermektedir. Cevap tarafında ise sol sütun Tekrar, sağ sütun İyi yanıtını vermekte, orta sütun kapalı bulunmaktadır. Bağlantılar, form alanları ve ses denetimleri kendi dokunmalarını almaya devam etmektedir.',
                                'On the question side, every zone shows the answer by default. On the answer side, the left column answers Again, the center column is off, and the right column answers Good. Links, form fields, and audio controls continue to receive their own taps.',
                            )}
                        </Notice>

                        <View style={styles.helpStatus}>
                            <View style={[styles.helpStatusDot, (settings.gesturesEnabled || settings.ninePointTouchEnabled !== false) && styles.helpStatusDotOn]} />
                            <Text style={styles.helpStatusText}>
                                {l(
                                    `9 noktalı dokunma ${settings.ninePointTouchEnabled !== false ? 'açık' : 'kapalı'} · Kaydırma ${settings.gesturesEnabled ? 'açık' : 'kapalı'}`,
                                    `9-point touch ${settings.ninePointTouchEnabled !== false ? 'on' : 'off'} · Swipes ${settings.gesturesEnabled ? 'on' : 'off'}`,
                                )}
                            </Text>
                        </View>

                        <Text style={styles.helpSectionTitle} accessibilityRole="header">{l('Geçerli kaydırma yönleri', 'Your current directions')}</Text>
                        <Card divided>
                            {([
                                ['left', l('Sola kaydırma', 'Swipe left'), settings.swipeLeftAction ?? 'tools'],
                                ['right', l('Sağa kaydırma', 'Swipe right'), settings.swipeRightAction ?? 'decks'],
                                ['up', l('Yukarı kaydırma', 'Swipe up'), settings.swipeUpAction ?? 'off'],
                                ['down', l('Aşağı kaydırma', 'Swipe down'), settings.swipeDownAction ?? 'off'],
                            ] as Array<[SwipeDirection, string, ReviewGestureAction]>).map(([direction, label, action]) => (
                                <ListRow
                                    key={label}
                                    icon={<SwipeDirectionIcon direction={direction} color={colors.accent} />}
                                    title={label}
                                    summary={<Text style={styles.actionValue}>{gestureActionLabel(action)}</Text>}
                                />
                            ))}
                        </Card>

                        <Notice title={l('Yanıt hareketleri nasıl çalışır?', 'How do answer gestures work?')}>
                            {l(
                                'Kartın sorusu açıkken bir yanıt eylemi önce cevabı göstermektedir. Cevap açıkken aynı dokunma veya kaydırma, seçilen Tekrar, Zor, İyi ya da Kolay yanıtını uygulamaktadır. Bu sayede görülmemiş bir cevap yanlışlıkla puanlanmamaktadır.',
                                'When the question is showing, an answer action reveals it first. Once the answer is visible, the same tap or swipe applies your selected Again, Hard, Good, or Easy rating. This prevents an unseen answer from being graded accidentally.',
                            )}
                        </Notice>

                        <Notice title={l('Hassasiyet ayarı', 'Sensitivity')}>
                            {l(
                                `Hassasiyet şu anda %${settings.swipeSensitivity ?? 100} olarak ayarlıdır. Yüksek değer kısa hareketleri daha kolay algılamakta, düşük değer ise daha uzun ve belirgin bir kaydırma gerektirmektedir. Varsayılan değer %100’dür.`,
                                `Your current value is ${settings.swipeSensitivity ?? 100}%. A higher value recognizes shorter movements; a lower value requires a longer, more deliberate swipe. The default is 100%.`,
                            )}
                        </Notice>

                        <Notice title={l('Hazır düzenler', 'Presets')}>
                            <View style={styles.helpBulletRow}>
                                <Text style={styles.helpBullet}>•</Text>
                                <Text style={styles.helpBulletText}><Text style={styles.helpStrong}>{l('iPhone için dengeli:', 'Balanced for iPhone:')}</Text> {l('Sola kaydırma Araçlar’ı açmakta, sağa kaydırma Desteler’e dönmektedir; dikey hareketler kapalıdır.', 'left opens Tools, right returns to Decks; vertical gestures are off.')}</Text>
                            </View>
                            <View style={styles.helpBulletRow}>
                                <Text style={styles.helpBullet}>•</Text>
                                <Text style={styles.helpBulletText}><Text style={styles.helpStrong}>{l('Hızlı yanıt:', 'Fast answers:')}</Text> {l('Sola kaydırma Tekrar, sağa kaydırma İyi, yukarı kaydırma Kolay, aşağı kaydırma Zor yanıtını vermektedir.', 'left Again, right Good, up Easy and down Hard.')}</Text>
                            </View>
                        </Notice>

                        <Notice title={l('Güvenli kullanım', 'Safe operation')}>
                            {l(
                                'Kaydırma kapatıldığında kart üzerindeki hareketler normal gezinmeye bırakılmaktadır. Yanıt düğmelerinin gizlenebilmesi için 9 noktalı dokunmanın veya kaydırmanın açık olması ve en az bir bölgeye ya da yöne yanıt eylemi atanmış olması gerekmektedir.',
                                'When swipes are off, card movements are left to normal navigation. Before hiding answer buttons, keep 9-point touch or swipes enabled with at least one zone or direction set to an answer.',
                            )}
                        </Notice>
                    </ScrollView>
                </AppDialog>
            ) : null}
            {gesturePickerTarget !== null ? (
                <AppDialog
                    visible
                    onClose={() => setGesturePickerTarget(null)}
                    title={gesturePickerTarget.kind === 'tap'
                        ? l('Dokunma eylemi', 'Tap action')
                        : l('Kaydırma eylemi', 'Swipe action')}
                    closeButton
                    closeLabel={l('Eylem seçiciyi kapat', 'Close action picker')}
                >
                    <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                        {gestureActionOptions.map((option, index) => {
                            let selected = false;
                            if (gesturePickerTarget.kind === 'swipe') {
                                selected = (settings[gesturePickerTarget.field] ?? 'off') === option.value;
                            } else {
                                const actions = gesturePickerTarget.side === 'question'
                                    ? settings.questionTapActions ?? DEFAULT_QUESTION_TAP_ACTIONS
                                    : settings.answerTapActions ?? DEFAULT_ANSWER_TAP_ACTIONS;
                                selected = actions[gesturePickerTarget.zone] === option.value;
                            }
                            return (
                                <React.Fragment key={option.value}>
                                    {index > 0 ? <Divider /> : null}
                                    <ListRow
                                        title={option.label}
                                        selected={selected}
                                        style={styles.dialogRow}
                                        onPress={() => {
                                            if (gesturePickerTarget.kind === 'swipe') {
                                                updateSetting(gesturePickerTarget.field, option.value);
                                            } else {
                                                const field = gesturePickerTarget.side === 'question'
                                                    ? 'questionTapActions'
                                                    : 'answerTapActions';
                                                const fallback = gesturePickerTarget.side === 'question'
                                                    ? DEFAULT_QUESTION_TAP_ACTIONS
                                                    : DEFAULT_ANSWER_TAP_ACTIONS;
                                                updateSetting(field, {
                                                    ...(settings[field] ?? fallback),
                                                    [gesturePickerTarget.zone]: option.value,
                                                });
                                            }
                                            setGesturePickerTarget(null);
                                        }}
                                    />
                                </React.Fragment>
                            );
                        })}
                    </ScrollView>
                </AppDialog>
            ) : null}
            {notificationThresholdPickerVisible ? (
                <AppDialog
                    visible
                    onClose={() => setNotificationThresholdPickerVisible(false)}
                    title={l('Şu durumda bildir', 'Notify when')}
                    closeButton
                    closeLabel={l('Bildirim koşulu seçicisini kapat', 'Close notification condition picker')}
                >
                    <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                        {notificationThresholdOptions.map((option, index) => {
                            const selected = option.value === null
                                ? !settings.studyNotificationsEnabled
                                : settings.studyNotificationsEnabled
                                    && normalizeStudyNotificationThreshold(settings.studyNotificationThreshold) === option.value;
                            return (
                                <React.Fragment key={option.value ?? 'never'}>
                                    {index > 0 ? <Divider /> : null}
                                    <ListRow
                                        title={option.label}
                                        selected={Boolean(selected)}
                                        style={styles.dialogRow}
                                        onPress={() => { void handleStudyNotificationPolicySelect(option.value); }}
                                    />
                                </React.Fragment>
                            );
                        })}
                    </ScrollView>
                </AppDialog>
            ) : null}
        </>
    );
}

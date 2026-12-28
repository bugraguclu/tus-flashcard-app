import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { Pressable, TouchableOpacity, View } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import {
    canGradeRevealedCard,
    DEFAULT_ANSWER_TAP_ACTIONS,
    DEFAULT_QUESTION_TAP_ACTIONS,
    matchingSwipePreset,
    REVIEW_TAP_ZONES,
    SWIPE_PRESETS,
    type SwipePresetId,
} from '../../lib/reviewerTouchControls';
import type { KeyBindings } from '../../lib/types';
import type { AppSettings, ReviewGestureAction, ReviewTapZone } from '../../lib/types';
import { Text } from '../AppText';
import GearGlyph from '../GearGlyph';
import { Button, HelpButton } from '../ui/Button';
import { SegmentedControl } from '../ui/Choice';
import { Notice } from '../ui/Feedback';
import { ListRow } from '../ui/Rows';
import KeyboardSettingsSection from './KeyboardSettingsSection';
import { SettingAnchor, SettingsCard, SettingSwitchRow } from './SettingAnchor';
import type { TapSide } from './settingsRows';
import type { GesturePickerTarget } from './settingsRows';
import {
    CUSTOM_SWIPE_LAYOUT,
    type GestureSettingKey,
    type SwipeDirection,
    SwipeDirectionIcon,
    SwipeSensitivitySlider,
} from './settingsRows';
import type { SettingsStyles } from './settingsStyles';
import type { SettingsLabels } from './useSettingsLabels';

interface ControlsSettingsInput {
    labels: SettingsLabels;
    settings: AppSettings;
    updateSettings: (patch: Partial<AppSettings>) => void;
    l: (turkish: string, english: string) => string;
    setControlsHelpVisible: Dispatch<SetStateAction<boolean>>;
    styles: SettingsStyles;
    tapSide: TapSide;
    setTapSide: Dispatch<SetStateAction<TapSide>>;
    setGesturePickerTarget: Dispatch<SetStateAction<GesturePickerTarget | null>>;
    colors: ColorScheme;
    updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
    handleKeyBindingsChange: (bindings: KeyBindings) => void;
}

/**
 * The Controls page: tap zones, swipes, their sensitivity and the keyboard.
 */
export function useControlsSettings({
    labels, settings, updateSettings, l, setControlsHelpVisible, styles, tapSide, setTapSide,
    setGesturePickerTarget, colors, updateSetting, handleKeyBindingsChange,
}: ControlsSettingsInput) {
    const { gestureActionLabel } = labels;

    const activeSwipePreset = matchingSwipePreset(settings);
    const tapZonesChanged = REVIEW_TAP_ZONES.some((zone) => (
        (settings.questionTapActions ?? DEFAULT_QUESTION_TAP_ACTIONS)[zone] !== DEFAULT_QUESTION_TAP_ACTIONS[zone]
        || (settings.answerTapActions ?? DEFAULT_ANSWER_TAP_ACTIONS)[zone] !== DEFAULT_ANSWER_TAP_ACTIONS[zone]
    ));
    const gradingIsStranded = !canGradeRevealedCard(settings);
    // Turning a control off must never leave a revealed card with nothing that can grade it.
    const updateSettingsKeepingGrading = useCallback((patch: Partial<AppSettings>) => {
        updateSettings(canGradeRevealedCard({ ...settings, ...patch }) ? patch : { ...patch, showAnswerButtons: true });
    }, [settings, updateSettings]);

    const renderControls = useCallback(() => (
        <>
            <SettingsCard
                divided
                title={l('Dokunma ve kaydırma', 'Taps and swipes')}
                description={l(
                    'Kart yüzeyindeki dokuz bölgeye ve dört kaydırma yönüne ayrı eylemler ata.',
                    'Assign separate actions to the nine card zones and four swipe directions.',
                )}
                accessory={(
                    <HelpButton
                        accessibilityLabel={l('Çalışma kontrolleri yardımını aç', 'Open reviewer controls help')}
                        onPress={() => setControlsHelpVisible(true)}
                    />
                )}
            >
                <SettingSwitchRow
                    title={l('9 noktalı dokunma', '9-point touch')}
                    summary={l('Kart yüzeyini 3×3 bölgeye ayırır; soru ve yanıt tarafları ayrı ayrı ayarlanır.', 'Divides the card surface into a 3×3 grid; question and answer sides are configured separately.')}
                    value={settings.ninePointTouchEnabled !== false}
                    onValueChange={(value) => updateSettingsKeepingGrading({ ninePointTouchEnabled: value })}
                />
                {settings.ninePointTouchEnabled !== false ? (
                    <View style={styles.block}>
                        <Text style={styles.label}>{l('Kart tarafı', 'Card side')}</Text>
                        <SegmentedControl
                            fill
                            accessibilityLabel={l('Kart tarafı', 'Card side')}
                            value={tapSide}
                            options={[
                                { value: 'question', label: l('Soru', 'Question') },
                                { value: 'answer', label: l('Yanıt', 'Answer') },
                            ]}
                            onChange={setTapSide}
                        />
                        <View style={styles.tapGrid}>
                            {REVIEW_TAP_ZONES.map((zone) => {
                                const labels: Record<ReviewTapZone, string> = {
                                    topLeft: l('Sol üst', 'Top left'),
                                    topCenter: l('Üst', 'Top center'),
                                    topRight: l('Sağ üst', 'Top right'),
                                    middleLeft: l('Sol', 'Middle left'),
                                    middleCenter: l('Orta', 'Center'),
                                    middleRight: l('Sağ', 'Middle right'),
                                    bottomLeft: l('Sol alt', 'Bottom left'),
                                    bottomCenter: l('Alt', 'Bottom center'),
                                    bottomRight: l('Sağ alt', 'Bottom right'),
                                };
                                const actions = tapSide === 'question'
                                    ? settings.questionTapActions ?? DEFAULT_QUESTION_TAP_ACTIONS
                                    : settings.answerTapActions ?? DEFAULT_ANSWER_TAP_ACTIONS;
                                return (
                                    <TouchableOpacity
                                        activeOpacity={PRESS_OPACITY.plain}
                                        key={`${tapSide}-${zone}`}
                                        style={styles.tapGridCell}
                                        onPress={() => setGesturePickerTarget({ kind: 'tap', side: tapSide, zone })}
                                        accessibilityRole="button"
                                        accessibilityLabel={`${labels[zone]}: ${gestureActionLabel(actions[zone])}`}
                                    >
                                        <Text style={styles.tapGridZone}>{labels[zone]}</Text>
                                        <Text style={[styles.tapGridAction, actions[zone] === 'off' && styles.actionOff]} numberOfLines={4} maxFontSizeMultiplier={1.15}>{gestureActionLabel(actions[zone])}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        {tapZonesChanged ? (
                            <Button
                                variant="secondary"
                                label={l('Bölgeleri sıfırla', 'Reset zones')}
                                accessibilityHint={l('Soru ve yanıt taraflarını varsayılan eylemlere döndürür', 'Returns the question and answer sides to their default actions')}
                                onPress={() => updateSettingsKeepingGrading({
                                    questionTapActions: { ...DEFAULT_QUESTION_TAP_ACTIONS },
                                    answerTapActions: { ...DEFAULT_ANSWER_TAP_ACTIONS },
                                })}
                            />
                        ) : null}
                    </View>
                ) : null}
                <SettingSwitchRow
                    title={l('Kaydırma hareketlerini etkinleştir', 'Enable swipe gestures')}
                    also={settings.gesturesEnabled ? [] : [l('Hazır düzenler', 'Presets'), l('Kaydırma hassasiyeti', 'Swipe sensitivity')]}
                    summary={l('Kapalıyken çalışma ekranı tüm kaydırmaları normal kart gezinmesine bırakır.', 'When off, the reviewer leaves every swipe to normal card navigation.')}
                    value={Boolean(settings.gesturesEnabled)}
                    onValueChange={(value) => updateSettingsKeepingGrading({ gesturesEnabled: value })}
                />
                {/* An array, not a fragment, so the card draws a hairline between its rows. */}
                {settings.gesturesEnabled ? [
                    <SettingAnchor key="presets" names={[l('Hazır düzenler', 'Presets')]}>
                        <View style={styles.block}>
                            <View style={styles.blockCopy}>
                                <Text style={styles.label}>{l('Hazır düzenler', 'Presets')}</Text>
                                <Text style={styles.summary}>{l('Bir düzen seç, ardından yönleri tek tek değiştirebilirsin.', 'Choose a preset, then fine-tune each direction.')}</Text>
                            </View>
                            <SegmentedControl<SwipePresetId | typeof CUSTOM_SWIPE_LAYOUT>
                                fill
                                accessibilityLabel={l('Hazır düzenler', 'Presets')}
                                value={activeSwipePreset ?? CUSTOM_SWIPE_LAYOUT}
                                options={[
                                    { value: 'balanced', label: l('iPhone için dengeli', 'Balanced for iPhone') },
                                    { value: 'fastAnswers', label: l('Hızlı yanıt', 'Fast answers') },
                                ]}
                                onChange={(preset) => {
                                    if (preset !== CUSTOM_SWIPE_LAYOUT) updateSettingsKeepingGrading(SWIPE_PRESETS[preset]);
                                }}
                            />
                            {activeSwipePreset === null ? (
                                <Text style={styles.summary}>{l('Özel düzen kullanılıyor.', 'Using a custom layout.')}</Text>
                            ) : null}
                        </View>
                    </SettingAnchor>,
                    ...([
                        ['swipeLeftAction', 'left', l('Sola kaydırma', 'Swipe left'), settings.swipeLeftAction ?? 'tools'],
                        ['swipeRightAction', 'right', l('Sağa kaydırma', 'Swipe right'), settings.swipeRightAction ?? 'decks'],
                        ['swipeUpAction', 'up', l('Yukarı kaydırma', 'Swipe up'), settings.swipeUpAction ?? 'off'],
                        ['swipeDownAction', 'down', l('Aşağı kaydırma', 'Swipe down'), settings.swipeDownAction ?? 'off'],
                    ] as Array<[GestureSettingKey, SwipeDirection, string, ReviewGestureAction]>).map(([field, direction, label, action]) => (
                        <ListRow
                            key={field}
                            icon={<SwipeDirectionIcon direction={direction} color={colors.accent} />}
                            title={label}
                            summary={<Text style={[styles.actionValue, action === 'off' && styles.actionOff]}>{gestureActionLabel(action)}</Text>}
                            onPress={() => setGesturePickerTarget({ kind: 'swipe', field })}
                            accessibilityLabel={`${label}: ${gestureActionLabel(action)}`}
                        />
                    )),
                    <SwipeSensitivitySlider
                        key="sensitivity"
                        label={l('Kaydırma hassasiyeti', 'Swipe sensitivity')}
                        summary={l('Yüksek değer daha kısa hareketleri, düşük değer daha uzun ve belirgin hareketleri algılar.', 'A higher value detects shorter movements; a lower value requires a longer, deliberate swipe.')}
                        value={settings.swipeSensitivity ?? 100}
                        onChange={(value) => updateSetting('swipeSensitivity', value)}
                        styles={styles}
                    />,
                ] : null}
                {gradingIsStranded ? (
                    <View style={styles.block} accessibilityRole="alert">
                        <Notice
                            tone="warning"
                            title={l('Kartları yanıtlamanın bir yolu kalmadı', 'No way left to answer cards')}
                            action={(
                                <Button
                                    size="compact"
                                    label={l('Yanıt düğmelerini geri aç', 'Show the answer buttons again')}
                                    onPress={() => updateSetting('showAnswerButtons', true)}
                                />
                            )}
                        >
                            {l(
                                'Yanıt düğmeleri gizli ve etkin hiçbir dokunma bölgesi veya kaydırma yönü Tekrar, Zor, İyi ya da Kolay uygulamıyor. Bir bölgeye veya yöne bir yanıt eylemi ata ya da yanıt düğmelerini geri aç.',
                                'The answer buttons are hidden and no enabled tap zone or swipe direction answers Again, Hard, Good, or Easy. Assign an answer action to a zone or direction, or bring the answer buttons back.',
                            )}
                        </Notice>
                    </View>
                ) : null}
            </SettingsCard>
            <SettingsCard divided title={l('Ekran kontrolü', 'On-screen control')}>
                <SettingSwitchRow
                    title={l('Yüzen Araçlar düğmesini göster', 'Show the floating Tools button')}
                    also={settings.showToolsOverlayButton ? [] : [l('Düğme konumu', 'Button position')]}
                    summary={l('Araç menüsüne tek elle erişmek için çalışma ekranında sabit bir düğme gösterir.', 'Shows a fixed reviewer button for one-handed access to the Tools menu.')}
                    value={Boolean(settings.showToolsOverlayButton)}
                    onValueChange={(value) => updateSetting('showToolsOverlayButton', value)}
                />
                {settings.showToolsOverlayButton ? (
                    <SettingAnchor names={[l('Düğme konumu', 'Button position')]} highlight={false}>
                        <View style={styles.block}>
                            <View style={styles.blockCopy}>
                                <Text style={styles.label}>{l('Düğme konumu', 'Button position')}</Text>
                                <Text style={styles.summary}>
                                    {l('Tek elle çalışma sırasında başparmağınla en rahat ulaşabileceğin tarafı belirle.', 'Select the side easiest to reach with your thumb during one-handed review.')}
                                </Text>
                            </View>

                            <SegmentedControl
                                fill
                                accessibilityLabel={l('Düğme konumu', 'Button position')}
                                value={settings.toolsOverlayPosition ?? 'right'}
                                onChange={(position) => updateSetting('toolsOverlayPosition', position)}
                                options={[
                                    { value: 'left', label: l('Sol taraf', 'Left side') },
                                    { value: 'right', label: l('Sağ taraf', 'Right side') },
                                ]}
                            />

                            <View style={styles.overlayPreviewWrap}>
                                <Pressable
                                    style={styles.overlayPreviewMock}
                                    onPress={() => updateSetting('toolsOverlayPosition', settings.toolsOverlayPosition === 'left' ? 'right' : 'left')}
                                    accessibilityRole="button"
                                    accessibilityLabel={l('Düğme konumunu değiştir', 'Toggle button position')}
                                >
                                    <View style={styles.overlayPreviewTopBar}>
                                        <View style={styles.overlayPreviewDot} />
                                        <View style={styles.overlayPreviewHeaderLine} />
                                        <View style={styles.overlayPreviewDot} />
                                    </View>
                                    <View style={styles.overlayPreviewCard}>
                                        <View style={[styles.overlayPreviewTextLine, { width: '70%' }]} />
                                        <View style={[styles.overlayPreviewTextLine, { width: '85%' }]} />
                                        <View style={[styles.overlayPreviewTextLine, { width: '50%' }]} />
                                    </View>
                                    <View style={styles.overlayPreviewBottomBar}>
                                        <View style={styles.overlayPreviewMiniBtn} />
                                        <View style={styles.overlayPreviewMiniBtn} />
                                        <View style={styles.overlayPreviewMiniBtn} />
                                    </View>
                                    <View
                                        style={[
                                            styles.overlayPreviewFloatingBtn,
                                            settings.toolsOverlayPosition === 'left'
                                                ? styles.overlayPreviewFloatingBtnLeft
                                                : styles.overlayPreviewFloatingBtnRight,
                                        ]}
                                    >
                                        <GearGlyph color={colors.onAccent} size={16} />
                                    </View>
                                </Pressable>
                                <Text style={styles.overlayPreviewCaption}>
                                    {settings.toolsOverlayPosition === 'left'
                                        ? l('Düğme ekranın sol alt tarafında görünecektir.', 'Button will appear on the bottom-left of the screen.')
                                        : l('Düğme ekranın sağ alt tarafında görünecektir.', 'Button will appear on the bottom-right of the screen.')}
                                </Text>
                            </View>
                        </View>
                    </SettingAnchor>
                ) : null}
            </SettingsCard>
            <KeyboardSettingsSection bindings={settings.keyBindings} onChange={handleKeyBindingsChange} />
        </>
    ), [activeSwipePreset, colors, gestureActionLabel, gradingIsStranded, handleKeyBindingsChange, l, settings, setControlsHelpVisible, setGesturePickerTarget, setTapSide, styles, tapSide, tapZonesChanged, updateSetting, updateSettingsKeepingGrading]);

    return {
        renderControls,
    };
}

export type ControlsSettings = ReturnType<typeof useControlsSettings>;

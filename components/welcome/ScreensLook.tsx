import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { OnboardingLayout, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import {
    CARD_TEXT_BASE,
    CARD_ZOOM_MAX,
    CARD_ZOOM_MIN,
    CARD_ZOOM_STEP,
    onboardingCardZoom,
} from '../../lib/onboarding';
import { AccentColorSetting } from '../settings/AccentColorSetting';
import ScoreSlider from './ScoreSlider';
import { DataCard, Head, PrimaryButton, ScreenFrame, Spacer, obText } from './parts';
import type { ScreenProps } from './screenProps';

/**
 * 12 · The accent colour: Settings › General's own control, so the nine ready colours and the
 * learner's own (the plus opens the colour field) are the same here and there. A tap is saved at
 * once, a drag in the colour field recolours as it moves, and the flow's green follows it; the sample card shows the colour where it will be used.
 */
export function AccentScreen({ answers, set, next, back, progress, onAccent, onAccentPreview }: ScreenProps & {
    onAccent: (accent: string) => void;
    /** The colour under the finger in the colour field: shown at once, saved on release. */
    onAccentPreview: (accent: string) => void;
}) {
    const palette = useOnboardingPalette();
    const colors = useThemeColors();
    const { l } = useI18n();
    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} />}>
            <Head
                label={l('Vurgu rengi', 'Accent colour')}
                title={l('Tek bir renk seç.', 'Pick one colour.')}
                note={l('Düğmeler, seçili sekme ve bağlantılar bu renge döner.', 'Buttons, the chosen tab and links take this colour.')}
                pose="point"
            />
            <View style={styles.swatches}>
                <AccentColorSetting
                    value={answers.accentColor}
                    onChange={(accent) => {
                        set({ accentColor: accent });
                        onAccent(accent);
                    }}
                    onPreview={(accent) => {
                        set({ accentColor: accent });
                        onAccentPreview(accent);
                    }}
                />
            </View>
            {/* A picture of a study card, not a control: nothing in it can be pressed. */}
            <DataCard style={styles.sample}>
                <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
                    <View style={styles.sampleHead}>
                        <Text style={[styles.sampleCourse, { color: palette.secondary }]}>{l('Farmakoloji', 'Pharmacology')}</Text>
                        <Text style={[styles.sampleCounts, { color: palette.muted }]}>
                            <Text style={{ color: colors.chartNew }}>12</Text>{' + '}
                            <Text style={{ color: colors.chartRelearn }}>0</Text>{' + '}
                            <Text style={{ color: colors.chartGood }}>34</Text>
                        </Text>
                    </View>
                    <Text style={[styles.sampleQuestion, { color: palette.ink }]}>
                        {l('Parasetamol zehirlenmesinin antidotu nedir?', 'What is the antidote for paracetamol poisoning?')}
                    </Text>
                    <View style={[styles.sampleButton, { backgroundColor: palette.button }]}>
                        <Text style={[styles.sampleButtonLabel, { color: palette.onGreen }]}>{l('Cevabı göster', 'Show answer')}</Text>
                    </View>
                </View>
            </DataCard>
            <Text style={[obText.helpCentered, styles.help, { color: palette.secondary }]}>
                {l(
                    'Kendi rengin için son kutuya dokun. Sonra Ayarlar › Genel’den değiştirebilirsin.',
                    'Tap the last circle for a colour of your own. You can change it later in Settings › General.',
                )}
            </Text>
            <Spacer />
        </ScreenFrame>
    );
}

/**
 * 13 · Card text size: the percent Settings › Card zoom holds, shown on a sample card at the size
 * the study screen will draw it. Nothing is written unless the slider is moved.
 */
export function CardTextScreen({ answers, set, next, back, progress, cardZoomPercent }: ScreenProps & { cardZoomPercent: number | undefined }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const zoom = answers.cardZoom ?? onboardingCardZoom(cardZoomPercent);
    const size = Math.round((CARD_TEXT_BASE * zoom) / 10) / 10;
    return (
        <ScreenFrame onBack={back} progress={progress} footer={<PrimaryButton label={l('Devam', 'Continue')} onPress={next} />}>
            <Head
                label={l('Kart yazısı', 'Card text')}
                title={l('Rahat okuduğun boyut.', 'A size you read easily.')}
                note={l('Çalışma ekranındaki kartlar bu boyutta açılır.', 'Cards on the study screen open at this size.')}
                pose="card"
            />
            <DataCard style={styles.textCard}>
                <View style={styles.sampleHead}>
                    <Text style={[styles.sampleCourse, { color: palette.secondary }]}>{l('Patoloji', 'Pathology')}</Text>
                    <Text style={[styles.zoomValue, { color: palette.secondary }]}>{`%${zoom}`}</Text>
                </View>
                {/* Card text does not follow the app or system text size, so neither does its sample. */}
                <View style={styles.textBody}>
                    <Text allowFontScaling={false} style={[styles.textQuestion, { color: palette.ink, fontSize: size, lineHeight: Math.round(size * 1.35) }]}>
                        {l('Reed-Sternberg hücresi hangi hastalık için tipiktir?', 'Which disease is the Reed-Sternberg cell typical of?')}
                    </Text>
                    <View style={[styles.textRule, { backgroundColor: palette.divider }]} />
                    <Text allowFontScaling={false} style={[styles.textAnswer, { color: palette.green, fontSize: size, lineHeight: Math.round(size * 1.35) }]}>
                        {l('Hodgkin lenfoma', 'Hodgkin lymphoma')}
                    </Text>
                </View>
            </DataCard>
            <View style={styles.sliderRow}>
                <Text allowFontScaling={false} accessible={false} style={[styles.glyphSmall, { color: palette.ink }]}>A</Text>
                <View style={styles.slider}>
                    <ScoreSlider
                        value={zoom}
                        min={CARD_ZOOM_MIN}
                        max={CARD_ZOOM_MAX}
                        step={CARD_ZOOM_STEP}
                        onChange={(value) => { if (value !== zoom) set({ cardZoom: value }); }}
                        label={l('Kart yazısı boyutu', 'Card text size')}
                    />
                </View>
                <Text allowFontScaling={false} accessible={false} style={[styles.glyphLarge, { color: palette.ink }]}>A</Text>
            </View>
            <Text style={[obText.helpCentered, styles.help, { color: palette.secondary }]}>
                {l(
                    'Sonra Ayarlar’daki “Kart yakınlaştırma” ile değiştirebilirsin.',
                    'You can change it later with “Card zoom” in Settings.',
                )}
            </Text>
            <Spacer />
        </ScreenFrame>
    );
}

const styles = StyleSheet.create({
    swatches: { marginTop: 14 },
    sample: { marginTop: 16, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
    sampleHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
    sampleCourse: { fontSize: 13.5, lineHeight: 18, fontWeight: '700' },
    sampleCounts: { fontSize: 13, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
    sampleQuestion: { marginTop: 18, marginBottom: 18, fontSize: 19, lineHeight: 25, fontWeight: '600', letterSpacing: -0.2, textAlign: 'center' },
    sampleButton: { minHeight: 44, borderRadius: OnboardingLayout.radius, alignItems: 'center', justifyContent: 'center' },
    sampleButtonLabel: { fontSize: 16, lineHeight: 20, fontWeight: '700' },
    help: { marginTop: 12 },

    textCard: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
    zoomValue: { fontSize: 13, lineHeight: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
    // Tall enough for the largest step, so the slider under it never moves while it is dragged.
    textBody: { minHeight: 232, justifyContent: 'center' },
    textQuestion: { fontWeight: '600', letterSpacing: -0.2, textAlign: 'center' },
    textRule: { height: OnboardingLayout.border, marginVertical: 16, marginHorizontal: 8 },
    textAnswer: { fontWeight: '700', letterSpacing: -0.2, textAlign: 'center' },
    sliderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, marginHorizontal: 2 },
    slider: { flex: 1 },
    glyphSmall: { width: 16, fontSize: 14, lineHeight: 18, fontWeight: '700', textAlign: 'center' },
    glyphLarge: { width: 24, fontSize: 24, lineHeight: 28, fontWeight: '700', textAlign: 'center' },
});

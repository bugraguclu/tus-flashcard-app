import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TextScaleProvider } from '../AppText';
import FlagGlyph from '../FlagGlyph';
import GearGlyph from '../GearGlyph';
import { DeckGlyph, PhotoGlyph, PlayCircleGlyph } from '../UiGlyphs';
import { SectionLabel } from '../ui/Card';
import { BackIcon, ChevronDownIcon, MoreIcon, UndoIcon } from '../ui/icons';
import { Radius } from '../ui/tokens';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { normalizeReviewerToolbarPosition, visibleReviewerGrades } from '../../lib/reviewerPresentation';
import { canGradeRevealedCard } from '../../lib/reviewerTouchControls';
import type { AppSettings, Grade } from '../../lib/types';

/** Everything is drawn at this share of its size in the study screen. */
const SCALE = 0.62;
const PREVIEW_HEIGHT = 208;
/** Room for the picture above the answer, also with the largest answer buttons in one row. */
const PREVIEW_HEIGHT_WITH_IMAGE = 228;

/**
 * The study screen in small, drawn from the Settings draft: what a switch or a stepper changes is
 * seen here before it is saved. It follows the reviewer's own rules (which bar shows, where the
 * counts sit, when the grades come back) but is a picture, so nothing in it can be pressed.
 */
export function StudyScreenPreview({ settings, showImage = false }: {
    settings: AppSettings;
    /** Puts a picture on the sample card, for the page that sets the picture size. */
    showImage?: boolean;
}) {
    const { l, t } = useI18n();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);

    const redesigned = Boolean(settings.newStudyScreenEnabled);
    const barShown = settings.showStudyTopBar !== false;
    const barAtBottom = redesigned && normalizeReviewerToolbarPosition(settings.reviewerToolbarPosition) === 'bottom';
    const gradesShown = settings.showAnswerButtons !== false || !canGradeRevealedCard(settings);
    const answerScale = (settings.answerButtonScalePercent ?? 100) / 100;
    const cardZoom = (settings.cardZoomPercent ?? 100) / 100;
    const imageSize = 36 * cardZoom * ((settings.imageZoomPercent ?? 100) / 100);
    const plain = settings.studyFrameStyle === 'plain';

    const counts = settings.showRemainingCount ? (
        <View style={styles.counts}>
            <Text style={[styles.count, { color: colors.badgeNew }]}>12</Text>
            {redesigned ? null : <Text style={styles.countPlus}>+</Text>}
            <Text style={[styles.count, { color: colors.badgeLearn }]}>3</Text>
            {redesigned ? null : <Text style={styles.countPlus}>+</Text>}
            <Text style={[styles.count, styles.countCurrent, { color: colors.badgeReview }]}>48</Text>
        </View>
    ) : null;

    const deckName = l('Kardiyoloji', 'Cardiology');
    const bar = barShown ? (
        <View style={[styles.bar, barAtBottom ? styles.barBottom : styles.barTop]}>
            <BackIcon color={colors.textSecondary} size={16} />
            <View style={redesigned ? styles.scopeStacked : styles.scope}>
                {redesigned && settings.showDeckTitle === false ? null : (
                    <Text style={redesigned ? styles.scopeTitleSmall : styles.scopeTitle} numberOfLines={1}>
                        {settings.showDeckTitle === false ? l('Deste seç', 'Select deck') : deckName}
                    </Text>
                )}
                {redesigned ? (
                    <View style={styles.counts}>
                        {counts ?? (settings.showDeckTitle === false ? <DeckGlyph color={colors.textMuted} size={14} /> : null)}
                        <ChevronDownIcon color={colors.textMuted} size={11} />
                    </View>
                ) : <ChevronDownIcon color={colors.textMuted} size={11} />}
            </View>
            {settings.showRemainingTime ? <Text style={styles.remaining}>{l('~14 dk', '~14 min')}</Text> : null}
            <View style={styles.actions}>
                <UndoIcon color={colors.textSecondary} size={15} />
                <FlagGlyph color={colors.textSecondary} size={13} filled={false} />
                <GearGlyph color={colors.textSecondary} size={15} />
                <MoreIcon color={colors.textSecondary} size={16} />
            </View>
        </View>
    ) : null;

    const grades: Record<Grade, { label: string; time: string; color: string; background: string }> = {
        1: { label: t('anki.again'), time: l('<1dk', '<1m'), color: colors.btnAgain, background: colors.btnAgainBg },
        2: { label: t('anki.hard'), time: l('<6dk', '<6m'), color: colors.btnHard, background: colors.btnHardBg },
        3: { label: t('anki.good'), time: l('4 gün', '4d'), color: colors.btnGood, background: colors.btnGoodBg },
        4: { label: t('anki.easy'), time: l('9 gün', '9d'), color: colors.btnEasy, background: colors.btnEasyBg },
    };
    const tools = settings.showToolsOverlayButton ? (
        <View style={styles.tools}><GearGlyph color={colors.textSecondary} size={12} /></View>
    ) : null;
    const toolsOnLeft = settings.toolsOverlayPosition === 'left';
    const answerRow = gradesShown ? (
        <View style={styles.gradeRow}>
            {toolsOnLeft ? tools : null}
            <View style={[styles.grades, settings.twoRowAnswerButtons && styles.gradesTwoRows]}>
                {visibleReviewerGrades(Boolean(settings.hideHardAndEasy)).map((grade) => {
                    const { label, time, color, background } = grades[grade];
                    return (
                        <View
                            key={grade}
                            style={[
                                styles.grade,
                                settings.twoRowAnswerButtons && styles.gradeTwoRows,
                                { backgroundColor: background, minHeight: 56 * SCALE * answerScale },
                            ]}
                        >
                            {settings.showNextReviewTimes ? (
                                <Text numberOfLines={1} style={{ color, fontSize: FontSize.sm * SCALE * answerScale }}>{time}</Text>
                            ) : null}
                            <Text numberOfLines={1} style={[styles.gradeLabel, { color, fontSize: 15 * SCALE * answerScale }]}>{label}</Text>
                        </View>
                    );
                })}
            </View>
            {toolsOnLeft ? null : tools}
        </View>
    ) : null;
    const footerCounts = redesigned ? null : counts;

    return (
        <View style={styles.wrap}>
            <SectionLabel>{l('Önizleme', 'Preview')}</SectionLabel>
            <View
                style={[styles.screen, { height: showImage ? PREVIEW_HEIGHT_WITH_IMAGE : PREVIEW_HEIGHT }]}
                accessible
                accessibilityRole="image"
                accessibilityLabel={l('Çalışma ekranının önizlemesi', 'Preview of the study screen')}
                testID="study-screen-preview"
            >
                {/* A picture of the screen: its text keeps its proportions at every app text size. */}
                <TextScaleProvider multiplier={1}>
                    {barAtBottom ? null : bar}
                    <View style={[styles.stage, settings.centerCardContent && styles.stageCentered]}>
                        <View style={plain ? styles.cardPlain : [styles.card, settings.centerCardContent && styles.cardCentered]}>
                            <Text allowFontScaling={false} style={[styles.question, { fontSize: 13 * cardZoom, lineHeight: 18 * cardZoom }]}>
                                {l('Mitral stenozda hangi üfürüm duyulur?', 'Which murmur is heard in mitral stenosis?')}
                            </Text>
                            {showImage ? (
                                <View style={[styles.image, { width: imageSize * 1.5, height: imageSize }]}>
                                    <PhotoGlyph color={colors.textMuted} size={imageSize * 0.5} />
                                </View>
                            ) : null}
                            <View style={styles.answerLine}>
                                <Text allowFontScaling={false} style={[styles.answer, { fontSize: 13 * cardZoom, lineHeight: 18 * cardZoom }]}>
                                    {l('Diyastolik üfürüm', 'A diastolic murmur')}
                                </Text>
                                {settings.showAudioPlayButtons !== false && !showImage
                                    ? <PlayCircleGlyph color={colors.accent} size={16 * cardZoom} />
                                    : null}
                            </View>
                        </View>
                    </View>
                    {barAtBottom ? bar : null}
                    {answerRow || footerCounts ? (
                        <View style={styles.answerBar}>
                            {answerRow}
                            {footerCounts}
                        </View>
                    ) : null}
                </TextScaleProvider>
            </View>
        </View>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        wrap: { width: '100%', maxWidth: 480, alignSelf: 'center', gap: Spacing.xs },
        screen: {
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: Radius.card,
            backgroundColor: colors.bgPrimary,
            pointerEvents: 'none',
        },
        bar: { minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: Spacing.s6, paddingHorizontal: Spacing.sm, borderColor: colors.borderLight },
        barTop: { borderBottomWidth: StyleSheet.hairlineWidth },
        barBottom: { borderTopWidth: StyleSheet.hairlineWidth },
        scope: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 3 },
        scopeStacked: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 1 },
        scopeTitle: { flexShrink: 1, fontSize: FontSize.xs, fontWeight: '600', color: colors.textPrimary },
        scopeTitleSmall: { fontSize: 9, fontWeight: '600', color: colors.textSecondary },
        remaining: { fontSize: 9, color: colors.textMuted },
        actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
        counts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
        count: { fontSize: 9, fontWeight: '600', fontVariant: ['tabular-nums'] },
        countCurrent: { textDecorationLine: 'underline' },
        countPlus: { fontSize: 9, color: colors.textMuted },
        stage: { flex: 1, minHeight: 0, overflow: 'hidden', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
        stageCentered: { justifyContent: 'center' },
        card: {
            paddingHorizontal: Spacing.md,
            paddingVertical: Spacing.sm,
            gap: Spacing.xs,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.reviewerCardBorder,
            borderRadius: Radius.inset,
            backgroundColor: colors.reviewerCard,
        },
        cardCentered: { flexGrow: 1, justifyContent: 'center' },
        cardPlain: { gap: Spacing.xs },
        question: { color: colors.textPrimary, textAlign: 'center' },
        answerLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
        answer: { fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
        image: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', borderRadius: Radius.inset, backgroundColor: colors.bgSecondary },
        answerBar: { gap: Spacing.xs, paddingHorizontal: Spacing.md, paddingVertical: Spacing.s6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
        gradeRow: { flexDirection: 'row', gap: Spacing.s6 },
        grades: { flex: 1, flexDirection: 'row', gap: Spacing.s6 },
        gradesTwoRows: { flexWrap: 'wrap' },
        grade: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.inset },
        gradeTwoRows: { flexBasis: '47%', flexGrow: 1 },
        gradeLabel: { fontWeight: '600' },
        tools: { width: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.inset, backgroundColor: colors.bgSecondary },
    });
}

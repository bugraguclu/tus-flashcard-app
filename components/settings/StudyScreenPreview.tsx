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
/** Fixed, so the steppers below never move away from the finger that is pressing them. */
const PREVIEW_HEIGHT = 208;
const PREVIEW_HEIGHT_WITH_IMAGE = 228;
const BAR_HEIGHT = 34;
const COUNT_LINE = 12;
const CARD_FONT = 12;
const CARD_LINE = 17;
const CARD_IMAGE = 34;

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
    const imageSize = CARD_IMAGE * cardZoom * ((settings.imageZoomPercent ?? 100) / 100);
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
    const shownGrades = visibleReviewerGrades(Boolean(settings.hideHardAndEasy));
    const answerRow = gradesShown ? (
        <View style={styles.gradeRow}>
            {toolsOnLeft ? tools : null}
            <View style={styles.grades}>
                {/* Rows of their own: a wrapping row stayed in one line on iPhone when the switch was turned on. */}
                {(settings.twoRowAnswerButtons && shownGrades.length > 2 ? [shownGrades.slice(0, 2), shownGrades.slice(2)] : [shownGrades]).map((row) => (
                    <View key={row.join()} style={styles.gradesRow}>
                        {row.map((grade) => {
                            const { label, time, color, background } = grades[grade];
                            return (
                                <View key={grade} style={[styles.grade, { backgroundColor: background, minHeight: 56 * SCALE * answerScale }]}>
                                    {settings.showNextReviewTimes ? (
                                        <Text numberOfLines={1} style={{ color, fontSize: FontSize.sm * SCALE * answerScale }}>{time}</Text>
                                    ) : null}
                                    <Text numberOfLines={1} style={[styles.gradeLabel, { color, fontSize: 15 * SCALE * answerScale }]}>{label}</Text>
                                </View>
                            );
                        })}
                    </View>
                ))}
            </View>
            {toolsOnLeft ? null : tools}
        </View>
    ) : null;
    const footerCounts = redesigned ? null : counts;

    // Large answer buttons or a zoomed card need more room than the frame has. The whole picture is
    // then drawn smaller, so its parts keep their proportions and none covers another.
    const height = showImage ? PREVIEW_HEIGHT_WITH_IMAGE : PREVIEW_HEIGHT;
    const gradeRows = settings.twoRowAnswerButtons && shownGrades.length > 2 ? 2 : 1;
    const answerBarHeight = (gradesShown ? gradeRows * 56 * SCALE * answerScale + (gradeRows - 1) * Spacing.s6 : 0)
        + (footerCounts ? COUNT_LINE : 0)
        + (gradesShown && footerCounts ? Spacing.xs : 0)
        + (gradesShown || footerCounts ? 2 * Spacing.s6 + 1 : 0);
    const cardHeight = 2 * CARD_LINE * cardZoom + Spacing.xs + 2
        + (showImage ? imageSize + Spacing.xs : 0)
        + (plain ? 0 : 2 * Spacing.sm);
    const needed = (barShown ? BAR_HEIGHT : 0) + cardHeight + 2 * Spacing.sm + answerBarHeight;
    const innerHeight = height - 2;
    const fit = Math.min(1, innerHeight / needed);

    return (
        <View style={styles.wrap}>
            <SectionLabel>{l('Önizleme', 'Preview')}</SectionLabel>
            <View
                style={[styles.screen, { height }]}
                accessible
                accessibilityRole="image"
                accessibilityLabel={l('Çalışma ekranının önizlemesi', 'Preview of the study screen')}
                testID="study-screen-preview"
            >
                {/* A picture of the screen: its text keeps its proportions at every app text size. */}
                <TextScaleProvider multiplier={1} ignoreSystemSize>
                    <View style={[styles.canvas, { width: `${100 / fit}%`, height: innerHeight / fit, transform: [{ scale: fit }] }]}>
                        {barAtBottom ? null : bar}
                        <View style={[styles.stage, settings.centerCardContent && styles.stageCentered]}>
                            <View style={plain ? styles.cardPlain : [styles.card, settings.centerCardContent && styles.cardCentered]}>
                                <Text allowFontScaling={false} numberOfLines={1} style={[styles.question, { fontSize: CARD_FONT * cardZoom, lineHeight: CARD_LINE * cardZoom }]}>
                                    {l('Mitral stenozda üfürüm?', 'Murmur in mitral stenosis?')}
                                </Text>
                                {showImage ? (
                                    <View style={[styles.image, { width: imageSize * 1.5, height: imageSize }]}>
                                        <PhotoGlyph color={colors.textMuted} size={imageSize * 0.5} />
                                    </View>
                                ) : null}
                                <View style={styles.answerLine}>
                                    <Text allowFontScaling={false} numberOfLines={1} style={[styles.answer, { fontSize: CARD_FONT * cardZoom, lineHeight: CARD_LINE * cardZoom }]}>
                                        {l('Diyastolik üfürüm', 'A diastolic murmur')}
                                    </Text>
                                    {settings.showAudioPlayButtons !== false && !showImage
                                        ? <PlayCircleGlyph color={colors.accent} size={15 * cardZoom} />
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
                    </View>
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
        canvas: { transformOrigin: 'top left' },
        bar: { height: BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: Spacing.s6, paddingHorizontal: Spacing.sm, borderColor: colors.borderLight },
        barTop: { borderBottomWidth: StyleSheet.hairlineWidth },
        barBottom: { borderTopWidth: StyleSheet.hairlineWidth },
        scope: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 3 },
        scopeStacked: { flex: 1, minWidth: 0, alignItems: 'flex-start', gap: 1 },
        scopeTitle: { flexShrink: 1, fontSize: FontSize.xs, fontWeight: '600', color: colors.textPrimary },
        scopeTitleSmall: { fontSize: 9, fontWeight: '600', color: colors.textSecondary },
        remaining: { fontSize: 9, color: colors.textMuted },
        actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
        counts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
        count: { fontSize: 9, lineHeight: COUNT_LINE, fontWeight: '600', fontVariant: ['tabular-nums'] },
        countCurrent: { textDecorationLine: 'underline' },
        countPlus: { fontSize: 9, lineHeight: COUNT_LINE, color: colors.textMuted },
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
        grades: { flex: 1, gap: Spacing.s6 },
        gradesRow: { flexDirection: 'row', gap: Spacing.s6 },
        grade: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.inset },
        gradeLabel: { fontWeight: '600' },
        tools: { width: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: Radius.inset, backgroundColor: colors.bgSecondary },
    });
}

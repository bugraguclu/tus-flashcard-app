import { TouchableOpacity, View } from 'react-native';
import { type ColorScheme, FontSize } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import type { useI18n } from '../../hooks/useI18n';
import { visibleReviewerGrades } from '../../lib/reviewerPresentation';
import { canGradeRevealedCard } from '../../lib/reviewerTouchControls';
import type { AppSettings, Grade } from '../../lib/types';
import { Text } from '../AppText';
import GearGlyph from '../GearGlyph';
import PressableScale from '../PressableScale';
import MultipleChoiceVerdict from './MultipleChoiceVerdict';
import type { ReviewerStyles } from './reviewerScreenStyles';
import type { CardPayload } from './useCardPayload';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';

interface renderGradeButtonsInput {
    navigate: ReviewerNavigation;
    cardPayload: CardPayload;
    session: ReviewerSession;
    styles: ReviewerStyles;
    settings: AppSettings;
    answerScale: number;
    answerCard: (grade: Grade) => Promise<void>;
    l: (turkish: string, english: string) => string;
    isCompact: boolean;
    preview: ReturnType<CardPayload['getPreview']>;
    t: ReturnType<typeof useI18n>['t'];
    colors: ColorScheme;
}

/**
 * The answer side's buttons: the four grades, or Continue on a card the app grades by the option picked.
 */
export function renderGradeButtons({
    navigate, cardPayload, session, styles, settings, answerScale, answerCard, l, isCompact, preview,
    t, colors,
}: renderGradeButtonsInput) {
    const { openMoreMenu } = navigate;
    const { multipleChoiceGrading } = cardPayload;
    const { showingAnswer, currentCard } = session;

    // The grade buttons sink under the finger, so a grade is felt the moment it lands.
    const gradeButton = (grade: Grade, label: string, time: string, color: string, background: string) => (
        <PressableScale
            key={grade}
            style={[
                styles.answerBtn,
                settings.twoRowAnswerButtons && styles.answerBtnTwoRow,
                { backgroundColor: background, borderColor: background, minHeight: 56 * answerScale },
            ]}
            onPress={() => answerCard(grade)}
            activeOpacity={PRESS_OPACITY.face}
            accessibilityRole="button"
            accessibilityLabel={l(`${label}, sonraki gösterim ${time}`, `${label}, next review ${time}`)}
        >
            {settings.showNextReviewTimes && <Text numberOfLines={1} style={[styles.btnTime, { color, fontSize: FontSize.sm * answerScale }]}>{time}</Text>}
            <Text numberOfLines={1} style={[styles.btnLabel, { color, fontSize: (isCompact ? 15 : 16) * answerScale }]}>{label}</Text>
        </PressableScale>
    );
    // Tinted grade buttons: the grade's colour names the button, its pale tint fills it.
    const gradePresentation: Record<Grade, { label: string; time: string; color: string; background: string }> | null = preview ? {
        1: { label: t('anki.again'), time: preview.again, color: colors.btnAgain, background: colors.btnAgainBg },
        2: { label: t('anki.hard'), time: preview.hard, color: colors.btnHard, background: colors.btnHardBg },
        3: { label: t('anki.good'), time: preview.good, color: colors.btnGood, background: colors.btnGoodBg },
        4: { label: t('anki.easy'), time: preview.easy, color: colors.btnEasy, background: colors.btnEasyBg },
    } : null;
    // Hidden answer buttons need a tap zone or swipe that grades; settings stored without one (an
    // older build, a restored backup) still get the buttons, so a revealed card can be answered.
    const answerButtonsShown = settings.showAnswerButtons !== false || !canGradeRevealedCard(settings);
    // The Tools button is a fixed-width column beside the grades, never a grade cell: in two-row
    // mode a cell of its own pushed Easy onto a third row.
    const toolsGradeButton = settings.showToolsOverlayButton ? (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={styles.reviewerToolsGradeBtn}
            onPress={openMoreMenu}
            accessibilityRole="button"
            accessibilityLabel={l('Araçlar', 'Tools')}
        >
            <GearGlyph color={colors.textSecondary} size={16} />
            <Text numberOfLines={1} style={styles.reviewerToolsGradeLabel}>{l('Araçlar', 'Tools')}</Text>
        </TouchableOpacity>
    ) : null;
    const toolsOnLeft = settings.toolsOverlayPosition === 'left';
    const gradeButtons = gradePresentation ? visibleReviewerGrades(Boolean(settings.hideHardAndEasy)).map((grade) => {
        const presentation = gradePresentation[grade];
        return gradeButton(grade, presentation.label, presentation.time, presentation.color, presentation.background);
    }) : null;
    // One Continue button grades a multiple-choice card from the option picked; the verdict
    // above the bar's line says how the pick went and which grade it gives.
    const multipleChoiceButton = multipleChoiceGrading && gradePresentation ? (
        <PressableScale
            key="continue"
            style={styles.showAnswerBtn}
            onPress={() => answerCard(multipleChoiceGrading.grade)}
            activeOpacity={PRESS_OPACITY.face}
            accessibilityRole="button"
            accessibilityLabel={l(
                `Devam, ${gradePresentation[multipleChoiceGrading.grade].label} olarak değerlendirilir`,
                `Continue, graded ${gradePresentation[multipleChoiceGrading.grade].label}`,
            )}
        >
            <Text style={styles.showAnswerText}>{l('Devam', 'Continue')}</Text>
        </PressableScale>
    ) : null;
    const multipleChoiceVerdict = showingAnswer && multipleChoiceGrading && gradePresentation ? (
        <MultipleChoiceVerdict
            key={`${currentCard?.cardId}:${multipleChoiceGrading.outcome}`}
            outcome={multipleChoiceGrading.outcome}
            gradeLabel={gradePresentation[multipleChoiceGrading.grade].label}
            time={settings.showNextReviewTimes ? gradePresentation[multipleChoiceGrading.grade].time : null}
            haptic={settings.showAnswerFeedback !== false}
            l={l}
        />
    ) : null;
    const answerButtons = showingAnswer && multipleChoiceButton ? (
        <View style={styles.answerButtons}>
            {toolsOnLeft ? toolsGradeButton : null}
            {multipleChoiceButton}
            {toolsOnLeft ? null : toolsGradeButton}
        </View>
    ) : showingAnswer && gradePresentation && answerButtonsShown ? (
        <View style={styles.answerButtons}>
            {toolsOnLeft ? toolsGradeButton : null}
            {settings.twoRowAnswerButtons ? <View style={styles.answerButtonsTwoRows}>{gradeButtons}</View> : gradeButtons}
            {toolsOnLeft ? null : toolsGradeButton}
        </View>
    ) : null;

    return {
        answerButtons, multipleChoiceVerdict,
    };
}

export type GradeButtons = ReturnType<typeof renderGradeButtons>;

import { View, type StyleProp, type TextStyle } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { PRESS_OPACITY } from '../../constants/motion';
import { type ColorScheme, Spacing } from '../../constants/theme';
import type { useI18n } from '../../hooks/useI18n';
import { longPressHaptic } from '../../lib/haptics';
import { MAX_TYPE_ANSWER_CHARS } from '../../lib/typeAnswerBridge';
import type { AppSettings } from '../../lib/types';
import { Text, TextInput } from '../AppText';
import GearGlyph from '../GearGlyph';
import PressableScale from '../PressableScale';
import { IconButton } from '../ui/Button';
import type { GradeButtons } from './renderGradeButtons';
import type { QueueStats } from './reviewerScreen';
import type { ReviewerStyles } from './reviewerScreenStyles';
import type { AnswerScroll } from './useAnswerScroll';
import type { ReviewerGestures } from './useReviewerGestures';
import type { ReviewerKeyboard } from './useReviewerKeyboard';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';

interface renderAnswerBarInput {
    keyboard: ReviewerKeyboard;
    session: ReviewerSession;
    navigate: ReviewerNavigation;
    answerScroll: AnswerScroll;
    gestures: ReviewerGestures;
    grades: GradeButtons;
    settings: AppSettings;
    styles: ReviewerStyles;
    l: (turkish: string, english: string) => string;
    colors: ColorScheme;
    hasFixedReviewControls: boolean;
    newStudyScreenEnabled: boolean;
    insets: EdgeInsets;
    isCompact: boolean;
    t: ReturnType<typeof useI18n>['t'];
    queueCountsLabel: string;
    queueCountStyle: (bucket: keyof QueueStats, color: string) => StyleProp<TextStyle>;
}

/**
 * The bar pinned to the bottom: the typed answer, Show Answer or the grades, and the counts.
 */
export function renderAnswerBar({
    keyboard, session, navigate, answerScroll, gestures, grades, settings, styles, l, colors,
    hasFixedReviewControls, newStudyScreenEnabled, insets, isCompact, t, queueCountsLabel,
    queueCountStyle,
}: renderAnswerBarInput) {
    const { typeAnswerField, typeAnswerInCard, submitTypedAnswer } = keyboard;
    const {
        showingAnswer, currentCard, nativeTypeAnswerRef, typedAnswer, setTypedAnswer, setShowingAnswer,
        queueStats,
    } = session;
    const { openMoreMenu } = navigate;
    const { keyboardInset, setAnswerBarHeight, typeAnswerFocused, setTypeAnswerFocused } = answerScroll;
    const { typeAnswerFocusRef } = gestures;
    const { answerButtons } = grades;

    // One answer bar for both layouts, pinned above the home indicator as in AnkiMobile: the
    // Show Answer button and the grades stay where the thumb already is, card after card. The
    // classic layout centres its counts under them, "new + learning + review" as in Anki's bottom bar.
    const typeAnswerInBar = Boolean(typeAnswerField && !typeAnswerInCard && !showingAnswer);
    const showAnswerLongPressMs = settings.showAnswerLongPressMs ?? 0;
    const toolsInlineButton = (
        <IconButton
            style={styles.reviewerToolsInlineBtn}
            onPress={openMoreMenu}
            accessibilityLabel={l('Araçlar', 'Tools')}
        >
            <GearGlyph color={colors.textSecondary} size={20} />
        </IconButton>
    );
    const answerBar = currentCard && (hasFixedReviewControls || !newStudyScreenEnabled) ? (
        <View
            style={[
                styles.answerBar,
                {
                    paddingBottom: keyboardInset > 0
                        ? keyboardInset + Spacing.sm
                        : Math.max(insets.bottom, isCompact ? Spacing.lg : Spacing.md),
                },
            ]}
            onLayout={(event) => setAnswerBarHeight(event.nativeEvent.layout.height)}
        >
            <View style={styles.answerBarContent}>
                {typeAnswerInBar ? (
                    <TextInput
                        ref={nativeTypeAnswerRef}
                        style={[styles.typeAnswerInput, typeAnswerFocused && styles.typeAnswerInputFocused]}
                        value={typedAnswer}
                        onChangeText={setTypedAnswer}
                        onFocus={() => {
                            typeAnswerFocusRef.current = { focused: true, blurredAt: null };
                            setTypeAnswerFocused(true);
                        }}
                        onBlur={() => {
                            // A blur the card tap asked for (focused already false) arms nothing.
                            const lostFocus = typeAnswerFocusRef.current.focused;
                            typeAnswerFocusRef.current = { focused: false, blurredAt: lostFocus ? Date.now() : null };
                            setTypeAnswerFocused(false);
                        }}
                        placeholder={l('Yanıtını yaz…', 'Type your answer…')}
                        placeholderTextColor={colors.textMuted}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={MAX_TYPE_ANSWER_CHARS}
                        returnKeyType="done"
                        onSubmitEditing={() => submitTypedAnswer(typedAnswer)}
                        accessibilityLabel={l('Yanıtın', 'Your answer')}
                    />
                ) : null}
                {!showingAnswer ? (
                    <View style={styles.reviewerAnswerRow}>
                        {settings.showToolsOverlayButton && settings.toolsOverlayPosition === 'left' ? toolsInlineButton : null}
                        <PressableScale
                            style={[styles.showAnswerBtn, settings.showToolsOverlayButton && styles.showAnswerBtnWithTools]}
                            onPress={showAnswerLongPressMs === 0 ? () => setShowingAnswer(true) : undefined}
                            onLongPress={showAnswerLongPressMs > 0 ? () => { longPressHaptic(); setShowingAnswer(true); } : undefined}
                            delayLongPress={showAnswerLongPressMs}
                            activeOpacity={PRESS_OPACITY.face}
                            accessibilityRole="button"
                            accessibilityLabel={t('anki.showAnswer')}
                        >
                            <Text style={styles.showAnswerText}>{t('anki.showAnswer')}</Text>
                        </PressableScale>
                        {settings.showToolsOverlayButton && settings.toolsOverlayPosition !== 'left' ? toolsInlineButton : null}
                    </View>
                ) : answerButtons}
                {!newStudyScreenEnabled && settings.showRemainingCount ? (
                    <View style={styles.queueFooter} accessible accessibilityLabel={queueCountsLabel}>
                        <Text style={queueCountStyle('newCount', colors.badgeNew)}>{queueStats.newCount}</Text>
                        <Text style={styles.queueFooterSeparator}>+</Text>
                        <Text style={queueCountStyle('learningCount', colors.badgeLearn)}>{queueStats.learningCount}</Text>
                        <Text style={styles.queueFooterSeparator}>+</Text>
                        <Text style={queueCountStyle('reviewCount', colors.badgeReview)}>{queueStats.reviewCount}</Text>
                    </View>
                ) : null}
            </View>
        </View>
    ) : null;

    return {
        answerBar,
    };
}

export type AnswerBar = ReturnType<typeof renderAnswerBar>;

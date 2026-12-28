import { TouchableOpacity, View, type StyleProp, type TextStyle } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import type { ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { FLAG_COLORS } from '../../lib/models';
import type { ReviewerToolbarPosition } from '../../lib/reviewerPresentation';
import { canUndoReview, reviewerDeckButtonLabel } from '../../lib/reviewerPresentation';
import type { AppSettings } from '../../lib/types';
import { Text } from '../AppText';
import FlagGlyph from '../FlagGlyph';
import FlameGlyph from '../FlameGlyph';
import GearGlyph from '../GearGlyph';
import { DeckGlyph } from '../UiGlyphs';
import { IconButton } from '../ui/Button';
import { BackIcon, ChevronDownIcon, MoreIcon, UndoIcon } from '../ui/icons';
import ReviewerDeckScope from './ReviewerDeckScope';
import ReviewerStatusItems from './ReviewerStatusItems';
import type { QueueStats } from './reviewerScreen';
import { webTitle } from './reviewerScreen';
import type { ReviewerStyles } from './reviewerScreenStyles';
import type { AnswerTiming } from './useAnswerTiming';
import type { AnswerUndo } from './useAnswerUndo';
import type { CardActions } from './useCardActions';
import type { CardPayload } from './useCardPayload';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';

interface renderReviewerToolbarsInput {
    session: ReviewerSession;
    timing: AnswerTiming;
    history: AnswerUndo;
    navigate: ReviewerNavigation;
    cardPayload: CardPayload;
    cardActions: CardActions;
    isCompact: boolean;
    styles: ReviewerStyles;
    l: (turkish: string, english: string) => string;
    colors: ColorScheme;
    newStudyScreenEnabled: boolean;
    settings: AppSettings;
    toolbarPosition: ReviewerToolbarPosition;
    insets: EdgeInsets;
    hasFixedReviewControls: boolean;
    reviewerDeckTitle: string;
    queueCountStyle: (bucket: keyof QueueStats, color: string) => StyleProp<TextStyle>;
    isNarrowToolbar: boolean;
    /** The deck name takes two smaller lines: a narrow window, or large text on an ordinary one. */
    isNarrowTitle: boolean;
    /** The size at which the narrow title's longest word still fits on its line. */
    titleFontSize: number;
}

/**
 * The study screen's bar in its two layouts; null when the learner hides it.
 */
export function renderReviewerToolbars({
    session, timing, history, navigate, cardPayload, cardActions, isCompact, styles, l, colors,
    newStudyScreenEnabled, settings, toolbarPosition, insets, hasFixedReviewControls,
    reviewerDeckTitle, queueCountStyle, isNarrowToolbar, isNarrowTitle, titleFontSize,
}: renderReviewerToolbarsInput) {
    const {
        autoAdvanceReminder, currentCard, answerSeconds, undoStack, undoOpLabel, queueStats, streak,
    } = session;
    const { cardDeckOptions, remainingMinutes } = timing;
    const { undoLast } = history;
    const { openFlagMenu, openMoreMenu, handleReturnToDecks, openDeckPicker } = navigate;
    const { currentFlag } = cardPayload;
    const { handleDeckOptions } = cardActions;

    const statusItems = (
        <ReviewerStatusItems
            compact={isCompact}
            reminder={autoAdvanceReminder}
            timerSeconds={cardDeckOptions.showTimer && currentCard ? answerSeconds : null}
            remainingMinutes={remainingMinutes}
        />
    );
    // Both toolbars end in the same four actions.
    const toolbarActions = (
        <View style={styles.toolbarActions}>
            <IconButton
                onPress={() => { void undoLast(); }}
                disabled={!canUndoReview(undoStack.length)}
                accessibilityLabel={undoOpLabel
                    ? l(`Geri al: ${undoOpLabel}`, `Undo: ${undoOpLabel}`)
                    : l('Geri alınacak işlem yok', 'Nothing to undo')}
            >
                <UndoIcon color={canUndoReview(undoStack.length) ? colors.textSecondary : colors.textMuted} size={22} />
            </IconButton>
            <IconButton
                onPress={openFlagMenu}
                disabled={!currentCard}
                accessibilityLabel={currentCard ? l('Bayrakla işaretle', 'Flag card') : l('İşaretlenecek kart yok', 'No card to flag')}
            >
                <FlagGlyph
                    color={currentFlag > 0 ? FLAG_COLORS[currentFlag].color : (!currentCard ? colors.textMuted : colors.textSecondary)}
                    size={18}
                    filled={currentFlag > 0}
                />
            </IconButton>
            <IconButton onPress={handleDeckOptions} accessibilityLabel={l('Deste ayarları', 'Deck settings')}>
                <GearGlyph color={colors.textSecondary} size={22} />
            </IconButton>
            <IconButton onPress={openMoreMenu} accessibilityLabel={l('Kart ve not seçenekleri', 'Card and note options')}>
                <MoreIcon color={colors.textSecondary} />
            </IconButton>
        </View>
    );
    const reviewerToolbar = newStudyScreenEnabled && settings.showStudyTopBar !== false ? (
        <View
            style={[
                styles.reviewerToolbar,
                toolbarPosition === 'top'
                    ? { paddingTop: insets.top }
                    : (!hasFixedReviewControls ? { paddingBottom: insets.bottom } : null),
            ]}
            accessibilityRole="toolbar"
        >
            <IconButton
                onPress={handleReturnToDecks}
                hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                accessibilityLabel={l('Destelere dön', 'Back to decks')}
            >
                <BackIcon color={colors.textSecondary} size={22} />
            </IconButton>

            <ReviewerDeckScope
                compact={isCompact}
                title={settings.showDeckTitle !== false ? reviewerDeckTitle : null}
                onPress={openDeckPicker}
                // The counts sit inside the button, which VoiceOver reads by its label alone.
                accessibilityLabel={reviewerDeckButtonLabel(l, {
                    deckTitle: reviewerDeckTitle,
                    counts: currentCard && settings.showRemainingCount ? queueStats : null,
                    streakDays: null,
                })}
                tooltip={l('Çalışılacak desteyi seç', 'Choose which deck to study')}
            >
                {currentCard && settings.showRemainingCount ? (
                    <View style={styles.queueCounts}>
                        <Text style={queueCountStyle('newCount', colors.badgeNew)}>{queueStats.newCount}</Text>
                        <Text style={queueCountStyle('learningCount', colors.badgeLearn)}>{queueStats.learningCount}</Text>
                        <Text style={queueCountStyle('reviewCount', colors.badgeReview)}>{queueStats.reviewCount}</Text>
                    </View>
                ) : settings.showDeckTitle === false ? (
                    <DeckGlyph color={colors.textMuted} size={20} />
                ) : null}
                <ChevronDownIcon color={colors.textMuted} size={16} />
            </ReviewerDeckScope>

            {statusItems}

            {toolbarActions}
        </View>
    ) : null;

    const classicToolbar = !newStudyScreenEnabled && settings.showStudyTopBar !== false ? (
        <View style={[styles.classicToolbar, { paddingTop: insets.top }]} accessibilityRole="toolbar">
            <IconButton
                onPress={handleReturnToDecks}
                hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                accessibilityLabel={l('Destelere dön', 'Back to decks')}
            >
                <BackIcon color={colors.textSecondary} size={22} />
            </IconButton>
            <TouchableOpacity
                activeOpacity={PRESS_OPACITY.plain}
                style={styles.classicTitleButton}
                onPress={openDeckPicker}
                accessibilityRole="button"
                // The streak chip sits inside the button, which VoiceOver reads by its label alone.
                accessibilityLabel={reviewerDeckButtonLabel(l, {
                    deckTitle: reviewerDeckTitle,
                    counts: null,
                    streakDays: streak.current > 0 ? streak.current : null,
                })}
                {...webTitle(l('Çalışılacak desteyi seç', 'Choose which deck to study'))}
            >
                {/* Toolbar chrome between fixed icons: it grows less than content, as a navigation bar title does. */}
                {/* On the narrowest phones the four actions leave the title ~45 pt: two smaller lines keep the deck readable. */}
                <Text
                    style={[styles.classicToolbarTitle, isNarrowTitle && styles.classicToolbarTitleNarrow, isNarrowTitle && titleFontSize ? { fontSize: titleFontSize } : null]}
                    numberOfLines={isNarrowTitle ? 2 : 1}
                    maxFontSizeMultiplier={1.15}
                >
                    {settings.showDeckTitle !== false ? reviewerDeckTitle : l('Deste seç', 'Select deck')}
                </Text>
                <ChevronDownIcon color={colors.textMuted} size={16} />
                {/* No room for the streak beside the four actions there; Statistics shows it. */}
                {streak.current > 0 && !isNarrowToolbar ? (
                    <View style={styles.streakChip}>
                        <FlameGlyph size={16} color={streak.studiedToday ? undefined : colors.textMuted} />
                        <Text maxFontSizeMultiplier={1.15} style={[styles.streakChipText, !streak.studiedToday && styles.streakChipIdleText]}>{streak.current}</Text>
                    </View>
                ) : null}
            </TouchableOpacity>
            {statusItems}
            {toolbarActions}
        </View>
    ) : null;

    return {
        reviewerToolbar, classicToolbar,
    };
}

export type ReviewerToolbars = ReturnType<typeof renderReviewerToolbars>;

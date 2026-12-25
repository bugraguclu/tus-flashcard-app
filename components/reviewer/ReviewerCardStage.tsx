import { Fragment, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import { cardFlagName, type SupportedLocale } from '../../lib/i18n';
import { FLAG_COLORS } from '../../lib/models';
import type { CardContextCrumb as ContextCrumb } from '../../lib/deckNavigation';
import { reviewerStreakLabel } from '../../lib/reviewerPresentation';
import type { AppSettings, StudyCard } from '../../lib/types';
import { Text } from '../AppText';
import CardWebView from '../CardWebView';
import FlagGlyph from '../FlagGlyph';
import FlameGlyph from '../FlameGlyph';
import StarGlyph from '../StarGlyph';
import { WhiteboardCanvas } from '../WhiteboardOverlay';
import GoldCardTimer from '../gold/GoldCardTimer';
import { ChevronRightIcon } from '../ui/icons';
import CardContextCrumb from './CardContextCrumb';
import { CARD_FRAME_RADIUS } from './reviewerScreen';
import type { ReviewerStyles } from './reviewerScreenStyles';
import type { AnswerScroll } from './useAnswerScroll';
import type { CardPayload } from './useCardPayload';
import type { ReviewerGestures } from './useReviewerGestures';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface ReviewerCardStageProps {
    answerScroll: AnswerScroll;
    studyQueue: StudyQueue;
    cardPayload: CardPayload;
    session: ReviewerSession;
    gestures: ReviewerGestures;
    styles: ReviewerStyles;
    contextCrumbs: ContextCrumb[];
    colors: ColorScheme;
    openContextDeck: (deckName: string) => void;
    l: (turkish: string, english: string) => string;
    newStudyScreenEnabled: boolean;
    plainFrame: boolean;
    settings: AppSettings;
    locale: SupportedLocale;
    carriedCardView: ReactNode;
    liveCardViewProps: ComponentProps<typeof CardWebView> | null;
    liveCardViewKey: string;
    currentCard: StudyCard;
}

/**
 * The card in front: the decks it lives in, its flag and mark, the card document, and the whiteboard
 * canvas over it.
 */
export function ReviewerCardStage({
    answerScroll, studyQueue, cardPayload, session, gestures, styles, contextCrumbs, colors,
    openContextDeck, l, newStudyScreenEnabled, plainFrame, settings, locale, carriedCardView,
    liveCardViewProps, liveCardViewKey, currentCard,
}: ReviewerCardStageProps) {
    const { cardContainerYRef, cardBodyYRef, cardFrameYRef, scrollToPendingAnswer } = answerScroll;
    const { previewMode } = studyQueue;
    const { renderPayload, currentNoteMarked, currentFlag } = cardPayload;
    const { streak, showingAnswer, setFallbackTapSurface, fallbackTapSurface } = session;
    const { cardFrameRef, handleCardFramePress, cardDocumentRef, handleCardTap } = gestures;
    return (
        <View
            style={styles.cardContainer}
            onLayout={(event) => { cardContainerYRef.current = event.nativeEvent.layout.y; }}
        >
            <View style={styles.cardMetaRow}>
                <View style={styles.cardContext}>
                    {contextCrumbs.map((crumb, index) => {
                        const deckName = crumb.deckName;
                        return (
                            <Fragment key={index}>
                                {index > 0 ? <ChevronRightIcon color={colors.textMuted} size={16} /> : null}
                                <CardContextCrumb
                                    label={crumb.label}
                                    style={index === 0 ? styles.cardSubjectCrumb : styles.cardTopicCrumb}
                                    textStyle={index === 0 ? styles.cardSubject : styles.cardTopic}
                                    onPress={deckName ? () => openContextDeck(deckName) : undefined}
                                    accessibilityLabel={l(
                                        `${crumb.label}, deste özetini aç`,
                                        `${crumb.label}, open deck overview`,
                                    )}
                                />
                            </Fragment>
                        );
                    })}
                    {previewMode ? (
                        <Text style={styles.previewLabel} numberOfLines={1}>{`· ${l('Önizleme', 'Preview')}`}</Text>
                    ) : null}
                </View>
                <GoldCardTimer owner={renderPayload?.noteType} />
                {newStudyScreenEnabled && streak.current > 0 ? (
                    <View
                        style={styles.streakChip}
                        accessible
                        accessibilityLabel={reviewerStreakLabel(l, streak.current)}
                    >
                        <FlameGlyph size={16} color={streak.studiedToday ? undefined : colors.textMuted} />
                        <Text style={[styles.streakChipText, !streak.studiedToday && styles.streakChipIdleText]}>{streak.current}</Text>
                    </View>
                ) : null}
            </View>
            <Pressable
                ref={cardFrameRef}
                style={[
                    styles.cardBody,
                    plainFrame && styles.cardBodyPlain,
                    settings.centerCardContent && styles.cardBodyCentered,
                ]}
                onLayout={(event) => { cardBodyYRef.current = event.nativeEvent.layout.y; }}
                onPress={handleCardFramePress}
                disabled={!settings.ninePointTouchEnabled || !renderPayload}
                accessible={false}
                // Tap zones are for touch; the keyboard has its own keys for them.
                tabIndex={-1}
            >
                {currentNoteMarked || currentFlag > 0 ? (
                    <View
                        style={[styles.cardIndicators, { pointerEvents: 'none' }]}
                        accessible
                        accessibilityLabel={[
                            currentNoteMarked ? l('Not işaretli', 'Note marked') : '',
                            currentFlag > 0 ? cardFlagName(locale, currentFlag) : '',
                        ].filter(Boolean).join(', ')}
                    >
                        {currentNoteMarked ? (
                            <StarGlyph size={16} filled />
                        ) : null}
                        {currentFlag > 0 ? (
                            <FlagGlyph color={FLAG_COLORS[currentFlag].color} size={16} filled />
                        ) : null}
                    </View>
                ) : null}
                <View
                    ref={cardDocumentRef}
                    onLayout={(event) => {
                        cardFrameYRef.current = event.nativeEvent.layout.y;
                        scrollToPendingAnswer();
                    }}
                >
                {carriedCardView}
                {liveCardViewProps ? (
                    <View key={liveCardViewKey}>
                        <CardWebView {...liveCardViewProps} />
                    </View>                                ) : !showingAnswer ? (
                    settings.ninePointTouchEnabled ? (
                        <Pressable
                            onLayout={(event) => setFallbackTapSurface(event.nativeEvent.layout)}
                            onPress={(event) => handleCardTap(
                                event.nativeEvent.locationX / fallbackTapSurface.width,
                                event.nativeEvent.locationY / fallbackTapSurface.height,
                            )}
                        >
                            <Text style={styles.questionText}>{currentCard.question}</Text>
                        </Pressable>
                    ) : <Text style={styles.questionText}>{currentCard.question}</Text>
                ) : (
                    settings.ninePointTouchEnabled ? (
                        <Pressable
                            style={styles.answerSection}
                            onLayout={(event) => setFallbackTapSurface(event.nativeEvent.layout)}
                            onPress={(event) => handleCardTap(
                                event.nativeEvent.locationX / fallbackTapSurface.width,
                                event.nativeEvent.locationY / fallbackTapSurface.height,
                            )}
                        >
                            <View style={styles.answerDivider} />
                            <Text style={styles.answerText}>{currentCard.answer}</Text>
                        </Pressable>
                    ) : (
                        <View style={styles.answerSection}>
                            <View style={styles.answerDivider} />
                            <Text style={styles.answerText}>{currentCard.answer}</Text>
                        </View>
                    )
                )}
                </View>
                <WhiteboardCanvas
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            borderRadius: plainFrame ? 0 : CARD_FRAME_RADIUS,
                            overflow: 'hidden',
                        },
                    ]}
                />
            </Pressable>
        </View>
    );
}

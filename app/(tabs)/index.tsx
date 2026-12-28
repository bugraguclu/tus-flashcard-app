import { useEffect, useMemo, type ComponentProps } from 'react';
import {
    View,
    ActivityIndicator,
    ScrollView,
    Platform,
    useWindowDimensions,
} from 'react-native';
import { Text, TextInput, useLayoutTextScale } from '../../components/AppText';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, useLocalSearchParams, useNavigation, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontSize, Spacing, useIsDarkTheme, useThemeColors } from '../../constants/theme';
import { findSubject, resolveSubjectDeckId } from '../../lib/subjects';
import {
    useAppSettings,
    useCollectionInvalidation,
    useSetStudyPosition,
    useStudyScope,
} from '../../contexts/AppContext';
import { getDeckDisplayName } from '../../lib/models';
import {
    getDeck,
    getDeckByName,
} from '../../lib/deckManager';
import CardWebView from '../../components/CardWebView';
import AnswerFeedbackBadge from '../../components/reviewer/AnswerFeedbackBadge';
import { IconButton } from '../../components/ui/Button';
import { CloseIcon } from '../../components/ui/icons';
import { reviewerCardViewId } from '../../lib/reviewerCardView';
import { useCarriedCardSound } from '../../components/reviewer/useCarriedCardSound';
import ReviewerLeechNotice from '../../components/reviewer/ReviewerLeechNotice';
import {
    DEFAULT_WHITEBOARD_PEN_COLOR,
    WhiteboardProvider,
    WhiteboardToolbar,
} from '../../components/WhiteboardOverlay';
import {
    penColorForTheme,
} from '../../lib/whiteboardSession';
import { deckDescriptionHtml } from '../../lib/deckDescription';
import GearGlyph from '../../components/GearGlyph';
import { useI18n } from '../../hooks/useI18n';
import { fitCaptionFontSize, longestCaptionWord } from '../../lib/captionFit';
import { useCrampedText } from '../../hooks/useCrampedText';
import { localizeTopicName } from '../../lib/i18n';
import { useRouteDeckScope } from '../../hooks/useRouteDeckScope';
import {
    type CardContextCrumb as ContextCrumb,
    deckContextCrumbs,
    deckDescriptionText,
    getDeckOverviewPath,
    hasExplicitStudyScope,
    subjectContextDecks,
} from '../../lib/deckNavigation';
import {
    normalizeReviewerToolbarPosition,
    reviewerCountsLabel,
} from '../../lib/reviewerPresentation';
import {
    queueCountBucket,
} from '../../lib/reviewerQueueRefresh';
import { ANSWER_FEEDBACK_MS, CARD_DOCUMENT_MIN_HEIGHT, localizeFilteredDeckDisplayName, type QueueStats } from '../../components/reviewer/reviewerScreen';
import { createStyles } from '../../components/reviewer/reviewerScreenStyles';
import { useReviewerSession } from '../../components/reviewer/useReviewerSession';
import { useReviewerSessionSync } from '../../components/reviewer/useReviewerSessionSync';
import { useStudyQueue } from '../../components/reviewer/useStudyQueue';
import { useAnswerTiming } from '../../components/reviewer/useAnswerTiming';
import { useAnswerCard } from '../../components/reviewer/useAnswerCard';
import { useAnswerUndo } from '../../components/reviewer/useAnswerUndo';
import { useCardActions } from '../../components/reviewer/useCardActions';
import { useAutoAdvance } from '../../components/reviewer/useAutoAdvance';
import { useCardPayload } from '../../components/reviewer/useCardPayload';
import { useCardAudio } from '../../components/reviewer/useCardAudio';
import { useReviewerNavigation } from '../../components/reviewer/useReviewerNavigation';
import { useWhiteboardControls } from '../../components/reviewer/useWhiteboardControls';
import { useCardSpeech } from '../../components/reviewer/useCardSpeech';
import { useReviewerGestures } from '../../components/reviewer/useReviewerGestures';
import { useCardLeaving } from '../../components/reviewer/useCardLeaving';
import { useSideSounds } from '../../components/reviewer/useSideSounds';
import { useRatingPrompt } from '../../components/reviewer/useRatingPrompt';
import { useReviewerKeyboard } from '../../components/reviewer/useReviewerKeyboard';
import { useAnswerScroll } from '../../components/reviewer/useAnswerScroll';
import { ReviewerRestState } from '../../components/reviewer/ReviewerRestState';
import { ReviewerCardStage } from '../../components/reviewer/ReviewerCardStage';
import { ReviewerDialogs } from '../../components/reviewer/ReviewerDialogs';
import { renderGradeButtons } from '../../components/reviewer/renderGradeButtons';
import { renderReviewerToolbars } from '../../components/reviewer/renderReviewerToolbars';
import { renderAnswerBar } from '../../components/reviewer/renderAnswerBar';
import { WaitFade } from '../../components/ui/WaitFade';

/** Mounted only while the corresponding preference is enabled. */
function KeepAwakeGuard() {
    useKeepAwake();
    return null;
}

export default function StudyScreen() {
    const { t, l, locale } = useI18n();
    const { settings } = useAppSettings();
    const {
        collectionVersion,
        invalidateCollection,
        getStudyQueueRevision,
        markSchedulingStale,
    } = useCollectionInvalidation();
    const { selectedSubject, setSelectedSubject, selectedTopic, setSelectedTopic, setActiveDeckName } = useStudyScope();
    const setStudyPosition = useSetStudyPosition();
    const params = useLocalSearchParams();
    const pathname = usePathname();
    const router = useRouter();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { width, height: windowHeight } = useWindowDimensions();
    const isCompact = width < 600;
    const isNarrowToolbar = width < 360;
    const isLargeForTitle = useCrampedText(360);
    const textScale = useLayoutTextScale();
    const isNarrowTitle = isNarrowToolbar || isLargeForTitle;
    const routeSelectedDeckName = typeof params.deck === 'string' ? params.deck : null;
    // The URL/deep link chooses the initial study scope. Switching decks from the reviewer is a
    // queue-scope change on this screen, not a new navigation entry.
    const [selectedDeckName, setSelectedDeckName] = useRouteDeckScope(routeSelectedDeckName);
    const routeSubject = typeof params.subject === 'string' ? params.subject : null;
    const routeTopic = typeof params.topic === 'string' ? params.topic : null;
    const isAllStudyScope = params.all === '1' || params.scope === 'all';
    const hasStudyScope = hasExplicitStudyScope(
        params,
        selectedSubject,
        selectedTopic,
        selectedDeckName,
    );

    useEffect(() => {
        if (routeSubject) {
            setSelectedSubject(routeSubject);
            setSelectedTopic(routeTopic);
        } else if (routeSelectedDeckName || isAllStudyScope) {
            setSelectedSubject(null);
            setSelectedTopic(null);
        }
    }, [routeSubject, routeTopic, routeSelectedDeckName, isAllStudyScope, setSelectedSubject, setSelectedTopic]);
    const colors = useThemeColors();
    // The board keeps one pen per theme, so a pen picked on a white card is not lost on a dark one.
    const isDarkTheme = useIsDarkTheme();
    const styles = useMemo(() => createStyles(colors, isCompact), [colors, isCompact]);
    const session = useReviewerSession({ selectedDeckName, collectionVersion, settings, locale });
    const {
        currentCard, 
        setTypedAnswer,
        setWhiteboardHasContent, whiteboardRef,
        loading, 
        
        
        
        
        
        showingAnswer, queueStats,
        reviewerScrollRef, 
        answerFeedback,
        leechNotice, 
        
        
        whiteboardActive,
        toolsMenuVisible, flagMenuVisible, deckPickerVisible,
        catalogUnlockVisible, customStudyOpen, nativeShortcutCaptureRef,
        typedAnswer, handleOptionPick, whiteboardToolbarHeight, 
        whiteboardDeckState,
        whiteboardStylusOnly, setWhiteboardToolbarHeight, 
        nativeKeyRepeatGuardRef,
    } = session;

    useReviewerSessionSync({ session, selectedDeckName, setStudyPosition, setActiveDeckName, hasStudyScope });

    const studyQueue = useStudyQueue({
        session, settings, selectedDeckName, collectionVersion, selectedSubject, selectedTopic,
        hasStudyScope, getStudyQueueRevision, invalidateCollection,
    });

    const timing = useAnswerTiming({ session, studyQueue, settings, collectionVersion, l });
    const { cardDeckOptions } = timing;

    const answering = useAnswerCard({ session, studyQueue, settings, selectedDeckName, l, markSchedulingStale, router });
    const { answerCard } = answering;

    const history = useAnswerUndo({ session, studyQueue, l, invalidateCollection, markSchedulingStale, settings });

    const cardActions = useCardActions({ session, studyQueue, settings, markSchedulingStale, invalidateCollection, router, l, t });

    useAutoAdvance({
        session, timing, answering, cardActions, settings,
        anyAudioActive: (...args) => anyAudioActive(...args),
    });

    const cardPayload = useCardPayload({
        session, studyQueue, selectedSubject, selectedTopic, selectedDeckName, locale, settings,
        collectionVersion,
    });
    const {
        renderPayload, multipleChoiceGrading, getPreview, cardContext,
    } = cardPayload;

    const cardAudio = useCardAudio({ cardPayload, session });
    const {
        anyAudioActive, 
        carriedSoundGateRef, 
        
        liveSoundPlayingRef, audioSignal, audioPlaybackScope, pauseSignal,
        handleAnswerAudioActive, handleQuestionAudioActive, handleLiveMediaPlaying,
    } = cardAudio;

    const navigate = useReviewerNavigation({
        session, cardPayload, router, setSelectedDeckName, setSelectedSubject, setSelectedTopic,
        setActiveDeckName, invalidateCollection, l, settings, locale, collectionVersion,
        selectedDeckName, selectedSubject,
    });
    const {
        openMoreMenu,
    } = navigate;

    const whiteboardControls = useWhiteboardControls({ session, isDarkTheme });
    const {
        handleWhiteboardPenColor, handleFinishWhiteboard,
    } = whiteboardControls;

    const speech = useCardSpeech({ cardAudio, session, studyQueue, cardPayload, timing, hasStudyScope, locale });

    const gestures = useReviewerGestures({
        cardPayload, session, answering, history, cardActions, speech, navigate, selectedDeckName,
        router, settings, width,
    });
    const {
        handleCardTap, handleCardSwipe, gesturePanResponder,
    } = gestures;

    useCardLeaving({ session, speech, cardAudio, settings, navigation });

    useSideSounds({ cardAudio, session, timing, speech, settings });

    useRatingPrompt(session, selectedDeckName, settings.dayRolloverHour);

    // Deck description (Anki shows it on the deck's study screen).
    const deckDescription = useMemo(() => {
        if (!selectedDeckName) return '';
        // Read as text, as the overview shows it; a filtered deck has no description of its own.
        const deck = getDeckByName(selectedDeckName);
        return deck && !deck.isFiltered ? deckDescriptionText(deckDescriptionHtml(deck, '')) : '';
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDeckName, collectionVersion]);

    const reviewerDeckTitle = useMemo(() => {
        if (!selectedDeckName) return l('Bugünün kartları', 'Cards for Today');
        const displayName = getDeckDisplayName(selectedDeckName);
        const selectedDeck = getDeckByName(selectedDeckName);
        return selectedDeck?.isFiltered
            ? localizeFilteredDeckDisplayName(displayName, locale)
            : displayName;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDeckName, collectionVersion, locale, l]);
    // Beside the back button and the four actions (and the streak, where it fits) the deck name gets
    // what is left; on a narrow window its longest word sets the size, so no word breaks.
    const titleRoom = width - (isNarrowToolbar ? 236 : 272);
    const titleScale = Math.min(textScale, 1.15);
    const titleFontSize = Math.max(FontSize.xs / titleScale, fitCaptionFontSize(longestCaptionWord([reviewerDeckTitle]), titleRoom, FontSize.md, titleScale));

    const keyboard = useReviewerKeyboard({
        cardPayload, session, navigate, history, speech, cardActions, answering, settings, pathname,
    });
    const { typeAnswerField, typeAnswerInCard, submitTypedAnswer, handleShortcutKey } = keyboard;

    const answerScroll = useAnswerScroll({ session, keyboard, windowHeight });
    const {
        handleAnswerAnchor, answerBarHeight, 
        handleReviewerScroll, cancelAnswerScroll, handleReviewerViewportLayout,
        handleReviewerContentSize,
    } = answerScroll;

    // Built before the early returns below: useCarriedCardSound is a hook.
    const liveCardViewProps: ComponentProps<typeof CardWebView> | null = renderPayload ? {
        noteType: renderPayload.noteType,
        note: renderPayload.note,
        card: renderPayload.card,
        deck: renderPayload.deck,
        side: showingAnswer ? 'answer' : 'question',
        typedAnswer: showingAnswer && typeAnswerField ? typedAnswer : undefined,
        playAudioSignal: audioSignal,
        audioPlaybackScope,
        pauseAudioSignal: pauseSignal,
        onAudioActiveChange: showingAnswer ? handleAnswerAudioActive : handleQuestionAudioActive,
        cardZoomPercent: settings.cardZoomPercent,
        imageZoomPercent: settings.imageZoomPercent,
        showAudioPlayButtons: settings.showAudioPlayButtons,
        centerContent: settings.centerCardContent,
        scrollMode: 'intrinsic',
        minHeight: CARD_DOCUMENT_MIN_HEIGHT,
        typeAnswerInCard: !showingAnswer && typeAnswerInCard,
        autoFocusTypeAnswer: !showingAnswer && typeAnswerInCard && settings.focusTypeAnswer !== false,
        onTypedAnswerChange: !showingAnswer && typeAnswerInCard ? setTypedAnswer : undefined,
        onTypeAnswerSubmit: !showingAnswer && typeAnswerInCard ? submitTypedAnswer : undefined,
        onCardTap: settings.ninePointTouchEnabled ? handleCardTap : undefined,
        onCardSwipe: Platform.OS === 'web' ? handleCardSwipe : undefined,
        audioPlaybackRate: cardDeckOptions.audioPlaybackRate,
        onAnswerAnchor: showingAnswer ? handleAnswerAnchor : undefined,
        onOptionPick: !showingAnswer && multipleChoiceGrading ? handleOptionPick : undefined,
        onMediaPlayingChange: handleLiveMediaPlaying,
    } : null;
    const { liveKey: liveCardViewKey, carriedView: carriedCardView } = useCarriedCardSound({
        sideId: currentCard ? `${currentCard.cardId}:${showingAnswer ? 'answer' : 'question'}` : null,
        viewId: reviewerCardViewId(currentCard?.cardId ?? null, Platform.OS, typeAnswerInCard),
        interruptAudioOnAnswer: settings.interruptAudioOnAnswer,
        liveProps: liveCardViewProps,
        liveSoundPlayingRef,
        gate: carriedSoundGateRef.current,
    });

    if (!hasStudyScope) {
        return <Redirect href="/decks" />;
    }

    if (loading) {
        return (
            <View style={styles.container}>
                <WaitFade style={styles.loadingContainer} accessibilityRole="progressbar" accessibilityLabel={t('common.loading')}>
                    <ActivityIndicator size="large" color={colors.accent} />
                    <Text style={styles.loadingText}>{t('common.loading')}</Text>
                </WaitFade>
            </View>
        );
    }

    const preview = getPreview();
    const subject = currentCard ? findSubject(cardContext?.subject ?? currentCard.subject) : null;
    const topic = currentCard ? (cardContext?.topic ?? currentCard.topic) : '';
    // The line above the card names where the card lives, and each part opens that deck's
    // overview over the reviewer: a distinct screen, so it is pushed and the back swipe returns
    // to the card. A course card names its course and topic; any other card its subdeck path.
    const homeDeckName = renderPayload?.homeDeck?.name ?? null;
    const contextCrumbs: ContextCrumb[] = [];
    if (subject) {
        const subjectDeckId = resolveSubjectDeckId(subject.id);
        const decks = subjectContextDecks(homeDeckName, subjectDeckId === 1 ? null : getDeck(subjectDeckId)?.name);
        contextCrumbs.push({ label: `${subject.icon} ${subject.name}`, deckName: decks.subject });
        if (topic) contextCrumbs.push({ label: localizeTopicName(locale, topic), deckName: decks.topic });
    } else if (homeDeckName) {
        // A card of no course names its subdeck rather than a stray "📝 › General".
        contextCrumbs.push(...deckContextCrumbs(homeDeckName, selectedDeckName));
    }
    const openContextDeck = (deckName: string) => router.push(getDeckOverviewPath(deckName) as any);
    const answerScale = (settings.answerButtonScalePercent ?? 100) / 100;
    // Reserve the measured compact toolbar (and its optional palette) above the question. The
    // fallback protects the first frame before native layout measurement arrives.
    const whiteboardTopInset = whiteboardActive
        ? Math.max(whiteboardToolbarHeight, 52) + Spacing.md
        : 0;
    const plainFrame = settings.studyFrameStyle === 'plain';
    // Anki underlines the count of the queue the card on screen was drawn from.
    const currentQueueBucket = currentCard ? queueCountBucket(currentCard.state.status) : null;
    const queueCountStyle = (bucket: keyof QueueStats, color: string) => [
        styles.queueCount,
        { color },
        currentQueueBucket === bucket && styles.queueCountCurrent,
    ];
    const queueCountsLabel = reviewerCountsLabel(l, queueStats);

    const grades = renderGradeButtons({
        navigate, cardPayload, session, styles, settings, answerScale, answerCard, l, isCompact, isNarrowToolbar,
        preview, t, colors,
    });
    const { answerButtons, multipleChoiceVerdict } = grades;

    const newStudyScreenEnabled = Boolean(settings.newStudyScreenEnabled);
    const toolbarPosition = newStudyScreenEnabled
        ? normalizeReviewerToolbarPosition(settings.reviewerToolbarPosition)
        : 'top';
    const hasFixedReviewControls = Boolean(currentCard && (!showingAnswer || answerButtons));
    // The answer bar's measured height already includes the home-indicator inset; the estimate
    // only covers the first frame, before the bar has been laid out.
    const answerBarClearance = hasFixedReviewControls
        ? (answerBarHeight > 0 ? answerBarHeight : Math.max(insets.bottom, Spacing.md) + (isCompact ? 78 : 86))
        : Math.max(insets.bottom, Spacing.md);
    const feedbackBottom = answerBarClearance
        + (toolbarPosition === 'bottom' && settings.showStudyTopBar !== false ? 54 : 0);
    const toolbars = renderReviewerToolbars({
        session, timing, history, navigate, cardPayload, cardActions, isCompact, styles, l, colors,
        newStudyScreenEnabled, settings, toolbarPosition, insets, hasFixedReviewControls,
        reviewerDeckTitle, queueCountStyle, isNarrowToolbar, isNarrowTitle, titleFontSize,
    });
    const { reviewerToolbar, classicToolbar } = toolbars;

    const bar = renderAnswerBar({
        keyboard, session, navigate, answerScroll, gestures, grades, settings, styles, l, colors,
        hasFixedReviewControls, newStudyScreenEnabled, insets, isCompact, t, queueCountsLabel,
        queueCountStyle,
    });
    const { answerBar } = bar;

    return (
        <View style={styles.container}>
            {settings.keepScreenOn ? <KeepAwakeGuard /> : null}
            {newStudyScreenEnabled && answerFeedback ? (
                <AnswerFeedbackBadge
                    key={answerFeedback.nonce}
                    lifetimeMs={ANSWER_FEEDBACK_MS}
                    style={[
                        styles.answerFeedback,
                        styles.answerFeedbackLeft,
                        styles.answerFeedbackAgain,
                        { bottom: feedbackBottom },
                        { pointerEvents: 'none' },
                    ]}
                    accessibilityLiveRegion="polite"
                >
                    <CloseIcon color={colors.onAccent} size={26} />
                </AnswerFeedbackBadge>
            ) : null}
            {/* Above the redesigned reviewer's "×" feedback, which an Again that makes a leech also shows. */}
            <ReviewerLeechNotice notice={leechNotice} bottom={feedbackBottom + (newStudyScreenEnabled ? 50 : 0)} />
            {newStudyScreenEnabled ? (toolbarPosition === 'top' ? reviewerToolbar : null) : classicToolbar}

            <View
                style={[
                    styles.contentArea,
                    (settings.showStudyTopBar === false || (newStudyScreenEnabled && toolbarPosition === 'bottom')) && { paddingTop: insets.top },
                ]}
            >
            {!currentCard && deckDescription !== '' && (
                <Text style={styles.deckDescription} numberOfLines={2}>{deckDescription}</Text>
            )}

            {/* The stage is the reviewer content region. Wrapping it in WhiteboardProvider keeps
                the drawing state and toolbar accessible across card transitions without losing ink. */}
            <WhiteboardProvider
                ref={whiteboardRef}
                active={whiteboardActive}
                canDraw={currentCard !== null}
                penColor={penColorForTheme(whiteboardDeckState, isDarkTheme, {
                    light: DEFAULT_WHITEBOARD_PEN_COLOR,
                    dark: DEFAULT_WHITEBOARD_PEN_COLOR,
                })}
                onPenColorChange={handleWhiteboardPenColor}
                stylusOnly={whiteboardStylusOnly}
                onContentChange={setWhiteboardHasContent}
                onToolbarHeightChange={setWhiteboardToolbarHeight}
                onDone={handleFinishWhiteboard}
            >
                {/* The swipe responder sits above the ScrollView, not inside it: React Native's iOS
                    ScrollView yields only to a JS responder that is its ancestor, so from inside it
                    every vertical drag became a scroll and the up/down swipes never fired. */}
                <View style={styles.cardStage} {...gesturePanResponder.panHandlers}>
                {whiteboardTopInset > 0 ? (
                    // This participates in layout, so the scroll viewport itself begins below the
                    // floating toolbar. The question therefore stays unobscured even while scrolling.
                    <View style={[{ height: whiteboardTopInset }, { pointerEvents: 'none' }]} />
                ) : null}

                <ScrollView
                    ref={reviewerScrollRef}
                    style={styles.cardScroll}
                    contentContainerStyle={[
                        styles.cardArea,
                        (!currentCard || settings.centerCardContent) && styles.cardAreaCentered,
                    ]}
                    keyboardShouldPersistTaps="handled"
                    scrollEventThrottle={16}
                    onScroll={handleReviewerScroll}
                    onScrollBeginDrag={cancelAnswerScroll}
                    onLayout={handleReviewerViewportLayout}
                    onContentSizeChange={handleReviewerContentSize}
                >
                    {currentCard ? (
                        <ReviewerCardStage
                            answerScroll={answerScroll}
                            studyQueue={studyQueue}
                            cardPayload={cardPayload}
                            session={session}
                            gestures={gestures}
                            styles={styles}
                            contextCrumbs={contextCrumbs}
                            colors={colors}
                            openContextDeck={openContextDeck}
                            l={l}
                            newStudyScreenEnabled={newStudyScreenEnabled}
                            plainFrame={plainFrame}
                            settings={settings}
                            locale={locale}
                            carriedCardView={carriedCardView}
                            liveCardViewProps={liveCardViewProps}
                            liveCardViewKey={liveCardViewKey}
                            currentCard={currentCard}
                        />
                    ) : (
                        <ReviewerRestState
                            session={session}
                            navigate={navigate}
                            cardPayload={cardPayload}
                            gestures={gestures}
                            selectedDeckName={selectedDeckName}
                            styles={styles}
                            l={l}
                            locale={locale}
                            colors={colors}
                            router={router}
                            reviewerDeckTitle={reviewerDeckTitle}
                            selectedTopic={selectedTopic}
                            selectedSubject={selectedSubject}
                        />
                    )}
                </ScrollView>

                    <WhiteboardToolbar toolbarTopOffset={0} />
                </View>
            </WhiteboardProvider>

            {newStudyScreenEnabled && toolbarPosition === 'bottom' ? reviewerToolbar : null}

            {/* Just above the answer bar's line: how an automatically graded card went. */}
            {answerBar ? multipleChoiceVerdict : null}
            {answerBar}

            {Platform.OS !== 'web' && pathname === '/' && !toolsMenuVisible && !flagMenuVisible && !deckPickerVisible && !catalogUnlockVisible && !customStudyOpen && (
                <TextInput
                    ref={nativeShortcutCaptureRef}
                    value=""
                    onChangeText={() => undefined}
                    onKeyPress={(event) => {
                        const key = event.nativeEvent.key;
                        if (nativeKeyRepeatGuardRef.current.accept(key, Date.now())) handleShortcutKey(key);
                    }}
                    showSoftInputOnFocus={false}
                    caretHidden
                    autoCapitalize="none"
                    autoCorrect={false}
                    contextMenuHidden
                    accessible={false}
                    importantForAccessibility="no-hide-descendants"
                    style={styles.hardwareKeyboardCapture}
                />
            )}

            {currentCard && settings.showToolsOverlayButton && !hasFixedReviewControls && !toolsMenuVisible && !flagMenuVisible && !deckPickerVisible && !catalogUnlockVisible ? (
                <IconButton
                    style={[
                        styles.toolsOverlayButton,
                        settings.toolsOverlayPosition === 'left' ? styles.toolsOverlayLeft : styles.toolsOverlayRight,
                        { bottom: (answerBar ? answerBarHeight : Math.max(insets.bottom, 12)) + 12 },
                    ]}
                    onPress={openMoreMenu}
                    accessibilityLabel={l('Araçlar', 'Tools')}
                >
                    <GearGlyph color={colors.accent} size={22} />
                </IconButton>
            ) : null}

            </View>

            <ReviewerDialogs
                session={session}
                navigate={navigate}
                cardPayload={cardPayload}
                cardAudio={cardAudio}
                speech={speech}
                cardActions={cardActions}
                history={history}
                gestures={gestures}
                whiteboardControls={whiteboardControls}
                colors={colors}
                selectedDeckName={selectedDeckName}
                l={l}
                t={t}
                invalidateCollection={invalidateCollection}
                setSelectedDeckName={setSelectedDeckName}
                settings={settings}
            />
        </View>
    );
}

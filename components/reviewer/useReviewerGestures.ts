import type { ImperativeRouter } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { type GestureResponderEvent, Keyboard, PanResponder, View } from 'react-native';
import { getDeck, getDeckByName } from '../../lib/deckManager';
import { reviewerAddNoteDeckId } from '../../lib/reviewerAddNote';
import {
    cardFrameTapRatios,
    cardTapOnlyHidesKeyboard,
    DEFAULT_ANSWER_TAP_ACTIONS,
    DEFAULT_QUESTION_TAP_ACTIONS,
    resolveReviewSwipeAction,
    type ReviewSwipeGesture,
    reviewTapZoneAt,
    type WindowRect,
} from '../../lib/reviewerTouchControls';
import type { AppSettings, Grade, ReviewGestureAction } from '../../lib/types';
import type { AnswerCard } from './useAnswerCard';
import type { AnswerUndo } from './useAnswerUndo';
import type { CardActions } from './useCardActions';
import type { CardPayload } from './useCardPayload';
import type { CardSpeech } from './useCardSpeech';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';

interface ReviewerGesturesInput {
    cardPayload: CardPayload;
    session: ReviewerSession;
    answering: AnswerCard;
    history: AnswerUndo;
    cardActions: CardActions;
    speech: CardSpeech;
    navigate: ReviewerNavigation;
    selectedDeckName: string | null;
    router: ImperativeRouter;
    settings: AppSettings;
    width: number;
}

/**
 * Taps and swipes on the card, and the action the learner gave each.
 */
export function useReviewerGestures({
    cardPayload, session, answering, history, cardActions, speech, navigate, selectedDeckName, router,
    settings, width,
}: ReviewerGesturesInput) {
    const { renderPayload } = cardPayload;
    const { targetDeckId, currentCard, showingAnswer, setShowingAnswer, whiteboardActive } = session;
    const { answerCard } = answering;
    const { undoLast } = history;
    const { handleToggleMarkNote, handleBury, handleSuspend } = cardActions;
    const { replayAudio } = speech;
    const { openFlagMenu, openMoreMenu } = navigate;

    const handleAddNote = useCallback(() => {
        const selectedDeck = selectedDeckName ? getDeckByName(selectedDeckName) : null;
        const homeDeckId = renderPayload
            ? (renderPayload.card.odid || renderPayload.card.deckId)
            : null;
        const homeDeck = homeDeckId ? getDeck(homeDeckId) : null;
        const noteDeckId = reviewerAddNoteDeckId({ selectedDeck, homeDeck }) ?? targetDeckId;
        router.push((noteDeckId ? `/editor?deckId=${noteDeckId}` : '/editor') as any);
    }, [renderPayload, router, selectedDeckName, targetDeckId]);

    const handleEditNote = useCallback(() => {
        if (!currentCard) return;
        router.push(`/editor?cardId=${currentCard.cardId}` as any);
    }, [currentCard, router]);

    const runReviewGestureAction = useCallback((action: ReviewGestureAction) => {
        if (!currentCard || action === 'off') return;

        if (action === 'showAnswer') {
            if (!showingAnswer) setShowingAnswer(true);
            return;
        }

        const answerGrades: Partial<Record<ReviewGestureAction, Grade>> = {
            again: 1,
            hard: 2,
            good: 3,
            easy: 4,
        };
        const grade = answerGrades[action];
        if (grade) {
            // AnkiDroid answer actions flip the card first, then grade it when repeated on
            // the answer side. This prevents an unseen answer from being scored by accident.
            if (!showingAnswer) setShowingAnswer(true);
            else void answerCard(grade);
            return;
        }

        if (action === 'undo') void undoLast();
        else if (action === 'addNote') handleAddNote();
        else if (action === 'edit') handleEditNote();
        else if (action === 'mark') handleToggleMarkNote();
        else if (action === 'bury') handleBury();
        else if (action === 'suspend') handleSuspend();
        else if (action === 'replayAudio') replayAudio();
        else if (action === 'flag') openFlagMenu();
        else if (action === 'tools') openMoreMenu();
        else if (action === 'decks') router.dismissTo('/decks' as any);
    }, [
        currentCard,
        showingAnswer,
        answerCard,
        undoLast,
        handleAddNote,
        handleEditNote,
        handleToggleMarkNote,
        handleBury,
        handleSuspend,
        replayAudio,
        openFlagMenu,
        openMoreMenu,
        router,
    ]);

    // The typed answer's box below the card: whether it has focus, and when it last lost it.
    const typeAnswerFocusRef = useRef<{ focused: boolean; blurredAt: number | null }>({ focused: false, blurredAt: null });
    const handleCardTap = useCallback((xRatio: number, yRatio: number) => {
        if (!settings.ninePointTouchEnabled || !currentCard || whiteboardActive) return;
        // The tap that puts the typed answer's keyboard away does only that (the in-card box has
        // the same rule in lib/typeAnswerBridge.ts).
        if (cardTapOnlyHidesKeyboard({
            showingAnswer,
            typeAnswerFocused: typeAnswerFocusRef.current.focused,
            typeAnswerBlurredAt: typeAnswerFocusRef.current.blurredAt,
            now: Date.now(),
        })) {
            // The blur this causes is ours, so it does not hold back the next tap.
            typeAnswerFocusRef.current = { focused: false, blurredAt: null };
            Keyboard.dismiss();
            return;
        }
        const zone = reviewTapZoneAt(xRatio, yRatio);
        const actions = showingAnswer
            ? settings.answerTapActions ?? DEFAULT_ANSWER_TAP_ACTIONS
            : settings.questionTapActions ?? DEFAULT_QUESTION_TAP_ACTIONS;
        runReviewGestureAction(actions[zone]);
    }, [
        settings.ninePointTouchEnabled,
        settings.questionTapActions,
        settings.answerTapActions,
        currentCard,
        whiteboardActive,
        showingAnswer,
        runReviewGestureAction,
    ]);

    // The frame is taller than a short card's document (minimum height and padding); the document
    // reports taps on itself, and a tap on the rest of the frame lands on the same grid.
    const cardFrameRef = useRef<View>(null);
    const cardDocumentRef = useRef<View>(null);
    const handleCardFramePress = useCallback((event: GestureResponderEvent) => {
        const { pageX, pageY } = event.nativeEvent;
        const frameView = cardFrameRef.current;
        const documentView = cardDocumentRef.current;
        if (!frameView) return;
        frameView.measureInWindow((x, y, frameWidth, frameHeight) => {
            const frame = { x, y, width: frameWidth, height: frameHeight };
            const report = (cardDocument: WindowRect | null) => {
                const ratios = cardFrameTapRatios({ pageX, pageY }, frame, cardDocument);
                if (ratios) handleCardTap(ratios.xRatio, ratios.yRatio);
            };
            if (!documentView) { report(null); return; }
            documentView.measureInWindow((dx, dy, docWidth, docHeight) => report({ x: dx, y: dy, width: docWidth, height: docHeight }));
        });
    }, [handleCardTap]);

    // A finished swipe, from the pan responder or — on web, where the card is an iframe the responder
    // never sees — from the card document itself.
    const handleCardSwipe = useCallback((gesture: ReviewSwipeGesture) => {
        if (!settings.gesturesEnabled || !currentCard || whiteboardActive) return;
        const action = resolveReviewSwipeAction(gesture, {
            left: settings.swipeLeftAction ?? 'tools',
            right: settings.swipeRightAction ?? 'decks',
            up: settings.swipeUpAction ?? 'off',
            down: settings.swipeDownAction ?? 'off',
        }, width, settings.swipeSensitivity);
        if (action) runReviewGestureAction(action);
    }, [
        settings.gesturesEnabled,
        settings.swipeSensitivity,
        settings.swipeLeftAction,
        settings.swipeRightAction,
        settings.swipeUpAction,
        settings.swipeDownAction,
        currentCard,
        whiteboardActive,
        width,
        runReviewGestureAction,
    ]);

    const gesturePanResponder = useMemo(() => {
        const shouldHandleGesture = (_event: unknown, gesture: { dx: number; dy: number; x0: number }) => {
            if (!settings.gesturesEnabled || !currentCard || whiteboardActive) return false;
            const horizontal = Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.6;
            if (horizontal && Math.abs(gesture.dx) > 12) {
                return (gesture.dx > 0
                    ? settings.swipeRightAction ?? 'decks'
                    : settings.swipeLeftAction ?? 'tools') !== 'off';
            }
            const vertical = Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.6;
            // AnkiMobile reserves vertical review gestures for the screen edges so long-card
            // scrolling and text selection continue to work through the center of the card.
            const beganAtVerticalEdge = gesture.x0 <= 36 || gesture.x0 >= width - 36;
            if (vertical && beganAtVerticalEdge && Math.abs(gesture.dy) > 12) {
                return (gesture.dy > 0
                    ? settings.swipeDownAction ?? 'off'
                    : settings.swipeUpAction ?? 'off') !== 'off';
            }
            return false;
        };

        return PanResponder.create({
            onMoveShouldSetPanResponder: shouldHandleGesture,
            // A parent ScrollView normally wins vertical drags on iOS. Capture only when the user
            // explicitly assigned an up/down action; "off" keeps normal long-card scrolling intact.
            onMoveShouldSetPanResponderCapture: shouldHandleGesture,
            onPanResponderRelease: (_event, gesture) => handleCardSwipe(gesture),
        });
    }, [
        settings.gesturesEnabled,
        settings.swipeLeftAction,
        settings.swipeRightAction,
        settings.swipeUpAction,
        settings.swipeDownAction,
        currentCard,
        whiteboardActive,
        width,
        handleCardSwipe,
    ]);

    return {
        handleCardTap, handleCardSwipe, typeAnswerFocusRef, gesturePanResponder, cardFrameRef,
        handleCardFramePress, cardDocumentRef, handleAddNote, handleEditNote,
    };
}

export type ReviewerGestures = ReturnType<typeof useReviewerGestures>;

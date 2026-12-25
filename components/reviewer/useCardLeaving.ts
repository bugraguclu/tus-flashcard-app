import { useEffect } from 'react';
import { shouldClearWhiteboardForCard } from '../../lib/reviewerTimers';
import { reviewerAllowsFullScreenBackSwipe } from '../../lib/reviewerTouchControls';
import type { AppSettings } from '../../lib/types';
import { loadCardWhiteboard, saveCardWhiteboard } from '../../lib/whiteboardSession';
import type { CardAudio } from './useCardAudio';
import type { CardSpeech } from './useCardSpeech';
import type { ReviewerSession } from './useReviewerSession';

interface CardLeavingInput {
    session: ReviewerSession;
    speech: CardSpeech;
    cardAudio: CardAudio;
    settings: AppSettings;
    navigation: { setOptions: (options: { fullScreenGestureEnabled?: boolean }) => void };
}

/**
 * What changing card, side, focus or app state leaves behind: the drawing is kept with its card, and
 * sounds stop.
 */
export function useCardLeaving({ session, speech, cardAudio, settings, navigation }: CardLeavingInput): void {
    const {
        whiteboardActive, currentCard, inkedCardIdRef, whiteboardRef, targetDeckId,
        setWhiteboardHasContent, appForegrounded, reviewerFocused, showingAnswer,
    } = session;
    const { stopSpeech } = speech;
    const {
        carriedSoundGateRef, setPauseSignal, setAudioSignal, setAudioPlaybackScope,
        questionAudioActiveRef, answerAudioActiveRef, liveSoundPlayingRef,
    } = cardAudio;

    const fullScreenBackSwipe = reviewerAllowsFullScreenBackSwipe({
        gesturesEnabled: settings.gesturesEnabled,
        swipeRightAction: settings.swipeRightAction,
        whiteboardActive,
    });
    useEffect(() => {
        // Unset keeps the system default: anywhere on screen from iOS 26, the left edge before it.
        navigation.setOptions({ fullScreenGestureEnabled: fullScreenBackSwipe ? undefined : false });
    }, [navigation, fullScreenBackSwipe]);

    // The whiteboard persists ink per card during the session: advancing to another card
    // saves any drawing made on the outgoing card, and returning to a card that was not answered
    // (after a learn-ahead countdown or study timer expiry) restores its ink. Answering a card
    // clears its ink (see answerCard).
    useEffect(() => {
        const nextCardId = currentCard?.cardId ?? null;
        const prevCardId = inkedCardIdRef.current;
        if (prevCardId === nextCardId) return;

        // Save previous card's drawing if we were on a card
        if (prevCardId !== null && whiteboardRef.current) {
            const currentSnapshot = whiteboardRef.current.getSnapshot();
            saveCardWhiteboard(targetDeckId, prevCardId, currentSnapshot);
        }

        inkedCardIdRef.current = nextCardId;

        // `shouldClearWhiteboardForCard` owns this decision, and it says an empty queue is not a
        // card change: the learn-ahead countdown, a timebox checkpoint and the "all done" screen
        // all pass through null before the same card comes back, and wiping the board there was
        // destroying a drawing the learner was still using.
        if (!shouldClearWhiteboardForCard(prevCardId, nextCardId)) return;

        // The contract only returns true for a real next card, so this cannot be null here.
        const savedSnapshot = nextCardId === null ? null : loadCardWhiteboard(targetDeckId, nextCardId);
        if (savedSnapshot && savedSnapshot.strokes.length > 0) {
            whiteboardRef.current?.restoreSnapshot(savedSnapshot);
            setWhiteboardHasContent(true);
        } else {
            whiteboardRef.current?.clear();
            setWhiteboardHasContent(false);
        }
    }, [currentCard?.cardId, targetDeckId]);

    // Save ink on the current card before the app backgrounds or this screen unmounts.
    useEffect(() => {
        if (!appForegrounded && currentCard?.cardId && whiteboardRef.current) {
            saveCardWhiteboard(targetDeckId, currentCard.cardId, whiteboardRef.current.getSnapshot());
        }
    }, [appForegrounded, currentCard?.cardId, targetDeckId]);

    useEffect(() => {
        return () => {
            if (inkedCardIdRef.current !== null && whiteboardRef.current) {
                saveCardWhiteboard(targetDeckId, inkedCardIdRef.current, whiteboardRef.current.getSnapshot());
            }
        };
    }, [targetDeckId]);

    useEffect(() => stopSpeech, [stopSpeech]);
    useEffect(() => {
        if (reviewerFocused && appForegrounded) return;
        carriedSoundGateRef.current.stop();
        setPauseSignal((value) => value + 1);
    }, [reviewerFocused, appForegrounded]);


    // A stale signal must not leak into the next side/card: without this reset, the answer
    // WebView would mount with a nonzero signal (from an earlier R press) and play unasked.
    // Anki's "interrupt current audio when answering": flipping or moving to the next card
    // also stops whatever is still playing (the question WebView persists across cards).
    useEffect(() => {
        setAudioSignal(0);
        setAudioPlaybackScope(showingAnswer ? 'answer' : 'question');
        questionAudioActiveRef.current = false;
        answerAudioActiveRef.current = false;
        liveSoundPlayingRef.current = false;
        if (settings.interruptAudioOnAnswer) {
            carriedSoundGateRef.current.stop();
            setPauseSignal((value) => value + 1);
            stopSpeech();
        }
    }, [currentCard?.cardId, showingAnswer, settings.interruptAudioOnAnswer, stopSpeech]);
}

import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { interruptionCount, noteInterruption } from '../../lib/interruptions';
import { RATING_SETTLE_MS } from '../../lib/ratingPrompt';
import { requestRatingIfDue, startRatingHistory } from '../../lib/ratingPromptStore';
import { reviewerRestKind } from '../../lib/reviewerRest';
import type { ReviewerSession } from './useReviewerSession';

/**
 * Apple's rating prompt after a finished study: the learner answered cards, nothing is left to
 * study, and "Bugünlük bitti" has been in front untouched for a moment. A dialog, sheet, notice or
 * error anywhere in the visit, another deck still on offer, or leaving the screen or the app means
 * no request this time. The rules on how often are in `lib/ratingPrompt.ts`.
 */
export function useRatingPrompt(session: ReviewerSession, selectedDeckName: string | null, rolloverHour: number): void {
    const {
        loading, reviewerFocused, appForegrounded, currentCard, nextLearningDue, emptyStateDeck,
        totalDeckCards, nextDeck, undoStack, leechNotice, toolsMenuVisible, flagMenuVisible,
        deckPickerVisible, catalogUnlockVisible, customStudyOpen, filteredOptionsDeck,
    } = session;
    const enabled = Platform.OS === 'ios';
    const inFront = reviewerFocused && appForegrounded;
    const surfaceOpen = toolsMenuVisible || flagMenuVisible || deckPickerVisible || catalogUnlockVisible
        || customStudyOpen || filteredOptionsDeck !== null;
    const finished = enabled && inFront && !loading && !currentCard && !nextDeck && !surfaceOpen
        && undoStack.some((entry) => entry.kind === 'answer')
        && reviewerRestKind({ nextLearningDue, deck: emptyStateDeck, totalDeckCards, deckName: selectedDeckName }) === 'finished';
    /** The interruptions counted when a card first came to the front; null outside a visit. */
    const visitRef = useRef<number | null>(null);

    useEffect(() => {
        if (enabled && !loading) startRatingHistory();
    }, [enabled, loading]);

    // Leaving the screen or the app ends the visit; only a card in front begins one, so coming back
    // to a finished screen never asks.
    const hasCard = currentCard !== null;
    useEffect(() => {
        if (!inFront) visitRef.current = null;
        else if (hasCard && visitRef.current === null) visitRef.current = interruptionCount();
    }, [inFront, hasCard]);

    useEffect(() => {
        if (surfaceOpen || leechNotice) noteInterruption();
    }, [surfaceOpen, leechNotice]);

    useEffect(() => {
        if (!finished) return;
        let calm = true;
        const timer = setTimeout(() => {
            const visit = visitRef.current;
            visitRef.current = null;
            const uninterrupted = () => calm && interruptionCount() === visit;
            if (uninterrupted()) void requestRatingIfDue({ rolloverHour, stillCalm: uninterrupted });
        }, RATING_SETTLE_MS);
        return () => {
            calm = false;
            clearTimeout(timer);
        };
    }, [finished, rolloverHour]);
}

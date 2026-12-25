import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { StudyPosition } from '../../contexts/AppContext';
import { beginStudyActivity } from '../../lib/backupWindow';
import { loadWhiteboardDeckState } from '../../lib/whiteboardSession';
import type { ReviewerSession } from './useReviewerSession';

interface ReviewerSessionSyncInput {
    session: ReviewerSession;
    selectedDeckName: string | null;
    setStudyPosition: (position: StudyPosition) => void;
    setActiveDeckName: (name: string | null) => void;
    hasStudyScope: boolean;
}

/**
 * Keeps the session's refs, clocks, whiteboard and study position in step with its state.
 */
export function useReviewerSessionSync({
    session, selectedDeckName, setStudyPosition, setActiveDeckName, hasStudyScope,
}: ReviewerSessionSyncInput): void {
    const {
        sessionStatsRef, sessionStats, currentCardRef, currentCard, queueRef, queue,
        previousDeckScopeRef, setQueue, setCurrentCard, setShowingAnswer, setTypedAnswer,
        setOptionPick, setUndoStack, setRedoStack, setWhiteboardHasContent, whiteboardRef,
        inkedCardIdRef, loading, targetDeckId, whiteboardDeckStateRef, setWhiteboardDeckState,
        setWhiteboardActive, setWhiteboardStylusOnly, appIsActiveRef, setAppForegrounded,
        answerTimerRef, autoAdvanceTimerRef, whiteboardActiveRef, autoAdvanceInteractionRef,
    } = session;

    useEffect(() => {
        sessionStatsRef.current = sessionStats;
    }, [sessionStats]);

    useEffect(() => {
        currentCardRef.current = currentCard;
    }, [currentCard]);

    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    // A local deck switch replaces the queue exactly as the old route remount did. Do not carry
    // an exposed answer, whiteboard stroke or undo history into a different deck.
    useEffect(() => {
        if (previousDeckScopeRef.current === selectedDeckName) return;
        previousDeckScopeRef.current = selectedDeckName;
        setQueue([]);
        setCurrentCard(null);
        setShowingAnswer(false);
        setTypedAnswer('');
        setOptionPick(null);
        setUndoStack([]);
        setRedoStack([]);
        setWhiteboardHasContent(false);
        // The overlay now outlives an empty queue, so the ink has to be dropped explicitly here.
        // A deck switch is the one place it should go: the drawing belongs to the card it was made
        // over, and that card is no longer in the queue.
        whiteboardRef.current?.clear();
        inkedCardIdRef.current = null;
    }, [selectedDeckName]);

    // AnkiDroid stores the board's on/off state, stylus-only choice and pen colour per deck (MetaDB
    // `whiteboardState`), so a deck the learner left the board switched on for has it switched on
    // again on return. Keyed on the deck rather than on the scope change, so the first deck opened
    // in a session is restored too. Only the ink is not restored: it belonged to a card that is no
    // longer in front of them. Held until the collection is open, or the read would find no row and
    // settle on the defaults for good.
    const restoredWhiteboardDeckIdRef = useRef<number | null>(null);
    useEffect(() => {
        if (loading || restoredWhiteboardDeckIdRef.current === targetDeckId) return;
        restoredWhiteboardDeckIdRef.current = targetDeckId;
        const restored = loadWhiteboardDeckState(targetDeckId);
        whiteboardDeckStateRef.current = restored;
        setWhiteboardDeckState(restored);
        setWhiteboardActive(restored.enabled);
        setWhiteboardStylusOnly(restored.stylusOnly);
    }, [loading, targetDeckId]);

    // Per-card review time and Auto Advance pause when the app is inactive. Timebox intentionally
    // uses wall-clock time, matching Anki's reviewer-scoped blocks.
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            const active = nextState === 'active';
            const now = Date.now();
            appIsActiveRef.current = active;
            setAppForegrounded(active);
            answerTimerRef.current.setActive(active, now);
            autoAdvanceTimerRef.current.setActive(active && !whiteboardActiveRef.current && autoAdvanceInteractionRef.current.focused && !autoAdvanceInteractionRef.current.surfaceOpen, now);
        });
        return () => subscription.remove();
    }, []);

    // Publish the shown card's course/topic so the sidebar highlight follows the queue
    // card by card; cleared when the queue empties or the screen is left.
    useEffect(() => {
        setStudyPosition(currentCard
            ? { subject: currentCard.subject, topic: currentCard.topic }
            : null);
    }, [currentCard?.cardId, setStudyPosition]);

    useEffect(() => () => setStudyPosition(null), [setStudyPosition]);

    // Anki tracks a "current deck"; deck-aware screens (stats, the sidebar's course list) and
    // the "add to current deck" mode default to it. It follows the deck the learner *chose*,
    // never the subdeck the queue happens to be serving: in Anki only selecting a deck makes it
    // current, so studying a parent must not start filing new cards into one of its children.
    // The reviewer's own deck picker gets the queue's deck through `activeStudyDeckName` instead.
    useEffect(() => {
        if (selectedDeckName) setActiveDeckName(selectedDeckName);
    }, [selectedDeckName, setActiveDeckName]);

    // The weekly collection snapshot reads every table in one synchronous pass. Hold it while
    // this screen is the one in front of the learner; it runs as soon as focus moves away, or
    // when the app leaves the foreground. Focus rather than mount: the reviewer stays mounted
    // underneath Settings and the editor, and a backup must not be blocked by a hidden screen.
    useFocusEffect(useCallback(() => {
        if (!hasStudyScope) return;
        return beginStudyActivity();
    }, [hasStudyScope]));
}

import { useCallback } from 'react';
import {
    clearCardWhiteboard,
    saveWhiteboardDeckState,
    type WhiteboardDeckState,
    withPenColorForTheme,
} from '../../lib/whiteboardSession';
import type { ReviewerSession } from './useReviewerSession';

interface WhiteboardControlsInput {
    session: ReviewerSession;
    isDarkTheme: boolean;
}

/**
 * The whiteboard's own controls; each change is written to the deck it belongs to.
 */
export function useWhiteboardControls({ session, isDarkTheme }: WhiteboardControlsInput) {
    const {
        whiteboardDeckStateRef, setWhiteboardDeckState, targetDeckId, whiteboardActiveRef,
        setWhiteboardActive, whiteboardStylusOnlyRef, setWhiteboardStylusOnly, whiteboardRef,
        currentCard,
    } = session;

    // --- Whiteboard (AnkiDroid) ---
    // The board's preferences belong to the deck, not to the session, so every learner-made change
    // is written straight through to that deck's row. Writing here rather than mirroring the state
    // in an effect keeps the restore on a deck switch from being overwritten by its own render.
    const persistWhiteboardDeckState = useCallback((change: Partial<WhiteboardDeckState>) => {
        const next = { ...whiteboardDeckStateRef.current, ...change };
        whiteboardDeckStateRef.current = next;
        setWhiteboardDeckState(next);
        saveWhiteboardDeckState(targetDeckId, next);
    }, [targetDeckId]);
    const toggleWhiteboard = useCallback(() => {
        const enabled = !whiteboardActiveRef.current;
        setWhiteboardActive(enabled);
        persistWhiteboardDeckState({ enabled });
    }, [persistWhiteboardDeckState]);
    const toggleWhiteboardStylus = useCallback(() => {
        const stylusOnly = !whiteboardStylusOnlyRef.current;
        setWhiteboardStylusOnly(stylusOnly);
        persistWhiteboardDeckState({ stylusOnly });
    }, [persistWhiteboardDeckState]);
    const handleWhiteboardPenColor = useCallback((color: string) => {
        persistWhiteboardDeckState(withPenColorForTheme(whiteboardDeckStateRef.current, isDarkTheme, color));
    }, [persistWhiteboardDeckState, isDarkTheme]);
    // The board's own ✓ closes it the same way the overflow menu's toggle does, so it has to write
    // `enabled: false` through as well: otherwise the deck row still says "on" and the board comes
    // back by itself on the next visit. The ink is left alone here — unlike "disable whiteboard",
    // finishing a drawing is not throwing it away, and reopening the board brings it back.
    const handleFinishWhiteboard = useCallback(() => {
        setWhiteboardActive(false);
        persistWhiteboardDeckState({ enabled: false });
    }, [persistWhiteboardDeckState]);
    const handleClearWhiteboard = useCallback(() => whiteboardRef.current?.requestClear(), []);
    const handleSaveWhiteboard = useCallback(() => { void whiteboardRef.current?.save(); }, []);
    const handleDisableWhiteboard = useCallback(() => {
        whiteboardRef.current?.clear();
        if (currentCard?.cardId) {
            clearCardWhiteboard(targetDeckId, currentCard.cardId);
        }
        setWhiteboardActive(false);
        persistWhiteboardDeckState({ enabled: false });
    }, [persistWhiteboardDeckState, targetDeckId, currentCard?.cardId]);

    return {
        handleWhiteboardPenColor, handleFinishWhiteboard, toggleWhiteboard, toggleWhiteboardStylus,
        handleClearWhiteboard, handleSaveWhiteboard, handleDisableWhiteboard,
    };
}

export type WhiteboardControls = ReturnType<typeof useWhiteboardControls>;

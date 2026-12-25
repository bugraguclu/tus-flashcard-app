import { useCallback, useEffect } from 'react';
import { useReviewerDwellTimer } from '../../lib/reviewerDwellTimer';
import { shouldRunAutoAdvance } from '../../lib/reviewerTimers';
import type { AppSettings } from '../../lib/types';
import type { AnswerCard } from './useAnswerCard';
import type { AnswerTiming } from './useAnswerTiming';
import type { CardActions } from './useCardActions';
import type { ReviewerSession } from './useReviewerSession';

interface AutoAdvanceInput {
    session: ReviewerSession;
    timing: AnswerTiming;
    answering: AnswerCard;
    cardActions: CardActions;
    settings: AppSettings;
    anyAudioActive: () => boolean;
}

/**
 * Auto Advance: shows the answer, or acts on it, after the seconds the deck's preset gives.
 */
export function useAutoAdvance({ session, timing, answering, cardActions, settings, anyAudioActive }: AutoAdvanceInput): void {
    const {
        showingAnswer, setAutoAdvanceReminder, currentCard, autoAdvanceTimerRef, autoAdvanceBlocked,
        whiteboardActiveRef, autoAdvanceInteractionRef, setShowingAnswer,
    } = session;
    const { cardDeckOptions } = timing;
    const { answerCard } = answering;
    const { handleBury } = cardActions;

    // Anki Auto Advance. The preset owns the dwell times and the follow-up action; the
    // reviewer's own switch decides whether any of it runs. Zero seconds disables that half, so a
    // deck can reveal answers on its own without ever grading a card for the learner.
    const autoAdvanceSeconds = showingAnswer
        ? cardDeckOptions.secondsToShowAnswer
        : cardDeckOptions.secondsToShowQuestion;
    const autoAdvanceAction = cardDeckOptions.answerAction;
    const runAutoAdvanceAnswerAction = useCallback(() => {
        if (autoAdvanceAction === 'again') { void answerCard(1); return; }
        if (autoAdvanceAction === 'hard') { void answerCard(2); return; }
        if (autoAdvanceAction === 'good') { void answerCard(3); return; }
        // "Show reminder" deliberately leaves the card alone: it only signals that the dwell
        // time is up, which is what learners use when they want a nudge rather than a grade.
        if (autoAdvanceAction === 'showReminder') { setAutoAdvanceReminder(true); return; }
        handleBury();
    }, [autoAdvanceAction, answerCard, handleBury]);

    useEffect(() => {
        setAutoAdvanceReminder(false);
    }, [currentCard?.cardId, showingAnswer]);

    // Auto Advance yields to the learner. Upstream cancels it the moment the reviewer loses focus;
    // the whiteboard is the local equivalent of that, because ink is unsaved work: letting a dwell
    // timer answer the card mid-stroke threw the drawing away with no undo. The timer is paused
    // rather than reset, so the dwell resumes where it stopped once drawing mode is closed. The
    // per-card review stopwatch keeps running — Anki measures answering by wall clock.
    useReviewerDwellTimer(autoAdvanceTimerRef, currentCard?.cardId, showingAnswer, settings.autoAdvance, autoAdvanceSeconds, autoAdvanceBlocked);

    useEffect(() => {
        if (!settings.autoAdvance || !currentCard || autoAdvanceSeconds <= 0 || autoAdvanceBlocked) return;
        const targetMs = autoAdvanceSeconds * 1000;
        const timer = setInterval(() => {
            // The dwell timer and audio run in parallel. If audio outlasts the configured dwell,
            // act as soon as it ends; do not make the learner wait for a second full countdown.
            // Drawing blocks the action even if the dwell had elapsed before the board was opened.
            if (!shouldRunAutoAdvance(
                autoAdvanceTimerRef.current.elapsed(Date.now()),
                targetMs,
                cardDeckOptions.waitForAudio,
                anyAudioActive(),
                whiteboardActiveRef.current,
                autoAdvanceInteractionRef.current,
            )) return;
            if (!showingAnswer) {
                if (cardDeckOptions.questionAction === 'showReminder') {
                    clearInterval(timer);
                    setAutoAdvanceReminder(true);
                    return;
                }
                setShowingAnswer(true);
                return;
            }
            clearInterval(timer);
            runAutoAdvanceAnswerAction();
        }, 250);
        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        settings.autoAdvance,
        autoAdvanceBlocked,
        currentCard?.cardId,
        showingAnswer,
        autoAdvanceSeconds,
        cardDeckOptions.waitForAudio,
        cardDeckOptions.questionAction,
        runAutoAdvanceAnswerAction,
    ]);
}

import { useEffect, useMemo } from 'react';
import { getDeckConfigForDeck } from '../../lib/deckManager';
import { DEFAULT_DECK_CONFIG } from '../../lib/models';
import { answerTimerSeconds, estimateStudyMinutes, reviewerWaitingTargetMs } from '../../lib/reviewerTimers';
import { studyCardHomeDeckId } from '../../lib/studyCardRows';
import type { AppSettings } from '../../lib/types';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface AnswerTimingInput {
    session: ReviewerSession;
    studyQueue: StudyQueue;
    settings: AppSettings;
    collectionVersion: number;
    l: (turkish: string, english: string) => string;
}

/**
 * The options of the card's own deck, the on-screen answer timer, the time left for the session and
 * the countdown to the next learning card.
 */
export function useAnswerTiming({ session, studyQueue, settings, collectionVersion, l }: AnswerTimingInput) {
    const {
        currentCard, showingAnswer, setAnswerSeconds, answerTimerRef, averageAnswerMs, queueStats,
        revealGradeGuardRef, reviewerScrollRef, nextLearningDue, upcomingCardsCount, setCountdown,
    } = session;
    const { scopeSettings, buildQueue } = studyQueue;

    // Anki reads Timers, Auto Advance and the audio replay rule from the deck the card lives in,
    // not from the deck that was selected to study — a card drawn from a subdeck follows its own
    // deck's preset, and one an imported filtered deck holds follows its home deck's.
    const cardHomeDeckId = currentCard ? studyCardHomeDeckId(currentCard) : null;
    const cardDeckOptions = useMemo(() => {
        const config = cardHomeDeckId !== null
            ? getDeckConfigForDeck(cardHomeDeckId, settings.dayRolloverHour)
            : DEFAULT_DECK_CONFIG;
        return {
            autoPlayAudio: settings.autoPlayAudio && config.autoPlayAudio !== false,
            showTimer: config.showTimer === true,
            maxAnswerSecs: config.maxAnswerSecs,
            stopTimerOnAnswer: config.stopTimerOnAnswer === true,
            secondsToShowQuestion: Math.max(0, config.secondsToShowQuestion ?? 0),
            secondsToShowAnswer: Math.max(0, config.secondsToShowAnswer ?? 0),
            questionAction: config.questionAction ?? 'showAnswer',
            waitForAudio: config.waitForAudio !== false,
            answerAction: config.answerAction ?? 'bury',
            skipQuestionWhenReplayingAnswer: config.skipQuestionWhenReplayingAnswer === true,
            audioPlaybackRate: config.audioPlaybackRate ?? settings.audioPlaybackRate ?? 1.0,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cardHomeDeckId, settings.dayRolloverHour, settings.audioPlaybackRate, settings.autoPlayAudio, collectionVersion]);

    // The on-screen timer counts the same foreground-only time the review log records, and stops
    // at the deck's maximum answer seconds, exactly as the manual describes. "Stop timer on
    // answer" freezes the reading the moment the back is revealed, so the number the learner
    // sees is their recall time rather than their reading time.
    const timerFrozen = showingAnswer && cardDeckOptions.stopTimerOnAnswer;
    useEffect(() => {
        if (!currentCard || !cardDeckOptions.showTimer) {
            setAnswerSeconds(0);
            return;
        }
        const tick = () => setAnswerSeconds(answerTimerSeconds(
            answerTimerRef.current.elapsed(Date.now()),
            cardDeckOptions.maxAnswerSecs,
        ));
        tick();
        if (timerFrozen) return;
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [currentCard?.cardId, cardDeckOptions.showTimer, cardDeckOptions.maxAnswerSecs, timerFrozen]);

    // Minutes left in today's queue at the learner's recent pace (Anki's ETA next to the counts).
    const remainingMinutes = useMemo(() => {
        if (!settings.showRemainingTime || averageAnswerMs === null) return null;
        return estimateStudyMinutes(queueStats, {
            averageAnswerMs,
            learningStepCount: scopeSettings.learningSteps.length,
        });
    }, [settings.showRemainingTime, averageAnswerMs, queueStats, scopeSettings.learningSteps.length]);

    useEffect(() => {
        if (showingAnswer) revealGradeGuardRef.current.noteRevealed(Date.now());
        else revealGradeGuardRef.current.noteHidden();
    }, [showingAnswer, currentCard?.cardId]);

    useEffect(() => {
        if (!showingAnswer) return;
        // The back replaces the front. Start it at the top even if the learner had scrolled
        // deep into a long question, then let the outer reviewer scroll naturally to grades.
        requestAnimationFrame(() => reviewerScrollRef.current?.scrollTo({ y: 0, animated: false }));
    }, [showingAnswer]);

    const waitingTargetMs = useMemo(() => reviewerWaitingTargetMs({
        hasCard: Boolean(currentCard),
        nextLearningDue,
        upcomingCardsCount,
        nowMs: Date.now(),
        // Anki applies the learn ahead limit in filtered decks too, preview repeats included.
        learnAheadMinutes: scopeSettings.learnAheadMinutes,
        rolloverHour: settings.dayRolloverHour,
    }), [currentCard, nextLearningDue, upcomingCardsCount, settings.dayRolloverHour, scopeSettings.learnAheadMinutes]);

    // Rebuild queue when the next learning card becomes due or day rolls over. The newly due card joins the
    // queue behind the card currently being studied, never replacing it mid-answer.
    useEffect(() => {
        if (!waitingTargetMs) return;
        const delay = Math.max(500, waitingTargetMs - Date.now() + 300);
        if (delay <= 86_400_000) {
            const timer = setTimeout(() => buildQueue({ preserveCurrent: true, keepOrder: true }), delay);
            return () => clearTimeout(timer);
        }
    }, [waitingTargetMs, buildQueue]);

    // Update countdown for waiting state.
    useEffect(() => {
        if (!waitingTargetMs || currentCard) {
            setCountdown('');
            return;
        }

        const update = () => {
            const remaining = Math.max(0, waitingTargetMs - Date.now());
            if (remaining <= 0) {
                buildQueue();
                return;
            }
            const totalSec = Math.ceil(remaining / 1000);
            const hours = Math.floor(totalSec / 3600);
            const min = Math.floor((totalSec % 3600) / 60);
            const sec = totalSec % 60;
            if (hours > 0) {
                setCountdown(`${hours}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`);
            } else if (min > 0) {
                setCountdown(`${min}:${String(sec).padStart(2, '0')}`);
            } else {
                setCountdown(l(`${sec}sn`, `${sec}s`));
            }
        };

        update();
        const timer = setInterval(update, 1000);
        return () => clearInterval(timer);
    }, [waitingTargetMs, currentCard, buildQueue, l]);

    return {
        cardDeckOptions, remainingMinutes,
    };
}

export type AnswerTiming = ReturnType<typeof useAnswerTiming>;

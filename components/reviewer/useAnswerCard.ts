import type { ImperativeRouter } from 'expo-router';
import { useCallback } from 'react';
import { nextRolloverMs } from '../../lib/ankiState';
import { commitCollectionWrite } from '../../lib/collectionWrite';
import { alert, choose } from '../../lib/confirm';
import { completeFilteredCard, getDeckByName, restoreFilteredCard, setFilteredPreviewDue } from '../../lib/deckManager';
import { rebuildLoadBalancer } from '../../lib/loadBalancerSession';
import { getAnkiCard } from '../../lib/noteManager';
import {
    advanceQueueAfterAnswer,
    coordinatePostAnswerQueueRefresh,
    countsAfterAnswer,
    shouldRebuildAfterAnswer,
} from '../../lib/reviewerQueueRefresh';
import { todayLocalYMD } from '../../lib/scheduler';
import { answerStudyCard, undoAnswer } from '../../lib/studyRepository';
import { checkTimeboxAfterAnswer } from '../../lib/timebox';
import type { AppSettings, Grade } from '../../lib/types';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { clearCardWhiteboard } from '../../lib/whiteboardSession';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface AnswerCardInput {
    session: ReviewerSession;
    studyQueue: StudyQueue;
    settings: AppSettings;
    selectedDeckName: string | null;
    l: (turkish: string, english: string) => string;
    markSchedulingStale: () => void;
    router: ImperativeRouter;
}

/**
 * Grades the card in front: writes the answer, puts it on the undo stack and brings up the next card.
 */
export function useAnswerCard({
    session, studyQueue, settings, selectedDeckName, l, markSchedulingStale, router,
}: AnswerCardInput) {
    const {
        currentCard, isMutatingRef, lastGradeTapAtRef, revealGradeGuardRef, setAnswerFeedback,
        answerTimerRef, setUndoStack, setRedoStack, setShowingAnswer, setLeechNotice, inkedCardIdRef,
        whiteboardRef, setWhiteboardHasContent, targetDeckId, timeboxTrackerRef, setStudyAheadCardIds,
        scheduledRefreshRef, queueRef, setQueue, setCurrentCard, setNextLearningDue, setQueueStats,
        setTypedAnswer, setOptionPick, appIsActiveRef, answersSinceRefreshRef, queue,
    } = session;
    const {
        previewMode, buildQueue, refreshSessionStats, scopeSettings, learningComesDueAtRef,
        learningAheadIdsRef, scheduleFullRefresh,
    } = studyQueue;

    const answerCard = useCallback(async (grade: Grade) => {
        if (!currentCard || isMutatingRef.current) return;
        const now = Date.now();
        const doubleTapGuard = settings.answerDoubleTapMs ?? 200;
        if (now - lastGradeTapAtRef.current < doubleTapGuard) return;
        if (!revealGradeGuardRef.current.canGrade(now, doubleTapGuard)) return;
        lastGradeTapAtRef.current = now;
        isMutatingRef.current = true;

        try {
            if (settings.showAnswerFeedback !== false) {
                try {
                    const Haptics = require('expo-haptics');
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                } catch { /* haptics unavailable */ }
            }
            if (settings.showAnswerFeedback !== false && grade === 1) {
                setAnswerFeedback({ nonce: Date.now() });
            }

            const elapsed = answerTimerRef.current.elapsed(Date.now());

            const activeFilteredDeck = selectedDeckName ? getDeckByName(selectedDeckName) : null;
            const previewDeck = previewMode && activeFilteredDeck?.isFiltered ? activeFilteredDeck : null;
            let result;
            try {
                const previousPreviewDue = previewDeck?.filteredPreviewDue?.[String(currentCard.cardId)] ?? null;
                result = await commitCollectionWrite(() => answerStudyCard(currentCard.cardId, grade, settings, elapsed, {
                    ...(previewDeck
                        ? { preview: { delays: previewDeck.previewDelays } }
                        : { filtered: Boolean(activeFilteredDeck?.isFiltered) }),
                    // The session bookkeeping commits with the answer itself, so a crash can never
                    // leave an answered card unfinished in its filtered deck.
                    inTransaction: (outcome) => {
                        if (previewDeck) {
                            setFilteredPreviewDue(previewDeck.id, currentCard.cardId, outcome.previewDueMs);
                            if (outcome.previewDueMs === null) completeFilteredCard(previewDeck.id, currentCard.cardId);
                        } else if (activeFilteredDeck?.isFiltered && !outcome.isLearning) {
                            completeFilteredCard(activeFilteredDeck.id, currentCard.cardId);
                        }
                    },
                }), (answered) => {
                    undoAnswer(answered.previousAnkiCard, answered.reviewLogId, answered.sideEffects);
                    rebuildLoadBalancer(settings.dayRolloverHour);
                    if (activeFilteredDeck?.isFiltered) restoreFilteredCard(activeFilteredDeck.id, currentCard.cardId);
                    if (previewDeck) setFilteredPreviewDue(previewDeck.id, currentCard.cardId, previousPreviewDue);
                });
            } catch (e) {
                // The card can vanish under us when the collection is replaced (backup restore,
                // import) while this screen holds a stale queue. Resync instead of crashing;
                // the undo stack refers to the old collection, so it must go too.
                console.warn('[Study] answer failed, rebuilding queue:', e);
                if (!getAnkiCard(currentCard.cardId)) {
                    setUndoStack([]);
                    setRedoStack([]);
                    setShowingAnswer(false);
                    buildQueue();
                }
                alert(l('Kayıt başarısız', 'Save failed'), userFacingErrorMessage(e,
                    l('Yanıt kaydedilemedi. Lütfen tekrar dene.', 'Could not save the answer. Please try again.')));
                return;
            }
            // The leech action may have suspended the card, which then leaves the session: say so.
            if (result.leeched) setLeechNotice({ nonce: Date.now(), suspended: result.suspended });

            // A preview answer that set a delay: when the card is due again.
            let previewRequeueAt: number | null = null;
            if (previewDeck) {
                // The deck holds the card back until its delay has run, or retires it when the
                // answer finished its preview, as Anki's preview-repeat queue does.
                const previousDueMs = previewDeck.filteredPreviewDue?.[String(currentCard.cardId)] ?? null;
                previewRequeueAt = result.previewDueMs ?? null;
                const finished = previewRequeueAt === null;

                setRedoStack([]);
                setUndoStack((prev) => [
                    ...prev.slice(-29),
                    {
                        kind: 'answer',
                        cardId: currentCard.cardId,
                        reviewLogId: result.reviewLogId,
                        previousSnapshot: result.previousAnkiCard,
                        sideEffects: result.sideEffects,
                        filteredDeckId: finished ? previewDeck.id : undefined,
                        preview: { deckId: previewDeck.id, delays: previewDeck.previewDelays, previousDueMs },
                        grade,
                        answerTimeMs: elapsed,
                        filtered: true,
                        answeredSnapshot: getAnkiCard(currentCard.cardId) ?? undefined,
                    },
                ]);
            } else {
                // A filtered deck is a build snapshot, not a live saved search. Once a card has
                // finished its learning/relearning steps, retire it from this build so background
                // queue refreshes and app restarts cannot deal the same completed card again.
                const completesFilteredCard = Boolean(activeFilteredDeck?.isFiltered && (
                    result.updatedCard.state.status !== 'learning'
                ));
                // Normal reviews commit to undo stack and revlog.
                setRedoStack([]);
                setUndoStack((prev) => [
                    ...prev.slice(-29),
                    {
                        kind: 'answer',
                        cardId: currentCard.cardId,
                        reviewLogId: result.reviewLogId,
                        previousSnapshot: result.previousAnkiCard,
                        sideEffects: result.sideEffects,
                        filteredDeckId: completesFilteredCard ? activeFilteredDeck?.id : undefined,
                        grade,
                        answerTimeMs: elapsed,
                        filtered: Boolean(activeFilteredDeck?.isFiltered),
                        answeredSnapshot: getAnkiCard(currentCard.cardId) ?? undefined,
                    },
                ]);
            }

            // The answered question is finished with: like AnkiDroid, the board starts clean on
            // the card's next appearance (after Again it would otherwise sit over the question)
            // and its stored ink is dropped instead of piling up for every card ever drawn on.
            if (inkedCardIdRef.current === currentCard.cardId) {
                whiteboardRef.current?.clear();
                setWhiteboardHasContent(false);
            }
            clearCardWhiteboard(targetDeckId, currentCard.cardId);

            // The review log row is already committed, so re-reading it gives exact numbers
            // (reviewed / passed / new-introduced) with no drift to hand-maintain.
            const nextStats = refreshSessionStats();
            // Do not publish a React context update here. Count-heavy screens consume this
            // passive scheduler revision when they become visible again.
            markSchedulingStale();

            // Anki checks Timebox only after a repetition has completed. The answered card stays
            // on screen while the learner chooses, so the next card (and its audio) cannot start
            // behind the checkpoint dialog. The answer's own bookkeeping is done first, so it holds
            // when the learner finishes there.
            const keepStudying = await checkTimeboxAfterAnswer({
                tracker: timeboxTrackerRef.current,
                limitMinutes: settings.timeboxMinutes ?? 0,
                // A study-ahead id is a one-shot pass: once this card has been answered it must
                // earn its way back onto the queue through its own (possibly still-running) timer,
                // not keep resurfacing forever just because it was under the button's window. The
                // pass outlives this screen, so Finish must not leave the id behind either.
                completeRepetition: () => setStudyAheadCardIds((prev) => (
                    prev.includes(currentCard.cardId) ? prev.filter((id) => id !== currentCard.cardId) : prev
                )),
                ask: (checkpoint) => {
                    if (scheduledRefreshRef.current) {
                        clearTimeout(scheduledRefreshRef.current);
                        scheduledRefreshRef.current = null;
                    }
                    return choose(
                        l('Zaman kutusu', 'Timebox'),
                        l(
                            `${checkpoint.minutes} dakikada ${checkpoint.cards} kart çalıştın. Devam yeni bir süre başlatır; Bitir seni deste listesine götürür.`,
                            `You studied ${checkpoint.cards} ${checkpoint.cards === 1 ? 'card' : 'cards'} in ${checkpoint.minutes} ${checkpoint.minutes === 1 ? 'minute' : 'minutes'}. Continue starts a new block; Finish takes you to the deck list.`,
                        ),
                        l('Devam', 'Continue'),
                        l('Bitir', 'Finish'),
                    );
                },
            });
            if (!keepStudying) {
                setShowingAnswer(false);
                router.dismissTo('/decks' as any);
                return;
            }

            // Incremental queue update: pop current card, optionally reinsert if still due now.
            const nowMs = Date.now();

            // Computed outside a state updater: a setter called from inside one runs during the
            // next render, after (and over) whatever the immediate rebuild below just chose.
            // Preview (Anki): a button with a delay brings the card back only once that delay
            // has run, so the card waits on the deck's preview schedule instead of re-entering the
            // queue now. A zero delay — always the case for Easy — retires it from the session.
            const step = advanceQueueAfterAnswer({
                // The ref, not this render's value: the Timebox dialog above awaits, and a
                // background rebuild may have replaced the queue meanwhile.
                queue: queueRef.current,
                answeredCardId: currentCard.cardId,
                updatedCard: result.updatedCard,
                nowMs,
                today: todayLocalYMD(new Date(nowMs), settings.dayRolloverHour),
                learnAheadMs: Math.max(0, scopeSettings.learnAheadMinutes || 0) * 60_000,
                preview: previewMode,
            });
            setQueue(step.queue);
            queueRef.current = step.queue;
            setCurrentCard(step.currentCard);

            // Preview answers leave the card's schedule alone, so the waiting card would be
            // invisible to the in-memory check; its delay has to drive the rebuild timer directly.
            const futureLearningDue = [step.nextLearningDue, previewRequeueAt]
                .filter((value): value is number => value !== null);
            // Only update nextLearningDue if we found future learning cards in memory.
            // When empty, defer to buildQueue which queries the full DB for any learning cards
            // from earlier answers that are no longer in the in-memory queue.
            if (futureLearningDue.length > 0) {
                setNextLearningDue(Math.min(...futureLearningDue));
            }
            const knownLearningDues = [learningComesDueAtRef.current, ...futureLearningDue]
                .filter((value): value is number => value !== null);
            learningComesDueAtRef.current = knownLearningDues.length > 0 ? Math.min(...knownLearningDues) : null;

            // Learning counts up to the learn-ahead limit, as the rebuilt queue counts it: a card
            // waiting on its 10-minute step is today's workload; one moved to a day-long step is not.
            const answeredStatus = currentCard.state.status;
            setQueueStats((prev) => countsAfterAnswer(prev, {
                answeredStatus,
                updatedCard: result.updatedCard,
                nowMs,
                today: todayLocalYMD(new Date(nowMs), settings.dayRolloverHour),
                endOfDayMs: nextRolloverMs(nowMs, settings.dayRolloverHour),
                learnAheadMs: Math.max(0, scopeSettings.learnAheadMinutes || 0) * 60_000,
            }));

            setShowingAnswer(false);
            setTypedAnswer('');
            setOptionPick(null);
            // Reset here as well as in the card-id effect. A single-card queue can
            // immediately deal the same id again after "Again", so its id does not change.
            answerTimerRef.current.reset(Date.now(), appIsActiveRef.current);

            answersSinceRefreshRef.current += 1;
            // Always do a full DB rebuild when the queue empties — the in-memory queue
            // may not contain learning cards from earlier answers that are still waiting.
            coordinatePostAnswerQueueRefresh(
                shouldRebuildAfterAnswer({
                    queueLengthBefore: queue.length,
                    queueLengthAfter: step.queue.length,
                    answersSinceRebuild: answersSinceRefreshRef.current,
                    learningComesDueAt: learningComesDueAtRef.current,
                    nextCardIsLearningAhead: step.currentCard !== null
                        && learningAheadIdsRef.current.has(step.currentCard.cardId),
                    nowMs,
                }),
                {
                    refreshImmediately: () => buildQueue({
                        newCardsStudiedToday: nextStats.newCardsToday,
                        keepOrder: true,
                        answeredCardId: currentCard.cardId,
                    }),
                    scheduleDeferredRefresh: () => scheduleFullRefresh(15000, nextStats.newCardsToday),
                },
            );
        } finally {
            isMutatingRef.current = false;
        }
    }, [
        currentCard,
        settings,
        scopeSettings.learnAheadMinutes,
        previewMode,
        selectedDeckName,
        buildQueue,
        markSchedulingStale,
        queue.length,
        scheduleFullRefresh,
        refreshSessionStats,
        l,
        router,
        targetDeckId,
    ]);

    return {
        answerCard,
    };
}

export type AnswerCard = ReturnType<typeof useAnswerCard>;

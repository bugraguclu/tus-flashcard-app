import { useCallback, useEffect } from 'react';
import { commitCollectionWrite } from '../../lib/collectionWrite';
import { alert } from '../../lib/confirm';
import { completeFilteredCard, restoreFilteredCard, setFilteredPreviewDue } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import { rebuildLoadBalancer } from '../../lib/loadBalancerSession';
import { getAnkiCard } from '../../lib/noteManager';
import { type ReviewerOpChange, reviewerOpChangesScheduling } from '../../lib/reviewerUndo';
import { answerUndoCheck, checkReviewerOpStep, commitReviewerOpStep, replayAnswerOptions } from '../../lib/reviewerUndoSteps';
import { noticeDuration } from '../../lib/responseTime';
import { leechNoticeText } from './ReviewerLeechNotice';
import { answerStudyCard, undoAnswer } from '../../lib/studyRepository';
import type { AppSettings } from '../../lib/types';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { ANSWER_FEEDBACK_MS } from './reviewerScreen';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface AnswerUndoInput {
    session: ReviewerSession;
    studyQueue: StudyQueue;
    l: (turkish: string, english: string) => string;
    invalidateCollection: (change?: CollectionChange) => void;
    markSchedulingStale: () => void;
    settings: AppSettings;
}

/**
 * Undo and redo of answers and of card operations, and the notices an answer leaves for a moment.
 */
export function useAnswerUndo({
    session, studyQueue, l, invalidateCollection, markSchedulingStale, settings,
}: AnswerUndoInput) {
    const {
        answerFeedback, setAnswerFeedback, leechNotice, setLeechNotice, setUndoStack, setRedoStack,
        undoStack, isMutatingRef, redoStack,
    } = session;
    const { buildQueue, focusCardIdRef, refreshSessionStats } = studyQueue;

    useEffect(() => {
        if (!answerFeedback) return;
        const timer = setTimeout(() => setAnswerFeedback(null), ANSWER_FEEDBACK_MS);
        return () => clearTimeout(timer);
    }, [answerFeedback]);

    useEffect(() => {
        if (!leechNotice) return;
        const timer = setTimeout(() => setLeechNotice(null), noticeDuration(leechNoticeText(leechNotice.suspended, l)));
        return () => clearTimeout(timer);
    }, [leechNotice, l]);

    /**
     * Step across a non-answer operation in either direction.
     *
     * Undo and redo are the same write with the two snapshot sides swapped, so both share this.
     * An action that changed scheduling re-gathers the queue the way Anki's reviewer does after
     * an operation that touched the study queues; one that only changed a note redraws the card
     * in place, leaving a revealed answer revealed.
     */
    const applyReviewerOp = useCallback(async (change: ReviewerOpChange, direction: 'undo' | 'redo'): Promise<boolean> => {
        // A step whose card was rescheduled elsewhere is refused whole: restoring part of its
        // scheduling would write a card state no answer could produce.
        const check = checkReviewerOpStep(change, direction);
        if (check !== 'ok') {
            setUndoStack([]);
            setRedoStack([]);
            if (check === 'conflict') {
                alert(
                    direction === 'undo' ? l('Geri alınamadı', 'Cannot undo') : l('Yinelenemedi', 'Cannot redo'),
                    l('Bu kart sonradan başka bir yerde yeniden zamanlandı. Geri alma geçmişi temizlendi.',
                        'This card was rescheduled elsewhere afterwards. The undo history was cleared.'),
                );
            }
            buildQueue({ resetCounter: false, preserveCurrent: true });
            return false;
        }
        // One savepoint holds every row of the step, and only a flushed write moves it between
        // the stacks; a failure leaves the step where it was so it can be tried again.
        await commitReviewerOpStep(change, direction);
        invalidateCollection({ keepsStudyQueue: !reviewerOpChangesScheduling(change) });
        if (reviewerOpChangesScheduling(change)) {
            // Undoing a bury or suspend shows that card again.
            if (direction === 'undo' && change.before.cards.length > 0) focusCardIdRef.current = change.before.cards[0].id;
            markSchedulingStale();
            buildQueue({ resetCounter: false, preserveCurrent: true });
        }
        return true;
    }, [invalidateCollection, markSchedulingStale, buildQueue, l]);

    const refuseStaleAnswerStep = useCallback((check: 'gone' | 'conflict', direction: 'undo' | 'redo') => {
        console.warn(`[Study] ${direction} target ${check}, clearing stale undo stack.`);
        setUndoStack([]);
        setRedoStack([]);
        if (check === 'conflict') {
            alert(
                l('Geri alınamadı', 'Cannot undo'),
                l('Bu kart sonradan başka bir yerde yeniden zamanlandı. Geri alma geçmişi temizlendi.',
                    'This card was rescheduled elsewhere afterwards. The undo history was cleared.'),
            );
        }
        buildQueue();
    }, [buildQueue, l]);

    const undoLast = useCallback(async () => {
        // Same re-entrancy guard as answerCard: repeated Ctrl+Z presses would pop two
        // stack entries while actually undoing the same answer twice.
        if (undoStack.length === 0 || isMutatingRef.current) return;
        isMutatingRef.current = true;
        // The notice describes the answer being taken back: an undone leech is no longer suspended.
        setLeechNotice(null);

        try {
            const undo = undoStack[undoStack.length - 1];

            if (undo.kind === 'op') {
                if (await applyReviewerOp(undo, 'undo')) {
                    setUndoStack((prev) => prev.slice(0, -1));
                    setRedoStack((prev) => [...prev.slice(-29), undo]);
                }
                return;
            }

            // If the collection was replaced (backup restore, import) the snapshot belongs to
            // a card that no longer exists — drop the stale stack instead of resurrecting it.
            // A card rescheduled elsewhere since the answer is refused the same way.
            const check = answerUndoCheck(undo.cardId, undo.answeredSnapshot);
            if (check !== 'ok') {
                refuseStaleAnswerStep(check, 'undo');
                return;
            }

            // One transaction takes back the card, its review-log row, the siblings this answer
            // buried and any leech tag it added — Anki's single "Undo Answer Card" operation.
            await commitCollectionWrite(() => {
                undoAnswer(undo.previousSnapshot, undo.reviewLogId, undo.sideEffects);
                if (undo.filteredDeckId) restoreFilteredCard(undo.filteredDeckId, undo.cardId);
                if (undo.preview) setFilteredPreviewDue(undo.preview.deckId, undo.cardId, undo.preview.previousDueMs);
            });
            setUndoStack((prev) => prev.slice(0, -1));
            setRedoStack((prev) => [...prev.slice(-29), undo]);

            // Deleting the revlog row already reverted the day's numbers; re-read them.
            focusCardIdRef.current = undo.cardId;
            const restoredStats = refreshSessionStats();
            markSchedulingStale();
            // Anki puts the card back on top of the queue it had, without building it again.
            buildQueue({ newCardsStudiedToday: restoredStats.newCardsToday, keepOrder: true });
        } catch (error) {
            alert(l('Kayıt başarısız', 'Save failed'), userFacingErrorMessage(error,
                l('Geri alma kaydedilemedi. Lütfen tekrar dene.', 'Could not save undo. Please try again.')));
        } finally {
            isMutatingRef.current = false;
        }
    }, [undoStack, buildQueue, markSchedulingStale, refreshSessionStats, applyReviewerOp, refuseStaleAnswerStep, l]);

    const redoLast = useCallback(async () => {
        if (redoStack.length === 0 || isMutatingRef.current) return;
        isMutatingRef.current = true;

        try {
            const redo = redoStack[redoStack.length - 1];

            if (redo.kind === 'op') {
                if (await applyReviewerOp(redo, 'redo')) {
                    setRedoStack((prev) => prev.slice(0, -1));
                    setUndoStack((prev) => [...prev.slice(-29), redo]);
                }
                return;
            }

            // Redo replays the answer on the card as undo left it; anything else means the card
            // moved on in the meantime.
            const redoCheck = answerUndoCheck(redo.cardId, redo.previousSnapshot);
            if (redoCheck !== 'ok') {
                refuseStaleAnswerStep(redoCheck, 'redo');
                return;
            }

            // The replayed answer keeps the filtered context of the original one, so an early
            // review in a filtered deck is scheduled (and logged) as early again.
            const result = await commitCollectionWrite(() => answerStudyCard(redo.cardId, redo.grade, settings, redo.answerTimeMs, {
                ...replayAnswerOptions(redo),
                inTransaction: (outcome) => {
                    if (redo.preview) setFilteredPreviewDue(redo.preview.deckId, redo.cardId, outcome.previewDueMs);
                    if (redo.filteredDeckId) completeFilteredCard(redo.filteredDeckId, redo.cardId);
                },
            }), (answered) => {
                undoAnswer(answered.previousAnkiCard, answered.reviewLogId, answered.sideEffects);
                rebuildLoadBalancer(settings.dayRolloverHour);
                if (redo.filteredDeckId) restoreFilteredCard(redo.filteredDeckId, redo.cardId);
                if (redo.preview) setFilteredPreviewDue(redo.preview.deckId, redo.cardId, redo.preview.previousDueMs);
            });

            if (result.leeched) setLeechNotice({ nonce: Date.now(), suspended: result.suspended });
            setRedoStack((prev) => prev.slice(0, -1));
            setUndoStack((prev) => [
                ...prev.slice(-29),
                {
                    kind: 'answer',
                    cardId: redo.cardId,
                    reviewLogId: result.reviewLogId,
                    previousSnapshot: result.previousAnkiCard,
                    // The replayed answer buries and tags on its own terms; never reuse the
                    // captures from the answer this redo replaces.
                    sideEffects: result.sideEffects,
                    filteredDeckId: redo.filteredDeckId,
                    preview: redo.preview,
                    grade: redo.grade,
                    answerTimeMs: redo.answerTimeMs,
                    filtered: redo.filtered,
                    answeredSnapshot: getAnkiCard(redo.cardId) ?? undefined,
                },
            ]);

            const restoredStats = refreshSessionStats();
            markSchedulingStale();
            buildQueue({ newCardsStudiedToday: restoredStats.newCardsToday, keepOrder: true });
        } catch (error) {
            alert(l('Kayıt başarısız', 'Save failed'), userFacingErrorMessage(error,
                l('Yineleme kaydedilemedi. Lütfen tekrar dene.', 'Could not save redo. Please try again.')));
        } finally {
            isMutatingRef.current = false;
        }
    }, [redoStack, settings, buildQueue, markSchedulingStale, refreshSessionStats, applyReviewerOp, refuseStaleAnswerStep, l]);

    return {
        undoLast, redoLast,
    };
}

export type AnswerUndo = ReturnType<typeof useAnswerUndo>;

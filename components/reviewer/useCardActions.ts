import type { ImperativeRouter } from 'expo-router';
import { useCallback } from 'react';
import type { useI18n } from '../../hooks/useI18n';
import { parseDueRange, setSelectedDueDate } from '../../lib/browserSelection';
import { isCatalogCard, isCatalogNote } from '../../lib/catalogProtection';
import { alert, choose } from '../../lib/confirm';
import { getDeck } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import type { CardFlag, ReviewLog } from '../../lib/models';
import {
    deleteNote,
    getAnkiCard,
    getCardsForNote,
    getNote,
    isNoteMarked,
    setCardFlag,
    setNoteTags,
    toggleNoteMark,
} from '../../lib/noteManager';
import { canonifyTags, sameTagSet } from '../../lib/noteTags';
import { captureReviewerOpState, type ReviewerOpName } from '../../lib/reviewerUndo';
import { rememberSetDueDateInput } from '../../lib/setDueDateDefaults';
import {
    getResetCardDefaults,
    type ResetCardOptions,
    resetCardsToNew,
    setCardBuried,
    setCardSuspended,
} from '../../lib/studyRepository';
import type { AppSettings } from '../../lib/types';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface CardActionsInput {
    session: ReviewerSession;
    studyQueue: StudyQueue;
    settings: AppSettings;
    markSchedulingStale: () => void;
    invalidateCollection: (change?: CollectionChange) => void;
    router: ImperativeRouter;
    l: (turkish: string, english: string) => string;
    t: ReturnType<typeof useI18n>['t'];
}

/**
 * What the ••• and flag menus do to the card in front, each as an operation Undo can take back.
 */
export function useCardActions({
    session, studyQueue, settings, markSchedulingStale, invalidateCollection, router, l, t,
}: CardActionsInput) {
    const { setUndoStack, setRedoStack, currentCard, targetDeckId, setFilteredOptionsDeck } = session;
    const { buildQueue } = studyQueue;

    /**
     * Run a reviewer action as an undoable operation, the way Anki runs every one of them.
     *
     * The rows the action will touch are read before and after it runs, and both sides go onto
     * the same stack the answers use — so Undo steps back through "Bury Card" and "Answer Card"
     * in the order they happened instead of skipping to the last answer. Starting a new operation
     * ends the redo branch, as performing anything does in Anki.
     */
    const recordUndoableOp = useCallback((
        op: ReviewerOpName,
        cardIds: number[],
        noteIds: number[],
        mutate: () => (ReviewLog | null)[] | void,
    ) => {
        const before = captureReviewerOpState(cardIds, noteIds);
        const written = mutate() ?? [];
        setUndoStack((prev) => [
            ...prev.slice(-29),
            { kind: 'op', op, before, after: captureReviewerOpState(cardIds, noteIds, written) },
        ]);
        setRedoStack([]);
    }, []);

    const handleSuspend = useCallback(() => {
        if (!currentCard) return;
        recordUndoableOp('suspendCard', [currentCard.cardId], [], () => {
            setCardSuspended(currentCard.cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleBury = useCallback(() => {
        if (!currentCard) return;
        recordUndoableOp('buryCard', [currentCard.cardId], [], () => {
            setCardBuried(currentCard.cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    // --- Card options menu (Anki-style) ---

    const handleToggleSuspendCard = useCallback(() => {
        if (!currentCard) return;
        const suspend = !currentCard.state.suspended;
        recordUndoableOp(suspend ? 'suspendCard' : 'unsuspendCard', [currentCard.cardId], [], () => {
            setCardSuspended(currentCard.cardId, suspend, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleFlag = useCallback((flag: CardFlag) => {
        if (!currentCard) return;
        recordUndoableOp('setFlag', [currentCard.cardId], [], () => {
            setCardFlag(currentCard.cardId, flag);
        });
        // Anki leaves its study queue alone for a flag and only redraws the card.
        invalidateCollection({ keepsStudyQueue: true });
    }, [currentCard, invalidateCollection, recordUndoableOp]);

    const handleResetCard = useCallback((options: ResetCardOptions) => {
        if (!currentCard) return;
        recordUndoableOp('forgetCard', [currentCard.cardId], [], () => resetCardsToNew([currentCard.cardId], options, 'reviewer'));
        markSchedulingStale();
        buildQueue();
    }, [currentCard, markSchedulingStale, buildQueue, recordUndoableOp]);
    const loadResetCardDefaults = useCallback(() => getResetCardDefaults('reviewer'), []);

    const handleSetDueDate = useCallback((spec: string) => {
        if (!currentCard) return;
        const range = parseDueRange(spec);
        if (!range) return;
        rememberSetDueDateInput('reviewer', spec);
        recordUndoableOp('setDueDate', [currentCard.cardId], [], () => (
            setSelectedDueDate([currentCard.cardId], range, settings)
        ));
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleSaveTags = useCallback((raw: string) => {
        if (!currentCard) return;
        const note = getNote(currentCard.noteId);
        if (!note) return;
        const tags = canonifyTags(raw);
        // Saving the tags the note already has changes nothing, so it leaves no Undo entry either.
        if (sameTagSet(note.tags, tags)) return;
        // The editor's tag-only write: it never touches the fields, and it keeps the search index's
        // subject and topic, which come from the tags, in step with the note.
        recordUndoableOp('updateTags', [], [currentCard.noteId], () => {
            setNoteTags(currentCard.noteId, tags);
        });
        // A tag edit changes note text, not scheduling. Anki redraws the card in place for that,
        // so the queue is left alone here and a revealed answer stays revealed.
        invalidateCollection({ keepsStudyQueue: true });
    }, [currentCard, invalidateCollection, recordUndoableOp]);

    const handleDeckOptions = useCallback(() => {
        const deckId = currentCard ? (getAnkiCard(currentCard.cardId)?.deckId ?? targetDeckId) : targetDeckId;
        if (!deckId) return;
        // Anki opens the options of the card's current deck; for a card in a filtered deck that is
        // the filtered deck itself, whose options are its searches and order.
        const deck = getDeck(deckId);
        if (deck?.isFiltered) {
            setFilteredOptionsDeck(deck);
            return;
        }
        router.push(`/deck-options?deckId=${deckId}&scope=deck` as any);
    }, [currentCard, targetDeckId, router]);

    const handleCardInfo = useCallback(() => {
        if (!currentCard) return;
        router.push(`/card-info?cardId=${currentCard.cardId}` as any);
    }, [currentCard, router]);

    const handleToggleMarkNote = useCallback(() => {
        if (!currentCard) return;
        const note = getNote(currentCard.noteId);
        if (!note) return;
        recordUndoableOp(isNoteMarked(note) ? 'unmarkNote' : 'markNote', [], [currentCard.noteId], () => {
            toggleNoteMark(currentCard.noteId);
        });
        invalidateCollection({ keepsStudyQueue: true });
    }, [currentCard, invalidateCollection, recordUndoableOp]);

    const handleBuryNote = useCallback(() => {
        if (!currentCard) return;
        const siblingIds = getCardsForNote(currentCard.noteId).map((card) => card.id);
        recordUndoableOp('buryNote', siblingIds, [], () => {
            for (const cardId of siblingIds) setCardBuried(cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleSuspendNote = useCallback(() => {
        if (!currentCard) return;
        const siblingIds = getCardsForNote(currentCard.noteId).map((card) => card.id);
        recordUndoableOp('suspendNote', siblingIds, [], () => {
            for (const cardId of siblingIds) setCardSuspended(cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleDeleteNote = useCallback(() => {
        if (!currentCard) return;
        if (isCatalogCard(currentCard.cardId) || isCatalogNote(currentCard.noteId)) {
            alert(l('Korumalı Kart', 'Protected Card'), l('Dahili TUS kartları silinemez.', 'Built-in TUS cards cannot be deleted.'));
            return;
        }
        const deletion = deleteNote(currentCard.noteId);
        invalidateCollection();
        buildQueue();
        // The same one-shot Undo the editor and deck list offer after a deletion.
        void choose(l('Not silindi', 'Note Deleted'), l(`${deletion.cardCount} kart silindi.`, `${deletion.cardCount} cards deleted.`), l('Geri al', 'Undo'), l('Bitti', 'Done')).then((undo) => {
            if (!undo) return;
            try { deletion.undo(); invalidateCollection(); buildQueue(); }
            catch (error) { alert(t('common.error'), userFacingErrorMessage(error, l('Silme geri alınamadı.', 'Could not undo deletion.'))); }
        });
    }, [currentCard, invalidateCollection, buildQueue, l, t]);

    return {
        handleBury, handleToggleMarkNote, handleSuspend, handleFlag, handleDeckOptions,
        handleToggleSuspendCard, loadResetCardDefaults, handleResetCard, handleSetDueDate,
        handleCardInfo, handleBuryNote, handleSuspendNote, handleDeleteNote, handleSaveTags,
    };
}

export type CardActions = ReturnType<typeof useCardActions>;

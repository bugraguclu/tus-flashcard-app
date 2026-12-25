import { useCallback, useMemo } from 'react';
import { isCatalogCard, isCatalogNote } from '../../lib/catalogProtection';
import { getDeck, getDeckByName } from '../../lib/deckManager';
import { previewDelaySecondsForGrade } from '../../lib/filteredDeckOptions';
import type { SupportedLocale } from '../../lib/i18n';
import { loadBalancerForCard } from '../../lib/loadBalancerSession';
import type { CardFlag } from '../../lib/models';
import { isMultipleChoiceNoteType, multipleChoiceAnswerValue, multipleChoiceAutoGrade } from '../../lib/multipleChoiceNoteType';
import { getAnkiCard, getCardsForNote, getNote, getNoteType, isNoteMarked } from '../../lib/noteManager';
import { formatPreviewDelay, localizeButtonTimes } from '../../lib/reviewerIntervalLabels';
import { schedulerForSettings, withClassicReviewContext } from '../../lib/scheduler';
import { parseNotePayload, studyCardHomeDeckId } from '../../lib/studyCardRows';
import { getWaitingLearningCardIds, resolveSettingsForDeck } from '../../lib/studyRepository';
import type { AppSettings } from '../../lib/types';
import type { ReviewerSession } from './useReviewerSession';
import type { StudyQueue } from './useStudyQueue';

interface CardPayloadInput {
    session: ReviewerSession;
    studyQueue: StudyQueue;
    selectedSubject: string | null;
    selectedTopic: string | null;
    selectedDeckName: string | null;
    locale: SupportedLocale;
    settings: AppSettings;
    collectionVersion: number;
}

/**
 * What the card in front is drawn from: its note, type and decks, its flag and mark, the intervals on
 * the grade buttons, and how a multiple-choice pick went.
 */
export function useCardPayload({
    session, studyQueue, selectedSubject, selectedTopic, selectedDeckName, locale, settings,
    collectionVersion,
}: CardPayloadInput) {
    const { setStudyAheadCardIds, setStudyAheadPass, currentCard, optionPick } = session;
    const { previewMode } = studyQueue;

    // Snapshot every learning card in this scope still waiting on its step timer, and force
    // just those ids into the queue. A fresh press adds any newly-waiting ids on top of ones
    // already captured (and not yet answered) rather than replacing the list outright.
    const handleStudyAhead = useCallback(() => {
        const waitingIds = getWaitingLearningCardIds({ selectedSubject, selectedTopic, selectedDeckName });
        setStudyAheadCardIds((prev) => Array.from(new Set([...prev, ...waitingIds])));
        setStudyAheadPass((pass) => pass + 1);
    }, [selectedSubject, selectedTopic, selectedDeckName, setStudyAheadCardIds]);

    const getPreview = useCallback(() => {
        if (!currentCard) return null;
        if (previewMode) {
            const activeDeck = selectedDeckName ? getDeckByName(selectedDeckName) : null;
            const delayFor = (grade: number) => previewDelaySecondsForGrade(activeDeck?.previewDelays, grade);
            const formatDelay = (sec: number) => formatPreviewDelay(sec, locale);
            return {
                again: formatDelay(delayFor(1)),
                hard: formatDelay(delayFor(2)),
                good: formatDelay(delayFor(3)),
                easy: formatDelay(delayFor(4)),
            };
        }
        // The labels have to be produced with the card's own preset: learning steps, maximum
        // interval and the FSRS parameters all live there (its home deck's, for a card an imported
        // filtered deck holds), not on the collection defaults.
        const cardSettings = resolveSettingsForDeck(studyCardHomeDeckId(currentCard), settings);
        const scheduler = schedulerForSettings(cardSettings);
        // The load balancer can move a review day, so the labels ask it exactly as the answer will.
        const nowMs = Date.now();
        const balancer = loadBalancerForCard({
            id: currentCard.cardId,
            reps: currentCard.state.repetition,
            noteId: currentCard.noteId,
            deckId: currentCard.deckId,
            odid: currentCard.rawCard?.odid ?? 0,
        }, cardSettings.dayRolloverHour, nowMs);
        return localizeButtonTimes(
            scheduler.previewIntervals(withClassicReviewContext(currentCard.state, Boolean(selectedDeckName && getDeckByName(selectedDeckName)?.isFiltered)), cardSettings, nowMs, { balancer }),
            locale,
        );
    }, [currentCard, settings, previewMode, selectedDeckName, locale]);

    const renderPayload = useMemo(() => {
        if (!currentCard) return null;
        const card = getAnkiCard(currentCard.cardId);
        if (!card) return null;
        const note = getNote(card.noteId);
        if (!note) return null;
        const noteType = getNoteType(note.noteTypeId);
        if (!noteType) return null;
        const deck = getDeck(card.deckId);
        // The deck a card belongs to: its home deck while it visits a filtered deck.
        const homeDeck = card.odid ? getDeck(card.odid) : deck;
        return { card, note, noteType, deck, homeDeck };
    }, [currentCard?.cardId, collectionVersion]);
    // Settings › Answer buttons: a multiple-choice card graded from the option picked, behind one
    // Continue button instead of the four grades.
    const multipleChoiceGrading = settings.multipleChoiceAutoGrade && renderPayload && isMultipleChoiceNoteType(renderPayload.noteType)
        ? multipleChoiceAutoGrade(optionPick, multipleChoiceAnswerValue(renderPayload.noteType, renderPayload.note.fields))
        : null;
    const multipleChoiceGrade = multipleChoiceGrading?.grade ?? null;

    const currentNoteMarked = renderPayload ? isNoteMarked(renderPayload.note) : false;
    const isCurrentCardCatalog = useMemo(
        () => (renderPayload ? isCatalogCard(renderPayload.card) || isCatalogNote(renderPayload.note) : false),
        [renderPayload],
    );
    const hasSiblingCards = useMemo(
        () => (renderPayload ? getCardsForNote(renderPayload.note.id).length > 1 : false),
        [renderPayload],
    );
    // The header's course and topic are read from the note as it stands now, so a tag edit made
    // from the ••• menu shows at once instead of waiting for the queue to be rebuilt.
    const cardContext = useMemo(
        () => (renderPayload ? parseNotePayload(renderPayload.note, renderPayload.noteType) : null),
        [renderPayload],
    );
    // renderPayload re-reads the card on every dataVersion bump, so a flag set through the
    // options menu or Ctrl+1-7 shows up here immediately.
    const currentFlag = (renderPayload?.card.flags ?? 0) as CardFlag;

    return {
        renderPayload, multipleChoiceGrade, multipleChoiceGrading, getPreview, cardContext,
        currentFlag, currentNoteMarked, handleStudyAhead, hasSiblingCards, isCurrentCardCatalog,
    };
}

export type CardPayload = ReturnType<typeof useCardPayload>;

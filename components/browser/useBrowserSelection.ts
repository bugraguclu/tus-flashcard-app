import { useCallback, useMemo } from 'react';
import { cardIdsInSelectionOrder, expandSelectedCardsToNotes } from '../../lib/browserSelection';
import { isCatalogCard, isCatalogNote } from '../../lib/catalogProtection';
import { getDeck } from '../../lib/deckManager';
import type { Note } from '../../lib/models';
import type { BrowserCards } from './useBrowserCards';
import type { BrowserScope } from './useBrowserScope';
import type { BrowserState } from './useBrowserState';

interface BrowserSelectionInput {
    view: BrowserState;
    cards: BrowserCards;
    scope: BrowserScope;
}

/**
 * The selected cards and notes, and what a preview of them shows.
 */
export function useBrowserSelection({ view, cards, scope }: BrowserSelectionInput) {
    const {
        setSelectionMode, setSelectedCardIds, setCurrentSelectedCardId, setShowSelectionMenu,
        selectedCardIds, currentSelectedCardId, tableMode, imagePreview, previewIndex,
    } = view;
    const { filteredCards, noteById } = cards;
    const { noteTypes, deckById } = scope;

    const closeSelection = useCallback(() => {
        setSelectionMode(false);
        setSelectedCardIds(new Set());
        setCurrentSelectedCardId(null);
        setShowSelectionMenu(false);
    }, []);

    const toggleCardSelection = useCallback((cardId: number) => {
        setCurrentSelectedCardId(cardId);
        setSelectedCardIds((current) => {
            const next = new Set(current);
            if (next.has(cardId)) next.delete(cardId);
            else next.add(cardId);
            return next;
        });
    }, []);

    const selectAllVisible = useCallback(() => {
        setSelectionMode(true);
        setSelectedCardIds(new Set(filteredCards.map((card) => card.cardId)));
        setCurrentSelectedCardId(filteredCards[0]?.cardId ?? null);
    }, [filteredCards]);

    const selectedCards = useMemo(
        () => filteredCards.filter((card) => selectedCardIds.has(card.cardId)),
        [filteredCards, selectedCardIds],
    );
    const selectedCardsDeckName = useMemo(() => {
        if (selectedCards.length === 0) return null;
        const firstCard = selectedCards[0];
        return firstCard?.deckId ? getDeck(firstCard.deckId)?.name ?? null : null;
    }, [selectedCards]);
    const selectedActionCardIds = useMemo(() => {
        const ids = selectedCards.map((card) => card.cardId);
        const orderedIds = currentSelectedCardId === null || !selectedCardIds.has(currentSelectedCardId)
            ? ids
            : [currentSelectedCardId, ...ids.filter((cardId) => cardId !== currentSelectedCardId)];
        return tableMode === 'notes' ? expandSelectedCardsToNotes(orderedIds) : orderedIds;
    }, [selectedCards, selectedCardIds, currentSelectedCardId, tableMode]);
    // Reposition and Reset number the cards in the order they were selected, as Anki's browser
    // hands them over; only the toggles above lead with the current card.
    const selectionOrderCardIds = useMemo(() => {
        const ids = cardIdsInSelectionOrder(selectedCardIds, selectedCards.map((card) => card.cardId));
        return tableMode === 'notes' ? expandSelectedCardsToNotes(ids) : ids;
    }, [selectedCards, selectedCardIds, tableMode]);
    const selectedNoteIds = useMemo(
        () => [...new Set(selectedCards.map((card) => card.noteId))],
        [selectedCards],
    );
    const selectedNotes = useMemo(
        () => selectedNoteIds.map((noteId) => noteById.get(noteId)).filter((note): note is Note => note !== undefined),
        [selectedNoteIds, noteById],
    );
    const selectedNoteTypeIds = useMemo(
        () => [...new Set(selectedNotes.map((note) => note.noteTypeId))],
        [selectedNotes],
    );
    const hasCatalogCardsSelected = useMemo(
        () => selectedCards.some((card) => isCatalogCard(card.cardId)),
        [selectedCards],
    );
    const hasCatalogNotesSelected = useMemo(
        () => selectedNoteIds.some((noteId) => isCatalogNote(noteId)),
        [selectedNoteIds],
    );
    const imagePreviewNote = imagePreview?.rawNote ?? (imagePreview ? noteById.get(imagePreview.noteId) : null);
    const imagePreviewNoteType = imagePreviewNote ? noteTypes.find(type => type.id === imagePreviewNote.noteTypeId) : null;
    const imagePreviewPayload = imagePreviewNote && imagePreviewNoteType && imagePreview?.rawCard
        ? { note: imagePreviewNote, noteType: imagePreviewNoteType, card: imagePreview.rawCard } : null;
    const previewCard = previewIndex === null ? null : selectedCards[previewIndex] ?? null;
    const previewNote = previewCard ? noteById.get(previewCard.noteId) ?? null : null;
    const previewNoteType = previewNote ? noteTypes.find((type) => type.id === previewNote.noteTypeId) ?? null : null;
    const previewRawCard = previewCard?.rawCard ?? null;
    const previewDeck = previewCard ? deckById.get(previewCard.deckId) ?? null : null;

    return {
        selectedNotes, closeSelection, selectedActionCardIds, hasCatalogCardsSelected,
        hasCatalogNotesSelected, toggleCardSelection, selectedNoteIds, selectAllVisible,
        selectionOrderCardIds, previewDeck, previewNote, previewNoteType, previewRawCard,
        selectedCards, selectedNoteTypeIds, imagePreviewPayload, selectedCardsDeckName,
    };
}

export type BrowserSelection = ReturnType<typeof useBrowserSelection>;

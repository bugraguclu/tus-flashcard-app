/** What the study screen rests on when no card is in front. */
export type ReviewerRestKind = 'waiting' | 'filteredEmpty' | 'missingDeck' | 'emptyDeck' | 'finished';

export function reviewerRestKind(input: {
    nextLearningDue: number | null;
    deck: { isFiltered?: boolean; filteredDeckEmpty?: boolean } | null;
    totalDeckCards: number;
    /** The deck the screen was asked for; null studies every deck. */
    deckName?: string | null;
}): ReviewerRestKind {
    const { nextLearningDue, deck, totalDeckCards, deckName } = input;
    if (nextLearningDue) return 'waiting';
    if (deck?.isFiltered && deck.filteredDeckEmpty) return 'filteredEmpty';
    if (deckName && !deck) return 'missingDeck';
    if (totalDeckCards === 0 && !deck?.isFiltered) return 'emptyDeck';
    return 'finished';
}

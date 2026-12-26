/** What the study screen rests on when no card is in front. */
export type ReviewerRestKind = 'waiting' | 'filteredEmpty' | 'emptyDeck' | 'finished';

export function reviewerRestKind(input: {
    nextLearningDue: number | null;
    deck: { isFiltered?: boolean; filteredDeckEmpty?: boolean } | null;
    totalDeckCards: number;
}): ReviewerRestKind {
    const { nextLearningDue, deck, totalDeckCards } = input;
    if (nextLearningDue) return 'waiting';
    if (deck?.isFiltered && deck.filteredDeckEmpty) return 'filteredEmpty';
    if (totalDeckCards === 0 && !deck?.isFiltered) return 'emptyDeck';
    return 'finished';
}

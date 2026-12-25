/**
 * Which web view shows a card in the reviewer: cards with the same id share one.
 *
 * On iPhone a web view brings its own WebContent process, and starting one for every card left the
 * card blank for about half a second after each grade. One view that loads card after card shows the
 * next card as quickly as it shows an answer.
 *
 * - A card answered by typing inside the card keeps a view of its own: whether the keyboard may open
 *   by itself is settled when the view is created.
 * - In a browser the card is an iframe, which is cheap to replace, so every card gets a new one.
 */
export function reviewerCardViewId(cardId: number | null, platform: string, typeAnswerInCard: boolean): string {
    if (cardId === null) return 'none';
    if (platform !== 'ios') return String(cardId);
    return typeAnswerInCard ? `type-${cardId}` : 'shared';
}

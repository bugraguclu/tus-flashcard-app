import type { DeckTreeNode } from './deckTree';

export interface NextDeckToStudy {
    name: string;
    /** New, learning and review cards waiting today, as the deck list counts them. */
    waiting: number;
}

const waitingIn = (node: DeckTreeNode) => node.newCount + node.learnCount + node.reviewCount;

/**
 * The deck to offer when the one being studied is finished for today, so the finished screen
 * ends on a next step instead of a way out.
 *
 * `nodes` is the whole deck tree flattened in the deck list's order. The offer is the next deck
 * below the current one on the same level (a finished subject leads to the next subject, a
 * finished parent to the next parent), wrapping round to the ones above it; when that level has
 * nothing left, the first deck anywhere that still has cards. A deck above the current one is
 * never offered: its count is the unfinished siblings', and those are offered by name.
 */
export function nextDeckToStudy(nodes: readonly DeckTreeNode[], currentDeckName: string | null): NextDeckToStudy | null {
    if (!currentDeckName) return null;
    const at = nodes.findIndex((node) => node.deck.name === currentDeckName);
    if (at < 0) return null;
    const current = nodes[at];
    const eligible = (node: DeckTreeNode) => waitingIn(node) > 0
        && node.deck.name !== currentDeckName
        && !currentDeckName.startsWith(`${node.deck.name}::`)
        && !node.deck.name.startsWith(`${currentDeckName}::`);
    const inTurn = [...nodes.slice(at + 1), ...nodes.slice(0, at)].filter(eligible);
    const next = inTurn.find((node) => node.depth === current.depth)
        // The most specific deck first: a parent's count repeats its children's.
        ?? inTurn.find((node) => !node.children.some((child) => waitingIn(child) > 0));
    return next ? { name: next.deck.name, waiting: waitingIn(next) } : null;
}

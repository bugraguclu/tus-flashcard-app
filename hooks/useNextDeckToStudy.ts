import { useMemo } from 'react';
import { buildDeckTree, flattenDeckTree, getAllDecks, getCardCountsByDeck } from '../lib/deckManager';
import { nextDeckToStudy, type NextDeckToStudy } from '../lib/nextDeckToStudy';
import type { AppSettings } from '../lib/types';

/**
 * The deck the reviewer's finished screen offers next, counted the way the deck list counts
 * (limits included). It is read only while that screen is up (`active`), never per answer.
 */
export function useNextDeckToStudy(
    deckName: string | null,
    active: boolean,
    revision: unknown,
    settings: Pick<AppSettings, 'dayRolloverHour' | 'learnAheadMinutes' | 'limitsStartFromTop'>,
): NextDeckToStudy | null {
    const { dayRolloverHour, learnAheadMinutes, limitsStartFromTop } = settings;
    return useMemo(() => {
        if (!active || !deckName) return null;
        try {
            const counts = getCardCountsByDeck(Date.now(), dayRolloverHour, learnAheadMinutes);
            const tree = buildDeckTree(getAllDecks(), counts, dayRolloverHour, { limitsStartFromTop: limitsStartFromTop === true });
            return nextDeckToStudy(flattenDeckTree(tree, true), deckName);
        } catch {
            // No offer is the safe answer; the finished screen keeps its other buttons.
            return null;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active, deckName, revision, dayRolloverHour, learnAheadMinutes, limitsStartFromTop]);
}

import { expect, it } from 'vitest';
import fixture from '../test/fixtures/anki-26.09-search.json';
import { compileCardMatcher, type CardSearchContext } from './cardSearchMatch';
import { SearchSyntaxError } from './searchQuery';

// Recorded from Anki 26.09.3 by scripts/anki-oracle/search_parity.py.
const cards: CardSearchContext[] = fixture.cards.map((card) => ({
    ...card,
    cardId: card.id,
    noteId: card.id,
    text: card.fieldList.join('\x1f'),
    fields: { Front: card.fieldList[0], Back: card.fieldList[1] },
    templateOrd: 0,
    factor: 0,
    filteredDeckNames: card.filteredDeckNames ?? [],
}));

// Text searches fold the case of every letter here and read I, İ, ı and i as one (foldSearchCase);
// Anki folds ASCII only. These recorded queries are the ones that difference reaches: each finds
// what Anki finds plus the cards that differ only by the case of a non-ASCII letter.
const WIDER_THAN_ANKI: Record<string, number[]> = {
    'BÖBREK': [2, 3, 4],
    'Çınar': [7, 8],
    'çınar': [7, 8],
    'IŞIK': [7, 8],
    'ışık': [7, 8],
    'CAFÉ': [9, 16],
};

const found = (query: string) => {
    const matches = compileCardMatcher(query, fixture.meta);
    return cards.filter((card) => matches?.(card) ?? true).map((card) => card.cardId);
};

it.each(Object.entries(fixture.matches).filter(([query]) => !(query in WIDER_THAN_ANKI)))(
    'returns the same cards as Anki for %j',
    (query, expected) => { expect(found(query)).toEqual(expected); },
);

it.each(Object.entries(WIDER_THAN_ANKI))('finds Anki\'s cards and their other-case twins for %j', (query, expected) => {
    const anki = (fixture.matches as Record<string, number[]>)[query];
    expect(found(query)).toEqual(expected);
    expect(expected).toEqual(expect.arrayContaining(anki));
});

it.each(fixture.invalid)('rejects %j like Anki', (query) => {
    expect(() => compileCardMatcher(query, fixture.meta)).toThrow(SearchSyntaxError);
});

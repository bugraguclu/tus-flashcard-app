import { describe, expect, it } from 'vitest';
import type { DeckTreeNode } from './deckTree';
import { nextDeckToStudy } from './nextDeckToStudy';

function node(name: string, counts: [number, number, number], children: DeckTreeNode[] = []): DeckTreeNode {
    return {
        deck: { id: name.length, name } as DeckTreeNode['deck'],
        children,
        depth: name.split('::').length - 1,
        newCount: counts[0], learnCount: counts[1], reviewCount: counts[2], totalCards: 10,
    };
}

/** Two parents with their subjects, in the deck list's order. */
function tree(counts: Record<string, [number, number, number]>): DeckTreeNode[] {
    const of = (name: string) => counts[name] ?? [0, 0, 0];
    const anatomi = node('Temel::Anatomi', of('Temel::Anatomi'));
    const fhe = node('Temel::FHE', of('Temel::FHE'));
    const dahiliye = node('Klinik::Dahiliye', of('Klinik::Dahiliye'));
    return [node('Temel', of('Temel'), [anatomi, fhe]), anatomi, fhe, node('Klinik', of('Klinik'), [dahiliye]), dahiliye];
}

describe('nextDeckToStudy', () => {
    it('offers the next subject on the same level', () => {
        const nodes = tree({ Temel: [4, 0, 0], 'Temel::FHE': [3, 0, 1], Klinik: [5, 0, 0], 'Klinik::Dahiliye': [5, 0, 0] });
        expect(nextDeckToStudy(nodes, 'Temel::Anatomi')).toEqual({ name: 'Temel::FHE', waiting: 4 });
    });

    it('wraps round to a deck above the finished one', () => {
        const nodes = tree({ Temel: [2, 0, 0], 'Temel::Anatomi': [2, 0, 0] });
        expect(nextDeckToStudy(nodes, 'Temel::FHE')).toEqual({ name: 'Temel::Anatomi', waiting: 2 });
    });

    it('leads a finished parent to the next parent, not into its subjects', () => {
        const nodes = tree({ Klinik: [0, 1, 6], 'Klinik::Dahiliye': [0, 1, 6] });
        expect(nextDeckToStudy(nodes, 'Temel')).toEqual({ name: 'Klinik', waiting: 7 });
    });

    it('never offers the parent of the finished deck, whose count is its other subjects', () => {
        const nodes = tree({ Temel: [0, 0, 0], Klinik: [5, 0, 0], 'Klinik::Dahiliye': [5, 0, 0] });
        expect(nextDeckToStudy(nodes, 'Temel::Anatomi')).toEqual({ name: 'Klinik::Dahiliye', waiting: 5 });
    });

    it('offers nothing when every deck is done, or outside a deck', () => {
        expect(nextDeckToStudy(tree({}), 'Temel::Anatomi')).toBeNull();
        expect(nextDeckToStudy(tree({ Klinik: [1, 0, 0] }), null)).toBeNull();
        expect(nextDeckToStudy(tree({ Klinik: [1, 0, 0] }), 'Silinmiş')).toBeNull();
    });
});

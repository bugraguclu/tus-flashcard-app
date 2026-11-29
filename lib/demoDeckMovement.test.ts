import { describe, expect, it } from 'vitest';
import { planDemoDeckMove, projectDemoDeckMoves, projections } from '../website/src/scripts/demoDeckMoveState';
const decks = [
    { id: 'catalog', parent: null, locked: true },
    { id: 'catalog-child', parent: 'catalog', locked: true },
    { id: 'a', parent: null, locked: false },
    { id: 'a-child', parent: 'a', locked: false },
    { id: 'b', parent: null, locked: false },
];
describe('tablet demo mirrors the app move rules', () => {
    it('refuses catalog sources, catalog destinations and cycles without touching input', () => {
        const before = structuredClone(decks);
        expect(planDemoDeckMove(decks, 'catalog', { parent: 'a' })).toBeNull();
        expect(planDemoDeckMove(decks, 'catalog-child', { parent: null })).toBeNull();
        expect(planDemoDeckMove(decks, 'a', { parent: 'catalog' })).toBeNull();
        expect(planDemoDeckMove(decks, 'a', { parent: 'a-child' })).toBeNull();
        expect(planDemoDeckMove(decks, 'a', { parent: null, anchor: 'catalog', placement: 'before' })).toBeNull();
        expect(decks).toEqual(before);
    });
    it('moves a personal subtree under a parent and back to the top level', () => {
        const nested = planDemoDeckMove(decks, 'a', { parent: 'b' })!;
        expect(nested.find((deck) => deck.id === 'a')?.parent).toBe('b');
        expect(nested.find((deck) => deck.id === 'a-child')?.parent).toBe('a');
        expect(planDemoDeckMove(nested, 'a', { parent: null })!.find((deck) => deck.id === 'a')?.parent).toBeNull();
        expect(nested.filter((deck) => deck.locked)).toEqual(decks.filter((deck) => deck.locked));
    });
    it('places personal decks above and below a sibling through the same path', () => {
        const before = planDemoDeckMove(decks, 'b', { parent: null, anchor: 'a', placement: 'before' })!;
        expect(before.findIndex((deck) => deck.id === 'b')).toBeLessThan(before.findIndex((deck) => deck.id === 'a'));
        const after = planDemoDeckMove(before, 'b', { parent: null, anchor: 'a', placement: 'after' })!;
        expect(after.findIndex((deck) => deck.id === 'b')).toBeGreaterThan(after.findIndex((deck) => deck.id === 'a'));
    });
    it('keeps picker hierarchy, depths and order in sync with moves without mutating caller choices', () => {
        const root = {} as HTMLElement;
        const choices = [{ id: 'a', title: 'A' }, { id: 'child', title: 'Child', parentId: 'a' }, { id: 'b', title: 'B' }];
        projections.set(root, { parents: new Map([['a', 'b']]), order: ['b', 'a', 'child'] });
        const shown = projectDemoDeckMoves(root, choices);
        expect(shown.map((deck) => [deck.id, deck.depth])).toEqual([['b', 0], ['a', 1], ['child', 2]]);
        expect(choices[0]).toEqual({ id: 'a', title: 'A' });
    });
});

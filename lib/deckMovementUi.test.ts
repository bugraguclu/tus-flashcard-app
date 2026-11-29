import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ push: vi.fn(), alert: vi.fn(), confirm: vi.fn(), move: vi.fn(), moved: vi.fn() }));
vi.mock('expo-router', () => ({ useRouter: () => ({ push: h.push }) }));
vi.mock('../hooks/useI18n', () => ({ useI18n: () => ({ l: (tr: string) => tr }) }));
vi.mock('../constants/theme', () => ({ useThemeColors: () => ({}) }));
vi.mock('../components/DeckPickerModal', () => ({ default: 'Picker' }));
vi.mock('./catalogProtection', () => ({ isCatalogDeck: (deck: any) => Boolean(deck.catalogPack) }));
vi.mock('./confirm', () => ({ alert: h.alert, confirm: h.confirm }));
vi.mock('./deckManager', () => ({ moveDeckUnder: h.move, getAllDecks: () => [own, child, target, catalog], createDeck: vi.fn() }));
import { useDeckMovement, DECK_MOVEMENT_SETTINGS_ROUTE } from '../components/decks/useDeckMovement';
import type { Deck } from './models';
const own = { id: 2, name: 'A' } as Deck;
const child = { id: 3, name: 'A::Child' } as Deck;
const target = { id: 4, name: 'B' } as Deck;
const catalog = { id: 80, name: 'TUS Kartları', catalogPack: 'pack' } as Deck;
let api: ReturnType<typeof useDeckMovement>;
let renderer: TestRenderer.ReactTestRenderer;
function Harness({ enabled }: { enabled: boolean }) { api = useDeckMovement(enabled, h.moved); return api.picker; }
function render(enabled = false) { act(() => { renderer = TestRenderer.create(React.createElement(Harness, { enabled })); }); }
beforeAll(() => { (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true; });
beforeEach(() => vi.clearAllMocks());
afterEach(() => { act(() => renderer.unmount()); });
it('offers one button directly to the opt-in row, without starting a move', () => {
    render(); expect(api.allow(own)).toBe(false);
    expect(h.confirm.mock.calls[0][0]).toBe('Destelerini taşıma kapalı');
    h.confirm.mock.calls[0][2]();
    expect(h.push).toHaveBeenCalledWith(DECK_MOVEMENT_SETTINGS_ROUTE);
    expect(h.move).not.toHaveBeenCalled();
});
it.each([false, true])('catalog lock takes precedence with movement enabled=%s', (enabled) => {
    render(enabled); expect(api.allow(catalog)).toBe(false);
    expect(h.alert).toHaveBeenCalledWith('Bu deste taşınamaz', 'TUS Kartları destelerini taşıyamazsınız.');
    expect(h.confirm).not.toHaveBeenCalled(); expect(h.move).not.toHaveBeenCalled();
});
it('offers only safe parents and uses the existing repository path for a menu move', () => {
    render(true); act(() => api.open(own));
    const picker = renderer.root.findByType('Picker' as any);
    expect(picker.props.decks).toEqual([target]);
    h.move.mockReturnValueOnce('B::A');
    act(() => picker.props.onSelect('B'));
    expect(h.move).toHaveBeenCalledWith(own.id, 'B');
    expect(h.moved).toHaveBeenCalledWith('A', 'B::A');
    expect(renderer.root.findByType('Picker' as any).props.visible).toBe(false);
});
it('supports a menu move back to the top level', () => {
    render(true); act(() => api.open(child));
    h.move.mockReturnValueOnce('Child');
    act(() => renderer.root.findByType('Picker' as any).props.onSelect(null));
    expect(h.move).toHaveBeenCalledWith(child.id, null);
});

import React, { useLayoutEffect } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'web' }));
vi.mock('react-native', () => ({ Platform: platform }));

import { useCardContentHeight } from '../hooks/useCardContentHeight';

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
beforeEach(() => { platform.OS = 'web'; });

const seen: (number | null)[] = [];

/** Safari's order: the frame's document loads, and is measured, inside the frame's own effect. */
function Frame({ card, measured, report }: { card: string; measured: number | null; report: (height: number) => void }) {
    useLayoutEffect(() => { if (measured !== null) report(measured); }, [card, measured, report]);
    return null;
}

function Card({ card, measured }: { card: string; measured: number | null }) {
    const [height, setHeight] = useCardContentHeight(card);
    seen.push(height);
    return React.createElement(Frame, { card, measured, report: setHeight });
}

function show(...cards: { card: string; measured: number | null }[]): number | null {
    seen.length = 0;
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => { renderer = TestRenderer.create(React.createElement(Card, cards[0])); });
    for (const next of cards.slice(1)) act(() => renderer.update(React.createElement(Card, next)));
    act(() => renderer.unmount());
    return seen.at(-1)!;
}

describe('the height of the card on screen', () => {
    it('keeps a measurement that arrives before the effects around the frame run', () => {
        expect(show({ card: '1:0', measured: 480 })).toBe(480);
        expect(show({ card: '1:0', measured: 480 }, { card: '2:0', measured: 150 })).toBe(150);
    });

    it('starts the next card unmeasured in a browser, and keeps the last height on iPhone', () => {
        expect(show({ card: '1:0', measured: 480 }, { card: '2:0', measured: null })).toBeNull();
        platform.OS = 'ios';
        expect(show({ card: '1:0', measured: 480 }, { card: '2:0', measured: null })).toBe(480);
    });
});

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWebContentRecovery } from '../hooks/useWebContentRecovery';
import { reviewerCardViewId } from './reviewerCardView';

/**
 * iOS ends a WebView's content process to reclaim memory, and the view stays blank until something
 * loads it again. Seen on iOS 26.5: with the process gone the card was an empty box for good.
 */
describe('a WebView whose content process iOS ended', () => {
    let view: ReturnType<typeof useWebContentRecovery>;
    const Harness = () => { view = useWebContentRecovery(); return null; };

    beforeEach(() => {
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
        vi.useFakeTimers();
        act(() => { TestRenderer.create(React.createElement(Harness)); });
    });
    afterEach(() => { vi.useRealTimers(); });

    const terminate = () => {
        let recovered = false;
        act(() => { recovered = view.recover(); });
        return recovered;
    };

    it('is mounted again under a new key each time', () => {
        expect(view.attempt).toBe(0);
        expect(terminate()).toBe(true);
        expect(view.attempt).toBe(1);
        vi.advanceTimersByTime(60_000);
        expect(terminate()).toBe(true);
        expect(view.attempt).toBe(2);
    });

    it('stops when the document itself keeps ending the process, and tries again later', () => {
        expect([terminate(), terminate(), terminate(), terminate()]).toEqual([true, true, true, false]);
        expect(view.attempt).toBe(3);
        vi.advanceTimersByTime(20_001);
        expect(terminate()).toBe(true);
    });
});

describe('the web view a card is shown in', () => {
    it('is one view for card after card on iPhone', () => {
        expect(reviewerCardViewId(11, 'ios', false)).toBe(reviewerCardViewId(12, 'ios', false));
    });

    it('is its own for a card typed into, and for every card in a browser', () => {
        expect(reviewerCardViewId(11, 'ios', true)).not.toBe(reviewerCardViewId(12, 'ios', true));
        expect(reviewerCardViewId(11, 'ios', true)).not.toBe(reviewerCardViewId(11, 'ios', false));
        expect(reviewerCardViewId(11, 'web', false)).not.toBe(reviewerCardViewId(12, 'web', false));
    });
});

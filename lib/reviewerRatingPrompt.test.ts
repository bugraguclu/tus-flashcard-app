// The moment the study screen asks for a rating: after a finished study, undisturbed.
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ os: 'ios', request: vi.fn(async (_options: { stillCalm: () => boolean }) => true), start: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { get OS() { return h.os; } } }));
vi.mock('./ratingPromptStore', () => ({ requestRatingIfDue: h.request, startRatingHistory: h.start }));

import { useRatingPrompt } from '../components/reviewer/useRatingPrompt';
import type { ReviewerSession } from '../components/reviewer/useReviewerSession';
import { noteInterruption } from './interruptions';
import { RATING_SETTLE_MS } from './ratingPrompt';

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });

const studying = {
    loading: false, reviewerFocused: true, appForegrounded: true, currentCard: { cardId: 1 }, nextLearningDue: null,
    emptyStateDeck: null, totalDeckCards: 10, nextDeck: null, undoStack: [] as unknown[], leechNotice: null,
    toolsMenuVisible: false, flagMenuVisible: false, deckPickerVisible: false, catalogUnlockVisible: false,
    customStudyOpen: false, filteredOptionsDeck: null,
};
const done = { currentCard: null, undoStack: [{ kind: 'answer' }] };

function Harness({ session }: { session: Record<string, unknown> }) {
    useRatingPrompt(session as unknown as ReviewerSession, null, 4);
    return null;
}
let renderer: TestRenderer.ReactTestRenderer | undefined;
let session: Record<string, unknown>;
function open(over: Record<string, unknown> = {}) {
    session = { ...studying, ...over };
    act(() => { renderer = TestRenderer.create(React.createElement(Harness, { session })); });
}
function change(over: Record<string, unknown>) {
    session = { ...session, ...over };
    act(() => renderer!.update(React.createElement(Harness, { session })));
}
const settle = (ms = RATING_SETTLE_MS) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => { vi.useFakeTimers(); h.os = 'ios'; h.request.mockClear(); h.start.mockClear(); });
afterEach(() => { act(() => renderer?.unmount()); renderer = undefined; vi.useRealTimers(); });

describe('the rating moment', () => {
    it('comes once the finished screen has settled, and once per finish', () => {
        open();
        settle(60_000);
        expect(h.request).not.toHaveBeenCalled();
        change(done);
        settle(RATING_SETTLE_MS - 1);
        expect(h.request).not.toHaveBeenCalled();
        settle(1);
        expect(h.request).toHaveBeenCalledTimes(1);
        change({ customStudyOpen: true });
        change({ customStudyOpen: false });
        settle(60_000);
        expect(h.request).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['a deck that was already finished', { currentCard: null }, {}],
        ['a learning card still to come', {}, { ...done, nextLearningDue: 5 }],
        ['another deck on offer', {}, { ...done, nextDeck: { name: 'B', waiting: 3 } }],
        ['cards left without an answer', {}, { currentCard: null }],
        ['the leech notice of the last answer', {}, { ...done, leechNotice: { nonce: 1, suspended: true } }],
    ])('does not come for %s', (_name, start, end) => {
        open(start);
        change(end);
        settle(60_000);
        expect(h.request).not.toHaveBeenCalled();
    });

    it('does not come in a visit that already had a menu, a sheet or a dialog', () => {
        open();
        change({ toolsMenuVisible: true });
        change({ toolsMenuVisible: false });
        change(done);
        settle(60_000);
        expect(h.request).not.toHaveBeenCalled();
        act(() => renderer!.unmount());
        open();
        noteInterruption();
        change(done);
        settle(60_000);
        expect(h.request).not.toHaveBeenCalled();
    });

    it.each(['reviewerFocused', 'appForegrounded'])('does not come after leaving the finished screen (%s)', (flag) => {
        open();
        change(done);
        settle(1000);
        change({ [flag]: false });
        settle(60_000);
        change({ [flag]: true });
        settle(60_000);
        expect(h.request).not.toHaveBeenCalled();
    });

    it('tells a request in progress when something opens over the screen', () => {
        open();
        change(done);
        settle();
        const { stillCalm } = h.request.mock.calls[0][0];
        expect(stillCalm()).toBe(true);
        noteInterruption();
        expect(stillCalm()).toBe(false);
    });

    it('does nothing outside iPhone', () => {
        h.os = 'web';
        open();
        change(done);
        settle(60_000);
        expect(h.request).not.toHaveBeenCalled();
        expect(h.start).not.toHaveBeenCalled();
    });
});

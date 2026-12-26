import { describe, expect, it, vi } from 'vitest';
import { isOpenedByAppLayout, redirectSystemPath } from './nativeIntent';
import { openWidgetLink, widgetLinkTarget } from './widgetLink';

const router = (canDismiss = false) => ({
    canDismiss: () => canDismiss,
    dismissAll: vi.fn(),
    dismissTo: vi.fn(),
    push: vi.fn(),
});

describe('widget links', () => {
    it('reads only its own addresses', () => {
        expect(widgetLinkTarget('tusankim://widget/study')).toBe('study');
        expect(widgetLinkTarget('tusankim://widget/stopwatch')).toBe('stopwatch');
        for (const url of ['tusankim://widget', 'tusankim://widget/study/../settings', 'tusankim:///stopwatch', 'https://widget/study']) {
            expect(widgetLinkTarget(url)).toBeNull();
        }
    });

    it('is opened by the app layout, over the deck list at launch', () => {
        expect(isOpenedByAppLayout('tusankim://widget/study')).toBe(true);
        expect(redirectSystemPath({ path: 'tusankim://widget/study', initial: false })).toBeNull();
        expect(redirectSystemPath({ path: 'tusankim://widget/stopwatch', initial: true })).toBe('/decks');
    });

    it('opens the study of every deck, closing what lies above the tabs', () => {
        const nav = router(true);
        openWidgetLink('study', 'stats', nav, () => false);
        expect(nav.dismissAll).toHaveBeenCalledOnce();
        expect(nav.dismissTo).toHaveBeenCalledWith({ pathname: '/', params: { all: '1' } });
    });

    it('leaves a study session and an open Kronometre as they are', () => {
        const nav = router(true);
        openWidgetLink('study', 'index', nav, () => true);
        openWidgetLink('stopwatch', 'stopwatch', nav);
        expect(nav.dismissAll).not.toHaveBeenCalled();
        expect(nav.dismissTo).not.toHaveBeenCalled();
        expect(nav.push).not.toHaveBeenCalled();
        openWidgetLink('stopwatch', 'decks', nav);
        expect(nav.push).toHaveBeenCalledWith('/stopwatch');
    });
});

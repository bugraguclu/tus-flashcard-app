import { beforeEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({
    supported: true,
    publish: vi.fn(async (_json: string) => true),
    tree: vi.fn((): unknown[] => []),
    streak: vi.fn(() => ({ current: 4, studiedToday: true, best: 9 })),
}));
vi.mock('../modules/study-widget', () => ({
    studyWidgetSupported: () => native.supported,
    publishStudyWidgetSnapshot: native.publish,
}));
vi.mock('./deckListSnapshot', () => ({ getDeckListSnapshot: () => ({ tree: native.tree() }) }));
vi.mock('./reviewLogger', () => ({ getStudyStreak: native.streak }));

import { updateStudyWidget } from './studyWidget';

const settings = { dayRolloverHour: 4, learnAheadMinutes: 20, limitsStartFromTop: false };
const node = (newCount: number, learnCount: number, reviewCount: number, children: unknown[] = []) => ({ newCount, learnCount, reviewCount, children });

describe('study widget update', () => {
    beforeEach(() => {
        native.supported = true;
        native.publish.mockClear();
        native.tree.mockReset().mockReturnValue([]);
    });

    it('adds up the deck list’s top-level rows, whose counts already hold their subdecks', async () => {
        native.tree.mockReturnValue([node(10, 1, 20, [node(4, 1, 8)]), node(2, 0, 5)]);
        await updateStudyWidget(settings, 'tr');
        const written = JSON.parse(native.publish.mock.calls[0][0]);
        expect(written.entries[0].counts).toEqual({ new: 12, learning: 1, review: 25, total: 38 });
        expect(written.entries[0].streak).toBe('4 günlük seri');
    });

    it('stays silent when the collection cannot be read', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        native.tree.mockImplementation(() => { throw new Error('disk I/O error'); });
        await expect(updateStudyWidget(settings, 'tr')).resolves.toBeUndefined();
        expect(native.publish).not.toHaveBeenCalled();
        warn.mockRestore();
    });

    it('reads nothing where there is no widget', async () => {
        native.supported = false;
        await updateStudyWidget(settings, 'tr');
        expect(native.tree).not.toHaveBeenCalled();
    });
});

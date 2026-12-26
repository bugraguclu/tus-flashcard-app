import { describe, expect, it, vi } from 'vitest';
import { whenAnswerAnchorSettles } from './cardDocumentScripts';

/** Just enough of a card document: the anchor, its images and the page's own scroll. */
function cardDocument(anchorTop: number | null, images: { complete: boolean }[] = []) {
    const listeners: (() => void)[][] = images.map(() => []);
    return {
        doc: {
            getElementById: (id: string) => (id === 'answer' && anchorTop !== null
                ? { getBoundingClientRect: () => ({ top: anchorTop }) }
                : null),
            images: images.map((image, index) => ({
                ...image,
                addEventListener: (_type: string, listener: () => void) => { listeners[index].push(listener); },
            })),
            defaultView: { pageYOffset: 0 },
        } as unknown as Document,
        settleImage: (index: number) => listeners[index][0]?.(),
    };
}

describe('scrolling to the answer in a browser', () => {
    it('reports where the answer starts', () => {
        const report = vi.fn();
        whenAnswerAnchorSettles(cardDocument(1_412.4).doc, report);
        expect(report.mock.calls).toEqual([[1_412]]);
    });

    it('waits for the side’s pictures, which move the answer down', () => {
        const report = vi.fn();
        const card = cardDocument(300, [{ complete: true }, { complete: false }, { complete: false }]);
        whenAnswerAnchorSettles(card.doc, report);
        card.settleImage(1);
        expect(report).not.toHaveBeenCalled();
        card.settleImage(2);
        expect(report).toHaveBeenCalledExactlyOnceWith(300);
    });

    it('leaves a template without the anchor where it is', () => {
        const report = vi.fn();
        whenAnswerAnchorSettles(cardDocument(null).doc, report);
        expect(report).not.toHaveBeenCalled();
    });
});

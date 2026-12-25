import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { HEIGHT_REPORTER } from './cardDocumentScripts';

interface CardBox {
    /** Where the card's box starts in the page: a first line's top margin pushes it down. */
    top: number;
    height: number;
    /** Blank room the card keeps under its last line. */
    trailing?: number;
}

/** Runs the reporter the iPhone card document runs, over a card laid out as given. */
function reportedHeights(box: CardBox): number[] {
    const sent: number[] = [];
    const marker = {
        id: '', style: {}, parentNode: null as unknown, setAttribute() {},
        getBoundingClientRect: () => ({ top: box.top + box.height - (box.trailing ?? 0) }),
    };
    const qa = {
        lastChild: null as unknown,
        appendChild(node: typeof marker) { node.parentNode = qa; qa.lastChild = node; },
    };
    const card = {
        getBoundingClientRect: () => ({ top: box.top, height: box.height, bottom: box.top + box.height }),
    };
    vm.runInNewContext(HEIGHT_REPORTER, {
        document: {
            body: { scrollHeight: 999 },
            images: [],
            querySelector: () => card,
            querySelectorAll: () => [],
            getElementById: (id: string) => (id === 'qa' ? qa : null),
            createElement: () => marker,
            addEventListener() {},
        },
        window: {
            pageYOffset: 0,
            addEventListener() {},
            ReactNativeWebView: { postMessage: (value: string) => sent.push(Number(value)) },
        },
        setTimeout() {},
    });
    return sent;
}

describe('the iPhone card height', () => {
    it('is the card’s own height when it starts at the top of the page', () => {
        expect(reportedHeights({ top: 0, height: 72 })).toEqual([72]);
    });

    it('includes the margin above the first line, which sits outside the card’s box', () => {
        // The TUS pack’s `.tk-metin { margin: 15px 4px 0 }`: without it the last 15 px were cut off.
        expect(reportedHeights({ top: 15, height: 72.8 })).toEqual([88]);
    });

    it('still trims the blank room a template keeps under its last line', () => {
        expect(reportedHeights({ top: 15, height: 400, trailing: 300 })).toEqual([131]);
    });
});

// The part of a note field that takes pictures in (lib/fieldPictureScript.ts), run against
// stand-ins for the browser's image, file and canvas objects. What needs a real browser (the
// frame on a tapped picture, undo, a drop) is in e2e/editor.spec.ts.

import { describe, expect, it } from 'vitest';
import { FIELD_PICTURE_SCRIPT } from './fieldPictureScript';

type Posted = { type: string; [key: string]: unknown };

interface FieldPictures {
    hold(): void;
    release(): void;
    answerFlush(token: unknown): void;
    isPending(): boolean;
    stored(id: number, filename: unknown): void;
    addFiles(files: unknown[]): void;
    extractEmbedded(html: string): { html: string; pictures: string[] };
    insertPasted(html: string, pictures: string[]): void;
}

const nextTurn = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Files are written as their own URL here; a URL that contains `broken` does not decode. */
function start(options: { asPng?: boolean; width?: number; height?: number } = {}) {
    const posted: Posted[] = [];
    const inserted: string[] = [];
    const fills: string[] = [];
    const canvases: { width: number; height: number }[] = [];
    class FakeImage {
        onload: () => void = () => undefined;
        onerror: () => void = () => undefined;
        naturalWidth = options.width ?? 800;
        naturalHeight = options.height ?? 600;
        set src(url: string) { queueMicrotask(() => (url.includes('broken') ? this.onerror() : this.onload())); }
    }
    class FakeReader {
        result = '';
        onload: () => void = () => undefined;
        onerror: () => void = () => undefined;
        readAsDataURL(file: string | { url: string }) {
            this.result = (file as { url: string }).url;
            queueMicrotask(() => this.onload());
        }
    }
    const document = {
        addEventListener: () => undefined,
        createElement: () => {
            const canvas = {
                width: 0,
                height: 0,
                getContext: () => ({ fillStyle: '', fillRect: () => fills.push('white'), drawImage: () => undefined }),
                toDataURL: (type: string) => `data:${type};base64,AAAA`,
            };
            canvases.push(canvas);
            return canvas;
        },
    };
    const pictures = new Function('document', 'window', 'Image', 'FileReader', 'host',
        `${FIELD_PICTURE_SCRIPT}\nreturn createTusFieldPictures(host);`)(document, {}, FakeImage, FakeReader, {
        editor: { addEventListener: () => undefined },
        editable: true,
        asPng: options.asPng ?? false,
        optionsLabel: 'Görsel seçenekleri',
        post: (message: Posted) => posted.push(message),
        saveSelection: () => undefined,
        insert: (html: string) => inserted.push(html),
        edit: (action: () => void) => action(),
        showable: (html: string) => html,
        changed: () => undefined,
        quietly: (action: () => void) => action(),
    }) as FieldPictures;
    const of = (type: string) => posted.filter((message) => message.type === type);
    /** Answers each picture as it is handed over, the way the app does, until none is left. */
    const storeAs = async (names: (string | null)[]) => {
        for (const name of names) {
            await nextTurn();
            const asked = of('pasteImage').at(-1);
            pictures.stored(asked?.id as number, name);
        }
        await nextTurn();
    };
    return { pictures, posted, inserted, fills, canvases, of, storeAs };
}

const file = (url: string) => ({ url });

describe('pictures entering a note field', () => {
    it('go in together, in the order they were given, once the app has stored each', async () => {
        const run = start();
        run.pictures.addFiles([file('a'), file('b')]);
        await nextTurn();
        // The second waits for the first, so one picture at a time is held in memory.
        expect(run.of('pasteImage')).toHaveLength(1);
        expect(run.inserted).toEqual([]);
        await run.storeAs(['bir.jpg', 'iki.jpg']);
        expect(run.inserted).toEqual(['<img src="bir.jpg"><img src="iki.jpg">']);
        expect(run.of('pictureFailed')).toEqual([]);
    });

    it('hold a save until they are in the field, and say so at once', async () => {
        const run = start();
        run.pictures.addFiles([file('a')]);
        run.pictures.answerFlush(7);
        // The app gives a held flush more time instead of saving the note without its picture.
        expect(run.of('flushHeld')).toEqual([{ type: 'flushHeld', token: 7 }]);
        expect(run.of('flushed')).toEqual([]);
        expect(run.pictures.isPending()).toBe(true);
        await run.storeAs(['bir.jpg']);
        expect(run.inserted).toEqual(['<img src="bir.jpg">']);
        expect(run.of('flushed')).toEqual([{ type: 'flushed', token: 7 }]);
        expect(run.pictures.isPending()).toBe(false);
    });

    it('release the save and report the count when one cannot be read or stored', async () => {
        const run = start();
        run.pictures.addFiles([file('broken'), file('b'), null]);
        run.pictures.answerFlush('save');
        await run.storeAs([null]);
        expect(run.inserted).toEqual([]);
        expect(run.of('pictureFailed')).toEqual([{ type: 'pictureFailed', failed: 3, total: 3 }]);
        expect(run.of('flushed')).toHaveLength(1);
    });

    it('keep the ones that worked when another did not', async () => {
        const run = start();
        run.pictures.addFiles([file('broken'), file('b')]);
        await run.storeAs(['iki.jpg']);
        expect(run.inserted).toEqual(['<img src="iki.jpg">']);
        expect(run.of('pictureFailed')).toEqual([{ type: 'pictureFailed', failed: 1, total: 2 }]);
    });

    it('ignore an answer to a question already answered', async () => {
        const run = start();
        run.pictures.addFiles([file('a')]);
        await run.storeAs(['bir.jpg']);
        run.pictures.stored(1, 'yine.jpg');
        run.pictures.stored(99, 'x.jpg');
        expect(run.inserted).toEqual(['<img src="bir.jpg">']);
    });

    it('are written as JPEG on white, or as PNG with its transparency when that is chosen', async () => {
        const jpeg = start();
        jpeg.pictures.addFiles([file('a')]);
        await nextTurn();
        expect(jpeg.of('pasteImage')[0].dataUrl).toMatch(/^data:image\/jpeg/);
        expect(jpeg.fills).toEqual(['white']);
        const png = start({ asPng: true });
        png.pictures.addFiles([file('a')]);
        await nextTurn();
        expect(png.of('pasteImage')[0].dataUrl).toMatch(/^data:image\/png/);
        expect(png.fills).toEqual([]);
    });

    it('are shrunk to 4096 px on the long side and never enlarged', async () => {
        const large = start({ width: 8192, height: 2048 });
        large.pictures.addFiles([file('a')]);
        await nextTurn();
        expect(large.canvases[0]).toMatchObject({ width: 4096, height: 1024 });
        const small = start({ width: 40, height: 30 });
        small.pictures.addFiles([file('a')]);
        await nextTurn();
        expect(small.canvases[0]).toMatchObject({ width: 40, height: 30 });
    });
});

describe('pictures written into pasted HTML', () => {
    const url = 'data:image/png;base64,iVBORw0KGgo=';

    it('are taken out before the paste filter sees the HTML', () => {
        const { pictures } = start();
        expect(pictures.extractEmbedded(`<p>a<img src="${url}">b<img src="data:image/svg+xml;base64,PHN2Zz4="></p>`)).toEqual({
            html: '<p>a<img src="tus-pasted-picture-0">b<img src="tus-pasted-picture-1"></p>',
            pictures: [url, 'data:image/svg+xml;base64,PHN2Zz4='],
        });
        expect(pictures.extractEmbedded('<img src="https://x.test/a.png">')).toEqual({ html: '<img src="https://x.test/a.png">', pictures: [] });
    });

    it('come back as stored files in their places; one that failed leaves no empty picture', async () => {
        const run = start();
        run.pictures.insertPasted('a<img src="tus-pasted-picture-0">b<img alt="x" src="tus-pasted-picture-1">c', [url, 'data:image/png;base64,broken']);
        await run.storeAs(['bir.jpg']);
        expect(run.inserted).toEqual(['a<img src="bir.jpg">bc']);
        expect(run.of('pictureFailed')).toEqual([{ type: 'pictureFailed', failed: 1, total: 2 }]);
    });

    it('leave text without pictures to go in on the next turn, a save waiting for it', async () => {
        const run = start();
        run.pictures.insertPasted('<b>BNP</b>', []);
        run.pictures.answerFlush(1);
        expect(run.inserted).toEqual([]);
        await nextTurn();
        expect(run.inserted).toEqual(['<b>BNP</b>']);
        expect(run.of('flushed')).toEqual([{ type: 'flushed', token: 1 }]);
    });
});

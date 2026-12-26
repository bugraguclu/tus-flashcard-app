import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { assertSafeAnkiArchive, decompressZstdBounded, inflateZipEntry, inspectZstdFrame, MAX_ARCHIVE_ENTRIES } from './archiveSecurity';

describe('archive security', () => {
    const modernCollection = new Uint8Array(Buffer.from('KLUv/QRYuQAAbW9kZXJuIGNvbGxlY3Rpb24gYnl0ZXPtQ4PX', 'base64'));

    it('inspects and decompresses a bounded, single zstd frame', () => {
        expect(inspectZstdFrame(modernCollection).contentSize).toBe(0);
        expect(new TextDecoder().decode(decompressZstdBounded(modernCollection, 4 * 1024 * 1024, 'test')))
            .toBe('modern collection bytes');
    });

    it('rejects oversized-window and concatenated zstd frames before decompression', () => {
        const oversizedWindow = modernCollection.slice();
        oversizedWindow[5] = 0xf8;
        expect(() => decompressZstdBounded(oversizedWindow, 4 * 1024 * 1024, 'test')).toThrow(/boyut/);
        expect(() => decompressZstdBounded(modernCollection, 10, 'test')).toThrow(/boyut/);
        const concatenated = new Uint8Array(modernCollection.length * 2);
        concatenated.set(modernCollection);
        concatenated.set(modernCollection, modernCollection.length);
        expect(() => decompressZstdBounded(concatenated, 4 * 1024 * 1024, 'test')).toThrow(/art arda/);
    });

    it('rejects archives with an excessive entry count before inflation', () => {
        const zip = new JSZip();
        for (let index = 0; index <= MAX_ARCHIVE_ENTRIES; index++) zip.file(String(index), '');
        expect(() => assertSafeAnkiArchive(zip)).toThrow(/çok kayıt veya dosya/);
    });

    /** A zip of one entry whose headers claim `declared` bytes for what is really `real` zeros. */
    async function lyingZip(real: number, declared: number): Promise<JSZip> {
        const bytes = await new JSZip().file('media', new Uint8Array(real)).generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        const view = new DataView(bytes.buffer, bytes.byteOffset);
        for (let offset = 0; offset < bytes.length - 4; offset++) {
            const signature = view.getUint32(offset, true);
            if (signature === 0x04034b50) view.setUint32(offset + 22, declared, true);
            if (signature === 0x02014b50) view.setUint32(offset + 24, declared, true);
        }
        return JSZip.loadAsync(bytes);
    }

    it('stops inflating an entry that holds more than its headers say', async () => {
        const entry = (await lyingZip(40 * 1024 * 1024, 1000)).file('media')!;
        let inflated = 0;
        const stream = (entry as any).internalStream.bind(entry);
        (entry as any).internalStream = (type: string) => {
            const helper = stream(type);
            const on = helper.on.bind(helper);
            helper.on = (event: string, listener: (chunk: Uint8Array) => void) => on(event, event !== 'data' ? listener : (chunk: Uint8Array) => {
                inflated += chunk.length;
                listener(chunk);
            });
            return helper;
        };
        await expect(inflateZipEntry(entry, 100 * 1024 * 1024, 'test')).rejects.toThrow(/sıkıştır/i);
        // One 16 KB read of the archive can expand a thousandfold; the rest is never read.
        expect(inflated).toBeLessThan(20 * 1024 * 1024);
    });

    it('returns an honest entry whole and refuses one above the limit', async () => {
        const zip = await JSZip.loadAsync(await new JSZip().file('a', 'kalp').file('b', new Uint8Array(5000)).generateAsync({ type: 'uint8array' }));
        expect(new TextDecoder().decode(await inflateZipEntry(zip.file('a')!, 100, 'test'))).toBe('kalp');
        expect(() => inflateZipEntry(zip.file('b')!, 100, 'test')).toThrow(/boyut/);
        // A zip still in memory carries no sizes; the limit holds for it too.
        await expect(inflateZipEntry(new JSZip().file('b', new Uint8Array(5000)).file('b')!, 100, 'test')).rejects.toThrow(/boyut/);
    });
});

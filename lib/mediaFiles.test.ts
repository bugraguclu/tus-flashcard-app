// The iPhone's side of lib/mediaFiles.ts, on a file system in memory that behaves as Expo's does.
import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));

/**
 * As on an iPhone: what is given is an address, so escapes are decoded and anything from a `#` or
 * `?` on is not part of the file's name; a file is found under either form of an accented name and
 * listed decomposed.
 */
const fileAt = (uri: string) => decodeURIComponent(uri.split(/[?#]/)[0]).normalize('NFD');
class Disk extends Map<string, Uint8Array> {
    get(uri: string) { return super.get(fileAt(uri)); }
    has(uri: string) { return super.has(fileAt(uri)); }
    set(uri: string, bytes: Uint8Array) { return super.set(fileAt(uri), bytes); }
    delete(uri: string) { return super.delete(fileAt(uri)); }
}
const disk = new Disk();
const folders = new Set<string>();
const parent = (uri: string) => uri.slice(0, uri.lastIndexOf('/') + 1);
const fakeFs = {
    documentDirectory: 'file:///doc/',
    cacheDirectory: 'file:///cache/',
    EncodingType: { Base64: 'base64' },
    getInfoAsync: async (uri: string) => {
        if (disk.has(uri)) return { exists: true, isDirectory: false, size: disk.get(uri)!.length };
        return folders.has(uri) ? { exists: true, isDirectory: true } : { exists: false, isDirectory: false };
    },
    makeDirectoryAsync: async (uri: string) => { folders.add(uri); },
    readDirectoryAsync: async (uri: string) => [...disk.keys()].filter((key) => key.startsWith(uri)).map((key) => key.slice(uri.length)),
    readAsStringAsync: async (uri: string, { position = 0, length }: { position?: number; length?: number }) => {
        const bytes = disk.get(uri);
        if (!bytes) throw new Error('no such file');
        return Buffer.from(bytes.subarray(position, length === undefined ? undefined : position + length)).toString('base64');
    },
    writeAsStringAsync: async (uri: string, text: string, { append }: { append?: boolean }) => {
        if (!folders.has(parent(uri))) throw new Error('no such folder');
        disk.set(uri, Buffer.concat([append ? disk.get(uri) ?? new Uint8Array(0) : new Uint8Array(0), Buffer.from(text, 'base64')]));
    },
    copyAsync: async ({ from, to }: { from: string; to: string }) => { disk.set(to, Uint8Array.from(disk.get(from)!)); },
    moveAsync: async ({ from, to }: { from: string; to: string }) => {
        if (disk.has(to)) throw new Error('already there');
        disk.set(to, disk.get(from)!);
        disk.delete(from);
    },
    deleteAsync: async (uri: string, { idempotent }: { idempotent?: boolean } = {}) => {
        const gone = [...disk.keys()].filter((key) => key === fileAt(uri) || (uri.endsWith('/') && key.startsWith(uri)));
        if (gone.length === 0 && !folders.has(uri) && !idempotent) throw new Error('no such file');
        for (const key of gone) disk.delete(encodeURI(key).replace(/[?#]/g, encodeURIComponent));
        folders.delete(uri);
    },
};

import { setLegacyFileSystemForTesting } from './files';
import { mediaFiles } from './mediaFiles';
import { onMediaChanged } from './mediaStore';

setLegacyFileSystemForTesting(fakeFs);
const SHA = 'a'.repeat(64);

beforeEach(() => {
    disk.clear();
    folders.clear();
});

describe('files that arrive in pieces on an iPhone', () => {
    it('stay out of the media folder until they are whole, and survive a restart in between', async () => {
        const bytes = randomBytes(300_000);
        await mediaFiles.appendPart(SHA, 0, bytes.subarray(0, 100_000));
        expect(await mediaFiles.list()).toEqual([]);
        expect(await mediaFiles.partSize(SHA)).toBe(100_000);
        await mediaFiles.appendPart(SHA, 100_000, bytes.subarray(100_000));
        expect(Buffer.compare((await mediaFiles.readPart(SHA, 90_000, 20_000))!, bytes.subarray(90_000, 110_000))).toBe(0);
        const changed: string[] = [];
        const stop = onMediaChanged((names) => changed.push(...names));
        await mediaFiles.finishPart(SHA, 'kalp şeması.png');
        stop();
        expect(changed).toEqual(['kalp şeması.png']);
        expect(await mediaFiles.list()).toEqual(['kalp şeması.png']);
        expect(await mediaFiles.size('kalp şeması.png')).toBe(300_000);
        expect(Buffer.compare((await mediaFiles.read('kalp şeması.png', 0, 300_000))!, bytes)).toBe(0);
        expect(await mediaFiles.partSize(SHA)).toBe(0);
    });

    it('start again from the beginning over a piece left behind', async () => {
        await mediaFiles.appendPart(SHA, 0, randomBytes(50));
        await mediaFiles.appendPart(SHA, 0, randomBytes(20));
        expect(await mediaFiles.partSize(SHA)).toBe(20);
        await mediaFiles.dropPart(SHA);
        expect(await mediaFiles.partSize(SHA)).toBe(0);
        await mediaFiles.clearParts();
        await mediaFiles.clearParts();
    });
});

it('keeps files apart whose names an address would misread', async () => {
    const names = ['Şekil #3.png', 'Şekil #4.png', 'a%20b.png', 'a b.png', '100%.png', 'soru?.png'];
    for (const [index, name] of names.entries()) {
        await mediaFiles.appendPart(SHA, 0, Uint8Array.of(index));
        await mediaFiles.finishPart(SHA, name);
    }
    expect((await mediaFiles.list()).sort()).toEqual([...names].sort());
    for (const [index, name] of names.entries()) expect([...(await mediaFiles.read(name, 0, 1))!]).toEqual([index]);
    await mediaFiles.copy('Şekil #3.png', 'Şekil #5.png');
    await mediaFiles.remove('Şekil #3.png');
    expect(await mediaFiles.size('Şekil #3.png')).toBeNull();
    expect([...(await mediaFiles.read('Şekil #5.png', 0, 1))!]).toEqual([0]);
});

it('reads, copies and removes stored files, and says when one is not here', async () => {
    await mediaFiles.appendPart(SHA, 0, Uint8Array.of(1, 2, 3, 4));
    await mediaFiles.finishPart(SHA, 'a.png');
    await mediaFiles.copy('a.png', 'b.png');
    await mediaFiles.remove('a.png');
    expect(await mediaFiles.list()).toEqual(['b.png']);
    expect(await mediaFiles.size('a.png')).toBeNull();
    expect(await mediaFiles.read('a.png', 0, 4)).toBeNull();
    expect([...(await mediaFiles.read('b.png', 1, 2))!]).toEqual([2, 3]);
});

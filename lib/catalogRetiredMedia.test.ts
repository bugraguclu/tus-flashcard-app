import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
    files: new Map<string, Uint8Array>(),
    referenced: new Set<string>(),
    removed: [] as string[],
}));

vi.mock('./mediaStore', () => ({
    readMediaBytes: async (name: string) => state.files.get(name) ?? null,
    removeMediaFiles: async (names: readonly string[]) => {
        for (const name of names) { state.files.delete(name); state.removed.push(name); }
    },
}));
vi.mock('./mediaCheck', () => ({ referencedMediaFilenames: () => state.referenced }));
// The hash table is the subject; the hash function has its own tests.
vi.mock('./sha1', () => ({ sha1Hex: (bytes: Uint8Array) => new TextDecoder().decode(bytes) }));

import { RETIRED_CATALOG_MEDIA, removeRetiredCatalogMedia } from './catalogRetiredMedia';

const LOGO = '_AnKingRound.png';
const shipped = () => new TextEncoder().encode(RETIRED_CATALOG_MEDIA[LOGO]);

beforeEach(() => {
    state.files = new Map([['kendi-resmim.png', new Uint8Array([1, 2, 3])]]);
    state.referenced = new Set();
    state.removed = [];
});

describe('removeRetiredCatalogMedia', () => {
    it('lists the logo of the note type the catalog used to ship on', () => {
        expect(Object.keys(RETIRED_CATALOG_MEDIA)).toEqual([LOGO]);
        expect(RETIRED_CATALOG_MEDIA[LOGO]).toMatch(/^[0-9a-f]{40}$/);
    });

    it('deletes the file an earlier package installed once nothing refers to it', async () => {
        state.files.set(LOGO, shipped());
        expect(await removeRetiredCatalogMedia()).toEqual([LOGO]);
        expect([...state.files.keys()]).toEqual(['kendi-resmim.png']);
    });

    it('keeps the file while a note type of the learner’s own still refers to it', async () => {
        state.files.set(LOGO, shipped());
        state.referenced = new Set([LOGO]);
        expect(await removeRetiredCatalogMedia()).toEqual([]);
        expect(state.files.has(LOGO)).toBe(true);
    });

    it('keeps a different file that only shares the name', async () => {
        state.files.set(LOGO, new TextEncoder().encode('ogrencinin-kendi-dosyasi'));
        expect(await removeRetiredCatalogMedia()).toEqual([]);
        expect(state.files.has(LOGO)).toBe(true);
    });

    it('does nothing on a collection that never had the file', async () => {
        expect(await removeRetiredCatalogMedia()).toEqual([]);
        expect(state.removed).toEqual([]);
    });
});

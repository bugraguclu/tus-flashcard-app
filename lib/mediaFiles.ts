import { Platform } from 'react-native';
import { base64ToBytes, getLegacyFileSystem } from './files';
import { mediaFileUri, sanitizeMediaFilename } from './mediaFilename';
import {
    bytesToBase64,
    ensureMediaDir,
    guessMimeFromFilename,
    listStoredMediaFilenames,
    notifyMediaChanged,
    readWebMediaBlob,
    removeMediaFiles,
    saveWebMediaBlob,
} from './mediaStore';

/*
 * The media store as the sync needs it (docs/HESAP_SENKRON.md §17.3): files read in pieces, so a
 * long recording is never in memory whole on an iPhone, and files that arrive in pieces, kept
 * apart from the media until every byte is here and checked. An unfinished file survives a
 * restart of the app and continues where it stopped.
 */

export interface MediaFiles {
    /** How much to read, hash or write in one go without holding up the screen. */
    readonly sliceBytes: number;
    /** The names stored here. */
    list(): Promise<string[]>;
    /** A stored file's size, or null when it is not here. */
    size(name: string): Promise<number | null>;
    /** Up to `length` bytes from `offset`; null when the file is gone. */
    read(name: string, offset: number, length: number): Promise<Uint8Array | null>;
    copy(from: string, to: string): Promise<void>;
    remove(name: string): Promise<void>;
    /** Bytes of an unfinished file that are already here. */
    partSize(sha: string): Promise<number>;
    readPart(sha: string, offset: number, length: number): Promise<Uint8Array | null>;
    appendPart(sha: string, offset: number, bytes: Uint8Array): Promise<void>;
    /** Puts a whole, checked file in the store under `name`. */
    finishPart(sha: string, name: string): Promise<void>;
    dropPart(sha: string): Promise<void>;
    /** Forgets every unfinished file (nothing is left to receive). */
    clearParts(): Promise<void>;
}

// --- iPhone -------------------------------------------------------------------------------------

/** Not in the media folder, so nothing lists, exports or shows a half file; iOS may clear it. */
const partsPath = () => `${getLegacyFileSystem().cacheDirectory ?? ''}tus-media-incoming/`;

async function partsDirectory(): Promise<string> {
    const fs = getLegacyFileSystem();
    const dir = partsPath();
    if (!(await fs.getInfoAsync(dir)).exists) await fs.makeDirectoryAsync(dir, { intermediates: true });
    return dir;
}

async function nativeSize(uri: string): Promise<number | null> {
    const info = await getLegacyFileSystem().getInfoAsync(uri);
    return info.exists && !info.isDirectory ? info.size : null;
}

async function nativeRead(uri: string, offset: number, length: number): Promise<Uint8Array | null> {
    const fs = getLegacyFileSystem();
    try {
        return base64ToBytes(await fs.readAsStringAsync(uri, { encoding: fs.EncodingType.Base64, position: offset, length }));
    } catch (error) {
        if (await nativeSize(uri) === null) return null;
        throw error;
    }
}

const mediaUri = async (name: string): Promise<string> => mediaFileUri(await ensureMediaDir(), sanitizeMediaFilename(name));

const nativeFiles: MediaFiles = {
    sliceBytes: 128 * 1024,
    list: listStoredMediaFilenames,
    size: async (name) => nativeSize(await mediaUri(name)),
    read: async (name, offset, length) => nativeRead(await mediaUri(name), offset, length),
    copy: async (from, to) => {
        await getLegacyFileSystem().copyAsync({ from: await mediaUri(from), to: await mediaUri(to) });
        notifyMediaChanged([sanitizeMediaFilename(to)]);
    },
    remove: (name) => removeMediaFiles([name]),
    partSize: async (sha) => await nativeSize(`${await partsDirectory()}${sha}`) ?? 0,
    readPart: async (sha, offset, length) => nativeRead(`${await partsDirectory()}${sha}`, offset, length),
    appendPart: async (sha, offset, bytes) => {
        const fs = getLegacyFileSystem();
        await fs.writeAsStringAsync(`${await partsDirectory()}${sha}`, bytesToBase64(bytes), {
            encoding: fs.EncodingType.Base64,
            append: offset > 0,
        });
    },
    finishPart: async (sha, name) => {
        const fs = getLegacyFileSystem();
        const target = await mediaUri(name);
        await fs.deleteAsync(target, { idempotent: true });
        await fs.moveAsync({ from: `${await partsDirectory()}${sha}`, to: target });
        notifyMediaChanged([sanitizeMediaFilename(name)]);
    },
    dropPart: async (sha) => {
        await getLegacyFileSystem().deleteAsync(`${await partsDirectory()}${sha}`, { idempotent: true });
    },
    clearParts: () => getLegacyFileSystem().deleteAsync(partsPath(), { idempotent: true }),
};

// --- Web ----------------------------------------------------------------------------------------

const PARTS_DB = 'tus-media-incoming';
const PARTS_STORE = 'parts';

/** Runs one request on the store of unfinished files. Its rows are `[sha, offset] → Blob`. */
async function withParts<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(PARTS_DB, 1);
        request.onupgradeneeded = () => { request.result.createObjectStore(PARTS_STORE); };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
    });
    try {
        return await new Promise<T>((resolve, reject) => {
            const tx = db.transaction(PARTS_STORE, mode);
            const request = work(tx.objectStore(PARTS_STORE));
            tx.oncomplete = () => resolve(request.result);
            tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
            tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'));
        });
    } finally {
        db.close();
    }
}

const partRange = (sha: string) => IDBKeyRange.bound([sha, 0], [sha, Number.MAX_SAFE_INTEGER]);

/** The pieces received so far, in order. */
async function partBlob(sha: string): Promise<Blob> {
    return new Blob(await withParts<Blob[]>('readonly', (store) => store.getAll(partRange(sha))));
}

async function readBlob(blob: Blob | null, offset: number, length: number): Promise<Uint8Array | null> {
    return blob ? new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer()) : null;
}

const webFiles: MediaFiles = {
    sliceBytes: 1024 * 1024,
    list: listStoredMediaFilenames,
    size: async (name) => (await readWebMediaBlob(name))?.size ?? null,
    read: async (name, offset, length) => readBlob(await readWebMediaBlob(name), offset, length),
    copy: async (from, to) => {
        const blob = await readWebMediaBlob(from);
        if (!blob) throw new Error('MEDIA_FILE_MISSING');
        await saveWebMediaBlob(to, blob);
    },
    remove: (name) => removeMediaFiles([name]),
    partSize: async (sha) => (await partBlob(sha)).size,
    readPart: async (sha, offset, length) => readBlob(await partBlob(sha), offset, length),
    appendPart: async (sha, offset, bytes) => {
        await withParts('readwrite', (store) => store.put(new Blob([bytes as Uint8Array<ArrayBuffer>]), [sha, offset]));
    },
    finishPart: async (sha, name) => {
        const type = guessMimeFromFilename(name);
        await saveWebMediaBlob(name, new Blob([await partBlob(sha)], type ? { type } : undefined));
        await webFiles.dropPart(sha);
    },
    dropPart: async (sha) => {
        await withParts('readwrite', (store) => store.delete(partRange(sha)));
    },
    clearParts: async () => { await withParts('readwrite', (store) => store.clear()); },
};

export const mediaFiles: MediaFiles = Platform.OS === 'web' ? webFiles : nativeFiles;

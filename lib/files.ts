/**
 * Cross-platform file helpers shared by screens and lib modules, so the
 * web-vs-native branching for reading picked files, downloading text, and
 * loading the classic filesystem API lives in exactly one place.
 */

import { Platform } from 'react-native';
import { assertText, decodeTextFileBytes, NOT_A_TEXT_FILE } from './textFileDecoding';

// The classic file-system API moved to `expo-file-system/legacy` in SDK 54.
type LegacyFileSystem = typeof import('expo-file-system/legacy');
let _fs: LegacyFileSystem | null = null;

/** Lazily load the legacy filesystem API (native only — throws if required on web). */
export function getLegacyFileSystem(): LegacyFileSystem {
    if (!_fs) _fs = require('expo-file-system/legacy') as LegacyFileSystem;
    return _fs;
}

/** Tests run without the native module: they hand in a stand-in instead. */
export function setLegacyFileSystemForTesting(fs: unknown): void {
    _fs = fs as LegacyFileSystem;
}

export function assertKnownFileSize(size: number | null | undefined, maxBytes: number): void {
    if (typeof size === 'number' && Number.isFinite(size) && size > maxBytes) {
        throw new Error('FILE_TOO_LARGE');
    }
}

/**
 * Give a bare filesystem path the `file://` scheme that native file APIs expect. Some native
 * modules hand one back — `react-native-view-shot` resolves an iOS `tmpfile` capture to a plain
 * `/private/var/…` path — and a schemeless path is a *relative URL*: `fetch` resolves it against
 * the bundle origin and returns the dev server's HTML page instead of the captured image.
 */
export function toFileUri(uri: string): string {
    if (typeof uri !== 'string') return '';
    const value = uri.trim();
    if (!value.startsWith('/')) return value;
    return `file://${encodeURI(value).replace(/#/g, '%23')}`;
}

async function assertNativeUriSize(uri: string, maxBytes?: number): Promise<void> {
    if (!maxBytes) return;
    const info = await getLegacyFileSystem().getInfoAsync(uri);
    if (info.exists && !info.isDirectory) assertKnownFileSize(info.size, maxBytes);
}

/** Read a picked/bundled asset as text: fetch on web (object/blob URLs), FS read on native. */
export async function readUriText(uri: string, maxBytes?: number): Promise<string> {
    if (Platform.OS === 'web') {
        const response = await fetch(uri);
        if (!response.ok) throw new Error('FILE_READ_FAILED');
        const blob = await response.blob();
        assertKnownFileSize(blob.size, maxBytes ?? Number.POSITIVE_INFINITY);
        return blob.text();
    }
    const location = toFileUri(uri);
    await assertNativeUriSize(location, maxBytes);
    const text = await getLegacyFileSystem().readAsStringAsync(location);
    if (maxBytes) assertKnownFileSize(new TextEncoder().encode(text).byteLength, maxBytes);
    return text;
}

/**
 * Read a text file the learner picked, whatever wrote it: UTF-8, UTF-16 (Excel's "Unicode Metin")
 * or Windows-1254 (Excel's "CSV" on a Turkish system). See `textFileDecoding.ts`.
 */
export async function readUriTextFile(uri: string, maxBytes?: number): Promise<string> {
    if (Platform.OS !== 'web') {
        // The native read decodes UTF-8 itself and refuses anything else; that refusal is the cue
        // to look at the bytes, so a UTF-8 file, the usual case, never pays for the round trip.
        try {
            const text = await readUriText(uri, maxBytes);
            // UTF-16 without a byte-order mark passes as UTF-8 full of NUL characters.
            if (!text.includes('\u0000')) {
                assertText(text);
                return text;
            }
        } catch (error) {
            if (error instanceof Error && (error.message === 'FILE_TOO_LARGE' || error.message === NOT_A_TEXT_FILE)) throw error;
        }
    }
    return decodeTextFileBytes(await readUriBytes(uri, maxBytes)).text;
}

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Base64 -> bytes without relying on Buffer/atob, which are not guaranteed by Hermes. */
export function base64ToBytes(value: string): Uint8Array {
    const clean = value.replace(/\s/g, '').replace(/=+$/, '');
    const lookup = new Int16Array(128).fill(-1);
    for (let i = 0; i < B64_ALPHABET.length; i++) lookup[B64_ALPHABET.charCodeAt(i)] = i;
    const output = new Uint8Array(Math.floor(clean.length * 6 / 8));
    let bits = 0;
    let bitCount = 0;
    let offset = 0;
    for (let i = 0; i < clean.length; i++) {
        const code = clean.charCodeAt(i);
        const digit = code < lookup.length ? lookup[code] : -1;
        if (digit < 0) throw new Error('Geçersiz base64 verisi.');
        bits = (bits << 6) | digit;
        bitCount += 6;
        if (bitCount >= 8) {
            bitCount -= 8;
            output[offset++] = (bits >> bitCount) & 0xff;
        }
    }
    return offset === output.length ? output : output.slice(0, offset);
}

/** Read a picked asset as bytes on every platform, including native file/content URIs. */
export async function readUriBytes(uri: string, maxBytes?: number): Promise<Uint8Array> {
    if (Platform.OS === 'web') {
        const response = await fetch(uri);
        if (!response.ok) throw new Error('FILE_READ_FAILED');
        const blob = await response.blob();
        assertKnownFileSize(blob.size, maxBytes ?? Number.POSITIVE_INFINITY);
        return new Uint8Array(await blob.arrayBuffer());
    }
    const location = toFileUri(uri);
    await assertNativeUriSize(location, maxBytes);
    const fs = getLegacyFileSystem();
    const info = await fs.getInfoAsync(location).catch(() => null);
    const size = info && info.exists && !info.isDirectory && 'size' in info ? Number(info.size) : NaN;
    if (Number.isSafeInteger(size) && size > NATIVE_READ_CHUNK_BYTES) {
        return readNativeBytesInChunks(location, size, maxBytes);
    }
    const encoded = await fs.readAsStringAsync(location, { encoding: fs.EncodingType.Base64 });
    const bytes = base64ToBytes(encoded);
    if (maxBytes) assertKnownFileSize(bytes.byteLength, maxBytes);
    return bytes;
}

/** A multiple of 3, so every chunk's base64 decodes on its own. */
const NATIVE_READ_CHUNK_BYTES = 6 * 1024 * 1024;

/**
 * Read a large file a few megabytes at a time into one buffer. Reading it whole goes through a
 * base64 string a third larger than the file plus its decoded copy, which a large package can
 * make too big for the phone to hold at once.
 */
async function readNativeBytesInChunks(location: string, size: number, maxBytes?: number): Promise<Uint8Array> {
    if (maxBytes) assertKnownFileSize(size, maxBytes);
    const fs = getLegacyFileSystem();
    const output = new Uint8Array(size);
    let offset = 0;
    while (offset < size) {
        const length = Math.min(NATIVE_READ_CHUNK_BYTES, size - offset);
        const chunk = base64ToBytes(await fs.readAsStringAsync(location, { encoding: fs.EncodingType.Base64, position: offset, length }));
        if (chunk.length === 0) break;
        output.set(chunk.subarray(0, Math.min(chunk.length, size - offset)), offset);
        offset += chunk.length;
    }
    if (offset !== size) throw new Error('FILE_READ_FAILED');
    return output;
}

function downloadBlobWeb(fileName: string, blob: Blob): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    // Safari can still be reading the URL when click() returns; revoking at once cancels the save.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function blobFrom(contents: string | Uint8Array, mimeType: string): Blob {
    if (typeof contents === 'string') return new Blob([contents], { type: mimeType });
    const copy = new Uint8Array(contents);
    return new Blob([copy.buffer as ArrayBuffer], { type: mimeType });
}

/**
 * Hand an exported file over the way the iPhone app hands one to the share sheet. A touch device
 * whose browser can share files gets the system share sheet; everything else gets a download,
 * which is what a desktop user expects. A share the learner cancels stays cancelled; one the
 * browser refuses (a lapsed user gesture, an unsupported type) still ends in a download.
 */
export async function shareOrDownloadFileWeb(
    fileName: string,
    contents: string | Uint8Array,
    mimeType: string,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
    const blob = blobFrom(contents, mimeType);
    const touchFirst = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
    if (touchFirst && typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
        const file = new File([blob], fileName, { type: mimeType });
        if (navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], title: fileName });
                return 'shared';
            } catch (error) {
                if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
            }
        }
    }
    downloadBlobWeb(fileName, blob);
    return 'downloaded';
}

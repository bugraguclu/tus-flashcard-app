/*
 * The media sync's wire contract, shared by the app (`lib/sync/media*.ts`) and the account server
 * (`server/account/media*.ts`). Keep this file import-free, like `lib/syncContract.ts`.
 *
 * Notes refer to pictures and sounds by file name. The account maps each name to the SHA-256 of
 * one file, and a name never changes its file while it is in use: a device whose own file of that
 * name differs is told so and renames its own (docs/HESAP_SENKRON.md §17). The bytes travel in
 * chunks, each one retried on its own, so an interrupted transfer continues where it stopped.
 */

/** One chunk of a file on the wire, up or down. */
export const MEDIA_CHUNK_BYTES = 1024 * 1024;

/**
 * `<sha256>:<offset>` of the chunk asked for or sent. A header, not a query string, so a browser's
 * CORS preflight for the address is asked once and not for every chunk.
 */
export const MEDIA_HEADER = 'x-media';

/** Names one claim or release request carries at most. */
export const MEDIA_CLAIM_BATCH = 500;

/** Names per page of the list. */
export const MEDIA_LIST_PAGE = 2_000;

/** Longest file name, as `sanitizeMediaFilename` keeps it. */
export const MEDIA_NAME_LIMIT = 255;

export interface MediaClaim {
    name: string;
    sha: string;
    size: number;
}

/**
 * ok: the name stands for this file; `have` bytes of it are on the server.
 * conflict: the name already stands for another file (`sha`, `size`).
 * too_large: larger than one file may be. full: the account holds too many names.
 */
export type MediaClaimStatus = 'ok' | 'conflict' | 'too_large' | 'full';

export interface MediaClaimResult {
    name: string;
    status: MediaClaimStatus;
    sha: string;
    size: number;
    have: number;
}

/** What every media reply says about the account. */
export interface MediaAccount {
    /** Counts changes to the account's media, as `usn` does for the collection. */
    usn: number;
    /** The media index's identity; a new one means the index was replaced or restored. */
    epoch: number;
    used: number;
    quota: number;
    maxFile: number;
}

export interface MediaClaimReply extends MediaAccount {
    files: MediaClaimResult[];
}

export interface MediaEntry {
    name: string;
    sha: string;
    size: number;
    /** The whole file is on the server. */
    ready: boolean;
    /** No note uses the name any more; its file is kept for a while in case one does again. */
    del: boolean;
}

export interface MediaListReply extends MediaAccount {
    files: MediaEntry[];
    /** Continue with this cursor; null when the client has everything up to `usn`. */
    next: string | null;
}

/** Answer to a chunk: how many bytes the server holds now. The client continues from there. */
export interface MediaPutReply {
    have: number;
    ready: boolean;
}

export interface MediaReleaseReply extends MediaAccount {
    released: string[];
}

export function isValidSha256(value: unknown): value is string {
    return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/** A bare file name: no folder, no control character, no leading dot. */
export function isValidMediaName(value: unknown): value is string {
    return typeof value === 'string'
        && value.length > 0
        && value.length <= MEDIA_NAME_LIMIT
        && !value.startsWith('.')
        && !/[\u0000-\u001f\u007f/\\]/.test(value);
}

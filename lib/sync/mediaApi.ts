import { AccountRequestError, errorFromReply } from '../accountApi';
import { MEDIA_HEADER, type MediaClaim, type MediaClaimReply, type MediaListReply, type MediaPutReply, type MediaReleaseReply } from '../mediaContract';
import { SYNC_DEVICE_HEADER } from '../syncContract';
import type { MediaTransport } from './mediaRun';
import type { SyncHttpOptions } from './syncApi';

/* The media endpoints over HTTP (server/account/media.ts). Failures arrive as AccountRequestError. */

const REQUEST_TIMEOUT_MS = 30_000;
/** One chunk is at most 1 MB: enough for a slow phone connection. */
const CHUNK_TIMEOUT_MS = 90_000;

export function createMediaTransport(options: SyncHttpOptions & { signal?: AbortSignal }): MediaTransport {
    const fetchImpl = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));

    async function send<T>(
        method: 'GET' | 'POST' | 'PUT',
        path: string,
        init: { headers?: Record<string, string>; body?: string | Uint8Array; timeoutMs?: number },
        read: (response: Response) => Promise<T>,
    ): Promise<T> {
        const token = options.getToken();
        if (!token) throw new AccountRequestError('unauthorized');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? REQUEST_TIMEOUT_MS);
        const onAbort = () => controller.abort();
        if (options.signal?.aborted) controller.abort();
        options.signal?.addEventListener('abort', onAbort, { once: true });
        try {
            let response: Response;
            try {
                response = await fetchImpl(`${options.baseUrl}${path}`, {
                    method,
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'X-Client': options.clientLabel,
                        [SYNC_DEVICE_HEADER]: options.deviceId,
                        ...init.headers,
                    },
                    body: init.body as BodyInit | undefined,
                    signal: controller.signal,
                });
                if (response.ok) return await read(response);
            } catch {
                throw new AccountRequestError(controller.signal.aborted && !options.signal?.aborted ? 'timeout' : 'offline');
            }
            let payload: unknown = null;
            try { payload = JSON.parse(await response.text()); } catch { payload = null; }
            throw errorFromReply(response.status, payload, response.headers.get('Retry-After'));
        } finally {
            clearTimeout(timer);
            options.signal?.removeEventListener('abort', onAbort);
        }
    }

    const json = async <T>(response: Response) => JSON.parse(await response.text()) as T;
    const post = <T>(path: string, body: unknown) =>
        send<T>('POST', path, { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, json);

    return {
        claim: (files: MediaClaim[]) => post<MediaClaimReply>('/v1/media/claim', { files }),
        list: (since: number, cursor: string | null) =>
            send<MediaListReply>('GET', `/v1/media/list?since=${since}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, {}, json),
        release: (names: string[]) => post<MediaReleaseReply>('/v1/media/release', { names }),
        put: (sha: string, offset: number, bytes: Uint8Array) => send<MediaPutReply>('PUT', '/v1/media/blob', {
            headers: { 'Content-Type': 'application/octet-stream', [MEDIA_HEADER]: `${sha}:${offset}` }, body: bytes, timeoutMs: CHUNK_TIMEOUT_MS,
        }, json),
        get: (sha: string, offset: number) => send('GET', '/v1/media/blob', {
            headers: { [MEDIA_HEADER]: `${sha}:${offset}` }, timeoutMs: CHUNK_TIMEOUT_MS,
        }, async (response) => new Uint8Array(await response.arrayBuffer())),
    };
}

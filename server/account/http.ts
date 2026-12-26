import type { IncomingMessage, ServerResponse } from 'node:http';
import { isIPv6 } from 'node:net';
import { gzip } from 'node:zlib';
import type { AccountErrorBody } from '../../lib/accountContract.ts';
import type { ServerConfig } from './config.ts';
import type { Logger } from './mailer.ts';
import { AccountError } from './service.ts';
import type { AccountService, RequestBody, RequestContext } from './service.ts';
import { SYNC_DEVICE_HEADER, SYNC_MAX_BODY_BYTES } from '../../lib/syncContract.ts';
import { MEDIA_CHUNK_BYTES, MEDIA_HEADER } from '../../lib/mediaContract.ts';
import type { MediaService } from './media.ts';
import type { SyncService } from './sync.ts';
import type { TrialService } from './trial.ts';

/*
 * HTTP in front of `AccountService`: routing, JSON in and out, CORS for the web build, and the
 * headers every response carries. Business rules stay in the service.
 */

export const MAX_BODY_BYTES = 16 * 1024;
const CLIENT_LABEL_LIMIT = 60;
const ALLOWED_HEADERS = `authorization, content-type, x-client, ${SYNC_DEVICE_HEADER}, ${MEDIA_HEADER}`;
/** Paths whose bodies may be as large as a sync part; the account endpoints keep 16 KB. */
const LARGE_BODY_PATHS = new Set(['/v1/sync/push', '/v1/media/claim', '/v1/media/release']);
/** Everything below these needs a session, which is checked before a body of megabytes is read. */
const SESSION_PREFIXES = ['/v1/sync/', '/v1/media/'];
/** The one path that takes bytes instead of JSON: a chunk of a file. */
const MEDIA_CHUNK_PATH = '/v1/media/blob';
/**
 * Replies worth compressing: a second device's first download is about 20 MB of JSON and 2 MB
 * compressed. Only the collection's own pages; the account endpoints carry tokens and are small.
 */
const COMPRESSED_PATHS = new Set(['/v1/sync/push', '/v1/sync/pull']);
const COMPRESS_FROM_BYTES = 1024;

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';

interface Call {
    body: RequestBody;
    /** The body of a chunk request; empty everywhere else. */
    bytes: Uint8Array;
    /** Which chunk is meant (MEDIA_HEADER), when sent. */
    chunk: string | null;
    token: string | null;
    context: RequestContext;
    query: URLSearchParams;
    /** The sync device id header, when sent. */
    device: string | null;
    /** Aborted when the client goes away (long polls stop waiting). */
    signal: AbortSignal;
}

interface Outcome {
    status?: number;
    body?: unknown;
    /** Sent as it is, instead of `body` as JSON. */
    bytes?: Uint8Array;
}

type Handler = (call: Call) => Outcome | Promise<Outcome>;

type HttpSettings = Pick<ServerConfig, 'allowedOrigins' | 'allowLocalOrigins' | 'trustProxy'>;

function syncRoutes(service: AccountService, sync: SyncService, media: MediaService | null): Array<[string, Partial<Record<Method, Handler>>]> {
    const user = (token: string | null, kind: 'push' | 'pull' | 'wait') => {
        const id = service.authenticatedUserId(token);
        service.limitSync(id, kind);
        return id;
    };
    return [
        ['/v1/sync/state', {
            GET: ({ token, device, context, query }) => ({
                body: sync.state(user(token, 'pull'), device, context.client, Number(query.get('format') ?? 0)),
            }),
        }],
        ['/v1/sync/push', { POST: async ({ token, device, body }) => ({ body: await sync.pushInSlices(user(token, 'push'), device, body) }) }],
        ['/v1/sync/pull', {
            GET: async ({ token, device, query }) => ({
                body: await sync.pullWhenFree(user(token, 'pull'), device, query.get('since'), query.get('cursor')),
            }),
        }],
        ['/v1/sync/wait', {
            GET: async ({ token, device, query, signal }) => {
                const id = user(token, 'wait');
                const reply = await sync.wait(id, device, query.get('since'), signal);
                return { body: media ? { ...reply, media: media.head(id) } : reply };
            },
        }],
        ['/v1/sync/devices', {
            GET: ({ token, device }) => ({ body: sync.devices(service.authenticatedUserId(token), device) }),
            DELETE: ({ token, body }) => ({ body: sync.removeDevice(service.authenticatedUserId(token), Number(body.dev)) }),
        }],
    ];
}

/** Pictures and sounds (server/account/media.ts): who has which file, and its bytes in chunks. */
function mediaRoutes(service: AccountService, media: MediaService): Array<[string, Partial<Record<Method, Handler>>]> {
    const user = (token: string | null, kind: 'media' | 'blob') => {
        const id = service.authenticatedUserId(token);
        service.limitSync(id, kind);
        return id;
    };
    return [
        ['/v1/media/claim', { POST: ({ token, device, body }) => ({ body: media.claim(user(token, 'media'), device, body.files) }) }],
        ['/v1/media/list', { GET: ({ token, query }) => ({ body: media.list(user(token, 'media'), query.get('since'), query.get('cursor')) }) }],
        ['/v1/media/release', { POST: ({ token, device, body }) => ({ body: media.release(user(token, 'media'), device, body.names) }) }],
        [MEDIA_CHUNK_PATH, {
            GET: ({ token, chunk }) => ({ bytes: media.get(user(token, 'blob'), chunk) }),
            PUT: ({ token, device, chunk, bytes }) => ({ body: media.put(user(token, 'blob'), device, chunk, bytes) }),
        }],
    ];
}

/** Gold weeks and invitations (server/account/trial.ts); every one needs a signed-in account. */
function trialRoutes(service: AccountService, trial: TrialService): Array<[string, Partial<Record<Method, Handler>>]> {
    const user = (token: string | null) => service.authenticatedUserId(token);
    return [
        ['/v1/gold/status', { POST: ({ token, body }) => ({ body: trial.status(user(token), body) }) }],
        ['/v1/gold/start', { POST: ({ token, body }) => ({ body: trial.start(user(token), body) }) }],
        ['/v1/gold/cards', { POST: ({ token, body }) => ({ body: trial.openCards(user(token), body) }) }],
        ['/v1/invite/redeem', { POST: ({ token, body, context }) => ({ body: trial.redeem(user(token), body, context.ip) }) }],
    ];
}

function routesFor(service: AccountService, sync: SyncService | null, trial: TrialService | null, media: MediaService | null): Map<string, Partial<Record<Method, Handler>>> {
    return new Map<string, Partial<Record<Method, Handler>>>([
        ...(sync ? syncRoutes(service, sync, media) : []),
        ...(sync && media ? mediaRoutes(service, media) : []),
        ...(trial ? trialRoutes(service, trial) : []),
        // Reads the account database, so a stuck or unreadable disk turns the container unhealthy.
        ['/v1/health', { GET: () => ({ body: { ok: service.healthy() } }) }],
        ['/v1/session', { GET: ({ token }) => ({ body: service.sessionInfo(token) }) }],
        ['/v1/register', { POST: async ({ body, context }) => ({ status: 201, body: await service.register(body, context) }) }],
        ['/v1/login', { POST: async ({ body, context }) => ({ body: await service.login(body, context) }) }],
        ['/v1/google', { POST: async ({ body, context }) => ({ body: await service.googleSignIn(body, context) }) }],
        ['/v1/apple', { POST: async ({ body, context }) => ({ body: await service.appleSignIn(body, context) }) }],
        ['/v1/logout', { POST: ({ token }) => ({ body: service.logout(token) }) }],
        ['/v1/email/verify', {
            POST: async ({ body, token, context }) => ({ body: await service.requestVerification(body, token, context) }),
        }],
        ['/v1/email/verify/confirm', {
            POST: async ({ body, token, context }) => ({ body: await service.confirmVerification(body, token, context) }),
        }],
        ['/v1/password/reset', { POST: async ({ body, context }) => ({ body: await service.requestPasswordReset(body, context) }) }],
        ['/v1/password/reset/confirm', {
            POST: async ({ body, context }) => ({ body: await service.confirmPasswordReset(body, context) }),
        }],
        ['/v1/password', { POST: async ({ body, token, context }) => ({ body: await service.changePassword(token, body, context) }) }],
        ['/v1/account', {
            PATCH: ({ body, token }) => ({ body: service.updateProfile(token, body) }),
            DELETE: async ({ body, token }) => ({ body: await service.deleteAccount(token, body) }),
        }],
        ['/v1/account/activity', { GET: ({ token }) => ({ body: service.activity(token) }) }],
    ]);
}

export function isAllowedOrigin(origin: string, settings: Pick<HttpSettings, 'allowedOrigins' | 'allowLocalOrigins'>): boolean {
    if (settings.allowedOrigins.includes(origin)) return true;
    if (!settings.allowLocalOrigins) return false;
    try {
        const url = new URL(origin);
        const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
        return local && (url.protocol === 'http:' || url.protocol === 'https:') && url.origin === origin;
    } catch {
        return false;
    }
}

/** `null` when there is no Authorization header; `''` when it is not a bearer token. */
export function bearerToken(header: string | undefined): string | null {
    if (header === undefined) return null;
    const match = /^Bearer[ \t]+([^\s]+)[ \t]*$/i.exec(header);
    return match ? match[1] : '';
}

/**
 * The address the rate limits count by. An IPv6 customer holds a whole /64 network and can pick a
 * new address for every request, so the network is what counts; IPv4 is taken as it is.
 */
export function limitedAddress(address: string): string {
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped) return mapped[1];
    if (!isIPv6(address)) return address;
    const [head, tail] = address.split('%')[0].toLowerCase().split('::');
    const left = head ? head.split(':') : [];
    const right = tail ? tail.split(':') : [];
    const groups = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right];
    return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

export function clientAddress(request: IncomingMessage, trustProxy: boolean): string {
    if (trustProxy) {
        const header = request.headers['x-forwarded-for'];
        const value = Array.isArray(header) ? header.join(',') : header ?? '';
        const hops = value.split(',').map((hop) => hop.trim()).filter(Boolean);
        // The proxy we trust appends the address it saw; anything to its left the client wrote.
        if (hops.length) return hops[hops.length - 1];
    }
    return request.socket.remoteAddress ?? 'unknown';
}

function clientLabel(header: string | string[] | undefined): string | null {
    const value = Array.isArray(header) ? header[0] : header;
    if (!value) return null;
    const clean = value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, CLIENT_LABEL_LIMIT);
    return clean || null;
}

/** The client went away while it was still sending: there is nobody to answer and nothing to log. */
class ClientGoneError extends Error {}

/**
 * The address asked for, without trailing slashes, or null when it is not one. The slashes are
 * walked, not matched with `/\/+$/`: on a long run of them that pattern takes seconds, and this
 * runs before anything is known about the sender.
 */
export function parseTarget(target: string): { path: string; query: URLSearchParams } | null {
    let url: URL;
    try {
        // Appended to the origin: resolved against it, `//name` would be read as a host.
        url = new URL(target.startsWith('/') ? `http://account.invalid${target}` : target);
    } catch {
        return null;
    }
    let end = url.pathname.length;
    while (end > 1 && url.pathname[end - 1] === '/') end -= 1;
    return { path: url.pathname.slice(0, end) || '/', query: url.searchParams };
}

function readBytes(request: IncomingMessage, maxBytes: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const declared = Number(request.headers['content-length']);
        if (Number.isFinite(declared) && declared > maxBytes) {
            reject(new AccountError('payload_too_large', 413));
            return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        let settled = false;
        request.on('data', (chunk: Buffer) => {
            if (settled) return;
            size += chunk.length;
            if (size > maxBytes) {
                settled = true;
                reject(new AccountError('payload_too_large', 413));
                return;
            }
            chunks.push(chunk);
        });
        request.on('error', () => {
            if (settled) return;
            settled = true;
            reject(new ClientGoneError());
        });
        request.on('end', () => {
            if (settled) return;
            settled = true;
            resolve(Buffer.concat(chunks));
        });
    });
}

async function readBody(request: IncomingMessage, maxBytes: number = MAX_BODY_BYTES): Promise<RequestBody> {
    const raw = (await readBytes(request, maxBytes)).toString('utf8');
    if (!raw.trim()) return {};
    const type = String(request.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
    if (type !== 'application/json') throw new AccountError('invalid_input', 415, 'İstek gövdesi JSON olmalı.');
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        throw new AccountError('invalid_input', 400, 'İstek gövdesi okunamadı.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new AccountError('invalid_input', 400, 'İstek gövdesi bir JSON nesnesi olmalı.');
    }
    return parsed as RequestBody;
}

function sendBytes(response: ServerResponse, bytes: Uint8Array): void {
    response.statusCode = 200;
    // Never shown by a browser as a page, whatever the file holds.
    response.setHeader('Content-Type', 'application/octet-stream');
    response.setHeader('Content-Disposition', 'attachment');
    response.setHeader('Content-Length', bytes.length);
    response.end(bytes);
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
    const payload = JSON.stringify(body);
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Content-Length', Buffer.byteLength(payload));
    response.end(payload);
}

/** Like `sendJson`, gzipped when it is worth it (off the main thread) and the client reads gzip. */
async function sendCompressed(request: IncomingMessage, response: ServerResponse, status: number, body: unknown): Promise<void> {
    response.setHeader('Vary', 'Origin, Accept-Encoding');
    const payload = Buffer.from(JSON.stringify(body));
    const accepts = /\bgzip\b(?!\s*;\s*q=0(?:\.0+)?\s*(?:,|$))/i.test(String(request.headers['accept-encoding'] ?? ''));
    let sent = payload;
    if (accepts && payload.length >= COMPRESS_FROM_BYTES) {
        sent = await new Promise<Buffer<ArrayBuffer>>((resolve, reject) => {
            gzip(payload, { level: 4 }, (error, result) => (error ? reject(error) : resolve(result as Buffer<ArrayBuffer>)));
        });
        if (response.destroyed) return;
        response.setHeader('Content-Encoding', 'gzip');
    }
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Content-Length', sent.length);
    response.end(sent);
}

function sendError(response: ServerResponse, error: AccountError): void {
    const { fields, retryAfter, email } = error.details;
    const body: AccountErrorBody = {
        error: {
            code: error.code,
            message: error.message,
            ...(fields && Object.keys(fields).length ? { fields } : {}),
            ...(retryAfter ? { retryAfter } : {}),
            ...(email ? { email } : {}),
        },
    };
    if (error.status === 429 && retryAfter) response.setHeader('Retry-After', String(retryAfter));
    // The rest of an oversized body is not read; the connection cannot carry another request.
    if (error.status === 413) response.setHeader('Connection', 'close');
    sendJson(response, error.status, body);
}

function setCommonHeaders(response: ServerResponse): void {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
}

export function createAccountHandler(
    service: AccountService,
    settings: HttpSettings,
    log: Logger,
    sync: SyncService | null = null,
    trial: TrialService | null = null,
    media: MediaService | null = null,
): (request: IncomingMessage, response: ServerResponse) => void {
    const routes = routesFor(service, sync, trial, media);

    async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
        setCommonHeaders(response);
        response.setHeader('Vary', 'Origin');
        const origin = request.headers.origin;
        const corsAllowed = typeof origin === 'string' && isAllowedOrigin(origin, settings);
        if (corsAllowed) response.setHeader('Access-Control-Allow-Origin', origin);

        const target = parseTarget(request.url ?? '/');
        if (!target) throw new AccountError('not_found', 404);
        const { path, query } = target;
        const route = routes.get(path);
        const method = (request.method ?? 'GET').toUpperCase();

        if (method === 'OPTIONS') {
            if (!route) throw new AccountError('not_found', 404);
            if (corsAllowed) {
                response.setHeader('Access-Control-Allow-Methods', [...Object.keys(route), 'OPTIONS'].join(', '));
                response.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS);
                response.setHeader('Access-Control-Max-Age', '600');
            }
            response.statusCode = 204;
            response.end();
            return;
        }

        if (!route) throw new AccountError('not_found', 404);
        const handler = route[method as Method];
        if (!handler) {
            response.setHeader('Allow', [...Object.keys(route), 'OPTIONS'].join(', '));
            throw new AccountError('not_found', 405, 'Bu adres bu yöntemi desteklemiyor.');
        }

        const token = bearerToken(request.headers.authorization);
        if (method !== 'GET' && SESSION_PREFIXES.some((prefix) => path.startsWith(prefix))) service.authenticatedUserId(token);
        const chunked = path === MEDIA_CHUNK_PATH;
        const bytes = chunked && method === 'PUT' ? await readBytes(request, MEDIA_CHUNK_BYTES) : new Uint8Array(0);
        const body = method === 'GET' || chunked ? {} : await readBody(request, LARGE_BODY_PATHS.has(path) ? SYNC_MAX_BODY_BYTES : MAX_BODY_BYTES);
        const gone = new AbortController();
        response.on('close', () => gone.abort());
        const deviceHeader = request.headers[SYNC_DEVICE_HEADER];
        const chunkHeader = request.headers[MEDIA_HEADER];
        const outcome = await handler({
            body,
            bytes,
            chunk: (Array.isArray(chunkHeader) ? chunkHeader[0] : chunkHeader) ?? null,
            token,
            context: {
                ip: limitedAddress(clientAddress(request, settings.trustProxy)),
                client: clientLabel(request.headers['x-client']),
            },
            query,
            device: (Array.isArray(deviceHeader) ? deviceHeader[0] : deviceHeader) ?? null,
            signal: gone.signal,
        });
        if (response.destroyed) return;
        if (outcome.bytes) sendBytes(response, outcome.bytes);
        else if (COMPRESSED_PATHS.has(path)) await sendCompressed(request, response, outcome.status ?? 200, outcome.body);
        else sendJson(response, outcome.status ?? 200, outcome.body);
    }

    return (request, response) => {
        handle(request, response).catch((error: unknown) => {
            if (response.headersSent || error instanceof ClientGoneError) {
                response.destroy();
                return;
            }
            if (error instanceof AccountError) {
                sendError(response, error);
                return;
            }
            // Never the body: it may hold a password.
            log.error(`[account] ${request.method} ${request.url} failed`, error);
            sendError(response, new AccountError('server_error', 500));
        });
    };
}

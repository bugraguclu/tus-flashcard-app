import { AccountRequestError, errorFromReply } from './accountApi';
import { parseTrialStatus, type TrialOpenCardsRequest, type TrialStatusReply } from './trialContract';

/*
 * The Gold and invitation endpoints (server/account/trial.ts) with the account's bearer token.
 * Every failure arrives as an AccountRequestError with a code, never as a raw exception, and a
 * reply of the wrong shape is a server error: the app then keeps what it had.
 */

export interface TrialClientOptions {
    baseUrl: string;
    clientLabel: string;
    getToken: () => string | null;
    fetch?: typeof fetch;
    timeoutMs?: number;
}

export function createTrialClient(options: TrialClientOptions) {
    const fetchImpl = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
    const timeoutMs = options.timeoutMs ?? 15_000;

    async function post(path: string, body: object): Promise<TrialStatusReply> {
        const token = options.getToken();
        if (!token) throw new AccountRequestError('unauthorized');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            let response: Response;
            try {
                response = await fetchImpl(`${options.baseUrl}${path}`, {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                        'X-Client': options.clientLabel,
                    },
                    body: JSON.stringify(body),
                    signal: controller.signal,
                });
            } catch {
                throw new AccountRequestError(controller.signal.aborted ? 'timeout' : 'offline');
            }
            let payload: unknown = null;
            try {
                const text = await response.text();
                payload = text ? JSON.parse(text) : null;
            } catch {
                payload = null;
            }
            if (!response.ok) throw errorFromReply(response.status, payload, response.headers.get('Retry-After'));
            const status = parseTrialStatus(payload);
            if (!status) throw new AccountRequestError('server_error', { status: response.status });
            return status;
        } finally {
            clearTimeout(timer);
        }
    }

    return {
        status: (purchased: boolean) => post('/v1/gold/status', { purchased }),
        start: (grantId: string) => post('/v1/gold/start', { grantId }),
        openCards: (request: TrialOpenCardsRequest) => post('/v1/gold/cards', request),
        redeem: (code: string) => post('/v1/invite/redeem', { code }),
    };
}

export type TrialClient = ReturnType<typeof createTrialClient>;

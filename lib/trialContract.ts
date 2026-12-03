/**
 * The free Gold week and "invite a friend" rules the app and the account server
 * (`server/account/trial.ts`) share, with the shapes on the wire. Keep it free of imports and of
 * non-erasable TypeScript (enums, namespaces): the server runs it under Node's own type stripping
 * and the app bundles it with Metro. Behaviour: docs/DENEME_VE_DAVET.md.
 */

const HOUR_MS = 60 * 60 * 1000;

/** One Gold week: 168 hours from the moment it starts. */
export const GOLD_DURATION_MS = 168 * HOUR_MS;
/** Inside a Gold week the paid TUS cards are open for six hours from the first time they open. */
export const GOLD_CARD_WINDOW_MS = 6 * HOUR_MS;
/** Successful invitations one account can be rewarded for. */
export const INVITE_MAX_SUCCESSFUL = 3;
export const INVITE_CODE_LENGTH = 8;
/** No 0/O, 1/I/L: a code read aloud or copied by hand is typed back without guessing. */
export const INVITE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/**
 * The address a shared invitation opens: the app's own scheme, routed to `app/davet/[code].tsx`.
 * The web build serves the same route under `/uygulama/davet/<code>`, which is accepted too.
 * There are no universal links yet (docs/DENEME_VE_DAVET.md), so the code also travels as text.
 */
export const INVITE_LINK_BASE = 'tusankim://davet/';

/** Where a Gold week came from: every account's own week, or an invitation on either side. */
export type GoldGrantSource = 'welcome' | 'invited' | 'inviter';

export type GoldGrantPhase = 'pending' | 'active' | 'ended';

/** One Gold week as the server reports it. Times are ISO strings; null until they happen. */
export interface WireGoldGrant {
    id: string;
    source: GoldGrantSource;
    createdAt: string;
    startedAt: string | null;
    endsAt: string | null;
    cardsStartedAt: string | null;
    cardsEndsAt: string | null;
}

export interface WireInviteInfo {
    code: string;
    link: string;
    /** Invitations that have been redeemed with this account's code. */
    successful: number;
    /** How many more can still be redeemed (INVITE_MAX_SUCCESSFUL − successful, at least 0). */
    remaining: number;
    /** The code this account itself redeemed, or null; one per account for its whole life. */
    redeemedCode: string | null;
}

/** The reply of every trial endpoint: the whole picture, so the app never merges partial state. */
export interface TrialStatusReply {
    /** The server's clock when it answered; the app measures every period against it. */
    serverTime: string;
    /** The app told the server the catalog is bought; no Gold week is granted from then on. */
    purchased: boolean;
    grants: WireGoldGrant[];
    invite: WireInviteInfo;
}

/** What the app sends to report its store state; the server records a purchase once. */
export interface TrialStatusRequest {
    purchased: boolean;
}

/** Opening the card window while offline is reported later with the moment it happened. */
export interface TrialOpenCardsRequest {
    grantId: string;
    /** Server-clock time the app opened the cards at, when it did so offline. */
    openedAt?: string;
}

// --- Rules ----------------------------------------------------------------------------------
//
// Weeks stack (docs/DENEME_VE_DAVET.md): a week started while another runs begins where the
// running ones end, so every started week adds 168 hours. Card hours stack the same way: opening
// the cards opens the six hours of every running or queued-behind week that has not used them,
// one after another, and a week started while the cards are open adds its six hours to their end.
// Card time never runs past the end of Gold.

function ms(value: string | null): number | null {
    if (value === null) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
}

export function grantPhase(grant: WireGoldGrant, now: number): GoldGrantPhase {
    const started = ms(grant.startedAt);
    const ends = ms(grant.endsAt);
    if (started === null || ends === null) return 'pending';
    return now >= started && now < ends ? 'active' : now < started ? 'pending' : 'ended';
}

/** The grant running at `now`, if any. */
export function activeGrant(grants: readonly WireGoldGrant[], now: number): WireGoldGrant | null {
    return grants.find((grant) => grantPhase(grant, now) === 'active') ?? null;
}

/** Started and not over at `now`: the running week and the weeks stacked behind it, in order. */
export function liveGrants(grants: readonly WireGoldGrant[], now: number): WireGoldGrant[] {
    return grants
        .filter((grant) => {
            const ends = ms(grant.endsAt);
            return ms(grant.startedAt) !== null && ends !== null && ends > now;
        })
        .sort((a, b) => (ms(a.startedAt) ?? 0) - (ms(b.startedAt) ?? 0));
}

/** When Gold ends if it runs at `now` (the end of the last stacked week), or null. */
export function goldEndAt(grants: readonly WireGoldGrant[], now: number): number | null {
    if (!activeGrant(grants, now)) return null;
    return Math.max(...liveGrants(grants, now).map((grant) => ms(grant.endsAt) as number));
}

/** Where a newly started week begins: now, or the end of the weeks already started. */
export function nextWeekStart(grants: readonly WireGoldGrant[], now: number): number {
    const ends = grants.map((grant) => (ms(grant.startedAt) === null ? null : ms(grant.endsAt)))
        .filter((end): end is number => end !== null);
    return Math.max(now, ...ends);
}

/** Earned and not started, oldest first: the order "Başlat" uses them in. */
export function pendingGrants(grants: readonly WireGoldGrant[]): WireGoldGrant[] {
    return grants
        .filter((grant) => grant.startedAt === null)
        .sort((a, b) => (ms(a.createdAt) ?? 0) - (ms(b.createdAt) ?? 0));
}

/** When the six card hours of `grant` end, uncapped; Gold's own end caps them in `goldAccessAt`. */
export function cardWindowEnd(grant: WireGoldGrant): number | null {
    const opened = ms(grant.cardsStartedAt);
    return opened === null ? null : opened + GOLD_CARD_WINDOW_MS;
}

/** The end of the card hours that run at `now` or are stacked behind them (uncapped), or null. */
function cardChainEnd(grants: readonly WireGoldGrant[], now: number): number | null {
    let end: number | null = null;
    const windows = grants
        .map((grant) => ({ start: ms(grant.cardsStartedAt), end: cardWindowEnd(grant) }))
        .filter((window): window is { start: number; end: number } => window.start !== null && window.end !== null)
        .sort((a, b) => a.start - b.start);
    for (const window of windows) {
        if (window.end <= now) continue;
        if (window.start > (end ?? now)) break;
        end = Math.max(end ?? now, window.end);
    }
    return end;
}

/**
 * The grants after the card hours open at `at`: every live week that has not used its six hours
 * gets them, each starting where the previous card hours end. Returns the grants it changed.
 */
export function openCardWindows(grants: readonly WireGoldGrant[], at: number): WireGoldGrant[] {
    let cursor = cardChainEnd(grants, at) ?? at;
    const opened: WireGoldGrant[] = [];
    for (const grant of liveGrants(grants, at)) {
        if (grant.cardsStartedAt !== null) continue;
        opened.push({ ...grant, cardsStartedAt: new Date(cursor).toISOString(), cardsEndsAt: new Date(cursor + GOLD_CARD_WINDOW_MS).toISOString() });
        cursor += GOLD_CARD_WINDOW_MS;
    }
    return opened;
}

/** `grants` with `changed` laid over them by id. */
export function withGrants(grants: readonly WireGoldGrant[], changed: readonly WireGoldGrant[]): WireGoldGrant[] {
    const byId = new Map(changed.map((grant) => [grant.id, grant]));
    return grants.map((grant) => byId.get(grant.id) ?? grant);
}

export interface GoldAccess {
    /** A Gold week is running. */
    gold: boolean;
    /** The week the cards open from: the first live week with unused card hours, else the running one. */
    grantId: string | null;
    /** The end of every stacked week. */
    goldEndsAt: number | null;
    /** The paid cards are open right now. */
    cardsOpen: boolean;
    cardsEndsAt: number | null;
    /** Whole minutes of card time left, rounded up; 0 when closed. */
    cardMinutesLeft: number;
    /** Some live week has card hours that have not been opened yet. */
    canOpenCards: boolean;
    /** Card hours opening the cards now would add (6 per such week). */
    cardHoursToOpen: number;
    /** Gold runs, the cards are closed and no week has card hours left. */
    cardsUsedUp: boolean;
}

export const NO_GOLD_ACCESS: GoldAccess = {
    gold: false,
    grantId: null,
    goldEndsAt: null,
    cardsOpen: false,
    cardsEndsAt: null,
    cardMinutesLeft: 0,
    canOpenCards: false,
    cardHoursToOpen: 0,
    cardsUsedUp: false,
};

/** What the grants allow at `now` (server clock). A purchase makes Gold irrelevant. */
export function goldAccessAt(grants: readonly WireGoldGrant[], purchased: boolean, now: number): GoldAccess {
    if (purchased) return NO_GOLD_ACCESS;
    const running = activeGrant(grants, now);
    const goldEndsAt = goldEndAt(grants, now);
    if (!running || goldEndsAt === null) return NO_GOLD_ACCESS;
    const unopened = liveGrants(grants, now).filter((grant) => grant.cardsStartedAt === null);
    const chainEnd = cardChainEnd(grants, now);
    const cardsEndsAt = chainEnd === null ? null : Math.min(chainEnd, goldEndsAt);
    const cardsOpen = cardsEndsAt !== null && now < cardsEndsAt;
    return {
        gold: true,
        grantId: unopened[0]?.id ?? running.id,
        goldEndsAt,
        cardsOpen,
        cardsEndsAt: cardsOpen ? cardsEndsAt : null,
        cardMinutesLeft: cardsOpen && cardsEndsAt !== null ? Math.ceil((cardsEndsAt - now) / 60_000) : 0,
        canOpenCards: unopened.length > 0,
        cardHoursToOpen: unopened.length * (GOLD_CARD_WINDOW_MS / HOUR_MS),
        cardsUsedUp: !cardsOpen && unopened.length === 0,
    };
}

/** The next moment the access at `now` changes by itself (a window or a week ends), or null. */
export function nextGoldBoundary(grants: readonly WireGoldGrant[], purchased: boolean, now: number): number | null {
    if (purchased) return null;
    const times = grants.flatMap((grant) => [ms(grant.startedAt), ms(grant.endsAt), ms(grant.cardsStartedAt), cardWindowEnd(grant)])
        .filter((time): time is number => time !== null && time > now);
    return times.length ? Math.min(...times) : null;
}

// --- Invite codes ---------------------------------------------------------------------------

/** Upper case, letters and digits only: `abcd-2345` and `ABCD 2345` are the same code. */
export function normalizeInviteCode(value: string): string {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, INVITE_CODE_LENGTH);
}

export function isValidInviteCode(value: string): boolean {
    if (value.length !== INVITE_CODE_LENGTH) return false;
    return Array.from(value).every((character) => INVITE_CODE_ALPHABET.includes(character));
}

export function inviteLink(code: string): string {
    return `${INVITE_LINK_BASE}${code}`;
}

/** The code inside a shared invitation link (web or app scheme), or null. */
export function inviteCodeFromUrl(url: string): string | null {
    const match = /^(?:https:\/\/tusankim\.vercel\.app\/uygulama\/davet\/|tusankim:\/\/davet\/)([A-Za-z0-9-]{1,20})\/?(?:[?#].*)?$/i.exec(url.trim());
    if (!match) return null;
    const code = normalizeInviteCode(match[1]);
    return isValidInviteCode(code) ? code : null;
}

// --- Parsing the reply ----------------------------------------------------------------------

const SOURCES: readonly GoldGrantSource[] = ['welcome', 'invited', 'inviter'];

function isoOrNull(value: unknown): string | null | undefined {
    if (value === null) return null;
    if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return undefined;
    return value;
}

function parseGrant(value: unknown): WireGoldGrant | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    if (typeof raw.id !== 'string' || !raw.id || raw.id.length > 64) return null;
    if (!SOURCES.includes(raw.source as GoldGrantSource)) return null;
    const createdAt = isoOrNull(raw.createdAt);
    const startedAt = isoOrNull(raw.startedAt);
    const endsAt = isoOrNull(raw.endsAt);
    const cardsStartedAt = isoOrNull(raw.cardsStartedAt);
    const cardsEndsAt = isoOrNull(raw.cardsEndsAt);
    if (!createdAt || startedAt === undefined || endsAt === undefined
        || cardsStartedAt === undefined || cardsEndsAt === undefined) return null;
    return { id: raw.id, source: raw.source as GoldGrantSource, createdAt, startedAt, endsAt, cardsStartedAt, cardsEndsAt };
}

/** A reply of the right shape, or null; the app then keeps what it had (fail closed). */
export function parseTrialStatus(value: unknown): TrialStatusReply | null {
    if (!value || typeof value !== 'object') return null;
    const raw = value as Record<string, unknown>;
    const serverTime = isoOrNull(raw.serverTime);
    if (!serverTime || typeof raw.purchased !== 'boolean' || !Array.isArray(raw.grants)) return null;
    const grants: WireGoldGrant[] = [];
    for (const entry of raw.grants.slice(0, 50)) {
        const grant = parseGrant(entry);
        if (!grant) return null;
        grants.push(grant);
    }
    const invite = raw.invite as Record<string, unknown> | undefined;
    if (!invite || typeof invite.code !== 'string' || !isValidInviteCode(invite.code)) return null;
    const successful = Number(invite.successful);
    if (!Number.isInteger(successful) || successful < 0) return null;
    const redeemedCode = invite.redeemedCode === null ? null
        : typeof invite.redeemedCode === 'string' && isValidInviteCode(invite.redeemedCode) ? invite.redeemedCode : undefined;
    if (redeemedCode === undefined) return null;
    return {
        serverTime,
        purchased: raw.purchased,
        grants,
        invite: {
            code: invite.code,
            link: inviteLink(invite.code),
            successful,
            remaining: Math.max(0, INVITE_MAX_SUCCESSFUL - successful),
            redeemedCode,
        },
    };
}

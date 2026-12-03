import { createHmac, randomInt, randomUUID } from 'node:crypto';
import {
    GOLD_DURATION_MS,
    INVITE_CODE_ALPHABET,
    INVITE_CODE_LENGTH,
    INVITE_MAX_SUCCESSFUL,
    cardWindowEnd,
    goldAccessAt,
    inviteLink,
    isValidInviteCode,
    nextWeekStart,
    normalizeInviteCode,
    openCardWindows,
} from '../../lib/trialContract.ts';
import type { TrialStatusReply, WireGoldGrant } from '../../lib/trialContract.ts';
import { AccountError } from './errors.ts';
import type { RateLimiter } from './rateLimit.ts';
import type { AccountStore, GoldGrantRow, GoldGrantSourceColumn } from './store.ts';

/*
 * Free Gold weeks and invitations (docs/DENEME_VE_DAVET.md). Every period is measured with the
 * server's clock, so a device whose clock is set back gains nothing. Rights live here, not on the
 * device: a reinstall finds the same weeks, and a deleted account re-registered with the same
 * address does not earn its own week or redeem a code again (welcome_claims, invites.invitee_hash).
 */

const HOUR = 60 * 60 * 1000;
/** Code attempts one account may make per hour, and one network address. */
const REDEEM_PER_USER_HOUR = 5;
const REDEEM_PER_IP_HOUR = 20;
const STATUS_PER_USER_HOUR = 600;

export interface TrialServiceDeps {
    store: AccountStore;
    limiter: RateLimiter;
    /** Keys the address hashes; the account server's own secret. */
    secret: string;
    now?: () => number;
}

type Body = Record<string, unknown>;

function iso(value: number | null): string | null {
    return value === null ? null : new Date(value).toISOString();
}

function toWire(row: GoldGrantRow): WireGoldGrant {
    const wire: WireGoldGrant = {
        id: row.id,
        source: row.source,
        createdAt: iso(row.createdAt) as string,
        startedAt: iso(row.startedAt),
        endsAt: iso(row.endsAt),
        cardsStartedAt: iso(row.cardsStartedAt),
        cardsEndsAt: null,
    };
    return { ...wire, cardsEndsAt: iso(cardWindowEnd(wire)) };
}

function grantIdFrom(body: Body): string {
    const id = body.grantId;
    if (typeof id !== 'string' || !id || id.length > 64) throw new AccountError('invalid_input', 400);
    return id;
}

export class TrialService {
    private readonly store: AccountStore;
    private readonly limiter: RateLimiter;
    private readonly secret: string;
    private readonly now: () => number;

    constructor(deps: TrialServiceDeps) {
        this.store = deps.store;
        this.limiter = deps.limiter;
        this.secret = deps.secret;
        this.now = deps.now ?? Date.now;
    }

    /**
     * The whole picture for the signed-in account. The first call earns the account's own week,
     * which starts at once; a purchase the app reports is recorded and ends further grants.
     */
    status(userId: string, body: Body = {}): TrialStatusReply {
        this.limit(`gold-status:${userId}`, STATUS_PER_USER_HOUR, HOUR);
        const now = this.now();
        this.store.transaction(() => {
            if (body.purchased === true) this.store.markPurchased(userId, now);
            this.ensureInviteCode(userId);
            if (this.store.purchasedAt(userId) === null) this.ensureWelcome(userId, now);
        });
        return this.reply(userId, now);
    }

    /**
     * Starts an earned week. Weeks stack: one started while Gold runs begins where it ends, and
     * while the cards are open its six card hours are added to their end at once.
     */
    start(userId: string, body: Body): TrialStatusReply {
        const id = grantIdFrom(body);
        const now = this.now();
        this.store.transaction(() => {
            const grant = this.store.findGoldGrant(userId, id);
            if (!grant) throw new AccountError('not_found', 404);
            if (grant.startedAt !== null) return;
            this.startStacked(userId, id, now);
        });
        return this.reply(userId, now);
    }

    /**
     * Opens the card hours of every live week that has not used them, one after another.
     * Idempotent. A device that opened them offline reports when (`openedAt`, on the server clock
     * it last saw), clamped between the week's start and now; a later report never moves them.
     */
    openCards(userId: string, body: Body): TrialStatusReply {
        const id = grantIdFrom(body);
        const now = this.now();
        let claimed: number | null = null;
        if (body.openedAt !== undefined) {
            claimed = typeof body.openedAt === 'string' ? Date.parse(body.openedAt) : NaN;
            if (!Number.isFinite(claimed)) throw new AccountError('invalid_input', 400);
        }
        this.store.transaction(() => {
            const grant = this.store.findGoldGrant(userId, id);
            if (!grant) throw new AccountError('not_found', 404);
            if (grant.startedAt === null || grant.endsAt === null) throw new AccountError('invalid_input', 400);
            if (grant.cardsStartedAt !== null) return;
            const at = Math.min(now, Math.max(grant.startedAt, claimed ?? now));
            // Weeks that have ended are never reopened.
            for (const opened of openCardWindows(this.store.listGoldGrants(userId).map(toWire), at)) {
                this.store.setGoldCardsStarted(opened.id, Date.parse(opened.cardsStartedAt as string));
            }
        });
        return this.reply(userId, now);
    }

    /**
     * Redeems a friend's code: both accounts earn a week that waits for "Başlat". An account that
     * bought the catalog earns nothing, but its code still counts for the friend and its own
     * invitations still reward the friends who use them.
     */
    redeem(userId: string, body: Body, ip: string): TrialStatusReply {
        this.limit(`invite-redeem:user:${userId}`, REDEEM_PER_USER_HOUR, HOUR);
        this.limit(`invite-redeem:ip:${ip}`, REDEEM_PER_IP_HOUR, HOUR);
        const code = normalizeInviteCode(typeof body.code === 'string' ? body.code : '');
        if (!isValidInviteCode(code)) throw new AccountError('invite_invalid', 400);
        const now = this.now();
        this.store.transaction(() => {
            const inviterId = this.store.findUserIdByInviteCode(code);
            if (!inviterId) throw new AccountError('invite_invalid', 404);
            if (inviterId === userId) throw new AccountError('invite_own_code', 400);
            const inviteeHash = this.addressHash(userId);
            if (this.store.redeemedInvite(userId, inviteeHash)) throw new AccountError('invite_already_used', 409);
            if (this.store.countSuccessfulInvites(inviterId) >= INVITE_MAX_SUCCESSFUL) {
                throw new AccountError('invite_exhausted', 409);
            }
            this.store.insertInvite({ inviteeId: userId, inviteeHash, inviterId, code, createdAt: now });
            if (this.store.purchasedAt(userId) === null) this.grant(userId, 'invited', now);
            if (this.store.purchasedAt(inviterId) === null) this.grant(inviterId, 'inviter', now);
        });
        return this.reply(userId, now);
    }

    private reply(userId: string, now: number): TrialStatusReply {
        const code = this.store.inviteCode(userId) ?? this.ensureInviteCode(userId);
        const successful = this.store.countSuccessfulInvites(userId);
        return {
            serverTime: new Date(now).toISOString(),
            purchased: this.store.purchasedAt(userId) !== null,
            grants: this.store.listGoldGrants(userId).map(toWire),
            invite: {
                code,
                link: inviteLink(code),
                successful,
                remaining: Math.max(0, INVITE_MAX_SUCCESSFUL - successful),
                redeemedCode: this.store.redeemedInvite(userId, this.addressHash(userId)),
            },
        };
    }

    private ensureWelcome(userId: string, now: number): void {
        if (this.store.listGoldGrants(userId).some((grant) => grant.source === 'welcome')) return;
        const claim = this.addressHash(userId);
        if (this.store.hasWelcomeClaim(claim)) return;
        this.store.insertWelcomeClaim(claim, now);
        // Earned and started in the same moment, stacked behind any week already running.
        const id = this.grant(userId, 'welcome', now);
        this.startStacked(userId, id, now);
    }

    private grant(userId: string, source: GoldGrantSourceColumn, now: number): string {
        const id = randomUUID();
        this.store.insertGoldGrant({ id, userId, source, createdAt: now, startedAt: null, endsAt: null, cardsStartedAt: null });
        return id;
    }

    /** Starts a week where the started ones end; open cards get its six hours added at once. */
    private startStacked(userId: string, id: string, now: number): void {
        const before = this.store.listGoldGrants(userId).map(toWire);
        const cardsOpen = goldAccessAt(before, false, now).cardsOpen;
        const start = nextWeekStart(before, now);
        this.store.startGoldGrant(id, start, start + GOLD_DURATION_MS);
        if (!cardsOpen) return;
        const after = this.store.listGoldGrants(userId).map(toWire);
        for (const opened of openCardWindows(after, now)) {
            if (opened.id === id) this.store.setGoldCardsStarted(id, Date.parse(opened.cardsStartedAt as string));
        }
    }

    private ensureInviteCode(userId: string): string {
        const existing = this.store.inviteCode(userId);
        if (existing) return existing;
        for (let attempt = 0; attempt < 20; attempt += 1) {
            const code = Array.from({ length: INVITE_CODE_LENGTH },
                () => INVITE_CODE_ALPHABET[randomInt(INVITE_CODE_ALPHABET.length)]).join('');
            if (this.store.trySetInviteCode(userId, code)) return code;
            const now = this.store.inviteCode(userId);
            if (now) return now;
        }
        throw new AccountError('server_error', 500);
    }

    /** A keyed hash of the account's address: equal for a re-registered account, unreadable otherwise. */
    private addressHash(userId: string): string {
        const user = this.store.findUserById(userId);
        if (!user) throw new AccountError('unauthorized', 401);
        return createHmac('sha256', this.secret).update(`gold:${user.email}`).digest('hex');
    }

    private limit(key: string, limit: number, windowMs: number): void {
        const decision = this.limiter.take(key, limit, windowMs);
        if (!decision.ok) throw new AccountError('rate_limited', 429, undefined, { retryAfter: decision.retryAfter });
    }
}

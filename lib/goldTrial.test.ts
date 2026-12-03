import { describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ rows: new Map<string, string>() }));
vi.mock('./db', () => ({
    getDB: () => ({
        getFirstSync: (_sql: string, key: string) => (holder.rows.has(key) ? { value: holder.rows.get(key) } : null),
        runSync: (sql: string, key: string, value?: string) => {
            if (sql.startsWith('DELETE')) holder.rows.delete(key);
            else holder.rows.set(key, value ?? '');
        },
    }),
}));

vi.mock('react-native-purchases', () => ({ default: {}, LOG_LEVEL: { DEBUG: 'DEBUG' } }));

import {
    CLOCK_ROLLBACK_TOLERANCE_MS,
    advanceGoldClock,
    cacheFromReply,
    clearGoldCache,
    goldAccessFromCache,
    nextGoldChangeAt,
    openCardsOffline,
    readGoldCache,
    writeGoldCache,
} from './goldTrial';
import {
    GOLD_CARD_WINDOW_MS,
    GOLD_DURATION_MS,
    goldAccessAt,
    inviteCodeFromUrl,
    isValidInviteCode,
    normalizeInviteCode,
    parseTrialStatus,
    pendingGrants,
    type TrialStatusReply,
    type WireGoldGrant,
} from './trialContract';
import { combineCatalogAccess, type CatalogAccessState } from './catalogPurchases';

const HOUR = 60 * 60 * 1000;
const T0 = Date.parse('2026-12-01T09:00:00.000Z');
const iso = (time: number) => new Date(time).toISOString();

function grant(overrides: Partial<WireGoldGrant> = {}): WireGoldGrant {
    return {
        id: 'g1',
        source: 'welcome',
        createdAt: iso(T0),
        startedAt: iso(T0),
        endsAt: iso(T0 + GOLD_DURATION_MS),
        cardsStartedAt: null,
        cardsEndsAt: null,
        ...overrides,
    };
}

function reply(grants: WireGoldGrant[], serverTime = T0, purchased = false): TrialStatusReply {
    return {
        serverTime: iso(serverTime),
        purchased,
        grants,
        invite: { code: 'ABCD2345', link: 'tusankim://davet/ABCD2345', successful: 0, remaining: 3, redeemedCode: null },
    };
}

describe('Gold week rules (lib/trialContract.ts)', () => {
    it('a welcome week that the server started runs at once, with the cards still closed', () => {
        const access = goldAccessAt([grant()], false, T0 + HOUR);
        expect(access).toMatchObject({ gold: true, grantId: 'g1', cardsOpen: false, canOpenCards: true });
        expect(access.goldEndsAt).toBe(T0 + 168 * HOUR);
    });

    it('ends the week after exactly 168 hours', () => {
        expect(goldAccessAt([grant()], false, T0 + 168 * HOUR - 1).gold).toBe(true);
        expect(goldAccessAt([grant()], false, T0 + 168 * HOUR).gold).toBe(false);
    });

    it('opens the cards for 6 hours from the first opening and then locks them for the week', () => {
        const opened = grant({ cardsStartedAt: iso(T0 + 24 * HOUR) });
        const during = goldAccessAt([opened], false, T0 + 24 * HOUR + 5 * HOUR);
        expect(during).toMatchObject({ cardsOpen: true, cardMinutesLeft: 60, canOpenCards: false });
        const after = goldAccessAt([opened], false, T0 + 24 * HOUR + GOLD_CARD_WINDOW_MS);
        expect(after).toMatchObject({ gold: true, cardsOpen: false, cardsUsedUp: true, canOpenCards: false });
    });

    it('cuts the card hours at the end of the week', () => {
        const late = grant({ cardsStartedAt: iso(T0 + 166 * HOUR) });
        expect(goldAccessAt([late], false, T0 + 167 * HOUR).cardsEndsAt).toBe(T0 + 168 * HOUR);
        expect(goldAccessAt([late], false, T0 + 168 * HOUR)).toMatchObject({ gold: false, cardsOpen: false });
    });

    it('a purchase makes Gold irrelevant', () => {
        expect(goldAccessAt([grant({ cardsStartedAt: iso(T0) })], true, T0 + HOUR).gold).toBe(false);
    });

    it('keeps earned weeks pending, oldest first, until the learner starts them', () => {
        const queued = [
            grant({ id: 'b', source: 'inviter', createdAt: iso(T0 + 2 * HOUR), startedAt: null, endsAt: null }),
            grant({ id: 'a', source: 'invited', createdAt: iso(T0 + HOUR), startedAt: null, endsAt: null }),
        ];
        expect(pendingGrants(queued).map((item) => item.id)).toEqual(['a', 'b']);
        expect(goldAccessAt(queued, false, T0 + 3 * HOUR).gold).toBe(false);
    });

    it('normalizes invite codes and reads them from shared links', () => {
        expect(normalizeInviteCode('abcd-2345')).toBe('ABCD2345');
        expect(isValidInviteCode('ABCD2345')).toBe(true);
        expect(isValidInviteCode('ABCD1345')).toBe(false); // 1 is not in the alphabet
        expect(inviteCodeFromUrl('tusankim://davet/abcd2345')).toBe('ABCD2345');
        expect(inviteCodeFromUrl('https://tusankim.vercel.app/uygulama/davet/ABCD2345?x=1')).toBe('ABCD2345');
        expect(inviteCodeFromUrl('https://evil.example/davet/ABCD2345')).toBeNull();
    });

    it('refuses a malformed status reply (fail closed)', () => {
        expect(parseTrialStatus(reply([grant()]))).not.toBeNull();
        expect(parseTrialStatus({ ...reply([grant()]), purchased: 'yes' })).toBeNull();
        expect(parseTrialStatus({ ...reply([grant()]), grants: [{ id: 'x', source: 'gift' }] })).toBeNull();
        expect(parseTrialStatus({ ...reply([grant()]), invite: { code: 'nope' } })).toBeNull();
    });
});

describe('the device cache of Gold weeks (lib/goldTrial.ts)', () => {
    it('round-trips through settings and clears on sign-out', () => {
        const cache = cacheFromReply('user-1', reply([grant()]), T0, null);
        writeGoldCache(cache);
        expect(readGoldCache()).toEqual(cache);
        clearGoldCache();
        expect(readGoldCache()).toBeNull();
    });

    it('counts in server time even when the device clock is wrong', () => {
        // The device runs two hours behind the server.
        const cache = cacheFromReply('user-1', reply([grant({ cardsStartedAt: iso(T0) })]), T0 - 2 * HOUR, null);
        const access = goldAccessFromCache(cache, T0 - 2 * HOUR + 5 * HOUR);
        expect(access).toMatchObject({ cardsOpen: true, cardMinutesLeft: 60 });
        expect(goldAccessFromCache(cache, T0 - 2 * HOUR + 6 * HOUR).cardsOpen).toBe(false);
    });

    it('locks when the clock reaches the boundary and says when that is', () => {
        const cache = cacheFromReply('user-1', reply([grant({ cardsStartedAt: iso(T0) })]), T0, null);
        expect(nextGoldChangeAt(cache, T0)).toBe(T0 + GOLD_CARD_WINDOW_MS);
        expect(goldAccessFromCache(cache, T0 + GOLD_CARD_WINDOW_MS)).toMatchObject({ cardsOpen: false, cardsUsedUp: true });
        expect(nextGoldChangeAt(cache, T0 + GOLD_CARD_WINDOW_MS)).toBe(T0 + GOLD_DURATION_MS);
    });

    it('turning the clock back cannot extend the hours: the cache is in doubt and closed', () => {
        let cache = cacheFromReply('user-1', reply([grant({ cardsStartedAt: iso(T0) })]), T0, null);
        cache = advanceGoldClock(cache, T0 + 5 * HOUR);
        expect(cache.highWater).toBe(T0 + 5 * HOUR);
        // Back by one minute: small drift is tolerated, the clock does not run backwards.
        expect(goldAccessFromCache(cache, T0 + 5 * HOUR - 60_000)).toMatchObject({ cardsOpen: true, cardMinutesLeft: 60 });
        // Back by an hour: closed until the server answers again.
        const rolledBack = T0 + 5 * HOUR - CLOCK_ROLLBACK_TOLERANCE_MS - HOUR;
        expect(goldAccessFromCache(cache, rolledBack)).toMatchObject({ gold: false, cardsOpen: false });
        expect(nextGoldChangeAt(cache, rolledBack)).toBeNull();
        // The server's next answer resets the mark.
        const settled = cacheFromReply('user-1', reply(cache.status.grants, T0 + 5 * HOUR + 10_000), rolledBack, cache);
        expect(goldAccessFromCache(settled, rolledBack).cardsOpen).toBe(true);
    });

    it('opens the card hours offline and keeps them until the server has recorded them', () => {
        const cache = cacheFromReply('user-1', reply([grant()]), T0, null);
        const offline = openCardsOffline(cache, T0 + 2 * HOUR);
        expect(offline?.pendingCardOpen).toEqual({ grantId: 'g1', openedAt: T0 + 2 * HOUR });
        expect(goldAccessFromCache(offline, T0 + 3 * HOUR)).toMatchObject({ cardsOpen: true, cardMinutesLeft: 300 });
        expect(goldAccessFromCache(offline, T0 + 8 * HOUR).cardsOpen).toBe(false);

        // A reply that does not know about the opening yet keeps it pending...
        const stale = cacheFromReply('user-1', reply([grant()], T0 + 3 * HOUR), T0 + 3 * HOUR, offline);
        expect(stale.pendingCardOpen).toEqual(offline?.pendingCardOpen);
        expect(goldAccessFromCache(stale, T0 + 3 * HOUR).cardsOpen).toBe(true);
        // ...and the reply after the report settles it on the server's record.
        const reported = cacheFromReply('user-1', reply([grant({ cardsStartedAt: iso(T0 + 2 * HOUR) })], T0 + 3 * HOUR), T0 + 3 * HOUR, stale);
        expect(reported.pendingCardOpen).toBeNull();
        expect(goldAccessFromCache(reported, T0 + 3 * HOUR)).toMatchObject({ cardsOpen: true, cardMinutesLeft: 300 });
    });

    it('opens every stacked week\'s card hours offline, one after another', () => {
        const stacked = grant({ id: 'g2', source: 'invited', startedAt: iso(T0 + GOLD_DURATION_MS), endsAt: iso(T0 + 2 * GOLD_DURATION_MS) });
        const cache = cacheFromReply('user-1', reply([grant(), stacked]), T0, null);
        expect(goldAccessFromCache(cache, T0 + HOUR)).toMatchObject({ goldEndsAt: T0 + 2 * GOLD_DURATION_MS, cardHoursToOpen: 12 });
        const offline = openCardsOffline(cache, T0 + HOUR);
        expect(goldAccessFromCache(offline, T0 + 2 * HOUR)).toMatchObject({ cardsOpen: true, cardMinutesLeft: 11 * 60, canOpenCards: false });
        expect(goldAccessFromCache(offline, T0 + 13 * HOUR)).toMatchObject({ cardsOpen: false, cardsUsedUp: true });
    });

    it('cannot open the hours offline twice or without a running week', () => {
        const used = cacheFromReply('user-1', reply([grant({ cardsStartedAt: iso(T0) })]), T0, null);
        expect(openCardsOffline(used, T0 + HOUR)).toBeNull();
        const none = cacheFromReply('user-1', reply([]), T0, null);
        expect(openCardsOffline(none, T0)).toBeNull();
    });

    it('drops another account\'s pending opening', () => {
        const cache = openCardsOffline(cacheFromReply('user-1', reply([grant()]), T0, null), T0)!;
        expect(cacheFromReply('user-2', reply([grant()]), T0, cache).pendingCardOpen).toBeNull();
    });

    it('is closed with no cache at all', () => {
        expect(goldAccessFromCache(null, T0).gold).toBe(false);
    });
});

describe('the catalog access AppContext publishes (combineCatalogAccess)', () => {
    const store: CatalogAccessState = {
        status: 'ready', hasAccess: false, previewAccess: false, configured: true, productAvailable: true,
        access: 'none', gold: null,
    } as CatalogAccessState;

    it('is Gold while a week runs', () => {
        const gold = goldAccessAt([grant({ cardsStartedAt: iso(T0) })], false, T0 + HOUR);
        expect(combineCatalogAccess(store, gold)).toMatchObject({ access: 'gold', hasAccess: false, gold: { cardsOpen: true } });
    });

    it('a purchase lifts Gold and its limits', () => {
        const gold = goldAccessAt([grant({ cardsStartedAt: iso(T0) })], false, T0 + HOUR);
        expect(combineCatalogAccess({ ...store, hasAccess: true }, gold)).toMatchObject({ access: 'purchased', gold: null });
    });

    it('is none when the week has ended', () => {
        const gold = goldAccessAt([grant()], false, T0 + GOLD_DURATION_MS);
        expect(combineCatalogAccess(store, gold)).toMatchObject({ access: 'none', gold: null });
    });
});

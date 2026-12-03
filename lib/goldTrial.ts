import { getDB } from './db';
import {
    NO_GOLD_ACCESS,
    goldAccessAt,
    nextGoldBoundary,
    openCardWindows,
    parseTrialStatus,
    withGrants,
    type GoldAccess,
    type TrialStatusReply,
    type WireGoldGrant,
} from './trialContract';

/*
 * The device's copy of the account's Gold weeks (docs/DENEME_VE_DAVET.md §Çevrimdışı). The server
 * owns the rights; this cache lets the card hours keep counting with no network and settles with
 * the server on the next connection. It lives in `settings` under a key sync never carries
 * (lib/sync/syncDb.ts SYNCED_SETTING_KEYS), and is cleared when the account signs out.
 *
 * Time is the server's: the cache keeps the offset between the server's clock and the device's,
 * and the latest server-clock moment the device has seen (`highWater`). The clock it reads never
 * runs backwards, and a device clock set back further than a small tolerance is "in doubt": the
 * paid cards close until the server answers again.
 */

export const GOLD_CACHE_KEY = 'gold_trial_cache_v1';
/** A device clock behind the last seen moment by more than this is treated as tampered. */
export const CLOCK_ROLLBACK_TOLERANCE_MS = 5 * 60 * 1000;

export interface GoldTrialCache {
    userId: string;
    status: TrialStatusReply;
    /** Server clock minus device clock when the status arrived. */
    offsetMs: number;
    /** The latest server-clock moment this device has seen. */
    highWater: number;
    /** Card hours opened while offline, still to be reported (server-clock time). */
    pendingCardOpen: { grantId: string; openedAt: number } | null;
}

export interface GoldClock {
    now: number;
    /** The device clock went back; nothing time-limited is open until the server answers. */
    inDoubt: boolean;
}

export function readGoldCache(): GoldTrialCache | null {
    try {
        const raw = getDB().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', GOLD_CACHE_KEY)?.value;
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<GoldTrialCache>;
        const status = parseTrialStatus(parsed.status);
        if (!status || typeof parsed.userId !== 'string' || !Number.isFinite(parsed.offsetMs) || !Number.isFinite(parsed.highWater)) {
            return null;
        }
        const pending = parsed.pendingCardOpen;
        return {
            userId: parsed.userId,
            status,
            offsetMs: Number(parsed.offsetMs),
            highWater: Number(parsed.highWater),
            pendingCardOpen: pending && typeof pending.grantId === 'string' && Number.isFinite(pending.openedAt)
                ? { grantId: pending.grantId, openedAt: Number(pending.openedAt) }
                : null,
        };
    } catch {
        return null;
    }
}

export function writeGoldCache(cache: GoldTrialCache): void {
    getDB().runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', GOLD_CACHE_KEY, JSON.stringify(cache));
}

export function clearGoldCache(): void {
    try {
        getDB().runSync('DELETE FROM settings WHERE key = ?', GOLD_CACHE_KEY);
    } catch {
        // Nothing stored, or the collection is not open yet: there is nothing to clear.
    }
}

/** The server-clock reading for `cache` at device time `localNow`. */
export function goldClock(cache: GoldTrialCache, localNow: number): GoldClock {
    const estimate = localNow + cache.offsetMs;
    return {
        now: Math.max(estimate, cache.highWater),
        inDoubt: estimate < cache.highWater - CLOCK_ROLLBACK_TOLERANCE_MS,
    };
}

/** The cache after a server reply received at device time `localNow`. */
export function cacheFromReply(
    userId: string,
    status: TrialStatusReply,
    localNow: number,
    previous: GoldTrialCache | null,
): GoldTrialCache {
    const serverNow = Date.parse(status.serverTime);
    const sameUser = previous?.userId === userId;
    const pending = sameUser ? previous?.pendingCardOpen ?? null : null;
    const reported = pending && status.grants.some((grant) => grant.id === pending.grantId && grant.cardsStartedAt !== null);
    return {
        userId,
        status,
        offsetMs: serverNow - localNow,
        // The server's word resets the clock: a high-water mark from a tampered device clock
        // must not outlive the answer that corrects it.
        highWater: serverNow,
        pendingCardOpen: reported ? null : pending,
    };
}

/** The grants with an offline card opening laid over them, as the device acts on them. */
function effectiveGrants(cache: GoldTrialCache): WireGoldGrant[] {
    const pending = cache.pendingCardOpen;
    const grants = cache.status.grants;
    if (!pending || !grants.some((grant) => grant.id === pending.grantId && grant.cardsStartedAt === null)) return grants;
    return withGrants(grants, openCardWindows(grants, pending.openedAt));
}

/** What the cache allows at device time `localNow`; closed when there is no cache or in doubt. */
export function goldAccessFromCache(cache: GoldTrialCache | null, localNow: number): GoldAccess {
    if (!cache) return NO_GOLD_ACCESS;
    const clock = goldClock(cache, localNow);
    if (clock.inDoubt) return NO_GOLD_ACCESS;
    return goldAccessAt(effectiveGrants(cache), cache.status.purchased, clock.now);
}

/** Device time at which the access next changes by itself, or null. */
export function nextGoldChangeAt(cache: GoldTrialCache | null, localNow: number): number | null {
    if (!cache) return null;
    const clock = goldClock(cache, localNow);
    if (clock.inDoubt) return null;
    const boundary = nextGoldBoundary(effectiveGrants(cache), cache.status.purchased, clock.now);
    return boundary === null ? null : localNow + (boundary - clock.now);
}

/** Moves the high-water mark to `localNow`, so a clock set back later is noticed. */
export function advanceGoldClock(cache: GoldTrialCache, localNow: number): GoldTrialCache {
    const clock = goldClock(cache, localNow);
    if (clock.inDoubt || clock.now <= cache.highWater) return cache;
    return { ...cache, highWater: clock.now };
}

/**
 * Opens the card hours of every live week on the device when the server cannot be reached. They
 * start counting at once and are reported on the next connection (TrialOpenCardsRequest).
 */
export function openCardsOffline(cache: GoldTrialCache, localNow: number): GoldTrialCache | null {
    const access = goldAccessFromCache(cache, localNow);
    if (!access.gold || !access.canOpenCards || !access.grantId) return null;
    return { ...cache, pendingCardOpen: { grantId: access.grantId, openedAt: goldClock(cache, localNow).now } };
}

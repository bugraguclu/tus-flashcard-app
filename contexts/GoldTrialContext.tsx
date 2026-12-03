import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { router } from 'expo-router';
import { useAccount } from './AccountContext';
import { useCatalogStatus } from './AppContext';
import { AccountRequestError, isAccountRequestError } from '../lib/accountApi';
import { createTrialClient } from '../lib/trialApi';
import { cacheFromReply, goldAccessFromCache, openCardsOffline } from '../lib/goldTrial';
import { normalizeInviteCode, type TrialStatusReply } from '../lib/trialContract';
import { confirm } from '../lib/confirm';
import { useI18n } from '../hooks/useI18n';

/*
 * The free Gold week and invitations, as the screens use them (docs/DENEME_VE_DAVET.md). This
 * provider talks to the account server and hands every answer to AppContext, which stays the one
 * source of the catalog's access state. A build without an account server, or a signed-out
 * learner, has no Gold: everything here then reports `available: false` or `signedIn: false`.
 * Studying never waits on it; without a network the last known picture keeps counting.
 */

/** A return to the app re-checks with the server at most this often. */
const FOREGROUND_REFRESH_MS = 2 * 60 * 1000;

interface GoldTrialContextValue {
    /** Gold and invitations exist in this build (an account server is configured). */
    available: boolean;
    signedIn: boolean;
    /** The last picture the server gave, or null. */
    status: TrialStatusReply | null;
    refreshing: boolean;
    refresh: () => Promise<void>;
    /** Starts an earned week that waits for "Başlat"; it is added to the end of any running one. */
    startGrant: (grantId: string) => Promise<void>;
    /** Opens the card hours of every live week; works offline and settles later. */
    openCards: () => Promise<void>;
    redeemCode: (code: string) => Promise<void>;
    /**
     * The free trial was asked for from the sign-in screen: once the account's Gold picture
     * arrives, open the cards and go to the deck list. `false` drops the request.
     */
    openCardsAfterSignIn: (wanted: boolean) => void;
}

const GoldTrialContext = createContext<GoldTrialContextValue>({
    available: false,
    signedIn: false,
    status: null,
    refreshing: false,
    refresh: async () => { },
    startGrant: () => Promise.reject(new AccountRequestError('not_configured')),
    openCards: () => Promise.reject(new AccountRequestError('not_configured')),
    redeemCode: () => Promise.reject(new AccountRequestError('not_configured')),
    openCardsAfterSignIn: () => { },
});

function isNetworkFailure(error: unknown): boolean {
    return isAccountRequestError(error) && (error.code === 'offline' || error.code === 'timeout');
}

export function GoldTrialProvider({ children }: { children: React.ReactNode }) {
    const { status: accountStatus, user, baseUrl, getToken } = useAccount();
    const { catalogAccess, goldCache, setGoldCache } = useCatalogStatus();
    const available = baseUrl !== null;
    const signedIn = accountStatus === 'signedIn' && Boolean(user);
    const userId = user?.id ?? null;
    const { l } = useI18n();
    const localizeRef = useRef(l);
    localizeRef.current = l;
    const [refreshing, setRefreshing] = useState(false);
    const lastRefreshRef = useRef(0);
    const cacheRef = useRef(goldCache);
    cacheRef.current = goldCache;
    const purchased = catalogAccess.hasAccess && !catalogAccess.previewAccess;
    const purchasedRef = useRef(purchased);
    purchasedRef.current = purchased;

    const client = useMemo(() => (baseUrl ? createTrialClient({
        baseUrl,
        clientLabel: Platform.OS === 'web' ? 'TusAnkim web' : 'TusAnkim iOS',
        getToken,
    }) : null), [baseUrl, getToken]);

    const store = useCallback((reply: TrialStatusReply) => {
        if (!userId) return;
        setGoldCache(cacheFromReply(userId, reply, Date.now(), cacheRef.current));
    }, [setGoldCache, userId]);

    const refresh = useCallback(async () => {
        if (!client || !userId) return;
        setRefreshing(true);
        try {
            let reply = await client.status(purchasedRef.current);
            // Card hours opened offline are reported with the moment they opened.
            const pending = cacheRef.current?.userId === userId ? cacheRef.current.pendingCardOpen : null;
            if (pending && reply.grants.some((grant) => grant.id === pending.grantId && grant.cardsStartedAt === null)) {
                reply = await client.openCards({ grantId: pending.grantId, openedAt: new Date(pending.openedAt).toISOString() });
            }
            lastRefreshRef.current = Date.now();
            store(reply);
        } catch (error) {
            // Offline: the cached picture keeps counting. Anything else leaves it as it was too;
            // a dropped session is handled by AccountContext, which then signs the learner out.
            if (!isNetworkFailure(error)) console.warn('[gold] status refresh failed:', error);
        } finally {
            setRefreshing(false);
        }
    }, [client, store, userId]);

    // Signing in fetches the picture (and earns the account's own week); signing out, or a
    // different account, drops the cached one so the cards close.
    useEffect(() => {
        if (accountStatus === 'loading') return;
        if (!signedIn || !userId) {
            if (cacheRef.current) setGoldCache(null);
            return;
        }
        if (cacheRef.current && cacheRef.current.userId !== userId) setGoldCache(null);
        void refresh();
    }, [accountStatus, signedIn, userId, refresh, setGoldCache]);

    // A purchase is reported once so the server stops granting weeks.
    useEffect(() => {
        if (purchased && signedIn && cacheRef.current && !cacheRef.current.status.purchased) void refresh();
    }, [purchased, signedIn, refresh]);

    useEffect(() => {
        if (!signedIn) return;
        const subscription = AppState.addEventListener('change', (next) => {
            if (next === 'active' && Date.now() - lastRefreshRef.current > FOREGROUND_REFRESH_MS) void refresh();
        });
        return () => subscription.remove();
    }, [signedIn, refresh]);

    // When the card hours or the week end, the cards lock and the catalog screen is suggested.
    const cardsOpen = catalogAccess.access === 'gold' && Boolean(catalogAccess.gold?.cardsOpen);
    const wasOpenRef = useRef(false);
    useEffect(() => {
        const wasOpen = wasOpenRef.current;
        wasOpenRef.current = cardsOpen;
        // Signing out closes the cards too, but nothing ran out: no notice then.
        if (!wasOpen || cardsOpen || !signedIn || catalogAccess.access === 'purchased') return;
        const localize = localizeRef.current;
        confirm(
            localize('Deneme süren doldu', 'Your trial time is up'),
            localize('Çalışma geçmişin saklanıyor.', 'Your study history is kept.'),
            () => router.push('/catalog'),
            { confirmLabel: localize('TUS Kartları', 'TUS cards') },
        );
    }, [cardsOpen, signedIn, catalogAccess.access]);

    const startGrant = useCallback(async (grantId: string) => {
        if (!client) throw new AccountRequestError('not_configured');
        store(await client.start(grantId));
    }, [client, store]);

    const openCards = useCallback(async () => {
        if (!client) throw new AccountRequestError('not_configured');
        const cache = cacheRef.current;
        const access = goldAccessFromCache(cache, Date.now());
        if (!cache || !access.grantId || !access.canOpenCards) return;
        try {
            store(await client.openCards({ grantId: access.grantId }));
        } catch (error) {
            if (!isNetworkFailure(error)) throw error;
            const offline = openCardsOffline(cache, Date.now());
            if (!offline) throw error;
            setGoldCache(offline);
        }
    }, [client, setGoldCache, store]);

    const redeemCode = useCallback(async (code: string) => {
        if (!client) throw new AccountRequestError('not_configured');
        store(await client.redeem(normalizeInviteCode(code)));
    }, [client, store]);

    const [cardsAfterSignIn, setCardsAfterSignIn] = useState(false);
    const openCardsAfterSignIn = useCallback((wanted: boolean) => setCardsAfterSignIn(wanted), []);
    useEffect(() => {
        if (!cardsAfterSignIn || !signedIn || !goldCache || goldCache.userId !== userId) return;
        setCardsAfterSignIn(false);
        const access = goldAccessFromCache(goldCache, Date.now());
        // No trial time left (or the cards are bought): the catalog screen says what there is.
        if (!access.canOpenCards && !access.cardsOpen) return;
        void (access.canOpenCards ? openCards() : Promise.resolve())
            .then(() => router.dismissTo('/decks' as never))
            .catch((error) => console.warn('[gold] cards could not open after sign-in:', error));
    }, [cardsAfterSignIn, signedIn, goldCache, userId, openCards]);

    const value = useMemo<GoldTrialContextValue>(() => ({
        available,
        signedIn,
        status: goldCache && goldCache.userId === userId ? goldCache.status : null,
        refreshing,
        refresh,
        startGrant,
        openCards,
        redeemCode,
        openCardsAfterSignIn,
    }), [available, signedIn, goldCache, userId, refreshing, refresh, startGrant, openCards, redeemCode, openCardsAfterSignIn]);

    return <GoldTrialContext.Provider value={value}>{children}</GoldTrialContext.Provider>;
}

export const useGoldTrial = () => useContext(GoldTrialContext);

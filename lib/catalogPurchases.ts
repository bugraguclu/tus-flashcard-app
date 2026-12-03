import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';
import Purchases, { LOG_LEVEL } from './purchasesSdk';
import { getDB } from './db';
import { CATALOG_INSTALL_KEY } from './catalogRows';
import type { GoldAccess } from './trialContract';

/** RevenueCat/App Store/Play Console identifiers that must match the store setup. */
export const BKA_PRODUCT = {
    entitlementId: 'bka_tus_complete',
    offeringId: 'default',
    productId: 'com.tusankim.bka.complete.lifetime',
    fallbackPrice: '₺2.000',
    amountTry: 2000,
} as const;

const STORE_REFRESH_TIMEOUT_MS = 8_000;
const DEV_PREVIEW_ENTITLEMENT_KEY = 'bka_catalog_dev_preview_entitled_v1';
const CATALOG_PAYMENT_REQUIRED = process.env.EXPO_PUBLIC_BKA_CATALOG_PAYMENT_REQUIRED === 'true';

export type CatalogAccessStatus = 'loading' | 'ready' | 'unconfigured' | 'error';

/**
 * How the learner reaches the paid cards: not at all, through a free Gold week (time-limited,
 * copy-protected; docs/DENEME_VE_DAVET.md) or through a purchase. `hasAccess` stays the
 * purchase alone, so everything that unlocks editing or exporting keeps meaning "bought".
 */
export type CatalogAccessKind = 'none' | 'gold' | 'purchased';

/** The running Gold week as the catalog sees it; times are on the server's clock (ms). */
export interface GoldCatalogAccess {
    grantId: string | null;
    /** When the week ends. */
    goldEndsAt: number | null;
    /** The six card hours are running. */
    cardsOpen: boolean;
    /** When they end, once opened. */
    cardsEndsAt: number | null;
    /** Whole minutes of card time left; 0 when closed. */
    cardMinutesLeft: number;
    /** Some running or stacked week has card hours that have not been opened yet. */
    canOpenCards: boolean;
    /** Card hours opening the cards now would add (six per such week). */
    cardHoursToOpen: number;
    /** Gold runs and no card hours are left. */
    cardsUsedUp: boolean;
}

export interface CatalogAccessState {
    status: CatalogAccessStatus;
    /** Bought from the store (or granted by the local preview while payment is disabled). */
    hasAccess: boolean;
    access: CatalogAccessKind;
    /** Set while a Gold week runs and nothing was bought; null otherwise. */
    gold: GoldCatalogAccess | null;
    /** Local access granted without contacting the store while payment is disabled. */
    previewAccess: boolean;
    configured: boolean;
    price: string;
    productAvailable: boolean;
    error?: string;
    /**
     * The store granted the pack but installing its cards failed, and why. Kept apart from
     * `error`, which is about the store: the buyer is told the purchase went through and is
     * offered the installation again (lib/catalogReconciliation.ts).
     */
    installError?: string;
}

export interface CatalogPurchaseResult {
    hasAccess: boolean;
    cancelled: boolean;
    /** The purchase waits for approval (Ask to Buy) or for the buyer to finish paying. */
    pending?: boolean;
    state: CatalogAccessState;
}

export const INITIAL_CATALOG_ACCESS: CatalogAccessState = {
    status: 'loading',
    hasAccess: false,
    access: 'none',
    gold: null,
    previewAccess: false,
    configured: false,
    price: BKA_PRODUCT.fallbackPrice,
    productAvailable: false,
};

let configuredKey: string | null = null;
let catalogPackage: PurchasesPackage | null = null;

/**
 * Payment is currently disabled by product decision. Setting the explicit build-time switch to
 * true restores the receipt-backed RevenueCat path without changing the catalog installer.
 */
export function isCatalogPurchaseSimulationEnabled(): boolean {
    return !CATALOG_PAYMENT_REQUIRED;
}

function localAccessState(hasAccess: boolean): CatalogAccessState {
    return {
        status: 'ready',
        hasAccess,
        access: hasAccess ? 'purchased' : 'none',
        gold: null,
        previewAccess: hasAccess,
        configured: false,
        price: BKA_PRODUCT.fallbackPrice,
        productAvailable: true,
    };
}

function hasPersistedDevelopmentPreview(): boolean {
    if (!isCatalogPurchaseSimulationEnabled()) return false;
    try {
        return getDB().getFirstSync<{ value: string }>(
            'SELECT value FROM settings WHERE key = ?',
            DEV_PREVIEW_ENTITLEMENT_KEY,
        )?.value === 'true';
    } catch {
        // Purchase state can be queried before SQLite startup in isolated tests or unusual
        // native lifecycle races. In that case remain locked until the next refresh.
        return false;
    }
}

function hasInstalledFullCatalog(): boolean {
    try {
        const value = getDB().getFirstSync<{ value: string }>(
            'SELECT value FROM settings WHERE key = ?',
            CATALOG_INSTALL_KEY,
        )?.value;
        return value === 'true' || value === 'full';
    } catch {
        return false;
    }
}

function persistDevelopmentPreview(): void {
    if (!isCatalogPurchaseSimulationEnabled()) return;
    getDB().runSync(
        'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
        DEV_PREVIEW_ENTITLEMENT_KEY,
        'true',
    );
}

function apiKeyForPlatform(): string {
    if (Platform.OS === 'ios') return process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY?.trim() ?? '';
    // The first commercial release is iOS-only. On every other platform the catalog stays locked
    // until a separate store product and billing implementation are deliberately shipped.
    return '';
}

function hasEntitlement(customerInfo: CustomerInfo): boolean {
    return customerInfo.entitlements.active[BKA_PRODUCT.entitlementId] !== undefined;
}

function formatError(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (error && typeof error === 'object' && 'message' in error) return String(error.message);
    return String(error);
}

function isCancelled(error: unknown): boolean {
    return Boolean(error && typeof error === 'object' && 'userCancelled' in error && error.userCancelled);
}

/**
 * RevenueCat's PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR: the purchase waits for a parent's
 * approval (Ask to Buy) or for the buyer to finish paying. Nothing failed; the store delivers
 * the purchase once it goes through.
 */
function isPaymentPending(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const { code, readableErrorCode, userInfo } = error as {
        code?: unknown;
        readableErrorCode?: unknown;
        userInfo?: { readableErrorCode?: unknown } | null;
    };
    return String(code) === '20'
        || readableErrorCode === 'PAYMENT_PENDING_ERROR'
        || userInfo?.readableErrorCode === 'PAYMENT_PENDING_ERROR';
}

function unconfiguredState(): CatalogAccessState {
    return {
        status: 'unconfigured',
        hasAccess: false,
        access: 'none',
        gold: null,
        previewAccess: false,
        configured: false,
        price: BKA_PRODUCT.fallbackPrice,
        productAvailable: false,
    };
}

function configurePurchases(): boolean {
    const apiKey = apiKeyForPlatform();
    if (!apiKey) return false;
    if (configuredKey === apiKey) return true;

    if (isCatalogPurchaseSimulationEnabled()) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    Purchases.configure({ apiKey });
    configuredKey = apiKey;
    return true;
}

function selectCatalogPackage(packages: readonly PurchasesPackage[]): PurchasesPackage | null {
    return packages.find((entry) => entry.product.identifier === BKA_PRODUCT.productId) ?? null;
}

function withTimeout<T>(operation: Promise<T>, label: string): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const timeout = setTimeout(
            () => reject(new Error(`${label} zaman aşımına uğradı. Bağlantını kontrol edip yeniden dene.`)),
            STORE_REFRESH_TIMEOUT_MS,
        );
        operation.then(
            (value) => { clearTimeout(timeout); resolve(value); },
            (error) => { clearTimeout(timeout); reject(error); },
        );
    });
}

/** Refresh entitlement and store-localized price. Receipt-backed state is the only release gate. */
export async function loadCatalogAccess(): Promise<CatalogAccessState> {
    try {
        if (isCatalogPurchaseSimulationEnabled()) {
            return localAccessState(hasPersistedDevelopmentPreview() || hasInstalledFullCatalog());
        }
        if (!configurePurchases()) return unconfiguredState();
        const [customerInfo, offerings] = await withTimeout(Promise.all([
            Purchases.getCustomerInfo(),
            Purchases.getOfferings(),
        ]), 'App Store bağlantısı');
        const offering = offerings.all[BKA_PRODUCT.offeringId] ?? offerings.current;
        catalogPackage = selectCatalogPackage(offering?.availablePackages ?? []);
        return {
            status: 'ready',
            hasAccess: hasEntitlement(customerInfo),
            access: hasEntitlement(customerInfo) ? 'purchased' : 'none',
            gold: null,
            previewAccess: false,
            configured: true,
            price: catalogPackage?.product.priceString ?? BKA_PRODUCT.fallbackPrice,
            productAvailable: Boolean(catalogPackage),
        };
    } catch (error) {
        catalogPackage = null;
        return {
            status: 'error',
            hasAccess: false,
            access: 'none',
            gold: null,
            previewAccess: false,
            configured: true,
            price: BKA_PRODUCT.fallbackPrice,
            productAvailable: false,
            error: formatError(error),
        };
    }
}

export async function purchaseBkaCatalog(): Promise<CatalogPurchaseResult> {
    try {
        // Current product mode grants local access without contacting Apple or RevenueCat.
        if (isCatalogPurchaseSimulationEnabled()) {
            persistDevelopmentPreview();
            const state = localAccessState(true);
            return { hasAccess: true, cancelled: false, state };
        }
        if (!configurePurchases()) {
            const state = unconfiguredState();
            return { hasAccess: state.hasAccess, cancelled: false, state };
        }
        if (!catalogPackage) {
            const refreshed = await loadCatalogAccess();
            if (!refreshed.productAvailable || !catalogPackage) {
                throw new Error(`Mağaza ürünü bulunamadı: ${BKA_PRODUCT.productId}`);
            }
        }
        const { customerInfo } = await Purchases.purchasePackage(catalogPackage);
        const hasAccess = hasEntitlement(customerInfo);
        const state = await loadCatalogAccess();
        return { hasAccess, cancelled: false, state: { ...state, hasAccess, access: hasAccess ? 'purchased' : 'none' } };
    } catch (error) {
        if (isCancelled(error)) {
            const state = await loadCatalogAccess();
            return { hasAccess: state.hasAccess, cancelled: true, state };
        }
        if (isPaymentPending(error)) {
            const state = await loadCatalogAccess();
            return { hasAccess: state.hasAccess, cancelled: false, pending: true, state };
        }
        const state: CatalogAccessState = {
            status: 'error',
            hasAccess: false,
            access: 'none',
            gold: null,
            previewAccess: false,
            configured: true,
            price: catalogPackage?.product.priceString ?? BKA_PRODUCT.fallbackPrice,
            productAvailable: Boolean(catalogPackage),
            error: formatError(error),
        };
        return { hasAccess: false, cancelled: false, state };
    }
}

export async function restoreBkaCatalogPurchase(): Promise<CatalogPurchaseResult> {
    try {
        if (isCatalogPurchaseSimulationEnabled()) {
            persistDevelopmentPreview();
            const state = localAccessState(true);
            return { hasAccess: true, cancelled: false, state };
        }
        if (!configurePurchases()) {
            const state = unconfiguredState();
            return { hasAccess: state.hasAccess, cancelled: false, state };
        }
        const customerInfo = await Purchases.restorePurchases();
        const hasAccess = hasEntitlement(customerInfo);
        const state = await loadCatalogAccess();
        return { hasAccess, cancelled: false, state: { ...state, hasAccess, access: hasAccess ? 'purchased' : 'none' } };
    } catch (error) {
        const state: CatalogAccessState = {
            status: 'error',
            hasAccess: false,
            access: 'none',
            gold: null,
            previewAccess: false,
            configured: true,
            price: catalogPackage?.product.priceString ?? BKA_PRODUCT.fallbackPrice,
            productAvailable: Boolean(catalogPackage),
            error: formatError(error),
        };
        return { hasAccess: false, cancelled: false, state };
    }
}

/**
 * The one access state the app acts on: the store's answer with the running Gold week laid over
 * it. A purchase wins over Gold; Gold counts only while its week runs on the server's clock.
 */
export function combineCatalogAccess(store: CatalogAccessState, gold: GoldAccess | null): CatalogAccessState {
    if (store.hasAccess) return { ...store, access: 'purchased', gold: null };
    if (!gold?.gold) return { ...store, access: 'none', gold: null };
    return {
        ...store,
        access: 'gold',
        gold: {
            grantId: gold.grantId,
            goldEndsAt: gold.goldEndsAt,
            cardsOpen: gold.cardsOpen,
            cardsEndsAt: gold.cardsEndsAt,
            cardMinutesLeft: gold.cardMinutesLeft,
            canOpenCards: gold.canOpenCards,
            cardHoursToOpen: gold.cardHoursToOpen,
            cardsUsedUp: gold.cardsUsedUp,
        },
    };
}

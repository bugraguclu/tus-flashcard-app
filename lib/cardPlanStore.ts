/**
 * Kart Planı's writes: applying a plan to the card settings, and taking it back.
 *
 * A plan changes four things, the ones its numbers were calculated with: the daily new-card limit,
 * the daily review limit, FSRS, and the desired retention. The limits and the retention are the
 * decks' own ("This deck") values, so no shared preset is rewritten. Everything changed is recorded
 * first and "Geri al" restores exactly that, in one transaction either way.
 */
import { BKA_CATALOG_ROOT_DECK_ID } from './bkaCatalogSnapshot';
import type { CardPlanInput } from './cardPlan';
import { getDB } from './db';
import { getDeckConfigForDeck, setDeckDesiredRetention, setDeckLimitOverrides } from './deckLimits';
import { getAllDecks, getDeck } from './deckStore';
import { clearFsrsMemoryStates, decksNeedingMemoryRecompute, fsrsDeckInputsByDeck, rebuildFsrsMemoryStates } from './fsrsMaintenance';
import type { Deck } from './models';
import { loadSettings, saveCollectionDeckOptions } from './settingsStore';

const APPLIED_KEY = 'card_plan_applied_v1';
/** With the plan's limit the due reviews are never held back: Anki's highest daily limit. */
export const CARD_PLAN_REVIEW_LIMIT = 9999;

interface DeckBefore { id: number; newLimit?: number; reviewLimit?: number; desiredRetention?: number }

/** The values in force before a plan, as the summary shows them in its "Önce" column. */
export interface CardPlanBefore { newPerDay: number; reviewsPerDay: number; fsrsEnabled: boolean; retention: number }

export interface AppliedCardPlan {
    appliedAtMs: number;
    input: CardPlanInput;
    pace: number;
    /** The root deck the plan was applied to, or null for every deck of the collection. */
    rootDeckId: number | null;
    fsrsWasEnabled: boolean;
    /** What the settings read before the first plan; shown beside the new values after applying. */
    before: CardPlanBefore;
    decks: DeckBefore[];
}

export interface CardPlanTarget {
    /** The hazır kart paketi's root when it is installed; otherwise every deck is the target. */
    rootDeck: Deck | null;
    decks: Deck[];
    /** What the settings read now, before the plan: the "Önce" column. */
    before: CardPlanBefore;
}

/** The decks a plan applies to and the values it would replace on the first of them. */
export function cardPlanTarget(): CardPlanTarget {
    const all = getAllDecks().filter((deck) => !deck.isFiltered);
    const rootDeck = getDeck(BKA_CATALOG_ROOT_DECK_ID);
    const decks = rootDeck ? all.filter((deck) => deck.id === rootDeck.id || deck.name.startsWith(`${rootDeck.name}::`)) : all;
    const first = rootDeck ?? decks[0];
    const settings = loadSettings();
    // The deck's own limits over its preset's, without today's one-day changes.
    const config = getDeckConfigForDeck(first?.id ?? 0, settings.dayRolloverHour);
    return {
        rootDeck,
        decks,
        before: {
            newPerDay: first?.newLimit ?? config.newPerDay,
            reviewsPerDay: first?.reviewLimit ?? config.maxReviewsPerDay,
            fsrsEnabled: settings.fsrsEnabled === true,
            retention: first?.desiredRetention ?? config.desiredRetention ?? 0.9,
        },
    };
}

function readApplied(): AppliedCardPlan | null {
    const raw = getDB().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', APPLIED_KEY)?.value;
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw) as AppliedCardPlan;
        return parsed && Array.isArray(parsed.decks) && typeof parsed.pace === 'number' && parsed.before ? parsed : null;
    } catch {
        return null;
    }
}

/** The plan in force, with what it replaced; null when none was applied or it was taken back. */
export function loadAppliedCardPlan(): AppliedCardPlan | null {
    try { return readApplied(); } catch { return null; }
}

function inTransaction<T>(write: () => T): T {
    const db = getDB();
    db.execSync('BEGIN TRANSACTION;');
    try {
        const result = write();
        db.execSync('COMMIT;');
        return result;
    } catch (error) {
        try { db.execSync('ROLLBACK;'); } catch { /* keep the original write error */ }
        throw error;
    }
}

/** As deck options do after a save: recompute memory states for the decks whose FSRS inputs changed. */
function refreshMemory(fsrsWasEnabled: boolean, fsrsEnabled: boolean, before: ReturnType<typeof fsrsDeckInputsByDeck>): void {
    const fsrsToggled = fsrsWasEnabled !== fsrsEnabled;
    try {
        if (fsrsEnabled) {
            const deckIds = decksNeedingMemoryRecompute(before, fsrsDeckInputsByDeck(), { fsrsToggled, reschedule: false });
            if (deckIds.length > 0) rebuildFsrsMemoryStates({ ...loadSettings(), fsrsEnabled: true }, { deckIds, reschedule: false });
        } else if (fsrsToggled) {
            clearFsrsMemoryStates();
        }
    } catch (error) {
        // The settings are already saved; a failed recompute must not report a failed save.
        console.warn('[CardPlan] FSRS memory rebuild failed:', error);
    }
}

/**
 * Applies the plan. Existing cards keep their due dates (nothing is rescheduled). Throws
 * `PaidCatalogProtectionError` when the target is the locked catalog, with nothing changed.
 */
export function applyCardPlan(input: CardPlanInput, pace: number, nowMs: number = Date.now()): AppliedCardPlan {
    const target = cardPlanTarget();
    const settings = loadSettings();
    // A second plan over a first keeps the first's "before", so Geri al still returns to the
    // settings the learner had before any plan.
    const earlier = readApplied();
    const known = new Map((earlier?.decks ?? []).map((deck) => [deck.id, deck]));
    const applied: AppliedCardPlan = {
        appliedAtMs: nowMs,
        input,
        pace,
        rootDeckId: target.rootDeck?.id ?? null,
        fsrsWasEnabled: earlier ? earlier.fsrsWasEnabled : settings.fsrsEnabled === true,
        before: earlier ? earlier.before : target.before,
        decks: target.decks.map((deck) => known.get(deck.id) ?? {
            id: deck.id, newLimit: deck.newLimit, reviewLimit: deck.reviewLimit, desiredRetention: deck.desiredRetention,
        }),
    };
    const inputsBefore = fsrsDeckInputsByDeck();
    inTransaction(() => {
        for (const deck of target.decks) {
            setDeckLimitOverrides(deck.id, pace, CARD_PLAN_REVIEW_LIMIT);
            setDeckDesiredRetention(deck.id, input.retention / 100);
        }
        saveCollectionDeckOptions({
            newCardsIgnoreReviewLimit: settings.newCardsIgnoreReviewLimit,
            limitsStartFromTop: settings.limitsStartFromTop,
            fsrsEnabled: true,
        });
        getDB().runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', APPLIED_KEY, JSON.stringify(applied));
    });
    refreshMemory(settings.fsrsEnabled === true, true, inputsBefore);
    return applied;
}

/** Puts back what the plan replaced. Decks deleted since are skipped. Returns false when no plan is in force. */
export function undoCardPlan(): boolean {
    const applied = readApplied();
    if (!applied) return false;
    const settings = loadSettings();
    const inputsBefore = fsrsDeckInputsByDeck();
    inTransaction(() => {
        for (const before of applied.decks) {
            if (!getDeck(before.id)) continue;
            setDeckLimitOverrides(before.id, before.newLimit, before.reviewLimit);
            setDeckDesiredRetention(before.id, before.desiredRetention);
        }
        saveCollectionDeckOptions({
            newCardsIgnoreReviewLimit: settings.newCardsIgnoreReviewLimit,
            limitsStartFromTop: settings.limitsStartFromTop,
            fsrsEnabled: applied.fsrsWasEnabled,
        });
        getDB().runSync('DELETE FROM settings WHERE key = ?', APPLIED_KEY);
    });
    refreshMemory(settings.fsrsEnabled === true, applied.fsrsWasEnabled, inputsBefore);
    return true;
}

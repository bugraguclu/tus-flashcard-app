import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const dbHolder = vi.hoisted(() => ({ db: null as any }));

vi.mock('./db', () => ({ getDB: () => dbHolder.db }));

import { DEFAULT_CARD_PLAN_INPUT } from './cardPlan';
import { applyCardPlan, cardPlanTarget, CARD_PLAN_REVIEW_LIMIT, loadAppliedCardPlan, undoCardPlan } from './cardPlanStore';
import { setDeckLimitOverrides } from './deckLimits';
import { createDeck, getAllDecks, getDeck } from './deckStore';
import { loadSettings } from './settingsStore';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;

beforeAll(async () => {
    SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
});

beforeEach(() => {
    dbHolder.db = createAppDb(SQL);
    db = dbHolder.db;
});

afterEach(() => {
    db.close();
});

const plan = { ...DEFAULT_CARD_PLAN_INPUT, days: 113, retention: 85 as const };

describe('card plan store', () => {
    it('targets every deck when the card pack is not installed', () => {
        const anatomy = createDeck('Anatomi');
        createDeck('Anatomi::Kemikler');
        const target = cardPlanTarget();
        expect(target.rootDeck).toBeNull();
        expect(target.decks.map((deck) => deck.id)).toContain(anatomy.id);
        expect(target.before.fsrsEnabled).toBe(false);
        expect(target.before.newPerDay).toBe(20);
        expect(target.before.reviewsPerDay).toBe(200);
    });

    it('applies the pace, the review limit, FSRS and the retention, and records what it replaced', () => {
        const deck = createDeck('Anatomi');
        setDeckLimitOverrides(deck.id, 35, 300);
        const applied = applyCardPlan(plan, 97, 1_000);
        for (const each of getAllDecks().filter((d) => !d.isFiltered)) {
            expect(each.newLimit).toBe(97);
            expect(each.reviewLimit).toBe(CARD_PLAN_REVIEW_LIMIT);
            expect(each.desiredRetention).toBeCloseTo(0.85);
        }
        expect(loadSettings().fsrsEnabled).toBe(true);
        expect(applied.fsrsWasEnabled).toBe(false);
        expect(applied.decks.find((d) => d.id === deck.id)).toMatchObject({ newLimit: 35, reviewLimit: 300 });
        expect(loadAppliedCardPlan()).toMatchObject({ pace: 97, appliedAtMs: 1_000, before: { newPerDay: 35, reviewsPerDay: 300, fsrsEnabled: false } });
    });

    it('takes the plan back to exactly what was there', () => {
        const deck = createDeck('Anatomi');
        const other = createDeck('Patoloji');
        setDeckLimitOverrides(deck.id, 35, 300);
        applyCardPlan(plan, 97);
        expect(undoCardPlan()).toBe(true);
        expect(getDeck(deck.id)).toMatchObject({ newLimit: 35, reviewLimit: 300 });
        expect(getDeck(deck.id)?.desiredRetention).toBeUndefined();
        expect(getDeck(other.id)?.newLimit).toBeUndefined();
        expect(getDeck(other.id)?.reviewLimit).toBeUndefined();
        expect(loadSettings().fsrsEnabled).toBe(false);
        expect(loadAppliedCardPlan()).toBeNull();
        expect(undoCardPlan()).toBe(false);
    });

    it('a second plan still undoes to the settings before the first', () => {
        const deck = createDeck('Anatomi');
        setDeckLimitOverrides(deck.id, 35, 300);
        applyCardPlan(plan, 97);
        applyCardPlan({ ...plan, retention: 93 }, 40);
        expect(getDeck(deck.id)?.newLimit).toBe(40);
        expect(loadAppliedCardPlan()?.before).toMatchObject({ newPerDay: 35, reviewsPerDay: 300 });
        undoCardPlan();
        expect(getDeck(deck.id)).toMatchObject({ newLimit: 35, reviewLimit: 300 });
        expect(loadSettings().fsrsEnabled).toBe(false);
    });

    it('skips a deck deleted after the plan', () => {
        const deck = createDeck('Geçici');
        applyCardPlan(plan, 50);
        db.runSync('DELETE FROM decks WHERE id = ?', deck.id);
        expect(undoCardPlan()).toBe(true);
    });
});

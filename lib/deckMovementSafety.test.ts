import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';
const h = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => h.db, flushDatabaseWrites: async () => {} }));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null } }));
import { createDeck, getAllDecks, getDeck, compareDeckDisplayOrder, moveDeckUnder, renameDeck, reorderDeckRelative } from './deckStore';
import { CATALOG_INSTALL_KEY, CATALOG_PACK_ID } from './catalogRows';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, validateSettings } from './settingsStore';
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => { db = createAppDb(SQL); h.db = db; });
afterEach(() => db.close());
function catalog(id: number, name: string, sortOrder = 0) {
    db.runSync('INSERT INTO decks(id,name,data) VALUES(?,?,?)', id, name,
        JSON.stringify({ id, name, sortOrder, configId: 1, catalogPack: CATALOG_PACK_ID }));
}
it.each(['trial', 'full', 'true'])('never moves a %s catalog deck through any hierarchy entry point', (tier) => {
    db.runSync('INSERT INTO settings(key,value) VALUES(?,?)', CATALOG_INSTALL_KEY, tier);
    catalog(80, 'TUS Kartları'); catalog(81, 'TUS Kartları::Dahiliye');
    const own = createDeck('Kendi');
    const before = getAllDecks();
    for (const id of [80, 81]) {
        expect(() => moveDeckUnder(id, own.name)).toThrow();
        expect(() => moveDeckUnder(id, null)).toThrow();
        expect(() => reorderDeckRelative(id, own.id, 'after')).toThrow();
    }
    expect(getAllDecks()).toEqual(before);
});
it('refuses a legacy personal ancestor containing a catalog deck before creating target parents', () => {
    const root = createDeck('Eski'); catalog(80, 'Eski::TUS');
    const before = getAllDecks();
    expect(() => renameDeck(root.id, 'Yeni::Taşınmış')).toThrow();
    const target = createDeck('Hedef');
    expect(() => reorderDeckRelative(root.id, target.id, 'after')).toThrow();
    db.runSync('DELETE FROM decks WHERE id = ?', target.id);
    expect(getAllDecks()).toEqual(before);
});
it('reorders personal siblings without writing a catalog sibling', () => {
    catalog(80, 'TUS Kartları', 5);
    const a = createDeck('A'); const b = createDeck('B');
    const before = getDeck(80);
    reorderDeckRelative(b.id, a.id, 'before');
    expect(getDeck(80)).toEqual(before);
    expect(getAllDecks().sort(compareDeckDisplayOrder).map((deck) => deck.id)).toEqual([80, b.id, a.id]);
    reorderDeckRelative(b.id, a.id, 'after');
    expect(getDeck(80)).toEqual(before);
    expect(getAllDecks().sort(compareDeckDisplayOrder).map((deck) => deck.id)).toEqual([80, a.id, b.id]);
});
it('moves a complete personal subtree and refuses cycles and catalog destinations', () => {
    const a = createDeck('A'); const child = createDeck('A::Alt'); const b = createDeck('B');
    catalog(80, 'TUS Kartları');
    expect(() => moveDeckUnder(a.id, child.name)).toThrow();
    expect(() => moveDeckUnder(a.id, 'TUS Kartları')).toThrow();
    expect(moveDeckUnder(a.id, b.name)).toBe('B::A');
    expect(getDeck(child.id)?.name).toBe('B::A::Alt');
    expect(moveDeckUnder(a.id, null)).toBe('A');
});
it('defaults movement off, persists an explicit opt-in and rejects malformed opt-ins', () => {
    expect(DEFAULT_SETTINGS.deckMovementEnabled).toBe(false);
    expect(loadSettings().deckMovementEnabled).toBe(false);
    expect(saveSettings({ ...loadSettings(), deckMovementEnabled: true }).ok).toBe(true);
    expect(loadSettings().deckMovementEnabled).toBe(true);
    expect(validateSettings({ deckMovementEnabled: 'true' }).deckMovementEnabled).toBe(false);
});

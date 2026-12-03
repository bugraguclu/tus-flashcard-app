/**
 * Data-layer protection for the paid BKA catalog.
 *
 * UI locks are only presentation. These checks sit beside persistence/import/export so deep
 * links, stale screens and future buttons cannot change locked trial content or copy catalog rows.
 */

import type { AnkiCard, Deck, DeckConfig, Note, NoteType } from './models';
import { getDB } from './db';
import { translateActive } from './i18n';
import { BKA_MANIFEST } from './bkaManifest';
import { CATALOG_INSTALL_KEY, CATALOG_PACK_ID, isCatalogPackRow } from './catalogRows';

type CatalogOwned = { catalogPack?: string };

const PROTECTED_GUIDS = new Set(BKA_MANIFEST.protectedNoteGuids);

export class PaidCatalogProtectionError extends Error {
    readonly code = 'PAID_CATALOG_PROTECTED';

    constructor(message = 'Ücretli BKA kataloğu içe veya dışa aktarılamaz ve satın alma olmadan değiştirilemez.') {
        super(message);
        this.name = 'PaidCatalogProtectionError';
    }
}

export function isCatalogOwned(value: unknown): boolean {
    return Boolean(value && typeof value === 'object'
        && (value as CatalogOwned).catalogPack === CATALOG_PACK_ID);
}

export function isProtectedCatalogGuid(guid: unknown): boolean {
    return typeof guid === 'string' && PROTECTED_GUIDS.has(guid);
}

export function assertNoProtectedCatalogGuids(guids: Iterable<unknown>): void {
    for (const guid of guids) {
        if (isProtectedCatalogGuid(guid)) throw new PaidCatalogProtectionError(translateActive('catalog.importBlocked'));
    }
}

export function isPaidCatalogUnlocked(): boolean {
    try {
        const value = getDB().getFirstSync<{ value: string }>(
            'SELECT value FROM settings WHERE key = ?',
            CATALOG_INSTALL_KEY,
        )?.value;
        return value === 'full' || value === 'true';
    } catch {
        return false;
    }
}

function installedTierValue(): string | null {
    try {
        return getDB().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', CATALOG_INSTALL_KEY)?.value ?? null;
    } catch {
        return null;
    }
}

/** A physically installed trial or Gold week may be studied without granting content-edit permission. */
export function isCatalogStudyAvailable(): boolean {
    if (isPaidCatalogUnlocked()) return true;
    const tier = installedTierValue();
    return tier === 'trial' || tier === 'gold';
}

// --- Copy protection during a free Gold week ------------------------------------------------

/**
 * True while the catalog on the device came from a free Gold week (docs/DENEME_VE_DAVET.md).
 * Then no path may hand catalog text to the clipboard, a share sheet or a file. A purchase
 * installs the `full` tier, which lifts this; the learner's own cards are never restricted.
 */
export function isCatalogCopyRestricted(): boolean {
    return installedTierValue() === 'gold';
}

/** The text the learner sees when a copy or a screenshot of a Gold-week card is refused. */
export function catalogCopyBlockedMessage(): string {
    return translateActive('gold.copyBlocked');
}

export class CatalogCopyBlockedError extends PaidCatalogProtectionError {
    readonly reason = 'GOLD_TRIAL_COPY_BLOCKED';

    constructor() {
        super(catalogCopyBlockedMessage());
        this.name = 'CatalogCopyBlockedError';
    }
}

/** Whether copying this card's, note's or note type's content is refused right now. */
export function isCatalogCopyBlocked(owner: { catalogPack?: string; guid?: unknown } | null | undefined): boolean {
    if (!owner || !isCatalogCopyRestricted()) return false;
    return isCatalogOwned(owner) || isProtectedCatalogGuid(owner.guid);
}

/**
 * The error an export of catalog content raises. Catalog cards never leave the app as a package or
 * a text file; during a Gold week the refusal carries the copyright notice instead.
 */
export function catalogExportBlockedError(): PaidCatalogProtectionError {
    return isCatalogCopyRestricted() ? new CatalogCopyBlockedError() : new PaidCatalogProtectionError(translateActive('catalog.exportBlocked'));
}

/**
 * The data-layer gate for every path that turns card content into text leaving the app:
 * clipboard writes, share sheets, exports. It throws for Gold-week catalog content, whatever
 * screen or stale button asked.
 */
export function assertCatalogCopyAllowed(owners: Iterable<{ catalogPack?: string; guid?: unknown } | null | undefined>): void {
    if (!isCatalogCopyRestricted()) return;
    for (const owner of owners) {
        if (isCatalogCopyBlocked(owner)) throw new CatalogCopyBlockedError();
    }
}

function isTrialLearnerEdit(table: 'notes' | 'anki_cards' | 'decks', value: Note | AnkiCard | Deck, allowed: ReadonlySet<string>): boolean {
    if (!isCatalogStudyAvailable()) return false;
    const row = getDB().getFirstSync<{ data: string }>(`SELECT data FROM ${table} WHERE id = ?`, value.id);
    if (!row) return false;
    const previous = JSON.parse(row.data) as Record<string, unknown>;
    const next = value as unknown as Record<string, unknown>;
    if (table === 'notes' && JSON.stringify(previous.tags) === JSON.stringify(next.tags)) return false;
    return [...new Set([...Object.keys(previous), ...Object.keys(next)])]
        .every((key) => allowed.has(key) || JSON.stringify(previous[key]) === JSON.stringify(next[key]));
}
const LEARNER_CARD_FIELDS = new Set(['type', 'queue', 'due', 'ivl', 'factor', 'reps', 'lapses', 'left', 'odue', 'odid', 'lastReview', 'ankiData', 'flags', 'mod', 'usn']);
const LEARNER_NOTE_FIELDS = new Set(['tags', 'mod', 'usn']);
/**
 * A deck row's pure view state: whether the learner has its subdecks folded away in the deck list.
 * Changing it never touches catalog content, so a trial learner may fold the catalog's decks.
 */
const LEARNER_DECK_FIELDS = new Set(['collapsed', 'mod', 'usn']);

function parseOwnedRow(table: 'notes' | 'decks' | 'deck_configs' | 'note_types', id: number): boolean {
    const row = getDB().getFirstSync<{ data: string }>(`SELECT data FROM ${table} WHERE id = ?`, id);
    return Boolean(row && isCatalogPackRow(row.data));
}

export function isCatalogNote(noteOrId: Note | number): boolean {
    return typeof noteOrId === 'number'
        ? parseOwnedRow('notes', noteOrId)
        : isCatalogOwned(noteOrId) || isProtectedCatalogGuid(noteOrId.guid);
}

export function isCatalogCard(cardOrId: (AnkiCard & { note?: Note }) | number): boolean {
    if (typeof cardOrId !== 'number' && isCatalogOwned(cardOrId)) {
        return true;
    }
    if (typeof cardOrId !== 'number' && (cardOrId as any).note) {
        return isCatalogNote((cardOrId as any).note);
    }
    const card = typeof cardOrId === 'number'
        ? getDB().getFirstSync<{ noteId: number }>('SELECT noteId FROM anki_cards WHERE id = ?', cardOrId)
        : cardOrId;
    return Boolean(card && isCatalogNote(Number(card.noteId)));
}

export function isCatalogDeck(deckOrId: Deck | number): boolean {
    return typeof deckOrId === 'number' ? parseOwnedRow('decks', deckOrId) : isCatalogOwned(deckOrId);
}

export function isCatalogDeckConfig(configOrId: DeckConfig | number): boolean {
    return typeof configOrId === 'number'
        ? parseOwnedRow('deck_configs', configOrId)
        : isCatalogOwned(configOrId);
}

export function isCatalogNoteType(typeOrId: NoteType | number): boolean {
    return typeof typeOrId === 'number' ? parseOwnedRow('note_types', typeOrId) : isCatalogOwned(typeOrId);
}

function assertMutable(owned: boolean): void {
    if (owned && !isPaidCatalogUnlocked()) {
        throw new PaidCatalogProtectionError(translateActive('catalog.contentLocked'));
    }
}

export function assertCatalogNoteMutable(value: Note | number): void {
    if (typeof value !== 'number' && isCatalogNote(value) && isTrialLearnerEdit('notes', value, LEARNER_NOTE_FIELDS)) return;
    assertMutable(isCatalogNote(value));
}
export function assertCatalogCardMutable(value: AnkiCard | number): void {
    if (typeof value !== 'number' && isCatalogCard(value) && isTrialLearnerEdit('anki_cards', value, LEARNER_CARD_FIELDS)) return;
    assertMutable(isCatalogCard(value));
}
export function assertCatalogDeckMutable(value: Deck | number): void {
    if (typeof value !== 'number' && isCatalogDeck(value) && isTrialLearnerEdit('decks', value, LEARNER_DECK_FIELDS)) return;
    assertMutable(isCatalogDeck(value));
}
export function assertCatalogDeckConfigMutable(value: DeckConfig | number): void { assertMutable(isCatalogDeckConfig(value)); }
export function assertCatalogNoteTypeMutable(value: NoteType | number): void { assertMutable(isCatalogNoteType(value)); }

export function assertCatalogDeckNotDeletable(value: Deck | number): void {
    if (isCatalogDeck(value)) {
        throw new PaidCatalogProtectionError(translateActive('catalog.deckNotDeletable'));
    }
}

/**
 * Deleting a deck takes its subdecks, their cards and the notes left without cards. Refuse when
 * any of those belongs to the catalog, even when the deck itself has no marker: an import in an
 * earlier build could rewrite a catalog deck without it.
 */
export function assertDeckDeletionSparesCatalog(deckIds: readonly number[], noteIds: readonly number[]): void {
    // Only the marker and the GUID come out of SQLite, not every note's fields.
    const owners = (table: 'decks' | 'notes', ids: readonly number[]) => (ids.length === 0 ? [] : getDB().getAllSync<{
        pack: unknown; guid: unknown;
    }>(
        `SELECT CASE WHEN json_valid(data) THEN json_extract(data, '$.catalogPack') END AS pack,
                CASE WHEN json_valid(data) THEN json_extract(data, '$.guid') END AS guid
         FROM ${table} WHERE id IN (SELECT value FROM json_each(?))`,
        JSON.stringify([...new Set(ids)]),
    ));
    if (owners('decks', deckIds).some((row) => row.pack === CATALOG_PACK_ID)
        || owners('notes', noteIds).some((row) => row.pack === CATALOG_PACK_ID || isProtectedCatalogGuid(row.guid))) {
        throw new PaidCatalogProtectionError(translateActive('decks.holdsCatalogCards'));
    }
}

export function assertCatalogDeckNotRenamable(value: Deck | number): void {
    if (isCatalogDeck(value)) {
        throw new PaidCatalogProtectionError(translateActive('catalog.deckNotRenamable'));
    }
}

export function assertCatalogNoteNotDeletable(value: Note | number): void {
    if (isCatalogNote(value)) {
        throw new PaidCatalogProtectionError(translateActive('catalog.noteNotDeletable'));
    }
}

export function assertCatalogNoteNotDuplicable(value: Note | number): void {
    if (isCatalogNote(value)) {
        throw new PaidCatalogProtectionError(translateActive('catalog.noteNotDuplicable'));
    }
}

export function assertCatalogNoteTypeNotChangeable(value: Note | number): void {
    if (isCatalogNote(value)) {
        throw new PaidCatalogProtectionError(translateActive('catalog.noteTypeLocked'));
    }
}

export function assertCatalogCardsMovable(cardsOrIds: (AnkiCard | number)[], targetDeckOrId: Deck | number): void {
    if (isCatalogDeck(targetDeckOrId)) {
        throw new PaidCatalogProtectionError(translateActive('catalog.cannotMoveIntoPack'));
    }
    if (cardsOrIds.some((card) => isCatalogCard(card))) {
        throw new PaidCatalogProtectionError(translateActive('catalog.cardsNotMovable'));
    }
}

export function assertCatalogNoteContentMutable(newNote: Note, existingNote: Note): void {
    if (!isCatalogNote(existingNote)) return;
    if (newNote.noteTypeId !== existingNote.noteTypeId) {
        throw new PaidCatalogProtectionError(translateActive('catalog.noteTypeLocked'));
    }
    if (newNote.guid !== existingNote.guid) {
        throw new PaidCatalogProtectionError(translateActive('catalog.noteIdentityLocked'));
    }
    if (newNote.catalogPack !== existingNote.catalogPack) {
        throw new PaidCatalogProtectionError(translateActive('catalog.noteOwnershipLocked'));
    }
    if (isPaidCatalogUnlocked()) return;
    const fieldsA = Array.isArray(newNote.fields) ? newNote.fields : [];
    const fieldsB = Array.isArray(existingNote.fields) ? existingNote.fields : [];
    if (fieldsA.length !== fieldsB.length || fieldsA.some((val, idx) => val !== fieldsB[idx])) {
        throw new PaidCatalogProtectionError(translateActive('catalog.contentLocked'));
    }
}

export function canonicalBackupContainsCatalog(data: any): boolean {
    const tables = data?.tables;
    if (!tables || typeof tables !== 'object') return false;
    // Deck/config/notetype metadata may legitimately be referenced by learner-authored notes.
    // The paid intellectual property is in the note payload; its cards cannot exist without it.
    const protectedRows = ['notes'];
    for (const table of protectedRows) {
        for (const row of Array.isArray(tables[table]) ? tables[table] : []) {
            if (isCatalogPackRow(row?.data)) return true;
            if (table === 'notes' && typeof row?.data === 'string') {
                try {
                    if (isProtectedCatalogGuid((JSON.parse(row.data) as Note).guid)) return true;
                } catch { /* shape validation handles malformed rows separately */ }
            }
        }
    }
    return false;
}

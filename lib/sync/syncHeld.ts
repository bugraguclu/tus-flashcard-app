import { SYNC_MAX_BODY_BYTES, type PushObject, type SyncKind } from '../syncContract';
import type { OutboxEntry } from './syncCapture';
import { inTransaction, type SyncDb } from './syncDb';
import { stripTags } from '../linearHtml';

/*
 * Objects too large to send (docs/HESAP_SENKRON.md §8.6). One request carries at most 2 MB, and the
 * server keeps no object above that. Such an object (almost always a note with a picture pasted
 * into its text) is held back on its own: everything else syncs, the learner is told which one it
 * is, and it is tried again as soon as anything in it changes.
 */

/** What one object may take in a request, leaving room for the request around it. */
export const MAX_PUSH_OBJECT_BYTES = SYNC_MAX_BODY_BYTES - 4 * 1024;

const OBJECT_BYTES = 'SUM(LENGTH(CAST(v AS BLOB)) + LENGTH(CAST(grp AS BLOB)) + 24)';

export interface HeldObject {
    kind: SyncKind;
    id: string;
    bytes: number;
    /** The note's sort field, or the name of a deck or note type; empty when there is none. */
    title: string;
    /** A card of the note, to open it in the editor. */
    cardId: number | null;
}

/** Condition for a query on `sync_out o`: leaves out what is held back. */
export const NOT_HELD = 'NOT EXISTS (SELECT 1 FROM sync_held h WHERE h.kind = o.kind AND h.id = o.id)';

function hold(db: SyncDb, kind: string, id: string): void {
    const row = db.getFirstSync<{ version: number; bytes: number }>(
        `SELECT MAX(hlc) AS version, ${OBJECT_BYTES} AS bytes FROM sync_out WHERE kind = ? AND id = ?`, kind, id,
    );
    if (!row?.version) return;
    db.runSync('INSERT OR REPLACE INTO sync_held (kind, id, version, bytes) VALUES (?, ?, ?, ?)', kind, id, row.version, row.bytes);
}

/**
 * Before a push: lets go of held objects that changed since, and holds those that cannot fit. A
 * deleted object needs only its deletion sent; the versions that never left this device are
 * forgotten, so bringing the object back later sends them as new.
 */
export function holdOversized(db: SyncDb): void {
    inTransaction(db, 'sync_hold', () => {
        for (const held of db.getAllSync<{ kind: string; id: string; version: number; bytes: number }>('SELECT kind, id, version, bytes FROM sync_held')) {
            const now = db.getFirstSync<{ version: number | null; bytes: number | null }>(
                `SELECT MAX(hlc) AS version, ${OBJECT_BYTES} AS bytes FROM sync_out WHERE kind = ? AND id = ?`, held.kind, held.id,
            );
            if (Number(now?.version) !== Number(held.version) || Number(now?.bytes) !== Number(held.bytes)) {
                db.runSync('DELETE FROM sync_held WHERE kind = ? AND id = ?', held.kind, held.id);
            }
        }
        const large = db.getAllSync<{ kind: string; id: string }>(
            `SELECT kind, id FROM sync_out o WHERE ${NOT_HELD} GROUP BY kind, id HAVING ${OBJECT_BYTES} > ?`, MAX_PUSH_OBJECT_BYTES,
        );
        for (const { kind, id } of large) {
            if (!reduceToDeletion(db, kind, id)) hold(db, kind, id);
        }
    });
}

function reduceToDeletion(db: SyncDb, kind: string, id: string): boolean {
    if (!db.getFirstSync("SELECT 1 AS x FROM sync_out WHERE kind = ? AND id = ? AND grp = 'del' AND v = 'true'", kind, id)) return false;
    const unsent = db.getAllSync<{ grp: string }>("SELECT grp FROM sync_out WHERE kind = ? AND id = ? AND grp <> 'del'", kind, id);
    if (unsent.length === 0) return false;
    const raw = db.getFirstSync<{ f: string }>('SELECT f FROM sync_shadow WHERE kind = ? AND id = ?', kind, id)?.f;
    if (raw) {
        const groups = JSON.parse(raw) as Record<string, unknown>;
        for (const { grp } of unsent) delete groups[grp];
        db.runSync('UPDATE sync_shadow SET f = ? WHERE kind = ? AND id = ?', JSON.stringify(groups), kind, id);
    }
    db.runSync("DELETE FROM sync_out WHERE kind = ? AND id = ? AND grp <> 'del'", kind, id);
    return true;
}

/**
 * Sends objects of a push the server refused as too large, halving until the culprit is alone and
 * held. The rest goes through. `send` pushes one request and acknowledges it.
 */
export async function pushAround(
    db: SyncDb,
    objs: readonly PushObject[],
    entries: readonly OutboxEntry[],
    send: (objs: PushObject[], entries: OutboxEntry[]) => Promise<void>,
    isTooLarge: (error: unknown) => boolean,
): Promise<number> {
    const own = (some: readonly PushObject[]) => {
        const keys = new Set(some.map((obj) => `${obj.k} ${obj.id}`));
        return entries.filter((entry) => keys.has(`${entry.kind} ${entry.id}`));
    };
    const attempt = async (some: readonly PushObject[]): Promise<number> => {
        if (some.length === 0) return 0;
        const mine = own(some);
        try {
            await send([...some], mine);
            return mine.length;
        } catch (error) {
            if (!isTooLarge(error)) throw error;
        }
        if (some.length === 1) {
            hold(db, some[0].k, some[0].id);
            return 0;
        }
        const middle = Math.ceil(some.length / 2);
        return await attempt(some.slice(0, middle)) + await attempt(some.slice(middle));
    };
    return attempt(objs);
}

/** What is held back, for the account screen. */
export function heldObjects(db: SyncDb): HeldObject[] {
    const rows = db.getAllSync<{ kind: SyncKind; id: string; bytes: number; lid: string | null }>(
        'SELECT h.kind, h.id, h.bytes, s.lid FROM sync_held h LEFT JOIN sync_shadow s ON s.kind = h.kind AND s.id = h.id ORDER BY h.kind, h.id',
    );
    return rows.map((row) => {
        const lid = Number(row.lid ?? row.id);
        const title = (sql: string) => db.getFirstSync<{ t: string | null }>(sql, lid)?.t ?? '';
        const name = row.kind === 'note' || row.kind === 'cnote' ? title('SELECT sfld AS t FROM notes WHERE id = ?')
            : row.kind === 'ntype' ? title('SELECT name AS t FROM note_types WHERE id = ?')
                : row.kind === 'deck' || row.kind === 'cdeck' ? title('SELECT name AS t FROM decks WHERE id = ?') : '';
        const cardId = row.kind === 'note' || row.kind === 'cnote'
            ? db.getFirstSync<{ id: number }>('SELECT id FROM anki_cards WHERE noteId = ? ORDER BY ord LIMIT 1', lid)?.id ?? null : null;
        return { kind: row.kind, id: String(lid || row.id), cardId: cardId === null ? null : Number(cardId), bytes: Number(row.bytes), title: stripTags(name, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) };
    });
}

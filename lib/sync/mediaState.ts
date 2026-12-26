import { CATALOG_PACK_ID } from '../catalogRows';
import { extractMediaFilenames } from '../mediaAttachment';
import { isValidMediaName, type MediaEntry } from '../mediaContract';
import { deleteMeta, getMeta, getNumberMeta, inTransaction, setMeta, type SyncDb } from './syncDb';

/*
 * What this device knows about the files the learner's notes refer to
 * (docs/HESAP_SENKRON.md §17.2):
 *
 * - `sync_media_ref`: field of a note, or part of a note type → file name, kept up to date from the rows that changed
 *   (`sync_media_dirty`), so a round never reads the whole collection. `mine`: the reference was
 *   written on this device; `used` 0: it left the text since; `moved`: the new name this device
 *   gave it (mediaConflict.ts).
 * - `sync_media`: per name, the hash of the file here (`lsha`, forgotten when the file changes),
 *   the file the account holds under it (`rsha`, complete or not, still used or not), and why a
 *   file is not sent (`hold`).
 *
 * Only the learner's own content counts: notes, note types, and catalog notes whose text the
 * learner edited. The catalog's own notes and note types refer to the catalog's pictures, which
 * every device gets from the package.
 */

export interface MediaRow {
    name: string;
    lsha: string | null;
    lsize: number | null;
    rsha: string | null;
    rsize: number | null;
    rready: number;
    rdel: number;
    hold: string | null;
}

type RefTable = 'notes' | 'note_types';

/** The learner-written texts of a stored row by sync group; none for the catalog's own content. */
function mediaSources(table: RefTable, raw: string | null | undefined): Array<[group: string, sources: string[]]> {
    if (!raw) return [];
    let row: Record<string, unknown>;
    try {
        row = JSON.parse(raw) as Record<string, unknown>;
    } catch {
        return [];
    }
    const catalog = row.catalogPack === CATALOG_PACK_ID;
    if (table === 'notes') {
        if (catalog && row.catalogFieldsEdited !== true) return [];
        if (catalog) return [['cf', strings(row.fields)]];
        return (Array.isArray(row.fields) ? row.fields : []).map((field, index) => [`f:${index}`, strings(field)]);
    }
    return catalog ? [] : [['css', strings(row.css)], ['tpls', strings(row.templates)]];
}

function strings(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    if (Array.isArray(value)) return value.flatMap(strings);
    return value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
}

/** File names a text refers to. A template's `{{Field}}` inside a name is not a name. */
export function mediaNames(sources: readonly string[]): string[] {
    return [...extractMediaFilenames(sources)].filter((name) => !name.includes('{{') && isValidMediaName(name));
}

/** Marks every note and note type once, on a collection whose files were never looked at. */
export function startMediaScan(db: SyncDb): void {
    if (getMeta(db, 'mediaScan') === '1') return;
    inTransaction(db, 'sync_media_scan', () => {
        db.runSync("INSERT OR IGNORE INTO sync_media_dirty (tbl, rid) SELECT 'notes', id FROM notes");
        db.runSync("INSERT OR IGNORE INTO sync_media_dirty (tbl, rid) SELECT 'note_types', id FROM note_types");
        setMeta(db, 'mediaScan', '1');
    });
}

export function hasMediaDirty(db: SyncDb): boolean {
    return Boolean(db.getFirstSync('SELECT 1 AS x FROM sync_media_dirty LIMIT 1'));
}

/**
 * Brings one row's references up to date. A reference that was not there before is `mine` when
 * this device wrote it: such a name means the file that is here, any other the account's file
 * (mediaConflict.ts). Later edits of the text around it, by whichever device, do not change that,
 * nor does moving it to another field here. One of ours that left the text is remembered (`used`
 * 0): an edit made elsewhere without knowing that may bring it back.
 */
function indexRow(db: SyncDb, table: RefTable, rid: string, isMine: (group: string) => boolean): boolean {
    let changed = false;
    const data = db.getFirstSync<{ data: string }>(`SELECT data FROM ${table} WHERE id = ?`, Number(rid))?.data;
    const now = new Map(mediaSources(table, data).map(([group, sources]) => [group, new Set(mediaNames(sources))]));
    const before = new Map(db.getAllSync<{ grp: string; name: string; mine: number; used: number }>(
        'SELECT grp, name, mine, used FROM sync_media_ref WHERE tbl = ? AND rid = ?', table, rid,
    ).map((ref) => [`${ref.grp} ${ref.name}`, ref]));
    const gone = new Map<string, number>();
    for (const { grp, name, mine, used } of before.values()) {
        if (!used || now.get(grp)?.has(name)) continue;
        gone.set(name, mine);
        changed = true;
        db.runSync(mine
            ? 'UPDATE sync_media_ref SET used = 0 WHERE tbl = ? AND rid = ? AND grp = ? AND name = ?'
            : 'DELETE FROM sync_media_ref WHERE tbl = ? AND rid = ? AND grp = ? AND name = ?', table, rid, grp, name);
    }
    for (const [group, names] of now) {
        for (const name of names) {
            const ref = before.get(`${group} ${name}`);
            if (ref?.used) continue;
            changed = true;
            if (!isMine(group)) {
                db.runSync(
                    `INSERT INTO sync_media_ref (tbl, rid, grp, name, mine) VALUES (?, ?, ?, ?, 0)
                     ON CONFLICT(tbl, rid, grp, name) DO UPDATE SET used = 1`, table, rid, group, name,
                );
            } else {
                // Written here anew, so it means the file here now, not one renamed before.
                db.runSync('INSERT OR REPLACE INTO sync_media_ref (tbl, rid, grp, name, mine) VALUES (?, ?, ?, ?, ?)', table, rid, group, name, gone.get(name) ?? 1);
            }
        }
    }
    return changed;
}

/** A row that changed here, read by who wrote each of its texts last. */
function scanRow(db: SyncDb, table: RefTable, rid: string, own: ReadonlySet<number>): boolean {
    const kinds = table === 'notes' ? "'note', 'cnote'" : "'ntype'";
    const shadow = db.getFirstSync<{ f: string }>(`SELECT f FROM sync_shadow WHERE id = ? AND kind IN (${kinds})`, rid)?.f;
    const groups = (shadow ? JSON.parse(shadow) : {}) as Record<string, [string, number, number] | undefined>;
    db.runSync('DELETE FROM sync_media_dirty WHERE tbl = ? AND rid = ?', table, rid);
    return indexRow(db, table, rid, (group) => !groups[group] || own.has(groups[group][2]));
}

/**
 * Before another device's version is written over a row that changed here and was not read since:
 * afterwards nothing would tell that the pictures in it were this device's.
 */
export function indexBeforeApply(db: SyncDb, table: string, rid: string | number): void {
    if (table !== 'notes' && table !== 'note_types') return;
    if (!db.getFirstSync('SELECT 1 AS x FROM sync_media_dirty WHERE tbl = ? AND rid = ?', table, String(rid))) return;
    scanRow(db, table, String(rid), ownDeviceNumbers(db));
}

/** Other files are used than before: the next media round has something to do. */
function markMedia(db: SyncDb, table: RefTable, rid: string): void {
    db.runSync('INSERT OR IGNORE INTO sync_media_dirty (tbl, rid) VALUES (?, ?)', table, rid);
}

/**
 * A row whose edit was just captured. Read at once, not in the next media round: by then the text
 * may be gone or another device's, and with it whose pictures were in it.
 */
export function indexCapturedMedia(db: SyncDb, table: string, rid: string | number): void {
    if (table !== 'notes' && table !== 'note_types') return;
    if (scanRow(db, table, String(rid), ownDeviceNumbers(db))) markMedia(db, table, String(rid));
}

/** A row another device's version was just written to: the references it brought are not ours. */
export function indexAppliedMedia(db: SyncDb, table: string, rid: string | number): void {
    if (table !== 'notes' && table !== 'note_types') return;
    if (indexRow(db, table, String(rid), () => false)) markMedia(db, table, String(rid));
}

/** Reads the references of up to `limit` changed rows again. Returns whether more wait. */
export function scanMediaReferences(db: SyncDb, limit = 200): boolean {
    const rows = db.getAllSync<{ tbl: RefTable; rid: string }>('SELECT tbl, rid FROM sync_media_dirty LIMIT ?', limit);
    if (rows.length === 0) return false;
    const own = ownDeviceNumbers(db);
    inTransaction(db, 'sync_media_refs', () => {
        for (const { tbl, rid } of rows) scanRow(db, tbl, rid, own);
    });
    return hasMediaDirty(db);
}

/** Numbers the server has known this device by; one removed from the list gets a new one. */
function ownDeviceNumbers(db: SyncDb): Set<number> {
    const past = (getMeta(db, 'pastDevs') ?? '').split(',').filter(Boolean).map(Number);
    return new Set([0, getNumberMeta(db, 'dev', 0), ...past]);
}

/**
 * Every name the learner's content uses, those of the newest notes first. A note that is held back
 * (syncHeld.ts) is not on the account, so neither are the files only it uses.
 */
export function wantedMedia(db: SyncDb): MediaRow[] {
    return db.getAllSync<MediaRow>(
        `SELECT r.name AS name, m.lsha, m.lsize, m.rsha, m.rsize, COALESCE(m.rready, 0) AS rready, COALESCE(m.rdel, 0) AS rdel, m.hold
         FROM (
            SELECT name, MAX(CAST(rid AS INTEGER)) AS newest FROM sync_media_ref ref
            WHERE used = 1 AND NOT EXISTS (
                SELECT 1 FROM sync_held h WHERE h.id = ref.rid
                AND ((ref.tbl = 'notes' AND h.kind IN ('note', 'cnote')) OR (ref.tbl = 'note_types' AND h.kind = 'ntype'))
            )
            GROUP BY name
         ) r LEFT JOIN sync_media m ON m.name = r.name
         ORDER BY r.newest DESC, r.name`,
    );
}

export function isMediaUsed(db: SyncDb, name: string): boolean {
    return Boolean(db.getFirstSync('SELECT 1 AS x FROM sync_media_ref WHERE name = ? AND used = 1 LIMIT 1', name));
}

export function mediaRow(db: SyncDb, name: string): MediaRow | null {
    return db.getFirstSync<MediaRow>('SELECT name, lsha, lsize, rsha, rsize, rready, rdel, hold FROM sync_media WHERE name = ?', name);
}

export function setLocalMedia(db: SyncDb, name: string, sha: string | null, size: number | null, hold: string | null = null): void {
    db.runSync(
        `INSERT INTO sync_media (name, lsha, lsize, hold) VALUES (?, ?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET lsha = excluded.lsha, lsize = excluded.lsize, hold = excluded.hold`,
        name, sha, size, hold,
    );
}

export function setRemoteMedia(db: SyncDb, entry: MediaEntry): void {
    db.runSync(
        `INSERT INTO sync_media (name, rsha, rsize, rready, rdel) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET rsha = excluded.rsha, rsize = excluded.rsize, rready = excluded.rready, rdel = excluded.rdel`,
        entry.name, entry.sha, entry.size, entry.ready ? 1 : 0, entry.del ? 1 : 0,
    );
}

/** Forgets the hashes of files that were written or removed here; all of them without `names`. */
export function forgetLocalMedia(db: SyncDb, names?: readonly string[]): void {
    if (!names) {
        db.runSync('UPDATE sync_media SET lsha = NULL, lsize = NULL, hold = NULL');
        return;
    }
    for (const name of names) db.runSync('UPDATE sync_media SET lsha = NULL, lsize = NULL, hold = NULL WHERE name = ? AND (lsha IS NOT NULL OR hold IS NOT NULL)', name);
}

/** The account's file index is another one (restored, or replaced): learn it from the start. */
export function forgetRemoteMedia(db: SyncDb): void {
    inTransaction(db, 'sync_media_reset', () => {
        db.runSync('UPDATE sync_media SET rsha = NULL, rsize = NULL, rready = 0, rdel = 0');
        deleteMeta(db, 'mediaUsn');
    });
}

/** Names mentioned by objects that wait for something before they can be written here. */
function parkedNames(db: SyncDb): Set<string> {
    const names = new Set<string>();
    for (const row of db.getAllSync<{ f: string }>("SELECT f FROM sync_parked WHERE kind IN ('note', 'cnote', 'ntype')")) {
        let value: unknown = null;
        try { value = JSON.parse(row.f); } catch { value = null; }
        for (const name of mediaNames(strings(value))) names.add(name);
    }
    return names;
}

/**
 * Names the account holds and nothing uses any more. Empty while anything here is unsent or held
 * back: another device may be about to learn that a note uses one. A name starting with `_` is
 * never let go; templates and scripts may refer to such a file in ways a text scan cannot see.
 */
export function releasableMedia(db: SyncDb): string[] {
    for (const table of ['sync_dirty', 'sync_out', 'sync_held', 'sync_media_dirty']) {
        if (db.getFirstSync(`SELECT 1 AS x FROM ${table} LIMIT 1`)) return [];
    }
    const unused = db.getAllSync<{ name: string }>(
        `SELECT name FROM sync_media m WHERE rsha IS NOT NULL AND rdel = 0 AND substr(name, 1, 1) <> '_'
         AND NOT EXISTS (SELECT 1 FROM sync_media_ref r WHERE r.name = m.name AND r.used = 1) ORDER BY name`,
    );
    if (unused.length === 0) return [];
    const parked = parkedNames(db);
    return unused.map((row) => row.name).filter((name) => !parked.has(name));
}

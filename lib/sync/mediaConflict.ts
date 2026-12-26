import { rewriteMediaReferences } from '../mediaAttachment';
import { MEDIA_NAME_LIMIT } from '../mediaContract';
import { checksumField } from '../models';
import { sortFieldText } from '../noteChecksum';
import type { SyncEnv } from './syncCapture';
import { inTransaction } from './syncDb';
import { captureAll } from './syncRun';

/*
 * Two different files with one name (docs/HESAP_SENKRON.md §17.5). The name keeps the file that
 * reached the account first; the other device gives its own file a new name made from the file's
 * hash, and points its own notes at it: a reference written here means the file that is here, one
 * that came from another device means the account's (`mine` in mediaState.ts).
 */

/** `kalp.png` → `kalp-1a2b3c4d.png`: the same on every device that holds the file. */
export function renamedMedia(name: string, sha: string): string {
    const dot = name.lastIndexOf('.');
    const extension = dot > 0 && name.length - dot <= 10 ? name.slice(dot) : '';
    const tail = `-${sha.slice(0, 8)}${extension}`;
    return `${name.slice(0, name.length - extension.length).slice(0, MEDIA_NAME_LIMIT - tail.length)}${tail}`;
}

type Row = Record<string, unknown>;

const stored = (env: SyncEnv, table: 'notes' | 'note_types', id: number): Row | null =>
    env.ctx.parse(env.db.getFirstSync<{ data: string }>(`SELECT data FROM ${table} WHERE id = ?`, id)?.data);

function rewriteNote(env: SyncEnv, id: number, group: string, renames: Record<string, string>): boolean {
    const note = stored(env, 'notes', id);
    if (!note || !Array.isArray(note.fields)) return false;
    const before = note.fields as unknown[];
    // The fields of an edited catalog note sync as one group.
    const fields = before.map((field, index) => (
        typeof field === 'string' && (group === 'cf' || group === `f:${index}`) ? rewriteMediaReferences(field, renames) : field
    )) as string[];
    if (fields.every((field, index) => field === before[index])) return false;
    const sfld = sortFieldText(fields, Number(stored(env, 'note_types', Number(note.noteTypeId))?.sortFieldIdx) || 0);
    const csum = checksumField(fields[0] ?? '');
    const now = env.ctx.now();
    const next = { ...note, fields, sfld, csum, mod: Math.floor(now / 1000), usn: -1 };
    env.db.runSync('UPDATE notes SET sfld = ?, csum = ?, data = ?, updated_at = ?, usn = -1 WHERE id = ?', sfld, csum, JSON.stringify(next), now, id);
    return true;
}

function rewriteNoteType(env: SyncEnv, id: number, group: string, renames: Record<string, string>): boolean {
    const noteType = stored(env, 'note_types', id);
    if (!noteType) return false;
    const next = { ...noteType };
    if (group === 'css' && typeof next.css === 'string') next.css = rewriteMediaReferences(next.css, renames);
    if (group === 'tpls' && Array.isArray(next.templates)) {
        next.templates = (next.templates as Row[]).map((template) => Object.fromEntries(Object.entries(template)
            .map(([key, value]) => [key, typeof value === 'string' && key !== 'name' ? rewriteMediaReferences(value, renames) : value])));
    }
    if (JSON.stringify(next) === JSON.stringify(noteType)) return false;
    const now = env.ctx.now();
    env.db.runSync(
        'UPDATE note_types SET data = ?, updated_at = ?, usn = -1 WHERE id = ?',
        JSON.stringify({ ...next, mod: Math.floor(now / 1000), usn: -1 }), now, id,
    );
    return true;
}

interface Reference {
    tbl: 'notes' | 'note_types';
    rid: string;
    grp: string;
}

/** Ordinary edits that sync like any other. Adds the notes that changed to `changed`. */
function rewrite(env: SyncEnv, { tbl, rid, grp }: Reference, name: string, renamed: string, changed: Set<number>): boolean {
    const id = Number(rid);
    if (!(tbl === 'notes' ? rewriteNote : rewriteNoteType)(env, id, grp, { [name]: renamed })) return false;
    if (tbl === 'notes') changed.add(id);
    return true;
}

/**
 * Points the references to `name` that were written on this device to `renamed`; `everywhere`:
 * every reference here. Returns the notes that changed.
 */
export function renameOwnReferences(env: SyncEnv, name: string, renamed: string, everywhere = false): Set<number> {
    const { db } = env;
    const changed = new Set<number>();
    inTransaction(db, 'sync_media_rename', () => {
        const refs = db.getAllSync<Reference>(`SELECT tbl, rid, grp FROM sync_media_ref WHERE name = ? AND used = 1${everywhere ? '' : ' AND mine = 1'}`, name);
        for (const ref of refs) {
            if (!rewrite(env, ref, name, renamed, changed)) continue;
            db.runSync('UPDATE sync_media_ref SET mine = 1, moved = ? WHERE tbl = ? AND rid = ? AND grp = ? AND name = ?', renamed, ref.tbl, ref.rid, ref.grp, name);
        }
    });
    // The new references are read, as this device's own, before anything else looks at them.
    captureAll(env);
    return changed;
}

/**
 * Another device may edit the same field without having seen the new name yet; its version then
 * brings the old name back, which now stands for another file. The new name is put in again.
 */
export function repeatRenames(env: SyncEnv): Set<number> {
    const { db } = env;
    const changed = new Set<number>();
    const undone = db.getAllSync<Reference & { name: string; renamed: string }>(
        'SELECT tbl, rid, grp, name, moved AS renamed FROM sync_media_ref WHERE moved IS NOT NULL AND used = 1',
    );
    if (undone.length === 0) return changed;
    inTransaction(db, 'sync_media_rename', () => {
        for (const ref of undone) rewrite(env, ref, ref.name, ref.renamed, changed);
    });
    captureAll(env);
    return changed;
}

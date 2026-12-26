/**
 * Notes that hold more fields than their catalog note type has.
 *
 * A package update can drop fields from a catalog note type (the resource fields the catalog
 * never used went this way). A note written under the wider type may still hold text in one of
 * them: a catalog note the learner edited, or a note of the learner's own on the catalog's note
 * type. That text is the learner's, so it is never cut off with the field: whatever the dropped
 * fields held is appended to the last field the note type keeps, which is the one shown under
 * the answer. A note that fits is returned as it is.
 */

import { getDB } from './db';
import { checksumField, type Note, type NoteType } from './models';
import { isCatalogPackRow } from './catalogRows';
import { replaceClosed } from './linearHtml';
import { sortFieldText } from './noteChecksum';

/** Markup an editor leaves in a field the learner emptied. */
function isBlankField(value: string): boolean {
    return replaceClosed(value, '>', /<\/?(?:br|div|p|span)\b[^>]*>/gi, '').replace(/&nbsp;|\s/gi, '') === '';
}

/** `fields` cut to `fieldCount`, with the text of the fields beyond it kept in the last one. */
export function fitFieldsToNoteType(fields: readonly string[], fieldCount: number): string[] {
    if (fieldCount < 1 || fields.length <= fieldCount) return [...fields];
    const kept = fields.slice(0, fieldCount);
    const overflow = fields.slice(fieldCount).filter((value) => typeof value === 'string' && !isBlankField(value));
    if (overflow.length === 0) return kept;
    const last = kept[fieldCount - 1] ?? '';
    kept[fieldCount - 1] = [...(isBlankField(last) ? [] : [last]), ...overflow].join('<br><br>');
    return kept;
}

/**
 * Fit the learner's own notes on the catalog's note types to those types as just written. Runs
 * inside the installer's transaction. Catalog notes are skipped: the installer writes them whole.
 * Returns how many notes were rewritten.
 */
export function fitLearnerNotesToCatalogNoteTypes(noteTypes: readonly NoteType[]): number {
    const db = getDB();
    let rewritten = 0;
    for (const noteType of noteTypes) {
        const fieldCount = noteType.fields.length;
        const rows = db.getAllSync<{ id: number; data: string }>('SELECT id, data FROM notes WHERE noteTypeId = ?', noteType.id);
        for (const row of rows) {
            if (isCatalogPackRow(row.data)) continue;
            let note: Note;
            try { note = JSON.parse(row.data) as Note; } catch { continue; }
            if (!Array.isArray(note.fields) || note.fields.length <= fieldCount) continue;
            const fields = fitFieldsToNoteType(note.fields, fieldCount);
            const fitted: Note = {
                ...note,
                fields,
                sfld: sortFieldText(fields, noteType.sortFieldIdx),
                csum: checksumField(fields[0] ?? ''),
                mod: Math.floor(Date.now() / 1000),
                usn: -1,
            };
            db.runSync(
                'UPDATE notes SET sfld = ?, csum = ?, data = ?, updated_at = ?, usn = -1 WHERE id = ?',
                fitted.sfld, fitted.csum, JSON.stringify(fitted), Date.now(), row.id,
            );
            rewritten++;
        }
    }
    return rewritten;
}

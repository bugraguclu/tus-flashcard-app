import { readFileSync } from 'node:fs';

/** Every editorial pass applied to the bundled catalog, in the order it was applied. */
export const EDITORIAL_COURSES = [
    'farmakoloji', 'biyokimya', 'mikrobiyoloji', 'patoloji', 'anatomi',
    'pediatri', 'dahiliye', 'deneme-ve-soru', 'fhe', 'genel-cerrahi', 'kadin-dogum', 'kucuk-stajlar',
] as const;

export type EditorialCourse = typeof EDITORIAL_COURSES[number];
type NoteRow = (string | number | null)[];

export function readEditorial<T>(course: EditorialCourse): T {
    return JSON.parse(readFileSync(`docs/catalog-corrections/${course}-editorial.json`, 'utf8')) as T;
}

/**
 * Later passes are authorized. To check an earlier pass's recorded boundary, rewind the note rows
 * every later pass changed to how they were before that later pass.
 */
export function rowsBeforeLaterPasses(course: EditorialCourse): Map<number, NoteRow> {
    const later = EDITORIAL_COURSES.slice(EDITORIAL_COURSES.indexOf(course) + 1);
    return new Map(later.flatMap(name => readEditorial<{ noteRowsBefore: NoteRow[] }>(name)
        .noteRowsBefore.map(row => [Number(row[0]), row] as const)));
}

/**
 * The note types became the app's own after every editorial pass (1 Aralık 2026,
 * scripts/rebrand-catalog-note-types.py). That change is authorized and recorded: it rewrote the
 * `models` column of the collection row and dropped eight empty trailing fields from every cloze
 * note. An earlier pass's boundary is checked against the rows as they were before it.
 */
const NOTE_TYPE_REBRAND = JSON.parse(readFileSync('docs/catalog-corrections/not-turleri-2026-12-01.json', 'utf8')) as {
    clozeNoteTypeId: number;
    droppedEmptyFields: number;
    collectionRow: { before: string; after: string };
};

/** A `select * from notes` row with the empty fields the rebrand dropped put back. */
export function noteRowBeforeRebrand(row: NoteRow): NoteRow {
    if (Number(row[2]) !== NOTE_TYPE_REBRAND.clozeNoteTypeId) return row;
    const before = [...row];
    before[6] = `${row[6]}${'\x1f'.repeat(NOTE_TYPE_REBRAND.droppedEmptyFields)}`;
    return before;
}

/**
 * The digest a boundary had before the rebrand. The collection row cannot be rewound (the earlier
 * note types are not kept), so its digest is followed through the recorded before/after pair:
 * only the exact row the rebrand wrote stands for the row the passes recorded.
 */
export function boundaryDigestBeforeRebrand(boundary: string, digest: string): string {
    return boundary === 'collection' && digest === NOTE_TYPE_REBRAND.collectionRow.after
        ? NOTE_TYPE_REBRAND.collectionRow.before
        : digest;
}

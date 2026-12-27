/**
 * Imports delimited text into notes of a chosen note type. Rows are parsed by
 * importDelimited, mapped onto the note type's fields, and written in a single
 * transaction — so a 30k import is one disk commit, not 30k. Same-first-field
 * notes update in place by default, with Anki's preserve/duplicate choices.
 */

import { getDB } from './db';
import { checksumField, type Note, type NoteType } from './models';
import { checksumFieldText, firstFieldChecksums } from './noteChecksum';
import { createNote, generateMissingCardsForNote, getAllNoteTypes, getAllNotes, getCardsForNote, newCardPositionCounter, saveNote, searchIndexCardFromNote, type SearchIndexCard } from './noteManager';
import { defaultDelimitedMapping, delimitedContainsHtml, parseDelimited } from './importDelimited';
import { createDeck, getAllDecks } from './deckManager';
import { assertNoProtectedCatalogGuids } from './catalogProtection';
import { ImportLogBuilder, type ImportLog } from './importLog';

export type DuplicateResolution = 'update' | 'preserve' | 'duplicate';
export type MatchScope = 'notetype' | 'notetypeAndDeck';

/**
 * Anki renders note fields as HTML, so with "Allow HTML in fields" off its text importer escapes
 * the minimal HTML set and turns real newlines into `<br>`. Without the newline rule a two-line
 * spreadsheet cell collapses into one run-on line; without the quote/apostrophe rules a field
 * pasted into an attribute-bearing template can break out of it.
 *
 * https://docs.ankiweb.net/importing/text-files.html
 */
export function escapeImportedField(value: string): string {
    return value
        .replace(/\r\n?/g, '\n')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\n/g, '<br>');
}

export interface ImportOptions {
    noteType: NoteType;
    deckId: number;
    /**
     * The destination deck by name, used instead of `deckId`: the import screen sends a `#deck:`
     * header's deck the collection does not have yet. Anki makes it only when the import runs, so
     * it is created inside the import's transaction and never by a preview.
     */
    deckName?: string;
    delimiter?: string;
    /** The first row names the columns and is not a note. */
    skipHeaderRow?: boolean;
    /** Note field index → source column index. Defaults to identity (field i ← column i). */
    fieldColumns?: number[];
    /** Fallback value per field index, used when the mapped column is empty or absent. */
    defaultFields?: string[];
    /** Tags added to every imported note, on top of any `#tags:` directive or tags column. */
    tags?: string[];
    /** Anki's "Tag updated notes": added only to notes an import replaced, never to new ones. */
    updatedTags?: string[];
    /** 1-based index of the source column whose values should be treated as space-separated tags. */
    tagsColumn?: number;
    /** Anki defaults to updating a same-first-field note in place. */
    duplicateResolution?: DuplicateResolution;
    matchScope?: MatchScope;
    /** Resolve global #deck/#notetype headers only when no picker choice was made. */
    useFileDefaults?: boolean;
    /** Overrides the file's #html header. */
    isHtml?: boolean;
    /** Backward-compatible alias for duplicateResolution='duplicate'. */
    allowDuplicates?: boolean;
}

export interface ImportResult {
    totalRows: number;
    added: number;
    updated: number;
    duplicates: number;
    emptyRows: number;
    /** Rows that named a note type or deck that could not be resolved. */
    failed: number;
    delimiter: string;
    /** Anki's per-note outcomes, for the Import Log screen. */
    log: ImportLog;
    /** Search-index entries for the created cards, for incremental FTS updates. */
    indexed: SearchIndexCard[];
}

export type DelimitedImportPreview = Omit<ImportResult, 'indexed'>;

/**
 * The first field as a duplicate is recognised by: its text, whatever markup or character
 * reference spells it. The importer writes an apostrophe as `&#x27;` and the editor stores it
 * plain, so comparing the stored strings took a note edited in the app for a different note and
 * added the corrected row beside it instead of updating it.
 */
function firstFieldMatchText(firstField: string): string {
    return checksumFieldText(firstField).trim();
}

function firstFieldMatches(noteTypeId: number, firstField: string, deckId: number, scope: MatchScope): Note[] {
    const target = firstFieldMatchText(firstField);
    // A note saved before the switch to Anki's checksum still carries the legacy value.
    const candidates = firstFieldChecksums(firstField).flatMap((csum) => getDB().getAllSync<{ data: string }>(
        'SELECT data FROM notes WHERE csum = ? AND noteTypeId = ?',
        csum,
        noteTypeId,
    ));
    return candidates.flatMap((row) => {
        try {
            const note = JSON.parse(row.data) as Note;
            const field0 = note.fields?.[0];
            return typeof field0 === 'string' && firstFieldMatchText(field0) === target ? [note] : [];
        } catch {
            return [];
        }
    }).filter((note) => scope === 'notetype' || Boolean(getDB().getFirstSync(
        'SELECT 1 AS found FROM anki_cards WHERE noteId = ? AND deckId = ? LIMIT 1',
        note.id,
        deckId,
    )));
}

function uniqueTags(tags: string[]): string[] {
    return Array.from(new Set(tags.filter(Boolean)));
}

export interface RowImportOptions {
    noteType: NoteType;
    deckId: number;
    /** Note field index → source column index. Defaults to identity (field i ← column i). */
    fieldColumns?: number[];
    /** Fallback value per field index, used when the mapped column is empty or absent. */
    defaultFields?: string[];
    /** Tags added to every imported note. */
    tags?: string[];
    /** Anki's "Tag updated notes": added only to notes this run replaced. */
    updatedTags?: string[];
    /** Extra tags per row index (e.g. an Anki note's own tags). */
    rowTags?: string[][];
    /** 1-based column whose whitespace-separated values become per-row tags. */
    tagsColumn?: number;
    /** Per-row note type. `null` means the row named one the collection does not have. */
    rowNoteTypes?: (NoteType | null)[];
    rowDeckIds?: number[];
    duplicateResolution?: DuplicateResolution;
    matchScope?: MatchScope;
    allowDuplicates?: boolean;
    /** Anki note guids per row (.apkg path). When present, dedupe by guid instead of first field
     *  and preserve the guid on the created note, matching how Anki identifies notes. */
    rowGuids?: string[];
    /** Collects Anki's per-note outcomes. One is created when the caller does not supply it. */
    log?: ImportLogBuilder;
}

export interface RowImportCounts {
    added: number;
    updated: number;
    duplicates: number;
    emptyRows: number;
    /** Rows whose note type or deck could not be resolved, so nothing was written. */
    failed: number;
    /** Anki's per-note outcomes, for the Import Log screen. */
    log: ImportLog;
    /** Search-index entries for the created cards, for incremental FTS updates. */
    indexed: SearchIndexCard[];
    /** Identity of each note this run created, so callers (.apkg import) can attach
     *  per-note data such as scheduling progress to the right rows. */
    addedNotes: { guid: string; noteId: number }[];
}

/** Anki treats a match whose fields and tags all agree as "already present", not as an update. */
function sameFieldsAndTags(note: Note, fields: readonly string[], tags: readonly string[]): boolean {
    const existingFields = note.fields ?? [];
    if (existingFields.length !== fields.length) return false;
    for (let i = 0; i < fields.length; i++) if (existingFields[i] !== fields[i]) return false;
    const existingTags = uniqueTags(note.tags ?? []).sort();
    const incomingTags = [...tags].sort();
    return existingTags.length === incomingTags.length
        && existingTags.every((tag, index) => tag === incomingTags[index]);
}

function fieldsForRow(row: string[], noteType: NoteType, fieldColumns?: number[], defaultFields?: string[]): string[] {
    const fields: string[] = [];
    for (let f = 0; f < noteType.fields.length; f++) {
        const col = fieldColumns ? fieldColumns[f] : f;
        const value = (col >= 0 ? row[col] : undefined) ?? '';
        fields.push(value !== '' ? value : (defaultFields?.[f] ?? ''));
    }
    return fields;
}

/**
 * Unmapped fields are absent input, and so is a column the row is too short to have: both keep
 * the existing value, as Anki's importer leaves a field it was given nothing for. A mapped cell
 * that is present but empty is an explicit replacement.
 */
function mergeExistingRow(existing: Note, fields: string[], tags: string[], fieldColumns: number[] | undefined, replaceTags: boolean, rowLength: number): void {
    for (let index = 0; index < fields.length; index++) {
        const column = fieldColumns ? fieldColumns[index] : index;
        if (!(column >= 0) || column >= rowLength) fields[index] = existing.fields[index] ?? '';
    }
    if (!replaceTags) tags.splice(0, tags.length, ...uniqueTags([...(existing.tags ?? []), ...tags]));
}

/** Writes rows while the caller owns the active transaction. */
function writeRows(rows: string[][], options: RowImportOptions): RowImportCounts {
    const {
        noteType, deckId, fieldColumns, defaultFields, tags = [], updatedTags = [], rowTags, tagsColumn,
        rowNoteTypes, rowDeckIds, matchScope = 'notetype', allowDuplicates = false, rowGuids,
    } = options;
    const duplicateResolution = allowDuplicates ? 'duplicate' : (options.duplicateResolution ?? 'update');
    const log = options.log ?? new ImportLogBuilder();
    const counts: RowImportCounts = {
        added: 0, updated: 0, duplicates: 0, emptyRows: 0, failed: 0,
        log: log.result(), indexed: [], addedNotes: [],
    };

    // When guids are supplied (.apkg import) Anki identifies notes by guid, not by first field:
    // load the existing guids once and also track those seen in this batch, so a re-import stays
    // idempotent and two distinct notes that share a first field are not wrongly merged.
    const existingGuids = rowGuids ? new Map(getAllNotes().map((note) => [note.guid, note])) : null;
    const seenGuids = new Set<string>();
    const freshPosition = newCardPositionCounter();

    for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        // `rowNoteTypes` distinguishes "no per-row types at all" from "this row named one we do
        // not have"; Anki skips the latter rather than filing its columns into another type.
        const activeNoteType = rowNoteTypes ? rowNoteTypes[r] : noteType;
        const activeDeckId = rowDeckIds?.[r] ?? deckId;
        if (!activeNoteType) {
            counts.failed++;
            log.record('missingNotetype', row);
            continue;
        }
        const fields = fieldsForRow(row, activeNoteType, fieldColumns, defaultFields);

        if (fields[0].trim() === '') {
            counts.emptyRows++;
            log.record('emptyFirstField', fields);
            continue;
        }

        const noteTags = [...tags, ...(rowTags?.[r] ?? [])];
        if (tagsColumn) {
            for (const tag of (row[tagsColumn - 1] ?? '').split(/\s+/).filter(Boolean)) noteTags.push(tag);
        }
        const finalTags = uniqueTags(noteTags);

        const guid = rowGuids?.[r] || undefined;
        let matches: Note[] = [];
        // Anki looks a first field up even when the action is "import as new", so its log can say
        // the note it added collides with one already in the collection.
        let firstFieldCollision = false;
        if (guid) {
            // A GUID is stable note identity. Anki never clones an existing non-empty GUID,
            // even when the duplicate action is set to "import as new".
            if (seenGuids.has(guid)) {
                counts.duplicates++;
                log.record('duplicate', fields);
                continue;
            }
            seenGuids.add(guid);
            const match = existingGuids!.get(guid);
            matches = match ? [match] : [];
        } else {
            matches = firstFieldMatches(activeNoteType.id, fields[0], activeDeckId, matchScope);
            firstFieldCollision = matches.length > 0;
            if (duplicateResolution === 'duplicate') matches = [];
        }

        const existing = matches[0];
        if (existing) {
            if (existing.noteTypeId !== activeNoteType.id) {
                counts.duplicates++;
                log.record('conflicting', fields, existing.id);
                continue;
            }
            if (duplicateResolution === 'preserve') {
                counts.duplicates++;
                log.record(guid ? 'duplicate' : 'firstFieldMatch', fields, existing.id);
                continue;
            }
            let changed: Note | undefined;
            for (const matched of matches) {
                // Each matched note keeps its own values in the columns the file leaves unmapped.
                const noteFields = [...fields];
                const mergedTags = [...finalTags];
                mergeExistingRow(matched, noteFields, mergedTags, fieldColumns, Boolean(tagsColumn || rowTags), row.length);
                // An unchanged match is "already present" in Anki's log, not an update: rewriting
                // it would bump `mod` and make a re-import look like it changed the collection.
                const unchanged = sameFieldsAndTags(matched, noteFields, mergedTags);
                const updatedNote: Note = unchanged ? matched : {
                    ...matched,
                    fields: noteFields,
                    tags: uniqueTags([...mergedTags, ...updatedTags]),
                    // Anki's sort field holds the text without formatting (media file names kept), EDT-9.
                    sfld: checksumFieldText(noteFields[activeNoteType.sortFieldIdx] || noteFields[0] || ''),
                    csum: checksumField(noteFields[0] ?? ''),
                    mod: Math.floor(Date.now() / 1000),
                    usn: -1,
                };
                if (!unchanged) {
                    saveNote(updatedNote);
                    changed ??= updatedNote;
                }
                generateMissingCardsForNote(updatedNote, activeNoteType, activeDeckId, freshPosition);
                for (const card of getCardsForNote(updatedNote.id)) {
                    counts.indexed.push(searchIndexCardFromNote(updatedNote, card.id));
                }
            }
            // One incoming row can change multiple notes; the log still counts file rows.
            if (changed) {
                counts.updated++;
                log.record('updated', fields, changed.id);
            } else {
                counts.duplicates++;
                log.record('duplicate', fields, existing.id);
            }
            continue;
        }

        const { note, cards } = createNote(activeNoteType, fields, activeDeckId, finalTags, guid, freshPosition);
        for (const card of cards) counts.indexed.push(searchIndexCardFromNote(note, card.id));
        counts.addedNotes.push({ guid: note.guid, noteId: note.id });
        counts.added++;
        log.record(firstFieldCollision ? 'firstFieldMatch' : 'added', fields, note.id);
    }

    return counts;
}

/** Writes rows of field values as notes in one transaction, deduped by first field. */
export function importRows(rows: string[][], options: RowImportOptions): RowImportCounts {
    assertNoProtectedCatalogGuids(options.rowGuids ?? []);
    const db = getDB();
    db.execSync('BEGIN TRANSACTION;');
    try {
        const counts = writeRows(rows, options);
        db.execSync('COMMIT;');
        return counts;
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
}

/**
 * Map note-type field indices to source columns, skipping Anki's special (guid/tags) columns so a
 * column-directive export imports its fields — not the guid/tags values — as content. Returns
 * undefined (identity mapping, unchanged behaviour) when there are no special columns.
 */
function deriveFieldColumns(fieldCount: number, ...specialColumns: Array<number | undefined>): number[] | undefined {
    if (!specialColumns.some(Boolean)) return undefined;

    const special = new Set<number>();
    for (const column of specialColumns) if (column) special.add(column - 1);

    const columns: number[] = [];
    for (let col = 0; columns.length < fieldCount; col++) {
        if (!special.has(col)) columns.push(col);
    }
    return columns;
}

interface PreparedDelimitedImport {
    rows: string[][];
    delimiter: string;
    totalRows: number;
    metadata: ReturnType<typeof parseDelimited>['metadata'];
    noteType: NoteType;
    rowNoteTypes?: (NoteType | null)[];
    fieldColumns?: number[];
    rowGuids?: string[];
    tags: string[];
    tagsColumn?: number;
}

function prepareDelimitedImport(text: string, options: ImportOptions): PreparedDelimitedImport {
    const parsed = parseDelimited(text, { ...(options.delimiter ? { delimiter: options.delimiter } : {}), skipHeaderRow: options.skipHeaderRow });
    const { guidColumn, deckColumn, notetypeColumn } = parsed.metadata;
    const incomingGuids = guidColumn ? parsed.rows.map((row) => row[guidColumn - 1] ?? '') : undefined;
    // Check before resolving/creating destination decks, so a rejected paid-text export is a
    // complete no-op instead of leaving empty attacker-chosen deck rows behind.
    assertNoProtectedCatalogGuids(incomingGuids ?? []);

    const noteTypes = getAllNoteTypes();
    const findNoteType = (raw: string | undefined): NoteType | undefined => {
        const value = raw?.trim();
        if (!value) return undefined;
        const lowered = value.toLocaleLowerCase();
        return noteTypes.find((type) => String(type.id) === value || type.name.toLocaleLowerCase() === lowered);
    };
    // A `#notetype:` header only preselects the picker in Anki's import screen, so an unknown name
    // falls back to whatever the learner chose there. A `#notetype column` names a type per row,
    // and Anki skips a row naming one the collection lacks instead of guessing another type.
    const globalNoteType = options.useFileDefaults ? findNoteType(parsed.metadata.notetype) ?? options.noteType : options.noteType;
    // Anki's defaults for a file with one note type: `#columns:` names, then a trailing tags column.
    const columnCount = parsed.metadata.columns?.length || parsed.rows[0]?.length || 0;
    const fileDefaults = !options.fieldColumns && !notetypeColumn
        ? defaultDelimitedMapping(parsed.metadata, columnCount, globalNoteType.fields.map((field) => field.name))
        : undefined;
    const tagsColumn = options.tagsColumn ?? parsed.metadata.tagsColumn ?? fileDefaults?.tagsColumn;
    const rowNoteTypes = notetypeColumn
        ? parsed.rows.map((row) => {
            const raw = row[notetypeColumn - 1]?.trim();
            return raw ? findNoteType(raw) ?? null : globalNoteType;
        })
        : undefined;

    // Honour Anki's column directives: read per-row guids from #guid column and keep the guid/tags
    // columns out of the field mapping. An explicit UI mapping still wins.
    const rowTypes = new Set(rowNoteTypes);
    const maxFieldCount = Math.max(globalNoteType.fields.length, ...[...rowTypes].map((type) => type?.fields.length ?? 0));
    const fieldColumns = options.fieldColumns
        ?? fileDefaults?.fieldColumns
        ?? deriveFieldColumns(maxFieldCount, guidColumn, tagsColumn, deckColumn, notetypeColumn);

    // Fields are rendered as HTML by the reviewer. Escape literal markup when Anki's
    // "Allow HTML" setting/header is off, so '<b>' remains visible text.
    const isHtml = options.isHtml ?? parsed.metadata.html ?? delimitedContainsHtml(parsed.rows);
    const specialColumns = new Set([guidColumn, tagsColumn, deckColumn, notetypeColumn]
        .filter((column): column is number => Boolean(column))
        .map((column) => column - 1));
    const rows = isHtml
        ? parsed.rows
        : parsed.rows.map((row) => row.map((value, index) => specialColumns.has(index) ? value : escapeImportedField(value)));

    return {
        rows,
        delimiter: parsed.delimiter,
        totalRows: parsed.rows.length,
        // The destination deck by name, resolved (and created if missing) inside the transaction.
        metadata: { ...parsed.metadata, deck: options.deckName?.trim() || (options.useFileDefaults ? parsed.metadata.deck : undefined) },
        noteType: globalNoteType,
        rowNoteTypes,
        fieldColumns,
        rowGuids: incomingGuids,
        tags: [...(options.tags ?? []), ...(parsed.metadata.tags ?? [])],
        tagsColumn,
    };
}

function resolveDelimitedDeckIds(
    prepared: PreparedDelimitedImport,
    defaultDeckId: number,
    createMissing: boolean,
): { deckId: number; rowDeckIds?: number[] } {
    const deckByKey = new Map<string, number>();
    for (const deck of getAllDecks()) {
        deckByKey.set(String(deck.id), deck.id);
        deckByKey.set(deck.name.toLocaleLowerCase(), deck.id);
    }
    let nextPreviewDeckId = -1;
    const resolveDeck = (raw: string | undefined): number => {
        const value = raw?.trim();
        if (!value) return defaultDeckId;
        const existing = deckByKey.get(value) ?? deckByKey.get(value.toLocaleLowerCase());
        if (existing) return existing;
        const resolvedId = createMissing ? createDeck(value).id : nextPreviewDeckId--;
        deckByKey.set(value.toLocaleLowerCase(), resolvedId);
        return resolvedId;
    };
    const deckId = resolveDeck(prepared.metadata.deck);
    const rowDeckIds = prepared.metadata.deckColumn
        ? prepared.rows.map((row) => resolveDeck(row[prepared.metadata.deckColumn! - 1]))
        : undefined;
    return { deckId, rowDeckIds };
}

function firstFieldPreviewKey(noteTypeId: number, firstField: string, deckId: number, scope: MatchScope): string {
    return `${noteTypeId}\u001f${scope === 'notetypeAndDeck' ? deckId : '*'}\u001f${firstFieldMatchText(firstField)}`;
}

function previewPreparedRows(
    prepared: PreparedDelimitedImport,
    options: ImportOptions,
    deckId: number,
    rowDeckIds?: number[],
): Pick<DelimitedImportPreview, 'added' | 'updated' | 'duplicates' | 'emptyRows' | 'failed' | 'log'> {
    const duplicateResolution = options.allowDuplicates ? 'duplicate' : (options.duplicateResolution ?? prepared.metadata.ifMatches ?? 'update');
    const matchScope = options.matchScope ?? prepared.metadata.matchScope ?? 'notetype';
    const log = new ImportLogBuilder();
    const counts = { added: 0, updated: 0, duplicates: 0, emptyRows: 0, failed: 0, log: log.result() };
    const existingGuids = prepared.rowGuids ? new Map(getAllNotes().map((note) => [note.guid, note])) : null;
    const seenGuids = new Set<string>();
    // Rows earlier in the same file are matched too, so a preview of a file that repeats a note
    // predicts the same outcome the write pass will produce.
    const virtualFirstFields = new Map<string, Note[]>();

    for (let r = 0; r < prepared.rows.length; r++) {
        const row = prepared.rows[r];
        const activeNoteType = prepared.rowNoteTypes ? prepared.rowNoteTypes[r] : prepared.noteType;
        const activeDeckId = rowDeckIds?.[r] ?? deckId;
        if (!activeNoteType) {
            counts.failed++;
            log.record('missingNotetype', row);
            continue;
        }
        const fields = fieldsForRow(row, activeNoteType, prepared.fieldColumns, options.defaultFields);
        if (fields[0].trim() === '') {
            counts.emptyRows++;
            log.record('emptyFirstField', fields);
            continue;
        }

        const rowTags = [...prepared.tags];
        if (prepared.tagsColumn) {
            for (const tag of (row[prepared.tagsColumn - 1] ?? '').split(/\s+/).filter(Boolean)) rowTags.push(tag);
        }
        const finalTags = uniqueTags(rowTags);

        const guid = prepared.rowGuids?.[r] || undefined;
        let matches: Note[] = [];
        let firstFieldCollision = false;
        const key = firstFieldPreviewKey(activeNoteType.id, fields[0], activeDeckId, matchScope);
        if (guid) {
            if (seenGuids.has(guid)) {
                counts.duplicates++;
                log.record('duplicate', fields);
                continue;
            }
            seenGuids.add(guid);
            const match = existingGuids!.get(guid);
            matches = match ? [match] : [];
        } else {
            matches = virtualFirstFields.get(key)
                ?? firstFieldMatches(activeNoteType.id, fields[0], activeDeckId, matchScope);
            firstFieldCollision = matches.length > 0;
            if (duplicateResolution === 'duplicate') matches = [];
        }

        const existing = matches[0];
        if (existing) {
            if (existing.noteTypeId !== activeNoteType.id) {
                counts.duplicates++;
                log.record('conflicting', fields, existing.id);
                continue;
            }
            if (duplicateResolution === 'preserve') {
                counts.duplicates++;
                log.record(guid ? 'duplicate' : 'firstFieldMatch', fields, existing.id);
                continue;
            }
            const merged = matches.map((note) => {
                const noteFields = [...fields];
                const mergedTags = [...finalTags];
                mergeExistingRow(note, noteFields, mergedTags, prepared.fieldColumns, Boolean(prepared.tagsColumn), row.length);
                return { note, fields: noteFields, tags: mergedTags, unchanged: sameFieldsAndTags(note, noteFields, mergedTags) };
            });
            const changed = merged.find((match) => !match.unchanged);
            if (!changed) {
                counts.duplicates++;
                log.record('duplicate', fields, existing.id);
                continue;
            }
            // Later rows see all the notes this row would update, including their new tags.
            if (!guid) virtualFirstFields.set(key, merged.map((match) => match.unchanged
                ? match.note : { ...match.note, fields: match.fields, tags: uniqueTags([...match.tags, ...(options.updatedTags ?? [])]) }));
            counts.updated++;
            log.record('updated', fields, changed.note.id);
            continue;
        }

        if (!guid) {
            virtualFirstFields.set(key, [{ noteTypeId: activeNoteType.id, fields, tags: finalTags } as Note]);
        }
        counts.added++;
        log.record(firstFieldCollision ? 'firstFieldMatch' : 'added', fields);
    }

    return counts;
}

/** Read-only preview used to obtain explicit consent before overwriting matching text-import notes. */
export function previewDelimitedNotes(text: string, options: ImportOptions): DelimitedImportPreview {
    const prepared = prepareDelimitedImport(text, options);
    const decks = resolveDelimitedDeckIds(prepared, options.deckId, false);
    const counts = previewPreparedRows(prepared, options, decks.deckId, decks.rowDeckIds);
    return { totalRows: prepared.totalRows, delimiter: prepared.delimiter, ...counts };
}

export function importDelimitedNotes(text: string, options: ImportOptions): ImportResult {
    const prepared = prepareDelimitedImport(text, options);
    const db = getDB();
    db.execSync('BEGIN TRANSACTION;');
    try {
        // Deck directives are resolved only after the transaction starts, so failed imports cannot
        // leave empty decks or auto-created parent paths behind.
        const decks = resolveDelimitedDeckIds(prepared, options.deckId, true);
        const counts = writeRows(prepared.rows, {
            noteType: prepared.noteType,
            deckId: decks.deckId,
            fieldColumns: prepared.fieldColumns,
            defaultFields: options.defaultFields,
            tags: prepared.tags,
            updatedTags: options.updatedTags,
            tagsColumn: prepared.tagsColumn,
            allowDuplicates: options.allowDuplicates,
            duplicateResolution: options.duplicateResolution ?? prepared.metadata.ifMatches,
            matchScope: options.matchScope ?? prepared.metadata.matchScope,
            rowGuids: prepared.rowGuids,
            rowNoteTypes: prepared.rowNoteTypes,
            rowDeckIds: decks.rowDeckIds,
        });
        db.execSync('COMMIT;');
        return { totalRows: prepared.totalRows, delimiter: prepared.delimiter, ...counts };
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
}

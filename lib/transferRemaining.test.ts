// Remaining import/export behaviour. Independently derived from
// https://docs.ankiweb.net/importing/text-files.html and https://docs.ankiweb.net/importing/packaged-decks.html
// (CSV defaults also from rslib text/csv/metadata.rs, behaviour only).
import initSqlJs from 'sql.js';
import JSZip from 'jszip';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { createAppDb } from '../test/sqljsHarness';
const h = vi.hoisted(() => ({ db: null as any, media: new Map<string, Uint8Array>() }));
vi.mock('./db', () => ({ getDB: () => h.db, dbUpsertFtsCard: () => {}, dbIndexAllCards: () => {} }));
vi.mock('./mediaStore', () => ({
    sanitizeMediaFilename: (name: string) => name,
    saveMediaBytes: async (name: string, bytes: Uint8Array) => { h.media.set(name, bytes); },
    readMediaBytes: async (name: string) => h.media.get(name) ?? null,
}));
import { buildAnkiExport, type ExportCollectionSource } from './exportAnkiPackage';
import { importApkg } from './importApkg';
import { openSqlJsReader } from './webDb';
import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, checksumField, type AnkiCard, type Deck } from './models';
import { getAllAnkiCards, getAllNotes } from './noteManager';
import { importDelimitedNotes, previewDelimitedNotes } from './importNotes';
import { textImportHeaderPresets } from './importTargetDeck';
import { buildTextImportOptions, type TextImportChoices } from './importTextOptions';
import { defaultDelimitedMapping, parseDelimited } from './importDelimited';
import { getAllDecks, saveDeck } from './deckManager';
import { getNoteIdsInDeck } from './exportNotes';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => { h.db = createAppDb(SQL); h.media.clear(); Platform.OS = 'web'; });

const noteType = () => ({ ...structuredClone(BUILTIN_NOTE_TYPES[0]), id: 700, name: 'Transfer', fields: [...BUILTIN_NOTE_TYPES[0].fields, { name: 'Extra', ord: 2, sticky: false, rtl: false }] });
function deck(id: number, name: string, extra: Partial<Deck> = {}): Deck {
    return { id, name, configId: 1, mod: 100, usn: -1, description: '', collapsed: false, isFiltered: false, ...extra };
}
function source(decks: Deck[] = [deck(703, 'Transfer')], cardDeckId = 703): ExportCollectionSource {
    const nt = noteType();
    return {
        notes: [{ id: 701, guid: 'transfer-guid', noteTypeId: nt.id, mod: 100, usn: -1, fields: ['Heart', 'Pump', 'Keep me'], tags: ['important', 'Ünite::Bir'], sfld: 'Heart', csum: checksumField('Heart'), flags: 0 }],
        cards: [{ id: 702, noteId: 701, deckId: cardDeckId, ord: 0, mod: 100, usn: -1, type: 0, queue: 0, due: 7, ivl: 0, factor: 0, reps: 0, lapses: 0, left: 0, odue: 0, odid: 0, flags: 0, lastReview: 0 }],
        decks, noteTypes: [nt], deckConfigs: [{ ...DEFAULT_DECK_CONFIG }], revlog: [], graves: [], rolloverHour: 4,
    };
}
const pkg = async (data: ExportCollectionSource, format: 'apkg' | 'colpkg' = 'apkg') => (await buildAnkiExport(format, undefined, false, undefined, {}, data)).bytes!;
const options = { subject: 'tus' as const, openReader: openSqlJsReader };
async function packageCol(bytes: Uint8Array) {
    const zip = await JSZip.loadAsync(bytes);
    const reader = await openSqlJsReader(await zip.file('collection.anki21')!.async('uint8array'));
    const col = reader.getFirstSync<any>('SELECT conf, tags, decks FROM col')!;
    const revlog = reader.getAllSync<any>('SELECT id, cid FROM revlog');
    reader.close();
    return { conf: JSON.parse(col.conf), tags: JSON.parse(col.tags), decks: Object.values(JSON.parse(col.decks)) as any[], revlog };
}

describe('a long text import', () => {
    it('reads the new-card positions once and still numbers the notes in file order', () => {
        const type = structuredClone(BUILTIN_NOTE_TYPES[0]);
        h.db.runSync('INSERT INTO note_types (id, name, data) VALUES (?, ?, ?)', type.id, type.name, JSON.stringify(type));
        saveDeck(deck(1, 'Varsayılan'));
        const first = importDelimitedNotes('eski\tcevap', { noteType: type, deckId: 1, delimiter: '\t' } as any);
        expect(first.added).toBe(1);

        const read = h.db.getFirstSync;
        let positionReads = 0;
        h.db.getFirstSync = (sql: string, ...params: any[]) => {
            if (sql.includes('MAX(due)')) positionReads += 1;
            return read(sql, ...params);
        };
        // A note already there, an empty row and 200 new ones.
        const rows = ['eski\tyeni cevap', '\tboş', ...Array.from({ length: 200 }, (_, i) => `Soru ${i}\tCevap ${i}`)];
        const result = importDelimitedNotes(rows.join('\n'), { noteType: type, deckId: 1, delimiter: '\t' } as any);
        expect(result).toMatchObject({ added: 200, updated: 1 });
        expect(positionReads).toBe(1);

        const noteFront = new Map(getAllNotes().map((note) => [note.id, note.fields[0]]));
        const order = getAllAnkiCards().sort((a, b) => a.due - b.due);
        expect(order.map((card) => card.due)).toEqual(Array.from({ length: 201 }, (_, i) => i + 1));
        expect(order.map((card) => noteFront.get(card.noteId))).toEqual(['eski', ...Array.from({ length: 200 }, (_, i) => `Soru ${i}`)]);
    });
});

describe('CSV defaults (AKT-7, AKT-8)', () => {
    it('guesses the delimiter in Anki order, so a semicolon wins over commas inside fields', () => {
        expect(parseDelimited('Kalbin, akciğerin…?;Pompa, solunum').delimiter).toBe(';');
        expect(parseDelimited('a\tb,c').delimiter).toBe('\t');
        expect(parseDelimited('a|b,c').delimiter).toBe('|');
        expect(parseDelimited('a,b').delimiter).toBe(',');
        expect(parseDelimited('#separator:comma\na;b').delimiter).toBe(',');
    });

    it('reads #if matches, #match scope and the legacy tags: line', () => {
        const parsed = parseDelimited('tags:one two\n#if matches:keep current\n#match scope:notetype + deck\na,b');
        expect(parsed.metadata).toMatchObject({ tags: ['one', 'two'], ifMatches: 'preserve', matchScope: 'notetypeAndDeck' });
        expect(parsed.rows).toEqual([['a', 'b']]);
    });

    it('maps fields by #columns names and takes the next free column as tags', () => {
        const parsed = parseDelimited('#separator:tab\n#columns:Back\tFront\tLabels\nb\tf\tt1 t2');
        expect(defaultDelimitedMapping(parsed.metadata, 3, ['Front', 'Back', 'Extra'])).toEqual({ fieldColumns: [1, 0, -1], tagsColumn: 3 });
        expect(defaultDelimitedMapping(parseDelimited('q,a,t').metadata, 3, ['Front', 'Back'])).toEqual({ fieldColumns: [0, 1], tagsColumn: 3 });
        expect(defaultDelimitedMapping(parseDelimited('q,a').metadata, 2, ['Front', 'Back'])).toEqual({ fieldColumns: [0, 1] });
    });

    it('imports with those defaults', async () => {
        await importApkg(await pkg(source()), options);
        importDelimitedNotes('#separator:tab\n#columns:Back\tFront\nNew pump\tHeart', { noteType: noteType(), deckId: 703 });
        expect(getAllNotes()[0].fields).toEqual(['Heart', 'New pump', 'Keep me']);
        importDelimitedNotes('Lung,Air,x,anatomy resp', { noteType: noteType(), deckId: 703 });
        expect(getAllNotes().find((note) => note.fields[0] === 'Lung')!.tags.sort()).toEqual(['anatomy', 'resp']);
    });
});

describe('text update with a note type column (B12)', () => {
    it('keeps a field a short row does not reach', async () => {
        await importApkg(await pkg(source()), options);
        importDelimitedNotes('#separator:tab\n#notetype column:1\nTransfer\tHeart\tNew pump', { noteType: noteType(), deckId: 703 });
        expect(getAllNotes()[0].fields).toEqual(['Heart', 'New pump', 'Keep me']);
    });
});

describe('package deck names', () => {
    it('joins an existing deck whose name differs only in case (B13)', async () => {
        saveDeck(deck(50, 'Medicine'));
        await importApkg(await pkg(source([deck(703, 'medicine'), deck(704, 'medicine::Cardio')], 704)), options);
        const names = getAllDecks().map((entry) => entry.name).filter((name) => /medicine/i.test(name)).sort();
        expect(names).toEqual(['Medicine', 'Medicine::Cardio']);
        expect(getAllAnkiCards()[0].deckId).toBe(getAllDecks().find((entry) => entry.name === 'Medicine::Cardio')!.id);
    });

    it('moves the subdecks of a deck renamed for an incompatible name', async () => {
        saveDeck(deck(50, 'Medicine', { isFiltered: true }));
        await importApkg(await pkg(source([deck(703, 'Medicine'), deck(704, 'Medicine::Cardio')], 704)), options);
        const names = getAllDecks().map((entry) => entry.name).sort();
        expect(names).toContain('Medicine (Imported)::Cardio');
        expect(names).not.toContain('Medicine::Cardio');
    });
});

describe('package review history', () => {
    it('skips a review id the collection already has instead of rekeying it to now', async () => {
        const data = source();
        data.cards[0] = { ...data.cards[0], type: 2, queue: 2, ivl: 3, reps: 1 } as AnkiCard;
        data.revlog = [{ id: 1_600_000_000_000, cardId: 702, usn: -1, ease: 3, ivl: 3, lastIvl: 0, factor: 2500, time: 1000, type: 0 }];
        h.db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (1600000000000, 9, -1, 3, 1, 0, 2500, 100, 0)');
        await importApkg(await pkg(data), options);
        expect(h.db.getAllSync('SELECT id, cardId FROM revlog')).toEqual([{ id: 1_600_000_000_000, cardId: 9 }]);
    });

    it('upgrades a v1 relearning card (type 2 in a learning queue) to type 3', async () => {
        const data = source();
        data.cards[0] = { ...data.cards[0], type: 2, queue: 1, due: Math.floor(Date.now() / 1000) * 1000 + 60_000, ivl: 3, lapses: 1, reps: 4 } as AnkiCard;
        await importApkg(await pkg(data), options);
        expect(getAllAnkiCards()[0]).toMatchObject({ type: 3, queue: 1 });
    });
});

describe('collection package (AKT-12, B14)', () => {
    it('carries the tag registry, collection config, filtered decks and orphan review history', async () => {
        const data = source([deck(703, 'Transfer'), deck(705, 'Session', { isFiltered: true, searchQuery: 'deck:Transfer', searchLimit: 50, searchOrder: 1 })]);
        data.revlog = [
            { id: 1_600_000_000_000, cardId: 702, usn: -1, ease: 3, ivl: 1, lastIvl: 0, factor: 2500, time: 1000, type: 0 },
            { id: 1_600_000_000_001, cardId: 999, usn: -1, ease: 1, ivl: 0, lastIvl: 0, factor: 2500, time: 1000, type: 0 },
        ];
        const col = await packageCol(await pkg(data, 'colpkg'));
        expect(col.tags).toEqual({ important: 0, 'Ünite::Bir': 0 });
        expect(col.conf).toMatchObject({ schedVer: 2, sched2021: true, nextPos: 8, curDeck: 1 });
        // Rollover 4 is Anki's default, which a new Anki collection leaves out of its settings too.
        expect(col.conf.rollover ?? 4).toBe(4);
        expect(col.decks.find((entry) => entry.name === 'Session')).toMatchObject({ dyn: 1, terms: [['deck:Transfer', 50, 1]] });
        expect(col.revlog.map((row) => row.cid).sort()).toEqual([702, 999]);

        // The package imports back as a collection replacement with the filtered deck's terms.
        await importApkg(await pkg(data, 'colpkg'), { ...options, replaceCollection: true, withScheduling: true, withDeckConfigs: true });
        expect(getAllDecks().find((entry) => entry.name === 'Session')).toMatchObject({ isFiltered: true, searchQuery: 'deck:Transfer', searchLimit: 50 });
        expect(h.db.getFirstSync('SELECT COUNT(*) AS n FROM revlog').n).toBe(2);

        const apkg = await packageCol(await pkg(data));
        expect(apkg.decks.map((entry) => entry.name)).not.toContain('Session');
        expect(apkg.revlog.map((row) => row.cid)).toEqual([702]);
    });
});

describe('note text export scope (B13)', () => {
    it('scopes a deck subtree by exact case', async () => {
        await importApkg(await pkg(source([deck(703, 'TUS::Dahiliye')])), options);
        expect(getNoteIdsInDeck('tus').size).toBe(0);
        expect(getNoteIdsInDeck('TUS').size).toBe(1);
    });
});

describe('sort field and template deck override', () => {
    it('stores the sort field without formatting when a text import updates a note (EDT-9)', async () => {
        importDelimitedNotes('#html:true\n#separator:tab\n<b>Kalp</b>\tbir', { noteType: noteType(), deckId: 1 });
        importDelimitedNotes('#html:true\n#separator:tab\n<b>Kalp</b>\t<i>iki</i>', { noteType: noteType(), deckId: 1 });
        const note = getAllNotes().find((entry) => entry.fields[0] === '<b>Kalp</b>')!;
        expect(note.fields[1]).toBe('<i>iki</i>');
        expect(h.db.getFirstSync('SELECT sfld FROM notes WHERE id = ?', note.id).sfld).toBe('Kalp');
    });

    it('remaps a template deck override to the local deck on import and keeps it on export (EDT-4)', async () => {
        saveDeck(deck(704, 'Local deck with the same id'));
        const data = source([deck(703, 'Transfer'), deck(704, 'Transfer::Target')]);
        data.noteTypes[0].templates[0] = { ...data.noteTypes[0].templates[0], deckOverrideId: 704 };
        data.cards.push({ ...data.cards[0], id: 705, deckId: 704, ord: 0, noteId: 701 } as AnkiCard);
        data.cards = [data.cards[1]];
        const exported = await packageCol(await pkg(data));
        expect(exported.decks.find((entry) => entry.name === 'Transfer::Target')).toBeTruthy();
        await importApkg(await pkg(data), options);
        const target = getAllDecks().find((entry) => entry.name === 'Transfer::Target')!;
        expect(target.id).not.toBe(704);
        const stored = JSON.parse(h.db.getFirstSync('SELECT data FROM note_types WHERE name = ?', 'Transfer').data);
        expect(stored.templates[0].deckOverrideId).toBe(target.id);

        const reexport = await JSZip.loadAsync((await buildAnkiExport('apkg', undefined, false)).bytes!);
        const reader = await openSqlJsReader(await reexport.file('collection.anki21')!.async('uint8array'));
        const models = Object.values(JSON.parse(reader.getFirstSync<any>('SELECT models FROM col')!.models)) as any[];
        reader.close();
        expect(models.find((model) => model.name === 'Transfer').tmpls[0].did).toBe(target.id);
    });

    it('never carries an override for a deck outside the package', async () => {
        const data = source();
        data.noteTypes[0].templates[0] = { ...data.noteTypes[0].templates[0], deckOverrideId: 999 };
        await importApkg(await pkg(data), options);
        const stored = JSON.parse(h.db.getFirstSync('SELECT data FROM note_types WHERE name = ?', 'Transfer').data);
        expect(stored.templates[0].deckOverrideId).toBeUndefined();
    });
});

/**
 * The import screen's path for a text file's `#deck:` / `#notetype:` headers: the pickers start on
 * them, the learner may change either, and a deck the file names that does not exist yet is made
 * only by the import itself — as Anki 26.09.3 does (rslib text/csv/metadata.rs, behaviour only).
 * https://docs.ankiweb.net/importing/text-files.html#file-headers
 */
describe('text file deck and note type headers on the import screen', () => {
    const repro = '#separator:tab\n#html:false\n#deck:Import Testi\n#notetype:Basic\nSoru 1\tCevap 1';
    const ROUTE_DECK = 1;

    /** What the screen does: preset from the headers, let the learner change, build, preview, import. */
    function screenImport(text: string, change: (choices: TextImportChoices) => Partial<TextImportChoices> = () => ({})) {
        const parsed = parseDelimited(text);
        const presets = textImportHeaderPresets(parsed.metadata, getAllDecks(), BUILTIN_NOTE_TYPES);
        const noteType = BUILTIN_NOTE_TYPES.find((type) => type.id === (presets.noteTypeId ?? 1))!;
        const initial: TextImportChoices = {
            noteType,
            deck: presets.deck ?? { kind: 'existing', deckId: ROUTE_DECK },
            fallbackDeckId: ROUTE_DECK,
            separator: null,
            perRowNoteTypes: false,
            columnCount: parsed.rows[0]?.length ?? 0,
            metaColumns: new Map(),
            mappingFor: (column) => `field:${column}`,
            tagAllNotes: '',
            tagUpdatedNotes: '',
            duplicateResolution: 'update',
            matchScope: 'notetype',
            allowHtml: false,
        };
        const options = buildTextImportOptions({ ...initial, ...change(initial) });
        const decksBeforePreview = getAllDecks().map((entry) => entry.name);
        previewDelimitedNotes(text, options);
        expect(getAllDecks().map((entry) => entry.name)).toEqual(decksBeforePreview);
        const result = importDelimitedNotes(text, options);
        return { initial, result };
    }
    const cardDeckNames = () => getAllAnkiCards().map((card) => getAllDecks().find((entry) => entry.id === card.deckId)?.name);

    beforeEach(() => { saveDeck(deck(ROUTE_DECK, 'Varsayılan')); });

    it('starts on the deck the header names and creates it only when the import runs', () => {
        const { initial, result } = screenImport(repro);
        expect(initial.deck).toEqual({ kind: 'new', name: 'Import Testi' });
        expect(initial.noteType.name).toBe('Basic');
        expect(result.added).toBe(1);
        expect(getAllDecks().map((entry) => entry.name).sort()).toEqual(['Import Testi', 'Varsayılan']);
        expect(cardDeckNames()).toEqual(['Import Testi']);
    });

    it('imports into an existing deck the header names without making another', () => {
        saveDeck(deck(710, 'Import Testi'));
        const { initial } = screenImport(repro.replace('Import Testi', 'import testi'));
        expect(initial.deck).toEqual({ kind: 'existing', deckId: 710 });
        expect(getAllDecks()).toHaveLength(2);
        expect(cardDeckNames()).toEqual(['Import Testi']);
    });

    it('lets the learner change the preset deck and note type, and then makes no header deck', () => {
        const reversed = BUILTIN_NOTE_TYPES.find((type) => type.name === 'Basic (and reversed card)')!;
        screenImport(repro, () => ({ deck: { kind: 'existing', deckId: ROUTE_DECK }, noteType: reversed }));
        expect(getAllDecks().map((entry) => entry.name)).toEqual(['Varsayılan']);
        expect(getAllNotes().map((note) => note.noteTypeId)).toEqual([reversed.id]);
        expect(cardDeckNames()).toEqual(['Varsayılan', 'Varsayılan']);
    });

    it('imports a file without headers into the screen’s deck as before', () => {
        const { initial } = screenImport('Soru 1\tCevap 1');
        expect(initial.deck).toEqual({ kind: 'existing', deckId: ROUTE_DECK });
        expect(initial.noteType.id).toBe(1);
        expect(getAllDecks().map((entry) => entry.name)).toEqual(['Varsayılan']);
        expect(cardDeckNames()).toEqual(['Varsayılan']);
    });
});

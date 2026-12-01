/**
 * The catalog ships on TusAnkim's own note types. Earlier packages were built on a third-party
 * cloze note type and carried its name, logo, links, stylesheet and eight resource fields. These
 * run the real installer against the real package, and against that package put back into its
 * earlier shape, to show that a fresh install carries none of it and that a collection which
 * installed the earlier package comes out the same way without losing anything of the learner's.
 */

import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import initSqlJs from 'sql.js';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Platform } from 'react-native';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const holder = vi.hoisted(() => ({ db: null as any, SQL: null as any, packageBytes: null as Uint8Array | null }));

vi.mock('./db', () => ({
    getDB: () => holder.db,
    dbIndexAllCards: () => {},
    dbUpsertFtsCard: () => {},
}));
vi.mock('expo-asset', () => ({
    Asset: { fromModule: () => ({ downloadAsync: async () => {}, localUri: 'file://bka.apkg', uri: 'file://bka.apkg' }) },
}));
vi.mock('./bkaCatalogAsset', () => ({ requireBkaCatalogAsset: () => 0 }));
vi.mock('./mediaStore', async (importOriginal) => ({
    ...(await importOriginal<typeof import('./mediaStore')>()),
    saveMediaBytes: async () => {},
    readMediaBytes: async () => null,
    removeMediaFiles: async () => {},
}));
vi.mock('./files', () => ({
    readUriBytes: async () => holder.packageBytes ?? new Uint8Array(readFileSync('assets/catalog/bka-tus-complete.apkg')),
}));
vi.mock('./importApkg', async () => {
    const actual = await vi.importActual<typeof import('./importApkg')>('./importApkg');
    return {
        ...actual,
        openAnkiReader: async (bytes: Uint8Array) => {
            const database = new holder.SQL.Database(bytes);
            return {
                getAllSync: <T,>(sql: string, ...params: any[]): T[] => {
                    const [result] = database.exec(sql, params.length ? params : undefined);
                    if (!result) return [];
                    return result.values.map((values: any[]) => Object.fromEntries(
                        result.columns.map((column: string, index: number) => [column, values[index]]),
                    ) as T);
                },
                getFirstSync<T>(sql: string, ...params: any[]): T | null {
                    return this.getAllSync<T>(sql, ...params)[0] ?? null;
                },
                close: () => database.close(),
            };
        },
        importMediaFromZip: async (zip: JSZip) => {
            const filenames = Object.values(JSON.parse(await zip.file('media')!.async('text')) as Record<string, string>);
            return { imported: filenames.length, skipped: 0, filenames };
        },
    };
});

import { BKA_CATALOG_EXPECTED, installBkaCatalog } from './bkaCatalog';
import { BKA_MANIFEST } from './bkaManifest';
import { getAllNoteTypes, getAnkiCard, getCardsForNote, getNote, getNoteType, saveAnkiCard, updateTusCardByCardId } from './noteManager';
import { referencedMediaFilenames } from './mediaCheck';
import type { NoteType } from './models';

const CLOZE_ID = 1566160514431;
const BASIC_ID = 1603828285717;
const LEGACY_CLOZE_NAME = 'Cloze-AnKingMaster';
const LEGACY_FIELDS = [
    'Lecture Notes', 'Missed Questions', 'Pathoma', 'Boards and Beyond', 'First Aid', 'Sketchy', 'Physeo', 'Additional Resources',
];
const LEGACY_BACK = '<div class=clozefield>{{cloze:Text}}</div><hr>'
    + '{{#Pathoma}}<div class=hints id=pathoma>{{hint:Pathoma}}</div>{{/Pathoma}}'
    + '{{#Extra}}<div id=extra>{{Extra}}</div>{{/Extra}}'
    + '<div id=pic><a href="https://www.ankingmed.com"><img src="_AnKingRound.png" alt="The AnKing"></a></div>';
const LEGACY_CSS = '/* ANKINGMASTER NOTETYPE VERSION 8 www.AnKingMed.com */ .card { font-size: 28px; }';

/** Third-party marks that must not reach a learner through the catalog's note types or media. */
const BRAND = /anking|pathoma|sketchy|physeo|first aid|boards and beyond|lecture notes|missed questions|-26ee6|wikipedia|https?:/i;

/** The bundled package as it shipped before its note types were made the app's own. */
async function packageBeforeRebrand(): Promise<Uint8Array> {
    const zip = await JSZip.loadAsync(readFileSync('assets/catalog/bka-tus-complete.apkg'));
    const database = new holder.SQL.Database(await zip.file('collection.anki21')!.async('uint8array'));
    const models = JSON.parse(database.exec('SELECT models FROM col')[0].values[0][0] as string);
    const cloze = models[String(CLOZE_ID)];
    cloze.name = LEGACY_CLOZE_NAME;
    cloze.flds = [...cloze.flds, ...LEGACY_FIELDS.map((name, index) => ({ ...cloze.flds[1], name, ord: index + 2 }))];
    cloze.tmpls[0].qfmt = '{{cloze:Text}}<div id=pic><a href="https://www.ankingmed.com"><img src="_AnKingRound.png"></a></div>';
    cloze.tmpls[0].afmt = LEGACY_BACK;
    cloze.css = LEGACY_CSS;
    models[String(BASIC_ID)].name = 'Basic (type in the answer)-26ee6';
    database.run('UPDATE col SET models = ?', [JSON.stringify(models)]);
    database.run('UPDATE notes SET flds = flds || ? WHERE mid = ?', ['\x1f'.repeat(LEGACY_FIELDS.length), CLOZE_ID]);
    zip.file('collection.anki21', database.export());
    database.close();
    return zip.generateAsync({ type: 'uint8array' });
}

const catalogNoteTypes = () => getAllNoteTypes().filter((type) => type.catalogPack === 'bka-tus');
const catalogCloze = () => catalogNoteTypes().find((type) => type.kind === 'cloze')!;
const noteTypeRow = (id: number) => db.getFirstSync<{ name: string; data: string }>('SELECT name, data FROM note_types WHERE id = ?', id);
const markOlderPackageInstalled = () => db.runSync(
    'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', 'bka_tus_catalog_package_v1', 'onceki-paketin-hash-i',
);

function expectOwnNoteTypes({ learnerKeepsLogo = false } = {}): void {
    const types = catalogNoteTypes();
    expect(types.map((type) => type.name).sort()).toEqual(['TusAnkim Boşluk Doldurma', 'TusAnkim Temel (cevap yazmalı)']);
    expect(catalogCloze().fields.map((field) => field.name)).toEqual(['Text', 'Extra']);
    for (const type of types) {
        expect(noteTypeRow(type.id)?.name).toBe(type.name);
        expect(JSON.stringify(type)).not.toMatch(BRAND);
        expect(JSON.stringify(type)).not.toMatch(/<script|<a\b|<img/i);
    }
    // Only a note type of the learner's own can still refer to the retired logo.
    expect([...referencedMediaFilenames()].filter((name) => BRAND.test(name))).toEqual(learnerKeepsLogo ? ['_AnKingRound.png'] : []);
}

let db: SyncDb;

beforeAll(async () => {
    holder.SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
});

beforeEach(() => {
    Platform.OS = 'ios';
    holder.db = createAppDb(holder.SQL);
    holder.packageBytes = null;
    db = holder.db;
});

describe('the bundled package', () => {
    it('carries no third-party mark in its note types, its media list or its database file', async () => {
        const zip = await JSZip.loadAsync(readFileSync('assets/catalog/bka-tus-complete.apkg'));
        const media = Object.values(JSON.parse(await zip.file('media')!.async('text')) as Record<string, string>);
        expect(media).toHaveLength(48);
        expect(media.filter((name) => /anking/i.test(name))).toEqual([]);
        // Every media entry is listed and every listed entry is there; nothing else rides along.
        expect(Object.keys(zip.files).sort()).toEqual(
            ['collection.anki21', 'media', ...Object.keys(JSON.parse(await zip.file('media')!.async('text')))].sort(),
        );
        // Replaced rows would stay readable in the file's free pages: search the raw bytes.
        const collection = Buffer.from(await zip.file('collection.anki21')!.async('uint8array')).toString('latin1');
        expect(collection).not.toMatch(/anking|-26ee6/i);

        const database = new holder.SQL.Database(await zip.file('collection.anki21')!.async('uint8array'));
        const models = JSON.parse(database.exec('SELECT models FROM col')[0].values[0][0] as string);
        expect(JSON.stringify(models)).not.toMatch(BRAND);
        expect(Object.keys(models).map(Number).sort()).toEqual([CLOZE_ID, BASIC_ID]);
        expect(BKA_MANIFEST.noteTypes).toEqual([
            { id: CLOZE_ID, name: 'TusAnkim Boşluk Doldurma' },
            { id: BASIC_ID, name: 'TusAnkim Temel (cevap yazmalı)' },
        ]);
        const cloze = models[String(CLOZE_ID)];
        expect(cloze.tmpls[0].qfmt).toContain('{{cloze:Text}}');
        expect(cloze.tmpls[0].afmt).toMatch(/\{\{cloze:Text\}\}[\s\S]*\{\{#Extra\}\}[\s\S]*<hr[\s\S]*\{\{Extra\}\}[\s\S]*\{\{\/Extra\}\}/);
        expect(cloze.css).toMatch(/line-height:\s*[\d.]+;/);
        expect(cloze.css).toContain('.nightMode');
        // The basic type is named for what it does: it asks for a typed answer.
        expect(models[String(BASIC_ID)].tmpls[0].qfmt).toContain('{{type:');
        // Every cloze note holds exactly Text and Extra.
        const wide = database.exec(
            "SELECT COUNT(*) FROM notes WHERE mid = ? AND length(flds) - length(replace(flds, char(31), '')) != 1", [CLOZE_ID],
        )[0].values[0][0];
        expect(wide).toBe(0);
        database.close();
    });
});

describe('catalog note types in the collection', () => {
    it('installs the app’s own note types on a fresh collection', async () => {
        const result = await installBkaCatalog();
        expect(result.media).toBe(48);
        expectOwnNoteTypes();
        const rendered = getNote(db.getFirstSync<{ id: number }>('SELECT id FROM notes WHERE noteTypeId = ?', CLOZE_ID)!.id)!;
        expect(rendered.fields).toHaveLength(2);
    }, 120_000);

    it('brings an install of the earlier package over without losing progress, edits or text in the dropped fields', async () => {
        holder.packageBytes = await packageBeforeRebrand();
        await installBkaCatalog();
        expect(catalogCloze().name).toBe(LEGACY_CLOZE_NAME);
        expect(catalogCloze().fields).toHaveLength(10);

        const [studiedRow, editedRow, resourceRow, untouchedRow] = db.getAllSync<{ id: number; noteId: number }>(
            'SELECT MIN(id) AS id, noteId FROM anki_cards WHERE noteId IN (SELECT id FROM notes WHERE noteTypeId = ?) GROUP BY noteId ORDER BY noteId LIMIT 4',
            CLOZE_ID,
        );
        // Review progress on one card.
        saveAnkiCard({ ...getAnkiCard(studiedRow.id)!, type: 2, queue: 2, due: 40, ivl: 15, factor: 2350, reps: 5, lapses: 1 });
        // Text and Extra edited on one note.
        const edited = [...getNote(editedRow.noteId)!.fields];
        expect(edited).toHaveLength(10);
        edited[0] = `${edited[0]} {{c9::kendi boşluğum}}`;
        edited[1] = 'Kendi ek açıklamam';
        updateTusCardByCardId(editedRow.id, { question: edited[0], answer: edited[1], fieldValues: edited, tags: ['kendi-etiketim'] });
        const editedCards = getCardsForNote(editedRow.noteId);
        // Something typed into two of the resource fields of another note.
        const resource = [...getNote(resourceRow.noteId)!.fields];
        const extraBefore = resource[1];
        resource[4] = 'Patoloji ders notum';
        resource[9] = '<img src="kendi-semam.png">';
        updateTusCardByCardId(resourceRow.id, {
            question: resource[0], answer: resource[1], fieldValues: resource, tags: getNote(resourceRow.noteId)!.tags,
        });
        expect(getNote(resourceRow.noteId)?.fields).toEqual(resource);
        // A note of the learner's own on the catalog's cloze type, with a resource field filled.
        const ownFields = ['{{c1::Kendi}} kartım', 'Kendi ekim', '', '', '', '', 'Sayfa 212', '', '', ''];
        db.runSync(
            'INSERT INTO notes (id, noteTypeId, sfld, csum, tags, data, updated_at, usn, tombstone) VALUES (?, ?, ?, 0, ?, ?, 0, 5, 0)',
            5151, CLOZE_ID, 'Kendi kartım', '',
            JSON.stringify({ id: 5151, guid: 'kendi-notum', noteTypeId: CLOZE_ID, mod: 1, usn: 5, fields: ownFields, tags: [], sfld: 'Kendi kartım', csum: 0, flags: 0 }),
        );
        const untouchedBefore = getNote(untouchedRow.noteId)!;

        // The app is updated: the package it bundles is the current one.
        holder.packageBytes = null;
        markOlderPackageInstalled();
        const refreshed = await installBkaCatalog();

        expect(refreshed.installed).toBe(true);
        expect(refreshed.cards).toBe(BKA_CATALOG_EXPECTED.cards + (editedCards.length - 1));
        expectOwnNoteTypes();
        expect(getAllNoteTypes().filter((type) => BRAND.test(type.name))).toEqual([]);
        // Same ids as before: the installed notes were never orphaned.
        expect(catalogCloze().id).toBe(CLOZE_ID);

        expect(getAnkiCard(studiedRow.id)).toMatchObject({ type: 2, queue: 2, due: 40, ivl: 15, factor: 2350, reps: 5, lapses: 1 });
        expect(getNote(editedRow.noteId)).toMatchObject({
            fields: [edited[0], edited[1]], tags: ['kendi-etiketim'], catalogFieldsEdited: true,
        });
        expect(getCardsForNote(editedRow.noteId)).toEqual(editedCards);
        // What the learner typed into the dropped fields now follows Extra, in field order.
        expect(getNote(resourceRow.noteId)).toMatchObject({
            fields: [resource[0], [extraBefore, 'Patoloji ders notum', '<img src="kendi-semam.png">'].filter(Boolean).join('<br><br>')],
            catalogFieldsEdited: true,
        });
        expect(referencedMediaFilenames().has('kendi-semam.png')).toBe(true);
        expect(getNote(5151)).toMatchObject({
            noteTypeId: CLOZE_ID, guid: 'kendi-notum', fields: ['{{c1::Kendi}} kartım', 'Kendi ekim<br><br>Sayfa 212'], usn: -1,
        });
        expect(getNote(5151)?.catalogPack).toBeUndefined();
        // A note the learner never touched is the package's, two fields wide.
        expect(getNote(untouchedRow.noteId)).toMatchObject({
            guid: untouchedBefore.guid, fields: untouchedBefore.fields.slice(0, 2), sfld: untouchedBefore.sfld,
        });
        expect(db.getFirstSync<{ n: number }>(
            'SELECT COUNT(*) AS n FROM notes WHERE noteTypeId = ? AND json_array_length(json_extract(data, \'$.fields\')) != 2', CLOZE_ID,
        )?.n).toBe(0);

        // A second refresh has nothing left to move.
        const settled = getNote(resourceRow.noteId)!.fields;
        markOlderPackageInstalled();
        await installBkaCatalog();
        expect(getNote(resourceRow.noteId)?.fields).toEqual(settled);
        expect(getNote(5151)?.fields).toEqual(['{{c1::Kendi}} kartım', 'Kendi ekim<br><br>Sayfa 212']);
    }, 240_000);

    it('leaves a note type the learner imported under the same id, and its notes, exactly as they are', async () => {
        // The learner's own copy of the third-party note type, under the id the catalog's uses.
        const learnerType: NoteType = {
            id: CLOZE_ID, name: LEGACY_CLOZE_NAME, kind: 'cloze', sortFieldIdx: 0, mod: 1_700_000_000,
            fields: ['Text', 'Extra', ...LEGACY_FIELDS].map((name, ord) => ({ name, ord, sticky: false, rtl: false })),
            templates: [{ name: 'Cloze', ord: 0, qfmt: '{{cloze:Text}}', afmt: LEGACY_BACK }],
            css: LEGACY_CSS,
        };
        db.runSync(
            'INSERT INTO note_types (id, name, data, updated_at, usn, tombstone) VALUES (?, ?, ?, 0, -1, 0)',
            learnerType.id, learnerType.name, JSON.stringify(learnerType),
        );
        const learnerFields = ['{{c1::Kendi}} notum', '', '', '', 'Bölüm 3', '', 'Sayfa 212', '', '', ''];
        db.runSync(
            'INSERT INTO notes (id, noteTypeId, sfld, csum, tags, data, updated_at, usn, tombstone) VALUES (?, ?, ?, 0, ?, ?, 0, -1, 0)',
            6161, CLOZE_ID, 'Kendi notum', '',
            JSON.stringify({ id: 6161, guid: 'kendi-ithal-notum', noteTypeId: CLOZE_ID, fields: learnerFields, tags: [] }),
        );
        const typeBefore = noteTypeRow(CLOZE_ID);
        const noteBefore = db.getFirstSync('SELECT * FROM notes WHERE id = 6161');

        // First beside the earlier package, then across the update to the current one.
        holder.packageBytes = await packageBeforeRebrand();
        await installBkaCatalog();
        const relocated = catalogCloze();
        expect(relocated.id).not.toBe(CLOZE_ID);
        expect(relocated.name).toBe(LEGACY_CLOZE_NAME);

        holder.packageBytes = null;
        markOlderPackageInstalled();
        await installBkaCatalog();

        expect(noteTypeRow(CLOZE_ID)).toEqual(typeBefore);
        expect(db.getFirstSync('SELECT * FROM notes WHERE id = 6161')).toEqual(noteBefore);
        expect(getNoteType(CLOZE_ID)?.catalogPack).toBeUndefined();
        // The catalog's own type, where the first install put it, is the one that changed.
        expect(catalogCloze().id).toBe(relocated.id);
        // The learner's type still refers to its logo, so that file is still in use.
        expectOwnNoteTypes({ learnerKeepsLogo: true });
    }, 240_000);
});

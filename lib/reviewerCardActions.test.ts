// Bury, suspend, flag and the other card actions of the study screen: what they do to a card that
// is still being saved, and what the learner sees when a write fails.
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const h = vi.hoisted(() => ({ db: null as any, alert: vi.fn() }));
vi.mock('./db', () => ({ getDB: () => h.db, dbIndexAllCards() {}, dbUpsertFtsCard() {} }));
vi.mock('./confirm', () => ({ alert: h.alert, choose: vi.fn(async () => false) }));

import { useCardActions, type CardActions } from '../components/reviewer/useCardActions';
import { makeCard, seedBase, settings } from '../test/studyQueueFixtures';
import { getAnkiCard, saveAnkiCard } from './noteManager';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
let actions: CardActions;
let renderer: TestRenderer.ReactTestRenderer;
let undoStack: any[];
const isMutatingRef = { current: false };
const buildQueue = vi.fn();
const l = (turkish: string) => turkish;

function Harness() {
    actions = useCardActions({
        session: {
            currentCard: { cardId: 1010, noteId: 101, state: { suspended: false } }, targetDeckId: 7, isMutatingRef,
            setUndoStack: (update: (prev: any[]) => any[]) => { undoStack = update(undoStack); },
            setRedoStack: () => {}, setFilteredOptionsDeck: () => {},
        } as any,
        studyQueue: { buildQueue } as any,
        settings, markSchedulingStale: () => {}, invalidateCollection: () => {}, router: { push() {} } as any, l, t: (key: string) => key,
    } as any);
    return null;
}

beforeAll(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
});
beforeEach(() => {
    db = createAppDb(SQL); h.db = db; seedBase(db);
    undoStack = []; isMutatingRef.current = false; buildQueue.mockClear(); h.alert.mockClear();
    act(() => { renderer = TestRenderer.create(React.createElement(Harness)); });
});
afterEach(() => { act(() => renderer.unmount()); vi.restoreAllMocks(); db.close(); });

const cardActions: Array<[string, () => void]> = [
    ['bury', () => actions.handleBury()],
    ['bury note', () => actions.handleBuryNote()],
    ['suspend', () => actions.handleSuspend()],
    ['suspend note', () => actions.handleSuspendNote()],
    ['flag', () => actions.handleFlag(3)],
    ['set due date', () => actions.handleSetDueDate('3')],
    ['reset', () => actions.handleResetCard({ restorePosition: true, resetCounts: true })],
];

describe('card actions in the reviewer', () => {
    it.each(cardActions)('%s changes the card in front and can be undone', (_name, run) => {
        const before = getAnkiCard(1010);
        run();
        expect(getAnkiCard(1010)).not.toEqual(before);
        expect(undoStack).toHaveLength(1);
        expect(h.alert).not.toHaveBeenCalled();
    });

    it.each([...cardActions, ['delete', () => actions.handleDeleteNote()] as [string, () => void]])(
        '%s leaves the card alone while its answer is still being saved', (_name, run) => {
            const before = getAnkiCard(1010);
            isMutatingRef.current = true;
            run();
            expect(getAnkiCard(1010)).toEqual(before);
            expect(undoStack).toEqual([]);
            expect(buildQueue).not.toHaveBeenCalled();
        },
    );

    it.each(cardActions)('%s says so when it cannot be saved, and leaves nothing to undo', (_name, run) => {
        const before = getAnkiCard(1010);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const real = db.runSync;
        vi.spyOn(db, 'runSync').mockImplementation((sql, ...params) => {
            if (/anki_cards/.test(sql)) throw new Error('database or disk is full');
            real(sql, ...params);
        });
        expect(run).not.toThrow();
        expect(h.alert).toHaveBeenCalledTimes(1);
        expect(getAnkiCard(1010)).toEqual(before);
        expect(undoStack).toEqual([]);
        expect(buildQueue).not.toHaveBeenCalled();
    });

    it('buries every card of a note or none of them', () => {
        saveAnkiCard(makeCard(1011, 101, 7, { ord: 1 }));
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const real = db.runSync;
        let writes = 0;
        vi.spyOn(db, 'runSync').mockImplementation((sql, ...params) => {
            if (/anki_cards/.test(sql) && ++writes === 2) throw new Error('database or disk is full');
            real(sql, ...params);
        });
        actions.handleBuryNote();
        expect([1010, 1011].map((id) => getAnkiCard(id)?.queue)).toEqual([0, 0]);
    });
});

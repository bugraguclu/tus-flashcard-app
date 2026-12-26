// Random study sessions against the real schema and the real repository modules. Unit tests pin one
// behaviour each; this one walks long mixed histories (answers, undo, bury, suspend, reset, due
// dates, moves, filtered decks, days passing) and checks what must hold after every step.
// STUDY_FUZZ_SEEDS / STUDY_FUZZ_STEPS widen the run; a failure names its seed and history.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const holder = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => holder.db, dbIndexAllCards() {}, dbUpsertFtsCard() {}, dbDeleteFtsCards() {}, dbDeleteFtsCard() {} }));

import { deckConfig, makeCard, makeNote, noteType, seedBase, settings as baseSettings } from '../test/studyQueueFixtures';
import type { AppSettings, Grade } from './types';
import { setSelectedDueDate } from './browserSelection';
import {
    completeFilteredCard, createFilteredDeck, emptyFilteredDeck, flattenDeckTree, getAllDecks,
    rebuildFilteredDeck, restoreFilteredCard, saveDeckConfig,
} from './deckManager';
import { getDeckListSnapshot } from './deckListSnapshot';
import { checkDatabase, runDailyMaintenance, totalDefectCount } from './maintenance';
import { deleteNote, getAnkiCard, getCardsForNote, moveCardsToDeck, saveAnkiCard, saveNote, saveNoteType, setCardFlag } from './noteManager';
import { applyReviewerOpState, captureReviewerOpState } from './reviewerUndo';
import { answerUndoCheck, reviewerOpDbWriters } from './reviewerUndoSteps';
import {
    answerStudyCard, getStudyQueue, resetCardsToNew, setCardBuried, setCardSuspended, studyScopeSettings, undoAnswer,
} from './studyRepository';

const SEEDS = Number(process.env.STUDY_FUZZ_SEEDS || 5);
const STEPS = Number(process.env.STUDY_FUZZ_STEPS || 60);
const FIRST_SEED = Number(process.env.STUDY_FUZZ_FIRST || 1);

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
afterEach(() => { vi.useRealTimers(); holder.db?.close(); });

function rng(seed: number) {
    let state = seed >>> 0;
    const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return { next, int: (max: number) => Math.floor(next() * max), pick: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)] };
}

/** Rows as the learner sees them: change stamps for sync are not state. */
function state(db: SyncDb) {
    const strip = (json: string | null) => {
        if (!json) return json;
        const value = JSON.parse(json);
        delete value.mod; delete value.usn;
        if (typeof value.ankiData === 'string') value.ankiData = value.ankiData ? JSON.parse(value.ankiData) : {};
        if (value.ankiData === undefined) value.ankiData = {};
        return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
    };
    const rows = (sql: string) => db.getAllSync<any>(sql).map((row) => {
        const { updated_at: _u, usn: _n, data, ...rest } = row;
        return data === undefined ? rest : { ...rest, data: strip(data) };
    });
    return {
        cards: rows('SELECT * FROM anki_cards ORDER BY id'),
        notes: rows('SELECT * FROM notes ORDER BY id'),
        revlog: rows('SELECT * FROM revlog ORDER BY id'),
        decks: rows('SELECT * FROM decks ORDER BY id'),
    };
}

function run(seed: number) {
    const random = rng(seed);
    const db = createAppDb(SQL);
    holder.db = db;
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 3, 9, 30).getTime() + seed * 400 * 86_400_000 + random.int(86_400_000) }); // ids only grow, so a later seed starts later

    seedBase(db);
    const bury = random.next() < 0.5;
    saveDeckConfig({
        ...deckConfig,
        maxReviewsPerDay: random.pick([3, 10, 200]),
        learningSteps: random.pick([[1, 10], [], [10], [1, 1440], [1, 600, 2880]]),
        relearningSteps: random.pick([[10], [], [10, 1440]]),
        leechThreshold: random.pick([2, 8]),
        leechAction: random.pick(['suspend', 'tag'] as const),
        buryNewSiblings: bury, buryReviewSiblings: bury, buryInterdayLearningSiblings: bury,
    });
    const two = { ...noteType, id: 5, name: 'İki yönlü', templates: [
        { name: 'Card 1', ord: 0, qfmt: '{{Soru}}', afmt: '{{Cevap}}' },
        { name: 'Card 2', ord: 1, qfmt: '{{Cevap}}', afmt: '{{Soru}}' },
    ] };
    saveNoteType(two);
    const settings: AppSettings = {
        ...baseSettings,
        dayRolloverHour: 4,
        learnAheadMinutes: random.pick([0, 20]),
        queueOrder: random.pick(['mix', 'before', 'after'] as const),
        limitsStartFromTop: random.next() < 0.3,
        fsrsEnabled: random.next() < 0.5,
    };
    db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', 'tus_settings', JSON.stringify(settings));
    for (let index = 0; index < 14; index++) {
        const noteId = 2_000 + index;
        saveNote({ ...makeNote(noteId, index % 3 ? [] : ['zor'], [`Ön ${index}`, `Arka ${index}`, '']), noteTypeId: 5 });
        const deckId = random.pick([1, 2, 7]);
        for (const ord of [0, 1]) saveAnkiCard(makeCard(noteId * 10 + ord, noteId, deckId, { ord }));
    }

    type Step = { label: string; before: ReturnType<typeof state>; undo: () => void; ok: () => boolean };
    let stack: Step[] = [];
    const log: string[] = [];
    const fail = (message: string): never => { throw new Error(`seed ${seed}, step ${log.length}: ${message}\n${log.slice(-14).join('\n')}`); };
    const allCards = () => db.getAllSync<{ id: number }>('SELECT id FROM anki_cards').map((row) => row.id);
    const op = (label: string, cardIds: number[], mutate: () => any) => {
        const before = state(db);
        const beforeOp = captureReviewerOpState(cardIds, []);
        const written = mutate() ?? [];
        const afterOp = captureReviewerOpState(cardIds, [], Array.isArray(written) ? written : []);
        stack.push({ label, before, ok: () => true, undo: () => { applyReviewerOpState(beforeOp, afterOp, reviewerOpDbWriters()); } });
    };

    const queueOf = (deck: string | null) => getStudyQueue({ settings: studyScopeSettings(settings, deck), selectedDeckName: deck });

    const check = () => {
        const defects = checkDatabase();
        if (totalDefectCount(defects) > 0) fail(`database check: ${JSON.stringify(defects)}`);
        const snapshot = getDeckListSnapshot(settings);
        for (const node of flattenDeckTree(snapshot.tree, true)) {
            const queue = queueOf(node.deck.name);
            const ids = queue.cards.map((card) => card.cardId);
            if (new Set(ids).size !== ids.length) fail(`${node.deck.name}: a card is queued twice`);
            for (const id of ids) {
                const card = getAnkiCard(id);
                if (!card) { fail(`${id} queued but gone`); return; }
                if (card.queue < 0) fail(`${id} queued while suspended or buried (queue ${card.queue})`);
                // Under FSRS, Set Due Date leaves a card without an answer at interval 0, as Anki does.
                if (card.type === 2 && !(card.ivl >= (settings.fsrsEnabled ? 0 : 1))) fail(`${id} is a review card with interval ${card.ivl}`);
            }
            const listed = { new: node.newCount, learn: node.learnCount, review: node.reviewCount };
            const dealt = { new: queue.stats.newCount, learn: queue.stats.learningCount, review: queue.stats.reviewCount };
            const buried = bury; // sibling burying hides cards at build time; the list counts them as Anki's does
            if (!buried && JSON.stringify(listed) !== JSON.stringify(dealt)) {
                fail(`${node.deck.name}: list ${JSON.stringify(listed)} but queue ${JSON.stringify(dealt)}`);
            }
            const total = dealt.new + dealt.learn + dealt.review;
            if ((total === 0) !== (ids.length === 0)) fail(`${node.deck.name}: counts ${JSON.stringify(dealt)} with ${ids.length} cards queued`);
        }
    };

    for (let step = 0; step < STEPS; step++) {
        vi.setSystemTime(Date.now() + 1_000 + random.int(40_000));
        const roll = random.next();
        const deck = random.pick([null, ...getAllDecks().map((row) => row.name)]);
        const any = random.pick(allCards());
        if (roll < 0.5) {
            const queue = queueOf(deck);
            const card = queue.cards[0];
            if (!card) { log.push(`nothing to answer in ${deck}`); continue; }
            const filtered = deck ? getAllDecks().find((row) => row.name === deck && row.isFiltered) : undefined;
            const grade = random.pick([1, 1, 2, 3, 3, 3, 4]) as Grade;
            const before = state(db);
            const result = answerStudyCard(card.cardId, grade, settings, 5_000, {
                filtered: Boolean(filtered),
                inTransaction: (outcome) => { if (filtered && !outcome.isLearning) completeFilteredCard(filtered.id, card.cardId); },
            });
            log.push(`answer ${card.cardId} with ${grade} in ${deck}`);
            const answered = getAnkiCard(card.cardId)!;
            stack.push({
                label: `answer ${card.cardId}`, before,
                ok: () => answerUndoCheck(card.cardId, answered) === 'ok',
                undo: () => {
                    undoAnswer(result.previousAnkiCard, result.reviewLogId, result.sideEffects);
                    if (filtered) restoreFilteredCard(filtered.id, card.cardId);
                },
            });
        } else if (roll < 0.68) {
            const last = stack.pop();
            if (!last) continue;
            log.push(`undo ${last.label}`);
            if (!last.ok()) fail(`undo of "${last.label}" refused right after it`);
            last.undo();
            expect(state(db), `seed ${seed}: undo of "${last.label}"\n${log.slice(-10).join('\n')}`).toEqual(last.before);
        } else if (roll < 0.72) { log.push(`bury ${any}`); op(`bury ${any}`, [any], () => { setCardBuried(any, true, 4); });
        } else if (roll < 0.75) { log.push(`suspend ${any}`); op(`suspend ${any}`, [any], () => { setCardSuspended(any, true, 4); });
        } else if (roll < 0.79) { log.push(`unsuspend ${any}`); op(`unsuspend ${any}`, [any], () => { setCardSuspended(any, false, 4); });
        } else if (roll < 0.82) { log.push(`reset ${any}`); op(`reset ${any}`, [any], () => resetCardsToNew([any], { restorePosition: random.next() < 0.5, resetCounts: random.next() < 0.5 } as any, 'reviewer'));
        } else if (roll < 0.86) { const days = random.int(9); log.push(`due ${any} in ${days}`); op(`due ${any}`, [any], () => setSelectedDueDate([any], { minDays: days, maxDays: days, forceInterval: random.next() < 0.3 }, settings));
        } else if (roll < 0.88) { log.push(`flag ${any}`); op(`flag ${any}`, [any], () => { setCardFlag(any, random.int(8) as any); });
        } else if (roll < 0.90) {
            const siblings = getCardsForNote(getAnkiCard(any)!.noteId).map((card) => card.id);
            log.push(`bury note of ${any}`);
            op(`bury note of ${any}`, siblings, () => { siblings.forEach((id) => setCardBuried(id, true, 4)); });
        } else {
            // What the reviewer cannot step back through starts a new history.
            stack = [];
            const kind = random.int(7);
            if (kind === 0) { const to = random.pick([1, 2, 7]); log.push(`move ${any} to ${to}`); moveCardsToDeck([any], to); }
            else if (kind === 1 && allCards().length > 12) { log.push(`delete note of ${any}`); const before = state(db); const undo = deleteNote(getAnkiCard(any)!.noteId); if (random.next() < 0.5) { undo.undo(); expect(state(db)).toEqual(before); } }
            else if (kind === 2) {
                const existing = getAllDecks().find((row) => row.isFiltered);
                if (!existing) { log.push('create filtered deck'); createFilteredDeck('Filtreli', random.pick(['is:due', 'deck:Python', 'is:new', 'tag:zor', 'rated:3']), 10); }
                else if (random.next() < 0.5) { log.push('rebuild filtered deck'); rebuildFilteredDeck(existing.id); }
                else { log.push('empty filtered deck'); emptyFilteredDeck(existing.id); }
            } else {
                const days = random.pick([0.3, 1, 1, 2, 5]);
                log.push(`${days} days pass`);
                vi.setSystemTime(Date.now() + days * 86_400_000);
                runDailyMaintenance();
            }
        }
        if (step % 2 === 0 || step === STEPS - 1) check();
    }
}

describe('random study histories', () => {
    for (let seed = FIRST_SEED; seed < FIRST_SEED + SEEDS; seed++) {
        it(`seed ${seed} keeps the counts, the queue and the undo history consistent`, () => run(seed), 60_000);
    }
});

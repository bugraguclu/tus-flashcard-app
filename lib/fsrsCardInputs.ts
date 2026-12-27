/**
 * What FSRS needs from a card beyond its own row, fetched the way Anki fetches it before it
 * schedules one (`card_state_updater` in `rslib/src/scheduler/answering/mod.rs`):
 *
 *  - when the card was last reviewed: the `lrt` it carries, or else the newest answer in its
 *    review log that counts (a rating, and not a cramming entry), or else never;
 *  - its memory state, when it has been answered before but carries none — a card imported from
 *    an SM-2 collection or moved into an FSRS preset. Anki derives that state from the review log
 *    at the moment it is needed, and so does this.
 */

import { getDB } from './db';
import { nextRolloverMs } from './ankiState';
import { memoryStateFromCardData, parseAnkiCardData } from './fsrsCardData';
import { fsrsMemoryStateForCard, fsrsReviewHistory, type FsrsRevlogEntry } from './fsrsMemory';
import { fsrsParametersFor } from './fsrsScheduler';
import type { AnkiCard } from './models';
import type { AppSettings, CardState } from './types';

/** Cards read from the log in one query, well under SQLite's limit on bound values. */
const LOG_BATCH = 500;

/** Revlog rows for a set of cards, grouped by card and ordered oldest first. */
export function revlogByCard(cardIds: number[]): Map<number, FsrsRevlogEntry[]> {
    const result = new Map<number, FsrsRevlogEntry[]>();
    for (let start = 0; start < cardIds.length; start += LOG_BATCH) {
        readRevlogBatch(cardIds.slice(start, start + LOG_BATCH), result);
    }
    return result;
}

function readRevlogBatch(cardIds: number[], result: Map<number, FsrsRevlogEntry[]>): void {
    const rows = getDB().getAllSync<{ id: number; cardId: number; ease: number; ivl: number; lastIvl: number; factor: number; type: number }>(
        `SELECT id, cardId, ease, ivl, lastIvl, factor, type
         FROM revlog
         WHERE cardId IN (${cardIds.map(() => '?').join(', ')})
         ORDER BY cardId, id`,
        ...cardIds,
    );

    for (const row of rows) {
        const entries = result.get(row.cardId) ?? [];
        entries.push({
            id: row.id,
            ease: row.ease,
            ivl: row.ivl,
            lastIvl: row.lastIvl,
            factor: row.factor,
            type: row.type,
        });
        result.set(row.cardId, entries);
    }
}

/** The review logs of a queue's cards, read ahead; `undefined` for a card that was not read. */
export type ReviewLogs = (cardId: number) => FsrsRevlogEntry[] | undefined;

/**
 * Reads the log once for all the cards whose FSRS inputs come from it, instead of once or twice for
 * each. A card that carries both its last review time and its memory state needs no log.
 */
export function readReviewLogs(cards: { card: AnkiCard; settings: AppSettings }[]): ReviewLogs {
    const ids = cards.filter(({ card, settings }) => {
        if (!settings.fsrsEnabled) return false;
        const data = parseAnkiCardData(card.ankiData);
        return !data.lastReviewTimeSecs || (card.type !== 0 && !memoryStateFromCardData(data));
    }).map(({ card }) => card.id);
    if (ids.length === 0) return () => undefined;
    const logs = revlogByCard(ids);
    const read = new Set(ids);
    return (cardId) => (read.has(cardId) ? logs.get(cardId) ?? [] : undefined);
}

/**
 * The time of the card's last review in epoch ms, or 0. Anki's `time_of_last_review` works in
 * whole seconds, so the log's millisecond id is truncated the same way.
 */
export function fsrsLastReviewTimeMs(card: Pick<AnkiCard, 'id' | 'ankiData'>, log?: FsrsRevlogEntry[]): number {
    const recorded = parseAnkiCardData(card.ankiData).lastReviewTimeSecs;
    if (recorded !== undefined && recorded > 0) return Math.floor(recorded) * 1000;
    if (log) {
        for (let i = log.length - 1; i >= 0; i -= 1) {
            const { id, ease, type, factor } = log[i];
            if (ease >= 1 && ease <= 4 && (type !== 3 || factor !== 0)) return Math.floor(id / 1000) * 1000;
        }
        return 0;
    }
    const row = getDB().getFirstSync<{ id: number }>(
        `SELECT id FROM revlog
         WHERE cardId = ? AND ease BETWEEN 1 AND 4 AND (type != 3 OR factor != 0)
         ORDER BY id DESC LIMIT 1`,
        card.id,
    );
    return row ? Math.floor(row.id / 1000) * 1000 : 0;
}

/**
 * The card state FSRS schedules from: the stored state as decoded, with the last review time and
 * (when missing) the memory state filled in from the review log. Unchanged when FSRS is off.
 * `log` is the card's log when a whole queue's was read ahead (`readReviewLogs`).
 */
export function withFsrsInputs(cs: CardState, card: AnkiCard, settings: AppSettings, nowMs: number, log?: FsrsRevlogEntry[]): CardState {
    if (!settings.fsrsEnabled) return cs;
    const lastReviewedAtMs = fsrsLastReviewTimeMs(card, log);
    if (card.type === 0 || memoryStateFromCardData(parseAnkiCardData(card.ankiData))) {
        return { ...cs, lastReviewedAtMs };
    }

    const history = fsrsReviewHistory(
        log ?? revlogByCard([card.id]).get(card.id) ?? [],
        nextRolloverMs(nowMs, settings.dayRolloverHour),
        settings.ignoreRevlogsBeforeMs ?? 0,
    );
    const memoryState = fsrsMemoryStateForCard(
        fsrsParametersFor(settings),
        history,
        { interval: card.ivl || 0, easeFactor: (card.factor || 0) / 1000, isNew: false },
        settings.historicalRetention,
    );
    return { ...cs, lastReviewedAtMs, memoryState };
}

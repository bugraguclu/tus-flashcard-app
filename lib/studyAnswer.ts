import { getDB } from './db';
import type { CardState, AppSettings, Grade, StudyCard } from './types';
import type { AnkiCard, DeckConfig } from './models';
import { uniqueId } from './models';
import {
    ankiCardToCardState,
    cardStateToAnkiCard,
    localDayNumber,
    nextRolloverMs,
    restoreQueueFromType,
} from './ankiState';
import { ankiCardSeed } from './ankiRandom';
import { memoryStateFromCardData, parseAnkiCardData, updateAnkiCardData } from './fsrsCardData';
import { previewDelaySecondsForGrade } from './filteredDeckOptions';
import { recordedDecayFor } from './fsrsScheduler';
import { withFsrsInputs } from './fsrsCardInputs';
import { loadBalancerForCard, recordLoadBalancedAnswer } from './loadBalancerSession';
import { addDaysLocalYMD, schedulerForSettings, todayLocalYMD, withClassicReviewContext } from './scheduler';
import { learningDelayAsDays, learningIntervalWithFuzz, learningStepSecs } from './schedulingIntervals';
import {
    buryCard,
    getAnkiCard,
    getCardsForNote,
    getNote,
    getNoteType,
    handleLeech,
    isLeech,
    saveAnkiCard,
    saveNote,
} from './noteManager';
import { getDeckConfigForDeck } from './deckManager';
import { deleteReviewById, logReview, revlogFactorForAnswer, INTERDAY_REVIEW_USAGE_PREFIX } from './reviewLogger';
import { makeStudyCard, resolveSettingsForDeck } from './studyCardRows';

/**
 * Answering and undoing a card, and the per-card actions beside it: suspend, bury, and the card
 * state the reviewer shows. Resetting a card to new lives in resetCards.
 */

/** A sibling the bury policy pulled out of today's queue, with the queue it came from. */
export interface BuriedSiblingSnapshot {
    cardId: number;
    queue: AnkiCard['queue'];
}

/**
 * Everything an answer changed outside the answered card and its review-log row.
 *
 * Anki treats answering as a single undoable operation ("Undo Answer Card") that also takes back
 * the sibling burying and the leech action, so these captures travel with the card snapshot and
 * are reverted in the same transaction.
 */
export interface AnswerSideEffects {
    buriedSiblings: BuriedSiblingSnapshot[];
    /** Set only when this answer appended the tag; a note tagged by an earlier lapse keeps it. */
    leechTaggedNoteId?: number;
}

export interface ReviewResult {
    updatedCard: StudyCard;
    previousAnkiCard: AnkiCard;
    wasNewCard: boolean;
    reviewLogId: number;
    sideEffects: AnswerSideEffects;
    /** This answer made the card a leech: the lapse reached the deck's leech threshold. */
    leeched: boolean;
    /** The leech action suspended the card, so it has left today's study. */
    suspended: boolean;
    /**
     * Preview answers only: when the card is shown again (epoch ms, with Anki's learning-step
     * fuzz), or null when the answer finished its preview.
     */
    previewDueMs?: number | null;
}

/** The preview delays of the filtered deck a card is answered in (Anki's `preview_*_secs`). */
export interface PreviewAnswerOptions {
    delays: number[] | undefined;
}

/** How the answer ended, for bookkeeping that must commit together with it. */
export interface AnswerOutcome {
    /** The card is still in (re)learning after this answer. */
    isLearning: boolean;
    /** A preview answer: when the card comes back, or null when it finished its preview. */
    previewDueMs: number | null;
}

export interface AnswerOptions {
    preview?: PreviewAnswerOptions;
    filtered?: boolean;
    /**
     * Runs inside the answer's own transaction, right before it commits. A filtered deck's
     * session bookkeeping (a finished card, a preview delay) goes here so that an answer can never
     * be saved without it — a crash in between used to deal the finished card again.
     */
    inTransaction?: (outcome: AnswerOutcome) => void;
}

/** Bury the answered card's siblings per deck config, reporting the queue each one came from. */
function applySiblingBuryPolicy(answeredCard: AnkiCard, config: DeckConfig): BuriedSiblingSnapshot[] {
    const siblings = getCardsForNote(answeredCard.noteId);
    const buried: BuriedSiblingSnapshot[] = [];

    const bury = (sibling: AnkiCard) => {
        buryCard(sibling.id, true);
        buried.push({ cardId: sibling.id, queue: sibling.queue });
    };

    const priority = (queue: number) => queue === 1 ? 0 : queue === 3 ? 1 : queue === 2 ? 2 : 3;
    const answeredQueue = answeredCard.queue < 0 ? restoreQueueFromType(answeredCard) : answeredCard.queue;
    for (const sibling of siblings) {
        if (sibling.id === answeredCard.id || sibling.queue < 0 || priority(sibling.queue) < priority(answeredQueue)) {
            continue;
        }

        if (sibling.queue === 0 && config.buryNewSiblings) {
            bury(sibling);
            continue;
        }

        if (sibling.queue === 2 && config.buryReviewSiblings) {
            bury(sibling);
            continue;
        }

        // Anki bury-interday-learning applies to day-learning queue (3), not intraday queue (1).
        if (sibling.queue === 3 && config.buryInterdayLearningSiblings) {
            bury(sibling);
        }
    }

    return buried;
}

/** Tag `handleLeech` appends to a note. Mirrors the literal in noteManager's leech handler. */
const LEECH_TAG = 'leech';

/** Anki compares tags without regard to case, so "Leech" from another client is the same tag. */
function hasLeechTag(tags: readonly string[]): boolean {
    return tags.some((tag) => tag.toLowerCase() === LEECH_TAG);
}

/**
 * Take back the burying `applySiblingBuryPolicy` performed.
 *
 * A sibling is only restored while it still carries the scheduler bury (-2) this answer gave it;
 * anything that moved it on since (a manual bury, a suspend, the rollover unbury) is newer than
 * the answer being undone and must survive. The `mod`/`usn` stamp follows every other write in
 * this file: reverting is still a local change, so the row stays marked for the next sync.
 */
function restoreBuriedSiblings(buriedSiblings: BuriedSiblingSnapshot[]): void {
    const nowSec = Math.floor(Date.now() / 1000);

    for (const buried of buriedSiblings) {
        const sibling = getAnkiCard(buried.cardId);
        if (!sibling || sibling.queue !== -2) continue;
        saveAnkiCard({ ...sibling, queue: buried.queue, mod: nowSec, usn: -1 });
    }
}

/**
 * Remove the `leech` tag this answer added. The caller records the note id only when the tag was
 * absent beforehand, so a note tagged by an earlier lapse keeps it. Other tag edits made since
 * (a mark, a manual tag) are preserved because the note is re-read rather than overwritten.
 */
function removeAddedLeechTag(noteId: number): void {
    const note = getNote(noteId);
    if (!note || !note.tags.includes(LEECH_TAG)) return;

    saveNote({
        ...note,
        tags: note.tags.filter((tag) => tag !== LEECH_TAG),
        mod: Math.floor(Date.now() / 1000),
        usn: -1,
    });
}

/**
 * Reverse one answer completely: the card row, its review-log entry, and every row the answer
 * touched on the side (buried siblings, an added leech tag). Anki's "Undo Answer Card" is a
 * single operation, so all of it commits or none of it does.
 */
export function undoAnswer(snapshot: AnkiCard, reviewLogId: number, sideEffects?: AnswerSideEffects): void {
    const current = getAnkiCard(snapshot.id);
    if (!current || current.noteId !== snapshot.noteId) return;
    const restored = { ...current };
    // Answer undo owns scheduling, never the note, deck, flag or template ordinal.
    for (const key of ['type', 'queue', 'due', 'ivl', 'factor', 'reps', 'lapses', 'left', 'lastReview'] as const) {
        Object.assign(restored, { [key]: snapshot[key] });
    }
    if (snapshot.odid) {
        const filteredStillExists = getDB().getFirstSync<{ id: number }>('SELECT id FROM decks WHERE id = ?', snapshot.deckId);
        if (filteredStillExists && (current.deckId === snapshot.deckId || current.deckId === snapshot.odid)) {
            restored.deckId = snapshot.deckId;
            restored.odid = snapshot.odid;
            restored.odue = snapshot.odue;
        } else {
            restored.due = snapshot.odue;
            restored.queue = snapshot.queue < 0 ? snapshot.queue : restoreQueueFromType({ ...snapshot, due: snapshot.odue });
        }
    }
    const oldData = parseAnkiCardData(snapshot.ankiData);
    restored.ankiData = updateAnkiCardData(current.ankiData, {
        stability: oldData.stability ?? null, difficulty: oldData.difficulty ?? null,
        desiredRetention: oldData.desiredRetention ?? null, decay: oldData.decay ?? null,
        lastReviewTimeSecs: oldData.lastReviewTimeSecs ?? null,
        originalPosition: oldData.originalPosition ?? null,
    });
    const db = getDB();
    db.execSync('BEGIN TRANSACTION;');

    try {
        // Restoring the snapshot already un-suspends a card the leech action suspended, because
        // the snapshot carries the queue the card had before this answer.
        saveAnkiCard(restored, { replaceData: true });
        deleteReviewById(reviewLogId);
        restoreBuriedSiblings(sideEffects?.buriedSiblings ?? []);
        if (sideEffects?.leechTaggedNoteId !== undefined) {
            removeAddedLeechTag(sideEffects.leechTaggedNoteId);
        }
        db.execSync('COMMIT;');
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
}

/**
 * The revlog row Anki writes for an answer (`RevlogEntryPartial`), apart from the rating and time:
 *  - `type` is the card's state before the answer — learning (new cards included), review, or
 *    relearning; a review answered before its due day, which only a filtered deck allows, is
 *    logged as a filtered review;
 *  - `ivl` is where the answer sent the card: days, or seconds as a negative number for a step
 *    that stays within today;
 *  - `lastIvl` is the same measure of the state the card came from;
 *  - `factor` holds the shifted FSRS difficulty under FSRS, and otherwise the ease factor, which
 *    is 0 while a card is still learning.
 */
function answerRevlogFields(
    before: AnkiCard,
    beforeState: CardState,
    after: AnkiCard,
    afterState: CardState,
    settings: AppSettings,
    today: number,
    secsUntilRollover: number,
    ivl: number,
    filtered: boolean,
): { type: 0 | 1 | 2 | 3; ivl: number; lastIvl: number; factor: number } {
    let type: 0 | 1 | 2 | 3 = 0;
    if (before.type === 3) type = 2;
    // Early means days late below 0, which a card stored at interval 0 never is.
    else if (before.type === 2) type = filtered && before.ivl > 0 && (before.odid ? before.odue : before.due) > today ? 3 : 1;

    let lastIvl = 0;
    if (before.type === 2) {
        lastIvl = before.ivl;
    } else if (before.type === 1 || before.type === 3) {
        const relearning = before.type === 3;
        const steps = relearning ? settings.lapseSteps : settings.learningSteps;
        const index = relearning ? beforeState.relearningStep : beforeState.learningStep;
        const secs = steps.length > 0 ? learningStepSecs(steps[Math.max(0, Math.min(steps.length - 1, index))]) : 0;
        lastIvl = learningDelayAsDays(secs, secsUntilRollover) ?? -secs;
    }

    const factor = settings.fsrsEnabled
        ? revlogFactorForAnswer(afterState.memoryState, after.factor)
        : (after.type === 1 ? 0 : after.factor);
    return { type, ivl, lastIvl, factor };
}

export function answerStudyCard(
    cardId: number,
    grade: Grade,
    settings: AppSettings,
    answerTimeMs: number,
    options: AnswerOptions = {},
): ReviewResult {
    const nowMs = Date.now();

    const currentAnkiCard = getAnkiCard(cardId);
    if (!currentAnkiCard) {
        throw new Error(`Card not found: ${cardId}`);
    }

    const note = getNote(currentAnkiCard.noteId);
    if (!note) {
        throw new Error(`Note not found for card: ${cardId}`);
    }

    const cardSettings = resolveSettingsForDeck(currentAnkiCard.odid || currentAnkiCard.deckId, settings);
    const rolloverHour = cardSettings.dayRolloverHour;
    const currentState = withFsrsInputs(
        ankiCardToCardState(currentAnkiCard, cardSettings, nowMs),
        currentAnkiCard,
        cardSettings,
        nowMs,
    );
    const noteType = getNoteType(note.noteTypeId);
    const deckConfig = getDeckConfigForDeck(currentAnkiCard.odid || currentAnkiCard.deckId);

    if (options.preview) {
        return answerInPreview(currentAnkiCard, currentState, grade, cardSettings, deckConfig, answerTimeMs, options.preview, nowMs, () => (
            makeStudyCard(getAnkiCard(currentAnkiCard.id) ?? currentAnkiCard, note, noteType, cardSettings, nowMs, true)
        ), options.inTransaction);
    }

    const scheduler = schedulerForSettings(cardSettings);
    const balancer = loadBalancerForCard(currentAnkiCard, rolloverHour, nowMs);
    const scheduleResult = scheduler.schedule(withClassicReviewContext(currentState, Boolean(options.filtered || currentAnkiCard.odid)), grade, cardSettings, nowMs, { balancer });

    const nowSecs = Math.floor(nowMs / 1000);
    const today = localDayNumber(nowMs, rolloverHour);
    const secsUntilRollover = Math.floor(nextRolloverMs(nowMs, rolloverHour) / 1000) - nowSecs;
    // A (re)learning delay that reaches past the next rollover counts in days (Anki's
    // `maybe_as_days`); a shorter one is pushed back by Anki's learning-step fuzz.
    const learningSecs = scheduleResult.isLearning ? Math.round((scheduleResult.minutesUntilDue ?? 0) * 60) : 0;
    const learningDays = scheduleResult.isLearning ? learningDelayAsDays(learningSecs, secsUntilRollover) : null;
    const learningDueMs = scheduleResult.isLearning && learningDays === null
        ? (nowSecs + learningIntervalWithFuzz(ankiCardSeed(currentAnkiCard.id, currentAnkiCard.reps), learningSecs)) * 1000
        : 0;

    const baseDue = scheduleResult.isLearning
        ? {
            status: 'learning' as const,
            dueDate: learningDays === null
                ? todayLocalYMD(new Date(nowMs), rolloverHour)
                : addDaysLocalYMD(learningDays, new Date(nowMs), rolloverHour),
            dueTime: learningDueMs,
        }
        : {
            status: 'review' as const,
            dueDate: addDaysLocalYMD(scheduleResult.interval, new Date(nowMs), rolloverHour),
            dueTime: 0,
        };

    const nextState: CardState = {
        ...currentState,
        ...scheduleResult.stateUpdates,
        suspended: false,
        buried: false,
        // Anki counts every answer, learning steps included.
        repetition: (currentState.repetition || 0) + 1,
        // With FSRS off, an answer leaves no memory state or desired retention behind, as in Anki.
        ...(cardSettings.fsrsEnabled ? null : { memoryState: null, desiredRetention: null }),
        cardId: currentAnkiCard.id,
        ...baseDue,
    };

    const converted = cardStateToAnkiCard(currentAnkiCard, nextState, cardSettings, nowMs);
    if (currentAnkiCard.odid) {
        if (scheduleResult.isLearning) converted.odue = converted.due;
        else {
            converted.deckId = currentAnkiCard.odid;
            converted.odid = 0;
            converted.odue = 0;
        }
    }

    // The card and the log row carry the moment of the answer. Read apart, an answer that crossed
    // into the next second left the two a second apart, and Check Database reported a healthy card.
    const answerLogId = uniqueId(nowMs);
    const updatedAnkiCard: AnkiCard = {
        ...converted,
        // Anki records the answer time on the card itself (`lrt`), which FSRS reads back, and
        // remembers where a new card sat in the new queue (`pos`) so "Forget" can put it back.
        ankiData: updateAnkiCardData(converted.ankiData, {
            lastReviewTimeSecs: nowSecs,
            ...(currentAnkiCard.type === 0 ? { originalPosition: Math.max(0, currentAnkiCard.due) } : null),
        }),
        // An intraday step stays intraday even when its fuzz carries it past the rollover.
        ...(scheduleResult.isLearning && learningDays === null ? { queue: 1 as const, due: learningDueMs } : null),
    };

    const revlogFields = answerRevlogFields(
        currentAnkiCard,
        currentState,
        updatedAnkiCard,
        nextState,
        cardSettings,
        today,
        secsUntilRollover,
        scheduleResult.isLearning ? (learningDays ?? -learningSecs) : updatedAnkiCard.ivl,
        Boolean(options.filtered || currentAnkiCard.odid),
    );

    const db = getDB();
    let reviewLogId = 0;
    // Rows this answer changes besides the card and its revlog entry. Filled inside the
    // transaction so an undo can put every one of them back exactly.
    const sideEffects: AnswerSideEffects = { buriedSiblings: [] };
    let leeched = false;

    db.execSync('BEGIN TRANSACTION;');
    try {
        saveAnkiCard(updatedAnkiCard);

        const reviewLog = logReview(
            updatedAnkiCard,
            grade,
            revlogFields.ivl,
            revlogFields.lastIvl,
            revlogFields.factor,
            answerTimeMs,
            revlogFields.type,
            deckConfig.maxAnswerSecs,
            answerLogId,
        );
        reviewLogId = reviewLog.id;
        if (currentAnkiCard.queue === 3) {
            // The revlog kind cannot distinguish interday from intraday learning. Keep a
            // local counter marker without changing Anki's portable history columns.
            db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', `${INTERDAY_REVIEW_USAGE_PREFIX}${reviewLogId}`, '1');
        }

        sideEffects.buriedSiblings = applySiblingBuryPolicy(currentAnkiCard, deckConfig);

        // Anki evaluates leech only when the answer itself caused a lapse (rslib review.rs
        // `answer_again` sets `leeched`); checking on every answer would keep re-suspending an
        // unsuspended leech that still sits on a threshold multiple.
        if (updatedAnkiCard.lapses > currentAnkiCard.lapses && isLeech(updatedAnkiCard, deckConfig.leechThreshold)) {
            leeched = true;
            // `note` was read before any write in this transaction, so its tags are the
            // pre-answer set: record the note only when this answer is what adds the tag.
            const addsLeechTag = !hasLeechTag(note.tags);
            if (addsLeechTag || note.tags.includes(LEECH_TAG)) {
                handleLeech(updatedAnkiCard, deckConfig.leechAction);
            } else if (deckConfig.leechAction === 'suspend') {
                // Tagged "Leech" by another client: the same tag, so suspend without adding a
                // second, lower-case copy.
                const stored = getAnkiCard(updatedAnkiCard.id);
                if (stored) saveAnkiCard({ ...stored, queue: -1, mod: nowSecs, usn: -1 });
            }
            if (addsLeechTag) {
                sideEffects.leechTaggedNoteId = note.id;
            }
        }

        options.inTransaction?.({ isLearning: scheduleResult.isLearning, previewDueMs: null });
        db.execSync('COMMIT;');
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
    recordLoadBalancedAnswer(updatedAnkiCard, rolloverHour, nowMs);

    // As Anki's reviewer does, the stored card says whether the leech action suspended it.
    const suspended = leeched && getAnkiCard(updatedAnkiCard.id)?.queue === -1;
    const updatedStudyCard = makeStudyCard(
        updatedAnkiCard,
        note,
        noteType,
        cardSettings,
        nowMs,
        true,
        suspended ? { ...nextState, suspended: true } : nextState,
    );

    return {
        updatedCard: updatedStudyCard,
        previousAnkiCard: currentAnkiCard,
        wasNewCard: currentState.status === 'new',
        reviewLogId,
        sideEffects,
        leeched,
        suspended,
    };
}

/**
 * An answer in a filtered deck with rescheduling off (Anki's `apply_preview_state`). The card's
 * schedule is left alone: no repetition, no review time, no new memory state from the answer.
 * The answer is still logged as a filtered review with an ease of 0, which FSRS and the optimizer
 * skip as cramming. `ivl` is the preview delay and `lastIvl` the deck's Again delay, both as
 * negative seconds or, past the rollover, days. Siblings are buried as for any answer. Easy, or a
 * button whose delay is zero, finishes the preview; any other button brings the card back after
 * its delay plus Anki's learning-step fuzz. Under FSRS, Anki's card updater also stamps the
 * preset's decay on the card and derives a missing memory state, as it does for every answer.
 */
function answerInPreview(
    card: AnkiCard,
    state: CardState,
    grade: Grade,
    settings: AppSettings,
    deckConfig: DeckConfig,
    answerTimeMs: number,
    preview: PreviewAnswerOptions,
    nowMs: number,
    studyCard: () => StudyCard,
    inTransaction?: (outcome: AnswerOutcome) => void,
): ReviewResult {
    const nowSecs = Math.floor(nowMs / 1000);
    const secsUntilRollover = Math.floor(nextRolloverMs(nowMs, settings.dayRolloverHour) / 1000) - nowSecs;
    const asRevlogInterval = (secs: number) => learningDelayAsDays(secs, secsUntilRollover) ?? (secs === 0 ? 0 : -secs);
    const delay = previewDelaySecondsForGrade(preview.delays, grade);
    const previewDueMs = delay === 0
        ? null
        : (nowSecs + learningIntervalWithFuzz(ankiCardSeed(card.id, card.reps), delay)) * 1000;

    let updated = card;
    if (settings.fsrsEnabled) {
        const hasMemory = memoryStateFromCardData(parseAnkiCardData(card.ankiData)) !== null;
        const derived = !hasMemory && state.memoryState ? state.memoryState : null;
        updated = {
            ...card,
            ankiData: updateAnkiCardData(card.ankiData, {
                decay: recordedDecayFor(settings),
                ...(derived ? { stability: derived.stability, difficulty: derived.difficulty } : null),
            }),
            mod: nowSecs,
            usn: -1,
        };
    }

    const db = getDB();
    let reviewLogId = 0;
    const sideEffects: AnswerSideEffects = { buriedSiblings: [] };
    db.execSync('BEGIN TRANSACTION;');
    try {
        if (updated !== card) saveAnkiCard(updated);
        reviewLogId = logReview(
            updated,
            grade,
            asRevlogInterval(delay),
            asRevlogInterval(previewDelaySecondsForGrade(preview.delays, 1)),
            0,
            answerTimeMs,
            3,
            deckConfig.maxAnswerSecs,
        ).id;
        sideEffects.buriedSiblings = applySiblingBuryPolicy(card, deckConfig);
        inTransaction?.({ isLearning: false, previewDueMs });
        db.execSync('COMMIT;');
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }

    return {
        updatedCard: studyCard(),
        previousAnkiCard: card,
        wasNewCard: false,
        reviewLogId,
        sideEffects,
        // A preview answer schedules nothing, so it never lapses a card.
        leeched: false,
        suspended: false,
        previewDueMs,
    };
}

export function setCardSuspended(cardId: number, suspended: boolean, rolloverHour: number = 4): void {
    const card = getAnkiCard(cardId);
    if (!card) return;
    // Unsuspending also brings a buried card back: Anki's Unsuspend and Unbury are one backend
    // call (`restore_buried_and_suspended_cards`), so a browser selection that mixes the two is
    // restored as a whole. Probed with Anki 26.09.3 through scripts/anki-oracle.

    saveAnkiCard({
        ...card,
        queue: suspended ? -1 : restoreQueueFromType(card, rolloverHour),
        mod: Math.floor(Date.now() / 1000),
        usn: -1,
    });
}

export function setCardBuried(cardId: number, buried: boolean, rolloverHour: number = 4): void {
    const card = getAnkiCard(cardId);
    if (!card) return;

    // Anki refuses to bury a suspended card, because a bury expires at the next rollover and
    // would therefore quietly bring the card back — see the "do not bury suspended cards as
    // that would unsuspend them" branch of rslib's bury_or_suspend_cards. Unburying is the
    // mirror image: only a card that is actually buried goes back into its queue.
    if (buried ? card.queue === -1 : card.queue !== -2 && card.queue !== -3) return;

    saveAnkiCard({
        ...card,
        // Manual bury from the UI = user-buried (-3) in Anki.
        queue: buried ? -3 : restoreQueueFromType(card, rolloverHour),
        mod: Math.floor(Date.now() / 1000),
        usn: -1,
    });
}

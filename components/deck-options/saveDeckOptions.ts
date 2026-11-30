/**
 * What Save writes: the screen in one transaction, then the FSRS memory states that depend on it.
 * `app/deck-options.tsx` decides when to save and shows what happened.
 */
import { getDB } from '../../lib/db';
import {
    getDeck,
    saveDeckConfig,
    presetWithDefaults,
    assignDeckConfig,
    setDeckDescription,
    setDeckTodayLimits,
    setDeckLimitOverrides,
    setDeckDesiredRetention,
} from '../../lib/deckManager';
import { resolveReviewSortOrderForScheduler } from '../../lib/deckOptionsRules';
import { applyDeckOptionsToSubdecks } from '../../lib/deckSubdeckOptions';
import { withoutPreservedReviewOrder } from '../../lib/exportAnkiPackage';
import { parseFsrsCutoffDate, parseFsrsParameterText } from '../../lib/fsrs';
import {
    clearFsrsMemoryStates,
    decksNeedingMemoryRecompute,
    fsrsDeckInputsByDeck,
    rebuildFsrsMemoryStates,
} from '../../lib/fsrsMaintenance';
import type { Deck, DeckConfig } from '../../lib/models';
import { saveCollectionDeckOptions } from '../../lib/storage';
import type { AppSettings } from '../../lib/types';
import type { DeckOptionsForm, DeckOptionsValidation } from './deckOptionsDraft';
import type { usePresetStaging } from './usePresetStaging';

/** What each deck scheduled with, as `fsrsDeckInputsByDeck` reads it. */
export type FsrsInputsByDeck = ReturnType<typeof fsrsDeckInputsByDeck>;

/** The screen as Save finds it. */
export interface DeckOptionsSave {
    deck: Deck;
    configId: number;
    form: DeckOptionsForm;
    /** The form as `validateDeckOptionsDraft` read it; Save is only offered without errors. */
    validation: DeckOptionsValidation;
    /** Its learning steps, already checked to be readable. */
    learningSteps: number[];
    /** Its relearning steps, already checked to be readable. */
    relearningSteps: number[];
    settings: AppSettings;
    presetStaging: ReturnType<typeof usePresetStaging>;
    restoreDefaultsPending: boolean;
    optimizedAtMs: number | null;
    /** The latest "Ignore reviews before" date the collection allows: its today. */
    cutoffLatest: string;
    /** Save to All Subdecks: the subdecks take this preset and this deck's own limits. */
    includeSubdecks: boolean;
}

/**
 * Write the screen in one transaction: the presets staged on screen, the preset, the deck's own
 * limits, retention, today-only limits and description, the collection switches the screen owns
 * and, when asked, the subdecks. A failed write is rolled back and thrown again, so a save happens
 * whole or not at all. Returns what each deck scheduled with before, for `refreshFsrsMemory`.
 */
export function writeDeckOptions({
    deck, configId, form, validation, learningSteps, relearningSteps, settings, presetStaging,
    restoreDefaultsPending, optimizedAtMs, cutoffLatest, includeSubdecks,
}: DeckOptionsSave): FsrsInputsByDeck {
    let db: ReturnType<typeof getDB> | null = null;
    let transactionOpen = false;
    try {
        db = getDB();
        const stagedPreset = presetStaging.presetFor(configId);
        // Restore Defaults also resets the options the form does not show.
        const base = restoreDefaultsPending ? presetWithDefaults(stagedPreset) : stagedPreset;
        const integer = (key: keyof typeof form) => validation.integers[key] as number;
        const decimal = (key: keyof typeof form) => validation.decimals[key] as number;
        const updated: DeckConfig = {
            ...base,
            id: configId,
            mod: Math.floor(Date.now() / 1000),
            usn: -1,
            newPerDay: integer('newPerDay'),
            maxReviewsPerDay: integer('maxReviewsPerDay'),
            learningSteps,
            graduatingIvl: integer('graduatingIvl'),
            easyIvl: integer('easyIvl'),
            insertionOrder: form.insertionOrder,
            relearningSteps,
            minIvl: integer('minIvl'),
            leechThreshold: integer('leechThreshold'),
            leechAction: form.leechAction,
            newCardGatherOrder: form.newCardGatherOrder,
            newCardSortOrder: form.newCardSortOrder,
            newReviewOrder: form.newReviewOrder,
            interdayLearningMix: form.interdayLearningMix,
            // Saving the form is an explicit choice, so it replaces any FSRS-only review
            // order preserved from an imported package rather than being overridden by it.
            ankiRaw: withoutPreservedReviewOrder(base.ankiRaw),
            buryNewSiblings: form.buryNewSiblings,
            buryReviewSiblings: form.buryReviewSiblings,
            buryInterdayLearningSiblings: form.buryInterdayLearningSiblings,
            autoPlayAudio: form.autoPlayAudio,
            audioPlaybackRate: parseFloat(form.audioPlaybackRate) || 1.0,
            skipQuestionWhenReplayingAnswer: form.skipQuestionWhenReplayingAnswer,
            showTimer: form.showTimer,
            maxAnswerSecs: integer('maxAnswerSecs'),
            stopTimerOnAnswer: form.stopTimerOnAnswer,
            secondsToShowQuestion: decimal('secondsToShowQuestion'),
            secondsToShowAnswer: decimal('secondsToShowAnswer'),
            questionAction: form.questionAction,
            waitForAudio: form.waitForAudio,
            answerAction: form.answerAction,
            easyDays: [...form.easyDays],
            startingEase: Math.round(decimal('startingEase') * 1000),
            easyBonus: decimal('easyBonus'),
            hardIvl: decimal('hardIvl'),
            ivlModifier: decimal('ivlModifier'),
            maxIvl: integer('maxIvl'),
            newIvlPercent: integer('newIvlPercent') / 100,
            fsrsParams: parseFsrsParameterText(form.fsrsParams) ?? undefined,
            desiredRetention: decimal('desiredRetention'),
            historicalRetention: decimal('historicalRetention'),
            ignoreRevlogsBeforeMs: parseFsrsCutoffDate(form.ignoreRevlogsBefore, cutoffLatest) ?? 0,
            // Stamped only by a run of the optimizer, so the "time to optimize again" nudge
            // measures the age of the fit rather than the age of the last unrelated save.
            fsrsParamsOptimizedAtMs: optimizedAtMs ?? base.fsrsParamsOptimizedAtMs,
            // The review order follows the scheduler: a preset left on retrievability cannot
            // stay there once FSRS is off, because no card carries the column any more.
            reviewSortOrder: resolveReviewSortOrderForScheduler(form.reviewSortOrder, form.fsrsEnabled),
        };

        // What each deck scheduled with before this save, so only the decks whose FSRS inputs
        // actually change are recomputed afterwards, as in Anki.
        const fsrsInputsBefore = fsrsDeckInputsByDeck();
        db.execSync('BEGIN TRANSACTION;');
        transactionOpen = true;
        // Staged presets first, so the deck can be assigned to one added here.
        presetStaging.commit();
        saveDeckConfig(updated);
        if ((getDeck(deck.id) ?? deck).configId !== configId) assignDeckConfig(deck.id, configId);
        // The selected tabs decide which review limit and desired retention apply (DST-7);
        // `validation` reads `formToSave`, where the overrides they drop are already empty.
        setDeckLimitOverrides(deck.id, validation.integers.deckNewLimit, validation.integers.deckReviewLimit);
        setDeckDesiredRetention(deck.id, validation.decimals.deckDesiredRetention);
        setDeckTodayLimits(
            deck.id,
            validation.integers.todayNewLimit,
            validation.integers.todayReviewLimit,
            settings.dayRolloverHour,
        );
        setDeckDescription(deck.id, form.description);
        // Only the switches this screen actually owns. `fsrsShortTermWithSteps` is read for
        // the optimizer's clamp and has no control here, so writing it back would do nothing
        // but overwrite a value something else may have changed while this screen was open.
        saveCollectionDeckOptions({
            newCardsIgnoreReviewLimit: form.newCardsIgnoreReviewLimit,
            limitsStartFromTop: form.limitsStartFromTop,
            fsrsEnabled: form.fsrsEnabled,
        });
        if (includeSubdecks) {
            applyDeckOptionsToSubdecks(deck.id, {
                deckNewLimit: validation.integers.deckNewLimit,
                deckReviewLimit: validation.integers.deckReviewLimit,
                todayNewLimit: validation.integers.todayNewLimit,
                todayReviewLimit: validation.integers.todayReviewLimit,
            }, settings.dayRolloverHour);
        }
        db.execSync('COMMIT;');
        transactionOpen = false;
        return fsrsInputsBefore;
    } catch (e) {
        if (transactionOpen && db) {
            try { db.execSync('ROLLBACK;'); } catch { /* keep the original write error */ }
        }
        throw e;
    }
}

/**
 * Anki recomputes memory states only for the decks whose FSRS inputs this save changed — every
 * deck when FSRS was just switched on — and rewrites those decks' due dates too when the learner
 * asked for it (`update_deck_configs_inner`). Switching FSRS off drops the states instead. The
 * save is already durable here, so a failure is logged, never reported as a failed save.
 */
export function refreshFsrsMemory(
    settings: AppSettings,
    fsrsEnabled: boolean,
    rescheduleOnSave: boolean,
    fsrsInputsBefore: FsrsInputsByDeck,
): void {
    const fsrsToggled = (settings.fsrsEnabled === true) !== fsrsEnabled;
    try {
        if (fsrsEnabled) {
            const deckIds = decksNeedingMemoryRecompute(fsrsInputsBefore, fsrsDeckInputsByDeck(), {
                fsrsToggled,
                reschedule: rescheduleOnSave,
            });
            if (deckIds.length > 0) {
                rebuildFsrsMemoryStates(
                    { ...settings, fsrsEnabled: true },
                    { deckIds, reschedule: rescheduleOnSave },
                );
            }
        } else if (fsrsToggled) {
            clearFsrsMemoryStates();
        }
    } catch (memoryError) {
        console.warn('[DeckOptions] FSRS memory rebuild failed:', memoryError);
    }
}

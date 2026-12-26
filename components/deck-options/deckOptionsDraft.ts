/**
 * The Deck Options form as it is typed: what a preset and its deck fill it with, how Save reads it
 * back, and Anki's advice about it. Nothing here touches the collection; `app/deck-options.tsx`
 * owns the screen's state and `saveDeckOptions.ts` the save.
 */
import { DEFAULT_DECK_CONFIG, type Deck, type DeckConfig } from '../../lib/models';
import type { AppSettings } from '../../lib/types';
import { normalizeNewCardGatherOrder } from '../../lib/queueBuild';
import {
    deckOptionsWarnings,
    isDeckOptionFieldVisible,
    type DeckOptionsWarning,
} from '../../lib/deckOptionsRules';
import {
    formatAnkiStepText,
    parseAnkiStepText,
    parseBoundedDecimalDraft,
    parseBoundedIntegerDraft,
    type NumericDraftIssue,
} from '../../lib/deckOptionsForm';
import {
    FSRS_DEFAULT_DESIRED_RETENTION,
    FSRS_DEFAULT_HISTORICAL_RETENTION,
    FSRS_DESIRED_RETENTION_MAX,
    FSRS_DESIRED_RETENTION_MIN,
    formatFsrsCutoffDate,
    formatFsrsParameterText,
    parseFsrsParameterText,
} from '../../lib/fsrs';
import { parseEasyDays, type EasyDay } from '../../lib/loadBalancer';
import { MULTIPLIER_BOUNDS, untouchedLegacyMultiplier } from './multiplierBounds';
import type { Localize } from './types';

/** The deck's today-only limits, as `getDeckTodayLimits` reads them. */
export type TodayLimits = { newLimit?: number; reviewLimit?: number };

/** The collection-wide switches the form shows beside the preset's own values. */
type FormSettings = Pick<AppSettings, 'newCardsIgnoreReviewLimit' | 'limitsStartFromTop' | 'fsrsEnabled' | 'fsrsShortTermWithSteps'>;

/** The form for `config`, with the deck's own limits, today-only limits and description beside it. */
export function deckOptionsFormFromConfig(
    config: DeckConfig,
    description: string,
    sourceDeck: Deck | null,
    sourceTodayLimits: TodayLimits,
    settings: FormSettings,
) {
    return {
        newPerDay: String(config.newPerDay),
        maxReviewsPerDay: String(config.maxReviewsPerDay),
        deckNewLimit: sourceDeck?.newLimit === undefined ? '' : String(sourceDeck.newLimit),
        deckReviewLimit: sourceDeck?.reviewLimit === undefined ? '' : String(sourceDeck.reviewLimit),
        deckDesiredRetention: sourceDeck?.desiredRetention === undefined ? '' : sourceDeck.desiredRetention.toFixed(2),
        todayNewLimit: sourceTodayLimits.newLimit === undefined ? '' : String(sourceTodayLimits.newLimit),
        todayReviewLimit: sourceTodayLimits.reviewLimit === undefined ? '' : String(sourceTodayLimits.reviewLimit),
        learningSteps: formatAnkiStepText(config.learningSteps ?? []),
        graduatingIvl: String(config.graduatingIvl),
        easyIvl: String(config.easyIvl),
        insertionOrder: config.insertionOrder,
        relearningSteps: formatAnkiStepText(config.relearningSteps ?? []),
        minIvl: String(config.minIvl),
        leechThreshold: String(config.leechThreshold),
        leechAction: config.leechAction,
        newCardGatherOrder: normalizeNewCardGatherOrder(config.newCardGatherOrder),
        newCardSortOrder: config.newCardSortOrder ?? 'template',
        newReviewOrder: config.newReviewOrder ?? 'mix',
        interdayLearningMix: config.interdayLearningMix ?? 'mix',
        reviewSortOrder: config.reviewSortOrder ?? 'dueRandom',
        buryNewSiblings: config.buryNewSiblings,
        buryReviewSiblings: config.buryReviewSiblings,
        buryInterdayLearningSiblings: config.buryInterdayLearningSiblings,
        autoPlayAudio: config.autoPlayAudio ?? true,
        audioPlaybackRate: String(config.audioPlaybackRate ?? 1.0),
        skipQuestionWhenReplayingAnswer: config.skipQuestionWhenReplayingAnswer ?? false,
        showTimer: config.showTimer,
        maxAnswerSecs: String(config.maxAnswerSecs),
        stopTimerOnAnswer: config.stopTimerOnAnswer ?? false,
        secondsToShowQuestion: String(config.secondsToShowQuestion ?? 0),
        secondsToShowAnswer: String(config.secondsToShowAnswer ?? 0),
        questionAction: config.questionAction ?? 'showAnswer',
        waitForAudio: config.waitForAudio ?? true,
        answerAction: config.answerAction ?? 'bury',
        newCardsIgnoreReviewLimit: settings.newCardsIgnoreReviewLimit === true,
        limitsStartFromTop: settings.limitsStartFromTop === true,
        easyDays: Array.isArray(config.easyDays) && config.easyDays.length === 7
            ? [...config.easyDays]
            : [1, 1, 1, 1, 1, 1, 1],
        startingEase: (config.startingEase / 1000).toFixed(2),
        easyBonus: String(config.easyBonus),
        hardIvl: String(config.hardIvl),
        ivlModifier: String(config.ivlModifier),
        maxIvl: String(config.maxIvl),
        newIvlPercent: String(Math.round((config.newIvlPercent ?? 0) * 100)),
        // FSRS: the switches are collection-wide, the rest belongs to this preset.
        fsrsEnabled: settings.fsrsEnabled === true,
        fsrsShortTermWithSteps: settings.fsrsShortTermWithSteps === true,
        desiredRetention: (config.desiredRetention ?? FSRS_DEFAULT_DESIRED_RETENTION).toFixed(2),
        historicalRetention: (config.historicalRetention ?? FSRS_DEFAULT_HISTORICAL_RETENTION).toFixed(2),
        fsrsParams: formatFsrsParameterText(config.fsrsParams),
        ignoreRevlogsBefore: formatFsrsCutoffDate(config.ignoreRevlogsBeforeMs),
        description,
    };
}

/** The form as it is typed: every value a string, a switch or a choice. */
export type DeckOptionsForm = ReturnType<typeof deckOptionsFormFromConfig>;

/** Change one field of the form. */
export type SetDeckOption = <K extends keyof DeckOptionsForm>(key: K, value: DeckOptionsForm[K]) => void;

/** The factor stored for each kind of easy day. */
const NEXT_DAY_FACTOR: Record<EasyDay, number> = { normal: 0.5, reduced: 0, minimum: 1 };

/**
 * The Easy Days row with day `index` moved to its next factor: Normal → Reduced → None. An imported
 * preset may hold any factor between 0 and 1; the scheduler treats all of them as reduced.
 */
export function cycleEasyDayFactor(easyDays: number[], index: number): number[] {
    const next = [...easyDays];
    next[index] = NEXT_DAY_FACTOR[parseEasyDays(easyDays)[index]];
    return next;
}

function issueMessage(issue: NumericDraftIssue | null, min: number, max: number, l: Localize): string | undefined {
    if (!issue) return undefined;
    if (issue === 'required') return l('Bu alan zorunludur.', 'This field is required.');
    if (issue === 'integer') return l('Yalnızca tam sayı yaz.', 'Enter a whole number.');
    if (issue === 'number') return l('Geçerli bir sayı yaz.', 'Enter a valid number.');
    return l(`${min} ile ${max} arasında bir değer yaz.`, `Enter a value between ${min} and ${max}.`);
}

/** What the validation reads beside the draft. */
export interface DeckOptionsDraftContext {
    /** The preset as it is on disk (the screen's memo, so the advice below stays memoized). */
    stored: DeckConfig;
    restoreDefaultsPending: boolean;
    deck: Deck | null;
    todayLimits: TodayLimits;
    l: Localize;
}

/**
 * Read the form as Save would store it (`formToSave`).
 *
 * Two rules follow Anki. A field the running scheduler hides is still carried through — its
 * stored value belongs to the preset and must survive a save made while FSRS is on — but it
 * can never report an error, because an error the learner cannot see is an error they cannot
 * fix. And a value that is merely unwise (a short maximum interval, Easy below Good) is
 * advice, printed under the field by `deckOptionsWarnings`, never a refusal to save.
 */
export function validateDeckOptionsDraft(
    draft: DeckOptionsForm,
    { stored, restoreDefaultsPending, deck, todayLimits, l }: DeckOptionsDraftContext,
) {
    type FormKey = keyof DeckOptionsForm;
    const errors: Partial<Record<FormKey, string>> = {};
    const integers = {} as Partial<Record<FormKey, number | undefined>>;
    const decimals = {} as Partial<Record<FormKey, number | undefined>>;
    const integer = (key: FormKey, min: number, max: number, allowEmpty = false) => {
        const result = parseBoundedIntegerDraft(String(draft[key]), min, max, allowEmpty);
        integers[key] = result.value;
        const message = issueMessage(result.issue, min, max, l);
        if (message) errors[key] = message;
    };
    const decimal = (key: FormKey, min: number, max: number, allowEmpty = false) => {
        const result = parseBoundedDecimalDraft(String(draft[key]), min, max, allowEmpty);
        decimals[key] = result.value;
        const message = issueMessage(result.issue, min, max, l);
        if (message) errors[key] = message;
    };
    /** A field the scheduler hides: keep a usable draft, fall back to what is stored. */
    const hiddenInteger = (key: FormKey, min: number, max: number, storedValue: number) => {
        integers[key] = parseBoundedIntegerDraft(String(draft[key]), min, max).value ?? storedValue;
    };
    const hiddenDecimal = (key: FormKey, min: number, max: number, storedValue: number) => {
        decimals[key] = parseBoundedDecimalDraft(String(draft[key]), min, max).value ?? storedValue;
    };
    const shows = (field: Parameters<typeof isDeckOptionFieldVisible>[0]) =>
        isDeckOptionFieldVisible(field, draft.fsrsEnabled);

    // New-card limits are interchange metadata, not editable study restrictions; Restore
    // Defaults resets this one with the rest of the preset.
    integers.newPerDay = restoreDefaultsPending ? DEFAULT_DECK_CONFIG.newPerDay : stored.newPerDay;
    integer('maxReviewsPerDay', 0, 9999);
    integers.deckNewLimit = deck?.newLimit;
    integer('deckReviewLimit', 0, 9999, true);
    integers.todayNewLimit = todayLimits.newLimit;
    integer('todayReviewLimit', 0, 9999, true);
    integer('leechThreshold', 1, 9999);
    integer('maxAnswerSecs', 1, 7200);
    integer('maxIvl', 1, 36500);
    // Anki's Auto Advance dwells are fractions of a second, not whole ones: a card can be
    // revealed after 2.5 seconds.
    decimal('secondsToShowQuestion', 0, 7200);
    decimal('secondsToShowAnswer', 0, 7200);

    if (shows('graduatingIvl')) integer('graduatingIvl', 1, 36500);
    else hiddenInteger('graduatingIvl', 1, 36500, stored.graduatingIvl);
    if (shows('easyIvl')) integer('easyIvl', 1, 36500);
    else hiddenInteger('easyIvl', 1, 36500, stored.easyIvl);
    if (shows('minIvl')) integer('minIvl', 1, 36500);
    else hiddenInteger('minIvl', 1, 36500, stored.minIvl);
    if (shows('newIvlPercent')) integer('newIvlPercent', 0, 100);
    else hiddenInteger('newIvlPercent', 0, 100, Math.round((stored.newIvlPercent ?? 0) * 100));
    // The multiplier bounds are Anki's (DST-10), so a value typed here survives the trip to
    // Anki. A stored value from the older, wider ranges is kept when left untouched rather
    // than silently changed; editing it asks for a value inside Anki's range.
    const ankiDecimal = (key: keyof typeof MULTIPLIER_BOUNDS, storedValue: number) => {
        const kept = untouchedLegacyMultiplier(key, String(draft[key]), storedValue);
        if (kept !== undefined) decimals[key] = kept;
        else decimal(key, MULTIPLIER_BOUNDS[key].min, MULTIPLIER_BOUNDS[key].max);
    };
    if (shows('startingEase')) ankiDecimal('startingEase', stored.startingEase / 1000);
    else hiddenDecimal('startingEase', 1.3, 5, stored.startingEase / 1000);
    if (shows('easyBonus')) decimal('easyBonus', 1, 5);
    else hiddenDecimal('easyBonus', 1, 5, stored.easyBonus);
    if (shows('hardIvl')) ankiDecimal('hardIvl', stored.hardIvl);
    else hiddenDecimal('hardIvl', 0.5, 2, stored.hardIvl);
    if (shows('ivlModifier')) ankiDecimal('ivlModifier', stored.ivlModifier);
    else hiddenDecimal('ivlModifier', 0.1, 3, stored.ivlModifier);

    if (shows('desiredRetention')) {
        decimal('desiredRetention', FSRS_DESIRED_RETENTION_MIN, FSRS_DESIRED_RETENTION_MAX);
        decimal('deckDesiredRetention', FSRS_DESIRED_RETENTION_MIN, FSRS_DESIRED_RETENTION_MAX, true);
    } else {
        hiddenDecimal(
            'desiredRetention',
            FSRS_DESIRED_RETENTION_MIN,
            FSRS_DESIRED_RETENTION_MAX,
            stored.desiredRetention ?? FSRS_DEFAULT_DESIRED_RETENTION,
        );
        // Hidden with FSRS off, the deck's own target is kept rather than cleared.
        decimals.deckDesiredRetention = parseBoundedDecimalDraft(
            String(draft.deckDesiredRetention),
            FSRS_DESIRED_RETENTION_MIN,
            FSRS_DESIRED_RETENTION_MAX,
            true,
        ).value ?? deck?.desiredRetention;
    }
    if (shows('historicalRetention')) {
        decimal('historicalRetention', 0.5, 1);
    } else {
        hiddenDecimal(
            'historicalRetention',
            0.5,
            1,
            stored.historicalRetention ?? FSRS_DEFAULT_HISTORICAL_RETENTION,
        );
    }

    if (shows('fsrsParams') && parseFsrsParameterText(draft.fsrsParams) === null) {
        errors.fsrsParams = l(
            'FSRS parametreleri 17, 19 veya 21 sayıdan oluşmalıdır.',
            'FSRS parameters must be a list of 17, 19 or 21 numbers.',
        );
    }
    if (shows('ignoreRevlogsBefore')
        && draft.ignoreRevlogsBefore.trim() !== ''
        && !/^\d{4}-\d{2}-\d{2}$/.test(draft.ignoreRevlogsBefore.trim())) {
        errors.ignoreRevlogsBefore = l('Tarihi YYYY-AA-GG olarak yaz.', 'Enter the date as YYYY-MM-DD.');
    }

    // Anki accepts an empty list here: new cards then graduate straight away, or under FSRS
    // stay in short-term learning while their interval is under half a day.
    const learningSteps = parseAnkiStepText(draft.learningSteps, true);
    if (learningSteps === null) {
        errors.learningSteps = l(
            'Adımları boşlukla ayır: 30s, 10m, 2h veya 1d.',
            'Separate steps with spaces: 30s, 10m, 2h, or 1d.',
        );
    }
    const relearningSteps = parseAnkiStepText(draft.relearningSteps, true);
    if (relearningSteps === null) {
        errors.relearningSteps = l(
            'Adımları boşlukla ayır: 30s, 10m, 2h veya 1d.',
            'Separate steps with spaces: 30s, 10m, 2h, or 1d.',
        );
    }

    return { errors, integers, decimals, learningSteps, relearningSteps, stored };
}

/** The form as `validateDeckOptionsDraft` read it. */
export type DeckOptionsValidation = ReturnType<typeof validateDeckOptionsDraft>;

/**
 * Anki's deck options advice, keyed by the field it belongs under. None of it blocks a save:
 * these are the warnings its own screen prints while happily storing the value.
 */
export function deckOptionsWarningsByField({
    form, validation, rescheduleOnSave, retentionScope, restoreDefaultsPending,
}: {
    form: DeckOptionsForm;
    validation: DeckOptionsValidation;
    rescheduleOnSave: boolean;
    retentionScope: 'preset' | 'deck';
    restoreDefaultsPending: boolean;
}): Record<string, DeckOptionsWarning[]> {
    // Restored defaults are not a fit, so the age of the old one says nothing about them.
    const daysSinceOptimization = validation.stored.fsrsParamsOptimizedAtMs && !restoreDefaultsPending
        ? (Date.now() - validation.stored.fsrsParamsOptimizedAtMs) / 86400000
        : undefined;
    const storedEasyDays = Array.isArray(validation.stored.easyDays) && validation.stored.easyDays.length === 7
        ? validation.stored.easyDays
        : [1, 1, 1, 1, 1, 1, 1];
    const warnings = deckOptionsWarnings({
        fsrsEnabled: form.fsrsEnabled,
        learningSteps: validation.learningSteps,
        relearningSteps: validation.relearningSteps,
        insertionOrder: form.insertionOrder,
        reviewsPerDay: validation.integers.maxReviewsPerDay,
        graduatingIvl: validation.integers.graduatingIvl,
        easyIvl: validation.integers.easyIvl,
        minIvl: validation.integers.minIvl,
        maxIvl: validation.integers.maxIvl,
        maxAnswerSecs: validation.integers.maxAnswerSecs,
        // Anki warns about the retention the deck will actually use: on "This deck" its own,
        // else the preset's.
        desiredRetention: (retentionScope === 'deck' ? validation.decimals.deckDesiredRetention : undefined)
            ?? validation.decimals.desiredRetention,
        easyDays: form.easyDays,
        easyDaysChanged: form.easyDays.some((factor, index) => factor !== storedEasyDays[index]),
        rescheduleOnChange: rescheduleOnSave,
        daysSinceOptimization,
    });
    const grouped: Record<string, DeckOptionsWarning[]> = {};
    for (const warning of warnings) {
        (grouped[warning.field] ??= []).push(warning);
    }
    return grouped;
}

/**
 * What the parameters field says beneath itself: when this preset was last fitted, which is
 * the only way to tell a set the optimizer produced from the shipped defaults.
 */
export function fsrsParamsHint(
    l: Localize,
    optimizedAtMs: number | null,
    restoreDefaultsPending: boolean,
    stored: DeckConfig,
): string {
    const base = l('17, 19 veya 21 sayı. Boş bırakmak varsayılanlara döner.', '17, 19 or 21 numbers. Leaving it empty restores the defaults.');
    const stampedAt = optimizedAtMs ?? (restoreDefaultsPending ? undefined : stored.fsrsParamsOptimizedAtMs);
    if (!stampedAt) return base;
    const date = new Date(stampedAt).toISOString().slice(0, 10);
    return `${base} ${l(`Son optimizasyon: ${date}.`, `Last optimized: ${date}.`)}`;
}

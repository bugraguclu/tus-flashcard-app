import { normalizeAccentColor } from './accentTheme';
import { normalizeBackupPolicy } from './backupPolicy';
import type { Deck } from './models';
import { normalizeNewCardGatherOrder } from './queueBuild';
import { normalizeReviewerToolbarPosition } from './reviewerPresentation';
import {
    DEFAULT_ANSWER_TAP_ACTIONS,
    DEFAULT_QUESTION_TAP_ACTIONS,
    normalizeReviewGestureAction,
    normalizeReviewTapActions,
    normalizeSwipeSensitivity,
} from './reviewerTouchControls';
import { DEFAULT_KEY_BINDINGS, DEFAULT_SETTINGS } from './settingsDefaults';
import { normalizeAudioPlaybackRate } from './settingsResolver';
import { normalizeStudyNotificationThreshold } from './studyNotificationPolicy';
import { normalizeTextSizeLevel } from './textScale';
import type {
    AppSettings,
    ThemeMode,
    KeyBindings,
} from './types';

/** Every stored or imported settings value brought back into the range the app accepts. */

/**
 * Coerce any stored value to a valid queue order, migrating the pre-1.0 labels:
 * 'learning-new-review' -> 'before', 'learning-review-new' -> 'after'. Unknown -> 'mix'.
 */
export function normalizeQueueOrder(value: unknown): AppSettings['queueOrder'] {
    switch (value) {
        case 'mix':
        case 'before':
        case 'after':
            return value;
        case 'learning-new-review':
            return 'before';
        case 'learning-review-new':
            return 'after';
        default:
            return 'mix';
    }
}

export function normalizeThemeMode(value: unknown): ThemeMode {
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'light';
}

export function normalizeLanguage(value: unknown): AppSettings['language'] {
    return value === 'tr' || value === 'en' || value === 'system' ? value : 'tr';
}

/** A key binding is a single printable char, or a named key like "Space"/"Enter". */
export function normalizeKeyBindings(value: unknown): KeyBindings {
    const raw = (value && typeof value === 'object' ? value : {}) as Partial<KeyBindings>;
    const clean = (candidate: unknown, fallback: string): string => {
        // Not trimmed: a lone space (' ') is the valid, literal binding for the space bar.
        if (typeof candidate !== 'string') return fallback;
        return candidate.length > 0 && candidate.length <= 16 ? candidate : fallback;
    };

    const bindings: KeyBindings = {
        showAnswer: clean(raw.showAnswer, DEFAULT_KEY_BINDINGS.showAnswer),
        again: clean(raw.again, DEFAULT_KEY_BINDINGS.again),
        hard: clean(raw.hard, DEFAULT_KEY_BINDINGS.hard),
        good: clean(raw.good, DEFAULT_KEY_BINDINGS.good),
        easy: clean(raw.easy, DEFAULT_KEY_BINDINGS.easy),
        replayAudio: clean(raw.replayAudio, DEFAULT_KEY_BINDINGS.replayAudio),
        buryCard: clean(raw.buryCard, DEFAULT_KEY_BINDINGS.buryCard),
        suspendCard: clean(raw.suspendCard, DEFAULT_KEY_BINDINGS.suspendCard),
        markNote: clean(raw.markNote, DEFAULT_KEY_BINDINGS.markNote),
    };

    // An ambiguous key goes back to its default for the later action only, so one clash cannot
    // wipe every other shortcut; if the default clashes too, only the full default set is safe.
    const used = new Set<string>();
    for (const field of Object.keys(bindings) as Array<keyof KeyBindings>) {
        if (used.has(bindings[field].toLowerCase())) bindings[field] = DEFAULT_KEY_BINDINGS[field];
        if (used.has(bindings[field].toLowerCase())) return { ...DEFAULT_KEY_BINDINGS };
        used.add(bindings[field].toLowerCase());
    }

    return bindings;
}

/** Anki's longest interval, 36,500 days, in minutes: no learning step can be longer. */
const MAX_STEP_MINUTES = 36500 * 1440;

function sanitizeStepArray(value: unknown, fallback: number[]): number[] {
    if (!Array.isArray(value)) return fallback;
    // No steps is a real setting in Deck Options (graduate at once), not a gap to fill.
    if (value.length === 0) return [];
    const clean = value
        .map((entry) => Number(entry))
        .filter((entry) => Number.isFinite(entry) && entry > 0 && entry <= MAX_STEP_MINUTES);

    return clean.length > 0 ? clean : fallback;
}

/** A finite number inside the range; anything else falls back. A stored 0 survives, unlike `|| fallback`. */
export function boundedNumber(value: unknown, min: number, max: number, fallback: number): number {
    const parsed = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
    return Number.isFinite(parsed) ? Math.max(min, Math.min(max, parsed)) : fallback;
}

export function normalizeReviewSwipeAction(value: unknown, fallback: 'tools' | 'decks' | 'off') {
    return normalizeReviewGestureAction(value, fallback);
}

export function validateSettings(settings: Record<string, unknown>): AppSettings {
    const validated = { ...DEFAULT_SETTINGS, ...settings } as AppSettings;
    // The preset fields accept every value Deck Options accepts (its widest, legacy ranges), so a
    // settings save hands the default preset back exactly as it was read.
    validated.dailyNewLimit = boundedNumber(validated.dailyNewLimit, 0, 9999, 20);
    validated.dailyReviewLimit = boundedNumber(validated.dailyReviewLimit, 0, 9999, 200);
    validated.graduatingInterval = Math.max(1, Math.min(36500, Number(validated.graduatingInterval) || 1));
    validated.easyInterval = Math.max(1, Math.min(36500, Number(validated.easyInterval) || 4));
    validated.startingEase = Math.max(1.3, Math.min(5.0, Number(validated.startingEase) || 2.5));
    validated.lapseIntervalMultiplier = Math.max(0, Math.min(1.0, Number(validated.lapseIntervalMultiplier ?? 0)));
    validated.minLapseInterval = Math.max(1, Math.min(36500, Number(validated.minLapseInterval ?? 1)));
    validated.hardIntervalMultiplier = Math.max(0.5, Math.min(2.0, Number(validated.hardIntervalMultiplier) || 1.2));
    validated.easyBonus = Math.max(1.0, Math.min(5.0, Number(validated.easyBonus) || 1.3));
    validated.intervalModifier = Math.max(0.1, Math.min(3.0, Number(validated.intervalModifier) || 1.0));
    validated.maxInterval = Math.max(1, Math.min(36500, Number(validated.maxInterval) || 36500));
    // 00:00 is a valid start of day; only a missing or broken value falls back to 04:00.
    validated.dayRolloverHour = Math.round(boundedNumber(validated.dayRolloverHour, 0, 23, 4));
    validated.learningSteps = sanitizeStepArray(validated.learningSteps, [1, 10]);
    validated.lapseSteps = sanitizeStepArray(validated.lapseSteps, [10]);
    validated.autoPlayAudio = validated.autoPlayAudio !== false;
    validated.audioPlaybackRate = normalizeAudioPlaybackRate(validated.audioPlaybackRate);
    validated.queueOrder = normalizeQueueOrder(validated.queueOrder);
    // Settings saved before the app had all six of Anki's gather orders carry the old names.
    validated.newCardGatherOrder = normalizeNewCardGatherOrder(validated.newCardGatherOrder);
    validated.newCardOrder = validated.newCardOrder === 'random' ? 'random' : 'sequential';
    validated.newCardsIgnoreReviewLimit = validated.newCardsIgnoreReviewLimit !== false;
    validated.limitsStartFromTop = validated.limitsStartFromTop === true;
    validated.algorithm = 'ANKI_V3';
    validated.language = normalizeLanguage(validated.language);
    validated.themeMode = normalizeThemeMode(validated.themeMode);
    validated.accentColor = normalizeAccentColor(validated.accentColor);
    validated.textSizeLevel = normalizeTextSizeLevel(validated.textSizeLevel);
    validated.keyBindings = normalizeKeyBindings(validated.keyBindings);
    validated.autoAdvance = Boolean(validated.autoAdvance);
    validated.newCardDeckMode = validated.newCardDeckMode === 'default' ? 'default' : 'current';
    validated.newCardQuestionType = validated.newCardQuestionType === 'multipleChoice' ? 'multipleChoice' : 'classic';
    validated.editorFontSize = Math.max(12, Math.min(32, Number(validated.editorFontSize ?? 16) || 16));
    validated.editorCapitalizeSentences = validated.editorCapitalizeSentences !== false;
    validated.editorToolbarVisible = validated.editorToolbarVisible !== false;
    validated.editorToolbarScrollable = validated.editorToolbarScrollable !== false;
    validated.pasteClipboardImagesAsPng = Boolean(validated.pasteClipboardImagesAsPng);
    validated.newStudyScreenEnabled = Boolean(validated.newStudyScreenEnabled);
    validated.studyFrameStyle = validated.studyFrameStyle === 'plain' ? 'plain' : 'card';
    validated.showAudioPlayButtons = validated.showAudioPlayButtons !== false;
    validated.showAnswerFeedback = validated.showAnswerFeedback !== false;
    validated.showAnswerButtons = validated.showAnswerButtons !== false;
    validated.hideHardAndEasy = Boolean(validated.hideHardAndEasy);
    validated.multipleChoiceAutoGrade = Boolean(validated.multipleChoiceAutoGrade);
    validated.showStudyTopBar = validated.showStudyTopBar !== false;
    validated.reviewerToolbarPosition = normalizeReviewerToolbarPosition(validated.reviewerToolbarPosition);
    validated.showToolsOverlayButton = Boolean(validated.showToolsOverlayButton);
    validated.toolsOverlayPosition = validated.toolsOverlayPosition === 'left' ? 'left' : 'right';
    validated.neverTypeAnswer = Boolean(validated.neverTypeAnswer);
    validated.typeAnswerInCard = Boolean(validated.typeAnswerInCard);
    validated.focusTypeAnswer = validated.focusTypeAnswer !== false;
    validated.showDeckTitle = validated.showDeckTitle !== false;
    validated.centerCardContent = Boolean(validated.centerCardContent);
    validated.showRemainingTime = Boolean(validated.showRemainingTime);
    validated.timeboxMinutes = Math.max(0, Math.min(9999, Math.round(Number(validated.timeboxMinutes ?? 0) || 0)));
    validated.keepScreenOn = Boolean(validated.keepScreenOn);
    validated.ninePointTouchEnabled = validated.ninePointTouchEnabled !== false;
    validated.questionTapActions = normalizeReviewTapActions(validated.questionTapActions, DEFAULT_QUESTION_TAP_ACTIONS);
    validated.answerTapActions = normalizeReviewTapActions(validated.answerTapActions, DEFAULT_ANSWER_TAP_ACTIONS);
    validated.deckMovementEnabled = validated.deckMovementEnabled === true;
    validated.gesturesEnabled = Boolean(validated.gesturesEnabled);
    validated.swipeSensitivity = normalizeSwipeSensitivity(validated.swipeSensitivity);
    validated.swipeLeftAction = normalizeReviewSwipeAction(validated.swipeLeftAction, 'tools');
    validated.swipeRightAction = normalizeReviewSwipeAction(validated.swipeRightAction, 'decks');
    validated.swipeUpAction = normalizeReviewSwipeAction(validated.swipeUpAction, 'off');
    validated.swipeDownAction = normalizeReviewSwipeAction(validated.swipeDownAction, 'off');
    validated.fullScreenNavigationDrawer = Boolean(validated.fullScreenNavigationDrawer);
    validated.doubleBackToExit = Boolean(validated.doubleBackToExit);
    validated.cardZoomPercent = Math.max(50, Math.min(200, Number(validated.cardZoomPercent ?? 100) || 100));
    validated.imageZoomPercent = Math.max(50, Math.min(200, Number(validated.imageZoomPercent ?? 100) || 100));
    validated.answerButtonScalePercent = Math.max(100, Math.min(175, Number(validated.answerButtonScalePercent ?? 100) || 100));
    validated.twoRowAnswerButtons = Boolean(validated.twoRowAnswerButtons);
    validated.browserFontScalePercent = Math.max(75, Math.min(175, Number(validated.browserFontScalePercent ?? 100) || 100));
    validated.showBrowserAudioFilenames = Boolean(validated.showBrowserAudioFilenames);
    validated.showAnswerLongPressMs = Math.max(0, Math.min(2000, Number(validated.showAnswerLongPressMs ?? 0) || 0));
    validated.answerDoubleTapMs = Math.max(0, Math.min(2000, Number(validated.answerDoubleTapMs ?? 200) || 0));
    validated.autoBackupEnabled = validated.autoBackupEnabled !== false;
    Object.assign(validated, normalizeBackupPolicy(validated));
    validated.studyNotificationsEnabled = validated.studyNotificationsEnabled !== false;
    validated.studyNotificationThreshold = normalizeStudyNotificationThreshold(validated.studyNotificationThreshold);
    validated.studyNotificationHour = Math.max(0, Math.min(23, Number(validated.studyNotificationHour ?? 9) || 0));
    validated.studyNotificationMinute = Math.max(0, Math.min(59, Number(validated.studyNotificationMinute ?? 0) || 0));
    return validated;
}

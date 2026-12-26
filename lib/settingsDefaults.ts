import { DEFAULT_ACCENT } from './accentTheme';
import { DEFAULT_BACKUP_POLICY } from './backupPolicy';
import {
    DEFAULT_FSRS_PARAMETERS,
    FSRS_DEFAULT_DESIRED_RETENTION,
    FSRS_DEFAULT_HISTORICAL_RETENTION,
} from './fsrs';
import type { Deck } from './models';
import {
    DEFAULT_ANSWER_TAP_ACTIONS,
    DEFAULT_QUESTION_TAP_ACTIONS,
} from './reviewerTouchControls';
import { DEFAULT_TEXT_SIZE_LEVEL } from './textScale';
import type {
    AppSettings,
    AlgorithmType,
    KeyBindings,
} from './types';

// showAnswer is stored as the literal `KeyboardEvent.key` value the space bar produces (' '),
// not the string "Space" — that keeps binding comparisons a single, uniform `event.key === x`
// check. The settings UI is responsible for rendering ' ' as the human label "Space".
export const DEFAULT_KEY_BINDINGS: KeyBindings = {
    showAnswer: ' ',
    again: '1',
    hard: '2',
    good: '3',
    easy: '4',
    replayAudio: 'r',
    buryCard: '-',
    suspendCard: '@',
    markNote: '*',
};

export const DEFAULT_SETTINGS: AppSettings = {
    language: 'tr',
    themeMode: 'light',
    accentColor: DEFAULT_ACCENT,
    textSizeLevel: DEFAULT_TEXT_SIZE_LEVEL,
    keyBindings: DEFAULT_KEY_BINDINGS,
    autoAdvance: false,
    interruptAudioOnAnswer: true,
    audioPlaybackRate: 1.0,
    showRemainingCount: true,
    showNextReviewTimes: true,
    newCardDeckMode: 'current',
    newCardQuestionType: 'classic',
    editorFontSize: 16,
    editorCapitalizeSentences: true,
    editorToolbarVisible: true,
    editorToolbarScrollable: true,
    pasteClipboardImagesAsPng: false,
    newStudyScreenEnabled: false,
    studyFrameStyle: 'card',
    showAudioPlayButtons: true,
    showAnswerFeedback: true,
    showAnswerButtons: true,
    hideHardAndEasy: false,
    multipleChoiceAutoGrade: false,
    showStudyTopBar: true,
    reviewerToolbarPosition: 'top',
    showToolsOverlayButton: false,
    toolsOverlayPosition: 'right',
    neverTypeAnswer: false,
    typeAnswerInCard: false,
    focusTypeAnswer: true,
    showDeckTitle: true,
    centerCardContent: false,
    showRemainingTime: false,
    timeboxMinutes: 0,
    keepScreenOn: false,
    ninePointTouchEnabled: true,
    questionTapActions: DEFAULT_QUESTION_TAP_ACTIONS,
    answerTapActions: DEFAULT_ANSWER_TAP_ACTIONS,
    deckMovementEnabled: false,
    gesturesEnabled: false,
    swipeSensitivity: 100,
    swipeLeftAction: 'tools',
    swipeRightAction: 'decks',
    swipeUpAction: 'off',
    swipeDownAction: 'off',
    fullScreenNavigationDrawer: false,
    doubleBackToExit: false,
    cardZoomPercent: 100,
    imageZoomPercent: 100,
    answerButtonScalePercent: 100,
    twoRowAnswerButtons: false,
    browserFontScalePercent: 100,
    showBrowserAudioFilenames: false,
    showAnswerLongPressMs: 0,
    answerDoubleTapMs: 200,
    autoBackupEnabled: true,
    ...DEFAULT_BACKUP_POLICY,
    studyNotificationsEnabled: true,
    studyNotificationThreshold: 0,
    studyNotificationHour: 9,
    studyNotificationMinute: 0,
    dailyNewLimit: 20,
    dailyReviewLimit: 200,
    learningSteps: [1, 10],
    lapseSteps: [10],
    graduatingInterval: 1,
    easyInterval: 4,
    startingEase: 2.5,
    lapseIntervalMultiplier: 0,
    minLapseInterval: 1,
    queueOrder: 'mix',
    newCardOrder: 'sequential',
    newCardGatherOrder: 'deck',
    reviewSortOrder: 'dueRandom',
    newCardSortOrder: 'template',
    interdayLearningMix: 'mix',
    autoPlayAudio: true,
    skipQuestionWhenReplayingAnswer: false,
    showAnswerTimer: false,
    maxAnswerSeconds: 60,
    stopTimerOnAnswer: false,
    secondsToShowQuestion: 0,
    secondsToShowAnswer: 0,
    questionAction: 'showAnswer',
    waitForAudio: true,
    answerAction: 'bury',
    // The queue has always counted new cards and reviews against separate allowances; keeping
    // that as the default means enabling the option is an opt-in change, never a silent one.
    newCardsIgnoreReviewLimit: true,
    // Off, as Anki's `apply_all_parent_limits` is: a deck's daily allowance is read from the deck
    // the learner opened, not squeezed again by every ancestor above it, until the switch in Deck
    // Options is turned on. A collection that already stored a value keeps it — the readers below
    // only fall back to this default when the key was never written at all.
    limitsStartFromTop: false,
    easyDays: [1, 1, 1, 1, 1, 1, 1],
    hardIntervalMultiplier: 1.2,
    easyBonus: 1.3,
    intervalModifier: 1.0,
    maxInterval: 36500,
    dayRolloverHour: 4,
    // Anki's learn-ahead limit: when nothing else is left, a learning card whose step timer runs
    // out within this window is shown early rather than making the learner wait it out.
    learnAheadMinutes: 20,
    algorithm: 'ANKI_V3' as AlgorithmType,
    // The stored switch decides; without one FSRS is off, exactly as in Anki. A collection created
    // today gets the switch written on at its first start (lib/freshCollectionDefaults.ts). The
    // preset supplies the parameters and retention targets once it is enabled.
    fsrsEnabled: false,
    fsrsShortTermWithSteps: false,
    fsrsParameters: [...DEFAULT_FSRS_PARAMETERS],
    desiredRetention: FSRS_DEFAULT_DESIRED_RETENTION,
    historicalRetention: FSRS_DEFAULT_HISTORICAL_RETENTION,
};

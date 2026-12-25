import { Fragment, useState, useEffect, useCallback, useMemo, useRef, type ComponentProps } from 'react';
import {
    View,
    ActivityIndicator,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Platform,
    Pressable,
    PanResponder,
    useWindowDimensions,
    AppState,
    Keyboard,
    LayoutAnimation,
    type GestureResponderEvent,
    type KeyboardEvent as NativeKeyboardEvent,
    type LayoutChangeEvent,
    type NativeScrollEvent,
    type NativeSyntheticEvent,
} from 'react-native';
import { Text, TextInput } from '../../components/AppText';
import * as Speech from 'expo-speech';
import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, useFocusEffect, useLocalSearchParams, useNavigation, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Spacing, FontSize, useIsDarkTheme, useThemeColors, type ColorScheme } from '../../constants/theme';
import { findSubject, resolveSubjectDeckId } from '../../lib/subjects';
import { rememberSetDueDateInput } from '../../lib/setDueDateDefaults';
import { schedulerForSettings, withClassicReviewContext, todayLocalYMD } from '../../lib/scheduler';
import { getTypeAnswerField, renderCardHtml } from '../../lib/templates';
import { nextRolloverMs } from '../../lib/ankiState';
import {
    getAverageAnswerMs,
    getNewCardsIntroducedTodayInDeck,
    getStudyStreak,
    getTodayAnswerStats,
    type StudyStreak,
} from '../../lib/reviewLogger';
import {
    useAppSettings,
    useCollectionInvalidation,
    useSetStudyPosition,
    useStudyScope,
} from '../../contexts/AppContext';
import type { Grade, ReviewGestureAction, SessionStats, StudyCard } from '../../lib/types';
import { DEFAULT_DECK_CONFIG, FLAG_COLORS, getDeckDisplayName, type CardFlag, type ReviewLog } from '../../lib/models';
import {
    getAnkiCard,
    getCardsForNote,
    getNote,
    getNoteType,
    deleteNote,
    isNoteMarked,
    setCardFlag,
    setNoteTags,
    toggleNoteMark,
} from '../../lib/noteManager';
import {
    completeFilteredCard,
    getAllDecks,
    getBuriedCountForDeck,
    getBuriedKindsForDeck,
    getDeck,
    getDeckByName,
    getDeckConfigForDeck,
    rebuildFilteredDeck,
    restoreFilteredCard,
    setFilteredPreviewDue,
    unburyDeck,
    createOrSelectDeck,
} from '../../lib/deckManager';
import { previewDelaySecondsForGrade } from '../../lib/filteredDeckOptions';
import CardWebView from '../../components/CardWebView';
import ReviewerDeckScope from '../../components/reviewer/ReviewerDeckScope';
import ReviewerStatusItems from '../../components/reviewer/ReviewerStatusItems';
import AnswerFeedbackBadge from '../../components/reviewer/AnswerFeedbackBadge';
import PressableScale from '../../components/PressableScale';
import CardContextCrumb from '../../components/reviewer/CardContextCrumb';
import GoldCardTimer from '../../components/gold/GoldCardTimer';
import { Button, IconButton } from '../../components/ui/Button';
import { BackIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon, UndoIcon, MoreIcon } from '../../components/ui/icons';
import { EmptyState } from '../../components/ui/Feedback';
import { Radius, Shadow } from '../../components/ui/tokens';
import { canReplayCardAudio, reviewerPlaybackScope, type ReviewerPlaybackScope } from '../../lib/reviewerAudio';
import { AvSequencer, avPlaybackOrder } from '../../lib/reviewerAvSequence';
import { useReviewerAutoplay } from '../../lib/reviewerAutoplay';
import { CarriedSoundGate } from '../../lib/reviewerCarriedSound';
import { reviewerCardViewId } from '../../lib/reviewerCardView';
import { useCarriedCardSound } from '../../components/reviewer/useCarriedCardSound';
import ReviewerLeechNotice, { type ReviewerLeechNoticeState } from '../../components/reviewer/ReviewerLeechNotice';
import { CardOptionsMenu } from '../../components/CardOptionsMenu';
import ReviewerFlagMenu from '../../components/ReviewerFlagMenu';
import {
    DEFAULT_WHITEBOARD_PEN_COLOR,
    WhiteboardProvider,
    WhiteboardCanvas,
    WhiteboardToolbar,
    type WhiteboardHandle,
} from '../../components/WhiteboardOverlay';
import {
    DEFAULT_WHITEBOARD_DECK_STATE,
    loadWhiteboardDeckState,
    penColorForTheme,
    saveWhiteboardDeckState,
    withPenColorForTheme,
    saveCardWhiteboard,
    loadCardWhiteboard,
    clearCardWhiteboard,
    type WhiteboardDeckState,
} from '../../lib/whiteboardSession';
import DeckPickerModal from '../../components/DeckPickerModal';
import CatalogUnlockSheet from '../../components/CatalogUnlockSheet';
import CustomStudyModal from '../../components/CustomStudyModal';
import FilteredDeckOptionsModal from '../../components/FilteredDeckOptionsModal';
import { deckDescriptionHtml } from '../../lib/deckDescription';
import { chooseUnburyKind } from '../../lib/unburyChoice';
import type { Deck } from '../../lib/models';
import MultipleChoiceVerdict from '../../components/reviewer/MultipleChoiceVerdict';
import { isMultipleChoiceNoteType, multipleChoiceAnswerValue, multipleChoiceAutoGrade } from '../../lib/multipleChoiceNoteType';
import GearGlyph from '../../components/GearGlyph';
import FlameGlyph from '../../components/FlameGlyph';
import FlagGlyph from '../../components/FlagGlyph';
import StarGlyph from '../../components/StarGlyph';
import { DeckGlyph, HourglassGlyph } from '../../components/UiGlyphs';
import Mascot from '../../components/Mascot';
import {
    answerStudyCard,
    getDeckTotalCardCount,
    getResetCardDefaults,
    getStudyCardById,
    getStudyQueue,
    getWaitingLearningCardIds,
    resetCardsToNew,
    resolveSettingsForDeck,
    setCardBuried,
    setCardSuspended,
    studyScopeSettings,
    undoAnswer,
    type ResetCardOptions,
} from '../../lib/studyRepository';
import { loadBalancerForCard, rebuildLoadBalancer } from '../../lib/loadBalancerSession';
import { commitCollectionWrite } from '../../lib/collectionWrite';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { useI18n } from '../../hooks/useI18n';
import { cardFlagName, formatCount, localizeTopicName, reviewerOpName } from '../../lib/i18n';
import { alert, choose } from '../../lib/confirm';
import {
    gradeForHardwareKey,
    matchesKeyBinding,
    matchesShowAnswerKey,
    normalizeHardwareKey,
    typesCharacter,
} from '../../lib/hardwareKeyboard';
import { BKA_CATALOG_PACK, getBkaCatalogTier } from '../../lib/bkaCatalog';
import { BKA_MANIFEST } from '../../lib/bkaManifest';
import { isCatalogCard, isCatalogNote } from '../../lib/catalogProtection';
import { ActiveElapsedTimer } from '../../lib/activeElapsedTimer';
import { useReviewerDwellTimer } from '../../lib/reviewerDwellTimer';
import { beginStudyActivity } from '../../lib/backupWindow';
import { TimeboxTracker, checkTimeboxAfterAnswer } from '../../lib/timebox';
import {
    cardTapOnlyHidesKeyboard,
    canGradeRevealedCard,
    DEFAULT_ANSWER_TAP_ACTIONS,
    DEFAULT_QUESTION_TAP_ACTIONS,
    reviewTapZoneAt,
    cardFrameTapRatios,
    type WindowRect,
    resolveReviewSwipeAction,
    reviewerAllowsFullScreenBackSwipe,
    type ReviewSwipeGesture,
} from '../../lib/reviewerTouchControls';
import { extractAnkiTtsSegments } from '../../lib/ankiTts';
import { AnkiSpeechQueue } from '../../lib/ankiSpeechQueue';
import {
    answerTimerSeconds,
    estimateStudyMinutes,
    reviewerWaitingTargetMs,
    shouldClearWhiteboardForCard,
    shouldRunAutoAdvance,
} from '../../lib/reviewerTimers';
import { useRouteDeckScope } from '../../hooks/useRouteDeckScope';
import { useNextDeckToStudy } from '../../hooks/useNextDeckToStudy';
import {
    type CardContextCrumb as ContextCrumb,
    deckContextCrumbs,
    deckDescriptionText,
    getDeckOverviewPath,
    hasExplicitStudyScope,
    subjectContextDecks,
} from '../../lib/deckNavigation';
import { isCatalogPurchaseSimulationEnabled } from '../../lib/catalogPurchases';
import {
    answerScrollTarget,
    canUndoReview,
    isReviewerUndoKey,
    normalizeReviewerToolbarPosition,
    reviewerCountsLabel,
    reviewerDeckButtonLabel,
    reviewerStreakLabel,
    reviewerUndoKeys,
    visibleReviewerGrades,
} from '../../lib/reviewerPresentation';
import { MAX_TYPE_ANSWER_CHARS } from '../../lib/typeAnswerBridge';
import {
    advanceQueueAfterAnswer,
    avoidImmediateRepeat,
    cardKeptOnScreen,
    coordinatePostAnswerQueueRefresh,
    countsAfterAnswer,
    keepSessionOrder,
    queueCountBucket,
    queueWithFocusedCard,
    shouldRebuildAfterAnswer,
} from '../../lib/reviewerQueueRefresh';
import { reviewerAddNoteDeckId } from '../../lib/reviewerAddNote';
import { studyDataSettingsKey } from '../../lib/studyDataSettings';
import { KeyRepeatGuard, RevealGradeGuard, isAutoRepeatKey } from '../../lib/reviewerInputGuards';
import { StudyDayWatcher, startNewStudyDay } from '../../lib/studyDayRollover';
import { formatPreviewDelay, localizeButtonTimes } from '../../lib/reviewerIntervalLabels';
import { closeReviewerSurface, openReviewerSurface, type ReviewerSurface } from '../../lib/reviewerSurface';
import { ReviewerTtsLifecycle } from '../../lib/reviewerTtsLifecycle';
import { loadReviewerTtsEnabled, saveReviewerTtsEnabled } from '../../lib/reviewerTtsState';
import {
    captureReviewerOpState,
    reviewerOpChangesScheduling,
    reviewerOpTargetsGone,
    type ReviewerOpChange,
    type ReviewerOpName,
} from '../../lib/reviewerUndo';
import {
    answerUndoCheck,
    undoEntryOp,
    type UndoEntry,
    checkReviewerOpStep,
    commitReviewerOpStep,
    pruneStaleReviewerSteps,
    replayAnswerOptions,
} from '../../lib/reviewerUndoSteps';
import { parseDueRange, setSelectedDueDate } from '../../lib/browserSelection';
import { canonifyTags, sameTagSet } from '../../lib/noteTags';
import { longPressHaptic } from '../../lib/haptics';
import { parseNotePayload, studyCardHomeDeckId } from '../../lib/studyCardRows';

/** Web-only tooltip via HTML title attribute */
function webTitle(text: string): Record<string, string> {
    return Platform.OS === 'web' ? { title: text } : {};
}

/**
 * Default filtered-deck names are persisted, so a deck created while the app was in English
 * can later appear in a Turkish reviewer. Translate only Anki's generated prefix; user-chosen
 * deck names remain untouched.
 */
function localizeFilteredDeckDisplayName(displayName: string, locale: 'tr' | 'en'): string {
    const localizedPrefix = locale === 'tr' ? 'Filtrelenmiş Deste' : 'Filtered Deck';
    return displayName.replace(
        /^(?:Filtered Deck|Filtrelenmiş Deste)(?=\s|$)/i,
        localizedPrefix,
    );
}

/** Corner radius of the card frame; the whiteboard canvas is clipped to the same shape. */
const CARD_FRAME_RADIUS = 20;

/**
 * Smallest frame the card document is given. The card panel sets the card's own minimum height
 * and centres a short document inside it, so the document itself only needs room for a line.
 */
const CARD_DOCUMENT_MIN_HEIGHT = 32;

/** Space left above the answer when the reviewer scrolls to it, so the divider stays visible. */
const ANSWER_ANCHOR_MARGIN = 12;

/** How long a reported answer anchor may still move the scroll view once it has arrived. */
const ANSWER_ANCHOR_TTL_MS = 1500;
// How long the × after an Again answer stays, its entrance and exit included.
const ANSWER_FEEDBACK_MS = 550;

// Study-ahead passes survive the study screen unmounting (hopping to another deck via the
// deck list and back). A pass is consumed by answering its card — never by navigation.
let persistedStudyAheadIds: number[] = [];

/** Mounted only while the corresponding preference is enabled. */
function KeepAwakeGuard() {
    useKeepAwake();
    return null;
}

type QueueStats = { newCount: number; learningCount: number; reviewCount: number };

type QueueBuildOptions = {
    /** New cards introduced today, when the caller has just re-read the day's numbers. */
    newCardsStudiedToday?: number;
    /** Start counting answers towards the next rebuild again. Defaults to true. */
    resetCounter?: boolean;
    /** Keep the card on screen, and an answer being read, in front of the rebuilt queue. */
    preserveCurrent?: boolean;
    /**
     * Keep dealing the main queue in the order this session has been dealing it, as Anki does
     * between answers (`keepSessionOrder`). Off for anything that changed cards, decks or options,
     * after which Anki builds its queue afresh.
     */
    keepOrder?: boolean;
    /** The card just answered, when this build follows the answer straight away. */
    answeredCardId?: number;
};

/**
 * Today's session numbers, always derived from the review log. The revlog is the durable
 * source of truth, so these survive restarts, OS sleep and multiple tabs — a cached blob
 * (the old approach) silently zeroed on any state loss.
 */
function readTodaySessionStats(rolloverHour: number): SessionStats {
    const today = getTodayAnswerStats(rolloverHour);
    return {
        reviewed: today.reviewed,
        correct: today.passed,
        wrong: today.failed,
        startTime: Date.now(),
        newCardsToday: today.newCardsIntroduced,
        date: todayLocalYMD(undefined, rolloverHour),
    };
}

export default function StudyScreen() {
    const { t, l, locale } = useI18n();
    const { settings } = useAppSettings();
    const {
        collectionVersion,
        invalidateCollection,
        getStudyQueueRevision,
        markSchedulingStale,
    } = useCollectionInvalidation();
    const { selectedSubject, setSelectedSubject, selectedTopic, setSelectedTopic, setActiveDeckName } = useStudyScope();
    const setStudyPosition = useSetStudyPosition();
    const params = useLocalSearchParams();
    const pathname = usePathname();
    const router = useRouter();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { width, height: windowHeight } = useWindowDimensions();
    const isCompact = width < 600;
    const isNarrowToolbar = width < 360;
    const routeSelectedDeckName = typeof params.deck === 'string' ? params.deck : null;
    // The URL/deep link chooses the initial study scope. Switching decks from the reviewer is a
    // queue-scope change on this screen, not a new navigation entry.
    const [selectedDeckName, setSelectedDeckName] = useRouteDeckScope(routeSelectedDeckName);
    const routeSubject = typeof params.subject === 'string' ? params.subject : null;
    const routeTopic = typeof params.topic === 'string' ? params.topic : null;
    const isAllStudyScope = params.all === '1' || params.scope === 'all';
    const hasStudyScope = hasExplicitStudyScope(
        params,
        selectedSubject,
        selectedTopic,
        selectedDeckName,
    );

    useEffect(() => {
        if (routeSubject) {
            setSelectedSubject(routeSubject);
            setSelectedTopic(routeTopic);
        } else if (routeSelectedDeckName || isAllStudyScope) {
            setSelectedSubject(null);
            setSelectedTopic(null);
        }
    }, [routeSubject, routeTopic, routeSelectedDeckName, isAllStudyScope, setSelectedSubject, setSelectedTopic]);
    const colors = useThemeColors();
    // The board keeps one pen per theme, so a pen picked on a white card is not lost on a dark one.
    const isDarkTheme = useIsDarkTheme();
    const styles = useMemo(() => createStyles(colors, isCompact), [colors, isCompact]);
    const [reviewerSurface, setReviewerSurface] = useState<ReviewerSurface>('none');
    const toolsMenuVisible = reviewerSurface === 'tools';
    const flagMenuVisible = reviewerSurface === 'flag';
    // Anki whiteboard: an ink layer over the card, enabled from the reviewer overflow menu.
    // Clear/save/undo run through this ref so the same menu can drive the drawing tools.
    const [whiteboardActive, setWhiteboardActive] = useState(false);
    const [whiteboardStylusOnly, setWhiteboardStylusOnly] = useState(false);
    const [whiteboardHasContent, setWhiteboardHasContent] = useState(false);
    const [whiteboardToolbarHeight, setWhiteboardToolbarHeight] = useState(0);
    const whiteboardRef = useRef<WhiteboardHandle>(null);
    const [whiteboardDeckState, setWhiteboardDeckState] = useState<WhiteboardDeckState>(
        DEFAULT_WHITEBOARD_DECK_STATE,
    );
    const whiteboardDeckStateRef = useRef(whiteboardDeckState);
    /** Card the ink on the board was drawn over, so a queue gap is not mistaken for a new card. */
    const inkedCardIdRef = useRef<number | null>(null);
    const whiteboardActiveRef = useRef(whiteboardActive);
    whiteboardActiveRef.current = whiteboardActive;
    const whiteboardHasContentRef = useRef(whiteboardHasContent);
    whiteboardHasContentRef.current = whiteboardHasContent;
    const whiteboardStylusOnlyRef = useRef(whiteboardStylusOnly);
    whiteboardStylusOnlyRef.current = whiteboardStylusOnly;
    // AnkiDroid-compatible whole-card TTS. Explicit Anki TTS regions take precedence; otherwise
    // only visible learner text is read (never stylesheet or script contents).
    const [voicePlaybackEnabled, setVoicePlaybackEnabled] = useState(loadReviewerTtsEnabled);
    // Tapping the header opens a deck picker (Anki's "Select deck"), switching what's being studied.
    const [deckPickerVisible, setDeckPickerVisible] = useState(false);
    const [catalogUnlockVisible, setCatalogUnlockVisible] = useState(false);
    const [customStudyOpen, setCustomStudyOpen] = useState(false);
    const [filteredOptionsDeck, setFilteredOptionsDeck] = useState<Deck | null>(null);

    const [sessionStats, setSessionStats] = useState<SessionStats>({
        reviewed: 0,
        correct: 0,
        wrong: 0,
        startTime: Date.now(),
        newCardsToday: 0,
        date: todayLocalYMD(),
    });
    const [streak, setStreak] = useState<StudyStreak>({ current: 0, studiedToday: false, best: 0 });
    const [queue, setQueue] = useState<StudyCard[]>([]);
    const [currentCard, setCurrentCard] = useState<StudyCard | null>(null);
    const [showingAnswer, setShowingAnswer] = useState(false);
    const [typedAnswer, setTypedAnswer] = useState('');
    // The first option picked on a multiple-choice card; a later change of mind does not count.
    const [optionPick, setOptionPick] = useState<string | null>(null);
    const handleOptionPick = useCallback((letter: string) => setOptionPick((current) => current ?? letter), []);
    const [answerFeedback, setAnswerFeedback] = useState<{ nonce: number } | null>(null);
    // Anki's "Card was a leech." after the answer that made the card a leech.
    const [leechNotice, setLeechNotice] = useState<ReviewerLeechNoticeState | null>(null);
    const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
    const [redoStack, setRedoStack] = useState<UndoEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [nextLearningDue, setNextLearningDue] = useState<number | null>(null);
    const [countdown, setCountdown] = useState('');
    const [queueStats, setQueueStats] = useState<QueueStats>({ newCount: 0, learningCount: 0, reviewCount: 0 });
    const [heldBackReviewCount, setHeldBackReviewCount] = useState(0);
    const [upcomingCardsCount, setUpcomingCardsCount] = useState(0);
    const totalDeckCards = useMemo(() => {
        try {
            return getDeckTotalCardCount(selectedDeckName);
        } catch {
            return 0;
        }
    }, [selectedDeckName, collectionVersion]);
    // The deck the empty and finished states act on: Rebuild, Unbury and Custom Study need it.
    const emptyStateDeck = useMemo(() => {
        try {
            return selectedDeckName ? getDeckByName(selectedDeckName) ?? null : null;
        } catch {
            return null;
        }
    }, [selectedDeckName, collectionVersion]);
    // The finished screen ends on a next step: the next deck that still has cards today.
    const nextDeck = useNextDeckToStudy(selectedDeckName, !loading && !currentCard, `${collectionVersion}:${sessionStats.reviewed}`, settings);
    const buriedInDeck = useMemo(() => {
        if (!emptyStateDeck) return 0;
        try {
            return getBuriedCountForDeck(emptyStateDeck.id);
        } catch {
            return 0;
        }
    }, [emptyStateDeck, collectionVersion]);
    const lastDeckIdRef = useRef<number | null>(null);
    const lastStudiedDeckNameRef = useRef<string | null>(null);
    useEffect(() => {
        if (currentCard?.deckId) {
            lastDeckIdRef.current = currentCard.deckId;
            const cardDeck = getDeck(currentCard.deckId);
            if (cardDeck?.name) {
                lastStudiedDeckNameRef.current = cardDeck.name;
            }
        }
    }, [currentCard?.deckId]);

    useEffect(() => {
        if (selectedDeckName) {
            lastStudiedDeckNameRef.current = selectedDeckName;
        }
    }, [selectedDeckName]);

    const targetDeckId = useMemo(() => {
        if (selectedDeckName) {
            const deck = getDeckByName(selectedDeckName);
            if (deck) return deck.id;
        }
        if (lastDeckIdRef.current) {
            return lastDeckIdRef.current;
        }
        const regularDecks = getAllDecks().filter((d) => !d.isFiltered);
        return regularDecks[0]?.id ?? 1;
    }, [selectedDeckName, collectionVersion]);
    // Anki's on-screen answer timer (a deck option) and the pace its ETA sibling is built on.
    const [answerSeconds, setAnswerSeconds] = useState(0);
    // Auto Advance's "show reminder" action: a nudge in the status bar, never a grade.
    const [autoAdvanceReminder, setAutoAdvanceReminder] = useState(false);
    const [averageAnswerMs, setAverageAnswerMs] = useState<number | null>(null);
    // One-shot "study ahead" snapshot: card ids captured at button-press time, served
    // regardless of their step timer (Anki's learn-ahead, but user-triggered). Each id is
    // dropped the moment that card is answered, so it can resurface at most once per press.
    // Backed by a module-level copy so leaving the reviewer and returning does not lose the pass.
    // Queue builds read the ids from a ref, so the rebuild straight after an answer already leaves
    // that card's id out; a press of the button (a new pass) builds the queue afresh.
    const studyAheadIdsRef = useRef<number[]>(persistedStudyAheadIds);
    const [studyAheadPass, setStudyAheadPass] = useState(0);
    const setStudyAheadCardIds = useCallback((updater: (prev: number[]) => number[]) => {
        const next = updater(studyAheadIdsRef.current);
        studyAheadIdsRef.current = next;
        persistedStudyAheadIds = next;
    }, []);
    const sessionStatsRef = useRef(sessionStats);
    const currentCardRef = useRef<StudyCard | null>(null);
    const queueRef = useRef<StudyCard[]>([]);
    const previousDeckScopeRef = useRef<string | null>(selectedDeckName);
    const answersSinceRefreshRef = useRef(0);
    const scheduledRefreshRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    // Blocks re-entry while an answer/undo is committing, so a double tap or a
    // held-down grade key cannot rate the same card twice.
    const isMutatingRef = useRef(false);
    const lastGradeTapAtRef = useRef(0);
    // A double tap on Show Answer must not grade the card with its second tap (CAL-9), and a held
    // hardware key must not keep answering (CAL-10).
    const revealGradeGuardRef = useRef(new RevealGradeGuard());
    const nativeKeyRepeatGuardRef = useRef(new KeyRepeatGuard());
    const appIsActiveRef = useRef(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
    const [appForegrounded, setAppForegrounded] = useState(appIsActiveRef.current);
    const [reviewerFocused, setReviewerFocused] = useState(false);
    const autoAdvanceInteractionRef = useRef({ focused: false, foregrounded: appForegrounded, surfaceOpen: false });
    autoAdvanceInteractionRef.current = { focused: reviewerFocused, foregrounded: appForegrounded,
        surfaceOpen: toolsMenuVisible || flagMenuVisible || deckPickerVisible || catalogUnlockVisible || customStudyOpen };
    const autoAdvanceBlocked = !reviewerFocused || !appForegrounded || autoAdvanceInteractionRef.current.surfaceOpen || whiteboardActive;
    const answerTimerRef = useRef(new ActiveElapsedTimer(Date.now(), appIsActiveRef.current));
    const timeboxTrackerRef = useRef(new TimeboxTracker(Date.now()));
    // Auto Advance measures each SIDE, not the whole card, so it needs its own clock.
    const autoAdvanceTimerRef = useRef(new ActiveElapsedTimer(Date.now(), appIsActiveRef.current));
    const nativeShortcutCaptureRef = useRef<TextInput>(null);
    // Undo has no entry in the key-binding settings, so it takes only the default keys the
    // learner has not claimed for bury, suspend, mark or replay.
    const undoKeys = useMemo(() => reviewerUndoKeys(settings.keyBindings), [settings.keyBindings]);
    // Anki labels Undo and Redo with the operation they act on, so the learner can see whether
    // the next Undo unburies a card or takes back an answer.
    const undoOp = undoEntryOp(undoStack[undoStack.length - 1]);
    const redoOp = undoEntryOp(redoStack[redoStack.length - 1]);
    const undoOpLabel = undoOp ? reviewerOpName(locale, undoOp) : null;
    const redoOpLabel = redoOp ? reviewerOpName(locale, redoOp) : null;
    const nativeTypeAnswerRef = useRef<TextInput>(null);
    const reviewerScrollRef = useRef<ScrollView>(null);
    const [fallbackTapSurface, setFallbackTapSurface] = useState({ width: 1, height: 1 });

    useEffect(() => {
        sessionStatsRef.current = sessionStats;
    }, [sessionStats]);

    useEffect(() => {
        currentCardRef.current = currentCard;
    }, [currentCard]);

    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    // A local deck switch replaces the queue exactly as the old route remount did. Do not carry
    // an exposed answer, whiteboard stroke or undo history into a different deck.
    useEffect(() => {
        if (previousDeckScopeRef.current === selectedDeckName) return;
        previousDeckScopeRef.current = selectedDeckName;
        setQueue([]);
        setCurrentCard(null);
        setShowingAnswer(false);
        setTypedAnswer('');
        setOptionPick(null);
        setUndoStack([]);
        setRedoStack([]);
        setWhiteboardHasContent(false);
        // The overlay now outlives an empty queue, so the ink has to be dropped explicitly here.
        // A deck switch is the one place it should go: the drawing belongs to the card it was made
        // over, and that card is no longer in the queue.
        whiteboardRef.current?.clear();
        inkedCardIdRef.current = null;
    }, [selectedDeckName]);

    // AnkiDroid stores the board's on/off state, stylus-only choice and pen colour per deck (MetaDB
    // `whiteboardState`), so a deck the learner left the board switched on for has it switched on
    // again on return. Keyed on the deck rather than on the scope change, so the first deck opened
    // in a session is restored too. Only the ink is not restored: it belonged to a card that is no
    // longer in front of them. Held until the collection is open, or the read would find no row and
    // settle on the defaults for good.
    const restoredWhiteboardDeckIdRef = useRef<number | null>(null);
    useEffect(() => {
        if (loading || restoredWhiteboardDeckIdRef.current === targetDeckId) return;
        restoredWhiteboardDeckIdRef.current = targetDeckId;
        const restored = loadWhiteboardDeckState(targetDeckId);
        whiteboardDeckStateRef.current = restored;
        setWhiteboardDeckState(restored);
        setWhiteboardActive(restored.enabled);
        setWhiteboardStylusOnly(restored.stylusOnly);
    }, [loading, targetDeckId]);

    // Per-card review time and Auto Advance pause when the app is inactive. Timebox intentionally
    // uses wall-clock time, matching Anki's reviewer-scoped blocks.
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            const active = nextState === 'active';
            const now = Date.now();
            appIsActiveRef.current = active;
            setAppForegrounded(active);
            answerTimerRef.current.setActive(active, now);
            autoAdvanceTimerRef.current.setActive(active && !whiteboardActiveRef.current && autoAdvanceInteractionRef.current.focused && !autoAdvanceInteractionRef.current.surfaceOpen, now);
        });
        return () => subscription.remove();
    }, []);

    // Publish the shown card's course/topic so the sidebar highlight follows the queue
    // card by card; cleared when the queue empties or the screen is left.
    useEffect(() => {
        setStudyPosition(currentCard
            ? { subject: currentCard.subject, topic: currentCard.topic }
            : null);
    }, [currentCard?.cardId, setStudyPosition]);

    useEffect(() => () => setStudyPosition(null), [setStudyPosition]);

    // Anki tracks a "current deck"; deck-aware screens (stats, the sidebar's course list) and
    // the "add to current deck" mode default to it. It follows the deck the learner *chose*,
    // never the subdeck the queue happens to be serving: in Anki only selecting a deck makes it
    // current, so studying a parent must not start filing new cards into one of its children.
    // The reviewer's own deck picker gets the queue's deck through `activeStudyDeckName` instead.
    useEffect(() => {
        if (selectedDeckName) setActiveDeckName(selectedDeckName);
    }, [selectedDeckName, setActiveDeckName]);

    // The weekly collection snapshot reads every table in one synchronous pass. Hold it while
    // this screen is the one in front of the learner; it runs as soon as focus moves away, or
    // when the app leaves the foreground. Focus rather than mount: the reviewer stays mounted
    // underneath Settings and the editor, and a backup must not be blocked by a hidden screen.
    useFocusEffect(useCallback(() => {
        if (!hasStudyScope) return;
        return beginStudyActivity();
    }, [hasStudyScope]));

    // Anki resolves limits per deck: studying a deck uses that deck's daily limits (plus any
    // "today only" boost), and a filtered / custom-study deck is exempt from daily limits.
    const scopeSettings = useMemo(
        () => studyScopeSettings(settings, selectedDeckName),
        [selectedDeckName, settings, collectionVersion],
    );

    // Filtered deck with "reschedule" off => Anki preview mode: answers never touch cards.
    const previewMode = useMemo(() => {
        if (!selectedDeckName) return false;
        const deck = getDeckByName(selectedDeckName);
        return Boolean(deck?.isFiltered && deck.reschedule === false);
    }, [selectedDeckName, collectionVersion]);

    // Entering a different study scope or changing the preference starts a new reviewer block.
    // Continue resets the same tracker after the checkpoint choice below.
    useEffect(() => {
        timeboxTrackerRef.current.reset(Date.now());
    }, [selectedSubject, selectedTopic, selectedDeckName, settings.timeboxMinutes]);

    /** The card the next queue build must put on screen: the one an undo just took back. */
    const focusCardIdRef = useRef<number | null>(null);
    /** When the first learning card not yet in front comes due; Anki shows it next from then on. */
    const learningComesDueAtRef = useRef<number | null>(null);
    /** The learning cards the last build dealt after its main queue, inside the learn-ahead limit. */
    const learningAheadIdsRef = useRef<ReadonlySet<number>>(new Set());
    const buildQueue = useCallback((options: QueueBuildOptions = {}) => {
        const { newCardsStudiedToday, resetCounter = true, preserveCurrent = false, keepOrder = false, answeredCardId } = options;
        if (scheduledRefreshRef.current) {
            clearTimeout(scheduledRefreshRef.current);
            scheduledRefreshRef.current = null;
        }

        // Deck scope charges the deck's own allotment (Anki tracks new intake per deck);
        // other scopes fall back to the day's global introduced-count.
        const studiedToday = selectedDeckName
            ? getNewCardsIntroducedTodayInDeck(selectedDeckName, settings.dayRolloverHour)
            : newCardsStudiedToday ?? sessionStatsRef.current.newCardsToday ?? 0;

        const result = getStudyQueue({
            settings: scopeSettings,
            selectedSubject,
            selectedTopic,
            selectedDeckName,
            newCardsStudiedToday: studiedToday,
            extraLearningCardIds: studyAheadIdsRef.current,
        });

        // A preview deck keeps its finished cards and their waiting delays on the deck itself,
        // so the queue it builds already leaves them out.
        const ordered = keepOrder
            ? keepSessionOrder(queueRef.current, result.cards, result.mainQueue)
            : result.cards;
        const sessionCards = answeredCardId === undefined
            ? ordered
            : avoidImmediateRepeat(ordered, result.mainQueue, answeredCardId);

        // Undo brings the card it took back to the screen, as Anki's reviewer does, instead of
        // whatever the rebuilt queue happens to start with (CAL-4).
        const focusId = focusCardIdRef.current;
        focusCardIdRef.current = null;
        const focused = focusId === null ? null : queueWithFocusedCard(
            sessionCards,
            focusId,
            () => getStudyCardById(focusId, scopeSettings),
        );

        // Background refreshes must not yank the card the user is looking at (or hide the
        // answer they are reading) — keep it in front, as the fresh build has it, and merge the
        // fresh queue behind it. Ink on the whiteboard is unsaved work belonging to the card it was
        // drawn over, so a card that merely left the fresh queue (a learning step moving past the
        // learn-ahead window, say) stays too, while it still exists and can be studied.
        const active = preserveCurrent ? currentCardRef.current : null;
        const kept = focused ? null : cardKeptOnScreen({
            current: active,
            sessionCards,
            whiteboardOn: whiteboardActiveRef.current,
            hasInk: whiteboardHasContentRef.current,
            reload: () => (active ? getStudyCardById(active.cardId, scopeSettings) : null),
        });

        let nextQueue: StudyCard[];
        if (focused) {
            nextQueue = focused;
            setCurrentCard(focused[0]);
            setShowingAnswer(false);
        } else if (kept) {
            nextQueue = [kept, ...sessionCards.filter((card) => card.cardId !== kept.cardId)];
            // The same card, so its revealed answer and its clocks stay as they are.
            setCurrentCard(kept);
        } else {
            nextQueue = sessionCards;
            setCurrentCard(sessionCards.length > 0 ? sessionCards[0] : null);
            setShowingAnswer(false);
        }
        setQueue(nextQueue);
        // A second build before the next render must start from this one.
        queueRef.current = nextQueue;

        setNextLearningDue(result.nextLearningDue);
        learningComesDueAtRef.current = result.learningComesDueAt;
        learningAheadIdsRef.current = new Set(result.cards.slice(result.mainQueue.end).map((card) => card.cardId));
        setQueueStats(result.stats);
        setHeldBackReviewCount(result.heldBackReviewCount);
        setUpcomingCardsCount(result.upcomingCardsCount);

        if (resetCounter) {
            answersSinceRefreshRef.current = 0;
        }
    }, [settings, scopeSettings, previewMode, selectedSubject, selectedTopic, selectedDeckName]);

    const scheduleFullRefresh = useCallback((delayMs: number, newCardsStudiedToday?: number) => {
        if (scheduledRefreshRef.current) {
            clearTimeout(scheduledRefreshRef.current);
        }

        scheduledRefreshRef.current = setTimeout(() => {
            buildQueue({ newCardsStudiedToday, preserveCurrent: true, keepOrder: true });
            scheduledRefreshRef.current = null;
        }, delayMs);
    }, [buildQueue]);

    const refreshSessionStats = useCallback(() => {
        try {
            const fresh = readTodaySessionStats(settings.dayRolloverHour);
            sessionStatsRef.current = fresh;
            setSessionStats(fresh);
            setStreak(getStudyStreak(settings.dayRolloverHour));
            setAverageAnswerMs(getAverageAnswerMs(settings.dayRolloverHour));
            return fresh;
        } catch (e) {
            console.warn('[Study] session stats refresh failed:', e);
            return sessionStatsRef.current;
        }
    }, [settings.dayRolloverHour]);

    useEffect(() => {
        if (!hasStudyScope) return;
        refreshSessionStats();
        setLoading(false);
    }, [hasStudyScope, refreshSessionStats]);

    const queueSettingsKey = studyDataSettingsKey(settings);

    // A new study session: a different deck/scope, scheduling preferences, or a study-ahead pass.
    // It follows those inputs rather than `buildQueue` itself, whose identity also changes with
    // every collection change; the effect below decides what such a change does to the queue.
    const buildQueueRef = useRef(buildQueue);
    buildQueueRef.current = buildQueue;
    useEffect(() => {
        if (!hasStudyScope || loading) return;
        buildQueueRef.current();
    }, [hasStudyScope, loading, queueSettingsKey, selectedSubject, selectedTopic, selectedDeckName, studyAheadPass]);

    // Rebuild when data changes elsewhere (card created/edited, import, restore) so a
    // just-created card appears immediately instead of waiting for the fallback timer.
    // preserveCurrent keeps the card being studied in place. A change that left cards, decks and
    // options alone (a note's text or tags, a flag) keeps the session's order, as Anki keeps its
    // queue then; any other change builds the queue afresh, as Anki does.
    const lastCollectionVersionRef = useRef(collectionVersion);
    const lastStudyQueueRevisionRef = useRef(getStudyQueueRevision());
    useEffect(() => {
        if (!hasStudyScope || loading || collectionVersion === lastCollectionVersionRef.current) return;
        lastCollectionVersionRef.current = collectionVersion;
        const studyQueueRevision = getStudyQueueRevision();
        const keepOrder = studyQueueRevision === lastStudyQueueRevisionRef.current;
        lastStudyQueueRevisionRef.current = studyQueueRevision;
        // Steps whose rows were deleted elsewhere (Browser, editor, deck delete) can never be
        // applied again; drop them, and what lies behind them, before the learner reaches them.
        const isGone = (entry: UndoEntry) => (entry.kind === 'op' ? reviewerOpTargetsGone(entry) : !getAnkiCard(entry.cardId));
        setUndoStack((prev) => pruneStaleReviewerSteps(prev, isGone));
        setRedoStack((prev) => pruneStaleReviewerSteps(prev, isGone));
        buildQueue({ resetCounter: false, preserveCurrent: true, keepOrder });
    }, [hasStudyScope, collectionVersion, loading, buildQueue, getStudyQueueRevision]);

    useEffect(() => () => {
        if (scheduledRefreshRef.current) {
            clearTimeout(scheduledRefreshRef.current);
            scheduledRefreshRef.current = null;
        }
    }, []);

    // Periodic fallback refresh to keep queue/stat drift bounded. Also re-reads the
    // day's numbers so waking from sleep or crossing the rollover self-corrects.
    useEffect(() => {
        if (!hasStudyScope || loading) return;

        const timer = setInterval(() => {
            if (isMutatingRef.current) return;
            refreshSessionStats();
            buildQueue({ resetCounter: false, preserveCurrent: true, keepOrder: true });
        }, 45000);

        return () => clearInterval(timer);
    }, [hasStudyScope, loading, buildQueue, refreshSessionStats]);

    // Studying past the rollover starts the new day here as well: buried cards come back,
    // yesterday's "today only" limits stop applying and the previous day's undo history goes.
    const onNewStudyDayRef = useRef<() => void>(() => {});
    onNewStudyDayRef.current = () => {
        startNewStudyDay(settings.dayRolloverHour);
        setUndoStack([]);
        setRedoStack([]);
        invalidateCollection();
        refreshSessionStats();
        // The card being studied when the day turns is still the learner's card: it stays on
        // screen with its revealed answer and anything typed into it, as in any other rebuild,
        // unless the new day's queue no longer holds it. Rebuilding from scratch swapped it for
        // the queue's first card and threw the typed answer away.
        buildQueue({ preserveCurrent: true });
    };
    useEffect(() => {
        if (!hasStudyScope) return;
        const watcher = new StudyDayWatcher(settings.dayRolloverHour);
        const timer = setInterval(() => {
            if (isMutatingRef.current || !watcher.check()) return;
            onNewStudyDayRef.current();
        }, 30000);
        return () => clearInterval(timer);
    }, [hasStudyScope, settings.dayRolloverHour]);

    useEffect(() => {
        if (!currentCard) return;
        answerTimerRef.current.reset(Date.now(), appIsActiveRef.current);
        // A new card always starts on the question side, whichever path swapped it in.
        setShowingAnswer(false);
        setTypedAnswer('');
        setOptionPick(null);
    }, [currentCard?.cardId]);

    // Anki reads Timers, Auto Advance and the audio replay rule from the deck the card lives in,
    // not from the deck that was selected to study — a card drawn from a subdeck follows its own
    // deck's preset, and one an imported filtered deck holds follows its home deck's.
    const cardHomeDeckId = currentCard ? studyCardHomeDeckId(currentCard) : null;
    const cardDeckOptions = useMemo(() => {
        const config = cardHomeDeckId !== null
            ? getDeckConfigForDeck(cardHomeDeckId, settings.dayRolloverHour)
            : DEFAULT_DECK_CONFIG;
        return {
            autoPlayAudio: settings.autoPlayAudio && config.autoPlayAudio !== false,
            showTimer: config.showTimer === true,
            maxAnswerSecs: config.maxAnswerSecs,
            stopTimerOnAnswer: config.stopTimerOnAnswer === true,
            secondsToShowQuestion: Math.max(0, config.secondsToShowQuestion ?? 0),
            secondsToShowAnswer: Math.max(0, config.secondsToShowAnswer ?? 0),
            questionAction: config.questionAction ?? 'showAnswer',
            waitForAudio: config.waitForAudio !== false,
            answerAction: config.answerAction ?? 'bury',
            skipQuestionWhenReplayingAnswer: config.skipQuestionWhenReplayingAnswer === true,
            audioPlaybackRate: config.audioPlaybackRate ?? settings.audioPlaybackRate ?? 1.0,
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cardHomeDeckId, settings.dayRolloverHour, settings.audioPlaybackRate, settings.autoPlayAudio, collectionVersion]);

    // The on-screen timer counts the same foreground-only time the review log records, and stops
    // at the deck's maximum answer seconds, exactly as the manual describes. "Stop timer on
    // answer" freezes the reading the moment the back is revealed, so the number the learner
    // sees is their recall time rather than their reading time.
    const timerFrozen = showingAnswer && cardDeckOptions.stopTimerOnAnswer;
    useEffect(() => {
        if (!currentCard || !cardDeckOptions.showTimer) {
            setAnswerSeconds(0);
            return;
        }
        const tick = () => setAnswerSeconds(answerTimerSeconds(
            answerTimerRef.current.elapsed(Date.now()),
            cardDeckOptions.maxAnswerSecs,
        ));
        tick();
        if (timerFrozen) return;
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [currentCard?.cardId, cardDeckOptions.showTimer, cardDeckOptions.maxAnswerSecs, timerFrozen]);

    // Minutes left in today's queue at the learner's recent pace (Anki's ETA next to the counts).
    const remainingMinutes = useMemo(() => {
        if (!settings.showRemainingTime || averageAnswerMs === null) return null;
        return estimateStudyMinutes(queueStats, {
            averageAnswerMs,
            learningStepCount: scopeSettings.learningSteps.length,
        });
    }, [settings.showRemainingTime, averageAnswerMs, queueStats, scopeSettings.learningSteps.length]);

    useEffect(() => {
        if (showingAnswer) revealGradeGuardRef.current.noteRevealed(Date.now());
        else revealGradeGuardRef.current.noteHidden();
    }, [showingAnswer, currentCard?.cardId]);

    useEffect(() => {
        if (!showingAnswer) return;
        // The back replaces the front. Start it at the top even if the learner had scrolled
        // deep into a long question, then let the outer reviewer scroll naturally to grades.
        requestAnimationFrame(() => reviewerScrollRef.current?.scrollTo({ y: 0, animated: false }));
    }, [showingAnswer]);

    const waitingTargetMs = useMemo(() => reviewerWaitingTargetMs({
        hasCard: Boolean(currentCard),
        nextLearningDue,
        upcomingCardsCount,
        nowMs: Date.now(),
        // Anki applies the learn ahead limit in filtered decks too, preview repeats included.
        learnAheadMinutes: scopeSettings.learnAheadMinutes,
        rolloverHour: settings.dayRolloverHour,
    }), [currentCard, nextLearningDue, upcomingCardsCount, settings.dayRolloverHour, scopeSettings.learnAheadMinutes]);

    // Rebuild queue when the next learning card becomes due or day rolls over. The newly due card joins the
    // queue behind the card currently being studied, never replacing it mid-answer.
    useEffect(() => {
        if (!waitingTargetMs) return;
        const delay = Math.max(500, waitingTargetMs - Date.now() + 300);
        if (delay <= 86_400_000) {
            const timer = setTimeout(() => buildQueue({ preserveCurrent: true, keepOrder: true }), delay);
            return () => clearTimeout(timer);
        }
    }, [waitingTargetMs, buildQueue]);

    // Update countdown for waiting state.
    useEffect(() => {
        if (!waitingTargetMs || currentCard) {
            setCountdown('');
            return;
        }

        const update = () => {
            const remaining = Math.max(0, waitingTargetMs - Date.now());
            if (remaining <= 0) {
                buildQueue();
                return;
            }
            const totalSec = Math.ceil(remaining / 1000);
            const hours = Math.floor(totalSec / 3600);
            const min = Math.floor((totalSec % 3600) / 60);
            const sec = totalSec % 60;
            if (hours > 0) {
                setCountdown(`${hours}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`);
            } else if (min > 0) {
                setCountdown(`${min}:${String(sec).padStart(2, '0')}`);
            } else {
                setCountdown(l(`${sec}sn`, `${sec}s`));
            }
        };

        update();
        const timer = setInterval(update, 1000);
        return () => clearInterval(timer);
    }, [waitingTargetMs, currentCard, buildQueue, l]);

    const answerCard = useCallback(async (grade: Grade) => {
        if (!currentCard || isMutatingRef.current) return;
        const now = Date.now();
        const doubleTapGuard = settings.answerDoubleTapMs ?? 200;
        if (now - lastGradeTapAtRef.current < doubleTapGuard) return;
        if (!revealGradeGuardRef.current.canGrade(now, doubleTapGuard)) return;
        lastGradeTapAtRef.current = now;
        isMutatingRef.current = true;

        try {
            if (settings.showAnswerFeedback !== false) {
                try {
                    const Haptics = require('expo-haptics');
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                } catch { /* haptics unavailable */ }
            }
            if (settings.showAnswerFeedback !== false && grade === 1) {
                setAnswerFeedback({ nonce: Date.now() });
            }

            const elapsed = answerTimerRef.current.elapsed(Date.now());

            const activeFilteredDeck = selectedDeckName ? getDeckByName(selectedDeckName) : null;
            const previewDeck = previewMode && activeFilteredDeck?.isFiltered ? activeFilteredDeck : null;
            let result;
            try {
                const previousPreviewDue = previewDeck?.filteredPreviewDue?.[String(currentCard.cardId)] ?? null;
                result = await commitCollectionWrite(() => answerStudyCard(currentCard.cardId, grade, settings, elapsed, {
                    ...(previewDeck
                        ? { preview: { delays: previewDeck.previewDelays } }
                        : { filtered: Boolean(activeFilteredDeck?.isFiltered) }),
                    // The session bookkeeping commits with the answer itself, so a crash can never
                    // leave an answered card unfinished in its filtered deck.
                    inTransaction: (outcome) => {
                        if (previewDeck) {
                            setFilteredPreviewDue(previewDeck.id, currentCard.cardId, outcome.previewDueMs);
                            if (outcome.previewDueMs === null) completeFilteredCard(previewDeck.id, currentCard.cardId);
                        } else if (activeFilteredDeck?.isFiltered && !outcome.isLearning) {
                            completeFilteredCard(activeFilteredDeck.id, currentCard.cardId);
                        }
                    },
                }), (answered) => {
                    undoAnswer(answered.previousAnkiCard, answered.reviewLogId, answered.sideEffects);
                    rebuildLoadBalancer(settings.dayRolloverHour);
                    if (activeFilteredDeck?.isFiltered) restoreFilteredCard(activeFilteredDeck.id, currentCard.cardId);
                    if (previewDeck) setFilteredPreviewDue(previewDeck.id, currentCard.cardId, previousPreviewDue);
                });
            } catch (e) {
                // The card can vanish under us when the collection is replaced (backup restore,
                // import) while this screen holds a stale queue. Resync instead of crashing;
                // the undo stack refers to the old collection, so it must go too.
                console.warn('[Study] answer failed, rebuilding queue:', e);
                if (!getAnkiCard(currentCard.cardId)) {
                    setUndoStack([]);
                    setRedoStack([]);
                    setShowingAnswer(false);
                    buildQueue();
                }
                alert(l('Kayıt başarısız', 'Save failed'), userFacingErrorMessage(e,
                    l('Yanıt kaydedilemedi. Lütfen tekrar dene.', 'Could not save the answer. Please try again.')));
                return;
            }
            // The leech action may have suspended the card, which then leaves the session: say so.
            if (result.leeched) setLeechNotice({ nonce: Date.now(), suspended: result.suspended });

            // A preview answer that set a delay: when the card is due again.
            let previewRequeueAt: number | null = null;
            if (previewDeck) {
                // The deck holds the card back until its delay has run, or retires it when the
                // answer finished its preview, as Anki's preview-repeat queue does.
                const previousDueMs = previewDeck.filteredPreviewDue?.[String(currentCard.cardId)] ?? null;
                previewRequeueAt = result.previewDueMs ?? null;
                const finished = previewRequeueAt === null;

                setRedoStack([]);
                setUndoStack((prev) => [
                    ...prev.slice(-29),
                    {
                        kind: 'answer',
                        cardId: currentCard.cardId,
                        reviewLogId: result.reviewLogId,
                        previousSnapshot: result.previousAnkiCard,
                        sideEffects: result.sideEffects,
                        filteredDeckId: finished ? previewDeck.id : undefined,
                        preview: { deckId: previewDeck.id, delays: previewDeck.previewDelays, previousDueMs },
                        grade,
                        answerTimeMs: elapsed,
                        filtered: true,
                        answeredSnapshot: getAnkiCard(currentCard.cardId) ?? undefined,
                    },
                ]);
            } else {
                // A filtered deck is a build snapshot, not a live saved search. Once a card has
                // finished its learning/relearning steps, retire it from this build so background
                // queue refreshes and app restarts cannot deal the same completed card again.
                const completesFilteredCard = Boolean(activeFilteredDeck?.isFiltered && (
                    result.updatedCard.state.status !== 'learning'
                ));
                // Normal reviews commit to undo stack and revlog.
                setRedoStack([]);
                setUndoStack((prev) => [
                    ...prev.slice(-29),
                    {
                        kind: 'answer',
                        cardId: currentCard.cardId,
                        reviewLogId: result.reviewLogId,
                        previousSnapshot: result.previousAnkiCard,
                        sideEffects: result.sideEffects,
                        filteredDeckId: completesFilteredCard ? activeFilteredDeck?.id : undefined,
                        grade,
                        answerTimeMs: elapsed,
                        filtered: Boolean(activeFilteredDeck?.isFiltered),
                        answeredSnapshot: getAnkiCard(currentCard.cardId) ?? undefined,
                    },
                ]);
            }

            // The answered question is finished with: like AnkiDroid, the board starts clean on
            // the card's next appearance (after Again it would otherwise sit over the question)
            // and its stored ink is dropped instead of piling up for every card ever drawn on.
            if (inkedCardIdRef.current === currentCard.cardId) {
                whiteboardRef.current?.clear();
                setWhiteboardHasContent(false);
            }
            clearCardWhiteboard(targetDeckId, currentCard.cardId);

            // The review log row is already committed, so re-reading it gives exact numbers
            // (reviewed / passed / new-introduced) with no drift to hand-maintain.
            const nextStats = refreshSessionStats();
            // Do not publish a React context update here. Count-heavy screens consume this
            // passive scheduler revision when they become visible again.
            markSchedulingStale();

            // Anki checks Timebox only after a repetition has completed. The answered card stays
            // on screen while the learner chooses, so the next card (and its audio) cannot start
            // behind the checkpoint dialog. The answer's own bookkeeping is done first, so it holds
            // when the learner finishes there.
            const keepStudying = await checkTimeboxAfterAnswer({
                tracker: timeboxTrackerRef.current,
                limitMinutes: settings.timeboxMinutes ?? 0,
                // A study-ahead id is a one-shot pass: once this card has been answered it must
                // earn its way back onto the queue through its own (possibly still-running) timer,
                // not keep resurfacing forever just because it was under the button's window. The
                // pass outlives this screen, so Finish must not leave the id behind either.
                completeRepetition: () => setStudyAheadCardIds((prev) => (
                    prev.includes(currentCard.cardId) ? prev.filter((id) => id !== currentCard.cardId) : prev
                )),
                ask: (checkpoint) => {
                    if (scheduledRefreshRef.current) {
                        clearTimeout(scheduledRefreshRef.current);
                        scheduledRefreshRef.current = null;
                    }
                    return choose(
                        l('Zaman kutusu', 'Timebox'),
                        l(
                            `${checkpoint.minutes} dakikada ${checkpoint.cards} kart çalıştın. Devam yeni bir süre başlatır; Bitir seni deste listesine götürür.`,
                            `You studied ${checkpoint.cards} ${checkpoint.cards === 1 ? 'card' : 'cards'} in ${checkpoint.minutes} ${checkpoint.minutes === 1 ? 'minute' : 'minutes'}. Continue starts a new block; Finish takes you to the deck list.`,
                        ),
                        l('Devam', 'Continue'),
                        l('Bitir', 'Finish'),
                    );
                },
            });
            if (!keepStudying) {
                setShowingAnswer(false);
                router.dismissTo('/decks' as any);
                return;
            }

            // Incremental queue update: pop current card, optionally reinsert if still due now.
            const nowMs = Date.now();

            // Computed outside a state updater: a setter called from inside one runs during the
            // next render, after (and over) whatever the immediate rebuild below just chose.
            // Preview (Anki): a button with a delay brings the card back only once that delay
            // has run, so the card waits on the deck's preview schedule instead of re-entering the
            // queue now. A zero delay — always the case for Easy — retires it from the session.
            const step = advanceQueueAfterAnswer({
                // The ref, not this render's value: the Timebox dialog above awaits, and a
                // background rebuild may have replaced the queue meanwhile.
                queue: queueRef.current,
                answeredCardId: currentCard.cardId,
                updatedCard: result.updatedCard,
                nowMs,
                today: todayLocalYMD(new Date(nowMs), settings.dayRolloverHour),
                learnAheadMs: Math.max(0, scopeSettings.learnAheadMinutes || 0) * 60_000,
                preview: previewMode,
            });
            setQueue(step.queue);
            queueRef.current = step.queue;
            setCurrentCard(step.currentCard);

            // Preview answers leave the card's schedule alone, so the waiting card would be
            // invisible to the in-memory check; its delay has to drive the rebuild timer directly.
            const futureLearningDue = [step.nextLearningDue, previewRequeueAt]
                .filter((value): value is number => value !== null);
            // Only update nextLearningDue if we found future learning cards in memory.
            // When empty, defer to buildQueue which queries the full DB for any learning cards
            // from earlier answers that are no longer in the in-memory queue.
            if (futureLearningDue.length > 0) {
                setNextLearningDue(Math.min(...futureLearningDue));
            }
            const knownLearningDues = [learningComesDueAtRef.current, ...futureLearningDue]
                .filter((value): value is number => value !== null);
            learningComesDueAtRef.current = knownLearningDues.length > 0 ? Math.min(...knownLearningDues) : null;

            // Learning counts up to the learn-ahead limit, as the rebuilt queue counts it: a card
            // waiting on its 10-minute step is today's workload; one moved to a day-long step is not.
            const answeredStatus = currentCard.state.status;
            setQueueStats((prev) => countsAfterAnswer(prev, {
                answeredStatus,
                updatedCard: result.updatedCard,
                nowMs,
                today: todayLocalYMD(new Date(nowMs), settings.dayRolloverHour),
                endOfDayMs: nextRolloverMs(nowMs, settings.dayRolloverHour),
                learnAheadMs: Math.max(0, scopeSettings.learnAheadMinutes || 0) * 60_000,
            }));

            setShowingAnswer(false);
            setTypedAnswer('');
            setOptionPick(null);
            // Reset here as well as in the card-id effect. A single-card queue can
            // immediately deal the same id again after "Again", so its id does not change.
            answerTimerRef.current.reset(Date.now(), appIsActiveRef.current);

            answersSinceRefreshRef.current += 1;
            // Always do a full DB rebuild when the queue empties — the in-memory queue
            // may not contain learning cards from earlier answers that are still waiting.
            coordinatePostAnswerQueueRefresh(
                shouldRebuildAfterAnswer({
                    queueLengthBefore: queue.length,
                    queueLengthAfter: step.queue.length,
                    answersSinceRebuild: answersSinceRefreshRef.current,
                    learningComesDueAt: learningComesDueAtRef.current,
                    nextCardIsLearningAhead: step.currentCard !== null
                        && learningAheadIdsRef.current.has(step.currentCard.cardId),
                    nowMs,
                }),
                {
                    refreshImmediately: () => buildQueue({
                        newCardsStudiedToday: nextStats.newCardsToday,
                        keepOrder: true,
                        answeredCardId: currentCard.cardId,
                    }),
                    scheduleDeferredRefresh: () => scheduleFullRefresh(15000, nextStats.newCardsToday),
                },
            );
        } finally {
            isMutatingRef.current = false;
        }
    }, [
        currentCard,
        settings,
        scopeSettings.learnAheadMinutes,
        previewMode,
        selectedDeckName,
        buildQueue,
        markSchedulingStale,
        queue.length,
        scheduleFullRefresh,
        refreshSessionStats,
        l,
        router,
        targetDeckId,
    ]);

    useEffect(() => {
        if (!answerFeedback) return;
        const timer = setTimeout(() => setAnswerFeedback(null), ANSWER_FEEDBACK_MS);
        return () => clearTimeout(timer);
    }, [answerFeedback]);

    useEffect(() => {
        if (!leechNotice) return;
        const timer = setTimeout(() => setLeechNotice(null), 3500);
        return () => clearTimeout(timer);
    }, [leechNotice]);

    /**
     * Step across a non-answer operation in either direction.
     *
     * Undo and redo are the same write with the two snapshot sides swapped, so both share this.
     * An action that changed scheduling re-gathers the queue the way Anki's reviewer does after
     * an operation that touched the study queues; one that only changed a note redraws the card
     * in place, leaving a revealed answer revealed.
     */
    const applyReviewerOp = useCallback(async (change: ReviewerOpChange, direction: 'undo' | 'redo'): Promise<boolean> => {
        // A step whose card was rescheduled elsewhere is refused whole: restoring part of its
        // scheduling would write a card state no answer could produce.
        const check = checkReviewerOpStep(change, direction);
        if (check !== 'ok') {
            setUndoStack([]);
            setRedoStack([]);
            if (check === 'conflict') {
                alert(
                    direction === 'undo' ? l('Geri alınamadı', 'Cannot undo') : l('Yinelenemedi', 'Cannot redo'),
                    l('Bu kart sonradan başka bir yerde yeniden zamanlandı. Geri alma geçmişi temizlendi.',
                        'This card was rescheduled elsewhere afterwards. The undo history was cleared.'),
                );
            }
            buildQueue({ resetCounter: false, preserveCurrent: true });
            return false;
        }
        // One savepoint holds every row of the step, and only a flushed write moves it between
        // the stacks; a failure leaves the step where it was so it can be tried again.
        await commitReviewerOpStep(change, direction);
        invalidateCollection({ keepsStudyQueue: !reviewerOpChangesScheduling(change) });
        if (reviewerOpChangesScheduling(change)) {
            // Undoing a bury or suspend shows that card again.
            if (direction === 'undo' && change.before.cards.length > 0) focusCardIdRef.current = change.before.cards[0].id;
            markSchedulingStale();
            buildQueue({ resetCounter: false, preserveCurrent: true });
        }
        return true;
    }, [invalidateCollection, markSchedulingStale, buildQueue, l]);

    const refuseStaleAnswerStep = useCallback((check: 'gone' | 'conflict', direction: 'undo' | 'redo') => {
        console.warn(`[Study] ${direction} target ${check}, clearing stale undo stack.`);
        setUndoStack([]);
        setRedoStack([]);
        if (check === 'conflict') {
            alert(
                l('Geri alınamadı', 'Cannot undo'),
                l('Bu kart sonradan başka bir yerde yeniden zamanlandı. Geri alma geçmişi temizlendi.',
                    'This card was rescheduled elsewhere afterwards. The undo history was cleared.'),
            );
        }
        buildQueue();
    }, [buildQueue, l]);

    const undoLast = useCallback(async () => {
        // Same re-entrancy guard as answerCard: repeated Ctrl+Z presses would pop two
        // stack entries while actually undoing the same answer twice.
        if (undoStack.length === 0 || isMutatingRef.current) return;
        isMutatingRef.current = true;
        // The notice describes the answer being taken back: an undone leech is no longer suspended.
        setLeechNotice(null);

        try {
            const undo = undoStack[undoStack.length - 1];

            if (undo.kind === 'op') {
                if (await applyReviewerOp(undo, 'undo')) {
                    setUndoStack((prev) => prev.slice(0, -1));
                    setRedoStack((prev) => [...prev.slice(-29), undo]);
                }
                return;
            }

            // If the collection was replaced (backup restore, import) the snapshot belongs to
            // a card that no longer exists — drop the stale stack instead of resurrecting it.
            // A card rescheduled elsewhere since the answer is refused the same way.
            const check = answerUndoCheck(undo.cardId, undo.answeredSnapshot);
            if (check !== 'ok') {
                refuseStaleAnswerStep(check, 'undo');
                return;
            }

            // One transaction takes back the card, its review-log row, the siblings this answer
            // buried and any leech tag it added — Anki's single "Undo Answer Card" operation.
            await commitCollectionWrite(() => {
                undoAnswer(undo.previousSnapshot, undo.reviewLogId, undo.sideEffects);
                if (undo.filteredDeckId) restoreFilteredCard(undo.filteredDeckId, undo.cardId);
                if (undo.preview) setFilteredPreviewDue(undo.preview.deckId, undo.cardId, undo.preview.previousDueMs);
            });
            setUndoStack((prev) => prev.slice(0, -1));
            setRedoStack((prev) => [...prev.slice(-29), undo]);

            // Deleting the revlog row already reverted the day's numbers; re-read them.
            focusCardIdRef.current = undo.cardId;
            const restoredStats = refreshSessionStats();
            markSchedulingStale();
            // Anki puts the card back on top of the queue it had, without building it again.
            buildQueue({ newCardsStudiedToday: restoredStats.newCardsToday, keepOrder: true });
        } catch (error) {
            alert(l('Kayıt başarısız', 'Save failed'), userFacingErrorMessage(error,
                l('Geri alma kaydedilemedi. Lütfen tekrar dene.', 'Could not save undo. Please try again.')));
        } finally {
            isMutatingRef.current = false;
        }
    }, [undoStack, buildQueue, markSchedulingStale, refreshSessionStats, applyReviewerOp, refuseStaleAnswerStep, l]);

    const redoLast = useCallback(async () => {
        if (redoStack.length === 0 || isMutatingRef.current) return;
        isMutatingRef.current = true;

        try {
            const redo = redoStack[redoStack.length - 1];

            if (redo.kind === 'op') {
                if (await applyReviewerOp(redo, 'redo')) {
                    setRedoStack((prev) => prev.slice(0, -1));
                    setUndoStack((prev) => [...prev.slice(-29), redo]);
                }
                return;
            }

            // Redo replays the answer on the card as undo left it; anything else means the card
            // moved on in the meantime.
            const redoCheck = answerUndoCheck(redo.cardId, redo.previousSnapshot);
            if (redoCheck !== 'ok') {
                refuseStaleAnswerStep(redoCheck, 'redo');
                return;
            }

            // The replayed answer keeps the filtered context of the original one, so an early
            // review in a filtered deck is scheduled (and logged) as early again.
            const result = await commitCollectionWrite(() => answerStudyCard(redo.cardId, redo.grade, settings, redo.answerTimeMs, {
                ...replayAnswerOptions(redo),
                inTransaction: (outcome) => {
                    if (redo.preview) setFilteredPreviewDue(redo.preview.deckId, redo.cardId, outcome.previewDueMs);
                    if (redo.filteredDeckId) completeFilteredCard(redo.filteredDeckId, redo.cardId);
                },
            }), (answered) => {
                undoAnswer(answered.previousAnkiCard, answered.reviewLogId, answered.sideEffects);
                rebuildLoadBalancer(settings.dayRolloverHour);
                if (redo.filteredDeckId) restoreFilteredCard(redo.filteredDeckId, redo.cardId);
                if (redo.preview) setFilteredPreviewDue(redo.preview.deckId, redo.cardId, redo.preview.previousDueMs);
            });

            if (result.leeched) setLeechNotice({ nonce: Date.now(), suspended: result.suspended });
            setRedoStack((prev) => prev.slice(0, -1));
            setUndoStack((prev) => [
                ...prev.slice(-29),
                {
                    kind: 'answer',
                    cardId: redo.cardId,
                    reviewLogId: result.reviewLogId,
                    previousSnapshot: result.previousAnkiCard,
                    // The replayed answer buries and tags on its own terms; never reuse the
                    // captures from the answer this redo replaces.
                    sideEffects: result.sideEffects,
                    filteredDeckId: redo.filteredDeckId,
                    preview: redo.preview,
                    grade: redo.grade,
                    answerTimeMs: redo.answerTimeMs,
                    filtered: redo.filtered,
                    answeredSnapshot: getAnkiCard(redo.cardId) ?? undefined,
                },
            ]);

            const restoredStats = refreshSessionStats();
            markSchedulingStale();
            buildQueue({ newCardsStudiedToday: restoredStats.newCardsToday, keepOrder: true });
        } catch (error) {
            alert(l('Kayıt başarısız', 'Save failed'), userFacingErrorMessage(error,
                l('Yineleme kaydedilemedi. Lütfen tekrar dene.', 'Could not save redo. Please try again.')));
        } finally {
            isMutatingRef.current = false;
        }
    }, [redoStack, settings, buildQueue, markSchedulingStale, refreshSessionStats, applyReviewerOp, refuseStaleAnswerStep, l]);

    /**
     * Run a reviewer action as an undoable operation, the way Anki runs every one of them.
     *
     * The rows the action will touch are read before and after it runs, and both sides go onto
     * the same stack the answers use — so Undo steps back through "Bury Card" and "Answer Card"
     * in the order they happened instead of skipping to the last answer. Starting a new operation
     * ends the redo branch, as performing anything does in Anki.
     */
    const recordUndoableOp = useCallback((
        op: ReviewerOpName,
        cardIds: number[],
        noteIds: number[],
        mutate: () => (ReviewLog | null)[] | void,
    ) => {
        const before = captureReviewerOpState(cardIds, noteIds);
        const written = mutate() ?? [];
        setUndoStack((prev) => [
            ...prev.slice(-29),
            { kind: 'op', op, before, after: captureReviewerOpState(cardIds, noteIds, written) },
        ]);
        setRedoStack([]);
    }, []);

    const handleSuspend = useCallback(() => {
        if (!currentCard) return;
        recordUndoableOp('suspendCard', [currentCard.cardId], [], () => {
            setCardSuspended(currentCard.cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleBury = useCallback(() => {
        if (!currentCard) return;
        recordUndoableOp('buryCard', [currentCard.cardId], [], () => {
            setCardBuried(currentCard.cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    // --- Card options menu (Anki-style) ---

    const handleToggleSuspendCard = useCallback(() => {
        if (!currentCard) return;
        const suspend = !currentCard.state.suspended;
        recordUndoableOp(suspend ? 'suspendCard' : 'unsuspendCard', [currentCard.cardId], [], () => {
            setCardSuspended(currentCard.cardId, suspend, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleFlag = useCallback((flag: CardFlag) => {
        if (!currentCard) return;
        recordUndoableOp('setFlag', [currentCard.cardId], [], () => {
            setCardFlag(currentCard.cardId, flag);
        });
        // Anki leaves its study queue alone for a flag and only redraws the card.
        invalidateCollection({ keepsStudyQueue: true });
    }, [currentCard, invalidateCollection, recordUndoableOp]);

    const handleResetCard = useCallback((options: ResetCardOptions) => {
        if (!currentCard) return;
        recordUndoableOp('forgetCard', [currentCard.cardId], [], () => resetCardsToNew([currentCard.cardId], options, 'reviewer'));
        markSchedulingStale();
        buildQueue();
    }, [currentCard, markSchedulingStale, buildQueue, recordUndoableOp]);
    const loadResetCardDefaults = useCallback(() => getResetCardDefaults('reviewer'), []);

    const handleSetDueDate = useCallback((spec: string) => {
        if (!currentCard) return;
        const range = parseDueRange(spec);
        if (!range) return;
        rememberSetDueDateInput('reviewer', spec);
        recordUndoableOp('setDueDate', [currentCard.cardId], [], () => (
            setSelectedDueDate([currentCard.cardId], range, settings)
        ));
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleSaveTags = useCallback((raw: string) => {
        if (!currentCard) return;
        const note = getNote(currentCard.noteId);
        if (!note) return;
        const tags = canonifyTags(raw);
        // Saving the tags the note already has changes nothing, so it leaves no Undo entry either.
        if (sameTagSet(note.tags, tags)) return;
        // The editor's tag-only write: it never touches the fields, and it keeps the search index's
        // subject and topic, which come from the tags, in step with the note.
        recordUndoableOp('updateTags', [], [currentCard.noteId], () => {
            setNoteTags(currentCard.noteId, tags);
        });
        // A tag edit changes note text, not scheduling. Anki redraws the card in place for that,
        // so the queue is left alone here and a revealed answer stays revealed.
        invalidateCollection({ keepsStudyQueue: true });
    }, [currentCard, invalidateCollection, recordUndoableOp]);

    const handleDeckOptions = useCallback(() => {
        const deckId = currentCard ? (getAnkiCard(currentCard.cardId)?.deckId ?? targetDeckId) : targetDeckId;
        if (!deckId) return;
        // Anki opens the options of the card's current deck; for a card in a filtered deck that is
        // the filtered deck itself, whose options are its searches and order.
        const deck = getDeck(deckId);
        if (deck?.isFiltered) {
            setFilteredOptionsDeck(deck);
            return;
        }
        router.push(`/deck-options?deckId=${deckId}&scope=deck` as any);
    }, [currentCard, targetDeckId, router]);

    const handleCardInfo = useCallback(() => {
        if (!currentCard) return;
        router.push(`/card-info?cardId=${currentCard.cardId}` as any);
    }, [currentCard, router]);

    const handleToggleMarkNote = useCallback(() => {
        if (!currentCard) return;
        const note = getNote(currentCard.noteId);
        if (!note) return;
        recordUndoableOp(isNoteMarked(note) ? 'unmarkNote' : 'markNote', [], [currentCard.noteId], () => {
            toggleNoteMark(currentCard.noteId);
        });
        invalidateCollection({ keepsStudyQueue: true });
    }, [currentCard, invalidateCollection, recordUndoableOp]);

    const handleBuryNote = useCallback(() => {
        if (!currentCard) return;
        const siblingIds = getCardsForNote(currentCard.noteId).map((card) => card.id);
        recordUndoableOp('buryNote', siblingIds, [], () => {
            for (const cardId of siblingIds) setCardBuried(cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleSuspendNote = useCallback(() => {
        if (!currentCard) return;
        const siblingIds = getCardsForNote(currentCard.noteId).map((card) => card.id);
        recordUndoableOp('suspendNote', siblingIds, [], () => {
            for (const cardId of siblingIds) setCardSuspended(cardId, true, settings.dayRolloverHour);
        });
        markSchedulingStale();
        buildQueue();
    }, [currentCard, settings.dayRolloverHour, markSchedulingStale, buildQueue, recordUndoableOp]);

    const handleDeleteNote = useCallback(() => {
        if (!currentCard) return;
        if (isCatalogCard(currentCard.cardId) || isCatalogNote(currentCard.noteId)) {
            alert(l('Korumalı Kart', 'Protected Card'), l('Dahili TUS kartları silinemez.', 'Built-in TUS cards cannot be deleted.'));
            return;
        }
        const deletion = deleteNote(currentCard.noteId);
        invalidateCollection();
        buildQueue();
        // The same one-shot Undo the editor and deck list offer after a deletion.
        void choose(l('Not silindi', 'Note Deleted'), l(`${deletion.cardCount} kart silindi.`, `${deletion.cardCount} cards deleted.`), l('Geri al', 'Undo'), l('Bitti', 'Done')).then((undo) => {
            if (!undo) return;
            try { deletion.undo(); invalidateCollection(); buildQueue(); }
            catch (error) { alert(t('common.error'), userFacingErrorMessage(error, l('Silme geri alınamadı.', 'Could not undo deletion.'))); }
        });
    }, [currentCard, invalidateCollection, buildQueue, l, t]);

    // Anki Auto Advance. The preset owns the dwell times and the follow-up action; the
    // reviewer's own switch decides whether any of it runs. Zero seconds disables that half, so a
    // deck can reveal answers on its own without ever grading a card for the learner.
    const autoAdvanceSeconds = showingAnswer
        ? cardDeckOptions.secondsToShowAnswer
        : cardDeckOptions.secondsToShowQuestion;
    const autoAdvanceAction = cardDeckOptions.answerAction;
    const runAutoAdvanceAnswerAction = useCallback(() => {
        if (autoAdvanceAction === 'again') { void answerCard(1); return; }
        if (autoAdvanceAction === 'hard') { void answerCard(2); return; }
        if (autoAdvanceAction === 'good') { void answerCard(3); return; }
        // "Show reminder" deliberately leaves the card alone: it only signals that the dwell
        // time is up, which is what learners use when they want a nudge rather than a grade.
        if (autoAdvanceAction === 'showReminder') { setAutoAdvanceReminder(true); return; }
        handleBury();
    }, [autoAdvanceAction, answerCard, handleBury]);

    useEffect(() => {
        setAutoAdvanceReminder(false);
    }, [currentCard?.cardId, showingAnswer]);

    // Auto Advance yields to the learner. Upstream cancels it the moment the reviewer loses focus;
    // the whiteboard is the local equivalent of that, because ink is unsaved work: letting a dwell
    // timer answer the card mid-stroke threw the drawing away with no undo. The timer is paused
    // rather than reset, so the dwell resumes where it stopped once drawing mode is closed. The
    // per-card review stopwatch keeps running — Anki measures answering by wall clock.
    useReviewerDwellTimer(autoAdvanceTimerRef, currentCard?.cardId, showingAnswer, settings.autoAdvance, autoAdvanceSeconds, autoAdvanceBlocked);

    useEffect(() => {
        if (!settings.autoAdvance || !currentCard || autoAdvanceSeconds <= 0 || autoAdvanceBlocked) return;
        const targetMs = autoAdvanceSeconds * 1000;
        const timer = setInterval(() => {
            // The dwell timer and audio run in parallel. If audio outlasts the configured dwell,
            // act as soon as it ends; do not make the learner wait for a second full countdown.
            // Drawing blocks the action even if the dwell had elapsed before the board was opened.
            if (!shouldRunAutoAdvance(
                autoAdvanceTimerRef.current.elapsed(Date.now()),
                targetMs,
                cardDeckOptions.waitForAudio,
                anyAudioActive(),
                whiteboardActiveRef.current,
                autoAdvanceInteractionRef.current,
            )) return;
            if (!showingAnswer) {
                if (cardDeckOptions.questionAction === 'showReminder') {
                    clearInterval(timer);
                    setAutoAdvanceReminder(true);
                    return;
                }
                setShowingAnswer(true);
                return;
            }
            clearInterval(timer);
            runAutoAdvanceAnswerAction();
        }, 250);
        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        settings.autoAdvance,
        autoAdvanceBlocked,
        currentCard?.cardId,
        showingAnswer,
        autoAdvanceSeconds,
        cardDeckOptions.waitForAudio,
        cardDeckOptions.questionAction,
        runAutoAdvanceAnswerAction,
    ]);

    // Snapshot every learning card in this scope still waiting on its step timer, and force
    // just those ids into the queue. A fresh press adds any newly-waiting ids on top of ones
    // already captured (and not yet answered) rather than replacing the list outright.
    const handleStudyAhead = useCallback(() => {
        const waitingIds = getWaitingLearningCardIds({ selectedSubject, selectedTopic, selectedDeckName });
        setStudyAheadCardIds((prev) => Array.from(new Set([...prev, ...waitingIds])));
        setStudyAheadPass((pass) => pass + 1);
    }, [selectedSubject, selectedTopic, selectedDeckName, setStudyAheadCardIds]);

    const getPreview = useCallback(() => {
        if (!currentCard) return null;
        if (previewMode) {
            const activeDeck = selectedDeckName ? getDeckByName(selectedDeckName) : null;
            const delayFor = (grade: number) => previewDelaySecondsForGrade(activeDeck?.previewDelays, grade);
            const formatDelay = (sec: number) => formatPreviewDelay(sec, locale);
            return {
                again: formatDelay(delayFor(1)),
                hard: formatDelay(delayFor(2)),
                good: formatDelay(delayFor(3)),
                easy: formatDelay(delayFor(4)),
            };
        }
        // The labels have to be produced with the card's own preset: learning steps, maximum
        // interval and the FSRS parameters all live there (its home deck's, for a card an imported
        // filtered deck holds), not on the collection defaults.
        const cardSettings = resolveSettingsForDeck(studyCardHomeDeckId(currentCard), settings);
        const scheduler = schedulerForSettings(cardSettings);
        // The load balancer can move a review day, so the labels ask it exactly as the answer will.
        const nowMs = Date.now();
        const balancer = loadBalancerForCard({
            id: currentCard.cardId,
            reps: currentCard.state.repetition,
            noteId: currentCard.noteId,
            deckId: currentCard.deckId,
            odid: currentCard.rawCard?.odid ?? 0,
        }, cardSettings.dayRolloverHour, nowMs);
        return localizeButtonTimes(
            scheduler.previewIntervals(withClassicReviewContext(currentCard.state, Boolean(selectedDeckName && getDeckByName(selectedDeckName)?.isFiltered)), cardSettings, nowMs, { balancer }),
            locale,
        );
    }, [currentCard, settings, previewMode, selectedDeckName, locale]);

    const renderPayload = useMemo(() => {
        if (!currentCard) return null;
        const card = getAnkiCard(currentCard.cardId);
        if (!card) return null;
        const note = getNote(card.noteId);
        if (!note) return null;
        const noteType = getNoteType(note.noteTypeId);
        if (!noteType) return null;
        const deck = getDeck(card.deckId);
        // The deck a card belongs to: its home deck while it visits a filtered deck.
        const homeDeck = card.odid ? getDeck(card.odid) : deck;
        return { card, note, noteType, deck, homeDeck };
    }, [currentCard?.cardId, collectionVersion]);
    // Settings › Answer buttons: a multiple-choice card graded from the option picked, behind one
    // Continue button instead of the four grades.
    const multipleChoiceGrading = settings.multipleChoiceAutoGrade && renderPayload && isMultipleChoiceNoteType(renderPayload.noteType)
        ? multipleChoiceAutoGrade(optionPick, multipleChoiceAnswerValue(renderPayload.noteType, renderPayload.note.fields))
        : null;
    const multipleChoiceGrade = multipleChoiceGrading?.grade ?? null;

    const currentNoteMarked = renderPayload ? isNoteMarked(renderPayload.note) : false;
    const isCurrentCardCatalog = useMemo(
        () => (renderPayload ? isCatalogCard(renderPayload.card) || isCatalogNote(renderPayload.note) : false),
        [renderPayload],
    );
    const hasSiblingCards = useMemo(
        () => (renderPayload ? getCardsForNote(renderPayload.note.id).length > 1 : false),
        [renderPayload],
    );
    // The header's course and topic are read from the note as it stands now, so a tag edit made
    // from the ••• menu shows at once instead of waiting for the queue to be rebuilt.
    const cardContext = useMemo(
        () => (renderPayload ? parseNotePayload(renderPayload.note, renderPayload.noteType) : null),
        [renderPayload],
    );
    // renderPayload re-reads the card on every dataVersion bump, so a flag set through the
    // options menu or Ctrl+1-7 shows up here immediately.
    const currentFlag = (renderPayload?.card.flags ?? 0) as CardFlag;

    // Audio: replay button / R key, plus per-deck auto-play when a side is shown.
    const [audioSignal, setAudioSignal] = useState(0);
    const cardHasAttachedMedia = useMemo(
        () => (renderPayload ? /\[sound:|<audio\b|<video\b/i.test(renderPayload.note.fields.join(' ')) : false),
        [renderPayload],
    );
    const explicitTtsSides = useMemo(() => {
        if (!renderPayload) return { question: false, answer: false, questionHtml: '', answerHtml: '' };
        const common = {
            deckName: renderPayload.deck?.name,
            clozeOrd: renderPayload.card.ord + 1,
        };
        const question = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, 'question', common);
        const answer = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, 'answer', {
            ...common,
            omitFrontSide: true,
        });
        return {
            question: extractAnkiTtsSegments(question, false).length > 0,
            answer: extractAnkiTtsSegments(answer, false).length > 0,
            questionHtml: question,
            answerHtml: answer,
        };
    }, [renderPayload]);
    // Sound files and speech of one side play one after the other, in the side's own order.
    const avOrderFor = useCallback((answerSide: boolean) => {
        const html = answerSide ? explicitTtsSides.answerHtml : explicitTtsSides.questionHtml;
        const explicit = answerSide ? explicitTtsSides.answer : explicitTtsSides.question;
        return html ? avPlaybackOrder(html, voicePlaybackEnabled && !explicit) : [];
    }, [explicitTtsSides, voicePlaybackEnabled]);
    const cardHasAudio = cardHasAttachedMedia || explicitTtsSides.question || explicitTtsSides.answer;
    // Replay Audio also reads the side again while whole-card text to speech is on, so it is offered
    // for a card with no audio of its own too; autoplay still goes by cardHasAudio.
    const canReplayAudio = useMemo(() => canReplayCardAudio({
        cardHasAudio,
        wholeCardReading: voicePlaybackEnabled,
        sideHtml: showingAnswer ? explicitTtsSides.answerHtml : explicitTtsSides.questionHtml,
    }), [cardHasAudio, voicePlaybackEnabled, showingAnswer, explicitTtsSides]);
    // Whether the back's OWN content (FrontSide excluded) embeds audio/video — decides where
    // a play signal goes once the answer is shown, so the answer's sound is reachable even
    // when the question has one too.
    const answerSideHasAudio = useMemo(() => {
        if (!renderPayload) return false;
        const html = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, 'answer', {
            deckName: renderPayload.deck?.name,
            clozeOrd: renderPayload.card.ord + 1,
            omitFrontSide: true,
        });
        return /<audio\b|<video\b/i.test(html) || extractAnkiTtsSegments(html, false).length > 0;
    }, [renderPayload]);

    // Pause is broadcast to both sides — stopping whatever is playing is always safe.
    const [pauseSignal, setPauseSignal] = useState(0);

    // Anki's "wait for audio" needs to know when a side has fallen silent. Each card frame
    // reports its own playback, and TTS is tracked alongside them; refs are enough because the
    // only reader is the auto-advance interval below.
    const questionAudioActiveRef = useRef(false);
    const answerAudioActiveRef = useRef(false);
    const ttsActiveRef = useRef(false);
    const avSequencerRef = useRef(new AvSequencer());
    // "Interrupt audio when answering" off: a sound file still playing when the side changes plays
    // on in the view that was showing it, and the new side's audio waits (useCarriedCardSound).
    const carriedSoundGateRef = useRef(new CarriedSoundGate());
    const liveSoundPlayingRef = useRef(false);
    const handleLiveMediaPlaying = useCallback((playing: boolean) => {
        liveSoundPlayingRef.current = playing;
    }, []);
    const speechQueueRef = useRef<AnkiSpeechQueue | null>(null);
    if (!speechQueueRef.current) {
        speechQueueRef.current = new AnkiSpeechQueue({
            stop: Speech.stop,
            speak: Speech.speak,
            getAvailableVoices: Speech.getAvailableVoicesAsync,
            maximumInputLength: Speech.maxSpeechInputLength,
        }, (active) => {
            ttsActiveRef.current = active;
            avSequencerRef.current.report('tts', active);
        });
    }
    const ttsLifecycleRef = useRef<ReviewerTtsLifecycle | null>(null);
    if (!ttsLifecycleRef.current) {
        ttsLifecycleRef.current = new ReviewerTtsLifecycle(() => {
            void speechQueueRef.current?.stop();
        });
    }
    const anyAudioActive = () => questionAudioActiveRef.current
        || answerAudioActiveRef.current
        || ttsActiveRef.current
        || carriedSoundGateRef.current.active;

    const [audioPlaybackScope, setAudioPlaybackScope] = useState<ReviewerPlaybackScope>('question');
    const handleQuestionAudioActive = useCallback((active: boolean) => {
        questionAudioActiveRef.current = active;
        avSequencerRef.current.report('sound', active);
    }, []);
    const handleAnswerAudioActive = useCallback((active: boolean) => {
        answerAudioActiveRef.current = active;
        avSequencerRef.current.report('sound', active);
    }, []);

    // Anki's reviewer top bar: a back arrow leaves study, and flag/more open the options sheet
    // (the flag button jumps straight to the color list).
    /**
     * Leaving the reviewer goes to the deck list, whichever screen study was started from.
     *
     * This is AnkiMobile's contract for the reviewer's top-left button, and its manual states the
     * destination twice: "If you wish to change to a different deck, you can do so by tapping the
     * top left button", and for the congratulations screen "you can tap the top left button to
     * return to the decks list and select a different one". Anki Desktop's Escape leaves the
     * reviewer for the deck browser in the same way.
     *
     * `router.back()` would instead unwind to the deck overview, or to whichever screen study was
     * opened from, which is a different destination each time and would make the label a lie.
     * `router.navigate()` pushes a second deck list over the reviewer in Expo Router, which keeps
     * the reviewer mounted underneath and grows the stack on every round trip; `dismissTo` pops
     * back to the list at the root of this stack, or replaces the reviewer when there is none.
     * https://docs.ankiweb.net/ankimobile/study-screen
     */
    const handleReturnToDecks = useCallback(() => router.dismissTo('/decks'), [router]);
    const openDeckPicker = useCallback(() => setDeckPickerVisible(true), []);
    const handlePickDeck = useCallback((name: string | null) => {
        setDeckPickerVisible(false);
        setSelectedDeckName(name);
        setSelectedSubject(null);
        setSelectedTopic(null);
        setActiveDeckName(name);
    }, [setSelectedDeckName, setSelectedSubject, setSelectedTopic, setActiveDeckName]);
    const handleRebuildFilteredDeck = useCallback(() => {
        if (!emptyStateDeck?.isFiltered) return;
        rebuildFilteredDeck(emptyStateDeck.id);
        invalidateCollection();
    }, [emptyStateDeck, invalidateCollection]);
    // Anki's congratulations screen asks the overview's question when both kinds are buried.
    const handleUnburyDeck = useCallback(async () => {
        if (!emptyStateDeck) return;
        const kind = await chooseUnburyKind(getBuriedKindsForDeck(emptyStateDeck.id), l);
        if (!kind) return;
        unburyDeck(emptyStateDeck.id, settings.dayRolloverHour, kind);
        invalidateCollection();
    }, [emptyStateDeck, settings.dayRolloverHour, invalidateCollection, l]);
    // Anki opens a new custom session as the current deck; here the reviewer simply studies it.
    const handleCustomStudySession = useCallback((sessionDeckName: string) => {
        setCustomStudyOpen(false);
        handlePickDeck(sessionDeckName);
    }, [handlePickDeck]);
    const deckPickerItems = useMemo(() => {
        try {
            return getAllDecks()
                .sort((a, b) => a.name.localeCompare(b.name, locale));
        } catch (e) {
            console.warn('[Study] deck picker list failed:', e);
            return [];
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [collectionVersion, locale]);
    const activeStudyDeckName = useMemo(() => {
        if (currentCard) {
            // Inside a filtered deck the card is parked in the filtered deck itself. The course
            // the user is actually studying is its home deck (odid), and that is the only one of
            // the two the picker's tree can point at.
            const homeDeckId = renderPayload?.card.odid || currentCard.deckId;
            const cardDeck = getDeck(homeDeckId);
            if (cardDeck?.name) return cardDeck.name;
        }
        if (selectedDeckName) {
            return selectedDeckName;
        }
        if (lastStudiedDeckNameRef.current) {
            return lastStudiedDeckNameRef.current;
        }
        if (selectedSubject) {
            try {
                const subjectDeckId = resolveSubjectDeckId(selectedSubject);
                const subjectDeck = getDeck(subjectDeckId);
                if (subjectDeck?.name) return subjectDeck.name;
            } catch {
                // Ignore subject resolution failures
            }
        }
        return selectedDeckName ?? null;
    }, [selectedDeckName, currentCard, selectedSubject, renderPayload]);
    const openMoreMenu = useCallback(() => {
        setReviewerSurface(openReviewerSurface('tools'));
    }, []);
    const openFlagMenu = useCallback(() => {
        setReviewerSurface(openReviewerSurface('flag'));
    }, []);
    const closeOptionsMenu = useCallback(() => {
        setReviewerSurface((current) => closeReviewerSurface(current, 'tools'));
    }, []);
    const closeFlagMenu = useCallback(() => {
        setReviewerSurface((current) => closeReviewerSurface(current, 'flag'));
    }, []);

    // --- Whiteboard (AnkiDroid) ---
    // The board's preferences belong to the deck, not to the session, so every learner-made change
    // is written straight through to that deck's row. Writing here rather than mirroring the state
    // in an effect keeps the restore on a deck switch from being overwritten by its own render.
    const persistWhiteboardDeckState = useCallback((change: Partial<WhiteboardDeckState>) => {
        const next = { ...whiteboardDeckStateRef.current, ...change };
        whiteboardDeckStateRef.current = next;
        setWhiteboardDeckState(next);
        saveWhiteboardDeckState(targetDeckId, next);
    }, [targetDeckId]);
    const toggleWhiteboard = useCallback(() => {
        const enabled = !whiteboardActiveRef.current;
        setWhiteboardActive(enabled);
        persistWhiteboardDeckState({ enabled });
    }, [persistWhiteboardDeckState]);
    const toggleWhiteboardStylus = useCallback(() => {
        const stylusOnly = !whiteboardStylusOnlyRef.current;
        setWhiteboardStylusOnly(stylusOnly);
        persistWhiteboardDeckState({ stylusOnly });
    }, [persistWhiteboardDeckState]);
    const handleWhiteboardPenColor = useCallback((color: string) => {
        persistWhiteboardDeckState(withPenColorForTheme(whiteboardDeckStateRef.current, isDarkTheme, color));
    }, [persistWhiteboardDeckState, isDarkTheme]);
    // The board's own ✓ closes it the same way the overflow menu's toggle does, so it has to write
    // `enabled: false` through as well: otherwise the deck row still says "on" and the board comes
    // back by itself on the next visit. The ink is left alone here — unlike "disable whiteboard",
    // finishing a drawing is not throwing it away, and reopening the board brings it back.
    const handleFinishWhiteboard = useCallback(() => {
        setWhiteboardActive(false);
        persistWhiteboardDeckState({ enabled: false });
    }, [persistWhiteboardDeckState]);
    const handleClearWhiteboard = useCallback(() => whiteboardRef.current?.requestClear(), []);
    const handleSaveWhiteboard = useCallback(() => { void whiteboardRef.current?.save(); }, []);
    const handleDisableWhiteboard = useCallback(() => {
        whiteboardRef.current?.clear();
        if (currentCard?.cardId) {
            clearCardWhiteboard(targetDeckId, currentCard.cardId);
        }
        setWhiteboardActive(false);
        persistWhiteboardDeckState({ enabled: false });
    }, [persistWhiteboardDeckState, targetDeckId, currentCard?.cardId]);

    // --- Text to speech (Anki / AnkiDroid) ---
    const stopSpeech = useCallback(() => {
        void speechQueueRef.current?.stop();
    }, []);

    // `StudyScreen` remains mounted under the tab layout, so unmount cleanup alone is not enough:
    // a route blur or background transition must revoke the native speech owner immediately.
    useFocusEffect(useCallback(() => {
        if (!hasStudyScope) return;
        setReviewerFocused(true);
        ttsLifecycleRef.current?.setFocused(true);
        if (!currentCardRef.current) {
            buildQueue();
        }
        return () => {
            autoAdvanceInteractionRef.current.focused = false;
            autoAdvanceTimerRef.current.setActive(false, Date.now());
            setReviewerFocused(false);
            ttsLifecycleRef.current?.setFocused(false);
        };
    }, [hasStudyScope, buildQueue]));

    useEffect(() => {
        const subscription = AppState.addEventListener('change', (nextState) => {
            ttsLifecycleRef.current?.setForeground(nextState === 'active');
        });
        return () => subscription.remove();
    }, []);
    const speakSide = useCallback((answerSide: boolean) => {
        if (!renderPayload || !ttsLifecycleRef.current?.canSpeak()) return;
        const html = renderCardHtml(renderPayload.noteType, renderPayload.note, renderPayload.card.ord, answerSide ? 'answer' : 'question', {
            deckName: renderPayload.deck?.name,
            clozeOrd: renderPayload.card.ord + 1,
            // AnkiDroid's whole-card reader reads the newly revealed answer, not FrontSide twice.
            omitFrontSide: answerSide,
        });
        const segments = extractAnkiTtsSegments(html);
        if (segments.length === 0) return;
        void speechQueueRef.current?.play(
            segments,
            locale === 'tr' ? 'tr-TR' : 'en-US',
            Platform.OS === 'ios' || Platform.OS === 'android' || Platform.OS === 'web'
                ? Platform.OS
                : 'unknown',
        );
    }, [renderPayload, locale]);
    const handleToggleVoicePlayback = useCallback(() => {
        const next = !voicePlaybackEnabled;
        setVoicePlaybackEnabled(next);
        saveReviewerTtsEnabled(next);
        if (!next) stopSpeech();
    }, [stopSpeech, voicePlaybackEnabled]);
    const replayAudio = useCallback(() => {
        const playSounds = () => {
            setAudioPlaybackScope(reviewerPlaybackScope(showingAnswer, cardDeckOptions.skipQuestionWhenReplayingAnswer, false));
            setAudioSignal((value) => value + 1);
        };
        // Built-in {{tts}} regions are AV tags in Anki, so R / Replay Audio must replay them even
        // when whole-card text reading is off. Whole-card fallback is replayed only when enabled.
        const sideHasExplicitTts = showingAnswer ? explicitTtsSides.answer : explicitTtsSides.question;
        const speaks = sideHasExplicitTts || (voicePlaybackEnabled && !cardHasAttachedMedia);
        // Replay is asked for now: a sound carried over from the previous side gives way.
        carriedSoundGateRef.current.stop();
        avSequencerRef.current.cancel();
        if (!speaks) {
            playSounds();
            return;
        }
        // One after the other, in the side's order, rather than both at once.
        if (cardHasAttachedMedia && avOrderFor(showingAnswer)[0] === 'tts') {
            speakSide(showingAnswer);
            avSequencerRef.current.after('tts', playSounds);
        } else if (cardHasAttachedMedia) {
            playSounds();
            avSequencerRef.current.after('sound', () => speakSide(showingAnswer));
        } else {
            playSounds();
            speakSide(showingAnswer);
        }
    }, [
        avOrderFor,
        showingAnswer,
        explicitTtsSides,
        voicePlaybackEnabled,
        cardHasAttachedMedia,
        speakSide,
        answerSideHasAudio,
        cardDeckOptions.skipQuestionWhenReplayingAnswer,
    ]);

    const handleAddNote = useCallback(() => {
        const selectedDeck = selectedDeckName ? getDeckByName(selectedDeckName) : null;
        const homeDeckId = renderPayload
            ? (renderPayload.card.odid || renderPayload.card.deckId)
            : null;
        const homeDeck = homeDeckId ? getDeck(homeDeckId) : null;
        const noteDeckId = reviewerAddNoteDeckId({ selectedDeck, homeDeck }) ?? targetDeckId;
        router.push((noteDeckId ? `/editor?deckId=${noteDeckId}` : '/editor') as any);
    }, [renderPayload, router, selectedDeckName, targetDeckId]);

    const handleEditNote = useCallback(() => {
        if (!currentCard) return;
        router.push(`/editor?cardId=${currentCard.cardId}` as any);
    }, [currentCard, router]);

    const runReviewGestureAction = useCallback((action: ReviewGestureAction) => {
        if (!currentCard || action === 'off') return;

        if (action === 'showAnswer') {
            if (!showingAnswer) setShowingAnswer(true);
            return;
        }

        const answerGrades: Partial<Record<ReviewGestureAction, Grade>> = {
            again: 1,
            hard: 2,
            good: 3,
            easy: 4,
        };
        const grade = answerGrades[action];
        if (grade) {
            // AnkiDroid answer actions flip the card first, then grade it when repeated on
            // the answer side. This prevents an unseen answer from being scored by accident.
            if (!showingAnswer) setShowingAnswer(true);
            else void answerCard(grade);
            return;
        }

        if (action === 'undo') void undoLast();
        else if (action === 'addNote') handleAddNote();
        else if (action === 'edit') handleEditNote();
        else if (action === 'mark') handleToggleMarkNote();
        else if (action === 'bury') handleBury();
        else if (action === 'suspend') handleSuspend();
        else if (action === 'replayAudio') replayAudio();
        else if (action === 'flag') openFlagMenu();
        else if (action === 'tools') openMoreMenu();
        else if (action === 'decks') router.dismissTo('/decks' as any);
    }, [
        currentCard,
        showingAnswer,
        answerCard,
        undoLast,
        handleAddNote,
        handleEditNote,
        handleToggleMarkNote,
        handleBury,
        handleSuspend,
        replayAudio,
        openFlagMenu,
        openMoreMenu,
        router,
    ]);

    // The typed answer's box below the card: whether it has focus, and when it last lost it.
    const typeAnswerFocusRef = useRef<{ focused: boolean; blurredAt: number | null }>({ focused: false, blurredAt: null });
    const handleCardTap = useCallback((xRatio: number, yRatio: number) => {
        if (!settings.ninePointTouchEnabled || !currentCard || whiteboardActive) return;
        // The tap that puts the typed answer's keyboard away does only that (the in-card box has
        // the same rule in lib/typeAnswerBridge.ts).
        if (cardTapOnlyHidesKeyboard({
            showingAnswer,
            typeAnswerFocused: typeAnswerFocusRef.current.focused,
            typeAnswerBlurredAt: typeAnswerFocusRef.current.blurredAt,
            now: Date.now(),
        })) {
            // The blur this causes is ours, so it does not hold back the next tap.
            typeAnswerFocusRef.current = { focused: false, blurredAt: null };
            Keyboard.dismiss();
            return;
        }
        const zone = reviewTapZoneAt(xRatio, yRatio);
        const actions = showingAnswer
            ? settings.answerTapActions ?? DEFAULT_ANSWER_TAP_ACTIONS
            : settings.questionTapActions ?? DEFAULT_QUESTION_TAP_ACTIONS;
        runReviewGestureAction(actions[zone]);
    }, [
        settings.ninePointTouchEnabled,
        settings.questionTapActions,
        settings.answerTapActions,
        currentCard,
        whiteboardActive,
        showingAnswer,
        runReviewGestureAction,
    ]);

    // The frame is taller than a short card's document (minimum height and padding); the document
    // reports taps on itself, and a tap on the rest of the frame lands on the same grid.
    const cardFrameRef = useRef<View>(null);
    const cardDocumentRef = useRef<View>(null);
    const handleCardFramePress = useCallback((event: GestureResponderEvent) => {
        const { pageX, pageY } = event.nativeEvent;
        const frameView = cardFrameRef.current;
        const documentView = cardDocumentRef.current;
        if (!frameView) return;
        frameView.measureInWindow((x, y, frameWidth, frameHeight) => {
            const frame = { x, y, width: frameWidth, height: frameHeight };
            const report = (cardDocument: WindowRect | null) => {
                const ratios = cardFrameTapRatios({ pageX, pageY }, frame, cardDocument);
                if (ratios) handleCardTap(ratios.xRatio, ratios.yRatio);
            };
            if (!documentView) { report(null); return; }
            documentView.measureInWindow((dx, dy, docWidth, docHeight) => report({ x: dx, y: dy, width: docWidth, height: docHeight }));
        });
    }, [handleCardTap]);

    // A finished swipe, from the pan responder or — on web, where the card is an iframe the responder
    // never sees — from the card document itself.
    const handleCardSwipe = useCallback((gesture: ReviewSwipeGesture) => {
        if (!settings.gesturesEnabled || !currentCard || whiteboardActive) return;
        const action = resolveReviewSwipeAction(gesture, {
            left: settings.swipeLeftAction ?? 'tools',
            right: settings.swipeRightAction ?? 'decks',
            up: settings.swipeUpAction ?? 'off',
            down: settings.swipeDownAction ?? 'off',
        }, width, settings.swipeSensitivity);
        if (action) runReviewGestureAction(action);
    }, [
        settings.gesturesEnabled,
        settings.swipeSensitivity,
        settings.swipeLeftAction,
        settings.swipeRightAction,
        settings.swipeUpAction,
        settings.swipeDownAction,
        currentCard,
        whiteboardActive,
        width,
        runReviewGestureAction,
    ]);

    const gesturePanResponder = useMemo(() => {
        const shouldHandleGesture = (_event: unknown, gesture: { dx: number; dy: number; x0: number }) => {
            if (!settings.gesturesEnabled || !currentCard || whiteboardActive) return false;
            const horizontal = Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.6;
            if (horizontal && Math.abs(gesture.dx) > 12) {
                return (gesture.dx > 0
                    ? settings.swipeRightAction ?? 'decks'
                    : settings.swipeLeftAction ?? 'tools') !== 'off';
            }
            const vertical = Math.abs(gesture.dy) > Math.abs(gesture.dx) * 1.6;
            // AnkiMobile reserves vertical review gestures for the screen edges so long-card
            // scrolling and text selection continue to work through the center of the card.
            const beganAtVerticalEdge = gesture.x0 <= 36 || gesture.x0 >= width - 36;
            if (vertical && beganAtVerticalEdge && Math.abs(gesture.dy) > 12) {
                return (gesture.dy > 0
                    ? settings.swipeDownAction ?? 'off'
                    : settings.swipeUpAction ?? 'off') !== 'off';
            }
            return false;
        };

        return PanResponder.create({
            onMoveShouldSetPanResponder: shouldHandleGesture,
            // A parent ScrollView normally wins vertical drags on iOS. Capture only when the user
            // explicitly assigned an up/down action; "off" keeps normal long-card scrolling intact.
            onMoveShouldSetPanResponderCapture: shouldHandleGesture,
            onPanResponderRelease: (_event, gesture) => handleCardSwipe(gesture),
        });
    }, [
        settings.gesturesEnabled,
        settings.swipeLeftAction,
        settings.swipeRightAction,
        settings.swipeUpAction,
        settings.swipeDownAction,
        currentCard,
        whiteboardActive,
        width,
        handleCardSwipe,
    ]);

    const fullScreenBackSwipe = reviewerAllowsFullScreenBackSwipe({
        gesturesEnabled: settings.gesturesEnabled,
        swipeRightAction: settings.swipeRightAction,
        whiteboardActive,
    });
    useEffect(() => {
        // Unset keeps the system default: anywhere on screen from iOS 26, the left edge before it.
        navigation.setOptions({ fullScreenGestureEnabled: fullScreenBackSwipe ? undefined : false });
    }, [navigation, fullScreenBackSwipe]);

    // The whiteboard persists ink per card during the session: advancing to another card
    // saves any drawing made on the outgoing card, and returning to a card that was not answered
    // (after a learn-ahead countdown or study timer expiry) restores its ink. Answering a card
    // clears its ink (see answerCard).
    useEffect(() => {
        const nextCardId = currentCard?.cardId ?? null;
        const prevCardId = inkedCardIdRef.current;
        if (prevCardId === nextCardId) return;

        // Save previous card's drawing if we were on a card
        if (prevCardId !== null && whiteboardRef.current) {
            const currentSnapshot = whiteboardRef.current.getSnapshot();
            saveCardWhiteboard(targetDeckId, prevCardId, currentSnapshot);
        }

        inkedCardIdRef.current = nextCardId;

        // `shouldClearWhiteboardForCard` owns this decision, and it says an empty queue is not a
        // card change: the learn-ahead countdown, a timebox checkpoint and the "all done" screen
        // all pass through null before the same card comes back, and wiping the board there was
        // destroying a drawing the learner was still using.
        if (!shouldClearWhiteboardForCard(prevCardId, nextCardId)) return;

        // The contract only returns true for a real next card, so this cannot be null here.
        const savedSnapshot = nextCardId === null ? null : loadCardWhiteboard(targetDeckId, nextCardId);
        if (savedSnapshot && savedSnapshot.strokes.length > 0) {
            whiteboardRef.current?.restoreSnapshot(savedSnapshot);
            setWhiteboardHasContent(true);
        } else {
            whiteboardRef.current?.clear();
            setWhiteboardHasContent(false);
        }
    }, [currentCard?.cardId, targetDeckId]);

    // Save ink on the current card before the app backgrounds or this screen unmounts.
    useEffect(() => {
        if (!appForegrounded && currentCard?.cardId && whiteboardRef.current) {
            saveCardWhiteboard(targetDeckId, currentCard.cardId, whiteboardRef.current.getSnapshot());
        }
    }, [appForegrounded, currentCard?.cardId, targetDeckId]);

    useEffect(() => {
        return () => {
            if (inkedCardIdRef.current !== null && whiteboardRef.current) {
                saveCardWhiteboard(targetDeckId, inkedCardIdRef.current, whiteboardRef.current.getSnapshot());
            }
        };
    }, [targetDeckId]);

    useEffect(() => stopSpeech, [stopSpeech]);
    useEffect(() => {
        if (reviewerFocused && appForegrounded) return;
        carriedSoundGateRef.current.stop();
        setPauseSignal((value) => value + 1);
    }, [reviewerFocused, appForegrounded]);


    // A stale signal must not leak into the next side/card: without this reset, the answer
    // WebView would mount with a nonzero signal (from an earlier R press) and play unasked.
    // Anki's "interrupt current audio when answering": flipping or moving to the next card
    // also stops whatever is still playing (the question WebView persists across cards).
    useEffect(() => {
        setAudioSignal(0);
        setAudioPlaybackScope(showingAnswer ? 'answer' : 'question');
        questionAudioActiveRef.current = false;
        answerAudioActiveRef.current = false;
        liveSoundPlayingRef.current = false;
        if (settings.interruptAudioOnAnswer) {
            carriedSoundGateRef.current.stop();
            setPauseSignal((value) => value + 1);
            stopSpeech();
        }
    }, [currentCard?.cardId, showingAnswer, settings.interruptAudioOnAnswer, stopSpeech]);

    // A side's sound files and speech start once, when it is shown: a flag, a mark, a tag edit or
    // coming back from Card Info, Deck Options or the editor leaves them alone.
    const playSideSounds = useCallback((answerSide: boolean) => {
        setAudioPlaybackScope(reviewerPlaybackScope(answerSide, false, true));
        setAudioSignal((value) => value + 1);
    }, []);
    useReviewerAutoplay({
        cardId: currentCard?.cardId,
        answerSide: showingAnswer,
        focused: reviewerFocused,
        foregrounded: appForegrounded,
        autoPlayAudio: cardDeckOptions.autoPlayAudio,
        wholeCardReading: voicePlaybackEnabled,
        interruptAudioOnAnswer: Boolean(settings.interruptAudioOnAnswer),
        sideHasExplicitTts: showingAnswer ? explicitTtsSides.answer : explicitTtsSides.question,
        cardHasAudio,
        answerSideHasAudio,
        order: avOrderFor(showingAnswer),
        speak: speakSide,
        stopSpeech,
        playSounds: playSideSounds,
        gate: carriedSoundGateRef.current,
        sequencer: avSequencerRef.current,
    });

    // Deck description (Anki shows it on the deck's study screen).
    const deckDescription = useMemo(() => {
        if (!selectedDeckName) return '';
        // Read as text, as the overview shows it; a filtered deck has no description of its own.
        const deck = getDeckByName(selectedDeckName);
        return deck && !deck.isFiltered ? deckDescriptionText(deckDescriptionHtml(deck, '')) : '';
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDeckName, collectionVersion]);

    const reviewerDeckTitle = useMemo(() => {
        if (!selectedDeckName) return l('Bugünün kartları', 'Cards for Today');
        const displayName = getDeckDisplayName(selectedDeckName);
        const selectedDeck = getDeckByName(selectedDeckName);
        return selectedDeck?.isFiltered
            ? localizeFilteredDeckDisplayName(displayName, locale)
            : displayName;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDeckName, collectionVersion, locale, l]);

    // Present only for note types whose template embeds {{type:Field}} (built-in or custom).
    // Depending on the preference, the trusted input is either inserted at the template marker
    // or rendered as a native field alongside the card. Both paths feed the same answer diff.
    const activeTemplate = renderPayload
        ? (renderPayload.noteType.templates[renderPayload.card.ord]
            || (renderPayload.noteType.kind === 'cloze' ? renderPayload.noteType.templates[0] : undefined))
        : undefined;
    const typeAnswerField = !settings.neverTypeAnswer && activeTemplate
        ? getTypeAnswerField(activeTemplate)
        : null;
    const typeAnswerInCard = Boolean(typeAnswerField && settings.typeAnswerInCard);
    const submitTypedAnswer = useCallback((value: string) => {
        setTypedAnswer(value);
        setShowingAnswer(true);
    }, []);

    useEffect(() => {
        if (!typeAnswerField || typeAnswerInCard
            || settings.focusTypeAnswer === false || showingAnswer
            || toolsMenuVisible || flagMenuVisible || deckPickerVisible) return;
        const timer = setTimeout(() => nativeTypeAnswerRef.current?.focus(), 50);
        return () => clearTimeout(timer);
    }, [
        currentCard?.cardId,
        typeAnswerField,
        typeAnswerInCard,
        settings.focusTypeAnswer,
        showingAnswer,
        toolsMenuVisible,
        flagMenuVisible,
        deckPickerVisible,
    ]);

    /**
     * One shortcut table for every keyboard: iPhone hardware keys arrive through the hidden
     * responder-chain capture below, browser keys through the DOM listener after it. Returns
     * whether the key was consumed.
     */
    const handleShortcutKey = useCallback((rawKey: string): boolean => {
        if (toolsMenuVisible || flagMenuVisible || deckPickerVisible || catalogUnlockVisible || customStudyOpen) return false;
        const key = normalizeHardwareKey(rawKey);

        if (key === 'Escape') {
            handleReturnToDecks();
            return true;
        }

        if (isReviewerUndoKey(key, undoKeys)) {
            void undoLast();
            return true;
        }

        if (!currentCard) return false;
        const bindings = settings.keyBindings;

        if (matchesKeyBinding(key, bindings.replayAudio)) {
            replayAudio();
            return true;
        }
        if (matchesKeyBinding(key, bindings.buryCard)) {
            handleBury();
            return true;
        }
        if (matchesKeyBinding(key, bindings.suspendCard)) {
            handleSuspend();
            return true;
        }
        if (matchesKeyBinding(key, bindings.markNote)) {
            handleToggleMarkNote();
            return true;
        }
        if (matchesShowAnswerKey(key, bindings.showAnswer)) {
            if (!showingAnswer) setShowingAnswer(true);
            else void answerCard(multipleChoiceGrade ?? 3);
            return true;
        }
        if (!showingAnswer) return false;

        const grade = gradeForHardwareKey(key, bindings);
        if (grade === null) return false;
        void answerCard(grade);
        return true;
    }, [
        currentCard,
        toolsMenuVisible,
        flagMenuVisible,
        deckPickerVisible,
        catalogUnlockVisible,
        customStudyOpen,
        settings.keyBindings,
        undoKeys,
        handleReturnToDecks,
        undoLast,
        replayAudio,
        handleBury,
        handleSuspend,
        handleToggleMarkNote,
        showingAnswer,
        answerCard,
        multipleChoiceGrade,
    ]);

    // Browser keys reach the same table through a DOM listener. It stands down while another
    // screen is on top of the reviewer or any dialog is open — iOS gets both for free, because
    // the capture input loses focus — and adds the desktop modifier shortcuts Anki has.
    const consumedWebKeyRef = useRef<string | null>(null);
    // How focus last moved: by a pointer, or by Tab. Chrome's own :focus-visible switches on for a
    // clicked button as soon as any key is pressed, so it cannot tell the two apart here.
    const webFocusModalityRef = useRef<'pointer' | 'keyboard'>('pointer');
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined') return;

        const isEditableTarget = (target: EventTarget | null): boolean => {
            if (!(target instanceof HTMLElement)) return false;
            const tag = target.tagName.toLowerCase();
            return tag === 'input' || tag === 'textarea' || target.isContentEditable;
        };
        // A control reached with Tab keeps Space and Enter, as keyboard users expect. One a click
        // left focused (undo, the flag, a closed menu's opener) does not: it would take the keys
        // for itself, and Space would undo or reopen a menu instead of showing the answer.
        const isKeyboardFocusedControl = (target: EventTarget | null): boolean => (
            webFocusModalityRef.current === 'keyboard'
            && target instanceof HTMLElement
            && (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button')
        );
        const onPointerDown = () => { webFocusModalityRef.current = 'pointer'; };
        const isMacPlatform = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');

        // The reviewer listens in the capture phase, ahead of the focused control, and stops a key
        // it acts on — including the key's release, on which a button would otherwise fire. The
        // key is remembered across this effect's re-runs: acting on it (showing the answer) re-runs
        // the effect before the key comes up.
        const consume = (event: KeyboardEvent) => {
            event.preventDefault();
            event.stopPropagation();
            consumedWebKeyRef.current = event.key;
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Tab') webFocusModalityRef.current = 'keyboard';
            if (pathname !== '/' || event.defaultPrevented || isEditableTarget(event.target)) return;
            if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
            if ((event.key === ' ' || event.key === 'Enter') && isKeyboardFocusedControl(event.target)) return;
            // AltGr and the Mac Option key type characters (@ on a Turkish keyboard is AltGr+Q or
            // Option+Q); such a press is the character, not a Ctrl or Alt chord.
            const typed = typesCharacter({
                key: event.key,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                altKey: event.altKey,
                altGraph: event.getModifierState?.('AltGraph') ?? false,
            }, isMacPlatform);

            if (!typed && (event.ctrlKey || event.metaKey)) {
                const key = event.key.toLowerCase();
                if (key === 'z') {
                    consume(event);
                    void undoLast();
                    return;
                }
                // Anki: Ctrl/Cmd+1..7 toggles the matching flag on the current card.
                if (currentCard && key >= '1' && key <= '7') {
                    consume(event);
                    const flag = Number(key) as CardFlag;
                    const active = (getAnkiCard(currentCard.cardId)?.flags ?? 0) as CardFlag;
                    handleFlag(active === flag ? 0 : flag);
                }
                return;
            }
            if (!typed && event.altKey) return;
            // A held key's auto-repeat never acts: holding Space used to answer card after card.
            if (isAutoRepeatKey(event)) {
                if (consumedWebKeyRef.current === event.key) consume(event);
                return;
            }
            if (handleShortcutKey(event.key)) consume(event);
        };
        const onKeyUp = (event: KeyboardEvent) => {
            if (consumedWebKeyRef.current === null || event.key !== consumedWebKeyRef.current) return;
            consumedWebKeyRef.current = null;
            event.preventDefault();
            event.stopPropagation();
        };

        window.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('keyup', onKeyUp, true);
        return () => {
            window.removeEventListener('pointerdown', onPointerDown, true);
            window.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('keyup', onKeyUp, true);
        };
    }, [pathname, currentCard, undoLast, handleFlag, handleShortcutKey]);

    // A hidden, soft-keyboard-free TextInput participates in iOS' responder chain and receives
    // physical-keyboard events. Real type-answer inputs take focus normally; after the answer is
    // revealed this capture regains focus so Anki's 1-4 grading shortcuts work again.
    useEffect(() => {
        if (Platform.OS === 'web' || pathname !== '/' || toolsMenuVisible || flagMenuVisible || deckPickerVisible || catalogUnlockVisible || customStudyOpen) {
            nativeShortcutCaptureRef.current?.blur();
            return;
        }
        if (typeAnswerField && !showingAnswer && settings.focusTypeAnswer !== false) {
            nativeShortcutCaptureRef.current?.blur();
            return;
        }
        const timer = setTimeout(() => nativeShortcutCaptureRef.current?.focus(), 0);
        return () => clearTimeout(timer);
    }, [
        pathname,
        currentCard?.cardId,
        showingAnswer,
        toolsMenuVisible,
        flagMenuVisible,
        deckPickerVisible,
        catalogUnlockVisible,
        customStudyOpen,
        typeAnswerField,
        settings.focusTypeAnswer,
    ]);

    // Anki scrolls a revealed answer to the template's `id=answer` element once the side's images
    // have loaded (ts/reviewer/index.ts). The card document reports that offset; the positions
    // below place the document inside the scroll content, so the same element can be brought to
    // the top of the viewport. A drag by the learner cancels a scroll that has not happened yet.
    const scrollOffsetRef = useRef(0);
    const scrollViewportHeightRef = useRef(0);
    const scrollContentHeightRef = useRef(0);
    const cardContainerYRef = useRef(0);
    const cardBodyYRef = useRef(0);
    const cardFrameYRef = useRef(0);
    const pendingAnswerAnchorRef = useRef<number | null>(null);

    // The anchor usually arrives before the answer's new height has been laid out, so the target
    // is recomputed on every layout change until the anchor expires rather than taken once.
    const scrollToPendingAnswer = useCallback(() => {
        const anchor = pendingAnswerAnchorRef.current;
        if (anchor === null) return;
        const next = answerScrollTarget({
            anchorInDocument: anchor,
            documentInContent: cardContainerYRef.current + cardBodyYRef.current + cardFrameYRef.current,
            contentHeight: scrollContentHeightRef.current,
            viewportHeight: scrollViewportHeightRef.current,
            margin: ANSWER_ANCHOR_MARGIN,
        });
        if (next === null || Math.abs(next - scrollOffsetRef.current) < 2) return;
        reviewerScrollRef.current?.scrollTo({ y: next, animated: true });
    }, []);
    const handleAnswerAnchor = useCallback((offsetY: number) => {
        pendingAnswerAnchorRef.current = offsetY;
        scrollToPendingAnswer();
        setTimeout(() => {
            if (pendingAnswerAnchorRef.current === offsetY) pendingAnswerAnchorRef.current = null;
        }, ANSWER_ANCHOR_TTL_MS);
    }, [scrollToPendingAnswer]);
    const cancelAnswerScroll = useCallback(() => {
        pendingAnswerAnchorRef.current = null;
    }, []);
    const handleReviewerScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
    }, []);
    const handleReviewerViewportLayout = useCallback((event: LayoutChangeEvent) => {
        scrollViewportHeightRef.current = event.nativeEvent.layout.height;
        scrollToPendingAnswer();
    }, [scrollToPendingAnswer]);
    const handleReviewerContentSize = useCallback((_width: number, height: number) => {
        scrollContentHeightRef.current = height;
        scrollToPendingAnswer();
    }, [scrollToPendingAnswer]);
    useEffect(() => {
        pendingAnswerAnchorRef.current = null;
    }, [currentCard?.cardId, showingAnswer]);

    // A typed-answer card keeps its text box and Show Answer button above the software keyboard,
    // so the question stays at the top and the answer box sits where the thumbs are. Only iOS
    // needs this: Android resizes the window for the keyboard on its own.
    const [typeAnswerFocused, setTypeAnswerFocused] = useState(false);
    const [keyboardInset, setKeyboardInset] = useState(0);
    const keyboardInsetRef = useRef(0);
    const keyboardLiftActive = Boolean(currentCard && !showingAnswer && typeAnswerField);
    const keyboardLiftActiveRef = useRef(keyboardLiftActive);
    keyboardLiftActiveRef.current = keyboardLiftActive;
    const windowHeightRef = useRef(windowHeight);
    windowHeightRef.current = windowHeight;
    useEffect(() => {
        if (Platform.OS !== 'ios') return;
        const follow = (event: NativeKeyboardEvent) => {
            const overlap = Math.max(0, windowHeightRef.current - event.endCoordinates.screenY);
            const next = keyboardLiftActiveRef.current ? overlap : 0;
            if (next === keyboardInsetRef.current) return;
            keyboardInsetRef.current = next;
            if (event.duration) {
                LayoutAnimation.configureNext({
                    duration: event.duration,
                    update: { duration: event.duration, type: LayoutAnimation.Types.keyboard },
                });
            }
            setKeyboardInset(next);
        };
        const subscriptions = [
            Keyboard.addListener('keyboardWillShow', follow),
            Keyboard.addListener('keyboardWillChangeFrame', follow),
            Keyboard.addListener('keyboardWillHide', follow),
        ];
        return () => subscriptions.forEach((subscription) => subscription.remove());
    }, []);
    // Revealing the answer unmounts the text box and the keyboard's own hide event lowers the bar
    // in step with it. Should no event arrive (a hardware keyboard, say), the bar still settles.
    useEffect(() => {
        if (keyboardLiftActive || keyboardInsetRef.current === 0) return;
        const timer = setTimeout(() => {
            keyboardInsetRef.current = 0;
            setKeyboardInset(0);
        }, 450);
        return () => clearTimeout(timer);
    }, [keyboardLiftActive]);
    const [answerBarHeight, setAnswerBarHeight] = useState(0);

    // Built before the early returns below: useCarriedCardSound is a hook.
    const liveCardViewProps: ComponentProps<typeof CardWebView> | null = renderPayload ? {
        noteType: renderPayload.noteType,
        note: renderPayload.note,
        card: renderPayload.card,
        deck: renderPayload.deck,
        side: showingAnswer ? 'answer' : 'question',
        typedAnswer: showingAnswer && typeAnswerField ? typedAnswer : undefined,
        playAudioSignal: audioSignal,
        audioPlaybackScope,
        pauseAudioSignal: pauseSignal,
        onAudioActiveChange: showingAnswer ? handleAnswerAudioActive : handleQuestionAudioActive,
        cardZoomPercent: settings.cardZoomPercent,
        imageZoomPercent: settings.imageZoomPercent,
        showAudioPlayButtons: settings.showAudioPlayButtons,
        centerContent: settings.centerCardContent,
        scrollMode: 'intrinsic',
        minHeight: CARD_DOCUMENT_MIN_HEIGHT,
        typeAnswerInCard: !showingAnswer && typeAnswerInCard,
        autoFocusTypeAnswer: !showingAnswer && typeAnswerInCard && settings.focusTypeAnswer !== false,
        onTypedAnswerChange: !showingAnswer && typeAnswerInCard ? setTypedAnswer : undefined,
        onTypeAnswerSubmit: !showingAnswer && typeAnswerInCard ? submitTypedAnswer : undefined,
        onCardTap: settings.ninePointTouchEnabled ? handleCardTap : undefined,
        onCardSwipe: Platform.OS === 'web' ? handleCardSwipe : undefined,
        audioPlaybackRate: cardDeckOptions.audioPlaybackRate,
        onAnswerAnchor: showingAnswer ? handleAnswerAnchor : undefined,
        onOptionPick: !showingAnswer && multipleChoiceGrading ? handleOptionPick : undefined,
        onMediaPlayingChange: handleLiveMediaPlaying,
    } : null;
    const { liveKey: liveCardViewKey, carriedView: carriedCardView } = useCarriedCardSound({
        sideId: currentCard ? `${currentCard.cardId}:${showingAnswer ? 'answer' : 'question'}` : null,
        viewId: reviewerCardViewId(currentCard?.cardId ?? null, Platform.OS, typeAnswerInCard),
        interruptAudioOnAnswer: settings.interruptAudioOnAnswer,
        liveProps: liveCardViewProps,
        liveSoundPlayingRef,
        gate: carriedSoundGateRef.current,
    });

    if (!hasStudyScope) {
        return <Redirect href="/decks" />;
    }

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={colors.accent} />
                    <Text style={styles.loadingText}>{t('common.loading')}</Text>
                </View>
            </View>
        );
    }

    const preview = getPreview();
    const subject = currentCard ? findSubject(cardContext?.subject ?? currentCard.subject) : null;
    const topic = currentCard ? (cardContext?.topic ?? currentCard.topic) : '';
    // The line above the card names where the card lives, and each part opens that deck's
    // overview over the reviewer: a distinct screen, so it is pushed and the back swipe returns
    // to the card. A course card names its course and topic; any other card its subdeck path.
    const homeDeckName = renderPayload?.homeDeck?.name ?? null;
    const contextCrumbs: ContextCrumb[] = [];
    if (subject) {
        const subjectDeckId = resolveSubjectDeckId(subject.id);
        const decks = subjectContextDecks(homeDeckName, subjectDeckId === 1 ? null : getDeck(subjectDeckId)?.name);
        contextCrumbs.push({ label: `${subject.icon} ${subject.name}`, deckName: decks.subject });
        if (topic) contextCrumbs.push({ label: localizeTopicName(locale, topic), deckName: decks.topic });
    } else if (homeDeckName) {
        // A card of no course names its subdeck rather than a stray "📝 › General".
        contextCrumbs.push(...deckContextCrumbs(homeDeckName, selectedDeckName));
    }
    const openContextDeck = (deckName: string) => router.push(getDeckOverviewPath(deckName) as any);
    const answerScale = (settings.answerButtonScalePercent ?? 100) / 100;
    // The grade buttons sink under the finger, so a grade is felt the moment it lands.
    const gradeButton = (grade: Grade, label: string, time: string, color: string, background: string) => (
        <PressableScale
            key={grade}
            style={[
                styles.answerBtn,
                settings.twoRowAnswerButtons && styles.answerBtnTwoRow,
                { backgroundColor: background, borderColor: background, minHeight: 56 * answerScale },
            ]}
            onPress={() => answerCard(grade)}
            activeOpacity={0.78}
            accessibilityRole="button"
            accessibilityLabel={l(`${label}, sonraki gösterim ${time}`, `${label}, next review ${time}`)}
        >
            {settings.showNextReviewTimes && <Text numberOfLines={1} style={[styles.btnTime, { color, fontSize: FontSize.sm * answerScale }]}>{time}</Text>}
            <Text numberOfLines={1} style={[styles.btnLabel, { color, fontSize: (isCompact ? 15 : 16) * answerScale }]}>{label}</Text>
        </PressableScale>
    );
    // Reserve the measured compact toolbar (and its optional palette) above the question. The
    // fallback protects the first frame before native layout measurement arrives.
    const whiteboardTopInset = whiteboardActive
        ? Math.max(whiteboardToolbarHeight, 52) + Spacing.md
        : 0;
    const catalogTier = getBkaCatalogTier();
    const isTrialCatalogScope = catalogTier === 'trial'
        && Boolean(selectedDeckName && getDeckByName(selectedDeckName)?.catalogPack === BKA_CATALOG_PACK);
    // A new learner's first deck is empty, and the free pack is the quickest way to cards: it
    // installs over this screen and opens on the pack (CatalogUnlockSheet's onUnlocked).
    // Two short centred lines: the whole sentence wrapped on a phone and left "ekle" alone.
    const emptyDeckCatalogOffer = isCatalogPurchaseSimulationEnabled() && catalogTier !== 'full' && catalogTier !== 'gold' ? (
        <View style={styles.catalogOffer}>
            <Button
                variant="secondary"
                style={styles.emptyActionWidth}
                label={l('Hazır TUS kartlarını ekle', 'Add ready-made TUS cards')}
                onPress={() => setCatalogUnlockVisible(true)}
                accessibilityLabel={l(
                    `Hazır ${formatCount(BKA_MANIFEST.totals.cards, 'tr')} TUS kartını ücretsiz ekle`,
                    `Add ${formatCount(BKA_MANIFEST.totals.cards, 'en')} ready-made TUS cards for free`,
                )}
            />
            <Text style={styles.catalogOfferHint}>
                {l(
                    `${formatCount(BKA_MANIFEST.totals.cards, 'tr')} kart · ücretsiz`,
                    `${formatCount(BKA_MANIFEST.totals.cards, 'en')} cards · free`,
                )}
            </Text>
        </View>
    ) : null;
    const trialPurchaseAction = isTrialCatalogScope ? (
        <TouchableOpacity
            style={styles.catalogPurchaseBtn}
            onPress={() => setCatalogUnlockVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={l('TUS Kartları tam paketini ücretsiz aç', 'Unlock the full TUS Cards package for free')}
        >
            <Text style={styles.catalogPurchaseBtnText}>{l('Tam paketi ücretsiz aç', 'Unlock the Full Pack for Free')}</Text>
            <Text style={styles.catalogPurchaseBtnHint}>
                {l(
                    `Ödeme olmadan ${formatCount(BKA_MANIFEST.totals.cards, locale)} kartın tamamına eriş`,
                    `Access all ${formatCount(BKA_MANIFEST.totals.cards, locale)} cards without payment`,
                )}
            </Text>
        </TouchableOpacity>
    ) : null;

    // Anki shows these around its congrats page (CongratsPage.svelte and the overview's bottom
    // bar in qt/aqt/overview.py): Custom Study for a regular deck, Rebuild for a filtered one, and
    // Unbury when the deck has buried cards. The page is the same while a learning card is still
    // to come, so the waiting state shows them as well as the finished one. A filtered deck gathers its cards by search and
    // usually holds none itself, so the empty-deck state (Add Card) skips it and a filtered deck
    // that runs dry ends on the finished state with Rebuild.
    // It changes the reviewer's scope in place, as the header's deck selector does.
    const nextDeckAction = nextDeck ? (
        <Button
            style={styles.primaryActionBtn}
            label={l(`Sıradaki: ${getDeckDisplayName(nextDeck.name)}`, `Next: ${getDeckDisplayName(nextDeck.name)}`)}
            onPress={() => handlePickDeck(nextDeck.name)}
            accessibilityLabel={l(
                `Sıradaki desteyi çalış: ${getDeckDisplayName(nextDeck.name)}, ${nextDeck.waiting} kart`,
                `Study the next deck: ${getDeckDisplayName(nextDeck.name)}, ${nextDeck.waiting} ${nextDeck.waiting === 1 ? 'card' : 'cards'}`,
            )}
        />
    ) : null;
    const finishedDeckActions = emptyStateDeck ? (
        <>
            {emptyStateDeck.isFiltered ? (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    label={l('Yeniden oluştur', 'Rebuild')}
                    onPress={handleRebuildFilteredDeck}
                    accessibilityLabel={l('Filtreli desteyi yeniden oluştur', 'Rebuild the filtered deck')}
                />
            ) : (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    label={l('Özel çalışma', 'Custom Study')}
                    onPress={() => setCustomStudyOpen(true)}
                    accessibilityLabel={l('Özel çalışma oturumu oluştur', 'Create a custom study session')}
                />
            )}
            {buriedInDeck > 0 ? (
                <Button
                    variant="secondary"
                    style={styles.secondaryActionBtn}
                    label={l(
                        `${buriedInDeck} gömülü kartı şimdi aç`,
                        `Unbury ${buriedInDeck} ${buriedInDeck === 1 ? 'card' : 'cards'} now`,
                    )}
                    onPress={() => { void handleUnburyDeck(); }}
                />
            ) : null}
        </>
    ) : null;

    const plainFrame = settings.studyFrameStyle === 'plain';
    // Anki underlines the count of the queue the card on screen was drawn from.
    const currentQueueBucket = currentCard ? queueCountBucket(currentCard.state.status) : null;
    const queueCountStyle = (bucket: keyof QueueStats, color: string) => [
        styles.queueCount,
        { color },
        currentQueueBucket === bucket && styles.queueCountCurrent,
    ];
    const queueCountsLabel = reviewerCountsLabel(l, queueStats);

    // Tinted grade buttons: the grade's colour names the button, its pale tint fills it.
    const gradePresentation: Record<Grade, { label: string; time: string; color: string; background: string }> | null = preview ? {
        1: { label: t('anki.again'), time: preview.again, color: colors.btnAgain, background: colors.btnAgainBg },
        2: { label: t('anki.hard'), time: preview.hard, color: colors.btnHard, background: colors.btnHardBg },
        3: { label: t('anki.good'), time: preview.good, color: colors.btnGood, background: colors.btnGoodBg },
        4: { label: t('anki.easy'), time: preview.easy, color: colors.btnEasy, background: colors.btnEasyBg },
    } : null;
    // Hidden answer buttons need a tap zone or swipe that grades; settings stored without one (an
    // older build, a restored backup) still get the buttons, so a revealed card can be answered.
    const answerButtonsShown = settings.showAnswerButtons !== false || !canGradeRevealedCard(settings);
    // The Tools button is a fixed-width column beside the grades, never a grade cell: in two-row
    // mode a cell of its own pushed Easy onto a third row.
    const toolsGradeButton = settings.showToolsOverlayButton ? (
        <TouchableOpacity
            style={styles.reviewerToolsGradeBtn}
            onPress={openMoreMenu}
            accessibilityRole="button"
            accessibilityLabel={l('Araçlar', 'Tools')}
        >
            <GearGlyph color={colors.textSecondary} size={16} />
            <Text numberOfLines={1} style={styles.reviewerToolsGradeLabel}>{l('Araçlar', 'Tools')}</Text>
        </TouchableOpacity>
    ) : null;
    const toolsOnLeft = settings.toolsOverlayPosition === 'left';
    const gradeButtons = gradePresentation ? visibleReviewerGrades(Boolean(settings.hideHardAndEasy)).map((grade) => {
        const presentation = gradePresentation[grade];
        return gradeButton(grade, presentation.label, presentation.time, presentation.color, presentation.background);
    }) : null;
    // One Continue button grades a multiple-choice card from the option picked; the verdict
    // above the bar's line says how the pick went and which grade it gives.
    const multipleChoiceButton = multipleChoiceGrading && gradePresentation ? (
        <PressableScale
            key="continue"
            style={styles.showAnswerBtn}
            onPress={() => answerCard(multipleChoiceGrading.grade)}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel={l(
                `Devam, ${gradePresentation[multipleChoiceGrading.grade].label} olarak değerlendirilir`,
                `Continue, graded ${gradePresentation[multipleChoiceGrading.grade].label}`,
            )}
        >
            <Text style={styles.showAnswerText}>{l('Devam', 'Continue')}</Text>
        </PressableScale>
    ) : null;
    const multipleChoiceVerdict = showingAnswer && multipleChoiceGrading && gradePresentation ? (
        <MultipleChoiceVerdict
            key={`${currentCard?.cardId}:${multipleChoiceGrading.outcome}`}
            outcome={multipleChoiceGrading.outcome}
            gradeLabel={gradePresentation[multipleChoiceGrading.grade].label}
            time={settings.showNextReviewTimes ? gradePresentation[multipleChoiceGrading.grade].time : null}
            haptic={settings.showAnswerFeedback !== false}
            l={l}
        />
    ) : null;
    const answerButtons = showingAnswer && multipleChoiceButton ? (
        <View style={styles.answerButtons}>
            {toolsOnLeft ? toolsGradeButton : null}
            {multipleChoiceButton}
            {toolsOnLeft ? null : toolsGradeButton}
        </View>
    ) : showingAnswer && gradePresentation && answerButtonsShown ? (
        <View style={styles.answerButtons}>
            {toolsOnLeft ? toolsGradeButton : null}
            {settings.twoRowAnswerButtons ? <View style={styles.answerButtonsTwoRows}>{gradeButtons}</View> : gradeButtons}
            {toolsOnLeft ? null : toolsGradeButton}
        </View>
    ) : null;

    const newStudyScreenEnabled = Boolean(settings.newStudyScreenEnabled);
    const toolbarPosition = newStudyScreenEnabled
        ? normalizeReviewerToolbarPosition(settings.reviewerToolbarPosition)
        : 'top';
    const hasFixedReviewControls = Boolean(currentCard && (!showingAnswer || answerButtons));
    // The answer bar's measured height already includes the home-indicator inset; the estimate
    // only covers the first frame, before the bar has been laid out.
    const answerBarClearance = hasFixedReviewControls
        ? (answerBarHeight > 0 ? answerBarHeight : Math.max(insets.bottom, Spacing.md) + (isCompact ? 78 : 86))
        : Math.max(insets.bottom, Spacing.md);
    const feedbackBottom = answerBarClearance
        + (toolbarPosition === 'bottom' && settings.showStudyTopBar !== false ? 54 : 0);
    const statusItems = (
        <ReviewerStatusItems
            compact={isCompact}
            reminder={autoAdvanceReminder}
            timerSeconds={cardDeckOptions.showTimer && currentCard ? answerSeconds : null}
            remainingMinutes={remainingMinutes}
        />
    );
    // Both toolbars end in the same four actions.
    const toolbarActions = (
        <View style={styles.toolbarActions}>
            <IconButton
                onPress={() => { void undoLast(); }}
                disabled={!canUndoReview(undoStack.length)}
                accessibilityLabel={undoOpLabel
                    ? l(`Geri al: ${undoOpLabel}`, `Undo: ${undoOpLabel}`)
                    : l('Geri alınacak işlem yok', 'Nothing to undo')}
            >
                <UndoIcon color={canUndoReview(undoStack.length) ? colors.textSecondary : colors.textMuted} size={22} />
            </IconButton>
            <IconButton
                onPress={openFlagMenu}
                disabled={!currentCard}
                accessibilityLabel={currentCard ? l('Bayrakla işaretle', 'Flag card') : l('İşaretlenecek kart yok', 'No card to flag')}
            >
                <FlagGlyph
                    color={currentFlag > 0 ? FLAG_COLORS[currentFlag].color : (!currentCard ? colors.textMuted : colors.textSecondary)}
                    size={18}
                    filled={currentFlag > 0}
                />
            </IconButton>
            <IconButton onPress={handleDeckOptions} accessibilityLabel={l('Deste ayarları', 'Deck settings')}>
                <GearGlyph color={colors.textSecondary} size={22} />
            </IconButton>
            <IconButton onPress={openMoreMenu} accessibilityLabel={l('Kart ve not seçenekleri', 'Card and note options')}>
                <MoreIcon color={colors.textSecondary} />
            </IconButton>
        </View>
    );
    const reviewerToolbar = newStudyScreenEnabled && settings.showStudyTopBar !== false ? (
        <View
            style={[
                styles.reviewerToolbar,
                toolbarPosition === 'top'
                    ? { paddingTop: insets.top }
                    : (!hasFixedReviewControls ? { paddingBottom: insets.bottom } : null),
            ]}
            accessibilityRole="toolbar"
        >
            <IconButton
                onPress={handleReturnToDecks}
                hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                accessibilityLabel={l('Destelere dön', 'Back to decks')}
            >
                <BackIcon color={colors.textSecondary} size={22} />
            </IconButton>

            <ReviewerDeckScope
                compact={isCompact}
                title={settings.showDeckTitle !== false ? reviewerDeckTitle : null}
                onPress={openDeckPicker}
                // The counts sit inside the button, which VoiceOver reads by its label alone.
                accessibilityLabel={reviewerDeckButtonLabel(l, {
                    deckTitle: reviewerDeckTitle,
                    counts: currentCard && settings.showRemainingCount ? queueStats : null,
                    streakDays: null,
                })}
                tooltip={l('Çalışılacak desteyi seç', 'Choose which deck to study')}
            >
                {currentCard && settings.showRemainingCount ? (
                    <View style={styles.queueCounts}>
                        <Text style={queueCountStyle('newCount', colors.badgeNew)}>{queueStats.newCount}</Text>
                        <Text style={queueCountStyle('learningCount', colors.badgeLearn)}>{queueStats.learningCount}</Text>
                        <Text style={queueCountStyle('reviewCount', colors.badgeReview)}>{queueStats.reviewCount}</Text>
                    </View>
                ) : settings.showDeckTitle === false ? (
                    <DeckGlyph color={colors.textMuted} size={20} />
                ) : null}
                <ChevronDownIcon color={colors.textMuted} size={16} />
            </ReviewerDeckScope>

            {statusItems}

            {toolbarActions}
        </View>
    ) : null;

    // One answer bar for both layouts, pinned above the home indicator as in AnkiMobile: the
    // Show Answer button and the grades stay where the thumb already is, card after card. The
    // classic layout centres its counts under them, "new + learning + review" as in Anki's bottom bar.
    const typeAnswerInBar = Boolean(typeAnswerField && !typeAnswerInCard && !showingAnswer);
    const showAnswerLongPressMs = settings.showAnswerLongPressMs ?? 0;
    const toolsInlineButton = (
        <TouchableOpacity
            style={styles.reviewerToolsInlineBtn}
            onPress={openMoreMenu}
            accessibilityRole="button"
            accessibilityLabel={l('Araçlar', 'Tools')}
        >
            <GearGlyph color={colors.textSecondary} size={20} />
        </TouchableOpacity>
    );
    const answerBar = currentCard && (hasFixedReviewControls || !newStudyScreenEnabled) ? (
        <View
            style={[
                styles.answerBar,
                {
                    paddingBottom: keyboardInset > 0
                        ? keyboardInset + Spacing.sm
                        : Math.max(insets.bottom, isCompact ? Spacing.lg : Spacing.md),
                },
            ]}
            onLayout={(event) => setAnswerBarHeight(event.nativeEvent.layout.height)}
        >
            <View style={styles.answerBarContent}>
                {typeAnswerInBar ? (
                    <TextInput
                        ref={nativeTypeAnswerRef}
                        style={[styles.typeAnswerInput, typeAnswerFocused && styles.typeAnswerInputFocused]}
                        value={typedAnswer}
                        onChangeText={setTypedAnswer}
                        onFocus={() => {
                            typeAnswerFocusRef.current = { focused: true, blurredAt: null };
                            setTypeAnswerFocused(true);
                        }}
                        onBlur={() => {
                            // A blur the card tap asked for (focused already false) arms nothing.
                            const lostFocus = typeAnswerFocusRef.current.focused;
                            typeAnswerFocusRef.current = { focused: false, blurredAt: lostFocus ? Date.now() : null };
                            setTypeAnswerFocused(false);
                        }}
                        placeholder={l('Yanıtını yaz…', 'Type your answer…')}
                        placeholderTextColor={colors.textMuted}
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={MAX_TYPE_ANSWER_CHARS}
                        returnKeyType="done"
                        onSubmitEditing={() => submitTypedAnswer(typedAnswer)}
                        accessibilityLabel={l('Yanıtın', 'Your answer')}
                    />
                ) : null}
                {!showingAnswer ? (
                    <View style={styles.reviewerAnswerRow}>
                        {settings.showToolsOverlayButton && settings.toolsOverlayPosition === 'left' ? toolsInlineButton : null}
                        <PressableScale
                            style={[styles.showAnswerBtn, settings.showToolsOverlayButton && styles.showAnswerBtnWithTools]}
                            onPress={showAnswerLongPressMs === 0 ? () => setShowingAnswer(true) : undefined}
                            onLongPress={showAnswerLongPressMs > 0 ? () => { longPressHaptic(); setShowingAnswer(true); } : undefined}
                            delayLongPress={showAnswerLongPressMs}
                            activeOpacity={0.82}
                            accessibilityRole="button"
                            accessibilityLabel={t('anki.showAnswer')}
                        >
                            <Text style={styles.showAnswerText}>{t('anki.showAnswer')}</Text>
                        </PressableScale>
                        {settings.showToolsOverlayButton && settings.toolsOverlayPosition !== 'left' ? toolsInlineButton : null}
                    </View>
                ) : answerButtons}
                {!newStudyScreenEnabled && settings.showRemainingCount ? (
                    <View style={styles.queueFooter} accessible accessibilityLabel={queueCountsLabel}>
                        <Text style={queueCountStyle('newCount', colors.badgeNew)}>{queueStats.newCount}</Text>
                        <Text style={styles.queueFooterSeparator}>+</Text>
                        <Text style={queueCountStyle('learningCount', colors.badgeLearn)}>{queueStats.learningCount}</Text>
                        <Text style={styles.queueFooterSeparator}>+</Text>
                        <Text style={queueCountStyle('reviewCount', colors.badgeReview)}>{queueStats.reviewCount}</Text>
                    </View>
                ) : null}
            </View>
        </View>
    ) : null;

    const classicToolbar = !newStudyScreenEnabled && settings.showStudyTopBar !== false ? (
        <View style={[styles.classicToolbar, { paddingTop: insets.top }]} accessibilityRole="toolbar">
            <IconButton
                onPress={handleReturnToDecks}
                hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                accessibilityLabel={l('Destelere dön', 'Back to decks')}
            >
                <BackIcon color={colors.textSecondary} size={22} />
            </IconButton>
            <TouchableOpacity
                style={styles.classicTitleButton}
                onPress={openDeckPicker}
                accessibilityRole="button"
                // The streak chip sits inside the button, which VoiceOver reads by its label alone.
                accessibilityLabel={reviewerDeckButtonLabel(l, {
                    deckTitle: reviewerDeckTitle,
                    counts: null,
                    streakDays: streak.current > 0 ? streak.current : null,
                })}
                {...webTitle(l('Çalışılacak desteyi seç', 'Choose which deck to study'))}
            >
                {/* Toolbar chrome between fixed icons: it grows less than content, as a navigation bar title does. */}
                {/* On the narrowest phones the four actions leave the title ~45 pt: two smaller lines keep the deck readable. */}
                <Text
                    style={[styles.classicToolbarTitle, isNarrowToolbar && styles.classicToolbarTitleNarrow]}
                    numberOfLines={isNarrowToolbar ? 2 : 1}
                    maxFontSizeMultiplier={1.15}
                >
                    {settings.showDeckTitle !== false ? reviewerDeckTitle : l('Deste seç', 'Select deck')}
                </Text>
                <ChevronDownIcon color={colors.textMuted} size={16} />
                {streak.current > 0 ? (
                    <View style={styles.streakChip}>
                        <FlameGlyph size={16} color={streak.studiedToday ? undefined : colors.textMuted} />
                        <Text style={[styles.streakChipText, !streak.studiedToday && styles.streakChipIdleText]}>{streak.current}</Text>
                    </View>
                ) : null}
            </TouchableOpacity>
            {statusItems}
            {toolbarActions}
        </View>
    ) : null;

    return (
        <View style={styles.container}>
            {settings.keepScreenOn ? <KeepAwakeGuard /> : null}
            {newStudyScreenEnabled && answerFeedback ? (
                <AnswerFeedbackBadge
                    key={answerFeedback.nonce}
                    lifetimeMs={ANSWER_FEEDBACK_MS}
                    style={[
                        styles.answerFeedback,
                        styles.answerFeedbackLeft,
                        styles.answerFeedbackAgain,
                        { bottom: feedbackBottom },
                        { pointerEvents: 'none' },
                    ]}
                    accessibilityLiveRegion="polite"
                >
                    <CloseIcon color={colors.onAccent} size={26} />
                </AnswerFeedbackBadge>
            ) : null}
            {/* Above the redesigned reviewer's "×" feedback, which an Again that makes a leech also shows. */}
            <ReviewerLeechNotice notice={leechNotice} bottom={feedbackBottom + (newStudyScreenEnabled ? 50 : 0)} />
            {newStudyScreenEnabled ? (toolbarPosition === 'top' ? reviewerToolbar : null) : classicToolbar}

            <View
                style={[
                    styles.contentArea,
                    (settings.showStudyTopBar === false || (newStudyScreenEnabled && toolbarPosition === 'bottom')) && { paddingTop: insets.top },
                ]}
            >
            {!currentCard && deckDescription !== '' && (
                <Text style={styles.deckDescription} numberOfLines={2}>{deckDescription}</Text>
            )}

            {/* The stage is the reviewer content region. Wrapping it in WhiteboardProvider keeps
                the drawing state and toolbar accessible across card transitions without losing ink. */}
            <WhiteboardProvider
                ref={whiteboardRef}
                active={whiteboardActive}
                canDraw={currentCard !== null}
                penColor={penColorForTheme(whiteboardDeckState, isDarkTheme, {
                    light: DEFAULT_WHITEBOARD_PEN_COLOR,
                    dark: DEFAULT_WHITEBOARD_PEN_COLOR,
                })}
                onPenColorChange={handleWhiteboardPenColor}
                stylusOnly={whiteboardStylusOnly}
                onContentChange={setWhiteboardHasContent}
                onToolbarHeightChange={setWhiteboardToolbarHeight}
                onDone={handleFinishWhiteboard}
            >
                {/* The swipe responder sits above the ScrollView, not inside it: React Native's iOS
                    ScrollView yields only to a JS responder that is its ancestor, so from inside it
                    every vertical drag became a scroll and the up/down swipes never fired. */}
                <View style={styles.cardStage} {...gesturePanResponder.panHandlers}>
                {whiteboardTopInset > 0 ? (
                    // This participates in layout, so the scroll viewport itself begins below the
                    // floating toolbar. The question therefore stays unobscured even while scrolling.
                    <View style={[{ height: whiteboardTopInset }, { pointerEvents: 'none' }]} />
                ) : null}

                <ScrollView
                    ref={reviewerScrollRef}
                    style={styles.cardScroll}
                    contentContainerStyle={[
                        styles.cardArea,
                        (!currentCard || settings.centerCardContent) && styles.cardAreaCentered,
                    ]}
                    keyboardShouldPersistTaps="handled"
                    scrollEventThrottle={16}
                    onScroll={handleReviewerScroll}
                    onScrollBeginDrag={cancelAnswerScroll}
                    onLayout={handleReviewerViewportLayout}
                    onContentSizeChange={handleReviewerContentSize}
                >
                    {currentCard ? (
                        <View
                            style={styles.cardContainer}
                            onLayout={(event) => { cardContainerYRef.current = event.nativeEvent.layout.y; }}
                        >
                            <View style={styles.cardMetaRow}>
                                <View style={styles.cardContext}>
                                    {contextCrumbs.map((crumb, index) => {
                                        const deckName = crumb.deckName;
                                        return (
                                            <Fragment key={index}>
                                                {index > 0 ? <ChevronRightIcon color={colors.textMuted} size={16} /> : null}
                                                <CardContextCrumb
                                                    label={crumb.label}
                                                    style={index === 0 ? styles.cardSubjectCrumb : styles.cardTopicCrumb}
                                                    textStyle={index === 0 ? styles.cardSubject : styles.cardTopic}
                                                    onPress={deckName ? () => openContextDeck(deckName) : undefined}
                                                    accessibilityLabel={l(
                                                        `${crumb.label}, deste özetini aç`,
                                                        `${crumb.label}, open deck overview`,
                                                    )}
                                                />
                                            </Fragment>
                                        );
                                    })}
                                    {previewMode ? (
                                        <Text style={styles.previewLabel} numberOfLines={1}>{`· ${l('Önizleme', 'Preview')}`}</Text>
                                    ) : null}
                                </View>
                                <GoldCardTimer owner={renderPayload?.noteType} />
                                {newStudyScreenEnabled && streak.current > 0 ? (
                                    <View
                                        style={styles.streakChip}
                                        accessible
                                        accessibilityLabel={reviewerStreakLabel(l, streak.current)}
                                    >
                                        <FlameGlyph size={16} color={streak.studiedToday ? undefined : colors.textMuted} />
                                        <Text style={[styles.streakChipText, !streak.studiedToday && styles.streakChipIdleText]}>{streak.current}</Text>
                                    </View>
                                ) : null}
                            </View>
                            <Pressable
                                ref={cardFrameRef}
                                style={[
                                    styles.cardBody,
                                    plainFrame && styles.cardBodyPlain,
                                    settings.centerCardContent && styles.cardBodyCentered,
                                ]}
                                onLayout={(event) => { cardBodyYRef.current = event.nativeEvent.layout.y; }}
                                onPress={handleCardFramePress}
                                disabled={!settings.ninePointTouchEnabled || !renderPayload}
                                accessible={false}
                                // Tap zones are for touch; the keyboard has its own keys for them.
                                tabIndex={-1}
                            >
                                {currentNoteMarked || currentFlag > 0 ? (
                                    <View
                                        style={[styles.cardIndicators, { pointerEvents: 'none' }]}
                                        accessible
                                        accessibilityLabel={[
                                            currentNoteMarked ? l('Not işaretli', 'Note marked') : '',
                                            currentFlag > 0 ? cardFlagName(locale, currentFlag) : '',
                                        ].filter(Boolean).join(', ')}
                                    >
                                        {currentNoteMarked ? (
                                            <StarGlyph size={16} filled />
                                        ) : null}
                                        {currentFlag > 0 ? (
                                            <FlagGlyph color={FLAG_COLORS[currentFlag].color} size={16} filled />
                                        ) : null}
                                    </View>
                                ) : null}
                                <View
                                    ref={cardDocumentRef}
                                    onLayout={(event) => {
                                        cardFrameYRef.current = event.nativeEvent.layout.y;
                                        scrollToPendingAnswer();
                                    }}
                                >
                                {carriedCardView}
                                {liveCardViewProps ? (
                                    <View key={liveCardViewKey}>
                                        <CardWebView {...liveCardViewProps} />
                                    </View>                                ) : !showingAnswer ? (
                                    settings.ninePointTouchEnabled ? (
                                        <Pressable
                                            onLayout={(event) => setFallbackTapSurface(event.nativeEvent.layout)}
                                            onPress={(event) => handleCardTap(
                                                event.nativeEvent.locationX / fallbackTapSurface.width,
                                                event.nativeEvent.locationY / fallbackTapSurface.height,
                                            )}
                                        >
                                            <Text style={styles.questionText}>{currentCard.question}</Text>
                                        </Pressable>
                                    ) : <Text style={styles.questionText}>{currentCard.question}</Text>
                                ) : (
                                    settings.ninePointTouchEnabled ? (
                                        <Pressable
                                            style={styles.answerSection}
                                            onLayout={(event) => setFallbackTapSurface(event.nativeEvent.layout)}
                                            onPress={(event) => handleCardTap(
                                                event.nativeEvent.locationX / fallbackTapSurface.width,
                                                event.nativeEvent.locationY / fallbackTapSurface.height,
                                            )}
                                        >
                                            <View style={styles.answerDivider} />
                                            <Text style={styles.answerText}>{currentCard.answer}</Text>
                                        </Pressable>
                                    ) : (
                                        <View style={styles.answerSection}>
                                            <View style={styles.answerDivider} />
                                            <Text style={styles.answerText}>{currentCard.answer}</Text>
                                        </View>
                                    )
                                )}
                                </View>
                                <WhiteboardCanvas
                                    style={[
                                        StyleSheet.absoluteFill,
                                        {
                                            borderRadius: plainFrame ? 0 : CARD_FRAME_RADIUS,
                                            overflow: 'hidden',
                                        },
                                    ]}
                                />
                            </Pressable>
                        </View>
                    ) : nextLearningDue ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyIcon}>
                                <HourglassGlyph color={colors.accent} size={28} />
                            </View>
                            <Text style={styles.emptyTitle}>{l('Şimdilik hepsi bu kadar', 'That’s All for Now')}</Text>
                            <Text style={styles.countdownText}>{countdown}</Text>
                            <Text style={styles.emptyDesc}>
                                {l('Şu anda hazır olan tüm kartları tamamladın. ', 'You’ve completed every card currently available. ')}
                                {l(
                                    `${upcomingCardsCount > 0 ? upcomingCardsCount : (queueStats.learningCount > 0 ? queueStats.learningCount : 1)} kart süre dolunca gösterilecek.`,
                                    `${upcomingCardsCount > 0 ? upcomingCardsCount : (queueStats.learningCount > 0 ? queueStats.learningCount : 1)} ${(upcomingCardsCount || queueStats.learningCount) === 1 ? 'card' : 'cards'} will appear when time is up.`,
                                )}
                                {l(' İstersen beklemeden devam edebilirsin.', ' You can also continue without waiting.')}
                            </Text>
                            <Button
                                style={styles.primaryActionBtn}
                                label={l('Beklemeden çalış', 'Study Now')}
                                onPress={handleStudyAhead}
                                accessibilityLabel={l('Bekleme süresini atla ve hemen çalış', 'Skip the wait and study now')}
                                accessibilityHint={l('Zamanlayıcıyı beklemeden öğrenme kartlarını şimdi çalışır', 'Studies queued learning cards now without waiting for the timer')}
                            />
                            {/* Anki's congrats page keeps these while a learning card is waiting too. */}
                            {finishedDeckActions}
                            <Button
                                variant="secondary"
                                style={styles.secondaryActionBtn}
                                icon={<GearGlyph color={colors.textSecondary} size={16} />}
                                label={l('Bekleme ayarları', 'Learn-ahead settings')}
                                onPress={() => router.push('/settings')}
                                accessibilityLabel={l('Ayarları aç', 'Open settings')}
                            />
                            {trialPurchaseAction}
                            <Text style={styles.emptySub}>
                                {l('Bugün tüm destelerde', 'You gave')} <Text style={{ fontWeight: '600' }}>{sessionStats.reviewed}</Text> {l('cevap verdin.', sessionStats.reviewed === 1 ? 'answer today across all decks.' : 'answers today across all decks.')}
                            </Text>
                        </View>
                    ) : emptyStateDeck?.isFiltered && emptyStateDeck.filteredDeckEmpty ? (
                        <EmptyState
                            title={l('Filtreli deste boş', 'This Filtered Deck Is Empty')}
                            body={l(
                                'Kartlar ait oldukları destelere döndü. Deste, kayıtlı filtre kurallarıyla yeniden oluşturulabilir.',
                                'Its cards are back in their home decks. Rebuild it to gather cards again with its saved filter rules.',
                            )}
                            action={(
                                <View style={styles.emptyActions}>
                                    <Button
                                        style={styles.emptyActionWidth}
                                        label={l('Yeniden oluştur', 'Rebuild')}
                                        onPress={handleRebuildFilteredDeck}
                                        accessibilityLabel={l('Filtreli desteyi yeniden oluştur', 'Rebuild the filtered deck')}
                                    />
                                    <Button
                                        variant="secondary"
                                        style={styles.emptyActionWidth}
                                        label={l('Destelere dön', 'Back to Decks')}
                                        onPress={handleReturnToDecks}
                                        accessibilityLabel={l('Destelere dön', 'Back to decks')}
                                    />
                                </View>
                            )}
                        />
                    ) : totalDeckCards === 0 && !emptyStateDeck?.isFiltered ? (
                        <EmptyState
                            title={l('Bu Deste Henüz Boş', 'This Deck is Empty')}
                            body={selectedDeckName
                                ? l(
                                    `“${reviewerDeckTitle}” destesinde henüz kart bulunmuyor. Yeni kart ekleyerek çalışmaya başlayabilirsin.`,
                                    `There are no cards in “${reviewerDeckTitle}” yet. Add cards to start studying.`,
                                )
                                : l('Bu kapsamda henüz kart bulunmuyor.', 'There are no cards in this scope yet.')}
                            action={(
                                <View style={styles.emptyActions}>
                                    <Button
                                        style={styles.emptyActionWidth}
                                        label={l('Kart Ekle', 'Add Card')}
                                        onPress={handleAddNote}
                                        accessibilityLabel={l('Yeni kart ekle', 'Add new card')}
                                    />
                                    {emptyDeckCatalogOffer}
                                    <Button
                                        variant="secondary"
                                        style={styles.emptyActionWidth}
                                        label={l('Destelere dön', 'Back to Decks')}
                                        onPress={handleReturnToDecks}
                                        accessibilityLabel={l('Destelere dön', 'Back to decks')}
                                    />
                                    {trialPurchaseAction}
                                </View>
                            )}
                        />
                    ) : (
                        <View style={styles.emptyState}>
                            <Mascot pose="approve" style={styles.emptyMascot} />
                            <Text style={styles.emptyTitle}>{l('Bugünlük bitti', 'All Done for Today')}</Text>
                            {countdown && upcomingCardsCount > 0 ? (
                                <Text style={styles.countdownText}>{countdown}</Text>
                            ) : null}
                            <Text style={styles.emptyDesc}>
                                {selectedDeckName
                                    ? l(
                                        `“${reviewerDeckTitle}” destesi için bugünlük tüm kartlar tamamlandı.`,
                                        `All cards in “${reviewerDeckTitle}” are complete for today.`,
                                    )
                                    : selectedTopic
                                        ? l(
                                            `“${selectedTopic}” konusu için bugünlük tüm kartlar tamamlandı.`,
                                            `All cards in the “${selectedTopic}” topic are complete for today.`,
                                        )
                                        : selectedSubject
                                            ? l(
                                                `“${findSubject(selectedSubject)?.name ?? selectedSubject}” dersi için bugünlük tüm kartlar tamamlandı.`,
                                                `All cards in the “${findSubject(selectedSubject)?.name ?? selectedSubject}” subject are complete for today.`,
                                            )
                                            : l('Tüm dersler için bugünlük tüm kartlar tamamlandı.', 'All cards across all subjects are complete for today.')}
                            </Text>
                            {heldBackReviewCount > 0 ? (
                                <Text style={styles.emptyInfo}>
                                    {l(
                                        `Günlük tekrar limiti doldu — ${heldBackReviewCount} tekrar kartı süre dolunca gösterilecek. Devam etmek istersen limiti Deste Seçenekleri’nden artırabilirsin.`,
                                        `Today's review limit was reached — ${heldBackReviewCount} review cards will appear when time is up. To continue, increase the limit in Deck Options.`,
                                    )}
                                </Text>
                            ) : upcomingCardsCount > 0 ? (
                                <Text style={styles.emptyInfo}>
                                    {l(
                                        `${upcomingCardsCount} kart süre dolunca gösterilecek.`,
                                        `${upcomingCardsCount} ${upcomingCardsCount === 1 ? 'card' : 'cards'} will appear when time is up.`,
                                    )}
                                </Text>
                            ) : null}
                            {nextDeckAction}
                            {heldBackReviewCount > 0 && (
                                <Button
                                    variant="secondary"
                                    style={styles.secondaryActionBtn}
                                    icon={<GearGlyph color={colors.textSecondary} size={16} />}
                                    label={l('Tekrar limitini artır', 'Increase Review Limit')}
                                    onPress={() => router.push(`/deck-options?deckId=${targetDeckId}&focus=reviewLimit&scope=deck` as any)}
                                    accessibilityLabel={l('Deste seçeneklerinden tekrar limitini artır', 'Increase review limit in deck options')}
                                />
                            )}
                            {finishedDeckActions}
                            <Button
                                variant="secondary"
                                style={styles.secondaryActionBtn}
                                label={l('Destelere dön', 'Back to Decks')}
                                onPress={handleReturnToDecks}
                                accessibilityLabel={l('Destelere dön', 'Back to decks')}
                            />
                            <Text style={styles.emptySub}>
                                {l('Bugün tüm destelerde', 'You gave')} <Text style={{ fontWeight: '600' }}>{sessionStats.reviewed}</Text> {l('cevap verdin.', sessionStats.reviewed === 1 ? 'answer today across all decks.' : 'answers today across all decks.')}
                            </Text>
                            {trialPurchaseAction}
                        </View>
                    )}
                </ScrollView>

                    <WhiteboardToolbar toolbarTopOffset={0} />
                </View>
            </WhiteboardProvider>

            {newStudyScreenEnabled && toolbarPosition === 'bottom' ? reviewerToolbar : null}

            {/* Just above the answer bar's line: how an automatically graded card went. */}
            {answerBar ? multipleChoiceVerdict : null}
            {answerBar}

            {Platform.OS !== 'web' && pathname === '/' && !toolsMenuVisible && !flagMenuVisible && !deckPickerVisible && !catalogUnlockVisible && !customStudyOpen && (
                <TextInput
                    ref={nativeShortcutCaptureRef}
                    value=""
                    onChangeText={() => undefined}
                    onKeyPress={(event) => {
                        const key = event.nativeEvent.key;
                        if (nativeKeyRepeatGuardRef.current.accept(key, Date.now())) handleShortcutKey(key);
                    }}
                    showSoftInputOnFocus={false}
                    caretHidden
                    autoCapitalize="none"
                    autoCorrect={false}
                    contextMenuHidden
                    accessible={false}
                    importantForAccessibility="no-hide-descendants"
                    style={styles.hardwareKeyboardCapture}
                />
            )}

            {currentCard && settings.showToolsOverlayButton && !hasFixedReviewControls && !toolsMenuVisible && !flagMenuVisible && !deckPickerVisible && !catalogUnlockVisible ? (
                <TouchableOpacity
                    style={[
                        styles.toolsOverlayButton,
                        settings.toolsOverlayPosition === 'left' ? styles.toolsOverlayLeft : styles.toolsOverlayRight,
                        { bottom: (answerBar ? answerBarHeight : Math.max(insets.bottom, 12)) + 12 },
                    ]}
                    onPress={openMoreMenu}
                    accessibilityRole="button"
                    accessibilityLabel={l('Araçlar', 'Tools')}
                >
                    <GearGlyph color={colors.accent} size={22} />
                </TouchableOpacity>
            ) : null}

            </View>

            <CardOptionsMenu
                visible={toolsMenuVisible}
                onClose={closeOptionsMenu}
                hasCurrentCard={Boolean(currentCard)}
                cardSuspended={currentCard ? currentCard.state.suspended : false}
                noteMarked={currentNoteMarked}
                hasSiblingCards={hasSiblingCards}
                canReplayAudio={canReplayAudio}
                onReplayAudio={replayAudio}
                onBuryCard={handleBury}
                onSuspendCard={handleToggleSuspendCard}
                loadResetCardDefaults={loadResetCardDefaults}
                onResetCard={handleResetCard}
                onSetDueDate={handleSetDueDate}
                onDeckOptions={handleDeckOptions}
                onCardInfo={currentCard ? handleCardInfo : undefined}
                onToggleMarkNote={handleToggleMarkNote}
                onBuryNote={handleBuryNote}
                onSuspendNote={handleSuspendNote}
                canDeleteNote={!isCurrentCardCatalog}
                onDeleteNote={handleDeleteNote}
                canUndo={undoStack.length > 0}
                onUndo={undoLast}
                undoLabel={undoOpLabel}
                canRedo={redoStack.length > 0}
                onRedo={redoLast}
                redoLabel={redoOpLabel}
                onAddNote={handleAddNote}
                onEditNote={handleEditNote}
                noteTags={renderPayload?.note.tags.join(' ') ?? ''}
                onSaveTags={handleSaveTags}
                whiteboardActive={whiteboardActive}
                whiteboardHasContent={whiteboardHasContent}
                onToggleWhiteboard={toggleWhiteboard}
                onUndoWhiteboard={() => whiteboardRef.current?.undo()}
                stylusOnly={whiteboardStylusOnly}
                onToggleStylus={toggleWhiteboardStylus}
                onClearWhiteboard={handleClearWhiteboard}
                onSaveWhiteboard={handleSaveWhiteboard}
                onDisableWhiteboard={handleDisableWhiteboard}
                voicePlaybackEnabled={voicePlaybackEnabled}
                onToggleVoicePlayback={handleToggleVoicePlayback}
            />

            {currentCard && (
                <ReviewerFlagMenu
                    visible={flagMenuVisible}
                    currentFlag={currentFlag}
                    onClose={closeFlagMenu}
                    onSelect={handleFlag}
                />
            )}

            <DeckPickerModal
                visible={deckPickerVisible}
                colors={colors}
                decks={deckPickerItems}
                selectedDeckName={selectedDeckName}
                activeDeckName={activeStudyDeckName}
                title={l('Deste seç', 'Select Deck')}
                allDecksLabel={l('Tüm desteler', 'All Decks')}
                searchPlaceholder={l('Desteleri filtrele', 'Filter decks')}
                emptySearchLabel={l('Aramanla eşleşen deste yok. Kelimelerin başını yaz; örneğin “farm”.', 'No decks match your search. Type the start of a word, for example “anat”.')}
                cancelLabel={t('common.cancel')}
                closeAccessibilityLabel={l('Deste seçiciyi kapat', 'Close deck picker')}
                searchAccessibilityLabel={l('Deste ara', 'Search decks')}
                createAccessibilityLabel={l('Yeni deste oluştur', 'Create new deck')}
                onClose={() => setDeckPickerVisible(false)}
                onSelect={handlePickDeck}
                onCreateDeck={(name) => {
                    const created = createOrSelectDeck(name);
                    invalidateCollection();
                    return created.name;
                }}
            />
            <CatalogUnlockSheet
                visible={catalogUnlockVisible}
                onClose={() => setCatalogUnlockVisible(false)}
                onUnlocked={(rootDeckName) => {
                    setCatalogUnlockVisible(false);
                    setSelectedDeckName(rootDeckName);
                }}
            />
            {/* Kept mounted so the sheet can slide away after it closes. */}
            <CustomStudyModal
                visible={customStudyOpen}
                deck={emptyStateDeck}
                settings={settings}
                onClose={() => setCustomStudyOpen(false)}
                onChanged={invalidateCollection}
                onSessionCreated={handleCustomStudySession}
            />
            {filteredOptionsDeck ? (
                <FilteredDeckOptionsModal
                    visible
                    deck={filteredOptionsDeck}
                    settings={settings}
                    onClose={() => setFilteredOptionsDeck(null)}
                    onSaved={(nextDeckName) => {
                        if (selectedDeckName === filteredOptionsDeck.name && nextDeckName !== selectedDeckName) {
                            setSelectedDeckName(nextDeckName);
                        }
                        setFilteredOptionsDeck(null);
                        invalidateCollection();
                    }}
                />
            ) : null}
        </View>
    );
}

function createStyles(colors: ColorScheme, isCompact: boolean) {
    return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgPrimary },
    hardwareKeyboardCapture: { position: 'absolute', width: 1, height: 1, left: -10, bottom: 0, opacity: 0 },
    answerFeedback: {
        position: 'absolute',
        zIndex: 300,
        width: 42,
        height: 42,
        borderRadius: Radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        ...Shadow.floating,
    },
    answerFeedbackLeft: { left: Spacing.lg },
    answerFeedbackAgain: { backgroundColor: colors.btnAgain },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
    loadingText: { fontSize: FontSize.md, color: colors.textMuted },

    reviewerToolbar: {
        flexDirection: 'row',
        flexWrap: isCompact ? 'wrap' : 'nowrap',
        alignItems: 'center',
        minHeight: 54,
        paddingHorizontal: isCompact ? Spacing.xs : Spacing.lg,
        backgroundColor: colors.bgPrimary,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: colors.borderLight,
    },
    classicToolbar: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 56,
        paddingHorizontal: isCompact ? Spacing.xs : Spacing.lg,
        backgroundColor: colors.bgPrimary,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.borderLight,
    },
    classicTitleButton: { flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.xs },
    classicToolbarTitle: { flexShrink: 1, fontSize: FontSize.lg, fontWeight: '600', color: colors.textPrimary },
    classicToolbarTitleNarrow: { fontSize: FontSize.md, lineHeight: 17 },
    toolbarActions: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto' },

    // The streak beside the deck name: the flame carries the colour, the number stays in the
    // text greys, and nothing sits behind them.
    streakChip: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: Spacing.xxs },
    // Not studied yet today: the streak greys out, with no opacity on top.
    streakChipIdleText: { color: colors.textMuted },
    streakChipText: { fontSize: FontSize.sm, fontWeight: '600', color: colors.textSecondary },

    contentArea: { flex: 1, position: 'relative', overflow: 'hidden' },
    cardContext: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.s6 },
    cardStage: { flex: 1, minHeight: 0 },
    cardScroll: { flex: 1, minHeight: 0 },
    cardArea: {
        flexGrow: 1,
        paddingHorizontal: isCompact ? Spacing.lg : Spacing.xxl,
        paddingTop: isCompact ? Spacing.md : Spacing.lg,
        paddingBottom: Spacing.xl,
        alignItems: 'center',
    },
    cardAreaCentered: { justifyContent: 'center' },
    cardContainer: { width: '100%', maxWidth: 760 },
    cardMetaRow: {
        minHeight: 28,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingHorizontal: Spacing.xs,
        marginBottom: Spacing.sm,
    },

    // The parts hug their text, so a tap on the empty rest of the line opens nothing.
    cardSubjectCrumb: { flexShrink: 0, maxWidth: isCompact ? '55%' : 260 },
    cardTopicCrumb: { flexShrink: 1, minWidth: 0 },
    cardSubject: { fontSize: FontSize.sm, fontWeight: '600', color: colors.accent },
    cardTopic: { fontSize: FontSize.sm, color: colors.textMuted },
    // A filtered deck that does not reschedule: one more quiet word in the line, not a badge.
    previewLabel: { flexShrink: 0, fontSize: FontSize.sm, color: colors.textMuted },
    deckDescription: {
        fontSize: FontSize.sm,
        color: colors.textMuted,
        paddingHorizontal: isCompact ? Spacing.md : Spacing.xxl,
        paddingVertical: Spacing.s6,
        backgroundColor: colors.bgSecondary,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderLight,
    },
    cardBody: {
        position: 'relative',
        justifyContent: 'center',
        backgroundColor: colors.reviewerCard,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.reviewerCardBorder,
        borderRadius: CARD_FRAME_RADIUS,
        paddingHorizontal: isCompact ? Spacing.lg : Spacing.xxl,
        paddingVertical: isCompact ? Spacing.xl : Spacing.xxxl,
        minHeight: isCompact ? 200 : 260,
    },
    cardBodyPlain: {
        backgroundColor: 'transparent',
        borderWidth: 0,
        borderRadius: 0,
        paddingHorizontal: Spacing.xs,
        paddingVertical: Spacing.sm,
        minHeight: 0,
    },
    cardBodyCentered: { minHeight: isCompact ? 320 : 420, justifyContent: 'center' },
    cardIndicators: {
        position: 'absolute',
        top: Spacing.sm,
        left: Spacing.sm,
        right: Spacing.sm,
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    questionText: { fontSize: FontSize.xxl, fontWeight: '500', lineHeight: 32, color: colors.textPrimary },

    typeAnswerInput: {
        width: '100%',
        minHeight: 50,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: Radius.button,
        backgroundColor: colors.bgInput,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        fontSize: 17,
        color: colors.textPrimary,
    },
    typeAnswerInputFocused: { borderColor: colors.accent },
    toolsOverlayButton: {
        position: 'absolute',
        zIndex: 240,
        width: 50,
        height: 50,
        borderRadius: Radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bgCard,
        borderWidth: 1,
        borderColor: colors.border,
        ...Shadow.floating,
    },
    toolsOverlayLeft: { left: Spacing.md },
    toolsOverlayRight: { right: Spacing.md },

    answerSection: {
        marginTop: Spacing.lg,
    },
    answerDivider: {
        height: 1,
        backgroundColor: colors.border,
        marginBottom: Spacing.xl,
    },
    answerText: { fontSize: FontSize.md, lineHeight: 26, color: colors.textSecondary },

    showAnswerBtn: {
        width: '100%',
        minHeight: 54,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.xl,
        backgroundColor: colors.accent,
        borderRadius: Radius.button,
        alignItems: 'center',
        justifyContent: 'center',
    },
    showAnswerText: { fontSize: 17, fontWeight: '600', color: colors.onAccent, letterSpacing: 0.2 },

    answerBar: {
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: isCompact ? Spacing.lg : Spacing.xxl,
        paddingTop: Spacing.sm,
        backgroundColor: colors.bgPrimary,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.border,
    },
    answerBarContent: { width: '100%', maxWidth: 760, gap: Spacing.sm },
    queueFooter: {
        minHeight: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.s6,
    },
    queueFooterSeparator: { fontSize: FontSize.sm, color: colors.textMuted },
    reviewerAnswerRow: {
        width: '100%',
        maxWidth: 760,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    showAnswerBtnWithTools: {
        flex: 1,
    },
    reviewerToolsInlineBtn: {
        width: 54,
        height: 54,
        borderRadius: Radius.button,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bgSecondary,
        borderWidth: 1,
        borderColor: colors.border,
    },
    // Not built on answerBtn: its `flex: 1` overridden by `flex: 0` becomes CSS `flex: 0` (a 0%
    // basis) on web, which squeezed the button to its padding. The row stretches it to the grades' height.
    reviewerToolsGradeBtn: {
        width: isCompact ? 48 : 56,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.sm,
        paddingHorizontal: 4,
        borderRadius: Radius.button,
        borderWidth: 1,
        gap: 1,
        backgroundColor: colors.bgSecondary,
        borderColor: colors.border,
    },
    reviewerToolsGradeLabel: {
        fontSize: FontSize.xs,
        fontWeight: '600',
        color: colors.textMuted,
    },
    answerButtons: { width: '100%', flexDirection: 'row', gap: isCompact ? 8 : 10 },
    answerButtonsTwoRows: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: isCompact ? 8 : 10 },
    answerBtn: {
        flex: 1,
        minWidth: 0,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 56,
        paddingVertical: Spacing.sm,
        paddingHorizontal: 4,
        borderRadius: Radius.button,
        borderWidth: 1,
        gap: 1,
    },
    answerBtnTwoRow: { flexBasis: '47%', flexGrow: 1 },
    btnTime: { opacity: 0.8, fontSize: FontSize.sm, fontWeight: '600', fontVariant: ['tabular-nums'] as any },
    btnLabel: { fontSize: isCompact ? FontSize.md : FontSize.lg, fontWeight: '600' },

    queueCounts: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: isCompact ? 7 : 9 },
    queueCount: { fontSize: FontSize.md, fontWeight: '600', fontVariant: ['tabular-nums'] as any },
    queueCountCurrent: { textDecorationLine: 'underline' },

    emptyState: { alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: 40 },
    // The empty state's glyph stands alone over its title, with no tinted disc.
    emptyIcon: { alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
    // "Bugünlük bitti" shows the lab-coat bear over its title (components/Mascot).
    emptyMascot: { marginBottom: Spacing.sm },
    countdownText: {
        fontSize: 44,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: Spacing.md,
        fontVariant: ['tabular-nums'] as any,
    },
    emptyTitle: { fontSize: FontSize.xxl, fontWeight: '600', color: colors.textPrimary, marginBottom: Spacing.sm, textAlign: 'center' },
    emptyDesc: { fontSize: FontSize.md, lineHeight: 22, color: colors.textSecondary, textAlign: 'center', maxWidth: 520 },
    emptyInfo: {
        fontSize: FontSize.md,
        lineHeight: 20,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: Spacing.lg,
        maxWidth: 520,
        backgroundColor: colors.bgCard,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
        borderRadius: Radius.card,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.lg,
        overflow: 'hidden',
    },
    // Layout only: the buttons are the kit's.
    primaryActionBtn: { minWidth: 220, marginTop: Spacing.xl },
    secondaryActionBtn: { minWidth: 220, marginTop: Spacing.sm },
    emptyActions: { alignItems: 'center', gap: Spacing.sm },
    emptyActionWidth: { minWidth: 220 },
    catalogPurchaseBtn: {
        width: '100%',
        maxWidth: 420,
        marginTop: Spacing.lg,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.lg,
        borderRadius: Radius.button,
        backgroundColor: colors.accent,
        alignItems: 'center',
    },
    catalogPurchaseBtnText: { color: colors.onAccent, fontSize: FontSize.md, fontWeight: '600' },
    catalogPurchaseBtnHint: { color: colors.onAccent, opacity: 0.82, fontSize: FontSize.xs, marginTop: 3 },
    catalogOffer: { alignItems: 'center', gap: Spacing.xs },
    catalogOfferHint: { fontSize: FontSize.sm, color: colors.textMuted, textAlign: 'center' },
    emptySub: { fontSize: FontSize.md, color: colors.textSecondary, marginTop: Spacing.lg },
    });
}

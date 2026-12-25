import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView } from 'react-native';
import { useNextDeckToStudy } from '../../hooks/useNextDeckToStudy';
import { ActiveElapsedTimer } from '../../lib/activeElapsedTimer';
import { getAllDecks, getBuriedCountForDeck, getDeck, getDeckByName } from '../../lib/deckManager';
import { type SupportedLocale, reviewerOpName } from '../../lib/i18n';
import type { Deck } from '../../lib/models';
import type { StudyStreak } from '../../lib/reviewLogger';
import { KeyRepeatGuard, RevealGradeGuard } from '../../lib/reviewerInputGuards';
import { reviewerUndoKeys } from '../../lib/reviewerPresentation';
import type { ReviewerSurface } from '../../lib/reviewerSurface';
import { loadReviewerTtsEnabled } from '../../lib/reviewerTtsState';
import { type UndoEntry, undoEntryOp } from '../../lib/reviewerUndoSteps';
import { todayLocalYMD } from '../../lib/scheduler';
import { getDeckTotalCardCount } from '../../lib/studyRepository';
import { TimeboxTracker } from '../../lib/timebox';
import type { AppSettings, SessionStats, StudyCard } from '../../lib/types';
import { DEFAULT_WHITEBOARD_DECK_STATE, type WhiteboardDeckState } from '../../lib/whiteboardSession';
import { TextInput } from '../AppText';
import type { WhiteboardHandle } from '../WhiteboardOverlay';
import type { ReviewerLeechNoticeState } from './ReviewerLeechNotice';
import type { QueueStats } from './reviewerScreen';

// Study-ahead passes survive the study screen unmounting (hopping to another deck via the
// deck list and back). A pass is consumed by answering its card — never by navigation.
let persistedStudyAheadIds: number[] = [];

interface ReviewerSessionInput {
    selectedDeckName: string | null;
    collectionVersion: number;
    settings: AppSettings;
    locale: SupportedLocale;
}

/**
 * What the study screen holds while it is open: the queue and the card in front, which side shows,
 * the undo and redo stacks, the open surfaces, the whiteboard's switches and the clocks. The hooks
 * next to it take this object and act on it; `useReviewerSessionSync` keeps its refs in step.
 */
export function useReviewerSession({ selectedDeckName, collectionVersion, settings, locale }: ReviewerSessionInput) {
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

    return {
        sessionStatsRef, sessionStats, currentCardRef, currentCard, queueRef, queue,
        previousDeckScopeRef, setQueue, setCurrentCard, setShowingAnswer, setTypedAnswer,
        setOptionPick, setUndoStack, setRedoStack, setWhiteboardHasContent, whiteboardRef,
        inkedCardIdRef, loading, targetDeckId, whiteboardDeckStateRef, setWhiteboardDeckState,
        setWhiteboardActive, setWhiteboardStylusOnly, appIsActiveRef, setAppForegrounded,
        answerTimerRef, autoAdvanceTimerRef, whiteboardActiveRef, autoAdvanceInteractionRef,
        timeboxTrackerRef, scheduledRefreshRef, studyAheadIdsRef, whiteboardHasContentRef,
        setNextLearningDue, setQueueStats, setHeldBackReviewCount, setUpcomingCardsCount,
        answersSinceRefreshRef, setSessionStats, setStreak, setAverageAnswerMs, setLoading,
        studyAheadPass, isMutatingRef, showingAnswer, setAnswerSeconds, averageAnswerMs, queueStats,
        revealGradeGuardRef, reviewerScrollRef, nextLearningDue, upcomingCardsCount, setCountdown,
        lastGradeTapAtRef, setAnswerFeedback, setLeechNotice, setStudyAheadCardIds, answerFeedback,
        leechNotice, undoStack, redoStack, setFilteredOptionsDeck, setAutoAdvanceReminder,
        autoAdvanceBlocked, setStudyAheadPass, optionPick, voicePlaybackEnabled, setDeckPickerVisible,
        emptyStateDeck, setCustomStudyOpen, lastStudiedDeckNameRef, setReviewerSurface,
        whiteboardStylusOnlyRef, setReviewerFocused, setVoicePlaybackEnabled, whiteboardActive,
        appForegrounded, reviewerFocused, toolsMenuVisible, flagMenuVisible, deckPickerVisible,
        nativeTypeAnswerRef, catalogUnlockVisible, customStudyOpen, undoKeys, nativeShortcutCaptureRef,
        typedAnswer, handleOptionPick, whiteboardToolbarHeight, setCatalogUnlockVisible, nextDeck,
        buriedInDeck, autoAdvanceReminder, answerSeconds, undoOpLabel, streak, whiteboardDeckState,
        whiteboardStylusOnly, setWhiteboardToolbarHeight, setFallbackTapSurface, fallbackTapSurface,
        countdown, totalDeckCards, heldBackReviewCount, nativeKeyRepeatGuardRef, redoOpLabel,
        whiteboardHasContent, filteredOptionsDeck,
    };
}

export type ReviewerSession = ReturnType<typeof useReviewerSession>;

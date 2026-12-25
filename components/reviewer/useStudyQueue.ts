import { useCallback, useEffect, useMemo, useRef } from 'react';
import { getDeckByName } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import { getAnkiCard } from '../../lib/noteManager';
import { getAverageAnswerMs, getNewCardsIntroducedTodayInDeck, getStudyStreak, getTodayAnswerStats } from '../../lib/reviewLogger';
import { avoidImmediateRepeat, cardKeptOnScreen, keepSessionOrder, queueWithFocusedCard } from '../../lib/reviewerQueueRefresh';
import { reviewerOpTargetsGone } from '../../lib/reviewerUndo';
import { pruneStaleReviewerSteps, type UndoEntry } from '../../lib/reviewerUndoSteps';
import { todayLocalYMD } from '../../lib/scheduler';
import { studyDataSettingsKey } from '../../lib/studyDataSettings';
import { startNewStudyDay, StudyDayWatcher } from '../../lib/studyDayRollover';
import { getStudyCardById, getStudyQueue, studyScopeSettings } from '../../lib/studyRepository';
import type { AppSettings, SessionStats, StudyCard } from '../../lib/types';
import type { ReviewerSession } from './useReviewerSession';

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

interface StudyQueueInput {
    session: ReviewerSession;
    settings: AppSettings;
    selectedDeckName: string | null;
    collectionVersion: number;
    selectedSubject: string | null;
    selectedTopic: string | null;
    hasStudyScope: boolean;
    getStudyQueueRevision: () => number;
    invalidateCollection: (change?: CollectionChange) => void;
}

/**
 * Builds today's queue for the scope being studied and rebuilds it when the collection, the settings
 * or the study day changes.
 */
export function useStudyQueue({
    session, settings, selectedDeckName, collectionVersion, selectedSubject, selectedTopic,
    hasStudyScope, getStudyQueueRevision, invalidateCollection,
}: StudyQueueInput) {
    const {
        timeboxTrackerRef, scheduledRefreshRef, sessionStatsRef, studyAheadIdsRef, queueRef,
        currentCardRef, whiteboardActiveRef, whiteboardHasContentRef, setCurrentCard, setShowingAnswer,
        setQueue, setNextLearningDue, setQueueStats, setHeldBackReviewCount, setUpcomingCardsCount,
        answersSinceRefreshRef, setSessionStats, setStreak, setAverageAnswerMs, setLoading, loading,
        studyAheadPass, setUndoStack, setRedoStack, isMutatingRef, currentCard, answerTimerRef,
        appIsActiveRef, setTypedAnswer, setOptionPick,
    } = session;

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

    return {
        scopeSettings, buildQueue, previewMode, refreshSessionStats, learningComesDueAtRef,
        learningAheadIdsRef, scheduleFullRefresh, focusCardIdRef,
    };
}

export type StudyQueue = ReturnType<typeof useStudyQueue>;

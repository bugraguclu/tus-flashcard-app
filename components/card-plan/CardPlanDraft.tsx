import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useGlobalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useAppSettings, useCollectionInvalidation } from '../../contexts/AppContext';
import {
    CARD_PLAN_LIMITS, DEFAULT_CARD_PLAN_INPUT, cardPlanCourses, cardPlanFromLink, cardPlanScopeOf, clampCardPlanInput,
    daysUntilYmd, recommendedCardPlanPace, runCardPlan, type CardPlanInput, type CardPlanResult, type CardPlanScope,
} from '../../lib/cardPlan';
import { applyCardPlan, cardPlanTarget, loadAppliedCardPlan, undoCardPlan, type AppliedCardPlan, type CardPlanTarget } from '../../lib/cardPlanStore';
import { PaidCatalogProtectionError } from '../../lib/catalogProtection';
import { todayLocalYMD } from '../../lib/schedulingIntervals';
import { loadStopwatchPrefs } from '../../lib/stopwatchStore';
import { upcomingTusExams, type TusExamDate } from '../../lib/tusExamDates';

/** The plan's pages, in order: each is a route under app/card-plan/. */
export const CARD_PLAN_STEPS = ['index', 'scope', 'pace', 'retention', 'summary'] as const;

export type CardPlanProblem = 'locked' | 'failed' | null;

interface CardPlanDraftValue {
    today: string;
    exams: TusExamDate[];
    /** The exam the days were taken from, or null once the learner sets the days by hand. */
    examYmd: string | null;
    input: CardPlanInput;
    result: CardPlanResult;
    /** True when the plan arrived from the website's link. */
    fromLink: boolean;
    target: CardPlanTarget;
    applied: AppliedCardPlan | null;
    /** True right after Apply on this visit, while "Geri al" is offered. */
    justApplied: boolean;
    problem: CardPlanProblem;
    busy: boolean;
    pickExam: (exam: TusExamDate) => void;
    setDays: (days: number) => void;
    update: (patch: Partial<CardPlanInput>) => void;
    setScope: (scope: CardPlanScope) => void;
    toggleCourse: (id: string) => void;
    /** The pace the learner chose; from then on it no longer follows the recommendation. */
    setPace: (pace: number) => void;
    apply: () => void;
    undo: () => void;
    /** Leaves the whole flow, from any step. */
    leave: () => void;
}

const CardPlanDraftContext = createContext<CardPlanDraftValue | null>(null);

function safely<T>(read: () => T, fallback: T): T {
    try { return read(); } catch { return fallback; }
}

/** The pace follows the lowest one that reaches the exam until the learner picks their own. */
function withRecommendedPace(input: CardPlanInput): CardPlanInput {
    const cards = cardPlanCourses(input.scope, input.courseIds).reduce((sum, course) => sum + course.cards, 0);
    const pace = recommendedCardPlanPace(cards, input.days, input.weekDays);
    return { ...input, newPerDay: Math.min(CARD_PLAN_LIMITS.maxPace, pace) };
}

export function CardPlanProvider({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const navigation = useNavigation();
    const params = useGlobalSearchParams();
    const { settings, refreshSettings } = useAppSettings();
    const { markSchedulingStale, invalidateCollection } = useCollectionInvalidation();
    const today = todayLocalYMD(undefined, settings.dayRolloverHour);
    const exams = useMemo(() => upcomingTusExams(today).filter((exam) => (daysUntilYmd(today, exam.ymd) ?? 0) >= CARD_PLAN_LIMITS.minDays), [today]);

    // Read once: a link's plan, else the learner's own exam date, else the nearest TUS.
    const [start] = useState(() => {
        const linked = cardPlanFromLink(params);
        if (linked) {
            const match = exams.find((exam) => daysUntilYmd(today, exam.ymd) === linked.days);
            return { input: linked, examYmd: match?.ymd ?? null, fromLink: true, paceChosen: true };
        }
        const saved = safely(() => loadStopwatchPrefs().examDate, null);
        const savedDays = saved ? daysUntilYmd(today, saved) : null;
        const examYmd = saved && savedDays !== null && savedDays >= CARD_PLAN_LIMITS.minDays ? saved : exams[0]?.ymd ?? null;
        const days = examYmd ? daysUntilYmd(today, examYmd) ?? DEFAULT_CARD_PLAN_INPUT.days : DEFAULT_CARD_PLAN_INPUT.days;
        return { input: withRecommendedPace(clampCardPlanInput({ ...DEFAULT_CARD_PLAN_INPUT, days })), examYmd, fromLink: false, paceChosen: false };
    });
    const [input, setInput] = useState<CardPlanInput>(start.input);
    const [examYmd, setExamYmd] = useState<string | null>(start.examYmd);
    const [paceChosen, setPaceChosen] = useState(start.paceChosen);
    const [applied, setApplied] = useState<AppliedCardPlan | null>(() => loadAppliedCardPlan());
    const [target, setTarget] = useState<CardPlanTarget>(() => safely(cardPlanTarget, { rootDeck: null, decks: [], before: { newPerDay: 20, reviewsPerDay: 200, fsrsEnabled: false, retention: 0.9 } }));
    const [justApplied, setJustApplied] = useState(false);
    const [problem, setProblem] = useState<CardPlanProblem>(null);
    const [busy, setBusy] = useState(false);

    const change = useCallback((next: CardPlanInput, follow: boolean) => {
        const clamped = clampCardPlanInput(next);
        setInput(follow ? withRecommendedPace(clamped) : clamped);
        setJustApplied(false);
        setProblem(null);
    }, []);
    const update = useCallback((patch: Partial<CardPlanInput>) => change({ ...input, ...patch }, !paceChosen), [change, input, paceChosen]);
    const pickExam = useCallback((exam: TusExamDate) => {
        setExamYmd(exam.ymd);
        change({ ...input, days: daysUntilYmd(today, exam.ymd) ?? input.days }, !paceChosen);
    }, [change, input, paceChosen, today]);
    const setDays = useCallback((days: number) => {
        setExamYmd(null);
        change({ ...input, days }, !paceChosen);
    }, [change, input, paceChosen]);
    const setScope = useCallback((scope: CardPlanScope) => {
        // "Seçtiklerim" starts from what is ticked now, so nothing jumps.
        change({ ...input, scope, courseIds: scope === 'custom' ? input.courseIds : cardPlanCourses(scope, []).map((course) => course.id) }, !paceChosen);
    }, [change, input, paceChosen]);
    const toggleCourse = useCallback((id: string) => {
        const courseIds = input.courseIds.includes(id) ? input.courseIds.filter((other) => other !== id) : [...input.courseIds, id];
        if (courseIds.length === 0) return;
        change({ ...input, scope: cardPlanScopeOf(courseIds), courseIds }, !paceChosen);
    }, [change, input, paceChosen]);
    const setPace = useCallback((pace: number) => {
        setPaceChosen(true);
        change({ ...input, mode: 'new', newPerDay: pace }, false);
    }, [change, input]);

    const result = useMemo(() => runCardPlan(input), [input]);

    const afterWrite = useCallback(() => {
        setApplied(loadAppliedCardPlan());
        setTarget(safely(cardPlanTarget, target));
        // The limits decide today's queue; every open list and the reviewer read them again.
        try { refreshSettings(); markSchedulingStale(); invalidateCollection(); } catch { /* the write is already durable */ }
    }, [invalidateCollection, markSchedulingStale, refreshSettings, target]);
    const apply = useCallback(() => {
        if (busy) return;
        setBusy(true);
        setProblem(null);
        try {
            applyCardPlan(result.input, result.pace);
            setJustApplied(true);
            afterWrite();
        } catch (error) {
            setProblem(error instanceof PaidCatalogProtectionError ? 'locked' : 'failed');
        } finally {
            setBusy(false);
        }
    }, [afterWrite, busy, result]);
    const undo = useCallback(() => {
        if (busy) return;
        setBusy(true);
        setProblem(null);
        try {
            undoCardPlan();
            setJustApplied(false);
            afterWrite();
        } catch (error) {
            setProblem(error instanceof PaidCatalogProtectionError ? 'locked' : 'failed');
        } finally {
            setBusy(false);
        }
    }, [afterWrite, busy]);
    const leave = useCallback(() => {
        // The layout's own navigator is the app's root stack: one step back there closes the flow.
        if (navigation.canGoBack()) navigation.goBack(); else router.replace('/(tabs)/decks' as any);
    }, [navigation, router]);

    const value = useMemo<CardPlanDraftValue>(() => ({
        today, exams, examYmd, input, result, fromLink: start.fromLink, target, applied, justApplied, problem, busy,
        pickExam, setDays, update, setScope, toggleCourse, setPace, apply, undo, leave,
    }), [today, exams, examYmd, input, result, start.fromLink, target, applied, justApplied, problem, busy, pickExam, setDays, update, setScope, toggleCourse, setPace, apply, undo, leave]);

    return <CardPlanDraftContext.Provider value={value}>{children}</CardPlanDraftContext.Provider>;
}

export function useCardPlanDraft(): CardPlanDraftValue {
    const value = useContext(CardPlanDraftContext);
    if (!value) throw new Error('useCardPlanDraft must be used inside CardPlanProvider');
    return value;
}

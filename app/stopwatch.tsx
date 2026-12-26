import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRouter } from 'expo-router';
import ScreenHeader, { HeaderIconButton } from '../components/ScreenHeader';
import { Button } from '../components/ui/Button';
import { Notice } from '../components/ui/Feedback';
import { PullToRefreshIndicator, usePullToRefresh } from '../components/PullToRefresh';
import StopwatchHero from '../components/stopwatch/StopwatchHero';
import StopwatchTimeline from '../components/stopwatch/StopwatchTimeline';
import StudyStartSheet, { type StudyChoice } from '../components/stopwatch/StudyStartSheet';
import SessionEditorSheet, { editorInitialFor, type SessionEditorInitial } from '../components/stopwatch/SessionEditorSheet';
import RunningSessionSheet from '../components/stopwatch/RunningSessionSheet';
import StopwatchSettingsSheet from '../components/stopwatch/StopwatchSettingsSheet';
import PetPickerSheet from '../components/pet/PetPickerSheet';
import { DEFAULT_STUDY_PET, petGoalReached, petMood } from '../lib/pets';
import ExamTargetSheet from '../components/stopwatch/ExamTargetSheet';
import StopwatchAlertsSheet from '../components/stopwatch/StopwatchAlertsSheet';
import SessionActionsMenu, { type SessionMenuItem } from '../components/stopwatch/SessionActionsMenu';
import StudyToolsMenu, { STUDY_TOOLS_FAB_SIZE } from '../components/stopwatch/StudyToolsMenu';
import { lightHaptic, useFinishFlow } from '../components/stopwatch/useFinishFlow';
import { studyTypeLabel } from '../components/stopwatch/StudyTypeChips';
import { BellIcon, CalendarIcon, GearIcon } from '../components/stopwatch/StopwatchIcons';
import { PlusIcon } from '../components/ui/icons';
import { Type } from '../components/ui/tokens';
import { useCenteredInset } from '../hooks/useCenteredInset';
import { Spacing, useThemeColors, type ColorScheme } from '../constants/theme';
import { useAppSettings, useCollectionInvalidation } from '../contexts/AppContext';
import { useDeferredScreenSnapshot } from '../hooks/useDeferredScreenSnapshot';
import { useI18n } from '../hooks/useI18n';
import { useStopwatch } from '../hooks/useStopwatch';
import { useStopwatchInAppSignal } from '../hooks/useStopwatchInAppSignal';
import { useStudySubjects } from '../hooks/useStudySubjects';
import { localDayNumber, dayNumberToYmd } from '../lib/ankiState';
import { goBackOr, openOrReturnTo } from '../lib/backNavigation';
import { readStudyPlansForDisplay } from '../lib/studyPlanStore';
import { plannedTimeLeftMs, plansOnDay, type StudyPlanBlock } from '../lib/studyPlans';
import { alert, confirm } from '../lib/confirm';
import { stopwatchAlertCopy } from '../lib/stopwatchAlertCopy';
import { targetExamYmd } from '../lib/tusExamDates';
import {
    examDaysLeft,
    stepDailyGoal,
    studyDayYmd,
    studySubjectKey,
    type RunningStopwatch,
    type StudySessionDraft,
} from '../lib/stopwatch';
import { runningBlock } from '../lib/stopwatchBlockStatus';
import { DEFAULT_STOPWATCH_PROGRAM } from '../lib/stopwatchProgram';
import { deleteStudySessionDurably, saveStudySessionDurably } from '../lib/stopwatchWrites';
import {
    formatClockHhMm,
    formatSessionDuration,
    getRecentStudySnapshot,
    liveStudyMsToday,
    recentStudyDays,
    studyMsBySubject,
    type RunningStudyTime,
    type StudyCalendarAggregate,
    type StudySession,
} from '../lib/studyCalendar';
import type { StudyBreakSpan } from '../lib/studyBreakSpans';

/** Days "Son Çalışmaların" covers, as TUSBuddy's stopwatch does: today and yesterday. */
const RECENT_DAYS = 2;
const EMPTY_AGGREGATE: StudyCalendarAggregate = { days: [], totalsByDay: new Map() };
/** What "Çalışmaya Başla" offers before the stopwatch has ever run, as TUSBuddy does. */
const FIRST_CHOICE: StudyChoice = { subject: 'Karışık', kind: 'pass', pass: 1 };

/**
 * Kronometre: today's study time against the daily goal, a stopwatch with breaks, and today and
 * yesterday — card sessions and Kronometre sessions on one timeline, with today's plans — laid out
 * after TUSBuddy's stopwatch. It opens from the deck list's bottom bar and from the Statistics
 * screen's daily streak, which these sessions also keep alive.
 */
export default function StopwatchScreen() {
    const { l, locale, localeTag } = useI18n();
    const colors = useThemeColors();
    // A wide window centres the timeline in one readable column under the hero.
    const inset = useCenteredInset();
    const styles = useMemo(() => createStyles(colors, inset), [colors, inset]);
    const router = useRouter();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { settings } = useAppSettings();
    const rolloverHour = settings.dayRolloverHour;
    const { collectionVersion, invalidateCollection, getSchedulingRevision } = useCollectionInvalidation();
    const [schedulingRevision, setSchedulingRevision] = useState(() => getSchedulingRevision());
    // Bumped by pull-to-refresh: a new snapshot key reads the sessions from the collection again.
    const [refreshNonce, setRefreshNonce] = useState(0);

    useFocusEffect(useCallback(() => {
        setSchedulingRevision(getSchedulingRevision());
    }, [getSchedulingRevision]));

    // The reminders' words follow TUSBuddy's: the title says what is due, the body adds the subject.
    const buildAlertCopy = useCallback((state: RunningStopwatch) => stopwatchAlertCopy(locale, state), [locale]);

    const stopwatch = useStopwatch(buildAlertCopy, locale);
    const { prefs, running, nowMs, elapsed } = stopwatch;
    const { signal, dismissSignal, permission, askForPermission } = useStopwatchInAppSignal(running, prefs, nowMs, buildAlertCopy);
    // Said as it is: a reminder appears outside the app only once the system allows it.
    const remindersInAppOnly = permission !== null && permission.state !== 'granted' && permission.state !== 'limited';
    const remindersLabel = !prefs.alertsEnabled
        ? l('Hatırlatmalar kapalı', 'Reminders off')
        : remindersInAppOnly
            ? l('Hatırlatmalar yalnızca uygulamada: bildirim izni yok', 'Reminders in the app only: notifications are not allowed')
            : permission?.state === 'limited'
                ? l('Hatırlatmalar açık, bildirimler sessiz geliyor', 'Reminders on, notifications arrive quietly')
                : l('Hatırlatmalar açık', 'Reminders on');
    const block = running ? runningBlock(running, prefs, nowMs, locale) : null;

    const todayDayNumber = localDayNumber(nowMs, rolloverHour);
    // Cards answered in the running stopwatch's study time are its own; those on its breaks count
    // as card sessions, so the snapshot follows each break's start and end.
    const runningTimeKey = running
        ? JSON.stringify([running.startedAtMs, running.phase, running.phaseStartedAtMs, running.breakSpans ?? []])
        : null;
    const runningTime = useMemo<RunningStudyTime | null>(() => {
        if (!runningTimeKey) return null;
        const [startedAtMs, phase, phaseStartedAtMs, breakSpans] = JSON.parse(runningTimeKey) as [number, RunningStudyTime['phase'], number, StudyBreakSpan[]];
        return { startedAtMs, phase, phaseStartedAtMs, breakSpans };
    }, [runningTimeKey]);
    const snapshotKey = JSON.stringify([
        'stopwatch',
        collectionVersion,
        schedulingRevision,
        rolloverHour,
        todayDayNumber,
        runningTimeKey,
        refreshNonce,
    ]);
    const loadSnapshot = useCallback(
        () => getRecentStudySnapshot(todayDayNumber, RECENT_DAYS, rolloverHour, runningTime),
        [todayDayNumber, rolloverHour, runningTime],
    );
    const { snapshot, loading: snapshotLoading } = useDeferredScreenSnapshot(snapshotKey, loadSnapshot);
    const days = useMemo(
        () => recentStudyDays(snapshot ?? EMPTY_AGGREGATE, todayDayNumber, RECENT_DAYS),
        [snapshot, todayDayNumber],
    );

    // A running stopwatch is what the learner is doing now: its card heads Today whenever it was
    // started. Today's total counts its time only if it was started today, the day it will be
    // saved under (`liveStudyMsToday`).
    const liveStudyMs = running && elapsed
        ? liveStudyMsToday(running.startedAtMs, elapsed.studyMs, nowMs, rolloverHour)
        : 0;
    const todayStudyMs = (days[0]?.studyMs ?? 0) + liveStudyMs;

    // Plans are edited on their own screen, which this one stays under; read them on return.
    const [studyPlans, setStudyPlans] = useState<StudyPlanBlock[]>(() => readStudyPlansForDisplay());
    useFocusEffect(useCallback(() => {
        setStudyPlans(readStudyPlansForDisplay());
    }, []));
    const todayPlans = useMemo(
        () => plansOnDay(studyPlans, dayNumberToYmd(todayDayNumber)),
        [studyPlans, todayDayNumber],
    );
    // Today's study of each subject, the running session's included, counts off today's plans.
    const todaySessions = days[0]?.sessions;
    const liveSubjectKey = running ? studySubjectKey(running.subject) : null;
    const liveMinute = Math.floor(liveStudyMs / 60_000);
    const planLeftMs = useMemo(() => {
        const studied = studyMsBySubject(todaySessions ?? []);
        if (liveSubjectKey) studied.set(liveSubjectKey, (studied.get(liveSubjectKey) ?? 0) + liveMinute * 60_000);
        return plannedTimeLeftMs(todayPlans, studied);
    }, [todaySessions, todayPlans, liveSubjectKey, liveMinute]);

    const [startOpen, setStartOpen] = useState(false);
    const [editor, setEditor] = useState<{ initial: SessionEditorInitial | null } | null>(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    // The pet's picker opens from the settings sheet once that sheet has gone.
    const [petOpen, setPetOpen] = useState(false);
    const petAfterSettings = useRef(false);
    const [alertsOpen, setAlertsOpen] = useState(false);
    const [examOpen, setExamOpen] = useState(false);
    const [menuSession, setMenuSession] = useState<StudySession | null>(null);
    const { recentSubjects, loadRecentSubjects, passOf } = useStudySubjects('Stopwatch');
    const lastChoice = useMemo<StudyChoice>(() => prefs.plan ?? FIRST_CHOICE, [prefs.plan]);

    const openStart = () => {
        loadRecentSubjects();
        setStartOpen(true);
    };

    const openEditor = (initial: SessionEditorInitial | null) => {
        loadRecentSubjects();
        setEditor({ initial });
    };

    const reportFailure = (error: unknown) => {
        console.warn('[Stopwatch] save failed:', error);
        alert(l('Kaydedilemedi', 'Could not save'), l('Çalışma kaydedilemedi. Lütfen yeniden dene.', 'The session could not be saved. Please try again.'));
    };

    const attempt = async (action: () => unknown): Promise<boolean> => {
        try {
            await action();
            return true;
        } catch (error) {
            reportFailure(error);
            return false;
        }
    };

    const { finish, switchTo } = useFinishFlow({ stopwatch, openEditor, attempt, onSaved: invalidateCollection });

    const startSession = async (choice: StudyChoice) => {
        if (await attempt(() => stopwatch.start(choice.subject, choice.pass, choice.kind, choice.program))) {
            setStartOpen(false);
            lightHaptic();
            // The program's reminders were set before the answer; set them again with it.
            const timed = choice.program ? choice.program.mode !== 'free' : prefs.focusMinutes > 0;
            if (await askForPermission(timed)) stopwatch.reload();
        }
    };

    // A block from "Çalışma Planlama" starts the stopwatch on its subject and type, with the
    // program last chosen in "Çalışmaya Başla"; a running session of another subject is saved
    // first, after asking — or, shorter than five minutes, deleted after saying so.
    const handleStartPlanned = (planned: StudyPlanBlock) => {
        const choice: StudyChoice = { subject: planned.subject, kind: planned.kind, pass: planned.pass, program: prefs.program ?? DEFAULT_STOPWATCH_PROGRAM };
        if (!running) {
            startSession(choice);
            return;
        }
        if (studySubjectKey(running.subject) === studySubjectKey(planned.subject)) return;
        switchTo(planned.subject, () => startSession(choice));
    };

    const handleSaveSession = async (draft: StudySessionDraft, recordId: number | null) => {
        try {
            if (editor?.initial?.fromStopwatch) await stopwatch.saveAs(draft);
            else await saveStudySessionDurably(draft, recordId);
            setEditor(null);
            invalidateCollection();
        } catch (error) {
            reportFailure(error);
        }
    };

    const showDetails = (session: StudySession) => {
        const dayLabel = new Date(`${dayNumberToYmd(session.dayNumber)}T12:00:00`)
            .toLocaleDateString(localeTag, { day: 'numeric', month: 'long', year: 'numeric' });
        const lines = [
            `${dayLabel} · ${formatClockHhMm(session.startMs)} – ${formatClockHhMm(session.endMs)}`,
            l(`Çalışma: ${formatSessionDuration(session.studyMs, locale)}`, `Study: ${formatSessionDuration(session.studyMs, locale)}`),
            l(`Mola: ${formatSessionDuration(session.breakMs, locale)}`, `Break: ${formatSessionDuration(session.breakMs, locale)}`),
        ];
        if (session.source === 'cards') {
            lines.push(
                l(`Kart sayısı: ${session.cardCount}`, `Cards: ${session.cardCount}`),
                l(`Yanıt sayısı: ${session.reviewCount}`, `Answers: ${session.reviewCount}`),
                l(`Deste: ${session.deckName}`, `Deck: ${session.deckName}`),
            );
        } else {
            const type = studyTypeLabel(l, session.kind ?? 'pass', session.pass ?? 1);
            const breakCount = session.breakCount ?? 0;
            lines.splice(1, 0, l(`Tür: ${type}`, `Type: ${type}`));
            lines.push(l(`Mola sayısı: ${breakCount}`, `Breaks: ${breakCount}`));
            if (session.note) lines.push(l(`Not: ${session.note}`, `Note: ${session.note}`));
            lines.push(session.source === 'timer'
                ? l('Kronometre ile ölçüldü', 'Measured by the stopwatch')
                : l('Elle eklendi', 'Added by hand'));
        }
        alert(session.subject, lines.join('\n'));
    };

    const menuItems = (session: StudySession): SessionMenuItem[] => {
        const close = () => setMenuSession(null);
        const details: SessionMenuItem = {
            key: 'details',
            label: l('Oturum ayrıntıları', 'Session details'),
            onPress: () => { close(); showDetails(session); },
        };
        const initial = editorInitialFor(session);
        if (initial === null) {
            return [
                {
                    key: 'deck',
                    label: l('Bu desteye git', 'Go to this deck'),
                    hint: session.deckName,
                    onPress: () => {
                        close();
                        router.push(`/deck-overview?deck=${encodeURIComponent(session.deckName)}` as any);
                    },
                },
                details,
            ];
        }
        return [
            {
                key: 'edit',
                label: l('Düzenle', 'Edit'),
                onPress: () => {
                    close();
                    openEditor(initial);
                },
            },
            details,
            {
                key: 'delete',
                label: l('Oturumu sil', 'Delete session'),
                destructive: true,
                onPress: () => {
                    close();
                    confirm(
                        l('Oturum silinsin mi?', 'Delete this session?'),
                        l(`${session.subject} oturumu kalıcı olarak silinecek.`, `The ${session.subject} session will be deleted for good.`),
                        async () => {
                            try {
                                await deleteStudySessionDurably(initial.recordId);
                                invalidateCollection();
                            } catch (error) {
                                reportFailure(error);
                            }
                        },
                        { destructive: true, confirmLabel: l('Sil', 'Delete') },
                    );
                },
            },
        ];
    };

    const scrollRef = useRef<ScrollView>(null);
    const pull = usePullToRefresh({
        scrollRef,
        busy: snapshotLoading,
        labels: {
            refreshing: l('Çalışmaların yenileniyor…', 'Refreshing your sessions…'),
            done: l('Çalışmaların güncel', 'Your sessions are up to date'),
        },
        onRefresh: () => {
            stopwatch.reload();
            setSchedulingRevision(getSchedulingRevision());
            setStudyPlans(readStudyPlansForDisplay());
            setRefreshNonce((value) => value + 1);
        },
    });

    const openCalendar = () => openOrReturnTo(router, navigation, 'study-calendar', '/study-calendar');

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScreenHeader
                title={l('Kronometre', 'Stopwatch')}
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={() => goBackOr(router)}
                actions={(
                    <>
                        <HeaderIconButton
                            accessibilityLabel={remindersLabel}
                            onPress={() => setAlertsOpen(true)}
                        >
                            <BellIcon color={colors.accent} size={24} muted={!prefs.alertsEnabled || remindersInAppOnly} />
                        </HeaderIconButton>
                        <HeaderIconButton
                            accessibilityLabel={l('Çalışma Takvimi', 'Study Calendar')}
                            onPress={openCalendar}
                        >
                            <CalendarIcon color={colors.accent} size={24} />
                        </HeaderIconButton>
                        <HeaderIconButton
                            accessibilityLabel={l('Kronometre ayarları', 'Stopwatch settings')}
                            onPress={() => setSettingsOpen(true)}
                        >
                            <GearIcon color={colors.accent} size={24} />
                        </HeaderIconButton>
                    </>
                )}
            />

            {/* As in TUSBuddy, the hero and the section's title stay in place and only the
                timeline scrolls under them. */}
            <View style={styles.page}>
                <StopwatchHero
                    todayStudyMs={todayStudyMs}
                    goalMinutes={prefs.dailyGoalMinutes}
                    running={running}
                    elapsed={elapsed}
                    blockStatus={block?.status ?? null}
                    onStepGoal={(direction) => { attempt(() => stopwatch.updatePrefs((current) => ({ dailyGoalMinutes: stepDailyGoal(current.dailyGoalMinutes, direction) }))); }}
                    onStart={openStart}
                    onPause={async () => { if (await attempt(stopwatch.pause)) lightHaptic(); }}
                    onResume={async () => { if (await attempt(stopwatch.resume)) lightHaptic(); }}
                    onFinish={finish}
                />

                {signal ? (
                    <View style={styles.signal}>
                        <Notice
                            tone="warning"
                            title={signal.title}
                            icon={<BellIcon color={colors.warning} size={20} />}
                            action={<Button label={l('Tamam', 'OK')} size="compact" variant="secondary" onPress={dismissSignal} />}
                        >
                            {signal.body}
                        </Notice>
                    </View>
                ) : null}

                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle} accessibilityRole="header">{l('Son çalışmaların', 'Recent study')}</Text>
                    <Button
                        variant="plain"
                        label={l('Çalışma ekle', 'Add session')}
                        icon={<PlusIcon color={colors.accent} size={20} />}
                        onPress={() => openEditor(null)}
                        accessibilityLabel={l('Geçmiş çalışma ekle', 'Add a past session')}
                        style={styles.addButton}
                    />
                </View>

                {/* Pulling the timeline opens the refresh gap under the pinned title. */}
                <View style={styles.scroll}>
                <Animated.ScrollView
                    ref={scrollRef}
                    style={styles.scroll}
                    {...pull.scrollProps}
                    contentContainerStyle={{ paddingHorizontal: inset, paddingBottom: insets.bottom + STUDY_TOOLS_FAB_SIZE + Spacing.xxl }}
                    showsVerticalScrollIndicator={false}
                >
                    <StopwatchTimeline
                        days={days}
                        examDaysLeft={examDaysLeft(targetExamYmd(prefs.examDate, studyDayYmd(nowMs, rolloverHour)), nowMs, rolloverHour)}
                        examHidden={prefs.examHidden}
                        onShowExam={() => { attempt(() => stopwatch.updatePrefs({ examHidden: false })); }}
                        live={running && elapsed
                            ? {
                                program: running.program,
                                programIndex: block?.programIndex,
                                progress: block?.progress ?? null,
                                status: block?.status ?? null,
                                subject: running.subject,
                                kind: running.kind,
                                pass: running.pass,
                                startMs: running.startedAtMs,
                                studyMs: elapsed.studyMs,
                                breakMs: elapsed.breakMs,
                                phaseMs: elapsed.phaseMs,
                                onBreak: running.phase === 'break',
                                note: running.note,
                            }
                            : null}
                        onOpenExamSettings={() => setExamOpen(true)}
                        onSessionMenu={setMenuSession}
                        onEditLive={() => {
                            loadRecentSubjects();
                            setDetailsOpen(true);
                        }}
                        onProgramChange={(program) => { void attempt(() => stopwatch.setProgram(program)); }}
                        onOpenCalendar={openCalendar}
                        todayPlans={todayPlans}
                        planLeftMs={planLeftMs}
                        hasStudyPlans={studyPlans.length > 0}
                        onOpenPlans={() => router.push('/study-plans' as any)}
                        onCreatePlan={() => router.push('/study-plan-wizard' as any)}
                        onStartPlanned={handleStartPlanned}
                        pet={prefs.pet ?? DEFAULT_STUDY_PET}
                        petMood={petMood(todayStudyMs, running !== null && running.phase !== 'break', prefs.dailyGoalMinutes)}
                        petGoalReached={petGoalReached(todayStudyMs, prefs.dailyGoalMinutes)}
                        goalMinutes={prefs.dailyGoalMinutes}
                    />
                </Animated.ScrollView>
                <PullToRefreshIndicator binding={pull} />
                </View>
            </View>

            <StudyToolsMenu bottom={insets.bottom + Spacing.lg} onOpenCalendar={openCalendar} />

            <StudyStartSheet
                visible={startOpen}
                initial={lastChoice}
                initialProgram={prefs.program}
                recentSubjects={recentSubjects}
                passOf={passOf}
                onClose={() => setStartOpen(false)}
                onStart={startSession}
            />
            <SessionEditorSheet
                visible={editor !== null}
                initial={editor?.initial ?? null}
                defaultChoice={lastChoice}
                recentSubjects={recentSubjects}
                passOf={passOf}
                onClose={() => setEditor(null)}
                onSave={handleSaveSession}
            />
            <RunningSessionSheet
                visible={detailsOpen && running !== null}
                session={running}
                recentSubjects={recentSubjects}
                passOf={passOf}
                onClose={() => setDetailsOpen(false)}
                onSave={async (details) => {
                    if (await attempt(() => stopwatch.setDetails(details))) setDetailsOpen(false);
                }}
            />
            <StopwatchSettingsSheet
                visible={settingsOpen}
                prefs={prefs}
                onChange={(patch) => { attempt(() => stopwatch.updatePrefs(patch)); }}
                onClose={() => setSettingsOpen(false)}
                onOpenPet={() => { petAfterSettings.current = true; setSettingsOpen(false); }}
                onDismiss={() => {
                    if (!petAfterSettings.current) return;
                    petAfterSettings.current = false;
                    setPetOpen(true);
                }}
            />
            <PetPickerSheet
                visible={petOpen}
                pet={prefs.pet}
                onChange={(pet) => { attempt(() => stopwatch.updatePrefs({ pet })); }}
                onClose={() => setPetOpen(false)}
            />
            <ExamTargetSheet
                visible={examOpen}
                prefs={prefs}
                nowMs={nowMs}
                rolloverHour={rolloverHour}
                onChange={(patch) => { attempt(() => stopwatch.updatePrefs(patch)); }}
                onClose={() => setExamOpen(false)}
            />
            <StopwatchAlertsSheet
                visible={alertsOpen}
                prefs={prefs}
                onChange={(patch) => { attempt(() => stopwatch.updatePrefs(patch)); }}
                onClose={() => setAlertsOpen(false)}
            />
            <SessionActionsMenu
                visible={menuSession !== null}
                title={menuSession?.subject ?? ''}
                items={menuSession ? menuItems(menuSession) : []}
                onClose={() => setMenuSession(null)}
            />
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme, inset: number) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgPrimary },
        page: { flex: 1, backgroundColor: colors.bgPrimary },
        scroll: { flex: 1 },
        sectionHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            // At a very large text size the button goes under the title instead of off the screen.
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            paddingHorizontal: Spacing.lg + inset,
            paddingTop: Spacing.lg,
            paddingBottom: Spacing.xs,
        },
        sectionTitle: { ...Type.sectionTitle, color: colors.textPrimary },
        signal: { paddingHorizontal: Spacing.lg + inset, paddingTop: Spacing.md },
        // The kit's text button; its boxless hit area overlaps the header's padding.
        addButton: { marginRight: -Spacing.md, marginVertical: -Spacing.sm },
    });
}

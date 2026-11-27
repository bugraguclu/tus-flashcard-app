import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Animated,
    FlatList,
    SectionList,
    StyleSheet,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import ScreenHeader, { HeaderIconButton } from '../components/ScreenHeader';
import { PullToRefreshIndicator, usePullToRefresh } from '../components/PullToRefresh';
import StudyDayBox, { formatWeekRange, mondayIndex, studyWeekdayLabels } from '../components/StudyDayBox';
import SessionActionsMenu, { type SessionMenuItem } from '../components/stopwatch/SessionActionsMenu';
import SessionEditorSheet, { editorInitialFor, type SessionEditorInitial } from '../components/stopwatch/SessionEditorSheet';
import type { StudyChoice } from '../components/stopwatch/StudyStartSheet';
import { AnalyticsIcon, CalendarIcon, StopwatchIcon } from '../components/stopwatch/StopwatchIcons';
import PlannedStudyCard from '../components/stopwatch/PlannedStudyCard';
import StudySessionCard from '../components/stopwatch/StudySessionCard';
import StudyToolsMenu from '../components/stopwatch/StudyToolsMenu';
import StudyCalendarRangePicker from '../components/stopwatch/StudyCalendarRangePicker';
import { studyTypeLabel } from '../components/stopwatch/StudyTypeChips';
import { timelineStyles } from '../components/stopwatch/timelineStyles';
import { Button, IconButton } from '../components/ui/Button';
import { FAB_SIZE, Fab } from '../components/ui/Fab';
import { SegmentedControl } from '../components/ui/Choice';
import { EmptyState, LoadingState } from '../components/ui/Feedback';
import { BackIcon, ChevronDownIcon, ForwardIcon } from '../components/ui/icons';
import {
    FontSize,
    Spacing,
    useThemeColors,
    type ColorScheme,
} from '../constants/theme';
import { useAppSettings, useCollectionInvalidation } from '../contexts/AppContext';
import { useDeferredScreenSnapshot } from '../hooks/useDeferredScreenSnapshot';
import { centeredInset } from '../hooks/useCenteredInset';
import { useI18n } from '../hooks/useI18n';
import { useStudySubjects } from '../hooks/useStudySubjects';
import { goBackOr, openOrReturnTo } from '../lib/backNavigation';
import { alert, confirm } from '../lib/confirm';
import { dayNumberToYmd, localDayNumber, ymdToLocalDayNumber } from '../lib/ankiState';
import { getStudiedDaysBetween } from '../lib/reviewLogger';
import type { StudySessionDraft } from '../lib/stopwatch';
import { deleteStudySession, updateStudySession } from '../lib/stopwatchStore';
import { readStudyPlansForDisplay } from '../lib/studyPlanStore';
import { plansOnDay, type StudyPlanBlock } from '../lib/studyPlans';
import {
    buildMonthGrid,
    buildWeekGrid,
    formatClockHhMm,
    formatDayTotalHhMm,
    formatSessionDuration,
    getStudyCalendarSnapshot,
    type CalendarCell,
    type StudyCalendarAggregate,
    type StudySession,
} from '../lib/studyCalendar';
import { buildStudyRangeCells, studyTimelineDayNumbers, type StudyCalendarRange } from '../lib/studyCalendarView';

type ViewMode = 'month' | 'week' | 'range';

interface AnchorDate {
    year: number;
    /** 0-based, as in `Date#getMonth`. */
    month: number;
    day: number;
}

const EMPTY_AGGREGATE: StudyCalendarAggregate = { days: [], totalsByDay: new Map() };
const EMPTY_STUDIED_DAYS: ReadonlySet<string> = new Set();

function anchorFromDate(date: Date): AnchorDate {
    return { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
}

function anchorFromDayNumber(dayNumber: number): AnchorDate {
    const [year, month, day] = dayNumberToYmd(dayNumber).split('-').map(Number);
    return { year: year ?? 1970, month: (month ?? 1) - 1, day: day ?? 1 };
}

function shiftAnchor(anchor: AnchorDate, mode: 'month' | 'week', direction: 1 | -1): AnchorDate {
    if (mode === 'month') {
        const shifted = new Date(anchor.year, anchor.month + direction, 1);
        // Keep the day inside the new month so October 31 -> November does not roll to December.
        const lastDay = new Date(shifted.getFullYear(), shifted.getMonth() + 1, 0).getDate();
        return {
            year: shifted.getFullYear(),
            month: shifted.getMonth(),
            day: Math.min(anchor.day, lastDay),
        };
    }
    return anchorFromDate(new Date(anchor.year, anchor.month, anchor.day + direction * 7));
}

export default function StudyCalendarScreen() {
    const { l, locale, localeTag } = useI18n();
    const colors = useThemeColors();
    const windowWidth = useWindowDimensions().width;
    const isCompact = windowWidth < 430;
    const stackedToolbar = windowWidth < 620;
    // A wide window centres the month and the timeline in one readable column.
    const inset = centeredInset(windowWidth);
    const styles = useMemo(() => createStyles(colors, stackedToolbar, inset), [colors, stackedToolbar, inset]);
    const router = useRouter();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    // Statistics opens a day of its week strip here (`?day=YYYY-MM-DD`), in the weekly view.
    const { day: dayParam } = useLocalSearchParams<{ day?: string }>();
    const { settings } = useAppSettings();
    const rolloverHour = settings.dayRolloverHour;
    const { collectionVersion, invalidateCollection, getSchedulingRevision } = useCollectionInvalidation();
    const [schedulingRevision, setSchedulingRevision] = useState(() => getSchedulingRevision());
    const listRef = useRef<SectionList<StudySession, StudyDaySection>>(null);
    // Bumped by pull-to-refresh: a new snapshot key reads the range from the collection again.
    const [refreshNonce, setRefreshNonce] = useState(0);

    const todayDayNumber = localDayNumber(Date.now(), rolloverHour);
    const requestedDayNumber = typeof dayParam === 'string' ? ymdToLocalDayNumber(dayParam, -1) : -1;
    const [mode, setMode] = useState<ViewMode>(() => (requestedDayNumber >= 0 ? 'week' : 'month'));
    const [anchor, setAnchor] = useState<AnchorDate>(() => (requestedDayNumber >= 0
        ? anchorFromDayNumber(requestedDayNumber)
        // The study day, not the wall clock: before the rollover on the 1st, today is still the
        // last day of the previous month, and that is the page holding tonight's study.
        : anchorFromDayNumber(todayDayNumber)));
    const [selectedDayNumber, setSelectedDayNumber] = useState<number | null>(() => (requestedDayNumber >= 0 ? requestedDayNumber : null));
    const [customRange, setCustomRange] = useState<StudyCalendarRange | null>(null);
    const [rangePickerOpen, setRangePickerOpen] = useState(false);

    // Statistics may bring the learner back here with another day; the views after that are local.
    const appliedDayParam = useRef(dayParam);
    useEffect(() => {
        if (dayParam === appliedDayParam.current) return;
        appliedDayParam.current = dayParam;
        if (requestedDayNumber < 0) return;
        setSelectedDayNumber(requestedDayNumber);
        setAnchor(anchorFromDayNumber(requestedDayNumber));
        setMode('week');
        setCustomRange(null);
    }, [dayParam, requestedDayNumber]);
    const [menuSession, setMenuSession] = useState<StudySession | null>(null);
    const [editing, setEditing] = useState<SessionEditorInitial | null>(null);
    const { recentSubjects, loadRecentSubjects, passOf } = useStudySubjects('StudyCalendar');

    // Plans change on the planning screen, which this one stays under; read them again on return.
    const [plans, setPlans] = useState<StudyPlanBlock[]>(() => readStudyPlansForDisplay());
    useFocusEffect(useCallback(() => {
        setSchedulingRevision(getSchedulingRevision());
        setPlans(readStudyPlansForDisplay());
    }, [getSchedulingRevision]));

    const cells = useMemo<CalendarCell[]>(
        () => (mode === 'range' && customRange
            ? buildStudyRangeCells(customRange)
            : mode === 'month'
                ? buildMonthGrid(anchor.year, anchor.month, rolloverHour)
                : buildWeekGrid(anchor.year, anchor.month, anchor.day, rolloverHour)),
        [mode, anchor, rolloverHour, customRange],
    );

    // Only the visible range is queried and aggregated; paging the month bar loads the next one.
    const snapshotKey = useMemo(() => JSON.stringify([
        'study-calendar',
        collectionVersion,
        schedulingRevision,
        rolloverHour,
        cells[0]?.dayNumber ?? 0,
        cells[cells.length - 1]?.dayNumber ?? 0,
        refreshNonce,
    ]), [collectionVersion, schedulingRevision, rolloverHour, cells, refreshNonce]);
    const loadSnapshot = useCallback(() => ({
        aggregate: getStudyCalendarSnapshot(cells, rolloverHour),
        // The Statistics week strip's own query, so both calendars mark exactly the same days.
        studiedDays: getStudiedDaysBetween(
            cells[0]?.dayNumber ?? 0,
            cells[cells.length - 1]?.dayNumber ?? -1,
            rolloverHour,
        ),
    }), [cells, rolloverHour]);
    const { snapshot, loading, error } = useDeferredScreenSnapshot(snapshotKey, loadSnapshot);
    const pull = usePullToRefresh({
        scrollRef: listRef,
        busy: loading,
        labels: {
            refreshing: l('Çalışmalarınız yenileniyor…', 'Refreshing your sessions…'),
            done: l('Çalışmalarınız güncel', 'Your sessions are up to date'),
        },
        onRefresh: () => {
            setSchedulingRevision(getSchedulingRevision());
            setPlans(readStudyPlansForDisplay());
            setRefreshNonce((value) => value + 1);
        },
    });
    const aggregate = snapshot?.aggregate ?? EMPTY_AGGREGATE;
    const studiedDays: ReadonlySet<string> = snapshot?.studiedDays ?? EMPTY_STUDIED_DAYS;

    // Keep the whole period's totals on the grid while filtering sessions and plans together.
    const visibleDayNumbers = useMemo(
        () => studyTimelineDayNumbers(cells, selectedDayNumber),
        [cells, selectedDayNumber],
    );
    const pickerRange = useMemo<StudyCalendarRange>(() => {
        const inRange = cells.filter((cell) => cell.inRange);
        return {
            startDayNumber: inRange[0]?.dayNumber ?? todayDayNumber,
            endDayNumber: inRange[inRange.length - 1]?.dayNumber ?? todayDayNumber,
        };
    }, [cells, todayDayNumber]);

    // Days with sessions, and the visible days a plan falls on, each with its plans after the
    // sessions — as TUSBuddy's calendar lists them.
    const sections = useMemo<StudyDaySection[]>(() => {
        const byDay = new Map(aggregate.days
            .filter((day) => visibleDayNumbers.has(day.dayNumber))
            .map((day) => [day.dayNumber, { ymd: day.ymd, sessions: day.sessions }]));
        const planned = new Map<number, StudyPlanBlock[]>();
        if (plans.length > 0) {
            for (const dayNumber of visibleDayNumbers) {
                const onDay = plansOnDay(plans, dayNumberToYmd(dayNumber));
                if (onDay.length > 0) planned.set(dayNumber, onDay);
            }
        }
        const dayNumbers = [...new Set([...byDay.keys(), ...planned.keys()])].sort((a, b) => a - b);
        return dayNumbers.map((dayNumber) => {
            const ymd = byDay.get(dayNumber)?.ymd ?? dayNumberToYmd(dayNumber);
            return {
                dayNumber,
                title: new Date(`${ymd}T12:00:00`).toLocaleDateString(localeTag, {
                    day: 'numeric',
                    month: 'short',
                }),
                data: byDay.get(dayNumber)?.sessions ?? [],
                plans: planned.get(dayNumber) ?? [],
            };
        });
    }, [aggregate.days, visibleDayNumbers, plans, localeTag]);

    useEffect(() => {
        listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false });
    }, [cells, selectedDayNumber]);

    const weekdayLabels = useMemo(() => studyWeekdayLabels(l), [l]);
    const todayColumn = cells.some((cell) => cell.dayNumber === todayDayNumber) ? mondayIndex(todayDayNumber) : -1;

    const rangeTitle = useMemo(() => {
        if (mode === 'month') {
            const label = new Date(anchor.year, anchor.month, 1)
                .toLocaleDateString(localeTag, { month: 'long', year: 'numeric' });
            return label.charAt(0).toLocaleUpperCase(localeTag) + label.slice(1);
        }
        const first = cells[0];
        const last = cells[cells.length - 1];
        if (!first || !last) return '';
        if (first.dayNumber === last.dayNumber) {
            return new Date(`${dayNumberToYmd(first.dayNumber)}T12:00:00`)
                .toLocaleDateString(localeTag, { day: 'numeric', month: 'short', year: 'numeric' });
        }
        return formatWeekRange(first.dayNumber, last.dayNumber, localeTag);
    }, [mode, anchor, cells, localeTag]);

    const handleSelectDay = useCallback((cell: CalendarCell) => {
        setSelectedDayNumber((current) => current === cell.dayNumber ? null : cell.dayNumber);
        if (!cell.inRange) {
            setAnchor({ year: cell.year, month: cell.month, day: cell.day });
        }
    }, []);

    const handleStep = useCallback((direction: 1 | -1) => {
        setSelectedDayNumber(null);
        if (mode === 'range' && customRange) {
            const offset = direction * (customRange.endDayNumber - customRange.startDayNumber + 1);
            setCustomRange({ startDayNumber: customRange.startDayNumber + offset, endDayNumber: customRange.endDayNumber + offset });
            setAnchor(anchorFromDayNumber(customRange.startDayNumber + offset));
        } else {
            setAnchor((current) => shiftAnchor(current, mode === 'month' ? 'month' : 'week', direction));
        }
    }, [mode, customRange]);

    const handleSwitchMode = useCallback((next: ViewMode) => {
        if (next === 'range') {
            setRangePickerOpen(true);
            return;
        }
        if (mode === next) return;
        // With no selected day, keep the period being viewed rather than jumping back to today.
        if (selectedDayNumber !== null) setAnchor(anchorFromDayNumber(selectedDayNumber));
        setCustomRange(null);
        setMode(next);
    }, [mode, selectedDayNumber]);

    const handleApplyRange = useCallback((range: StudyCalendarRange) => {
        setCustomRange(range);
        setAnchor(anchorFromDayNumber(range.startDayNumber));
        setSelectedDayNumber(null);
        setMode('range');
        setRangePickerOpen(false);
    }, []);

    const handleShowDetails = useCallback((session: StudySession) => {
        const dayLabel = new Date(`${dayNumberToYmd(session.dayNumber)}T12:00:00`)
            .toLocaleDateString(localeTag, { day: 'numeric', month: 'long', year: 'numeric' });
        const counts = session.source === 'cards'
            ? [
                l(`Kart sayısı: ${session.cardCount}`, `Cards: ${session.cardCount}`),
                l(`Yanıt sayısı: ${session.reviewCount}`, `Answers: ${session.reviewCount}`),
            ]
            : [];
        const type = session.source === 'cards' ? null : studyTypeLabel(l, session.kind ?? 'pass', session.pass ?? 1);
        const stopwatchDetails = session.source === 'cards'
            ? []
            : [
                l(`Mola sayısı: ${session.breakCount ?? 0}`, `Breaks: ${session.breakCount ?? 0}`),
                ...(session.note ? [l(`Not: ${session.note}`, `Note: ${session.note}`)] : []),
            ];
        const origin = session.source === 'cards'
            ? l(`Deste: ${session.deckName}`, `Deck: ${session.deckName}`)
            : session.source === 'timer'
                ? l('Kronometre ile ölçüldü', 'Measured by the stopwatch')
                : l('Elle eklendi', 'Added by hand');
        alert(
            session.subject,
            [
                `${dayLabel} · ${formatClockHhMm(session.startMs)} – ${formatClockHhMm(session.endMs)}`,
                ...(type ? [l(`Tür: ${type}`, `Type: ${type}`)] : []),
                ...counts,
                l(
                    `Çalışma: ${formatSessionDuration(session.studyMs, locale)}`,
                    `Study: ${formatSessionDuration(session.studyMs, locale)}`,
                ),
                l(
                    `Mola: ${formatSessionDuration(session.breakMs, locale)}`,
                    `Break: ${formatSessionDuration(session.breakMs, locale)}`,
                ),
                ...stopwatchDetails,
                origin,
            ].join('\n'),
        );
    }, [l, locale, localeTag]);

    // The session is corrected over the calendar, which refreshes in place once it is saved.
    const handleSaveEdit = useCallback((draft: StudySessionDraft, recordId: number | null) => {
        if (recordId === null) return;
        try {
            updateStudySession(recordId, draft);
            setEditing(null);
            invalidateCollection();
        } catch (saveError) {
            console.warn('[StudyCalendar] edit failed:', saveError);
            alert(l('Kaydedilemedi', 'Could not save'), l('Oturum kaydedilemedi. Lütfen yeniden deneyin.', 'The session could not be saved. Please try again.'));
        }
    }, [l, invalidateCollection]);

    const menuItems = useCallback((session: StudySession): SessionMenuItem[] => {
        const close = () => setMenuSession(null);
        const items: SessionMenuItem[] = [];
        const initial = editorInitialFor(session);
        if (initial) {
            items.push({
                key: 'edit',
                label: l('Düzenle', 'Edit'),
                onPress: () => {
                    close();
                    loadRecentSubjects();
                    setEditing(initial);
                },
            });
        }
        if (session.source === 'cards') {
            items.push({
                key: 'deck',
                label: l('Bu desteye git', 'Go to this deck'),
                hint: session.deckName,
                onPress: () => {
                    close();
                    router.push(`/deck-overview?deck=${encodeURIComponent(session.deckName)}` as any);
                },
            });
        }
        items.push(
            {
                key: 'details',
                label: l('Oturum ayrıntıları', 'Session details'),
                hint: session.source === 'cards' ? l(`${session.cardCount} kart`, `${session.cardCount} cards`) : undefined,
                onPress: () => { close(); handleShowDetails(session); },
            },
            {
                key: 'week',
                label: l('Bu günü haftalık görünümde aç', 'Open this day in the weekly view'),
                onPress: () => {
                    close();
                    setSelectedDayNumber(session.dayNumber);
                    setAnchor(anchorFromDayNumber(session.dayNumber));
                    setMode('week');
                    setCustomRange(null);
                },
            },
        );
        const recordId = session.recordId;
        if (recordId !== null) {
            items.push({
                key: 'delete',
                label: l('Oturumu sil', 'Delete session'),
                destructive: true,
                onPress: () => {
                    close();
                    confirm(
                        l('Oturum silinsin mi?', 'Delete this session?'),
                        l(`${session.subject} oturumu kalıcı olarak silinecek.`, `The ${session.subject} session will be deleted for good.`),
                        () => {
                            try {
                                deleteStudySession(recordId);
                                invalidateCollection();
                            } catch (deleteError) {
                                console.warn('[StudyCalendar] delete failed:', deleteError);
                                alert(l('Silinemedi', 'Could not delete'), l('Oturum silinemedi. Lütfen yeniden deneyin.', 'The session could not be deleted. Please try again.'));
                            }
                        },
                        { destructive: true },
                    );
                },
            });
        }
        return items;
    }, [l, router, handleShowDetails, invalidateCollection, loadRecentSubjects]);

    const renderSession = useCallback(({ item }: { item: StudySession }) => (
        <StudySessionCard session={item} onOpenMenu={setMenuSession} />
    ), []);

    const openPlans = useCallback(() => router.push('/study-plans' as any), [router]);
    const renderSectionFooter = useCallback(({ section }: { section: StudyDaySection }) => (
        section.plans.length > 0 ? (
            <View>
                {section.plans.map((plan) => <PlannedStudyCard key={plan.id} plan={plan} onOpen={openPlans} />)}
            </View>
        ) : null
    ), [openPlans]);

    const renderSectionHeader = useCallback(({ section }: { section: StudyDaySection }) => {
        const shared = timelineStyles(colors);
        return (
            <View style={shared.dayHeader}>
                <View style={shared.dayChipSlot}>
                    <View style={shared.dayChip}>
                        <Text style={shared.dayChipText}>{section.title}</Text>
                    </View>
                </View>
            </View>
        );
    }, [colors]);

    const renderCalendarDay = (cell: CalendarCell, strip = false) => {
        const dateLabel = new Date(`${dayNumberToYmd(cell.dayNumber)}T12:00:00`)
            .toLocaleDateString(localeTag, { day: 'numeric', month: 'long', year: 'numeric' });
        const selected = cell.dayNumber === selectedDayNumber;
        const isToday = cell.dayNumber === todayDayNumber;
        const studied = studiedDays.has(dayNumberToYmd(cell.dayNumber, rolloverHour));
        const totalLabel = cell.inRange
            ? formatDayTotalHhMm(aggregate.totalsByDay.get(cell.dayNumber) ?? 0)
            : '';
        return (
            <TouchableOpacity
                key={cell.dayNumber}
                style={strip ? styles.stripCell : styles.cell}
                onPress={() => handleSelectDay(cell)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                aria-selected={selected}
                accessibilityHint={selected ? l('Tüm aralığı göstermek için tekrar dokunun.', 'Tap again to show the whole period.') : undefined}
                accessibilityLabel={totalLabel
                    ? l(`${dateLabel}: ${totalLabel} çalışma`, `${dateLabel}: ${totalLabel} studied`)
                    : `${dateLabel}, ${studied ? l('çalışıldı', 'studied') : l('çalışılmadı', 'not studied')}`}
            >
                {strip ? <Text style={styles.weekdayLabel}>{weekdayLabels[mondayIndex(cell.dayNumber)]}</Text> : null}
                <StudyDayBox
                    dateOfMonth={cell.day}
                    studied={studied}
                    isToday={isToday}
                    dimmed={!cell.inRange || cell.dayNumber > todayDayNumber}
                    selected={selected}
                    isCompact={isCompact}
                />
                <Text style={styles.dayTotal} numberOfLines={1}>{totalLabel}</Text>
            </TouchableOpacity>
        );
    };

    const emptyMessage = loading
        ? l('Yükleniyor…', 'Loading…')
        : error
            ? l('Çalışma geçmişi yüklenemedi.', 'Study history could not be loaded.')
            : selectedDayNumber !== null
                ? l('Bu günde kayıtlı çalışma yok.', 'No study recorded on this day.')
                : mode === 'range'
                    ? l('Bu aralıkta kayıtlı çalışma yok.', 'No study recorded in this range.')
                    : mode === 'month'
                        ? l('Bu ayda kayıtlı çalışma yok.', 'No study recorded this month.')
                        : l('Bu haftada kayıtlı çalışma yok.', 'No study recorded this week.');

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScreenHeader
                title={l('Çalışma Takvimi', 'Study Calendar')}
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={() => goBackOr(router)}
                actions={(
                    <HeaderIconButton
                        accessibilityLabel={l('İstatistikler', 'Statistics')}
                        onPress={() => router.push('/stats' as any)}
                    >
                        <AnalyticsIcon color={colors.accent} size={22} />
                    </HeaderIconButton>
                )}
            />

            <View style={styles.monthBar}>
                <View style={styles.dateNavigation}>
                    <IconButton
                        onPress={() => handleStep(-1)}
                        accessibilityLabel={mode === 'month'
                            ? l('Önceki ay', 'Previous month')
                            : mode === 'week' ? l('Önceki hafta', 'Previous week') : l('Önceki aralık', 'Previous range')}
                    >
                        <BackIcon color={colors.textSecondary} size={20} />
                    </IconButton>
                    <Button
                        label={rangeTitle}
                        variant="plain"
                        tone="muted"
                        size="compact"
                        numberOfLines={1}
                        style={styles.rangeTitle}
                        trailingIcon={<ChevronDownIcon color={colors.textSecondary} size={14} />}
                        accessibilityLabel={l('Tarih aralığı seç', 'Choose date range')}
                        accessibilityHint={rangeTitle}
                        onPress={() => setRangePickerOpen(true)}
                    />
                    <IconButton
                        onPress={() => handleStep(1)}
                        accessibilityLabel={mode === 'month'
                            ? l('Sonraki ay', 'Next month')
                            : mode === 'week' ? l('Sonraki hafta', 'Next week') : l('Sonraki aralık', 'Next range')}
                    >
                        <ForwardIcon color={colors.textSecondary} size={20} />
                    </IconButton>
                </View>
                <SegmentedControl
                    options={[
                        { value: 'week', label: l('Haftalık', 'Weekly') },
                        { value: 'month', label: l('Aylık', 'Monthly') },
                        { value: 'range', label: l('Aralık', 'Range') },
                    ]}
                    value={mode}
                    onChange={handleSwitchMode}
                    accessibilityLabel={l('Görünüm', 'View')}
                    fill={stackedToolbar}
                    style={styles.modeSwitch}
                />
            </View>

            {mode !== 'range' ? <View style={styles.weekdayRow}>
                {weekdayLabels.map((label, index) => (
                    <Text key={label} style={[styles.weekdayLabel, index === todayColumn && styles.weekdayLabelToday]}>
                        {label}
                    </Text>
                ))}
            </View> : null}

            {mode === 'range' ? (
                <FlatList
                    key={`${pickerRange.startDayNumber}-${pickerRange.endDayNumber}`}
                    horizontal
                    data={cells}
                    keyExtractor={(cell) => String(cell.dayNumber)}
                    renderItem={({ item }) => renderCalendarDay(item, true)}
                    style={styles.rangeStrip}
                    contentContainerStyle={styles.rangeStripContent}
                    showsHorizontalScrollIndicator={false}
                    initialNumToRender={14}
                />
            ) : <View style={styles.grid}>
                {cells.map((cell) => renderCalendarDay(cell))}
            </View>}

            <View style={styles.timelineFrame}>
            <Animated.SectionList
                ref={listRef}
                {...pull.scrollProps}
                style={styles.timeline}
                contentContainerStyle={[
                    styles.timelineContent,
                    { paddingBottom: insets.bottom + STOPWATCH_BUTTON_CLEARANCE },
                ]}
                sections={sections}
                keyExtractor={(item) => item.key}
                renderItem={renderSession}
                renderSectionHeader={renderSectionHeader}
                renderSectionFooter={renderSectionFooter}
                stickySectionHeadersEnabled={false}
                showsVerticalScrollIndicator={false}
                initialNumToRender={8}
                windowSize={7}
                onScrollToIndexFailed={() => undefined}
                ListEmptyComponent={loading ? (
                    <LoadingState label={emptyMessage} />
                ) : (
                    <EmptyState
                        icon={<CalendarIcon color={colors.textMuted} size={34} />}
                        title={emptyMessage}
                        body={error ? undefined : l(
                            'Kart yanıtladığınızda ya da Kronometre ile çalıştığınızda oturumlarınız burada listelenir.',
                            'Your sessions appear here once you answer cards or study with the stopwatch.',
                        )}
                    />
                )}
            />
            <PullToRefreshIndicator binding={pull} />
            </View>

            {/* The same floating button as the study tools above it. */}
            <Fab
                shape="round"
                color={colors.studyTool}
                style={[styles.stopwatchButton, { bottom: insets.bottom + Spacing.lg }]}
                onPress={() => openOrReturnTo(router, navigation, 'stopwatch', '/stopwatch')}
                accessibilityLabel={l('Kronometre', 'Stopwatch')}
            >
                <StopwatchIcon color={colors.onAccent} size={26} />
            </Fab>

            <StudyToolsMenu bottom={insets.bottom + Spacing.lg + FAB_SIZE + Spacing.md} />

            <StudyCalendarRangePicker
                visible={rangePickerOpen}
                range={pickerRange}
                todayDayNumber={todayDayNumber}
                onApply={handleApplyRange}
                onClose={() => setRangePickerOpen(false)}
            />

            <SessionActionsMenu
                visible={menuSession !== null}
                title={menuSession?.subject ?? ''}
                items={menuSession ? menuItems(menuSession) : []}
                onClose={() => setMenuSession(null)}
            />
            <SessionEditorSheet
                visible={editing !== null}
                initial={editing}
                defaultChoice={NEW_SESSION_CHOICE}
                recentSubjects={recentSubjects}
                passOf={passOf}
                onClose={() => setEditing(null)}
                onSave={handleSaveEdit}
            />
        </SafeAreaView>
    );
}

interface StudyDaySection {
    dayNumber: number;
    title: string;
    data: StudySession[];
    plans: StudyPlanBlock[];
}

/** The calendar only edits sessions; a new one would start as TUSBuddy's form does. */
const NEW_SESSION_CHOICE: StudyChoice = { subject: 'Karışık', kind: 'pass', pass: 1 };
/** Tail padding that keeps the last card out from under the floating stopwatch and tools buttons. */
const STOPWATCH_BUTTON_CLEARANCE = 2 * FAB_SIZE + Spacing.md + 2 * Spacing.lg;

function createStyles(colors: ColorScheme, stackedToolbar: boolean, inset: number) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgSecondary },

        monthBar: {
            flexDirection: stackedToolbar ? 'column' : 'row',
            alignItems: 'center',
            // The arrows are full 44-point icon buttons; their icons line up with the 16-point gutter.
            paddingLeft: Spacing.xs + inset,
            paddingRight: Spacing.lg + inset,
            paddingTop: Spacing.sm,
            paddingBottom: Spacing.xs,
        },
        dateNavigation: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
        rangeTitle: { flexShrink: 1 },
        modeSwitch: { marginLeft: stackedToolbar ? 0 : 'auto', width: stackedToolbar ? '100%' : undefined },
        rangeStrip: { flexGrow: 0, flexShrink: 0 },
        rangeStripContent: { paddingHorizontal: Spacing.sm + inset },
        stripCell: { width: 56, alignItems: 'center', paddingVertical: Spacing.xs, gap: Spacing.xs },

        weekdayRow: { flexDirection: 'row', paddingHorizontal: Spacing.sm + inset, paddingBottom: Spacing.xs },
        weekdayLabel: {
            flex: 1,
            textAlign: 'center',
            fontSize: FontSize.xs,
            fontWeight: '500',
            color: colors.textMuted,
        },
        weekdayLabelToday: { color: colors.streak, fontWeight: '600' },

        grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.sm + inset },
        cell: {
            width: `${100 / 7}%`,
            alignItems: 'center',
            paddingVertical: 3,
        },
        dayTotal: { marginTop: Spacing.xxs, fontSize: FontSize.xs, fontWeight: '500', color: colors.textSecondary, minHeight: 13 },

        timelineFrame: { flex: 1, marginTop: Spacing.sm },
        timeline: { flex: 1, backgroundColor: colors.bgPrimary },
        timelineContent: { paddingHorizontal: inset },

        stopwatchButton: { position: 'absolute', right: Spacing.lg + inset },
    });
}

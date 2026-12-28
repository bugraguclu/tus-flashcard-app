import { useCallback, useMemo, useState } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import ScreenHeader, { LargeTitle } from '../components/ScreenHeader';
import { useCollapsingTitle } from '../hooks/useCollapsingTitle';
import { studyTypeLabel } from '../components/stopwatch/StudyTypeChips';
import { formatWeekRange } from '../components/StudyDayBox';
import { Button, IconButton } from '../components/ui/Button';
import { Card, Section, SectionFootnote } from '../components/ui/Card';
import { Chip, SegmentedControl } from '../components/ui/Choice';
import { LoadingState, ProgressBar } from '../components/ui/Feedback';
import { BackIcon, ForwardIcon } from '../components/ui/icons';
import { Type, READABLE_WIDTH } from '../components/ui/tokens';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../constants/theme';
import { useAppSettings, useCollectionInvalidation } from '../contexts/AppContext';
import { useI18n } from '../hooks/useI18n';
import { ymdToLocalDayNumber } from '../lib/ankiState';
import { goBackOr } from '../lib/backNavigation';
import { TUS_STUDY_SUBJECTS, formatStudyTotal, studySubjectKey, type StudySessionRecord } from '../lib/stopwatch';
import { fetchStudySessionsBetween } from '../lib/stopwatchStore';
import { getCardStudySessions } from '../lib/studyCalendar';
import {
    analysisDays,
    analyzeStudyPeriod,
    repetitionGroups,
    withEveryCourse,
    coursesByScience,
    shiftAnalysisAnchor,
    sharePercent,
    sharePercents,
    studyDayYmd,
    type StudyAnalysisPeriod,
} from '../lib/studyAnalysis';
import { loadStudyPlans } from '../lib/studyPlanStore';
import { useDeferredScreenSnapshot } from '../hooks/useDeferredScreenSnapshot';
import { readStudyAnalysisSnapshot } from '../lib/readErrorState';
import { ReadErrorBanner } from '../components/ReadErrorBanner';
import { addDaysYmd, ymdToLocalDate, type StudyPlanBlock } from '../lib/studyPlans';

type AnalysisView = 'repetitions' | StudyAnalysisPeriod;

const MINUTE_MS = 60_000;
/** Room for a two-digit day of the month under its bar, larger text included. */
const BAR_LABEL_WIDTH = 28;

/**
 * "Çalışma Analizin": the Kronometre's sessions by pass and type ("Tekrarlar"), and by week or
 * month — totals, the daily average, active days, the plan's minutes, a bar for each day and the
 * share of each course and of the basic and clinical sciences, for all courses or one.
 */
export default function StudyAnalysisScreen() {
    const { l, locale, localeTag } = useI18n();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const collapsing = useCollapsingTitle();
    const { settings } = useAppSettings();
    const rolloverHour = settings.dayRolloverHour;
    const { collectionVersion } = useCollectionInvalidation();
    const todayYmd = studyDayYmd(Date.now(), rolloverHour);
    const [view, setView] = useState<AnalysisView>('repetitions');
    const [anchorYmd, setAnchorYmd] = useState(todayYmd);
    const [subject, setSubject] = useState<string | null>(null);
    const [revision, setRevision] = useState(0);

    useFocusEffect(useCallback(() => setRevision((value) => value + 1), []));

    const key = JSON.stringify(['study-analysis', revision, collectionVersion, rolloverHour, view, anchorYmd, subject]);
    const load = useCallback(() => readStudyAnalysisSnapshot({ view, anchorYmd, subject }, {
        readSessions: () => fetchStudySessionsBetween(0, Number.MAX_SAFE_INTEGER), readPlans: loadStudyPlans,
        readCardSessions: (scope) => scope.view === 'repetitions' ? [] : getCardStudySessions(analysisDays(scope.view, scope.anchorYmd), rolloverHour),
    }), [view, anchorYmd, subject, rolloverHour]);
    const { snapshot, loading, error, retry } = useDeferredScreenSnapshot(key, load, { keepPreviousOnError: true, shouldCache: (entry) => !entry.failedParts.length });
    const data = snapshot ?? { sessions: [], plans: [], cardSessions: [] };
    const displayedView = snapshot?.scope.view ?? view;
    const displayedAnchor = snapshot?.scope.anchorYmd ?? anchorYmd;
    const displayedSubject = snapshot ? snapshot.scope.subject : subject;
    const stale = snapshot && (displayedView !== view || displayedAnchor !== anchorYmd || displayedSubject !== subject);
    const plansFailed = snapshot?.failedParts.includes('plans') ?? false;
    const cardsFailed = snapshot?.failedParts.includes('cards') ?? false;

    // One entry per course however its sessions spell it, under the TUS course's own spelling.
    const subjects = useMemo(() => {
        const present = new Map<string, string>();
        for (const session of data.sessions) {
            const key = studySubjectKey(session.subject);
            if (key && !present.has(key)) present.set(key, session.subject);
        }
        const known = TUS_STUDY_SUBJECTS.filter((course) => present.delete(studySubjectKey(course)));
        const others = [...present.values()].sort((a, b) => a.localeCompare(b, 'tr'));
        return [...known, ...others];
    }, [data.sessions]);

    const formatDay = (ymd: string, options: Intl.DateTimeFormatOptions) => ymdToLocalDate(ymd).toLocaleDateString(localeTag, options);
    const duration = (ms: number) => formatStudyTotal(ms, locale);
    const lastLabel = (atMs: number) => {
        const day = studyDayYmd(atMs, rolloverHour);
        if (day === todayYmd) return l('Bugün', 'Today');
        if (day === addDaysYmd(todayYmd, -1)) return l('Dün', 'Yesterday');
        return formatDay(day, { day: 'numeric', month: 'long' });
    };
    const daysLabel = (count: number) => l(`${count} gün`, count === 1 ? '1 day' : `${count} days`);

    const renderRepetitions = () => {
        // Every course is listed under each pass, at 0 hours until it is studied, as TUSBuddy does.
        const groups = withEveryCourse(repetitionGroups(data.sessions, rolloverHour));
        return groups.map((group) => (
            <Card
                key={`${group.kind}-${group.pass}`}
                divided
                title={studyTypeLabel(l, group.kind, group.pass)}
                accessory={<Text style={styles.groupMeta}>{`${duration(group.studyMs)} · ${daysLabel(group.days)}`}</Text>}
            >
                {group.subjects.map((course) => (
                    <View
                        key={course.subject}
                        style={styles.courseRow}
                        accessible
                        accessibilityLabel={course.lastStartMs > 0
                            ? `${course.subject}: ${duration(course.studyMs)}, ${daysLabel(course.days)}, ${lastLabel(course.lastStartMs)}`
                            : `${course.subject}: ${duration(course.studyMs)}`}
                    >
                        <View style={styles.courseCopy}>
                            <Text style={styles.courseName}>{course.subject}</Text>
                            {course.lastStartMs > 0 ? <Text style={styles.courseMeta}>{lastLabel(course.lastStartMs)}</Text> : null}
                        </View>
                        <View style={styles.courseNumbers}>
                            <Text style={styles.courseTime}>{duration(course.studyMs)}</Text>
                            <Text style={styles.courseMeta}>{daysLabel(course.days)}</Text>
                        </View>
                    </View>
                ))}
            </Card>
        ));
    };

    const renderPeriod = (period: StudyAnalysisPeriod) => {
        const analysis = analyzeStudyPeriod(data.sessions, data.plans, { period, anchorYmd: displayedAnchor, todayYmd, subject: displayedSubject, rolloverHour }, data.cardSessions);
        const first = analysis.days[0];
        const last = analysis.days[analysis.days.length - 1];
        const title = period === 'month'
            ? (() => {
                const label = formatDay(first, { month: 'long', year: 'numeric' });
                return label.charAt(0).toLocaleUpperCase(localeTag) + label.slice(1);
            })()
            // "21 – 27 Ara 2026", as the calendar and Statistics write the same week.
            : formatWeekRange(ymdToLocalDayNumber(first, 0), ymdToLocalDayNumber(last, 0), localeTag);
        const maxDayMs = Math.max(...analysis.dayStudyMs, 0);
        const includesToday = todayYmd >= first && todayYmd <= last;
        const metrics: [string, string][] = [
            [l('Toplam Çalışma', 'Total Study'), duration(analysis.studyMs)],
            // Card sessions count towards the total, as in the Study Calendar; this says how much.
            [l('Kartlarla Çalışma', 'Card Study'), cardsFailed ? l('Okunamadı', 'Unavailable') : duration(analysis.cardStudyMs)],
            [l('Toplam Mola', 'Total Break'), duration(analysis.breakMs)],
            [l('Günlük Ortalama', 'Daily Average'), duration(analysis.dailyAverageMs)],
            [l('Çalışılan Gün', 'Active Days'), `${analysis.activeDays} / ${analysis.days.length}`],
            [l('Çalışma Sayısı', 'Sessions'), String(analysis.sessions.length)],
            [l('Planlanan Süre', 'Planned'), plansFailed ? l('Okunamadı', 'Unavailable') : duration(analysis.plannedMinutes * MINUTE_MS)],
        ];
        const scienceLabel = { basic: l('Temel Bilimler', 'Basic Sciences'), clinical: l('Klinik Bilimler', 'Clinical Sciences'), other: l('Diğer', 'Other') };
        // The shares of one list add up to 100: the courses together, and the groups together.
        // The listed times are whole minutes that add up to the total shown, so the shares are of them.
        const listedMs = analysis.subjects.reduce((sum, entry) => sum + entry.studyMs, 0);
        const sciencePercents = sharePercents(analysis.sciences.map((entry) => entry.studyMs), listedMs);
        const sciencePercent = new Map(analysis.sciences.map((entry, index) => [entry.group, sciencePercents[index] ?? 0]));
        const subjectPercents = sharePercents(analysis.subjects.map((entry) => entry.studyMs), listedMs);
        const subjectPercent = new Map(analysis.subjects.map((entry, index) => [studySubjectKey(entry.subject), subjectPercents[index] ?? 0]));
        const bar = (label: string, ms: number, key: string, percent: number) => (
            <View key={key} style={styles.shareRow} accessible accessibilityLabel={`${label}: ${duration(ms)}, %${percent}`}>
                <View style={styles.shareHeader}>
                    <Text style={styles.shareLabel}>{label}</Text>
                    <Text style={styles.shareValue}>{`${duration(ms)} · %${percent}`}</Text>
                </View>
                <ProgressBar value={percent / 100} />
            </View>
        );

        return (
            <>
                <View style={styles.periodBar}>
                    <IconButton
                        onPress={() => setAnchorYmd(shiftAnalysisAnchor(period, anchorYmd, -1))}
                        accessibilityLabel={l('Önceki dönem', 'Previous period')}
                    >
                        <BackIcon color={colors.textPrimary} size={20} />
                    </IconButton>
                    <Text style={styles.periodTitle} numberOfLines={2}>{title}</Text>
                    <IconButton
                        onPress={() => setAnchorYmd(shiftAnalysisAnchor(period, anchorYmd, 1))}
                        accessibilityLabel={l('Sonraki dönem', 'Next period')}
                    >
                        <ForwardIcon color={colors.textPrimary} size={20} />
                    </IconButton>
                </View>
                {!includesToday ? (
                    <Button
                        variant="plain"
                        size="compact"
                        label={l('Bugüne dön', 'Back to today')}
                        onPress={() => setAnchorYmd(todayYmd)}
                        style={styles.todayLink}
                    />
                ) : null}

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                    {[null, ...subjects].map((option) => (
                        <Chip
                            key={option ?? 'all'}
                            label={option ?? l('Tüm Dersler', 'All Courses')}
                            selected={option === subject}
                            onPress={() => setSubject(option)}
                        />
                    ))}
                </ScrollView>

                <View style={styles.metrics}>
                    {metrics.map(([label, value]) => (
                        <Card key={label} padded style={styles.metric}>
                            <View style={styles.metricBody} accessible accessibilityLabel={`${label}: ${value}`}>
                                <Text style={styles.metricValue}>{value}</Text>
                                <Text style={styles.metricLabel}>{label}</Text>
                            </View>
                        </Card>
                    ))}
                </View>

                <Section label={l('Günlere Göre Çalışma', 'Study by Day')} padded>
                    <View style={styles.chart}>
                        {analysis.days.map((day, index) => {
                            const ms = analysis.dayStudyMs[index];
                            const dayNumber = Number(day.slice(8));
                            const showLabel = period === 'week' || dayNumber === 1 || dayNumber % 5 === 0;
                            return (
                                <View
                                    key={day}
                                    style={styles.barSlot}
                                    accessible
                                    accessibilityLabel={`${formatDay(day, { day: 'numeric', month: 'long' })}: ${duration(ms)}`}
                                >
                                    <View style={styles.barArea}>
                                        <View style={[
                                            styles.bar,
                                            day === todayYmd && styles.barToday,
                                            { height: `${maxDayMs > 0 ? Math.max(ms > 0 ? 4 : 0, (ms / maxDayMs) * 100) : 0}%` },
                                        ]} />
                                    </View>
                                    {/* A month's columns are narrower than "25", so its number lies over the neighbours' empty labels. */}
                                    <View style={styles.barLabelSlot}>
                                        {showLabel ? (
                                            <Text style={[styles.barLabel, period === 'month' && styles.barLabelWide]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                                                {period === 'week' ? formatDay(day, { weekday: 'narrow' }) : String(dayNumber)}
                                            </Text>
                                        ) : null}
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                    {/* The bars have no scale of their own: the tallest one's length says what they measure. */}
                    {maxDayMs > 0 ? (
                        <Text style={styles.chartNote}>
                            {l('En uzun gün', 'Longest day')}: {formatDay(analysis.days[analysis.dayStudyMs.indexOf(maxDayMs)], { day: 'numeric', month: 'long' })} · {duration(maxDayMs)}
                        </Text>
                    ) : null}
                    {analysis.sessions.length === 0 ? (
                        <Text style={styles.chartEmpty}>{l('Bu dönemde çalışma kaydın yok.', 'No sessions in this period.')}</Text>
                    ) : null}
                </Section>

                <Section label={l('Temel / Klinik', 'Basic / Clinical')} padded>
                    {analysis.sciences.map((entry) => bar(scienceLabel[entry.group], entry.studyMs, entry.group, sciencePercent.get(entry.group) ?? 0))}
                </Section>

                {/* Every course of each group, at 0 until studied, as TUSBuddy lists them. */}
                {coursesByScience(analysis.subjects, displayedSubject).map((science) => (
                    <Section
                        key={science.group}
                        label={`${scienceLabel[science.group]} · ${duration(science.studyMs)}`}
                        padded
                    >
                        {science.courses.map((entry) => bar(entry.subject, entry.studyMs, entry.subject, subjectPercent.get(studySubjectKey(entry.subject)) ?? sharePercent(entry.studyMs, listedMs)))}
                    </Section>
                ))}

                <SectionFootnote>
                    {l(
                        'Günlük ortalama, dönemin bugüne kadar geçen günleri üzerinden hesaplanır. Molalar çalışma süresine dahil edilmez; molada çözdüğün kartlar kart çalışması olarak sayılır. Gece yarısını geçen kayıtlar başladıkları günde gösterilir. Toplamlar Kronometre kayıtlarını ve Çalışma Takvimi’ndeki gibi kart çalışmalarını kapsar.',
                        'The daily average divides by the days of the period so far. Breaks are not study time; cards you review on a break count as card study. Sessions past midnight count on the day they started. The totals cover Kronometre sessions and, as in the Study Calendar, card study.',
                    )}
                </SectionFootnote>
            </>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScreenHeader
                collapse={collapsing.header}
                title={l('Çalışma Analizin', 'Your Study Analysis')}
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={() => goBackOr(router)}
            />
            <Animated.ScrollView {...collapsing.scrollProps} style={styles.scroll} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxl }]}>
                <LargeTitle title={l('Çalışma Analizin', 'Your Study Analysis')} onLayout={collapsing.onLargeTitleLayout} />
                <SegmentedControl
                    options={[
                        { value: 'repetitions', label: l('Tekrarlar', 'Passes') },
                        { value: 'week', label: l('Haftalık', 'Weekly') },
                        { value: 'month', label: l('Aylık', 'Monthly') },
                    ]}
                    value={view}
                    onChange={setView}
                    accessibilityLabel={l('Görünüm', 'View')}
                    fill
                />
                {error ? <ReadErrorBanner title={l('Çalışma kayıtları okunamadı.', 'Study sessions could not be read.')} detail={snapshot ? l('Son geçerli kayıtlar aşağıda korunuyor.', 'Last valid records remain below.') : undefined} retryLabel={l('Tekrar dene', 'Try again')} onRetry={retry} /> : null}
                {stale ? <ReadErrorBanner tone="info" title={l(`Gösterilen: ${displayedView === 'repetitions' ? 'Tekrarlar' : displayedAnchor} · ${displayedSubject ?? 'Tüm Dersler'}`, `Showing: ${displayedView === 'repetitions' ? 'Passes' : displayedAnchor} · ${displayedSubject ?? 'All Courses'}`)} /> : null}
                {plansFailed ? <ReadErrorBanner title={l('Planlanan süre okunamadı.', 'Planned time could not be read.')} retryLabel={l('Tekrar dene', 'Try again')} onRetry={retry} /> : null}
                {!snapshot ? loading ? <LoadingState label={l('Analiz yükleniyor…', 'Loading analysis…')} /> : null : displayedView === 'repetitions' ? renderRepetitions() : renderPeriod(displayedView)}
            </Animated.ScrollView>
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgPrimary },
        scroll: { flex: 1 },
        content: { width: '100%', maxWidth: READABLE_WIDTH, alignSelf: 'center', padding: Spacing.lg, gap: Spacing.lg },
        groupMeta: { fontSize: FontSize.sm, color: colors.textSecondary },
        courseRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
        courseCopy: { flex: 1, gap: Spacing.xxs },
        courseName: { fontSize: FontSize.md, fontWeight: '600', color: colors.accent },
        courseMeta: { fontSize: FontSize.xs, color: colors.textMuted },
        courseNumbers: { alignItems: 'flex-end', gap: Spacing.xxs },
        courseTime: { fontSize: FontSize.sm, fontWeight: '600', color: colors.accent },
        periodBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
        periodTitle: { flex: 1, textAlign: 'center', ...Type.bodyStrong, color: colors.textPrimary },
        todayLink: { alignSelf: 'center', marginTop: -Spacing.sm },
        chips: { gap: Spacing.sm },
        metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
        metric: { flexBasis: '48%', flexGrow: 1 },
        metricBody: { alignItems: 'center', justifyContent: 'center', gap: 4 },
        metricValue: { fontSize: FontSize.lg, fontWeight: '600', color: colors.accent, fontVariant: ['tabular-nums'] },
        metricLabel: { fontSize: FontSize.xs, color: colors.textMuted },
        chart: { flexDirection: 'row', alignItems: 'flex-end', height: 170, gap: Spacing.xxs },
        barSlot: { flex: 1, height: '100%', alignItems: 'center' },
        barArea: { flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
        bar: { width: '70%', maxWidth: 22, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.accent },
        barToday: { backgroundColor: colors.accentHover },
        barLabelSlot: { alignItems: 'center', width: '100%', marginTop: Spacing.xs, minHeight: 16 },
        barLabel: { fontSize: FontSize.xs, color: colors.textMuted },
        // maxWidth: one-line text on the web is held to its parent's width otherwise.
        barLabelWide: { width: BAR_LABEL_WIDTH, maxWidth: BAR_LABEL_WIDTH, marginHorizontal: -BAR_LABEL_WIDTH / 2, textAlign: 'center' },
        chartNote: { marginTop: Spacing.sm, fontSize: FontSize.xs, color: colors.textMuted },
        chartEmpty: { fontSize: FontSize.sm, color: colors.textMuted },
        shareRow: { gap: 5 },
        shareHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
        shareLabel: { flex: 1, fontSize: FontSize.sm, color: colors.textPrimary },
        shareValue: { fontSize: FontSize.sm, fontWeight: '600', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
    });
}

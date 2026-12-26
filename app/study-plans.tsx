import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import ScreenHeader, { LargeTitle } from '../components/ScreenHeader';
import { useCollapsingTitle } from '../hooks/useCollapsingTitle';
import { PullToRefreshIndicator, usePullToRefresh } from '../components/PullToRefresh';
import StudyPlanEditorSheet, { weekdayShortName } from '../components/stopwatch/StudyPlanEditorSheet';
import { studyTypeLabel } from '../components/stopwatch/StudyTypeChips';
import { Button } from '../components/ui/Button';
import { Card, Section, SectionLabel } from '../components/ui/Card';
import { EmptyState, Notice } from '../components/ui/Feedback';
import { DragHandleIcon, PlusIcon } from '../components/ui/icons';
import { DeckGlyph } from '../components/UiGlyphs';
import { ListRow } from '../components/ui/Rows';
import { HIT_TARGET, Radius, Type, READABLE_WIDTH } from '../components/ui/tokens';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../constants/theme';
import { PRESS_OPACITY } from '../constants/motion';
import { useAppSettings } from '../contexts/AppContext';
import { useI18n } from '../hooks/useI18n';
import { goBackOr } from '../lib/backNavigation';
import { alert, confirm } from '../lib/confirm';
import { formatStudyTotal } from '../lib/stopwatch';
import { recentStudySubjects } from '../lib/stopwatchStore';
import { studyDayYmd } from '../lib/studyAnalysis';
import { loadStudyPlanWizardDraft } from '../lib/studyPlanWizardDraft';
import { longPressHaptic } from '../lib/haptics';
import { loadStudyPlans, removeStudyPlans, saveStudyPlans } from '../lib/studyPlanStore';
import { WEEKDAYS_MONDAY_FIRST, emptyStudyPlan, formatPlanClock, ymdToLocalDate, type StudyPlanBlock } from '../lib/studyPlans';

/** A simple plan on its own, or every block one detailed plan created. */
type PlanEntry =
    | { type: 'single'; plan: StudyPlanBlock }
    | { type: 'group'; groupId: string; blocks: StudyPlanBlock[] };

/**
 * "Çalışma Planlama": the learner's plans. "Sade Plan" writes one recurring block; "Detaylı Plan"
 * builds a plan from the courses, hours and weekly capacity. A detailed plan is listed as one
 * entry that opens into its days; each block can be edited or removed on its own. Plans show on
 * the Kronometre's today and in the Study Calendar.
 */
export default function StudyPlansScreen() {
    const { l, locale, localeTag } = useI18n();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { settings } = useAppSettings();
    const [plans, setPlans] = useState<StudyPlanBlock[]>([]);
    const [draftStep, setDraftStep] = useState<number | null>(null);
    const [readable, setReadable] = useState(true);
    const [editing, setEditing] = useState<{ plan: StudyPlanBlock; isNew: boolean } | null>(null);
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [recentSubjects, setRecentSubjects] = useState<string[]>([]);

    const reload = useCallback(() => {
        const savedDraft = loadStudyPlanWizardDraft(studyDayYmd(Date.now(), settings.dayRolloverHour), Date.now(), { preserveCorrupt: true });
        setDraftStep(savedDraft.status === 'restored' ? savedDraft.value.step : null);
        try {
            setPlans(loadStudyPlans());
            setReadable(true);
        } catch (error) {
            console.warn('[StudyPlans] read failed:', error);
            setReadable(false);
        }
        try {
            setRecentSubjects(recentStudySubjects(8));
        } catch {
            setRecentSubjects([]);
        }
    }, [settings.dayRolloverHour]);
    useFocusEffect(reload);
    const scrollRef = useRef<ScrollView>(null);
    const pull = usePullToRefresh({
        scrollRef,
        labels: {
            refreshing: l('Çalışma planların yenileniyor…', 'Refreshing your study plans…'),
            done: l('Çalışma planların güncel', 'Your study plans are up to date'),
        },
        onRefresh: reload,
    });
    const collapsing = useCollapsingTitle(pull.scrollY);

    const entries = useMemo<PlanEntry[]>(() => {
        const groups = new Map<string, StudyPlanBlock[]>();
        const result: PlanEntry[] = [];
        for (const plan of [...plans].sort((a, b) => a.fromYmd.localeCompare(b.fromYmd) || a.startMinute - b.startMinute)) {
            if (!plan.groupId) {
                result.push({ type: 'single', plan });
                continue;
            }
            const blocks = groups.get(plan.groupId);
            if (blocks) blocks.push(plan);
            else {
                const created = [plan];
                groups.set(plan.groupId, created);
                result.push({ type: 'group', groupId: plan.groupId, blocks: created });
            }
        }
        return result;
    }, [plans]);

    const dateLabel = (ymd: string) => ymdToLocalDate(ymd).toLocaleDateString(localeTag, { day: 'numeric', month: 'short', year: 'numeric' });
    const reportFailure = (error: unknown) => {
        console.warn('[StudyPlans] write failed:', error);
        alert(l('Plan kaydedilemedi', 'The plan could not be saved'), l('Planların değiştirilmedi.', 'Your plans were not changed.'));
    };

    const handleSave = (plan: StudyPlanBlock) => {
        try {
            setPlans(saveStudyPlans([plan]));
            setEditing(null);
        } catch (error) {
            reportFailure(error);
        }
    };
    const remove = (ids: string[], title: string) => {
        confirm(title, l('Tamamlanmış çalışma kayıtların korunur.', 'Your finished sessions are kept.'), () => {
            try {
                setPlans(removeStudyPlans(ids));
                setEditing(null);
            } catch (error) {
                reportFailure(error);
            }
        }, { destructive: true, confirmLabel: l('Sil', 'Delete') });
    };

    const planSummary = (plan: StudyPlanBlock) => (
        <View style={styles.planBody}>
            <View style={styles.planCopy}>
                <Text style={styles.subject}>{plan.subject}</Text>
                <Text style={styles.meta}>
                    {`${studyTypeLabel(l, plan.kind, plan.pass)} · ${formatPlanClock(plan.startMinute)} · ${formatStudyTotal(plan.durationMinutes * 60_000, locale)}`}
                </Text>
                <Text style={styles.muted}>
                    {plan.fromYmd === plan.throughYmd
                        ? dateLabel(plan.fromYmd)
                        : `${dateLabel(plan.fromYmd)} – ${dateLabel(plan.throughYmd)}`}
                </Text>
                {plan.fromYmd !== plan.throughYmd ? (
                    <Text style={styles.muted}>
                        {WEEKDAYS_MONDAY_FIRST.filter((day) => plan.weekdays.includes(day)).map((day) => weekdayShortName(day, locale)).join(' · ')}
                    </Text>
                ) : null}
                {plan.note ? <Text style={styles.note}>{plan.note}</Text> : null}
            </View>
        </View>
    );

    const renderEntry = (entry: PlanEntry) => {
        if (entry.type === 'single') {
            const { plan } = entry;
            return (
                <Card key={plan.id}>
                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={styles.cardBody}
                        onPress={() => setEditing({ plan, isNew: false })}
                        onLongPress={() => { longPressHaptic(); remove([plan.id], l('Bu çalışma planı silinsin mi?', 'Delete this study plan?')); }}
                        accessibilityRole="button"
                        accessibilityHint={l('Düzenlemek için dokun, silmek için basılı tut.', 'Tap to edit, hold to delete.')}
                    >
                        <Text style={styles.title}>{plan.title}</Text>
                        {planSummary(plan)}
                    </TouchableOpacity>
                </Card>
            );
        }
        const { blocks, groupId } = entry;
        const open = expanded.has(groupId);
        const totalMinutes = blocks.reduce((sum, block) => sum + block.durationMinutes, 0);
        const courses = new Set(blocks.map((block) => block.subject)).size;
        const days = new Set(blocks.map((block) => block.fromYmd)).size;
        const first = blocks[0].fromYmd;
        const last = blocks[blocks.length - 1].fromYmd;
        const groupSummary = l(
            `${courses} ders · ${days} gün · ${formatStudyTotal(totalMinutes * 60_000, 'tr')}`,
            `${courses} courses · ${days} days · ${formatStudyTotal(totalMinutes * 60_000, 'en')}`,
        );
        const groupDates = `${dateLabel(first)} – ${dateLabel(last)}`;
        return (
            <Card key={groupId}>
                <View style={styles.cardBody}>
                    <ListRow
                        style={styles.groupHeader}
                        title={l('Detaylı Plan', 'Detailed Plan')}
                        titleStyle={styles.title}
                        summary={(
                            <>
                                <Text style={styles.meta}>{groupSummary}</Text>
                                {'\n'}
                                <Text style={styles.muted}>{groupDates}</Text>
                            </>
                        )}
                        expanded={open}
                        accessibilityLabel={`${l('Detaylı Plan', 'Detailed Plan')}, ${groupSummary}, ${groupDates}`}
                        onPress={() => setExpanded((current) => {
                            const next = new Set(current);
                            if (next.has(groupId)) next.delete(groupId);
                            else next.add(groupId);
                            return next;
                        })}
                    />
                    {open ? (
                        <View style={styles.blocks}>
                            {blocks.map((block) => (
                                <TouchableOpacity
                                    activeOpacity={PRESS_OPACITY.plain}
                                    key={block.id}
                                    style={styles.block}
                                    onPress={() => setEditing({ plan: block, isNew: false })}
                                    accessibilityRole="button"
                                >
                                    {planSummary(block)}
                                </TouchableOpacity>
                            ))}
                        </View>
                    ) : null}
                    <Button
                        variant="plain"
                        tone="danger"
                        size="compact"
                        label={l('Planı Sil', 'Delete Plan')}
                        onPress={() => remove(blocks.map((block) => block.id), l('Detaylı plan silinsin mi?', 'Delete the detailed plan?'))}
                        style={styles.removeGroup}
                    />
                </View>
            </Card>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <ScreenHeader
                collapse={collapsing.header}
                title={l('Çalışma Planlama', 'Study Planning')}
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={() => goBackOr(router)}
            />
            <View style={styles.scroll}>
            <Animated.ScrollView
                ref={scrollRef}
                style={styles.scroll}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.xxl }]}
                {...pull.scrollProps}
            >
                <LargeTitle title={l('Çalışma Planlama', 'Study Planning')} onLayout={collapsing.onLargeTitleLayout} />
                <Section
                    footnote={l(
                        'Ders, çalışma türü, tarih aralığı, haftanın günleri ve süreyi belirle. Planların Kronometre’de ve çalışma takviminde görünür.',
                        'Set the course, type, dates, weekdays and length. Your plans show in the stopwatch and the study calendar.',
                    )}
                >
                    {[
                        {
                            key: 'simple',
                            icon: <PlusIcon color={colors.accent} />,
                            title: l('Sade Plan', 'Simple Plan'),
                            summary: l('Tek bir dersi belirli günlerde tekrarla.', 'Repeat one course on chosen days.'),
                            onPress: () => setEditing({ plan: emptyStudyPlan(studyDayYmd(Date.now(), settings.dayRolloverHour)), isNew: true }),
                        },
                        {
                            key: 'detailed',
                            // Three lines, the list a detailed plan builds.
                            icon: <DragHandleIcon color={colors.accent} size={22} />,
                            title: l('Detaylı Plan', 'Detailed Plan'),
                            summary: draftStep === null ? l('Derslerini, sürelerini ve haftalık kapasiteni gir; takvim hazırlansın.', 'Enter your courses, hours and weekly capacity to build a calendar.') : l(`Kaydedilmiş taslak · Adım ${draftStep + 1}`, `Saved draft · Step ${draftStep + 1}`),
                            onPress: () => router.push('/study-plan-wizard' as any),
                        },
                        {
                            key: 'cards',
                            icon: <DeckGlyph color={colors.accent} size={22} />,
                            title: l('Kart Planı', 'Card Plan'),
                            summary: l('Sınava göre günlük yeni kart hedefini bul ve kart ayarlarını buna göre düzenle.', 'Find your daily new-card goal for the exam and set the card settings to match.'),
                            onPress: () => router.push('/card-plan' as any),
                        },
                    ].map((action) => (
                        <ListRow
                            key={action.key}
                            icon={action.icon}
                            title={action.title}
                            summary={action.summary}
                            onPress={action.onPress}
                            disabled={!readable}
                            accessibilityLabel={`${action.title}. ${action.summary}`}
                        />
                    ))}
                </Section>

                {!readable ? (
                    <Notice tone="danger" action={<Button label={l('Tekrar dene', 'Try again')} onPress={reload} />} >
                        {l('Kaydedilen planlar okunamadı. Üzerlerine yazılmaması için düzenleme kapalı.', 'Saved plans could not be read. Editing is off so they are not overwritten.')}
                    </Notice>
                ) : entries.length === 0 ? (
                    <EmptyState
                        title={l('Çalışma planın yok', 'No study plans')}
                        body={l('İlk planını oluşturup çalışma günlerini düzenle.', 'Create your first plan to organise your study days.')}
                    />
                ) : (
                    <View style={styles.list}>
                        <SectionLabel>{l('Planların', 'Your Plans')}</SectionLabel>
                        {entries.map(renderEntry)}
                    </View>
                )}
            </Animated.ScrollView>
            <PullToRefreshIndicator binding={pull} />
            </View>

            <StudyPlanEditorSheet
                plan={editing?.plan ?? null}
                isNew={editing?.isNew ?? false}
                recentSubjects={recentSubjects}
                onClose={() => setEditing(null)}
                onSave={handleSave}
                onDelete={(plan) => {
                    // Close the sheet first: a dialog asked from inside it would open behind it on web.
                    setEditing(null);
                    remove([plan.id], l('Bu çalışma planı silinsin mi?', 'Delete this study plan?'));
                }}
            />
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgPrimary },
        scroll: { flex: 1 },
        content: { width: '100%', maxWidth: READABLE_WIDTH, alignSelf: 'center', padding: Spacing.lg, gap: Spacing.lg },
        list: { gap: Spacing.md },
        cardBody: { minHeight: HIT_TARGET, padding: Spacing.lg, gap: Spacing.sm },
        title: { ...Type.sectionTitle, fontWeight: '600', color: colors.accent },
        // The card's own padding is the row's.
        groupHeader: { paddingHorizontal: 0, paddingVertical: 0 },
        planBody: { flexDirection: 'row', gap: Spacing.md },
        planCopy: { flex: 1, gap: Spacing.xxs },
        subject: { fontSize: FontSize.md, fontWeight: '600', color: colors.textPrimary },
        meta: { fontSize: FontSize.sm, color: colors.textSecondary },
        muted: { fontSize: FontSize.xs, color: colors.textMuted },
        note: { fontSize: FontSize.sm, color: colors.textPrimary, marginTop: Spacing.xxs },
        blocks: { gap: Spacing.sm, marginTop: Spacing.xs },
        block: { minHeight: HIT_TARGET, padding: Spacing.sm, borderRadius: Radius.inset, backgroundColor: colors.bgSecondary },
        removeGroup: { alignSelf: 'flex-start', marginLeft: -Spacing.md },
    });
}

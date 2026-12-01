import { useCallback, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import ScreenHeader from '../ScreenHeader';
import { CapacityStep, CoursesStep } from './DetailedPlanSteps';
import { weekdayShortName } from './StudyPlanEditorSheet';
import { useStudyDateRangeFields } from './StudyToolControls';
import { STUDY_PLAN_WIZARD_STEPS, useStudyPlanWizardDraft } from './StudyPlanWizardDraft';
import { ReadErrorBanner } from '../ReadErrorBanner';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Choice';
import { addDaysYmd } from '../../lib/studyPlans';
import { upcomingTusExams } from '../../lib/tusExamDates';
import { Section } from '../ui/Card';
import { Notice, ProgressBar } from '../ui/Feedback';
import { TextField } from '../ui/Fields';
import { READABLE_WIDTH } from '../../lib/centeredInset';
import { useCenteredInset } from '../../hooks/useCenteredInset';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';

const STEPS = STUDY_PLAN_WIZARD_STEPS.length;
const WEEKDAY_LONG_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const WEEKDAY_LONG_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * "Detaylı Plan", in three steps as TUSBuddy builds it: the target exam and dates; the courses in
 * study order with their pass, proficiency and hours; then the weekly capacity, any day's own
 * capacity and the calendar it produces. Creating saves every day's block in one write; the plan
 * is generated again from the controls at that moment, never from a stale preview.
 *
 * Each step is a page of the wizard's own stack (app/study-plan-wizard/), pushed by Next, so the
 * back swipe and Back return to the step before; Cancel leaves the whole wizard.
 */
export default function StudyPlanWizardScreen({ step }: { step: number }) {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    // A wide window keeps the progress, the steps and the buttons in one centred column.
    const inset = useCenteredInset();
    const styles = useMemo(() => createStyles(colors, inset), [colors, inset]);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { draft, update, result, leave, create, showingStep, busy, readFailed, persistFailed, resumeStep, discarded, retryRead, resume, discard } = useStudyPlanWizardDraft();
    const dates = useStudyDateRangeFields({
        fromYmd: draft.startYmd, throughYmd: draft.deadlineYmd,
        startLabel: l('Başlangıç', 'Start'), endLabel: l('Hedef tarihi', 'Target date'),
        onChange: (startYmd, deadlineYmd) => update({ startYmd, deadlineYmd }),
    });
    useFocusEffect(useCallback(() => { showingStep(step); }, [showingStep, step]));
    const nextStep = () => router.push(`/study-plan-wizard/${STUDY_PLAN_WIZARD_STEPS[step + 1]}` as any);
    const problemText = result.ok ? null : {
        range: l('En fazla iki yıllık geçerli bir tarih aralığı seçin.', 'Choose a valid date range of up to two years.'),
        workload: l('Ders süreleri ve günlük kapasite geçerli olmalı; en az bir derse süre ayırın.', 'Course hours and daily capacity must be valid, with time for at least one course.'),
        capacity: l(
            'Seçilen tarihe kadar yeterli çalışma süresi yok. Bitişi uzatın, günlük kapasiteyi artırın veya ders sürelerini azaltın.',
            'There is not enough study time before the target date. Move it later, raise the daily capacity or lower the course hours.',
        ),
    }[result.problem];

    // The coming TUS sessions, one tap from naming the plan after one and ending it the day before.
    const tusExams = upcomingTusExams(addDaysYmd(draft.startYmd, 1));
    const weekdayName = (weekday: number) => (locale === 'tr' ? WEEKDAY_LONG_TR : WEEKDAY_LONG_EN)[weekday] ?? weekdayShortName(weekday, locale);

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']} pointerEvents={busy ? 'none' : 'auto'} accessibilityState={{ busy }}>
            <ScreenHeader title={l('Detaylı Çalışma Planı', 'Detailed Study Plan')} backAccessibilityLabel={l('Vazgeç', 'Cancel')} onBack={leave} />
            {readFailed ? <View style={styles.content}><ReadErrorBanner title={l('Plan taslağı okunamadı.', 'The plan draft could not be read.')} detail={l('Kaydedilmiş taslağınız korunuyor.', 'Your saved draft is preserved.')} retryLabel={l('Tekrar dene', 'Try again')} onRetry={retryRead} /></View> : <>
            <View style={styles.progressRow} accessible accessibilityLabel={l(`Adım ${step + 1} / ${STEPS}`, `Step ${step + 1} of ${STEPS}`)}>
                <ProgressBar value={(step + 1) / STEPS} style={styles.progressTrack} />
                <Text style={styles.progressText}>{`${step + 1} / ${STEPS}`}</Text>
            </View>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                {resumeStep !== null ? <ReadErrorBanner tone="info" title={l(`Kaydedilmiş taslak · Adım ${resumeStep + 1}`, `Saved draft · Step ${resumeStep + 1}`)} retryLabel={l('Devam et', 'Continue')} onRetry={resume} secondaryLabel={l('Yeni plan / Taslağı sil', 'New plan / Discard draft')} onSecondary={discard} /> : null}
                {discarded ? <ReadErrorBanner tone="info" title={l('Önceki taslak geçersiz veya süresi geçmiş.', 'The previous draft is invalid or expired.')} detail={l('Yeni planla devam edebilir veya kayıtlı taslağı silebilirsiniz.', 'Continue with a new plan or delete the stored draft.')} secondaryLabel={l('Taslağı sil', 'Delete draft')} onSecondary={discard} /> : null}
                {persistFailed ? <ReadErrorBanner title={l('Taslak kaydedilemedi.', 'The draft could not be saved.')} detail={l('Son bilgileriniz bu ekranda korunuyor. Çıkışta yeniden kayıt denenecek.', 'Your latest entries remain on this screen. Saving will be retried when leaving.')} /> : null}
                {step === 0 ? (
                    <Section
                        label={l('Hedeflediğiniz TUS', 'Your Target TUS')}
                        footnote={l(
                            'Ders sırasını, tekrarınızı, yeterlilik seviyenizi ve planladığınız süreleri belirleyin. Son adımda takvimi inceleyip kaydedebilirsiniz.',
                            'Set the course order, your pass, proficiency and planned hours. You can review the calendar before saving.',
                        )}
                    >
                        <View style={styles.inputRow}>
                            <TextField
                                value={draft.targetExam}
                                onChangeText={(targetExam) => update({ targetExam })}
                                placeholder={l('Hedef sınav adı (örn. 2027 TUS 1. Dönem)', 'Target exam (e.g. 2027 TUS spring)')}
                                maxLength={60}
                                accessibilityLabel={l('Hedef sınav adı', 'Target exam')}
                            />
                        </View>
                        {tusExams.length > 0 ? (
                            <View style={styles.examChips} accessibilityRole="radiogroup" accessibilityLabel={l('TUS tarihleri', 'TUS dates')}>
                                {tusExams.map((exam) => (
                                    <Chip
                                        key={exam.ymd}
                                        role="radio"
                                        label={exam.name}
                                        selected={draft.targetExam === exam.name && draft.deadlineYmd === addDaysYmd(exam.ymd, -1)}
                                        onPress={() => update({ targetExam: exam.name, deadlineYmd: addDaysYmd(exam.ymd, -1) })}
                                        accessibilityLabel={l(`${exam.name}, sınavdan önceki güne kadar planla`, `${exam.name}, plan until the day before it`)}
                                    />
                                ))}
                            </View>
                        ) : null}
                        {dates.startField}
                        {dates.endField}
                    </Section>
                ) : step === 1 ? (
                    <CoursesStep courses={draft.courses} onChange={(courses) => update({ courses })} />
                ) : (
                    <CapacityStep draft={draft} onChange={update} preview={result.ok ? result.blocks : []} weekdayName={weekdayName} />
                )}
                {step > 0 && problemText ? <Notice tone="danger">{problemText}</Notice> : null}
            </ScrollView>
            <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.md }]}>
                {step > 0 ? <Button label={l('Geri', 'Back')} variant="secondary" onPress={() => router.back()} style={styles.footerButton} /> : null}
                {step < STEPS - 1 ? (
                    <Button label={l('İleri', 'Next')} onPress={nextStep} style={styles.footerButton} />
                ) : (
                    <Button label={l('Oluştur', 'Create')} onPress={create} disabled={!result.ok || busy} busy={busy} style={styles.footerButton} />
                )}
            </View>
            </>}
            {dates.picker}
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme, inset: number) {
    return StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.bgCard },
        progressRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg + inset, paddingVertical: Spacing.sm },
        progressTrack: { flex: 1 },
        examChips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.sm },
        progressText: { fontSize: FontSize.sm, fontWeight: '600', color: colors.textSecondary },
        scroll: { flex: 1, backgroundColor: colors.bgPrimary },
        content: { width: '100%', maxWidth: READABLE_WIDTH, alignSelf: 'center', padding: Spacing.lg, gap: Spacing.lg },
        inputRow: { padding: Spacing.lg },
        footer: {
            flexDirection: 'row',
            gap: Spacing.md,
            paddingHorizontal: Spacing.lg + inset,
            paddingTop: Spacing.md,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            backgroundColor: colors.bgCard,
        },
        footerButton: { flex: 1 },
    });
}

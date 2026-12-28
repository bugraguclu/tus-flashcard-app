import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import DateTimePicker from '@react-native-community/datetimepicker';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { useCrampedText } from '../../hooks/useCrampedText';
import { MAX_STUDY_NOTE_LENGTH, MAX_STUDY_PASS, clampPass } from '../../lib/stopwatch';
import {
    MAX_PLAN_TITLE_LENGTH,
    WEEKDAYS_MONDAY_FIRST,
    formatPlanClock,
    studyPlanProblem,
    type StudyPlanBlock,
    type StudyPlanProblem,
} from '../../lib/studyPlans';
import { Button } from '../ui/Button';
import { Card, Section } from '../ui/Card';
import { Chip } from '../ui/Choice';
import { Notice } from '../ui/Feedback';
import { TextField } from '../ui/Fields';
import { SelectRow, ValueRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import { Stepper } from '../ui/Stepper';
import { Type } from '../ui/tokens';
import { useStudyDateRangeFields } from './StudyToolControls';
import StudyTypeChips, { studyTypeLabel } from './StudyTypeChips';
import { SheetNoDrag, SheetScrollView } from '../SwipeDismissSheet';
import SubjectList from './SubjectList';

interface StudyPlanEditorSheetProps {
    /** The plan to edit, or a new one; null hides the sheet. */
    plan: StudyPlanBlock | null;
    isNew: boolean;
    recentSubjects: string[];
    onClose: () => void;
    onSave: (plan: StudyPlanBlock) => void;
    onDelete: (plan: StudyPlanBlock) => void;
}

const WEEKDAY_SHORT_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const WEEKDAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DURATION_STEP = 15;

export function weekdayShortName(weekday: number, locale: 'tr' | 'en'): string {
    return (locale === 'tr' ? WEEKDAY_SHORT_TR : WEEKDAY_SHORT_EN)[weekday];
}

/**
 * "Sade Plan": one recurring study block — its name, subject and type, the dates it runs between,
 * the weekdays it repeats on, when it starts, how long it lasts and a note. The same sheet edits a
 * single day's block of a detailed plan.
 */
export default function StudyPlanEditorSheet({ plan, isNew, recentSubjects, onClose, onSave, onDelete }: StudyPlanEditorSheetProps) {
    const { l, locale, localeTag } = useI18n();
    const colors = useThemeColors();
    // Seven days share a row; with larger text or on a 320-point window they take two.
    const daysWrap = useCrampedText(350);
    const [step, setStep] = useState<'form' | 'subject'>('form');
    const [draft, setDraft] = useState<StudyPlanBlock | null>(plan);

    // The last draft stays on the sheet after the parent clears `plan`, so it slides away whole.
    useEffect(() => {
        if (!plan) return;
        setDraft(plan);
        setStep('form');
    }, [plan]);

    const dates = useStudyDateRangeFields({
        fromYmd: draft?.fromYmd ?? '', throughYmd: draft?.throughYmd ?? '',
        startLabel: l('Başlangıç', 'From'), endLabel: l('Bitiş', 'Through'),
        onChange: (fromYmd, throughYmd) => setDraft((current) => current ? { ...current, fromYmd, throughYmd } : current),
    });

    if (!draft) return null;

    const update = (patch: Partial<StudyPlanBlock>) => setDraft((current) => (current ? { ...current, ...patch } : current));
    const problem = studyPlanProblem(draft);
    const messages: Record<StudyPlanProblem, string> = {
        title: l(`Plan adı 1–${MAX_PLAN_TITLE_LENGTH} karakter olmalıdır.`, `The plan name must be 1–${MAX_PLAN_TITLE_LENGTH} characters.`),
        subject: l('Bir ders seç.', 'Choose a subject.'),
        range: l('En fazla iki yıllık geçerli bir tarih aralığı seç.', 'Choose a valid date range of up to two years.'),
        weekdays: l('En az bir çalışma günü seç.', 'Choose at least one day.'),
        time: l('Çalışma aynı gün içinde bitmeli ve süresi sıfırdan büyük olmalıdır.', 'The block must end the same day and last more than zero minutes.'),
        noOccurrence: l('Seçilen aralıkta çalışma günün bulunmuyor.', 'None of the chosen days falls in this range.'),
    };
    const startDate = new Date(2000, 0, 1, Math.floor(draft.startMinute / 60), draft.startMinute % 60);
    const hours = Math.floor(draft.durationMinutes / 60);
    const minutes = draft.durationMinutes % 60;

    return (
        <AppSheet
            visible={plan !== null}
            pageKey={dates.visible ? 'dates' : 'form'}
            onClose={dates.visible ? dates.close : onClose}
            title={dates.visible ? l('Tarih aralığı', 'Date range') : step === 'subject' ? l('Ders seç', 'Choose a subject') : isNew ? l('Sade Plan', 'Simple Plan') : l('Çalışma Planı', 'Study Plan')}
            avoidKeyboard
        >
            {dates.visible ? (
                <SheetScrollView>{dates.calendar}</SheetScrollView>
            ) : step === 'subject' ? (
                <>
                    <SubjectList
                        recentSubjects={recentSubjects}
                        onSelect={(subject) => {
                            update({ subject });
                            setStep('form');
                        }}
                    />
                    <View style={styles.footer}>
                        <Button label={l('Forma dön', 'Back to the form')} variant="plain" onPress={() => setStep('form')} />
                    </View>
                </>
            ) : (
                <SheetScrollView
                    style={styles.form}
                    contentContainerStyle={styles.formContent}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <TextField
                        value={draft.title}
                        onChangeText={(title) => update({ title })}
                        placeholder={l('Plan adı', 'Plan name')}
                        maxLength={MAX_PLAN_TITLE_LENGTH}
                        accessibilityLabel={l('Plan adı', 'Plan name')}
                    />
                    <Card>
                        <SelectRow
                            label={l('Ders', 'Subject')}
                            value={draft.subject}
                            onPress={() => setStep('subject')}
                            accessibilityLabel={l(`Ders: ${draft.subject}. Değiştirmek için dokun.`, `Subject: ${draft.subject}. Tap to change.`)}
                        />
                    </Card>

                    <Card padded>
                        <StudyTypeChips value={draft.kind} onChange={(kind) => update({ kind })} />
                    </Card>

                    <Card divided>
                        {draft.kind === 'pass' ? (
                            <ValueRow label={l('Tekrar', 'Pass')}>
                                <Stepper
                                    value={studyTypeLabel(l, 'pass', draft.pass)}
                                    onDecrement={() => update({ pass: clampPass(draft.pass - 1) })}
                                    onIncrement={() => update({ pass: clampPass(draft.pass + 1) })}
                                    decrementLabel={l('Önceki tekrar', 'Previous pass')}
                                    incrementLabel={l('Sonraki tekrar', 'Next pass')}
                                    canDecrement={draft.pass > 1}
                                    canIncrement={draft.pass < MAX_STUDY_PASS}
                                    style={styles.stepper}
                                />
                            </ValueRow>
                        ) : null}
                        {dates.startField}
                        {dates.endField}
                    </Card>

                    <Card padded>
                        <View style={styles.daysHeader}>
                            <Text style={[Type.rowTitle, { color: colors.textPrimary }]}>{l('Çalışma günleri', 'Study days')}</Text>
                            {draft.weekdays.length > 0 ? (
                                <Button
                                    label={l('Temizle', 'Clear')}
                                    variant="plain"
                                    tone="danger"
                                    size="compact"
                                    onPress={() => update({ weekdays: [] })}
                                    accessibilityLabel={l('Seçili çalışma günlerini temizle', 'Clear the chosen study days')}
                                    style={styles.clearDays}
                                />
                            ) : null}
                        </View>
                        <View style={[styles.days, daysWrap && styles.daysWrapped]}>
                            {WEEKDAYS_MONDAY_FIRST.map((weekday) => {
                                const selected = draft.weekdays.includes(weekday);
                                return (
                                    <Chip
                                        key={weekday}
                                        even
                                        style={daysWrap ? styles.dayWrapped : styles.day}
                                        label={weekdayShortName(weekday, locale)}
                                        selected={selected}
                                        onPress={() => update({
                                            weekdays: selected
                                                ? draft.weekdays.filter((day) => day !== weekday)
                                                : [...draft.weekdays, weekday].sort(),
                                        })}
                                    />
                                );
                            })}
                        </View>
                    </Card>

                    <Card divided>
                        <ValueRow label={l('Başlangıç saati', 'Start time')}>
                            <DateTimePicker
                                value={startDate}
                                mode="time"
                                display="compact"
                                locale={localeTag}
                                accentColor={colors.accent}
                                onChange={(_event, value) => { if (value) update({ startMinute: value.getHours() * 60 + value.getMinutes() }); }}
                            />
                        </ValueRow>
                        <ValueRow
                            label={l('Çalışma süresi', 'Duration')}
                            summary={l(`Bitiş: ${formatPlanClock(draft.startMinute + draft.durationMinutes)}`, `Ends: ${formatPlanClock(draft.startMinute + draft.durationMinutes)}`)}
                        >
                            <Stepper
                                value={hours > 0 ? l(`${hours} sa ${minutes} dk`, `${hours} h ${minutes} min`) : l(`${minutes} dk`, `${minutes} min`)}
                                onDecrement={() => update({ durationMinutes: Math.max(DURATION_STEP, Math.min(1440, draft.durationMinutes - DURATION_STEP)) })}
                                onIncrement={() => update({ durationMinutes: Math.max(DURATION_STEP, Math.min(1440, draft.durationMinutes + DURATION_STEP)) })}
                                decrementLabel={l('15 dakika az', '15 minutes less')}
                                incrementLabel={l('15 dakika fazla', '15 minutes more')}
                                canDecrement={draft.durationMinutes > DURATION_STEP}
                                style={styles.stepper}
                            />
                        </ValueRow>
                    </Card>

                    <Section label={l('Çalışma notu', 'Study note')} padded>
                        <SheetNoDrag>
                            <TextField
                                value={draft.note}
                                onChangeText={(note) => update({ note })}
                                placeholder={l('Örn. Kardiyoloji bölümü, 40 soru', 'E.g. cardiology chapter, 40 questions')}
                                maxLength={MAX_STUDY_NOTE_LENGTH}
                                multiline
                                accessibilityLabel={l('Çalışma notu', 'Study note')}
                            />
                        </SheetNoDrag>
                        <Text style={[styles.count, { color: colors.textMuted }]}>{`${draft.note.length} / ${MAX_STUDY_NOTE_LENGTH}`}</Text>
                    </Section>

                    {problem ? <Notice tone="danger">{messages[problem]}</Notice> : null}
                    <View style={styles.footer}>
                        <Button label={l('Kaydet', 'Save')} onPress={() => { if (!problem) onSave(draft); }} disabled={problem !== null} />
                        {!isNew ? (
                            <Button label={l('Planı sil', 'Delete plan')} variant="destructive" onPress={() => onDelete(draft)} />
                        ) : null}
                    </View>
                </SheetScrollView>
            )}
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    form: { flexShrink: 1 },
    formContent: { gap: Spacing.md, paddingBottom: Spacing.xs },
    stepper: { alignSelf: 'center' },
    daysHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 24 },
    // A small red word in the corner, as the plan form's other headings carry no buttons.
    clearDays: { marginVertical: -Spacing.sm, marginRight: -Spacing.sm },
    // The week on one line: "Paz" used to fall to a line of its own on an iPhone.
    days: { flexDirection: 'row', gap: Spacing.xs },
    daysWrapped: { flexWrap: 'wrap' },
    dayWrapped: { flexGrow: 1, flexBasis: '20%' },
    day: { flex: 1 },
    count: { alignSelf: 'flex-end', fontSize: FontSize.sm, fontVariant: ['tabular-nums'] },
    footer: { paddingTop: Spacing.md, paddingBottom: Spacing.xs, gap: Spacing.sm },
});

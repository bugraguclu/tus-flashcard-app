import { StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Spacing } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { examDaysLeft, localYmd, type StopwatchPrefs } from '../../lib/stopwatch';
import { targetExamYmd, upcomingTusExams } from '../../lib/tusExamDates';
import { SheetScrollView } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { Card, Section } from '../ui/Card';
import { ListRow, ValueRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';

interface ExamTargetSheetProps {
    visible: boolean;
    prefs: StopwatchPrefs;
    nowMs: number;
    /** The hour the study day turns, which the days left count from. */
    rolloverHour?: number;
    onChange: (patch: Partial<StopwatchPrefs>) => void;
    onClose: () => void;
}

function dateFromYmd(ymd: string): Date {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12);
}

/**
 * "Hedeflediğin TUS": the exam the timeline counts down to. The coming TUS sessions are listed
 * with the soonest chosen until the learner picks another; any other date can be set below them.
 * "Gizle" leaves only the hourglass on the timeline, as TUSBuddy's chip does.
 */
export default function ExamTargetSheet({ visible, prefs, nowMs, rolloverHour = 0, onChange, onClose }: ExamTargetSheetProps) {
    const { l, localeTag } = useI18n();
    const todayYmd = localYmd(nowMs);
    const exams = upcomingTusExams(todayYmd);
    const target = targetExamYmd(prefs.examDate, todayYmd);
    const ownDate = target !== null && !exams.some((exam) => exam.ymd === target) ? target : null;
    const dateLabel = (ymd: string) => dateFromYmd(ymd).toLocaleDateString(localeTag, { day: 'numeric', month: 'long', year: 'numeric' });
    const daysLabel = (ymd: string) => {
        const days = examDaysLeft(ymd, nowMs, rolloverHour) ?? 0;
        return days === 0 ? l('Sınav bugün', 'Exam day') : l(`${days} gün kaldı`, days === 1 ? '1 day left' : `${days} days left`);
    };

    return (
        <AppSheet visible={visible} onClose={onClose} title={l('Hedeflediğin TUS', 'Your target TUS')}>
            <SheetScrollView style={styles.body} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {exams.length > 0 ? (
                    <Section label={l('TUS tarihleri', 'TUS dates')} footnote={l('ÖSYM sınav takvimine göre.', 'From ÖSYM\'s exam calendar.')}>
                        <Card divided>
                            {exams.map((exam) => (
                                <ListRow
                                    key={exam.ymd}
                                    title={exam.name}
                                    summary={`${dateLabel(exam.ymd)} · ${daysLabel(exam.ymd)}`}
                                    selected={target === exam.ymd}
                                    onPress={() => onChange({ examDate: exam.ymd })}
                                />
                            ))}
                        </Card>
                    </Section>
                ) : null}
                <Card>
                    <ValueRow
                        label={l('Başka bir tarih', 'Another date')}
                        summary={ownDate ? daysLabel(ownDate) : l('Listede olmayan bir sınav için.', 'For an exam not on the list.')}
                    >
                        <DateTimePicker
                            value={ownDate ? dateFromYmd(ownDate) : new Date(nowMs)}
                            mode="date"
                            display="compact"
                            minimumDate={new Date(nowMs)}
                            locale={localeTag}
                            onChange={(_event, value) => value && onChange({ examDate: localYmd(value.getTime()) })}
                        />
                    </ValueRow>
                </Card>
                <View style={styles.actions}>
                    <Button
                        label={l('Gizle', 'Hide')}
                        variant="secondary"
                        onPress={() => {
                            onChange({ examHidden: true });
                            onClose();
                        }}
                        accessibilityLabel={l('Sınava kalan günü gizle', 'Hide the days left to the exam')}
                        accessibilityHint={l('Zaman çizelgesinde yalnızca kum saati kalır; ona dokununca yeniden gösterilir.', 'Only the hourglass stays on the timeline; tap it to show the days again.')}
                    />
                </View>
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    body: { flexShrink: 1 },
    content: { gap: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xs },
    actions: { gap: Spacing.sm },
});

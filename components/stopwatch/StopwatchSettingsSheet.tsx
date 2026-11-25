import { StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Spacing } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import {
    MAX_GOAL_MINUTES,
    MIN_GOAL_MINUTES,
    formatGoalClock,
    localYmd,
    stepDailyGoal,
    type StopwatchPrefs,
} from '../../lib/stopwatch';
import { SheetScrollView } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ValueRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import { Stepper } from '../ui/Stepper';

interface StopwatchSettingsSheetProps {
    visible: boolean;
    prefs: StopwatchPrefs;
    onChange: (patch: Partial<StopwatchPrefs>) => void;
    onClose: () => void;
}

function dateFromYmd(ymd: string): Date {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12);
}

/** The Kronometre's settings: exam date and daily goal. Block lengths are chosen in the start form. */
export default function StopwatchSettingsSheet({ visible, prefs, onChange, onClose }: StopwatchSettingsSheetProps) {
    const { l, localeTag } = useI18n();
    const today = new Date();

    return (
        <AppSheet visible={visible} onClose={onClose} title={l('Kronometre ayarları', 'Stopwatch settings')}>
            <SheetScrollView style={styles.body} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Card divided>
                    <ValueRow
                        label={l('Sınav tarihi', 'Exam date')}
                        summary={prefs.examDate
                            ? l('Kalan gün zaman çizelgesinde gösterilir.', 'The days left appear on the timeline.')
                            : l('Bir tarih seçince kalan gün gösterilir.', 'Pick a date to show the days left.')}
                    >
                        <View style={styles.dateControls}>
                            <DateTimePicker
                                value={prefs.examDate ? dateFromYmd(prefs.examDate) : today}
                                mode="date"
                                display="compact"
                                minimumDate={today}
                                locale={localeTag}
                                onChange={(_event, value) => value && onChange({ examDate: localYmd(value.getTime()) })}
                            />
                            {prefs.examDate ? (
                                <Button
                                    label={l('Kaldır', 'Remove')}
                                    variant="plain"
                                    tone="danger"
                                    size="compact"
                                    onPress={() => onChange({ examDate: null })}
                                    accessibilityLabel={l('Sınav tarihini kaldır', 'Remove the exam date')}
                                />
                            ) : null}
                        </View>
                    </ValueRow>
                    <ValueRow label={l('Günlük hedef', 'Daily goal')} summary={l('Saat:dakika', 'Hours:minutes')}>
                        <Stepper
                            value={formatGoalClock(prefs.dailyGoalMinutes)}
                            onDecrement={() => onChange({ dailyGoalMinutes: stepDailyGoal(prefs.dailyGoalMinutes, -1) })}
                            onIncrement={() => onChange({ dailyGoalMinutes: stepDailyGoal(prefs.dailyGoalMinutes, 1) })}
                            decrementLabel={l('Hedefi yarım saat azalt', 'Lower the goal by half an hour')}
                            incrementLabel={l('Hedefi yarım saat artır', 'Raise the goal by half an hour')}
                            canDecrement={prefs.dailyGoalMinutes > MIN_GOAL_MINUTES}
                            canIncrement={prefs.dailyGoalMinutes < MAX_GOAL_MINUTES}
                        />
                    </ValueRow>

                </Card>
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    body: { flexShrink: 1 },
    content: { gap: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xs },
    dateControls: { alignItems: 'flex-end' },
});

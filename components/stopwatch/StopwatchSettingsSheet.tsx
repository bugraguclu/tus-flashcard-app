import { StyleSheet } from 'react-native';
import { Spacing } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import {
    MAX_GOAL_MINUTES,
    MIN_GOAL_MINUTES,
    formatGoalClock,
    stepDailyGoal,
    type StopwatchPrefs,
} from '../../lib/stopwatch';
import { SheetScrollView } from '../SwipeDismissSheet';
import { Card } from '../ui/Card';
import { SelectRow, ValueRow } from '../ui/Rows';
import { DEFAULT_STUDY_PET, petAnimalName } from '../../lib/pets';
import { AppSheet } from '../ui/Sheet';
import { Stepper } from '../ui/Stepper';

interface StopwatchSettingsSheetProps {
    visible: boolean;
    prefs: StopwatchPrefs;
    onChange: (patch: Partial<StopwatchPrefs>) => void;
    onClose: () => void;
    /** Opens the study pet's picker; the screen opens it once this sheet has gone (`onDismiss`). */
    onOpenPet: () => void;
    onDismiss?: () => void;
}

/**
 * The Kronometre's settings: the daily goal and the study pet. The exam is chosen from the timeline's hourglass chip
 * (`ExamTargetSheet`); block lengths are chosen in the start form.
 */
export default function StopwatchSettingsSheet({ visible, prefs, onChange, onClose, onOpenPet, onDismiss }: StopwatchSettingsSheetProps) {
    const { l } = useI18n();

    return (
        <AppSheet visible={visible} onClose={onClose} onDismiss={onDismiss} title={l('Kronometre ayarları', 'Stopwatch settings')}>
            <SheetScrollView style={styles.body} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Card divided>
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
                    <SelectRow
                        label={l('Çalışma arkadaşı', 'Study buddy')}
                        value={petAnimalName((prefs.pet ?? DEFAULT_STUDY_PET).animal, l)}
                        onPress={onOpenPet}
                        accessibilityHint={l('Hayvanı, görünümünü ve aksesuarını seç.', 'Choose the animal, its look and its accessory.')}
                    />
                </Card>
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    body: { flexShrink: 1 },
    content: { gap: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xs },
});

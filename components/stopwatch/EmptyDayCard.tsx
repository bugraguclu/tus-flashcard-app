import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import SleepingPanda from './SleepingPanda';
import StethoscopeBear from './StethoscopeBear';
import { ClockIcon, MinusIcon } from './StopwatchIcons';
import { timelineStyles } from './timelineStyles';

interface EmptyDayCardProps {
    /**
     * `noStudy`: a day, today or before, with no session ("Hiç çalışmanız yok!", a red minus on
     * the line). `noPlan`: a day, today or after, with nothing planned ("Planlanmış çalışma yok!",
     * a red clock on the line).
     */
    kind: 'noStudy' | 'noPlan';
}

/** A timeline row for a day with nothing in it, as TUSBuddy's stopwatch and calendar draw it. */
export default function EmptyDayCard({ kind }: EmptyDayCardProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const shared = timelineStyles(colors);
    const noStudy = kind === 'noStudy';
    return (
        <View style={shared.row}>
            <View style={shared.gutter}>
                <View style={shared.line} />
                <View style={[shared.nodeSlot, { pointerEvents: 'none' }]}>
                    <View style={shared.node}>
                        {noStudy ? <MinusIcon color={colors.danger} size={18} /> : <ClockIcon color={colors.danger} size={18} />}
                    </View>
                </View>
            </View>
            <View style={shared.column}>
                <View style={[shared.card, styles.card]}>
                    {noStudy ? <StethoscopeBear width={46} /> : <SleepingPanda width={50} snoreColor={colors.info} />}
                    <Text style={[styles.text, { color: colors.textSecondary }]}>
                        {noStudy ? l('Hiç çalışmanız yok!', 'No study this day!') : l('Planlanmış çalışma yok!', 'Nothing planned!')}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { alignItems: 'center' },
    text: { flex: 1, fontSize: FontSize.md },
});

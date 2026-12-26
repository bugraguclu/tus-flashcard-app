import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { Radius } from '../ui/tokens';

const HOUR_MS = 3_600_000;
const CHART_HEIGHT = 112;

/** The hour marks of the chart's axis: 0–12 in steps of 3, or higher steps for a longer day. */
export function weekChartScale(maxMs: number): number[] {
    const top = Math.max(12, Math.ceil(maxMs / HOUR_MS / 3) * 3);
    const step = top / 4;
    return [0, step, step * 2, step * 3, top];
}

interface WeekHoursChartProps {
    /** One entry per weekday column, Monday first. */
    days: { dayNumber: number; studyMs: number }[];
    /** The day the timeline is at; its column is tinted. */
    markedDay: number | null;
}

/**
 * Hours studied on each day of the week, under the weekly calendar's day strip, as TUSBuddy's
 * weekly calendar draws them. The column of the day the timeline is at is tinted.
 */
export default function WeekHoursChart({ days, markedDay }: WeekHoursChartProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const marks = weekChartScale(Math.max(0, ...days.map((day) => day.studyMs)));
    const topHours = marks[marks.length - 1]!;
    const summary = days
        .map((day) => `${Math.round((day.studyMs / HOUR_MS) * 10) / 10}`)
        .join(', ');

    return (
        <View
            style={styles.root}
            accessible
            accessibilityRole="image"
            accessibilityLabel={l(`Günlük çalışma saatleri: ${summary}`, `Hours studied each day: ${summary}`)}
        >
            <View style={[styles.plot, { borderBottomColor: colors.border }]}>
                {marks.slice(1).map((mark) => (
                    <View
                        key={mark}
                        style={[styles.gridLine, { bottom: (mark / topHours) * CHART_HEIGHT, borderTopColor: colors.borderLight }]}
                    />
                ))}
                {/* The hour marks sit over the left edge, so the bars stay under their days, and each hangs
                    from its line: above it, the top one ran into the day totals in larger text. */}
                {marks.slice(1).map((mark) => (
                    <Text key={`label-${mark}`} style={[styles.axisLabel, { top: (1 - mark / topHours) * CHART_HEIGHT + 1, color: colors.textMuted }]}>
                        {l(`${mark} sa`, `${mark}h`)}
                    </Text>
                ))}
                {days.map((day) => {
                    const marked = day.dayNumber === markedDay;
                    return (
                        <View key={day.dayNumber} style={styles.column}>
                            {marked ? <View style={[styles.band, { backgroundColor: colors.accentLight }]} /> : null}
                            <View
                                style={[
                                    styles.bar,
                                    {
                                        height: Math.min(CHART_HEIGHT, (day.studyMs / HOUR_MS / topHours) * CHART_HEIGHT),
                                        backgroundColor: colors.accent,
                                    },
                                ]}
                            />
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { paddingTop: Spacing.md, paddingBottom: Spacing.xs },
    axisLabel: { position: 'absolute', left: 2, fontSize: FontSize.xs, fontVariant: ['tabular-nums'] },
    plot: { height: CHART_HEIGHT, flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
    gridLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth, borderStyle: 'dashed' },
    column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
    band: { position: 'absolute', top: 0, bottom: 0, width: 24, borderRadius: Radius.inset },
    bar: { width: 14, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
});

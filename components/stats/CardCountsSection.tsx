import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useLayoutTextScale } from '../AppText';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { useChartEntrance } from '../../hooks/useChartEntrance';
import type { CardCountStats } from '../../lib/ankiStats';
import { Card } from '../ui/Card';
import { GrowIn } from './ChartEntrance';
import StatsTiles from './StatsTiles';
import { useStatsFormat } from './useStatsFormat';
import { Radius } from '../ui/tokens';

/** Anki's Card Counts: every card in the scope by its current state, as one split bar. */
export default function CardCountsSection({ counts }: { counts: CardCountStats }) {
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const f = useStatsFormat();
    const { l } = f;
    const entrance = useChartEntrance(true);
    // The share column grows with its text, so "%100" stays whole.
    const scale = Math.max(1, useLayoutTextScale());

    const parts = [
        { key: 'mature', label: l('Olgun', 'Mature'), count: counts.mature, color: colors.chartMature },
        { key: 'youngLearn', label: l('Genç + öğrenme', 'Young + learning'), count: counts.youngLearn, color: colors.chartYoung },
        { key: 'unseen', label: l('Yeni', 'New'), count: counts.unseen, color: colors.chartNew },
        { key: 'suspendedBuried', label: l('Askıda + gömülü', 'Suspended + buried'), count: counts.suspendedBuried, color: colors.textMuted },
    ];

    return (
        <Card padded title={l('Kart durumu', 'Card Counts')}>
            <View
                ref={entrance.targetRef}
                style={styles.bar}
                accessible
                accessibilityLabel={parts.map((part) => `${part.label}: ${f.count(part.count)}`).join(', ')}
            >
                <GrowIn entrance={entrance} index={0} count={1} direction="right" style={styles.segments}>
                    {counts.totalCards > 0
                        ? parts.map((part) => part.count > 0 && (
                            <View key={part.key} style={[styles.segment, { flexGrow: part.count, backgroundColor: part.color }]} />
                        ))
                        : <View style={[styles.segment, { flexGrow: 1, backgroundColor: colors.bgInput }]} />}
                </GrowIn>
            </View>
            <View style={styles.legend}>
                {parts.map((part) => (
                    <View key={part.key} style={styles.legendRow} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                        <View style={[styles.swatch, { backgroundColor: part.color }]} />
                        <Text style={styles.legendLabel} numberOfLines={2}>{part.label}</Text>
                        <Text style={styles.legendValue}>{f.count(part.count)}</Text>
                        <Text style={[styles.legendShare, { width: 48 * scale }]}>{f.share(part.count, counts.totalCards)}</Text>
                    </View>
                ))}
            </View>
            <StatsTiles
                tiles={[
                    { key: 'cards', label: l('Toplam kart', 'Total cards'), value: f.count(counts.totalCards) },
                    { key: 'notes', label: l('Toplam not', 'Total notes'), value: f.count(counts.totalNotes) },
                    {
                        key: 'perNote',
                        label: l('Not başına kart', 'Cards per note'),
                        value: counts.totalNotes > 0 ? f.decimal(counts.totalCards / counts.totalNotes, 1) : '—',
                    },
                ]}
            />
        </Card>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        bar: { height: 12, borderRadius: Radius.pill, overflow: 'hidden' },
        segments: { flex: 1, flexDirection: 'row', gap: Spacing.xxs },
        segment: { flexBasis: 0, minWidth: 3, height: '100%' },
        legend: { gap: Spacing.s6 },
        legendRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
        swatch: { width: 10, height: 10, borderRadius: 3 },
        legendLabel: { flex: 1, color: colors.textPrimary, fontSize: FontSize.sm },
        legendValue: { color: colors.textPrimary, fontSize: FontSize.sm, fontWeight: '600' },
        legendShare: { textAlign: 'right', color: colors.textSecondary, fontSize: FontSize.sm },
    });
}

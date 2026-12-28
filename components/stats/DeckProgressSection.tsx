import { Fragment, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useChartEntrance } from '../../hooks/useChartEntrance';
import type { StatsDeckProgress } from '../../lib/screenSnapshots';
import { Card } from '../ui/Card';
import { ChevronRightIcon } from '../ui/icons';
import { GrowIn } from './ChartEntrance';
import { useStatsFormat } from './useStatsFormat';
import { Radius } from '../ui/tokens';

/** Rows below these are off the screen when the list comes into view: they just stand there. */
const GROWING_ROWS = 12;

interface DeckProgressSectionProps {
    title: string;
    decks: readonly StatsDeckProgress[];
    onSelectDeck: (name: string) => void;
}

/**
 * How far each deck one level down has come: a bar split into the same card states as Card
 * Counts, so a deck that is mostly mature looks it. Tapping a deck opens its statistics as a page
 * of their own, so going back returns to this list rather than leaving Statistics.
 */
export default function DeckProgressSection({ title, decks, onSelectDeck }: DeckProgressSectionProps) {
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const f = useStatsFormat();
    const { l } = f;
    const cramped = useCrampedText();
    const entrance = useChartEntrance(decks.length > 0);
    if (decks.length === 0) return null;

    return (
        <Card padded title={title}>
            <View ref={entrance.targetRef}>
            {decks.map((deck, index) => {
                const parts = [
                    { key: 'mature', count: deck.matureCount, color: colors.chartMature },
                    { key: 'young', count: deck.youngCount, color: colors.chartYoung },
                    { key: 'learn', count: deck.learningCount, color: colors.chartLearn },
                    { key: 'new', count: deck.newCount, color: colors.chartNew },
                ].filter((part) => part.count > 0);
                return (
                    <Fragment key={deck.name}>
                        {index > 0 ? <View style={styles.rowDivider} /> : null}
                        <Pressable
                            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                            onPress={() => onSelectDeck(deck.name)}
                            accessibilityRole="button"
                            accessibilityLabel={l(
                                `${deck.displayName}: ${f.count(deck.total)} kart, ${f.percent(deck.pct)} çalışıldı. İstatistiklerini göster`,
                                `${deck.displayName}: ${f.count(deck.total)} cards, ${f.percent(deck.pct)} studied. Show its statistics`,
                            )}
                        >
                            <View style={styles.rowHeader}>
                                <Text style={styles.name} numberOfLines={3}>{deck.displayName}</Text>
                                <Text style={styles.pct} maxFontSizeMultiplier={1.3}>{f.percent(deck.pct)}</Text>
                                <ChevronRightIcon color={colors.textMuted} size={16} />
                            </View>
                            <View style={styles.bar}>
                                <GrowIn
                                    entrance={index < GROWING_ROWS ? entrance : { ...entrance, settled: true }}
                                    index={index}
                                    count={Math.min(decks.length, GROWING_ROWS)}
                                    direction="right"
                                    style={styles.segments}
                                >
                                    {parts.length > 0 ? parts.map((part) => (
                                        <View key={part.key} style={[styles.segment, { flexGrow: part.count, backgroundColor: part.color }]} />
                                    )) : <View style={[styles.segment, { flexGrow: 1, backgroundColor: colors.borderLight }]} />}
                                </GrowIn>
                            </View>
                            <Text style={styles.detail} numberOfLines={cramped ? 2 : 1}>
                                {deck.total === 0
                                    ? l('Boş deste', 'Empty deck')
                                    : l(
                                        `${f.count(deck.total)} kart · Olgun ${f.count(deck.matureCount)} · Genç ${f.count(deck.youngCount)} · Yeni ${f.count(deck.newCount)}`,
                                        `${f.count(deck.total)} cards · Mature ${f.count(deck.matureCount)} · Young ${f.count(deck.youngCount)} · New ${f.count(deck.newCount)}`,
                                    )}
                            </Text>
                        </Pressable>
                    </Fragment>
                );
            })}
            </View>
        </Card>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        // A row reaches a little past the card's text on each side, so a mouse's tint and the
        // keyboard ring leave room round the words instead of touching them; the margin keeps
        // the words where they were. The divider between rows stays at the text's width.
        row: {
            gap: 7,
            paddingVertical: Spacing.md,
            paddingHorizontal: Spacing.sm,
            marginHorizontal: -Spacing.sm,
            borderRadius: Radius.inset,
        },
        rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.borderLight },
        pressed: { opacity: PRESS_OPACITY.plain },
        rowHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
        name: { flex: 1, color: colors.textPrimary, fontSize: FontSize.md, fontWeight: '600' },
        pct: { flexShrink: 0, color: colors.textPrimary, fontSize: FontSize.md, fontWeight: '600' },
        bar: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
        segments: { flex: 1, flexDirection: 'row', gap: Spacing.xxs },
        segment: { flexBasis: 0, minWidth: 2, height: '100%' },
        detail: { color: colors.textSecondary, fontSize: FontSize.sm },
    });
}

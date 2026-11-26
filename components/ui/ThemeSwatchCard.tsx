import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '../AppText';
import PressableScale from '../PressableScale';
import { Spacing, useThemeColors } from '../../constants/theme';
import { pickOnAccent } from '../../lib/themeColorMath';
import type { AnimatedThemePreset } from '../../lib/themePalettes';
import { AnimatedThemeCanvas } from './AnimatedThemeCanvas';
import { CheckIcon } from './icons';
import { HIT_TARGET, Radius, Type } from './tokens';

interface PaletteSwatchCardProps {
    title: string;
    subtitle: string;
    swatches: readonly string[];
    selected: boolean;
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
}

/** A 4-color palette card inspired by Color Hunt's signature swatch strip. */
export function PaletteSwatchCard({
    title,
    subtitle,
    swatches,
    selected,
    onPress,
    style,
}: PaletteSwatchCardProps) {
    const colors = useThemeColors();
    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="radio"
            accessibilityLabel={`${title}, ${subtitle}`}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            style={[
                styles.paletteCard,
                {
                    backgroundColor: selected ? colors.accentLight : colors.bgSecondary,
                    borderColor: selected ? colors.accent : colors.border,
                    borderWidth: selected ? 1.5 : 1,
                },
                style,
            ]}
        >
            <View style={styles.strip}>
                {swatches.map((hex, index) => (
                    <View key={`${hex}-${index}`} style={[styles.stripBand, { backgroundColor: hex }]} />
                ))}
            </View>
            <View style={styles.paletteMeta}>
                <View style={styles.metaText}>
                    <Text style={[Type.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                        {title}
                    </Text>
                    <Text style={[Type.micro, { color: colors.textMuted }]} numberOfLines={1}>
                        {subtitle}
                    </Text>
                </View>
                {selected ? (
                    <View style={[styles.checkDot, { backgroundColor: colors.accent }]}>
                        <CheckIcon color={colors.onAccent} size={16} />
                    </View>
                ) : null}
            </View>
        </PressableScale>
    );
}

interface SolidSwatchCardProps {
    title: string;
    hex: string;
    selected: boolean;
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
}

/** A single-color ("Tek Renk") swatch tile. */
export function SolidSwatchCard({
    title,
    hex,
    selected,
    onPress,
    style,
}: SolidSwatchCardProps) {
    const colors = useThemeColors();
    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="radio"
            accessibilityLabel={title}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            style={[
                styles.solidCard,
                {
                    backgroundColor: selected ? colors.accentLight : colors.bgSecondary,
                    borderColor: selected ? colors.accent : colors.border,
                    borderWidth: selected ? 1.5 : 1,
                },
                style,
            ]}
        >
            <View style={[styles.solidCircle, { backgroundColor: hex }]}>
                {selected ? <CheckIcon color={pickOnAccent(hex)} size={16} /> : null}
            </View>
            <Text style={[Type.rowTitle, styles.solidLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                {title}
            </Text>
        </PressableScale>
    );
}

interface AnimatedThemeCardProps {
    theme: AnimatedThemePreset;
    title: string;
    subtitle: string;
    isDark: boolean;
    selected: boolean;
    onPress: () => void;
    style?: StyleProp<ViewStyle>;
}

/** An animated theme tile showing a live miniature preview of its motion motif. */
export function AnimatedThemeCard({
    theme,
    title,
    subtitle,
    isDark,
    selected,
    onPress,
    style,
}: AnimatedThemeCardProps) {
    const colors = useThemeColors();
    const stageBg = isDark ? (theme.dark.darkBase ?? theme.swatches[0]) : theme.light.surfaceTint;
    return (
        <PressableScale
            onPress={onPress}
            accessibilityRole="radio"
            accessibilityLabel={`${title}, ${subtitle}`}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            style={[
                styles.animatedCard,
                {
                    backgroundColor: selected ? colors.accentLight : colors.bgSecondary,
                    borderColor: selected ? colors.accent : colors.border,
                    borderWidth: selected ? 1.5 : 1,
                },
                style,
            ]}
        >
            <View style={[styles.animatedStage, { backgroundColor: stageBg }]}>
                <AnimatedThemeCanvas theme={theme} isDark={isDark} variant="preview" />
                <View style={styles.stageDots}>
                    {theme.swatches.slice(1).map((hex, index) => (
                        <View
                            key={`${hex}-${index}`}
                            style={[styles.miniDot, { backgroundColor: hex, borderColor: colors.border }]}
                        />
                    ))}
                </View>
                {selected ? (
                    <View style={[styles.stageCheck, { backgroundColor: colors.accent }]}>
                        <CheckIcon color={colors.onAccent} size={16} />
                    </View>
                ) : null}
            </View>
            <View style={styles.animatedMeta}>
                <Text style={[Type.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                    {title}
                </Text>
                <Text style={[Type.micro, { color: colors.textMuted }]} numberOfLines={1}>
                    {subtitle}
                </Text>
            </View>
        </PressableScale>
    );
}

const styles = StyleSheet.create({
    paletteCard: {
        borderRadius: Radius.button,
        overflow: 'hidden',
        minHeight: HIT_TARGET + 40,
    },
    strip: {
        flexDirection: 'row',
        height: 40,
    },
    stripBand: {
        flex: 1,
    },
    paletteMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.sm,
        gap: Spacing.xs,
    },
    metaText: {
        flex: 1,
        gap: Spacing.xxs,
    },
    checkDot: {
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    solidCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        minHeight: HIT_TARGET,
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.button,
    },
    solidCircle: {
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },
    solidLabel: {
        flex: 1,
    },
    animatedCard: {
        borderRadius: Radius.button,
        overflow: 'hidden',
        minHeight: HIT_TARGET + 66,
    },
    animatedStage: {
        height: 68,
        position: 'relative',
        overflow: 'hidden',
        justifyContent: 'flex-end',
        padding: Spacing.xs,
    },
    stageDots: {
        flexDirection: 'row',
        gap: Spacing.xs,
    },
    miniDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        borderWidth: StyleSheet.hairlineWidth,
    },
    stageCheck: {
        position: 'absolute',
        top: Spacing.s6,
        right: Spacing.s6,
        width: 22,
        height: 22,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
    },
    animatedMeta: {
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.sm,
        gap: Spacing.xxs,
    },
});

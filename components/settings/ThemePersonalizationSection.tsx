import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useIsDarkTheme, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { normalizeHex } from '../../lib/themeColorMath';
import {
    ANIMATED_THEMES,
    DEFAULT_CUSTOM_HEX,
    DEFAULT_THEME_PERSONALIZATION,
    describeThemePersonalization,
    filterCuratedPalettes,
    getActiveAnimatedTheme,
    normalizeThemePersonalization,
    SOLID_THEMES,
    type PaletteCategory,
    type ThemePersonalization,
} from '../../lib/themePalettes';
import { AnimatedThemeCanvas } from '../ui/AnimatedThemeCanvas';
import { Button } from '../ui/Button';
import { Chip, SegmentedControl } from '../ui/Choice';
import { Notice } from '../ui/Feedback';
import { GradientColorPicker } from '../ui/GradientColorPicker';
import { AnimatedThemeCard, PaletteSwatchCard, SolidSwatchCard } from '../ui/ThemeSwatchCard';
import { Radius, Type } from '../ui/tokens';

type PickerTab = 'palette' | 'solid' | 'custom' | 'animated';

function tabForPersonalization(p: ThemePersonalization): PickerTab {
    if (p.kind === 'solid' || p.kind === 'custom' || p.kind === 'animated') return p.kind;
    return 'palette';
}

export interface ThemePersonalizationSectionProps {
    value: ThemePersonalization | undefined;
    onChange: (next: ThemePersonalization) => void;
    /** Disables outer ScrollView scrolling while dragging the 2D gradient or side hue bar. */
    onPickerDraggingChange?: (dragging: boolean) => void;
}

/**
 * Theme personalization studio embedded in Settings › General:
 * - 24 curated Color Hunt & community 4-color palettes (+ Default) with category filter chips
 * - Single-color ("Tek Renk") presets
 * - Custom 2D gradient + side vertical hue bar spectrum picker (1-color or 2-color gradient)
 * - 10 animated ambient themes (all Light & Dark mode compatible)
 */
export default function ThemePersonalizationSection({
    value,
    onChange,
    onPickerDraggingChange,
}: ThemePersonalizationSectionProps) {
    const colors = useThemeColors();
    const isDark = useIsDarkTheme();
    const { l } = useI18n();
    const reduceMotion = useReduceMotion();
    const { width: windowWidth } = useWindowDimensions();

    const current = useMemo(() => normalizeThemePersonalization(value), [value]);
    const [activeTab, setActiveTab] = useState<PickerTab>(() => tabForPersonalization(current));
    const [paletteCategory, setPaletteCategory] = useState<PaletteCategory>('all');

    const lastCustomRef = useRef<{ hex: string; secondaryHex?: string } | null>(
        current.kind === 'custom'
            ? { hex: current.customHex ?? DEFAULT_CUSTOM_HEX, secondaryHex: current.customSecondaryHex }
            : null,
    );

    useEffect(() => {
        if (current.kind === 'custom') {
            lastCustomRef.current = {
                hex: current.customHex ?? DEFAULT_CUSTOM_HEX,
                secondaryHex: current.customSecondaryHex,
            };
        }
    }, [current.customHex, current.customSecondaryHex, current.kind]);

    // Follow external resets (e.g. Restore Default Settings) back to the matching tab without
    // interrupting tab browsing while the user is already on the default theme.
    const prevKindRef = useRef(current.kind);
    useEffect(() => {
        const prevKind = prevKindRef.current;
        prevKindRef.current = current.kind;
        if (prevKind === current.kind) return;
        if (current.kind === 'default') {
            lastCustomRef.current = null;
            setActiveTab('palette');
            setPaletteCategory('all');
        } else {
            setActiveTab(tabForPersonalization(current));
        }
    }, [current]);

    const activeAnimated = useMemo(() => getActiveAnimatedTheme(current), [current]);
    const summary = useMemo(() => describeThemePersonalization(current, l), [current, l]);
    const filteredPalettes = useMemo(() => filterCuratedPalettes(paletteCategory), [paletteCategory]);

    const columns = windowWidth >= 680 ? 3 : 2;
    const cardWidthPercent = columns === 3 ? '31.5%' : '48.2%';

    const handleTabChange = useCallback((nextTab: PickerTab) => {
        setActiveTab(nextTab);
        // Switching to Custom immediately activates a custom color so dragging previews live;
        // if no custom color was picked yet, seed from the active theme's accent to avoid a jump.
        if (nextTab === 'custom' && current.kind !== 'custom') {
            const remembered = lastCustomRef.current;
            const seedHex = remembered?.hex ?? normalizeHex(colors.accent) ?? DEFAULT_CUSTOM_HEX;
            onChange({
                kind: 'custom',
                customHex: seedHex,
                ...(remembered?.secondaryHex ? { customSecondaryHex: remembered.secondaryHex } : {}),
            });
        }
    }, [colors.accent, current.kind, onChange]);

    const handleResetDefault = useCallback(() => {
        lastCustomRef.current = null;
        onChange({ ...DEFAULT_THEME_PERSONALIZATION });
        setActiveTab('palette');
        setPaletteCategory('all');
    }, [onChange]);

    const handleSelectPalette = useCallback((paletteId: string) => {
        onChange({ kind: 'palette', paletteId });
    }, [onChange]);

    const handleSelectSolid = useCallback((solidId: string) => {
        onChange({ kind: 'solid', solidId });
    }, [onChange]);

    const handleCustomHexChange = useCallback((hex: string) => {
        onChange({
            kind: 'custom',
            customHex: hex,
            ...(current.customSecondaryHex ? { customSecondaryHex: current.customSecondaryHex } : {}),
        });
    }, [current.customSecondaryHex, onChange]);

    const handleCustomSecondaryHexChange = useCallback((secondaryHex: string | undefined) => {
        const primary = current.customHex ?? normalizeHex(colors.accent) ?? DEFAULT_CUSTOM_HEX;
        onChange(
            secondaryHex
                ? { kind: 'custom', customHex: primary, customSecondaryHex: secondaryHex }
                : { kind: 'custom', customHex: primary },
        );
    }, [colors.accent, current.customHex, onChange]);

    const handleSwapCustomStops = useCallback((nextPrimaryHex: string, nextSecondaryHex: string) => {
        onChange({ kind: 'custom', customHex: nextPrimaryHex, customSecondaryHex: nextSecondaryHex });
    }, [onChange]);

    const handleSelectAnimated = useCallback((animatedId: string) => {
        onChange({ kind: 'animated', animatedId });
    }, [onChange]);

    const defaultSwatches = useMemo(
        () => describeThemePersonalization(DEFAULT_THEME_PERSONALIZATION, l).swatches,
        [l],
    );

    const categoryFilters = useMemo<readonly { value: PaletteCategory; label: string; accessibilityLabel: string }[]>(() => [
        { value: 'all', label: l('Tümü', 'All'), accessibilityLabel: l('Tüm paletler', 'All palettes') },
        { value: 'color-hunt', label: 'Color Hunt', accessibilityLabel: l('Color Hunt paletleri', 'Color Hunt palettes') },
        { value: 'dark', label: l('Gece', 'Dark'), accessibilityLabel: l('Gece ve derin paletler', 'Dark palettes') },
        { value: 'pastel-nature', label: l('Pastel & Doğa', 'Pastel & Nature'), accessibilityLabel: l('Pastel ve doğa paletleri', 'Pastel and nature palettes') },
        { value: 'community', label: l('Topluluk', 'Community'), accessibilityLabel: l('Topluluk paletleri', 'Community palettes') },
    ], [l]);

    return (
        <View style={styles.root}>
            {/* Live preview banner showing active theme, surfaces, accent button, and live motion */}
            <View
                style={[
                    styles.previewBanner,
                    { backgroundColor: colors.bgPrimary, borderColor: colors.border },
                ]}
            >
                {activeAnimated ? (
                    <AnimatedThemeCanvas theme={activeAnimated} isDark={isDark} variant="preview" />
                ) : (
                    <View style={styles.previewSwatchBar}>
                        {summary.swatches.map((hex, index) => (
                            <View key={`${hex}-${index}`} style={[styles.previewSwatchBand, { backgroundColor: hex }]} />
                        ))}
                    </View>
                )}
                <View style={styles.previewContent}>
                    <View style={styles.previewHeader}>
                        <View style={styles.previewTitleGroup}>
                            <Text style={[Type.rowTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                                {summary.title}
                            </Text>
                            <Text style={[Type.micro, { color: colors.textSecondary }]} numberOfLines={1}>
                                {summary.category} · {isDark ? l('Koyu uyumlu', 'Dark ready') : l('Açık uyumlu', 'Light ready')}
                            </Text>
                        </View>
                        {current.kind !== 'default' ? (
                            <Button
                                variant="secondary"
                                size="compact"
                                label={l('Varsayılan', 'Default')}
                                onPress={handleResetDefault}
                                accessibilityLabel={l('Varsayılan temaya dön', 'Reset to default theme')}
                            />
                        ) : null}
                    </View>
                    <View style={[styles.miniMockCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
                        <View style={styles.miniMockLeft}>
                            <View style={[styles.miniBarStrong, { backgroundColor: colors.textPrimary }]} />
                            <View style={[styles.miniBarMuted, { backgroundColor: colors.textMuted }]} />
                        </View>
                        <View style={[styles.miniAccentPill, { backgroundColor: colors.accent }]}>
                            <Text style={[Type.micro, { color: colors.onAccent }]}>
                                {l('Önizleme', 'Preview')}
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Category switcher */}
            <SegmentedControl
                fill
                accessibilityLabel={l('Tema türü', 'Theme style')}
                value={activeTab}
                onChange={handleTabChange}
                options={[
                    { value: 'palette' as PickerTab, label: l('Paletler', 'Palettes') },
                    { value: 'solid' as PickerTab, label: l('Tek Renk', 'Solid') },
                    { value: 'custom' as PickerTab, label: l('Özel', 'Custom') },
                    { value: 'animated' as PickerTab, label: l('Animasyon', 'Animated') },
                ]}
            />

            {/* Tab 1: Curated Color Hunt & Community Palettes */}
            {activeTab === 'palette' ? (
                <View style={styles.tabBody}>
                    <Text style={[Type.caption, { color: colors.textMuted }]}>
                        {l(
                            'Color Hunt ve popüler renk paletlerinden seçilmiş, açık ve koyu moda uyumlu 24 tema.',
                            '24 curated themes from Color Hunt and community palettes, calibrated for Light and Dark mode.',
                        )}
                    </Text>
                    <View style={styles.chipRow} accessibilityRole="radiogroup" accessibilityLabel={l('Palet kategorisi', 'Palette category')}>
                        {categoryFilters.map((filter) => (
                            <Chip
                                key={filter.value}
                                label={filter.label}
                                accessibilityLabel={filter.accessibilityLabel}
                                role="radio"
                                selected={paletteCategory === filter.value}
                                onPress={() => setPaletteCategory(filter.value)}
                            />
                        ))}
                    </View>
                    <View style={styles.grid}>
                        {paletteCategory === 'all' ? (
                            <PaletteSwatchCard
                                title={l('Varsayılan', 'Default')}
                                subtitle="TusAnkiM"
                                swatches={defaultSwatches}
                                selected={current.kind === 'default'}
                                onPress={handleResetDefault}
                                style={{ width: cardWidthPercent }}
                            />
                        ) : null}
                        {filteredPalettes.map((palette) => (
                            <PaletteSwatchCard
                                key={palette.id}
                                title={l(palette.nameTr, palette.nameEn)}
                                subtitle={palette.source}
                                swatches={palette.swatches}
                                selected={current.kind === 'palette' && current.paletteId === palette.id}
                                onPress={() => handleSelectPalette(palette.id)}
                                style={{ width: cardWidthPercent }}
                            />
                        ))}
                    </View>
                </View>
            ) : null}

            {/* Tab 2: Single-Color ("Tek Renk") Themes */}
            {activeTab === 'solid' ? (
                <View style={styles.tabBody}>
                    <Text style={[Type.caption, { color: colors.textMuted }]}>
                        {l(
                            'Sade tek renk vurgular; açık ve koyu temada yüksek kontrastla otomatik dengelenir.',
                            'Clean single-color accents automatically balanced for contrast in Light and Dark themes.',
                        )}
                    </Text>
                    <View style={styles.grid}>
                        {SOLID_THEMES.map((solid) => (
                            <SolidSwatchCard
                                key={solid.id}
                                title={l(solid.nameTr, solid.nameEn)}
                                hex={solid.hex}
                                selected={current.kind === 'solid' && current.solidId === solid.id}
                                onPress={() => handleSelectSolid(solid.id)}
                                style={{ width: cardWidthPercent }}
                            />
                        ))}
                    </View>
                </View>
            ) : null}

            {/* Tab 3: Custom Gradient + Side Hue Picker */}
            {activeTab === 'custom' ? (
                <View style={styles.tabBody}>
                    <Text style={[Type.caption, { color: colors.textMuted }]}>
                        {l(
                            'Tek renk ya da 2 renkli gradyan oluşturun: soldaki alandan tonu, sağdaki renk çubuğundan spektrumu seçin.',
                            'Craft a single color or 2-color gradient: drag the gradient pad for shade and slide the side hue bar for spectrum.',
                        )}
                    </Text>
                    <GradientColorPicker
                        value={current.customHex ?? DEFAULT_CUSTOM_HEX}
                        secondaryValue={current.customSecondaryHex}
                        onChange={handleCustomHexChange}
                        onSecondaryChange={handleCustomSecondaryHexChange}
                        onSwapStops={handleSwapCustomStops}
                        onInteractionChange={onPickerDraggingChange}
                    />
                </View>
            ) : null}

            {/* Tab 4: 10 Animated Themes */}
            {activeTab === 'animated' ? (
                <View style={styles.tabBody}>
                    <Text style={[Type.caption, { color: colors.textMuted }]}>
                        {l(
                            'Açık ve koyu temaya uyumlu 10 sakin animasyonlu atmosfer teması.',
                            '10 calm animated ambient themes adapted for both Light and Dark mode.',
                        )}
                    </Text>
                    {reduceMotion ? (
                        <Notice
                            tone="info"
                            children={l(
                                'Hareketi Azalt açık olduğu için animasyonlu temalar sabit atmosfer görünümünde gösterilir.',
                                'Reduce Motion is enabled, so animated themes display as a calm static atmosphere.',
                            )}
                        />
                    ) : null}
                    <View style={styles.grid}>
                        {ANIMATED_THEMES.map((theme) => (
                            <AnimatedThemeCard
                                key={theme.id}
                                theme={theme}
                                title={l(theme.nameTr, theme.nameEn)}
                                subtitle={l(theme.subtitleTr, theme.subtitleEn)}
                                isDark={isDark}
                                selected={current.kind === 'animated' && current.animatedId === theme.id}
                                onPress={() => handleSelectAnimated(theme.id)}
                                style={{ width: cardWidthPercent }}
                            />
                        ))}
                    </View>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        marginTop: Spacing.md,
        gap: Spacing.md,
    },
    previewBanner: {
        borderRadius: Radius.button,
        borderWidth: 1,
        overflow: 'hidden',
        position: 'relative',
    },
    previewSwatchBar: {
        flexDirection: 'row',
        height: 4,
    },
    previewSwatchBand: {
        flex: 1,
    },
    previewContent: {
        padding: Spacing.md,
        gap: Spacing.sm,
    },
    previewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: Spacing.sm,
    },
    previewTitleGroup: {
        flex: 1,
        gap: Spacing.xxs,
    },
    miniMockCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.inset,
        borderWidth: 1,
        gap: Spacing.md,
    },
    miniMockLeft: {
        flex: 1,
        gap: Spacing.s6,
    },
    miniBarStrong: {
        height: 7,
        width: '72%',
        borderRadius: Radius.pill,
    },
    miniBarMuted: {
        height: 5,
        width: '46%',
        borderRadius: Radius.pill,
    },
    miniAccentPill: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.pill,
    },
    tabBody: {
        gap: Spacing.sm,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.xs,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: Spacing.sm,
    },
});

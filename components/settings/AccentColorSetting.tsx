import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SheetNoDrag } from '../SwipeDismissSheet';
import { Spacing, resolveThemeColors, useIsDarkTheme, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { ACCENT_PRESETS, isCustomAccent, normalizeAccentColor } from '../../lib/accentTheme';
import { AccentSwatches, ColorPicker } from '../ui/ColorPicker';
import { AppSheet } from '../ui/Sheet';

/**
 * Settings › General › Accent colour: nine ready colours and one of the learner's own, which
 * wears a pencil and opens the colour field. No name or colour code is written under the grid. A tap
 * recolours the app at once (Settings previews its draft), so the app itself is the preview. A
 * drag in the colour field recolours it as the finger moves (`onPreview`, `onChange` by default).
 */
export function AccentColorSetting({ value, onChange, onPreview = onChange }: {
    value: string | undefined;
    onChange: (value: string) => void;
    /** The colour under the finger while it drags in the colour field. */
    onPreview?: (value: string) => void;
}) {
    const colors = useThemeColors();
    const isDark = useIsDarkTheme();
    const { l } = useI18n();
    const accent = normalizeAccentColor(value);
    const custom = isCustomAccent(accent);
    // The learner's own colour stays in the grid while they try a preset, for this visit.
    const [ownColor, setOwnColor] = useState<string | null>(custom ? accent : null);
    const [pickerOpen, setPickerOpen] = useState(false);
    // The picker is built the first time it is asked for, then stays mounted so it can animate out.
    const [pickerBuilt, setPickerBuilt] = useState(false);
    const openPicker = () => { setPickerBuilt(true); setPickerOpen(true); };
    if (custom && ownColor !== accent) setOwnColor(accent);

    const mode = isDark ? 'dark' : 'light';
    const swatches = useMemo(() => ACCENT_PRESETS.map((preset) => ({
        value: preset.id,
        color: resolveThemeColors(mode, mode, preset.id).colors.accent,
        label: l(preset.tr, preset.en),
    })), [l, mode]);
    const pressCustom = () => {
        // The learner's own colour wears a pencil: a tap chooses it if a preset is in use, and
        // opens the picker either way.
        if (ownColor && !custom) {
            onChange(ownColor);
            openPicker();
        } else openPicker();
    };

    return (
        <View style={styles.root}>
            <AccentSwatches
                swatches={swatches}
                value={accent}
                onSelect={onChange}
                custom={ownColor ? { color: resolveThemeColors(mode, mode, ownColor).colors.accent, selected: custom } : null}
                customLabel={l('Özel renk', 'Custom colour')}
                onPressCustom={pressCustom}
                customEditable
            />
            {pickerBuilt ? (
            <AppSheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title={l('Özel renk', 'Custom colour')}>
                <SheetNoDrag style={styles.sheetBody}>
                    <ColorPicker
                        value={ownColor ?? colors.accent}
                        onChange={onChange}
                        onPreview={onPreview}
                        accessibilityLabel={l('Özel renk', 'Custom colour')}
                    />
                </SheetNoDrag>
            </AppSheet>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    root: { gap: Spacing.xs },
    sheetBody: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg, gap: Spacing.md },
});

import React from 'react';
import { type Insets, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useThemeColors } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useI18n } from '../../hooks/useI18n';
import { Radius } from './tokens';

interface SheetGrabberProps {
    onPress: () => void;
    /** Spoken for the grabber, e.g. "Önizlemeyi kapat"; "Paneli kapat" by default. */
    accessibilityLabel?: string;
    /** While the sheet has to stay open the grabber leaves, and its place stays so nothing moves. */
    disabled?: boolean;
    /** Reaches into the title under it, where nothing else takes a tap. */
    hitSlop?: Insets;
}

/**
 * The bar at the top of a sheet that is pulled down to close it; a tap closes it too. Drawn as the
 * system draws it (iOS 26, measured on the routed form sheets): 36 × 5 points, 5 points under the
 * top edge, a mid grey at half strength, in a place 22 points tall.
 */
export function SheetGrabber({ onPress, accessibilityLabel, disabled = false, hitSlop }: SheetGrabberProps) {
    const colors = useThemeColors();
    const { l } = useI18n();
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={styles.target}
            onPress={onPress}
            disabled={disabled}
            hitSlop={hitSlop}
            accessibilityElementsHidden={disabled}
            importantForAccessibility={disabled ? 'no-hide-descendants' : 'auto'}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? l('Paneli kapat', 'Close sheet')}
            accessibilityHint={l('Dokun veya aşağı sürükle', 'Tap or swipe down')}
        >
            <View style={[styles.bar, { backgroundColor: colors.textMuted }, disabled && styles.hidden]} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    // Above the title that follows it, so the slop under the bar is the grabber's.
    target: { alignSelf: 'center', width: 88, height: 22, alignItems: 'center', paddingTop: 5, zIndex: 1 },
    bar: { width: 36, height: 5, borderRadius: Radius.pill, opacity: 0.5 },
    hidden: { opacity: 0 },
});

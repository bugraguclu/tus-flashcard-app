import React from 'react';
import { Pressable, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';

interface DismissLayerProps {
    /** Closes the surface; leave it out while a tap outside must not (a form with typed text). */
    onPress?: () => void;
    /** Spoken for the layer, e.g. "Menüyü kapat". */
    accessibilityLabel: string;
    /** Takes the layer out of VoiceOver's order, e.g. while a picker covers the sheet it belongs to. */
    hidden?: boolean;
    /** The dimming, where the surface around the layer does not draw it. */
    style?: StyleProp<ViewStyle>;
}

/**
 * The area around a dialog, sheet, menu or side panel that closes it when pressed. It fills its
 * parent, so it goes first in the surface's layer, under the card. On the web Tab skips it (Escape
 * does its job): `hooks/useWebKeyboardNavigation.ts` knows it by its size.
 */
export function DismissLayer({ onPress, accessibilityLabel, hidden = false, style }: DismissLayerProps) {
    return (
        <Pressable
            style={style ? [StyleSheet.absoluteFill, style] : StyleSheet.absoluteFill}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
            accessibilityElementsHidden={hidden}
        />
    );
}

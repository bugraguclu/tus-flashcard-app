import React, { useRef } from 'react';
import { useOpeningAccessibilityFocus } from '../hooks/useOpeningAccessibilityFocus';
import { Platform, StyleSheet, View } from 'react-native';
import { Text, useLayoutTextScale } from './AppText';
import { FontSize, Spacing, useThemeColors } from '../constants/theme';
import { IconButton } from './ui/Button';
import { BackIcon, CloseIcon } from './ui/icons';
import { Type } from './ui/tokens';

interface ScreenHeaderProps {
    backAccessibilityLabel: string;
    onBack: () => void;
    title: string;
    /** A second line under the title, e.g. the deck the screen is about. */
    subtitle?: string;
    /**
     * `back` (the arrow) for a screen pushed onto the stack; `close` (×) for a full-screen form or
     * workflow presented over another screen; `none` for a native sheet that is pulled down to
     * close, whose title is then centred.
     */
    leading?: 'back' | 'close' | 'none';
    /** Icon buttons or a compact button on the right; without them a spacer keeps the title placed. */
    actions?: React.ReactNode;
    /** An explicitly coloured header: its background, and the arrow and title on it. */
    tint?: { background: string; foreground: string };
}

const SCREEN_BACK_PROPS: object = Platform.OS === 'web' ? { dataSet: { screenBack: 'true' } } : {};

/** The one header of every routed screen and full-screen form. */
export default function ScreenHeader({
    backAccessibilityLabel,
    onBack,
    title,
    subtitle,
    leading = 'back',
    actions,
    tint,
}: ScreenHeaderProps) {
    const colors = useThemeColors();
    const headingRef = useRef<any>(null);
    useOpeningAccessibilityFocus(headingRef);
    // Large text gives a long title a second line instead of cutting it.
    const titleLines = useLayoutTextScale() >= 1.15 ? 2 : 1;
    const foreground = tint?.foreground ?? colors.textPrimary;

    return (
        <View
            style={[
                styles.header,
                // Let the page's live theme continue through its header and safe area.
                { backgroundColor: tint?.background ?? colors.transparent },
            ]}
        >
            {leading === 'none' ? <View style={styles.spacer} /> : (
                // On the web, Escape presses this control (hooks/useWebKeyboardNavigation.ts), as
                // the back swipe does on iPhone: the screen's own checks (unsaved changes) still run.
                <View {...SCREEN_BACK_PROPS}>
                    <IconButton accessibilityLabel={backAccessibilityLabel} onPress={onBack} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                        {leading === 'close'
                            ? <CloseIcon color={tint?.foreground ?? colors.textSecondary} />
                            : <BackIcon color={tint?.foreground ?? colors.accent} />}
                    </IconButton>
                </View>
            )}
            <View style={[styles.titleBlock, leading === 'none' && styles.titleBlockCentred]}>
                <Text ref={headingRef} style={[Type.title, { color: foreground }]} numberOfLines={titleLines} accessibilityRole="header">
                    {title}
                </Text>
                {subtitle ? (
                    <Text style={[styles.subtitle, { color: tint ? foreground : colors.textMuted }]} numberOfLines={1}>
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            {actions ? <View style={styles.actions}>{actions}</View> : <View style={styles.spacer} />}
        </View>
    );
}

interface HeaderIconButtonProps {
    accessibilityLabel: string;
    onPress: () => void;
    children: React.ReactNode;
}

/** A 44-point icon button for the `actions` slot of `ScreenHeader`. */
export function HeaderIconButton({ accessibilityLabel, onPress, children }: HeaderIconButtonProps) {
    return <IconButton accessibilityLabel={accessibilityLabel} onPress={onPress}>{children}</IconButton>;
}

const styles = StyleSheet.create({
    header: {
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.sm,
    },
    titleBlock: { flex: 1, minWidth: 0, paddingVertical: Spacing.xs },
    titleBlockCentred: { alignItems: 'center' },
    subtitle: { fontSize: FontSize.sm },
    spacer: { width: 44 },
    actions: { flexDirection: 'row', alignItems: 'center' },
});

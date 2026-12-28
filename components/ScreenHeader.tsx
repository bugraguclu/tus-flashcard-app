import React, { useRef, useState } from 'react';
import { useOpeningAccessibilityFocus } from '../hooks/useOpeningAccessibilityFocus';
import { Platform, StyleSheet, View } from 'react-native';
import { Text, TextScaleCap, useLayoutTextScale } from './AppText';
import { FontSize, Spacing, useThemeColors } from '../constants/theme';
import { fitCaptionFontSize, longestCaptionWord } from '../lib/captionFit';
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

/** Taps on the back control closer together than this count as one. */
const SECOND_TAP_MS = 500;

/** The one header of every routed screen and full-screen form. */
export default function ScreenHeader(props: ScreenHeaderProps) {
    return <TextScaleCap><HeaderBar {...props} /></TextScaleCap>;
}

function HeaderBar({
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
    // A second tap while the screen is leaving would go back once more: past the screen before it,
    // and on the web out of the app.
    const wentBackAt = useRef(Number.NEGATIVE_INFINITY);
    const goBack = () => {
        const now = Date.now();
        if (Math.abs(now - wentBackAt.current) < SECOND_TAP_MS) return;
        wentBackAt.current = now;
        onBack();
    };
    // A long title takes a second line instead of being cut, and shrinks only as far as its longest
    // word needs to stay whole beside the buttons.
    const [titleWidth, setTitleWidth] = useState(0);
    const titleSize = Math.max(FontSize.md, fitCaptionFontSize(
        longestCaptionWord([title]), titleWidth, Type.title.fontSize, useLayoutTextScale(),
    ));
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
                    <IconButton accessibilityLabel={backAccessibilityLabel} onPress={goBack} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                        {leading === 'close'
                            ? <CloseIcon color={tint?.foreground ?? colors.textSecondary} />
                            : <BackIcon color={tint?.foreground ?? colors.accent} />}
                    </IconButton>
                </View>
            )}
            <View
                style={[styles.titleBlock, leading === 'none' && styles.titleBlockCentred]}
                onLayout={(event) => setTitleWidth(event.nativeEvent.layout.width)}
            >
                <Text ref={headingRef} style={[Type.title, titleSize < Type.title.fontSize && { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.3) }, { color: foreground }]} numberOfLines={3} accessibilityRole="header">
                    {title}
                </Text>
                {subtitle ? (
                    <Text style={[styles.subtitle, { color: tint ? foreground : colors.textMuted }]} numberOfLines={2}>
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

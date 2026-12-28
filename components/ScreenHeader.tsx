import React, { useMemo, useRef, useState } from 'react';
import { useOpeningAccessibilityFocus } from '../hooks/useOpeningAccessibilityFocus';
import { Animated, Platform, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { smallTitleRange } from '../lib/collapsingTitle';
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
    /**
     * A collapsing large title (`useCollapsingTitle().header`): the screen writes its title large
     * with `LargeTitle` at the top of its scroll view, and the header shows its own small title,
     * and a hairline under itself, only once that large title has scrolled under it.
     */
    collapse?: { scrollY: Animated.Value; largeTitleHeight: number };
}

const SCREEN_BACK_PROPS: object = Platform.OS === 'web' ? { dataSet: { screenBack: 'true' } } : {};

/** Taps on the back control closer together than this count as one. */
const SECOND_TAP_MS = 500;

/**
 * A long title takes another line instead of being cut, and shrinks only as far as its longest
 * word needs to stay whole in `width`.
 */
function useFittedTitleSize(title: string, width: number, designed: number): number {
    return Math.max(FontSize.md, fitCaptionFontSize(longestCaptionWord([title]), width, designed, useLayoutTextScale()));
}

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
    collapse,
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
    const [titleWidth, setTitleWidth] = useState(0);
    const titleSize = useFittedTitleSize(title, titleWidth, Type.title.fontSize);
    const foreground = tint?.foreground ?? colors.textPrimary;
    const collapseScrollY = collapse?.scrollY;
    const collapseHeight = collapse?.largeTitleHeight;
    // The small title stays in the tree (VoiceOver still reads it as the screen's heading); only
    // its paint follows the scroll.
    const collapsedOpacity = useMemo(() => (collapseScrollY && collapseHeight
        ? collapseScrollY.interpolate({ inputRange: smallTitleRange(collapseHeight), outputRange: [0, 1], extrapolate: 'clamp' })
        : null), [collapseScrollY, collapseHeight]);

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
            <Animated.View
                style={[styles.titleBlock, leading === 'none' && styles.titleBlockCentred, collapsedOpacity && { opacity: collapsedOpacity }]}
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
            </Animated.View>
            {actions ? <View style={styles.actions}>{actions}</View> : <View style={styles.spacer} />}
            {collapsedOpacity ? (
                <Animated.View
                    pointerEvents="none"
                    style={[styles.hairline, { backgroundColor: colors.border, opacity: collapsedOpacity }]}
                />
            ) : null}
        </View>
    );
}

interface LargeTitleProps {
    title: string;
    /** A line under the title, e.g. the deck the screen is about; the header shows it once collapsed. */
    subtitle?: string;
    /** `useCollapsingTitle().onLargeTitleLayout`. */
    onLayout?: (event: LayoutChangeEvent) => void;
    /** The page's own padding has to be undone or added when its content is not inset by it. */
    style?: React.ComponentProps<typeof View>['style'];
}

/**
 * The large title at the top of a screen's scroll view, which scrolls away under `ScreenHeader`
 * (given `collapse`) as the header's small title takes its place. Screen readers skip it: the
 * header's title is the heading they read.
 */
export function LargeTitle(props: LargeTitleProps) {
    return <TextScaleCap><LargeTitleText {...props} /></TextScaleCap>;
}

function LargeTitleText({ title, subtitle, onLayout, style }: LargeTitleProps) {
    const colors = useThemeColors();
    const [width, setWidth] = useState(0);
    const size = useFittedTitleSize(title, width, Type.largeTitle.fontSize);
    return (
        <View
            onLayout={(event) => {
                setWidth(event.nativeEvent.layout.width);
                onLayout?.(event);
            }}
            style={[styles.largeTitle, style]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
        >
            <Text style={[Type.largeTitle, size < Type.largeTitle.fontSize && { fontSize: size, lineHeight: Math.round(size * 1.25) }, { color: colors.textPrimary }]} numberOfLines={3}>{title}</Text>
            {subtitle ? <Text style={[styles.largeSubtitle, { color: colors.textMuted }]} numberOfLines={1}>{subtitle}</Text> : null}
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
    hairline: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
    // Pulled up into the page's top padding, so it sits right under the header as UIKit's does.
    largeTitle: { marginTop: -Spacing.sm, paddingBottom: Spacing.sm },
    largeSubtitle: { fontSize: FontSize.md, marginTop: 2 },
});

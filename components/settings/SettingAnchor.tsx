import React, { createContext, useCallback, useContext, useMemo, useRef } from 'react';
import { Animated, Platform, StyleSheet, View, type LayoutChangeEvent, type ScrollView, type StyleProp, type ViewStyle } from 'react-native';
import { useThemeColors } from '../../constants/theme';
import { MotionEasing, NATIVE_DRIVER } from '../../constants/motion';
import { Card } from '../ui/Card';
import { SwitchRow } from '../ui/Rows';

/** The tint stays long enough to be seen after the page has slid in, then fades. */
const HIGHLIGHT_HOLD_MS = 1200;
const HIGHLIGHT_FADE_MS = 700;

interface SettingFocus {
    target: string | undefined;
    /** Scrolls the page to the anchor; false once this page has already gone to its target. */
    reveal: (anchor: View) => boolean;
}

const SettingFocusContext = createContext<SettingFocus | null>(null);

/**
 * Lets a page of Settings open on one of its settings. The search (or a link) names the setting by
 * its label; the anchor that carries the label scrolls itself into view, once per visit.
 */
export function SettingFocusProvider({ target, scrollRef, style, children }: {
    target: string | undefined;
    scrollRef: React.RefObject<ScrollView | null>;
    style?: StyleProp<ViewStyle>;
    children: React.ReactNode;
}) {
    const contentRef = useRef<View>(null);
    const revealedRef = useRef<string | undefined>(undefined);
    const reveal = useCallback((anchor: View) => {
        const content = contentRef.current;
        if (!target || !content || revealedRef.current === target) return false;
        revealedRef.current = target;
        anchor.measureLayout(content, (_x, y) => {
            scrollRef.current?.scrollTo({ y: Math.max(0, y), animated: false });
        }, () => undefined);
        return true;
    }, [scrollRef, target]);
    const value = useMemo(() => ({ target, reveal }), [target, reveal]);
    return (
        <SettingFocusContext.Provider value={value}>
            <View ref={contentRef} style={style} collapsable={false}>{children}</View>
        </SettingFocusContext.Provider>
    );
}

/**
 * Marks where a setting is drawn. `names` holds its label and the labels of the settings that only
 * show while this one is on, so a search for one of those still lands beside its switch.
 */
export function SettingAnchor({ names, highlight = true, children }: {
    names: readonly string[];
    /** Tints the row for a moment; a whole card is only scrolled to. */
    highlight?: boolean;
    children: React.ReactNode;
}) {
    const colors = useThemeColors();
    const focus = useContext(SettingFocusContext);
    const ref = useRef<View>(null);
    const tint = useRef(new Animated.Value(0)).current;
    const isTarget = Boolean(focus?.target && names.includes(focus.target));
    const onLayout = useCallback((_event: LayoutChangeEvent) => {
        if (!isTarget || !ref.current || !focus?.reveal(ref.current) || !highlight) return;
        tint.setValue(1);
        Animated.timing(tint, {
            toValue: 0,
            delay: HIGHLIGHT_HOLD_MS,
            duration: HIGHLIGHT_FADE_MS,
            easing: MotionEasing.out,
            useNativeDriver: NATIVE_DRIVER,
            isInteraction: false,
        }).start();
    }, [focus, highlight, isTarget, tint]);
    return (
        <View ref={ref} onLayout={isTarget ? onLayout : undefined} collapsable={Platform.OS === 'web' ? undefined : false}>
            {isTarget && highlight ? (
                <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: 'none', backgroundColor: colors.accentLight, opacity: tint }]} />
            ) : null}
            {children}
        </View>
    );
}

/** A `SwitchRow` of Settings, found by its title. */
export function SettingSwitchRow({ also = [], ...row }: React.ComponentProps<typeof SwitchRow> & { also?: readonly string[] }) {
    return <SettingAnchor names={[row.title, ...also]}><SwitchRow {...row} /></SettingAnchor>;
}

/** A `Card` of Settings, found by its heading. */
export function SettingsCard({ also = [], ...card }: React.ComponentProps<typeof Card> & { title: string; also?: readonly string[] }) {
    return <SettingAnchor names={[card.title, ...also]} highlight={false}><Card {...card} /></SettingAnchor>;
}

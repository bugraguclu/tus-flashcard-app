import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
    Platform,
    StyleSheet,
    TouchableOpacity,
    View,
    type AccessibilityActionEvent,
    type GestureResponderEvent,
    type LayoutChangeEvent,
    type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import {
    deriveAccentTokens,
    hexToHsv,
    hsvToHex,
    mixHex,
    normalizeHex,
    type HsvColor,
} from '../../lib/themeColorMath';
import { SegmentedControl } from './Choice';
import { TextField } from './Fields';
import { HIT_TARGET, Radius, Shadow, Type } from './tokens';

const PAD_HEIGHT = 188;
const HUE_BAR_WIDTH = 34;
const KNOB_SIZE = 22;
const HUE_STEP_DEGREES = 15;
const PAD_STEP = 0.1;

/** Popular Color Hunt & spectrum starting colors for one-tap custom exploration. */
const QUICK_SEEDS: readonly string[] = [
    '#00ADB5',
    '#3F72AF',
    '#705EFF',
    '#E493B3',
    '#F67280',
    '#EA580C',
    '#5D866C',
    '#C8A24A',
];

const WEB_PAD_DRAG_STYLE = Platform.select<ViewStyle>({
    web: { touchAction: 'none', userSelect: 'none', cursor: 'crosshair' } as unknown as ViewStyle,
    default: {},
});

const WEB_HUE_DRAG_STYLE = Platform.select<ViewStyle>({
    web: { touchAction: 'none', userSelect: 'none', cursor: 'ns-resize' } as unknown as ViewStyle,
    default: {},
});

type PickerMode = 'single' | 'gradient';
type ActiveStop = 'primary' | 'secondary';

export interface GradientColorPickerProps {
    /** Current primary `#RRGGBB` hex color. */
    value: string;
    /** Optional secondary `#RRGGBB` hex color for a 2-color custom gradient palette. */
    secondaryValue?: string;
    /** Called whenever the user picks or types a valid primary `#RRGGBB` color. */
    onChange: (hex: string) => void;
    /** Called when the user enables, edits, or clears the secondary gradient color. */
    onSecondaryChange?: (hex: string | undefined) => void;
    /** Atomic update when swapping primary and secondary gradient stops. */
    onSwapStops?: (nextPrimaryHex: string, nextSecondaryHex: string) => void;
    /** Notifies a parent ScrollView while the user drags on the 2D gradient or side hue bar. */
    onInteractionChange?: (interacting: boolean) => void;
}

function clamp01(n: number): number {
    if (!Number.isFinite(n)) return 0;
    return Math.min(1, Math.max(0, n));
}

function deriveHarmoniousSecondary(primaryHex: string): string {
    const hsv = hexToHsv(primaryHex);
    return hsvToHex(
        (hsv.h + 42) % 360,
        Math.max(0.45, hsv.s),
        Math.max(0.55, Math.min(0.94, hsv.v)),
    );
}

function triggerSelectionHaptic() {
    if (Platform.OS === 'web') return;
    try {
        void Haptics.selectionAsync().catch(() => undefined);
    } catch {
        // Haptics unavailable
    }
}

interface WebClientPoint {
    clientX: number;
    clientY: number;
}

function extractWebClientPoint(event: GestureResponderEvent): WebClientPoint | null {
    const native = event.nativeEvent as unknown as {
        clientX?: number;
        clientY?: number;
        pageX?: number;
        pageY?: number;
        changedTouches?: Array<{ clientX?: number; clientY?: number }>;
    };
    const touch = native.changedTouches?.[0];
    if (touch && typeof touch.clientX === 'number' && typeof touch.clientY === 'number') {
        return { clientX: touch.clientX, clientY: touch.clientY };
    }
    if (typeof native.clientX === 'number' && typeof native.clientY === 'number') {
        return { clientX: native.clientX, clientY: native.clientY };
    }
    if (typeof native.pageX === 'number' && typeof native.pageY === 'number' && typeof window !== 'undefined') {
        return { clientX: native.pageX - window.scrollX, clientY: native.pageY - window.scrollY };
    }
    return null;
}

function webBoundingRect(node: View | null): { left: number; top: number; width: number; height: number } | null {
    if (Platform.OS !== 'web' || !node) return null;
    const candidate = node as unknown as { getBoundingClientRect?: () => { left: number; top: number; width: number; height: number } };
    if (typeof candidate.getBoundingClientRect !== 'function') return null;
    const rect = candidate.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? rect : null;
}

/**
 * Interactive 2D Saturation/Brightness gradient pad paired with a vertical side Hue spectrum bar,
 * optional 2-color custom gradient mode, an editable HEX field, quick Color Hunt seed dots,
 * iOS VoiceOver adjustable actions, and a live Light/Dark adaptation preview.
 */
export function GradientColorPicker({
    value,
    secondaryValue,
    onChange,
    onSecondaryChange,
    onSwapStops,
    onInteractionChange,
}: GradientColorPickerProps) {
    const colors = useThemeColors();
    const { l } = useI18n();
    const rawId = useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const primaryHex = normalizeHex(value) ?? '#00ADB5';
    const secondaryHex = normalizeHex(secondaryValue);
    const supportsGradient = typeof onSecondaryChange === 'function';
    const isGradientMode = supportsGradient && Boolean(secondaryHex);

    const [activeStop, setActiveStop] = useState<ActiveStop>('primary');
    const resolvedStop: ActiveStop = isGradientMode ? activeStop : 'primary';
    const activeHexProp = resolvedStop === 'secondary' && secondaryHex ? secondaryHex : primaryHex;

    const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(activeHexProp));
    const [hexInput, setHexInput] = useState(activeHexProp);
    const [hexInvalid, setHexInvalid] = useState(false);

    const [padSize, setPadSize] = useState({ width: 220, height: PAD_HEIGHT });
    const [hueHeight, setHueHeight] = useState(PAD_HEIGHT);

    const hsvRef = useRef(hsv);
    hsvRef.current = hsv;
    const lastEmittedRef = useRef(activeHexProp);
    const lastStopRef = useRef<ActiveStop>(resolvedStop);
    const padRef = useRef<View | null>(null);
    const hueRef = useRef<View | null>(null);
    const padOriginRef = useRef<{ x: number; y: number } | null>(null);
    const hueOriginRef = useRef<{ y: number } | null>(null);

    // Sync external value or active-stop switches without resetting hue while dragging greyscale corners.
    useEffect(() => {
        const stopChanged = lastStopRef.current !== resolvedStop;
        lastStopRef.current = resolvedStop;
        if (!stopChanged && activeHexProp === lastEmittedRef.current) return;
        lastEmittedRef.current = activeHexProp;
        const next = hexToHsv(activeHexProp);
        setHsv((prev) => ({
            h: !stopChanged && (next.s === 0 || next.v === 0) ? prev.h : next.h,
            s: next.s,
            v: next.v,
        }));
        setHexInput(activeHexProp);
        setHexInvalid(false);
    }, [activeHexProp, resolvedStop]);

    const emitHex = useCallback((hex: string) => {
        if (hex === lastEmittedRef.current) return;
        lastEmittedRef.current = hex;
        if (resolvedStop === 'secondary' && onSecondaryChange) {
            onSecondaryChange(hex);
        } else {
            onChange(hex);
        }
    }, [onChange, onSecondaryChange, resolvedStop]);

    const commitHsv = useCallback((next: HsvColor) => {
        hsvRef.current = next;
        setHsv(next);
        const hex = hsvToHex(next.h, next.s, next.v);
        setHexInput(hex);
        setHexInvalid(false);
        emitHex(hex);
    }, [emitHex]);

    const onPadLayout = useCallback((event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) setPadSize({ width, height });
    }, []);

    const onHueLayout = useCallback((event: LayoutChangeEvent) => {
        const { height } = event.nativeEvent.layout;
        if (height > 0) setHueHeight(height);
    }, []);

    const updateFromPadPoint = useCallback((localX: number, localY: number, width = padSize.width, height = padSize.height) => {
        const s = clamp01(localX / Math.max(1, width));
        const v = 1 - clamp01(localY / Math.max(1, height));
        commitHsv({ h: hsvRef.current.h, s, v });
    }, [commitHsv, padSize.height, padSize.width]);

    const onPadGrant = useCallback((event: GestureResponderEvent) => {
        onInteractionChange?.(true);
        const rect = webBoundingRect(padRef.current);
        const webPoint = rect ? extractWebClientPoint(event) : null;
        if (rect && webPoint) {
            updateFromPadPoint(webPoint.clientX - rect.left, webPoint.clientY - rect.top, rect.width, rect.height);
        } else {
            const { pageX, pageY, locationX, locationY } = event.nativeEvent;
            padOriginRef.current = { x: pageX - locationX, y: pageY - locationY };
            updateFromPadPoint(locationX, locationY);
        }
        triggerSelectionHaptic();
    }, [onInteractionChange, updateFromPadPoint]);

    const onPadMove = useCallback((event: GestureResponderEvent) => {
        const rect = webBoundingRect(padRef.current);
        const webPoint = rect ? extractWebClientPoint(event) : null;
        if (rect && webPoint) {
            updateFromPadPoint(webPoint.clientX - rect.left, webPoint.clientY - rect.top, rect.width, rect.height);
            return;
        }
        const origin = padOriginRef.current;
        if (!origin) return;
        const { pageX, pageY } = event.nativeEvent;
        updateFromPadPoint(pageX - origin.x, pageY - origin.y);
    }, [updateFromPadPoint]);

    const onPadRelease = useCallback(() => {
        padOriginRef.current = null;
        onInteractionChange?.(false);
    }, [onInteractionChange]);

    const updateFromHueY = useCallback((localY: number, height = hueHeight) => {
        const ratio = clamp01(localY / Math.max(1, height));
        const h = ratio >= 1 ? 359.5 : ratio * 360;
        commitHsv({ h, s: hsvRef.current.s, v: hsvRef.current.v });
    }, [commitHsv, hueHeight]);

    const onHueGrant = useCallback((event: GestureResponderEvent) => {
        onInteractionChange?.(true);
        const rect = webBoundingRect(hueRef.current);
        const webPoint = rect ? extractWebClientPoint(event) : null;
        if (rect && webPoint) {
            updateFromHueY(webPoint.clientY - rect.top, rect.height);
        } else {
            const { pageY, locationY } = event.nativeEvent;
            hueOriginRef.current = { y: pageY - locationY };
            updateFromHueY(locationY);
        }
        triggerSelectionHaptic();
    }, [onInteractionChange, updateFromHueY]);

    const onHueMove = useCallback((event: GestureResponderEvent) => {
        const rect = webBoundingRect(hueRef.current);
        const webPoint = rect ? extractWebClientPoint(event) : null;
        if (rect && webPoint) {
            updateFromHueY(webPoint.clientY - rect.top, rect.height);
            return;
        }
        const origin = hueOriginRef.current;
        if (!origin) return;
        updateFromHueY(event.nativeEvent.pageY - origin.y);
    }, [updateFromHueY]);

    const onHueRelease = useCallback(() => {
        hueOriginRef.current = null;
        onInteractionChange?.(false);
    }, [onInteractionChange]);

    const handlePadAccessibilityAction = useCallback((event: AccessibilityActionEvent) => {
        const cur = hsvRef.current;
        if (event.nativeEvent.actionName === 'increment') {
            const nextV = clamp01(cur.v + PAD_STEP);
            const nextS = nextV === cur.v ? clamp01(cur.s + PAD_STEP) : cur.s;
            commitHsv({ h: cur.h, s: nextS, v: nextV });
            triggerSelectionHaptic();
        } else if (event.nativeEvent.actionName === 'decrement') {
            const nextV = clamp01(cur.v - PAD_STEP);
            const nextS = nextV === cur.v ? clamp01(cur.s - PAD_STEP) : cur.s;
            commitHsv({ h: cur.h, s: nextS, v: nextV });
            triggerSelectionHaptic();
        }
    }, [commitHsv]);

    const handleHueAccessibilityAction = useCallback((event: AccessibilityActionEvent) => {
        const cur = hsvRef.current;
        if (event.nativeEvent.actionName === 'increment') {
            commitHsv({ h: (cur.h + HUE_STEP_DEGREES) % 360, s: cur.s, v: cur.v });
            triggerSelectionHaptic();
        } else if (event.nativeEvent.actionName === 'decrement') {
            commitHsv({ h: (cur.h - HUE_STEP_DEGREES + 360) % 360, s: cur.s, v: cur.v });
            triggerSelectionHaptic();
        }
    }, [commitHsv]);

    const handleHexTextChange = useCallback((text: string) => {
        const cleaned = text.replace(/[^#0-9a-fA-F]/g, '').slice(0, 7);
        setHexInput(cleaned);
        const valid = normalizeHex(cleaned);
        if (valid) {
            setHexInvalid(false);
            const next = hexToHsv(valid);
            hsvRef.current = next;
            setHsv(next);
            emitHex(valid);
        } else {
            setHexInvalid(cleaned.length > 0);
        }
    }, [emitHex]);

    const handleQuickSeed = useCallback((hex: string) => {
        commitHsv(hexToHsv(hex));
        triggerSelectionHaptic();
    }, [commitHsv]);

    const handleModeChange = useCallback((nextMode: PickerMode) => {
        if (!onSecondaryChange) return;
        if (nextMode === 'gradient') {
            const derived = secondaryHex ?? deriveHarmoniousSecondary(primaryHex);
            onSecondaryChange(derived);
            setActiveStop('secondary');
        } else {
            setActiveStop('primary');
            onSecondaryChange(undefined);
        }
        triggerSelectionHaptic();
    }, [onSecondaryChange, primaryHex, secondaryHex]);

    const handleSwapStops = useCallback(() => {
        if (!secondaryHex || !onSecondaryChange) return;
        const nextPrimary = secondaryHex;
        const nextSecondary = primaryHex;
        if (onSwapStops) {
            onSwapStops(nextPrimary, nextSecondary);
        } else {
            onChange(nextPrimary);
            onSecondaryChange(nextSecondary);
        }
        triggerSelectionHaptic();
    }, [onChange, onSecondaryChange, onSwapStops, primaryHex, secondaryHex]);

    const currentHex = useMemo(() => hsvToHex(hsv.h, hsv.s, hsv.v), [hsv.h, hsv.s, hsv.v]);
    const pureHueHex = useMemo(() => hsvToHex(hsv.h, 1, 1), [hsv.h]);
    const livePrimaryHex = resolvedStop === 'primary' ? currentHex : primaryHex;
    const liveSecondaryHex = isGradientMode
        ? (resolvedStop === 'secondary' ? currentHex : (secondaryHex ?? currentHex))
        : null;

    // Preview how the chosen single color or 2-color gradient adapts for BOTH Light and Dark themes.
    const surfaceSeed = liveSecondaryHex ? mixHex(livePrimaryHex, liveSecondaryHex, 0.5) : livePrimaryHex;
    const borderSeed = liveSecondaryHex ?? livePrimaryHex;
    const lightPreview = useMemo(() => {
        const bg = mixHex('#FFFFFF', surfaceSeed, 0.06);
        const border = mixHex('#DCE1E5', borderSeed, 0.22);
        return { bg, border, ...deriveAccentTokens(livePrimaryHex, bg, false) };
    }, [borderSeed, livePrimaryHex, surfaceSeed]);
    const darkPreview = useMemo(() => {
        const bg = mixHex('#121518', surfaceSeed, 0.14);
        const border = mixHex('#2A3035', borderSeed, 0.28);
        return { bg, border, ...deriveAccentTokens(livePrimaryHex, bg, true) };
    }, [borderSeed, livePrimaryHex, surfaceSeed]);

    const reticleLeft = Math.max(0, Math.min(padSize.width, hsv.s * padSize.width)) - KNOB_SIZE / 2;
    const reticleTop = Math.max(0, Math.min(padSize.height, (1 - hsv.v) * padSize.height)) - KNOB_SIZE / 2;
    const hueThumbTop = Math.max(0, Math.min(hueHeight, (hsv.h / 360) * hueHeight)) - KNOB_SIZE / 2;

    return (
        <View style={styles.root}>
            {/* Single-color vs 2-color custom gradient mode */}
            {supportsGradient ? (
                <SegmentedControl
                    fill
                    accessibilityLabel={l('Özel renk modu', 'Custom color mode')}
                    value={(isGradientMode ? 'gradient' : 'single') as PickerMode}
                    onChange={handleModeChange}
                    options={[
                        { value: 'single' as PickerMode, label: l('Tek Renk', 'Single Color') },
                        { value: 'gradient' as PickerMode, label: l('2 Renkli Gradyan', '2-Color Gradient') },
                    ]}
                />
            ) : null}

            {/* Live 2-color gradient strip + selectable Primary / Secondary stops */}
            {isGradientMode && liveSecondaryHex ? (
                <View style={styles.gradientSection}>
                    <View style={[styles.gradientStripFrame, { borderColor: colors.border }]}>
                        <Svg width="100%" height="100%" viewBox="0 0 100 20" preserveAspectRatio="none">
                            <Defs>
                                <LinearGradient id={`grad-preview-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                                    <Stop offset="0%" stopColor={livePrimaryHex} />
                                    <Stop offset="100%" stopColor={liveSecondaryHex} />
                                </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100" height="20" fill={`url(#grad-preview-${uid})`} />
                        </Svg>
                    </View>
                    <View style={styles.stopRow}>
                        <TouchableOpacity
                            onPress={() => setActiveStop('primary')}
                            accessibilityRole="radio"
                            accessibilityLabel={l(`Ana renk ${livePrimaryHex}`, `Primary color ${livePrimaryHex}`)}
                            accessibilityState={{ checked: resolvedStop === 'primary' }}
                            aria-checked={resolvedStop === 'primary'}
                            style={[
                                styles.stopButton,
                                {
                                    backgroundColor: resolvedStop === 'primary' ? colors.accentLight : colors.bgSecondary,
                                    borderColor: resolvedStop === 'primary' ? colors.accent : colors.border,
                                    borderWidth: resolvedStop === 'primary' ? 1.5 : 1,
                                },
                            ]}
                        >
                            <View style={[styles.stopDot, { backgroundColor: livePrimaryHex, borderColor: colors.border }]} />
                            <View style={styles.stopTextWrap}>
                                <Text style={[Type.micro, { color: colors.textMuted }]} numberOfLines={1}>
                                    {l('Ana renk', 'Primary')}
                                </Text>
                                <Text style={[Type.caption, { color: colors.textPrimary }]} numberOfLines={1}>
                                    {livePrimaryHex}
                                </Text>
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => setActiveStop('secondary')}
                            accessibilityRole="radio"
                            accessibilityLabel={l(`İkincil renk ${liveSecondaryHex}`, `Secondary color ${liveSecondaryHex}`)}
                            accessibilityState={{ checked: resolvedStop === 'secondary' }}
                            aria-checked={resolvedStop === 'secondary'}
                            style={[
                                styles.stopButton,
                                {
                                    backgroundColor: resolvedStop === 'secondary' ? colors.accentLight : colors.bgSecondary,
                                    borderColor: resolvedStop === 'secondary' ? colors.accent : colors.border,
                                    borderWidth: resolvedStop === 'secondary' ? 1.5 : 1,
                                },
                            ]}
                        >
                            <View style={[styles.stopDot, { backgroundColor: liveSecondaryHex, borderColor: colors.border }]} />
                            <View style={styles.stopTextWrap}>
                                <Text style={[Type.micro, { color: colors.textMuted }]} numberOfLines={1}>
                                    {l('İkincil', 'Secondary')}
                                </Text>
                                <Text style={[Type.caption, { color: colors.textPrimary }]} numberOfLines={1}>
                                    {liveSecondaryHex}
                                </Text>
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={handleSwapStops}
                            accessibilityRole="button"
                            accessibilityLabel={l('Ana ve ikincil renkleri değiştir', 'Swap primary and secondary colors')}
                            style={[styles.swapButton, { backgroundColor: colors.bgSecondary, borderColor: colors.border }]}
                        >
                            <Text style={[Type.micro, { color: colors.accent }]} numberOfLines={1}>
                                {l('Değiştir', 'Swap')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ) : null}

            <View style={styles.pickerRow}>
                {/* 2D Saturation × Brightness gradient pad */}
                <View
                    ref={padRef}
                    style={[styles.padFrame, WEB_PAD_DRAG_STYLE, { borderColor: colors.border }]}
                    onLayout={onPadLayout}
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    onResponderGrant={onPadGrant}
                    onResponderMove={onPadMove}
                    onResponderRelease={onPadRelease}
                    onResponderTerminate={onPadRelease}
                    accessible
                    accessibilityRole="adjustable"
                    accessibilityLabel={l('Renk tonu ve parlaklık alanı', 'Color saturation and brightness gradient')}
                    accessibilityHint={l('Parlaklığı artırmak veya azaltmak için yukarı veya aşağı kaydırın', 'Swipe up or down to adjust brightness')}
                    accessibilityValue={{
                        min: 0,
                        max: 100,
                        now: Math.round(hsv.v * 100),
                        text: currentHex,
                    }}
                    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                    onAccessibilityAction={handlePadAccessibilityAction}
                >
                    <View style={[StyleSheet.absoluteFill, styles.noPointer]}>
                        <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                            <Defs>
                                <LinearGradient id={`sat-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                                    <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                                    <Stop offset="100%" stopColor={pureHueHex} stopOpacity="1" />
                                </LinearGradient>
                                <LinearGradient id={`val-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                    <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
                                    <Stop offset="100%" stopColor="#000000" stopOpacity="1" />
                                </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="100" height="100" fill={`url(#sat-${uid})`} />
                            <Rect x="0" y="0" width="100" height="100" fill={`url(#val-${uid})`} />
                        </Svg>
                    </View>
                    <View
                        style={[
                            styles.reticle,
                            styles.noPointer,
                            {
                                left: reticleLeft,
                                top: reticleTop,
                                backgroundColor: currentHex,
                            },
                        ]}
                    />
                </View>

                {/* Vertical side Hue spectrum bar ("yandan seçme") */}
                <View
                    ref={hueRef}
                    style={[styles.hueBarFrame, WEB_HUE_DRAG_STYLE, { borderColor: colors.border }]}
                    onLayout={onHueLayout}
                    onStartShouldSetResponder={() => true}
                    onMoveShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    onResponderGrant={onHueGrant}
                    onResponderMove={onHueMove}
                    onResponderRelease={onHueRelease}
                    onResponderTerminate={onHueRelease}
                    accessible
                    accessibilityRole="adjustable"
                    accessibilityLabel={l('Yan renk spektrumu çubuğu', 'Side hue spectrum slider')}
                    accessibilityHint={l('Ana renk tonunu değiştirmek için yukarı veya aşağı kaydırın', 'Swipe up or down to change hue')}
                    accessibilityValue={{
                        min: 0,
                        max: 360,
                        now: Math.round(hsv.h),
                        text: `${Math.round(hsv.h)}°`,
                    }}
                    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                    onAccessibilityAction={handleHueAccessibilityAction}
                >
                    <View style={[StyleSheet.absoluteFill, styles.noPointer]}>
                        <Svg width="100%" height="100%" viewBox="0 0 20 100" preserveAspectRatio="none">
                            <Defs>
                                <LinearGradient id={`hue-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                    <Stop offset="0%" stopColor="#FF0000" />
                                    <Stop offset="16.67%" stopColor="#FFFF00" />
                                    <Stop offset="33.33%" stopColor="#00FF00" />
                                    <Stop offset="50%" stopColor="#00FFFF" />
                                    <Stop offset="66.67%" stopColor="#0000FF" />
                                    <Stop offset="83.33%" stopColor="#FF00FF" />
                                    <Stop offset="100%" stopColor="#FF0000" />
                                </LinearGradient>
                            </Defs>
                            <Rect x="0" y="0" width="20" height="100" fill={`url(#hue-${uid})`} />
                        </Svg>
                    </View>
                    <View
                        style={[
                            styles.hueThumb,
                            styles.noPointer,
                            {
                                top: hueThumbTop,
                                backgroundColor: pureHueHex,
                            },
                        ]}
                    />
                </View>
            </View>

            {/* Quick Color Hunt starting dots */}
            <View style={styles.seedRow}>
                {QUICK_SEEDS.map((seed) => {
                    const active = currentHex === seed;
                    return (
                        <TouchableOpacity
                            key={seed}
                            onPress={() => handleQuickSeed(seed)}
                            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                            accessibilityRole="radio"
                            accessibilityLabel={seed}
                            accessibilityState={{ checked: active }}
                            aria-checked={active}
                            style={[
                                styles.seedDot,
                                {
                                    backgroundColor: seed,
                                    borderColor: active ? colors.textPrimary : colors.border,
                                    borderWidth: active ? 2.5 : 1,
                                },
                            ]}
                        />
                    );
                })}
            </View>

            {/* Editable HEX input + live swatch */}
            <View style={styles.hexRow}>
                <View style={[styles.swatchBox, { backgroundColor: currentHex, borderColor: colors.border }]} />
                <View style={styles.hexFieldWrap}>
                    <TextField
                        value={hexInput}
                        onChangeText={handleHexTextChange}
                        monospace
                        autoCapitalize="characters"
                        autoCorrect={false}
                        spellCheck={false}
                        maxLength={7}
                        placeholder="#00ADB5"
                        invalid={hexInvalid}
                        accessibilityLabel={
                            resolvedStop === 'secondary'
                                ? l('İkincil renk HEX kodu', 'Secondary color HEX code')
                                : l('Özel renk HEX kodu', 'Custom color HEX code')
                        }
                        error={hexInvalid ? l('Geçerli bir 6 haneli HEX kodu girin (örn. #00ADB5)', 'Enter a valid 6-digit HEX code (e.g. #00ADB5)') : null}
                    />
                </View>
            </View>

            {/* Dual Light & Dark contrast preview */}
            <View style={styles.dualRow}>
                <View style={[styles.modeChip, { backgroundColor: lightPreview.bg, borderColor: lightPreview.border }]}>
                    <View style={[styles.modeBadge, { backgroundColor: lightPreview.accent }]}>
                        <Text style={[Type.micro, { color: lightPreview.onAccent }]}>
                            {l('Açık', 'Light')}
                        </Text>
                    </View>
                    <Text style={[Type.caption, { color: lightPreview.accent }]} numberOfLines={1}>
                        {lightPreview.accent}
                    </Text>
                </View>
                <View style={[styles.modeChip, { backgroundColor: darkPreview.bg, borderColor: darkPreview.border }]}>
                    <View style={[styles.modeBadge, { backgroundColor: darkPreview.accent }]}>
                        <Text style={[Type.micro, { color: darkPreview.onAccent }]}>
                            {l('Koyu', 'Dark')}
                        </Text>
                    </View>
                    <Text style={[Type.caption, { color: darkPreview.accent }]} numberOfLines={1}>
                        {darkPreview.accent}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { gap: Spacing.md },
    gradientSection: { gap: Spacing.sm },
    gradientStripFrame: { height: 22, borderRadius: Radius.pill, borderWidth: 1, overflow: 'hidden' },
    stopRow: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.xs },
    stopButton: {
        flex: 1,
        minHeight: HIT_TARGET,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.inset,
    },
    stopDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1 },
    stopTextWrap: { flex: 1, minWidth: 0 },
    swapButton: {
        minHeight: HIT_TARGET,
        paddingHorizontal: Spacing.sm,
        borderRadius: Radius.inset,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pickerRow: { flexDirection: 'row', gap: Spacing.md, height: PAD_HEIGHT },
    padFrame: {
        flex: 1,
        height: PAD_HEIGHT,
        borderRadius: Radius.button,
        borderWidth: 1,
        overflow: 'hidden',
        position: 'relative',
    },
    hueBarFrame: {
        width: HUE_BAR_WIDTH,
        height: PAD_HEIGHT,
        borderRadius: Radius.button,
        borderWidth: 1,
        overflow: 'hidden',
        position: 'relative',
    },
    noPointer: { pointerEvents: 'none' },
    reticle: {
        position: 'absolute',
        width: KNOB_SIZE,
        height: KNOB_SIZE,
        borderRadius: KNOB_SIZE / 2,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        ...Shadow.floating,
    },
    hueThumb: {
        position: 'absolute',
        left: (HUE_BAR_WIDTH - KNOB_SIZE) / 2 - 1,
        width: KNOB_SIZE,
        height: KNOB_SIZE,
        borderRadius: KNOB_SIZE / 2,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        ...Shadow.floating,
    },
    seedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.xs },
    seedDot: { width: 28, height: 28, borderRadius: 14 },
    hexRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
    swatchBox: { width: HIT_TARGET, height: HIT_TARGET, borderRadius: Radius.button, borderWidth: 1 },
    hexFieldWrap: { flex: 1 },
    dualRow: { flexDirection: 'row', gap: Spacing.sm },
    modeChip: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.s6,
        borderRadius: Radius.inset,
        borderWidth: 1,
    },
    modeBadge: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xxs, borderRadius: Radius.pill },
});

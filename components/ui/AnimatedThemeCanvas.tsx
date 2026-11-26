import React, { useEffect, useId, useRef, useState } from 'react';
import {
    Animated,
    AppState,
    Easing,
    Platform,
    StyleSheet,
    useWindowDimensions,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import type { AnimatedThemePreset } from '../../lib/themePalettes';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface AnimatedThemeCanvasProps {
    theme: AnimatedThemePreset;
    isDark: boolean;
    /**
     * `ambient`: ultra-calm full-app atmosphere rendered with `pointerEvents: 'none'`.
     * `preview`: rich showcase intensity for Settings theme tiles and the live preview banner.
     */
    variant?: 'ambient' | 'preview';
    /** Optionally freezes motion (e.g. offscreen card or explicit static snapshot). */
    paused?: boolean;
    style?: StyleProp<ViewStyle>;
}

/**
 * Renders one of the 10 animated ambient theme effects (`aurora`, `ocean`, `sunset`,
 * `starlight`, `sakura`, `forest`, `ember`, `nebula`, `prism`, `snowfall`).
 *
 * - Calibrated for both Light and Dark modes.
 * - Uses native-driver transforms/opacity so animations stay smooth without blocking UI.
 * - Respects system Reduce Motion by settling on a balanced static composition.
 * - Keeps `pointerEvents: 'none'` in style so touches, clicks, and scrolls pass straight through.
 */
export function AnimatedThemeCanvas({
    theme,
    isDark,
    variant = 'ambient',
    paused = false,
    style,
}: AnimatedThemeCanvasProps) {
    const reduceMotion = useReduceMotion();
    const { height: windowHeight } = useWindowDimensions();
    const [appActive, setAppActive] = useState(() => (AppState?.currentState ?? 'active') === 'active');
    const rawId = useId();
    const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

    const c1 = useRef(new Animated.Value(0)).current;
    const c2 = useRef(new Animated.Value(0)).current;
    const c3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (typeof AppState?.addEventListener !== 'function') return undefined;
        const sub = AppState.addEventListener('change', (nextState) => {
            setAppActive(nextState === 'active');
        });
        return () => sub?.remove?.();
    }, []);

    const shouldAnimate = !reduceMotion && !paused && appActive;
    const isPreview = variant === 'preview';
    const screenH = Math.max(320, windowHeight || 800);
    const [colorA, colorB, colorC] = isDark ? theme.motionDark : theme.motionLight;

    useEffect(() => {
        if (!shouldAnimate) {
            c1.stopAnimation();
            c2.stopAnimation();
            c3.stopAnimation();
            c1.setValue(0.35);
            c2.setValue(0.6);
            c3.setValue(0.25);
            return undefined;
        }

        const makePingPong = (val: Animated.Value, duration: number) => {
            val.setValue(0);
            return Animated.loop(
                Animated.sequence([
                    Animated.timing(val, {
                        toValue: 1,
                        duration,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: USE_NATIVE_DRIVER,
                        isInteraction: false,
                    }),
                    Animated.timing(val, {
                        toValue: 0,
                        duration,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: USE_NATIVE_DRIVER,
                        isInteraction: false,
                    }),
                ]),
            );
        };

        const makeLinearCycle = (val: Animated.Value, duration: number) => {
            val.setValue(0);
            return Animated.loop(
                Animated.timing(val, {
                    toValue: 1,
                    duration,
                    easing: Easing.linear,
                    useNativeDriver: USE_NATIVE_DRIVER,
                    isInteraction: false,
                }),
            );
        };

        const continuous = theme.effect === 'sakura' || theme.effect === 'ember' || theme.effect === 'snowfall';
        const l1 = continuous ? makeLinearCycle(c1, isPreview ? 5200 : 9500) : makePingPong(c1, isPreview ? 3400 : 6200);
        const l2 = continuous ? makeLinearCycle(c2, isPreview ? 6800 : 12400) : makePingPong(c2, isPreview ? 4600 : 8400);
        const l3 = makePingPong(c3, isPreview ? 5800 : 10600);

        l1.start();
        l2.start();
        l3.start();

        return () => {
            l1.stop();
            l2.stop();
            l3.stop();
        };
    }, [c1, c2, c3, isPreview, shouldAnimate, theme.effect]);

    // Subtle veil for ambient mode so flashcards and controls stay crisp; rich for previews.
    const layerOpacity = isPreview ? 1 : isDark ? 0.24 : 0.17;
    const fallStart1 = isPreview ? -18 : -Math.round(screenH * 0.14);
    const fallEnd1 = isPreview ? 56 : Math.round(screenH * 0.78);
    const fallStart2 = isPreview ? -14 : -Math.round(screenH * 0.12);
    const fallEnd2 = isPreview ? 48 : Math.round(screenH * 0.68);
    const riseStart1 = isPreview ? 40 : Math.round(screenH * 0.26);
    const riseEnd1 = isPreview ? -28 : -Math.round(screenH * 0.56);
    const riseStart2 = isPreview ? 46 : Math.round(screenH * 0.32);
    const riseEnd2 = isPreview ? -22 : -Math.round(screenH * 0.48);

    const renderEffect = () => {
        switch (theme.effect) {
            case 'aurora':
                return (
                    <>
                        <Animated.View
                            style={[
                                styles.ribbon,
                                {
                                    top: isPreview ? -24 : -60,
                                    left: '-20%',
                                    width: '140%',
                                    height: isPreview ? '78%' : '42%',
                                    opacity: c1.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.92] }),
                                    transform: [
                                        { translateX: c1.interpolate({ inputRange: [0, 1], outputRange: [-28, 28] }) },
                                        { skewY: '-6deg' },
                                        { scaleY: c2.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.15] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`au1-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0" />
                                        <Stop offset="32%" stopColor={colorA} stopOpacity="0.85" />
                                        <Stop offset="66%" stopColor={colorB} stopOpacity="0.72" />
                                        <Stop offset="100%" stopColor={colorC} stopOpacity="0" />
                                    </LinearGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#au1-${uid})`} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                styles.ribbon,
                                {
                                    top: isPreview ? 10 : 0,
                                    left: '-15%',
                                    width: '130%',
                                    height: isPreview ? '68%' : '36%',
                                    opacity: c2.interpolate({ inputRange: [0, 1], outputRange: [0.75, 0.4] }),
                                    transform: [
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [26, -26] }) },
                                        { skewY: '5deg' },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`au2-${uid}`} x1="100%" y1="0%" x2="0%" y2="100%">
                                        <Stop offset="0%" stopColor={colorC} stopOpacity="0" />
                                        <Stop offset="45%" stopColor={colorC} stopOpacity="0.78" />
                                        <Stop offset="80%" stopColor={colorA} stopOpacity="0.45" />
                                        <Stop offset="100%" stopColor={colorB} stopOpacity="0" />
                                    </LinearGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#au2-${uid})`} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'ocean':
                return (
                    <>
                        <Animated.View
                            style={[
                                styles.waveBand,
                                {
                                    bottom: 0,
                                    height: isPreview ? '68%' : '26%',
                                    transform: [
                                        { translateX: c1.interpolate({ inputRange: [0, 1], outputRange: [-22, 22] }) },
                                        { translateY: c3.interpolate({ inputRange: [0, 1], outputRange: [4, -4] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="120%" height="100%" viewBox="0 0 240 80" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`oc1-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0.72" />
                                        <Stop offset="100%" stopColor={colorB} stopOpacity="0.2" />
                                    </LinearGradient>
                                </Defs>
                                <Path
                                    d="M0 32 Q 40 8, 80 30 T 160 28 T 240 30 L 240 80 L 0 80 Z"
                                    fill={`url(#oc1-${uid})`}
                                />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                styles.waveBand,
                                {
                                    bottom: 0,
                                    height: isPreview ? '52%' : '20%',
                                    transform: [
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [24, -24] }) },
                                        { translateY: c1.interpolate({ inputRange: [0, 1], outputRange: [-3, 3] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="120%" height="100%" viewBox="0 0 240 80" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`oc2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                        <Stop offset="0%" stopColor={colorB} stopOpacity="0.65" />
                                        <Stop offset="100%" stopColor={colorC} stopOpacity="0.45" />
                                    </LinearGradient>
                                </Defs>
                                <Path
                                    d="M0 38 Q 60 14, 120 38 T 240 36 L 240 80 L 0 80 Z"
                                    fill={`url(#oc2-${uid})`}
                                />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'sunset':
                return (
                    <>
                        <Animated.View
                            style={[
                                styles.orbWrap,
                                {
                                    top: isPreview ? '-12%' : '-8%',
                                    right: '-10%',
                                    width: isPreview ? '85%' : '75%',
                                    height: isPreview ? '95%' : '45%',
                                    opacity: c1.interpolate({ inputRange: [0, 1], outputRange: [0.65, 0.95] }),
                                    transform: [
                                        { scale: c1.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.12] }) },
                                        { translateY: c2.interpolate({ inputRange: [0, 1], outputRange: [-6, 10] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100">
                                <Defs>
                                    <RadialGradient id={`su1-${uid}`} cx="55%" cy="45%" r="55%">
                                        <Stop offset="0%" stopColor={colorC} stopOpacity="0.95" />
                                        <Stop offset="48%" stopColor={colorA} stopOpacity="0.68" />
                                        <Stop offset="100%" stopColor={colorB} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#su1-${uid})`} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                styles.orbWrap,
                                {
                                    bottom: '-12%',
                                    left: '-14%',
                                    width: '90%',
                                    height: isPreview ? '75%' : '36%',
                                    opacity: c2.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0.5] }),
                                    transform: [
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [-14, 18] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100">
                                <Defs>
                                    <RadialGradient id={`su2-${uid}`} cx="40%" cy="60%" r="60%">
                                        <Stop offset="0%" stopColor={colorB} stopOpacity="0.82" />
                                        <Stop offset="55%" stopColor={colorA} stopOpacity="0.4" />
                                        <Stop offset="100%" stopColor={colorA} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#su2-${uid})`} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'starlight':
                return (
                    <>
                        <View style={StyleSheet.absoluteFill}>
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <RadialGradient id={`st0-${uid}`} cx="78%" cy="22%" r="68%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity={isDark ? '0.6' : '0.42'} />
                                        <Stop offset="65%" stopColor={colorC} stopOpacity={isDark ? '0.2' : '0.16'} />
                                        <Stop offset="100%" stopColor={colorA} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#st0-${uid})`} />
                            </Svg>
                        </View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                { opacity: c1.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Line x1="18" y1="22" x2="52" y2="36" stroke={colorB} strokeWidth="0.6" strokeOpacity="0.45" />
                                <Line x1="52" y1="36" x2="86" y2="18" stroke={colorB} strokeWidth="0.6" strokeOpacity="0.45" />
                                <Circle cx="18" cy="22" r="1.7" fill={colorB} />
                                <Circle cx="86" cy="18" r="2.1" fill={colorB} />
                                <Circle cx="52" cy="36" r="1.4" fill={colorC} />
                                <Circle cx="104" cy="54" r="1.8" fill={colorB} />
                                <Circle cx="28" cy="78" r="1.6" fill={colorC} />
                                <Path d="M86 11 L87.7 16.3 L93 18 L87.7 19.7 L86 25 L84.3 19.7 L79 18 L84.3 16.3 Z" fill={colorB} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                { opacity: c2.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0.28] }) },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Line x1="36" y1="16" x2="68" y2="48" stroke={colorC} strokeWidth="0.55" strokeOpacity="0.4" />
                                <Line x1="68" y1="48" x2="94" y2="86" stroke={colorC} strokeWidth="0.55" strokeOpacity="0.4" />
                                <Circle cx="36" cy="16" r="1.6" fill={colorC} />
                                <Circle cx="68" cy="48" r="1.9" fill={colorB} />
                                <Circle cx="14" cy="56" r="1.5" fill={colorB} />
                                <Circle cx="94" cy="86" r="1.7" fill={colorC} />
                                <Circle cx="60" cy="96" r="1.4" fill={colorB} />
                                <Path d="M32 41 L33.4 45.6 L38 47 L33.4 48.4 L32 53 L30.6 48.4 L26 47 L30.6 45.6 Z" fill={colorC} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'sakura':
                return (
                    <>
                        <View style={StyleSheet.absoluteFill}>
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`sk0-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                        <Stop offset="0%" stopColor={colorB} stopOpacity="0.45" />
                                        <Stop offset="100%" stopColor={colorA} stopOpacity="0.12" />
                                    </LinearGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#sk0-${uid})`} />
                            </Svg>
                        </View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c1.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.9, 0.9, 0] }),
                                    transform: [
                                        { translateY: c1.interpolate({ inputRange: [0, 1], outputRange: [fallStart1, fallEnd1] }) },
                                        { translateX: c1.interpolate({ inputRange: [0, 1], outputRange: [-14, 26] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Path d="M22 14 C26 8, 32 10, 30 16 C28 20, 20 20, 22 14 Z" fill={colorA} opacity="0.85" />
                                <Path d="M76 10 C80 5, 86 7, 83 13 C81 17, 73 16, 76 10 Z" fill={colorB} opacity="0.9" />
                                <Path d="M50 48 C54 43, 60 45, 57 51 C55 54, 48 53, 50 48 Z" fill={colorC} opacity="0.85" />
                                <Path d="M98 38 C102 33, 108 35, 105 41 C103 44, 96 43, 98 38 Z" fill={colorA} opacity="0.78" />
                                <Path d="M30 84 C34 79, 40 81, 37 87 C35 90, 28 89, 30 84 Z" fill={colorB} opacity="0.8" />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c2.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.85, 0.85, 0] }),
                                    transform: [
                                        { translateY: c2.interpolate({ inputRange: [0, 1], outputRange: [fallStart2, fallEnd2] }) },
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [18, -22] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Path d="M36 26 C40 21, 45 23, 43 28 C41 31, 34 31, 36 26 Z" fill={colorB} opacity="0.85" />
                                <Path d="M88 54 C92 49, 97 51, 95 56 C93 59, 86 59, 88 54 Z" fill={colorC} opacity="0.82" />
                                <Path d="M14 66 C18 61, 23 63, 21 68 C19 71, 12 71, 14 66 Z" fill={colorA} opacity="0.75" />
                                <Path d="M70 92 C74 87, 79 89, 77 94 C75 97, 68 97, 70 92 Z" fill={colorB} opacity="0.75" />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'forest':
                return (
                    <>
                        <View style={StyleSheet.absoluteFill}>
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <RadialGradient id={`fo0-${uid}`} cx="24%" cy="80%" r="65%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0.52" />
                                        <Stop offset="100%" stopColor={colorA} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#fo0-${uid})`} />
                            </Svg>
                        </View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c1.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.4] }),
                                    transform: [
                                        { translateY: c1.interpolate({ inputRange: [0, 1], outputRange: [10, -14] }) },
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [-8, 10] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Circle cx="26" cy="40" r="6" fill={colorC} opacity="0.28" />
                                <Circle cx="26" cy="40" r="2.2" fill={colorC} />
                                <Circle cx="84" cy="28" r="7" fill={colorB} opacity="0.26" />
                                <Circle cx="84" cy="28" r="2.4" fill={colorC} />
                                <Circle cx="62" cy="72" r="6.5" fill={colorC} opacity="0.24" />
                                <Circle cx="62" cy="72" r="2" fill={colorB} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c2.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.9, 0.3, 0.9] }),
                                    transform: [
                                        { translateY: c2.interpolate({ inputRange: [0, 1], outputRange: [-10, 12] }) },
                                        { translateX: c3.interpolate({ inputRange: [0, 1], outputRange: [8, -8] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Circle cx="44" cy="24" r="5.5" fill={colorB} opacity="0.25" />
                                <Circle cx="44" cy="24" r="1.9" fill={colorC} />
                                <Circle cx="96" cy="64" r="6" fill={colorC} opacity="0.24" />
                                <Circle cx="96" cy="64" r="2" fill={colorC} />
                                <Circle cx="22" cy="88" r="5.5" fill={colorB} opacity="0.26" />
                                <Circle cx="22" cy="88" r="1.8" fill={colorB} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'ember':
                return (
                    <>
                        <Animated.View
                            style={[
                                styles.orbWrap,
                                {
                                    bottom: '-10%',
                                    left: '-10%',
                                    width: '120%',
                                    height: isPreview ? '70%' : '32%',
                                    opacity: c3.interpolate({ inputRange: [0, 1], outputRange: [0.65, 0.95] }),
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <RadialGradient id={`em0-${uid}`} cx="50%" cy="95%" r="65%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0.88" />
                                        <Stop offset="55%" stopColor={colorB} stopOpacity="0.4" />
                                        <Stop offset="100%" stopColor={colorC} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#em0-${uid})`} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c1.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.95, 0.85, 0] }),
                                    transform: [
                                        { translateY: c1.interpolate({ inputRange: [0, 1], outputRange: [riseStart1, riseEnd1] }) },
                                        { translateX: c1.interpolate({ inputRange: [0, 1], outputRange: [-8, 14] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Circle cx="24" cy="72" r="2.2" fill={colorB} />
                                <Circle cx="52" cy="86" r="1.8" fill={colorA} />
                                <Circle cx="82" cy="68" r="2.5" fill={colorB} />
                                <Circle cx="102" cy="92" r="1.7" fill={colorC} />
                                <Circle cx="38" cy="108" r="2" fill={colorA} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c2.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.85, 0.8, 0] }),
                                    transform: [
                                        { translateY: c2.interpolate({ inputRange: [0, 1], outputRange: [riseStart2, riseEnd2] }) },
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [12, -12] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Circle cx="36" cy="90" r="2" fill={colorA} />
                                <Circle cx="68" cy="76" r="2.3" fill={colorB} />
                                <Circle cx="94" cy="102" r="1.8" fill={colorA} />
                                <Circle cx="18" cy="104" r="1.6" fill={colorB} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'nebula':
                return (
                    <>
                        <Animated.View
                            style={[
                                styles.orbWrap,
                                {
                                    top: '-15%',
                                    left: '-18%',
                                    width: '92%',
                                    height: isPreview ? '92%' : '46%',
                                    transform: [
                                        { translateX: c1.interpolate({ inputRange: [0, 1], outputRange: [-18, 22] }) },
                                        { translateY: c2.interpolate({ inputRange: [0, 1], outputRange: [-10, 14] }) },
                                        { scale: c3.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100">
                                <Defs>
                                    <RadialGradient id={`nb1-${uid}`} cx="50%" cy="50%" r="50%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0.9" />
                                        <Stop offset="55%" stopColor={colorB} stopOpacity="0.45" />
                                        <Stop offset="100%" stopColor={colorA} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#nb1-${uid})`} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                styles.orbWrap,
                                {
                                    bottom: '-18%',
                                    right: '-16%',
                                    width: '90%',
                                    height: isPreview ? '86%' : '42%',
                                    transform: [
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [20, -20] }) },
                                        { translateY: c1.interpolate({ inputRange: [0, 1], outputRange: [12, -12] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100">
                                <Defs>
                                    <RadialGradient id={`nb2-${uid}`} cx="50%" cy="50%" r="50%">
                                        <Stop offset="0%" stopColor={colorC} stopOpacity="0.85" />
                                        <Stop offset="58%" stopColor={colorB} stopOpacity="0.38" />
                                        <Stop offset="100%" stopColor={colorC} stopOpacity="0" />
                                    </RadialGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#nb2-${uid})`} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'prism':
                return (
                    <>
                        <Animated.View
                            style={[
                                styles.ribbon,
                                {
                                    top: '-25%',
                                    left: '-30%',
                                    width: '160%',
                                    height: '150%',
                                    opacity: c1.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 0.85, 0.45] }),
                                    transform: [
                                        { translateX: c1.interpolate({ inputRange: [0, 1], outputRange: [-36, 36] }) },
                                        { rotate: '-22deg' },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`pr1-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0" />
                                        <Stop offset="30%" stopColor={colorA} stopOpacity="0.55" />
                                        <Stop offset="50%" stopColor={colorB} stopOpacity="0.75" />
                                        <Stop offset="70%" stopColor={colorC} stopOpacity="0.55" />
                                        <Stop offset="100%" stopColor={colorC} stopOpacity="0" />
                                    </LinearGradient>
                                </Defs>
                                <Rect x="22" y="0" width="56" height="100" fill={`url(#pr1-${uid})`} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                styles.ribbon,
                                {
                                    top: '-20%',
                                    left: '-20%',
                                    width: '140%',
                                    height: '140%',
                                    opacity: c2.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.7, 0.3, 0.7] }),
                                    transform: [
                                        { translateX: c2.interpolate({ inputRange: [0, 1], outputRange: [28, -28] }) },
                                        { rotate: '18deg' },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`pr2-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                                        <Stop offset="0%" stopColor={colorB} stopOpacity="0" />
                                        <Stop offset="50%" stopColor={colorC} stopOpacity="0.55" />
                                        <Stop offset="100%" stopColor={colorA} stopOpacity="0" />
                                    </LinearGradient>
                                </Defs>
                                <Rect x="32" y="0" width="36" height="100" fill={`url(#pr2-${uid})`} />
                            </Svg>
                        </Animated.View>
                    </>
                );

            case 'snowfall':
                return (
                    <>
                        <View style={StyleSheet.absoluteFill}>
                            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                                <Defs>
                                    <LinearGradient id={`sn0-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                        <Stop offset="0%" stopColor={colorA} stopOpacity="0.4" />
                                        <Stop offset="100%" stopColor={colorC} stopOpacity="0.08" />
                                    </LinearGradient>
                                </Defs>
                                <Rect x="0" y="0" width="100" height="100" fill={`url(#sn0-${uid})`} />
                            </Svg>
                        </View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c1.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 0.95, 0.9, 0] }),
                                    transform: [
                                        { translateY: c1.interpolate({ inputRange: [0, 1], outputRange: [fallStart1, fallEnd1] }) },
                                        { translateX: c3.interpolate({ inputRange: [0, 1], outputRange: [-12, 12] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Path d="M20 14 L21.2 17.8 L25 19 L21.2 20.2 L20 24 L18.8 20.2 L15 19 L18.8 17.8 Z" fill={colorA} />
                                <Circle cx="58" cy="14" r="2" fill={colorB} />
                                <Path d="M94 22 L95.3 25.7 L99 27 L95.3 28.3 L94 32 L92.7 28.3 L89 27 L92.7 25.7 Z" fill={colorC} />
                                <Circle cx="40" cy="52" r="1.8" fill={colorB} />
                                <Circle cx="78" cy="60" r="2.2" fill={colorC} />
                                <Circle cx="18" cy="84" r="1.7" fill={colorB} />
                            </Svg>
                        </Animated.View>
                        <Animated.View
                            style={[
                                StyleSheet.absoluteFill,
                                {
                                    opacity: c2.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.85, 0.8, 0] }),
                                    transform: [
                                        { translateY: c2.interpolate({ inputRange: [0, 1], outputRange: [fallStart2, fallEnd2] }) },
                                        { translateX: c3.interpolate({ inputRange: [0, 1], outputRange: [10, -10] }) },
                                    ],
                                },
                            ]}
                        >
                            <Svg width="100%" height="100%" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice">
                                <Circle cx="34" cy="24" r="1.9" fill={colorB} />
                                <Path d="M72 18 L73.1 21.1 L76 22 L73.1 22.9 L72 26 L70.9 22.9 L68 22 L70.9 21.1 Z" fill={colorA} />
                                <Circle cx="106" cy="48" r="1.9" fill={colorC} />
                                <Circle cx="52" cy="74" r="2.2" fill={colorB} />
                                <Path d="M88 80 L89.1 83.1 L92 84 L89.1 84.9 L88 88 L86.9 84.9 L84 84 L86.9 83.1 Z" fill={colorC} />
                            </Svg>
                        </Animated.View>
                    </>
                );
        }
    };

    return (
        <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            style={[StyleSheet.absoluteFill, styles.container, { opacity: layerOpacity }, style]}
        >
            {renderEffect()}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        // Kept in stylesheet so react-native-web applies pointer-events: none too.
        pointerEvents: 'none',
    },
    ribbon: {
        position: 'absolute',
    },
    waveBand: {
        position: 'absolute',
        left: '-10%',
        width: '120%',
    },
    orbWrap: {
        position: 'absolute',
    },
});

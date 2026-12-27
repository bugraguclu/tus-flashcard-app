import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { MotionDuration, NATIVE_DRIVER } from '../../constants/motion';
import { easedWindow, MotionCurve } from '../../lib/motion';
import { WAIT_INDICATOR_DELAY_MS } from '../../lib/responseTime';

const TOTAL_MS = WAIT_INDICATOR_DELAY_MS + MotionDuration.fade;

interface WaitFadeProps extends Omit<ViewProps, 'style'> {
    /** `in` for the indicator, `out` for the label it takes the place of. */
    direction?: 'in' | 'out';
    style?: StyleProp<ViewStyle>;
}

/**
 * Fades an indicator in, or what it replaces out, once a wait has lasted `WAIT_INDICATOR_DELAY_MS`.
 *
 * What is waited for often keeps JavaScript busy (a synchronous read) for exactly as long as the
 * indicator is needed, so a JavaScript timer would fire only once the wait is over. The delay and
 * the fade are therefore one animation that runs without JavaScript: the native driver on the
 * iPhone, a CSS animation in the browser.
 */
export const WaitFade = Platform.OS === 'web' ? WebWaitFade : NativeWaitFade;

function NativeWaitFade({ direction = 'in', style, ...rest }: WaitFadeProps) {
    const clock = useRef(new Animated.Value(0)).current;
    const opacity = useMemo(() => {
        const { inputRange, outputRange } = easedWindow(WAIT_INDICATOR_DELAY_MS / TOTAL_MS, 1);
        return clock.interpolate({
            inputRange,
            outputRange: direction === 'in' ? outputRange : outputRange.map((value) => 1 - value),
            extrapolate: 'clamp',
        });
    }, [clock, direction]);
    // In the commit itself: the work may block the thread in the very next task.
    useLayoutEffect(() => {
        const animation = Animated.timing(clock, {
            toValue: 1,
            duration: TOTAL_MS,
            easing: Easing.linear,
            useNativeDriver: NATIVE_DRIVER,
            isInteraction: false,
        });
        animation.start();
        return () => animation.stop();
    }, [clock]);
    return <Animated.View {...rest} style={[style, { opacity }]} />;
}

function WebWaitFade({ direction = 'in', style, ...rest }: WaitFadeProps) {
    return <View {...rest} style={[style, direction === 'in' ? webStyles.in : webStyles.out]} />;
}

const webFade = (from: number, to: number) => ({
    animationKeyframes: [{ from: { opacity: from }, to: { opacity: to } }],
    animationDuration: `${MotionDuration.fade}ms`,
    animationDelay: `${WAIT_INDICATOR_DELAY_MS}ms`,
    animationTimingFunction: `cubic-bezier(${MotionCurve.easeOut.join(',')})`,
    animationFillMode: 'both',
}) as unknown as ViewStyle;

// Only react-native-web knows these keys; on the iPhone the sheet stays empty.
const webStyles = StyleSheet.create(Platform.OS === 'web'
    ? { in: webFade(0, 1), out: webFade(1, 0) }
    : { in: {}, out: {} });

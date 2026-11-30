import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { exitDuration, MotionDuration, MotionEasing, NATIVE_DRIVER } from '../../constants/motion';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useAccount } from '../../contexts/AccountContext';
import { useI18n } from '../../hooks/useI18n';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { signedOutNoticeText, SIGNED_OUT_NOTICE_DELAY_MS, SIGNED_OUT_NOTICE_VISIBLE_MS } from '../../lib/signedOutNotice';
import { Radius, Shadow, Type } from '../ui/tokens';

/** Once per app launch; a module flag so a remounted navigator does not show it again. */
let shownThisLaunch = false;

const TRAVEL = 24;

/**
 * Tells a learner who uses the app without an account what that means for their progress. It
 * drops in under the status bar once per launch and leaves on its own; touches pass through it.
 * A build without accounts (status 'disabled') never shows it, and it never blocks study.
 */
export default function SignedOutNotice() {
    const { status } = useAccount();
    const { l } = useI18n();
    const colors = useThemeColors();
    const insets = useSafeAreaInsets();
    const reduceMotion = useReduceMotion();
    const [mounted, setMounted] = useState(false);
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (status !== 'signedOut' || shownThisLaunch) return;
        let leave: ReturnType<typeof setTimeout> | undefined;
        const enter = setTimeout(() => {
            shownThisLaunch = true;
            setMounted(true);
            Animated.timing(progress, {
                toValue: 1, duration: MotionDuration.fade, easing: MotionEasing.out, useNativeDriver: NATIVE_DRIVER,
            }).start();
            leave = setTimeout(() => {
                Animated.timing(progress, {
                    toValue: 0, duration: exitDuration(MotionDuration.fade), easing: MotionEasing.out, useNativeDriver: NATIVE_DRIVER,
                }).start(() => setMounted(false));
            }, SIGNED_OUT_NOTICE_VISIBLE_MS);
        }, SIGNED_OUT_NOTICE_DELAY_MS);
        return () => {
            clearTimeout(enter);
            if (leave) clearTimeout(leave);
        };
    }, [status, progress]);

    // Signing in while it is up takes it away at once.
    if (!mounted || status !== 'signedOut') return null;

    const message = signedOutNoticeText(Platform.OS, l);
    return (
        <View pointerEvents="none" style={[styles.host, { top: insets.top + Spacing.sm }]}>
            <Animated.View
                style={{
                    opacity: progress,
                    transform: reduceMotion
                        ? []
                        : [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-TRAVEL, 0] }) }],
                }}
            >
                <View
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite"
                    style={[styles.card, Shadow.floating, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
                >
                    <Text style={[Type.bodyStrong, styles.text, { color: colors.textPrimary }]}>{message}</Text>
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    host: {
        position: 'absolute',
        left: Spacing.md,
        right: Spacing.md,
        alignItems: 'center',
    },
    card: {
        maxWidth: 420,
        paddingVertical: Spacing.sm + 4,
        paddingHorizontal: Spacing.md,
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: Radius.button,
    },
    text: { textAlign: 'center' },
});

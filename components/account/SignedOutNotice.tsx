import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { exitDuration, MotionDuration, MotionEasing, NATIVE_DRIVER } from '../../constants/motion';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useAccount } from '../../contexts/AccountContext';
import { useI18n } from '../../hooks/useI18n';
import { usePathname } from 'expo-router';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { noteInterruption } from '../../lib/interruptions';
import { noticeDuration } from '../../lib/responseTime';
import {
    isAccountScreenPath, rememberSignedOutNotice, signedOutNoticeSeenThisSession, signedOutNoticeText,
    SIGNED_OUT_NOTICE_DELAY_MS,
} from '../../lib/signedOutNotice';
import { Radius, Shadow, Type } from '../ui/tokens';

/** Once per app launch; a module flag so a remounted navigator does not show it again. */
let shownThisLaunch = false;

const TRAVEL = 12;
/** Both languages take about as long to read; a change of language must not restart the timer. */
const NOTICE_VISIBLE_MS = noticeDuration(signedOutNoticeText(Platform.OS, (turkish) => turkish));

/**
 * Tells a learner who uses the app without an account what that means for their progress. It
 * rises into the middle of the screen once per launch (in a browser: once per tab session, not on
 * every reload), where it covers no header or dock, and leaves on its own; touches pass through
 * it. It waits while the sign-in or account screen is open, where it would cover the form.
 * A build without accounts (status 'disabled') never shows it, and it never blocks study.
 */
export default function SignedOutNotice() {
    const { status } = useAccount();
    const { l } = useI18n();
    const colors = useThemeColors();
    const reduceMotion = useReduceMotion();
    const [mounted, setMounted] = useState(false);
    const progress = useRef(new Animated.Value(0)).current;
    const onAccountScreen = isAccountScreenPath(usePathname());

    useEffect(() => {
        if (status !== 'signedOut' || shownThisLaunch || onAccountScreen) return;
        if (Platform.OS === 'web' && signedOutNoticeSeenThisSession()) {
            shownThisLaunch = true;
            return;
        }
        let leave: ReturnType<typeof setTimeout> | undefined;
        const enter = setTimeout(() => {
            shownThisLaunch = true;
            if (Platform.OS === 'web') rememberSignedOutNotice();
            setMounted(true);
            noteInterruption();
            Animated.timing(progress, {
                toValue: 1, duration: MotionDuration.fade, easing: MotionEasing.out, useNativeDriver: NATIVE_DRIVER,
            }).start();
            leave = setTimeout(() => {
                // Also as it goes, for a study visit that began while it was up.
                noteInterruption();
                Animated.timing(progress, {
                    toValue: 0, duration: exitDuration(MotionDuration.fade), easing: MotionEasing.out, useNativeDriver: NATIVE_DRIVER,
                }).start(() => setMounted(false));
            }, NOTICE_VISIBLE_MS);
        }, SIGNED_OUT_NOTICE_DELAY_MS);
        return () => {
            clearTimeout(enter);
            if (leave) clearTimeout(leave);
        };
    }, [status, progress, onAccountScreen]);

    // Signing in while it is up takes it away at once.
    if (!mounted || status !== 'signedOut' || onAccountScreen) return null;

    const message = signedOutNoticeText(Platform.OS, l);
    return (
        <View pointerEvents="none" style={styles.host}>
            <Animated.View
                style={{
                    opacity: progress,
                    transform: reduceMotion
                        ? []
                        : [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [TRAVEL, 0] }) }],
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
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        paddingHorizontal: Spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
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

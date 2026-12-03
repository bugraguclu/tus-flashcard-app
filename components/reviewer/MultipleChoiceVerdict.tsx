import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { MotionEasing, NATIVE_DRIVER } from '../../constants/motion';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import type { MultipleChoiceOutcome } from '../../lib/multipleChoiceNoteType';
import { Text } from '../AppText';
import { CheckIcon, CloseIcon } from '../ui/icons';

/** How far below its place the verdict starts, in points, and how long it takes to land. */
const RISE = 22;
const RISE_MS = 320;
/** The size it starts from, so it lands with a small pop. */
const START_SCALE = 0.9;
/** The height of the verdict's line, which sits just above the answer bar. */
export const MULTIPLE_CHOICE_VERDICT_HEIGHT = 40;

interface Props {
    outcome: MultipleChoiceOutcome;
    /** The grade's name ("İyi", "Tekrar") and, when shown, its next interval. */
    gradeLabel: string;
    time: string | null;
    /** Answer feedback is on: the arrival is also felt as a tap. */
    haptic: boolean;
    l: (tr: string, en: string) => string;
}

/**
 * How an automatically graded multiple-choice card went, written just above the answer bar's
 * line: it rises into place easing out as the answer side appears, with a light tap, like a
 * notice landing. Reduce Motion fades it in where it stands.
 */
export default function MultipleChoiceVerdict({ outcome, gradeLabel, time, haptic, l }: Props) {
    const colors = useThemeColors();
    const reduceMotion = useReduceMotion();
    const progress = useRef(new Animated.Value(0)).current;

    const started = useRef(false);
    const animationRef = useRef<Animated.CompositeAnimation | null>(null);
    useEffect(() => () => animationRef.current?.stop(), []);

    // The answer side mounts in a busy frame: a clock started then has mostly run before the
    // line is first drawn. It starts once the line has been laid out, a frame later.
    const start = () => {
        if (started.current) return;
        started.current = true;
        requestAnimationFrame(() => {
            animationRef.current = Animated.timing(progress, {
                toValue: 1,
                duration: RISE_MS,
                easing: MotionEasing.out,
                useNativeDriver: NATIVE_DRIVER,
            });
            animationRef.current.start();
            if (haptic) {
                try {
                    void Haptics.notificationAsync(outcome === 'correct'
                        ? Haptics.NotificationFeedbackType.Success
                        : Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
                } catch {
                    // Haptics unavailable (web, or a device without a Taptic Engine).
                }
            }
        });
    };

    const correct = outcome === 'correct';
    const color = correct ? colors.btnGood : colors.btnAgain;
    const verdict = correct
        ? l('Doğru', 'Correct')
        : outcome === 'wrong' ? l('Yanlış', 'Wrong') : l('Şık seçilmedi', 'No option picked');
    const detail = time ? `${gradeLabel} · ${time}` : gradeLabel;
    const Icon = correct ? CheckIcon : CloseIcon;
    const motion = reduceMotion
        ? { opacity: progress }
        : {
            opacity: progress,
            transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [RISE, 0] }) },
                { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [START_SCALE, 1] }) },
            ],
        };

    return (
        <View style={[styles.slot, { pointerEvents: 'none' }]}>
            <Animated.View
                style={[styles.row, motion]}
                onLayout={start}
                accessible
                accessibilityLiveRegion="polite"
                accessibilityLabel={`${verdict}. ${detail}`}
            >
                <Icon color={color} size={18} />
                <Text style={[styles.verdict, { color }]}>{verdict}</Text>
                <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    slot: {
        height: MULTIPLE_CHOICE_VERDICT_HEIGHT,
        paddingBottom: Spacing.sm,
        alignItems: 'center',
        justifyContent: 'flex-end',
        overflow: 'hidden',
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs + 2 },
    verdict: { fontSize: FontSize.md, fontWeight: '700' },
    detail: { fontSize: FontSize.md, fontWeight: '500', fontVariant: ['tabular-nums'] },
});

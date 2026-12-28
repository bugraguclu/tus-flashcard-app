import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Card } from '../ui/Card';
import { Type } from '../ui/tokens';
import { MotionEasing, NATIVE_DRIVER } from '../../constants/motion';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useReduceMotion } from '../../hooks/useReduceMotion';

export type CardPlanBearPose = 'isaret' | 'kart' | 'kronometre' | 'dusun' | 'plan' | 'onay';

const POSES: Record<CardPlanBearPose, number> = {
    isaret: require('../../assets/onboarding/bear-isaret.png'),
    kart: require('../../assets/onboarding/bear-kart.png'),
    kronometre: require('../../assets/onboarding/bear-kronometre.png'),
    dusun: require('../../assets/onboarding/bear-dusun.png'),
    plan: require('../../assets/onboarding/bear-plan.png'),
    onay: require('../../assets/onboarding/bear-onay.png'),
};

const BEAR_SIZE = 96;
const BALLOON_MS = 200;

/**
 * The bear and what it says about the step: one sentence in bold and a line under it. A new
 * sentence fades in and rises a few points in 200 ms; with Reduce Motion it only fades.
 */
export default function CardPlanBear({ pose, title, note }: { pose: CardPlanBearPose; title: string; note: string }) {
    const colors = useThemeColors();
    const reduceMotion = useReduceMotion();
    // Large text needs the whole width for the sentence; the drawing is what gives way.
    const cramped = useCrampedText();
    const shown = useRef(new Animated.Value(1)).current;
    const first = useRef(true);

    useEffect(() => {
        if (first.current) { first.current = false; return; }
        shown.setValue(0);
        const animation = Animated.timing(shown, { toValue: 1, duration: BALLOON_MS, easing: MotionEasing.out, useNativeDriver: NATIVE_DRIVER });
        animation.start();
        return () => animation.stop();
    }, [shown, title, note]);

    const rise = reduceMotion ? 0 : shown.interpolate({ inputRange: [0, 1], outputRange: [6, 0] });
    return (
        <View style={styles.row}>
            {cramped ? null : <Image source={POSES[pose]} style={styles.bear} resizeMode="contain" accessibilityIgnoresInvertColors />}
            <Animated.View style={[styles.balloon, { opacity: shown, transform: [{ translateY: rise }] }]} accessibilityLiveRegion="polite">
                <Card padded>
                    <Text style={[Type.sectionTitle, { color: colors.textPrimary }]}>{title}</Text>
                    <Text style={[Type.caption, styles.note, { color: colors.textSecondary }]}>{note}</Text>
                </Card>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    bear: { width: BEAR_SIZE, height: BEAR_SIZE },
    balloon: { flex: 1 },
    note: { marginTop: Spacing.xs },
});

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { NATIVE_DRIVER } from '../../constants/motion';
import { ONBOARDING_OPTION_COLORS, OnboardingLayout, OnboardingMotion, onboardingEase, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useI18n } from '../../hooks/useI18n';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import type { OnboardingQuestionType } from '../../lib/onboarding';
import { CHOICE_LETTERS, type DemoChoiceQuestion } from './DemoChoiceCard';

/**
 * What a card of the picked type looks like, under the two rows that pick it: the classic card's
 * front and back, or the five-option question with the right option green. It fades in again
 * whenever the pick changes (a plain swap under Reduce Motion). The rows are the control and say
 * the same thing, so VoiceOver skips it.
 */
export default function QuestionTypeExample({ demo, type }: { demo: DemoChoiceQuestion; type: OnboardingQuestionType | null }) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();
    const reduceMotion = useReduceMotion();
    const appear = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (reduceMotion || type === null) {
            appear.setValue(1);
            return undefined;
        }
        appear.setValue(0);
        const animation = Animated.timing(appear, { toValue: 1, duration: OnboardingMotion.balloon, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER });
        animation.start();
        return () => animation.stop();
    }, [appear, reduceMotion, type]);

    if (type === null) return null;
    const right = ONBOARDING_OPTION_COLORS.right;
    const answer = demo.options[demo.answer];
    return (
        <Animated.View
            style={[styles.wrap, { opacity: appear, transform: [{ translateY: reduceMotion ? 0 : appear.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <Text style={[styles.caption, { color: palette.secondary }]}>{l('Örnek', 'Example')}</Text>
            <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.divider }]}>
                <Text style={[styles.course, { color: palette.green }]}>{l(demo.course[0], demo.course[1])}</Text>
                <Text style={[styles.question, { color: palette.ink }]}>{l(demo.question[0], demo.question[1])}</Text>
                {type === 'classic' ? (
                    <>
                        <View style={[styles.rule, { backgroundColor: palette.divider }]} />
                        <Text style={[styles.side, { color: palette.secondary }]}>{l('Arka yüz', 'Back')}</Text>
                        <Text style={[styles.answer, { color: palette.green }]}>{l(answer[0], answer[1])}</Text>
                    </>
                ) : (
                    <View style={styles.options}>
                        {demo.options.map((option, index) => {
                            const correct = index === demo.answer;
                            return (
                                <View
                                    key={CHOICE_LETTERS[index]}
                                    style={[styles.option, { borderColor: correct ? right.line : palette.divider, backgroundColor: correct ? right.tint : palette.surface }]}
                                >
                                    <View style={[styles.letter, { borderColor: correct ? right.line : palette.dotRing }, correct && { backgroundColor: right.line }]}>
                                        <Text style={[styles.letterText, { color: correct ? palette.onGreen : palette.ink }]}>{CHOICE_LETTERS[index]}</Text>
                                    </View>
                                    <Text style={[styles.optionText, { color: palette.ink }]} numberOfLines={1}>{l(option[0], option[1])}</Text>
                                </View>
                            );
                        })}
                    </View>
                )}
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginTop: 22 },
    caption: { fontSize: 12, lineHeight: 15, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8, marginLeft: 4 },
    card: { borderWidth: OnboardingLayout.border, borderRadius: OnboardingLayout.cardRadius, paddingVertical: 14, paddingHorizontal: 14 },
    course: { textAlign: 'center', fontSize: 11, lineHeight: 13, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
    question: { marginTop: 8, fontSize: 16, lineHeight: 21, fontWeight: '700', letterSpacing: -0.2, textAlign: 'center' },
    rule: { height: OnboardingLayout.border, marginTop: 14, marginBottom: 10, marginHorizontal: 12 },
    side: { textAlign: 'center', fontSize: 11, lineHeight: 13, fontWeight: '600' },
    answer: { marginTop: 4, fontSize: 18, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
    options: { gap: 5, marginTop: 12 },
    option: { flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: OnboardingLayout.border, borderRadius: 10, paddingVertical: 5, paddingHorizontal: 8 },
    letter: { width: 20, height: 20, borderRadius: 10, borderWidth: OnboardingLayout.border, alignItems: 'center', justifyContent: 'center' },
    letterText: { fontSize: 11, lineHeight: 13, fontWeight: '700' },
    optionText: { flex: 1, fontSize: 13.5, lineHeight: 17, fontWeight: '600' },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { ONBOARDING_OPTION_COLORS, OnboardingLayout, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useI18n } from '../../hooks/useI18n';
import Sink from './Sink';

export const CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export interface DemoChoiceQuestion {
    course: readonly [string, string];
    question: readonly [string, string];
    options: readonly (readonly [string, string])[];
    /** Index of the correct option in `options`. */
    answer: number;
}

/**
 * The first run's five-option question, drawn the way the Multiple Choice note type's card draws
 * one (lib/multipleChoiceNoteType.ts): a question, the options A–E with a round letter, and once
 * the answer is open the correct option green and a wrong pick red. While it is closed each option
 * is a button; afterwards they are plain rows, since nothing more can be picked.
 */
export default function DemoChoiceCard({ demo, open, picked, onPick }: {
    demo: DemoChoiceQuestion;
    open: boolean;
    picked: number | null;
    onPick: (index: number) => void;
}) {
    const palette = useOnboardingPalette();
    const { l } = useI18n();

    return (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.ink }]}>
            <Text style={[styles.course, { color: palette.green }]}>{l(demo.course[0], demo.course[1])}</Text>
            <Text style={[styles.question, { color: palette.ink }]}>{l(demo.question[0], demo.question[1])}</Text>
            <View style={styles.options} accessibilityRole={open ? undefined : 'radiogroup'}>
                {demo.options.map((option, index) => {
                    const letter = CHOICE_LETTERS[index];
                    const text = l(option[0], option[1]);
                    const mark = !open ? null : index === demo.answer ? ONBOARDING_OPTION_COLORS.right : index === picked ? ONBOARDING_OPTION_COLORS.wrong : null;
                    const row = (
                        <>
                            <View
                                style={[
                                    styles.letter,
                                    { borderColor: mark?.line ?? palette.dotRing },
                                    mark ? { backgroundColor: mark.line } : null,
                                ]}
                            >
                                <Text maxFontSizeMultiplier={1.15} style={[styles.letterText, { color: mark ? palette.onGreen : palette.ink }]}>{letter}</Text>
                            </View>
                            <Text maxFontSizeMultiplier={1.4} style={[styles.optionText, { color: palette.ink }]}>{text}</Text>
                        </>
                    );
                    if (!open) {
                        return (
                            <Sink
                                key={letter}
                                onPress={() => onPick(index)}
                                faceColor={palette.surface}
                                edgeColor={palette.divider}
                                radius={12}
                                style={styles.optionTarget}
                                faceStyle={styles.optionFace}
                                accessibilityRole="radio"
                                checked={false}
                                accessibilityLabel={`${letter}) ${text}`}
                            >
                                {row}
                            </Sink>
                        );
                    }
                    const state = index === demo.answer
                        ? l('doğru şık', 'correct option')
                        : index === picked ? l('senin seçtiğin, yanlış', 'your pick, wrong') : '';
                    return (
                        <View
                            key={letter}
                            accessible
                            accessibilityLabel={`${letter}) ${text}${state ? `, ${state}` : ''}`}
                            style={[
                                styles.optionFace,
                                styles.optionStill,
                                { borderColor: mark?.line ?? palette.divider, backgroundColor: mark?.tint ?? palette.surface },
                                !mark && styles.optionFaded,
                            ]}
                        >
                            {row}
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { borderWidth: OnboardingLayout.border, borderRadius: 18, paddingTop: 16, paddingBottom: 14, paddingHorizontal: 14 },
    course: { textAlign: 'center', fontSize: 12, lineHeight: 14, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase' },
    question: { marginTop: 10, marginBottom: 14, fontSize: 19, lineHeight: 25, fontWeight: '700', letterSpacing: -0.3, textAlign: 'center' },
    options: { gap: 7 },
    optionTarget: { minHeight: 44 },
    optionFace: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 42, paddingVertical: 7, paddingHorizontal: 10 },
    // A row that can no longer be tapped keeps a tapped row's height, edge included, without the edge.
    optionStill: { borderWidth: OnboardingLayout.border, borderRadius: 12, marginBottom: OnboardingLayout.edge },
    optionFaded: { opacity: 0.55 },
    letter: { width: 26, height: 26, borderRadius: 13, borderWidth: OnboardingLayout.border, alignItems: 'center', justifyContent: 'center' },
    letterText: { fontSize: 14, lineHeight: 16, fontWeight: '700' },
    optionText: { flex: 1, fontSize: 15.5, lineHeight: 20, fontWeight: '600' },
});

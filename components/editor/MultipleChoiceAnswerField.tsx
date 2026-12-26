import type { RefObject } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { MULTIPLE_CHOICE_LETTERS, multipleChoiceAnswerLetter, type MultipleChoiceLetter } from '../../lib/multipleChoiceNoteType';
import { SegmentedControl } from '../ui/Choice';
import type { EditorI18n } from './types';

interface Props {
    /** The stored Answer field; a letter, or anything else when it was typed elsewhere. */
    value: string;
    editable: boolean;
    /** The whole row, for a form that scrolls to it. */
    rowRef?: RefObject<View | null>;
    onChange: (letter: MultipleChoiceLetter) => void;
    l: EditorI18n['l'];
}

/**
 * A multiple-choice note's Answer field: the correct option picked from A–E instead of typed, so
 * the card always names a letter its options have. The field still stores the bare letter, which
 * is what Anki shows for it after an export.
 */
export function MultipleChoiceAnswerField({ value, editable, rowRef, onChange, l }: Props) {
    const colors = useThemeColors();
    const letter = multipleChoiceAnswerLetter(value);
    return (
        <View ref={rowRef} style={styles.field}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>{l('Doğru şık', 'Correct option')}</Text>
            <View style={editable ? undefined : styles.readOnly}>
                <SegmentedControl<MultipleChoiceLetter | ''>
                    fill
                    accessibilityLabel={l('Doğru şık', 'Correct option')}
                    value={letter ?? ''}
                    options={MULTIPLE_CHOICE_LETTERS.map((option) => ({
                        value: option,
                        label: option,
                        accessibilityLabel: l(`${option} şıkkı`, `Option ${option}`),
                    }))}
                    onChange={(next) => {
                        if (next) onChange(next);
                    }}
                />
            </View>
            {letter === null && value.trim() ? (
                <Text style={[styles.hint, { color: colors.danger }]}>
                    {l('Bu notun cevabı bir harf değil; A–E arasından seç.', 'This note’s answer is not a letter; pick one of A–E.')}
                </Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    field: { marginTop: 4, marginBottom: Spacing.sm, gap: Spacing.xs },
    label: { minHeight: 32, textAlignVertical: 'center', paddingTop: Spacing.sm, fontSize: FontSize.sm, fontWeight: '500' },
    hint: { fontSize: FontSize.sm },
    readOnly: { pointerEvents: 'none' },
});

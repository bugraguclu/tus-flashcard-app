import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { isFieldContentBlank } from '../../lib/editorDraft';
import { MULTIPLE_CHOICE_LETTERS } from '../../lib/multipleChoiceNoteType';
import { fieldsAfterSplit, splitPastedQuestion } from '../../lib/questionSplit';
import { Button } from '../ui/Button';
import { Type } from '../ui/tokens';
import type { EditorI18n } from './types';

interface Props {
    /** A multiple-choice note's fields, in its order. */
    fields: readonly string[];
    onChange: (fields: string[]) => void;
    l: EditorI18n['l'];
}

/**
 * A line over the toolbar once a whole question with its options has been pasted into Question: it
 * offers to put every option in its own field, and takes that back while nothing has been changed
 * since. Under the field itself it lay behind the keyboard, which is up after a paste. It never
 * splits by itself, and says nothing once an option has been written by hand.
 */
export function PastedQuestionBar({ fields, onChange, l }: Props) {
    const colors = useThemeColors();
    const [done, setDone] = useState<{ before: string[]; after: string[] } | null>(null);
    const optionsBlank = MULTIPLE_CHOICE_LETTERS.every((_, index) => isFieldContentBlank(fields[index + 1]));
    const question = fields[0] ?? '';
    const split = useMemo(() => (optionsBlank ? splitPastedQuestion(question) : null), [optionsBlank, question]);
    const undoable = !split && done !== null && done.after.every((value, index) => value === (fields[index] ?? ''));
    if (!split && !undoable) return null;

    const count = split?.options.filter(Boolean).length ?? 0;
    return (
        <View style={[styles.bar, { backgroundColor: colors.bgCard, borderTopColor: colors.border }]} accessibilityLiveRegion="polite">
            <Text style={[Type.caption, styles.text, { color: colors.textSecondary }]}>
                {split
                    ? l(`Metinde ${count} şık var`, `The text has ${count} options`)
                    : l('Şıklar alanlarına yerleştirildi', 'The options are in their fields')}
            </Text>
            {split ? (
                <Button
                    size="compact"
                    variant="secondary"
                    label={l('Şıklara dağıt', 'Fill in the options')}
                    onPress={() => {
                        const after = fieldsAfterSplit(fields, split);
                        setDone({ before: [...fields], after });
                        onChange(after);
                    }}
                />
            ) : (
                <Button
                    size="compact"
                    variant="secondary"
                    label={l('Geri al', 'Undo')}
                    // The toolbar has an Undo of its own, for the field being written.
                    accessibilityLabel={l('Şıkları geri birleştir', 'Undo filling in the options')}
                    onPress={() => {
                        setDone(null);
                        if (done) onChange(done.before);
                    }}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.s6,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    text: { flex: 1 },
});

import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useCustomStudyKinds } from '../../hooks/useCustomStudyKinds';
import { useI18n } from '../../hooks/useI18n';
import { confirm } from '../../lib/confirm';
import { STUDY_KINDS, type StudyKind } from '../../lib/stopwatch';
import { MAX_CUSTOM_KIND_LENGTH, customKindName, customStudyKind, type CustomStudyKind } from '../../lib/studyKinds';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Choice';
import { TextField } from '../ui/Fields';
import { PlusIcon } from '../ui/icons';
import { Type } from '../ui/tokens';

type Localize = (turkish: string, english: string) => string;

/** A kind's own name: "Tekrar" for a pass, whose number the session carries separately. */
export function studyKindName(l: Localize, kind: StudyKind): string {
    const own = customKindName(kind);
    if (own !== null) return own;
    switch (kind) {
        case 'pastQuestions': return l('Çıkmış TUS Soruları', 'Past TUS questions');
        case 'pastYdusQuestions': return l('Çıkmış YDUS Soruları', 'Past YDUS questions');
        case 'questions': return l('Soru Çözümü', 'Question practice');
        case 'course': return l('Dershane', 'Prep course');
        case 'video': return l('Video Ders', 'Video lesson');
        case 'mockExam': return l('Deneme Sınavı', 'Mock exam');
        default: return l('Tekrar', 'Pass');
    }
}

/** A session's type as its chip shows it: `2. Tekrar`, or the kind's name for any other kind. */
export function studyTypeLabel(l: Localize, kind: StudyKind, pass: number): string {
    return kind === 'pass' ? l(`${pass}. Tekrar`, `Pass ${pass}`) : studyKindName(l, kind);
}

/** The built-in kinds, the learner's own and — if it is no longer on the list — the one chosen. */
export function listedStudyKinds(own: readonly CustomStudyKind[], chosen?: StudyKind): StudyKind[] {
    const kinds: StudyKind[] = [...STUDY_KINDS, ...own];
    if (chosen && !kinds.includes(chosen)) kinds.push(chosen);
    return kinds;
}

interface StudyTypeChipsProps {
    value: StudyKind;
    onChange: (kind: StudyKind) => void;
}

/**
 * "Tür": what the session is spent on, one chip per kind. Choosing "Tekrar" leaves the pass
 * number to the stepper beside it, so the twenty passes do not crowd out the other kinds. The ＋
 * chip names a type of the learner's own; its × takes it off the lists again.
 */
export default function StudyTypeChips({ value, onChange }: StudyTypeChipsProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const own = useCustomStudyKinds();
    const [adding, setAdding] = useState(false);
    const [name, setName] = useState('');
    const usable = customStudyKind(name) !== null;

    const submit = () => {
        const kind = own.add(name);
        if (!kind) return;
        onChange(kind);
        setName('');
        setAdding(false);
    };

    const removeOwn = (kind: CustomStudyKind) => {
        const label = customKindName(kind) ?? '';
        confirm(
            l('Tür kaldırılsın mı?', 'Remove this type?'),
            l(
                `"${label}" tür listelerinden kaldırılacak. Bu türle kaydedilmiş çalışmalar ve planlar olduğu gibi kalır.`,
                `"${label}" will be taken off the type lists. Sessions and plans saved with it keep it.`,
            ),
            () => {
                own.remove(kind);
                if (value === kind) onChange('pass');
            },
            { destructive: true, confirmLabel: l('Kaldır', 'Remove') },
        );
    };

    return (
        <View style={styles.section}>
            <Text style={[Type.rowTitle, { color: colors.textPrimary }]}>{l('Tür', 'Type')}</Text>
            <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={l('Tür', 'Type')}>
                {listedStudyKinds(own.kinds, value).map((kind) => {
                    const ownKind = own.kinds.includes(kind as CustomStudyKind) ? kind as CustomStudyKind : null;
                    return (
                        <Chip
                            key={kind}
                            label={studyKindName(l, kind)}
                            selected={kind === value}
                            onPress={() => onChange(kind)}
                            onRemove={ownKind ? () => removeOwn(ownKind) : undefined}
                            removeLabel={ownKind ? l(`${studyKindName(l, kind)} türünü kaldır`, `Remove the ${studyKindName(l, kind)} type`) : undefined}
                        />
                    );
                })}
                {!adding ? (
                    <Chip
                        label={l('Ekle', 'Add')}
                        icon={<PlusIcon color={colors.accent} size={16} />}
                        onPress={() => setAdding(true)}
                        accessibilityLabel={l('Yeni tür ekle', 'Add a new type')}
                    />
                ) : null}
            </View>
            {adding ? (
                <View style={styles.addRow}>
                    <TextField
                        value={name}
                        onChangeText={setName}
                        placeholder={l('Yeni tür (örn. Vaka Çalışması)', 'New type (e.g. Case study)')}
                        maxLength={MAX_CUSTOM_KIND_LENGTH}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={submit}
                        accessibilityLabel={l('Yeni türün adı', 'Name of the new type')}
                        style={styles.addField}
                    />
                    <View style={styles.addActions}>
                        <Button
                            label={l('Vazgeç', 'Cancel')}
                            variant="plain"
                            tone="muted"
                            size="compact"
                            onPress={() => {
                                setName('');
                                setAdding(false);
                            }}
                        />
                        <Button label={l('Ekle', 'Add')} size="compact" disabled={!usable} onPress={submit} />
                    </View>
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    section: { gap: Spacing.sm },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    addRow: { gap: Spacing.sm },
    addField: { alignSelf: 'stretch' },
    addActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: Spacing.sm },
});

import React, { useCallback, useState } from 'react';
import { useI18n } from '../../hooks/useI18n';
import { DEFAULT_STUDY_PET, petAccessoryNames, petAnimalName, type StudyPet } from '../../lib/pets';
import { loadStopwatchPrefs, saveStopwatchPrefs } from '../../lib/stopwatchStore';
import { Card } from '../ui/Card';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import PressableScale from '../PressableScale';
import { ChevronRightIcon } from '../ui/icons';
import { Radius, Type } from '../ui/tokens';
import PetPop from './PetPop';
import PetSprite from './PetSprite';
import PetPickerSheet from './PetPickerSheet';
import { drawablePet } from './PetSprite';
import { commitCollectionWrite } from '../../lib/collectionWrite';
import { alert } from '../../lib/confirm';

/**
 * Settings › General › Study buddy: the Kronometre's pet, shown as it is dressed, also chosen on the first-run pages and
 * in the Kronometre's own settings. It is a stopwatch preference, kept as soon as it changes,
 * outside Settings' own draft.
 */
export default function StudyPetSetting() {
    const { l } = useI18n();
    const [pet, setPet] = useState<StudyPet | undefined>(() => loadStopwatchPrefs().pet);
    const [open, setOpen] = useState(false);
    // The sheet is built the first time it is asked for, then stays mounted so it can animate out.
    const [built, setBuilt] = useState(false);
    const openSheet = () => {
        setPet(loadStopwatchPrefs().pet);
        setBuilt(true);
        setOpen(true);
    };

    const change = useCallback((next: StudyPet) => {
        setPet(next);
        commitCollectionWrite(() => saveStopwatchPrefs({ ...loadStopwatchPrefs(), pet: next })).catch((error: unknown) => {
            setPet(loadStopwatchPrefs().pet);
            alert(l('Kaydedilemedi', 'Could not save'), error instanceof Error ? error.message : String(error));
        });
    }, [l]);

    const shown = pet ?? DEFAULT_STUDY_PET;
    const accessories = petAccessoryNames(drawablePet(shown), l);
    const name = petAnimalName(shown.animal, l);
    const colors = useThemeColors();

    return (
        <>
            <Card divided title={l('Çalışma arkadaşı', 'Study buddy')}>
                <PressableScale
                    onPress={openSheet}
                    style={styles.row}
                    accessibilityRole="button"
                    accessibilityLabel={l(
                        `Çalışma arkadaşı: ${name}${accessories.length > 0 ? `, ${accessories.join(', ')}` : ''}`,
                        `Study buddy: ${name}${accessories.length > 0 ? `, ${accessories.join(', ')}` : ''}`,
                    )}
                    accessibilityHint={l('Hayvanı, görünümünü, aksesuarlarını ve şapkasını seç.', 'Choose the animal, its look, accessories and hat.')}
                >
                    <View style={[styles.pet, { backgroundColor: colors.bgSecondary }]}>
                        <PetPop pet={shown} size={PET_SIZE}><PetSprite pet={shown} size={PET_SIZE} /></PetPop>
                    </View>
                    <View style={styles.text}>
                        <Text style={[Type.body, styles.name, { color: colors.textPrimary }]}>{name}</Text>
                        <Text style={[Type.caption, { color: colors.textMuted }]} numberOfLines={2}>
                            {accessories.length > 0 ? accessories.join(', ') : l('Aksesuar yok', 'No accessories')}
                        </Text>
                        <Text style={[Type.caption, { color: colors.accent }]}>{l('Hayvanı ve aksesuarları seç', 'Choose animal and accessories')}</Text>
                    </View>
                    <ChevronRightIcon color={colors.textMuted} size={16} />
                </PressableScale>
            </Card>
            {built ? <PetPickerSheet visible={open} pet={pet} onChange={change} onClose={() => setOpen(false)} /> : null}
        </>
    );
}

const PET_SIZE = 72;

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
    pet: { width: PET_SIZE + Spacing.sm, height: PET_SIZE + Spacing.sm, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
    text: { flex: 1, gap: 2 },
    name: { fontWeight: '600' },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { petAnimalName, steppedPet, type StudyPet } from '../../lib/pets';
import { IconButton } from '../ui/Button';
import { BackIcon, ForwardIcon } from '../ui/icons';

/**
 * The big preview of the chosen pet with a previous and a next arrow either side, so the animals
 * can be leafed through one by one as well as picked from the grid. The arrows keep the look,
 * hat and accessories; the pet stays put in the middle.
 */
export default function PetStepper({ pet, onChange, children }: {
    pet: StudyPet;
    onChange: (pet: StudyPet) => void;
    /** The preview itself. */
    children: React.ReactNode;
}) {
    const colors = useThemeColors();
    const { l } = useI18n();
    const previous = petAnimalName(steppedPet(pet, -1).animal, l);
    const next = petAnimalName(steppedPet(pet, 1).animal, l);
    return (
        <View style={styles.row}>
            <IconButton
                accessibilityLabel={l(`Önceki hayvan: ${previous}`, `Previous animal: ${previous}`)}
                onPress={() => onChange(steppedPet(pet, -1))}
            >
                <BackIcon color={colors.accent} size={28} />
            </IconButton>
            <View style={styles.preview}>{children}</View>
            <IconButton
                accessibilityLabel={l(`Sonraki hayvan: ${next}`, `Next animal: ${next}`)}
                onPress={() => onChange(steppedPet(pet, 1))}
            >
                <ForwardIcon color={colors.accent} size={28} />
            </IconButton>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    preview: { flex: 1, alignItems: 'center' },
});

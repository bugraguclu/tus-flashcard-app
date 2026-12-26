import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useI18n } from '../../hooks/useI18n';
import {
    PET_ACCESSORIES,
    PET_ANIMALS,
    PET_VERSIONS,
    petAnimalName,
    togglePetAccessory,
    type PetAnimal,
    type PetVersion,
    type StudyPet,
} from '../../lib/pets';
import PressableScale from '../PressableScale';
import { Chip } from '../ui/Choice';
import { SectionLabel } from '../ui/Card';
import { Radius } from '../ui/tokens';
import { PET_THUMBS } from './petAssets';

/** One picture of a single choice, with an accent ring when chosen. */
function Tile({ selected, onPress, label, children, disabled = false }: {
    selected: boolean;
    onPress: () => void;
    label: string;
    children: React.ReactNode;
    disabled?: boolean;
}) {
    const colors = useThemeColors();
    return (
        <PressableScale
            onPress={onPress}
            disabled={disabled}
            activeOpacity={PRESS_OPACITY.face}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected, disabled }}
            aria-checked={selected}
            style={[
                styles.tile,
                styles.cell,
                {
                    borderColor: selected ? colors.accent : colors.border,
                    backgroundColor: selected ? colors.accentLight : colors.bgCard,
                    opacity: disabled ? 0.4 : 1,
                },
                selected && styles.tileSelected,
            ]}
        >
            {children}
        </PressableScale>
    );
}

/**
 * Chooses the study pet: the animal, which of its five looks and its medical accessories. It wears
 * one accessory per place (neck, eyes, mouth, head), so choosing one takes off what sat there. Every
 * tap changes the choice at once; whoever shows the picker decides when it is kept.
 */
export default function PetPicker({ value, onChange, sections = 'all' }: {
    value: StudyPet;
    onChange: (pet: StudyPet) => void;
    /** `animal` shows only the animal and its looks, as the first-run page does. */
    sections?: 'all' | 'animal';
}) {
    const colors = useThemeColors();
    const { l } = useI18n();

    const pickAnimal = (animal: PetAnimal) => onChange({ ...value, animal });
    const pickVersion = (version: PetVersion) => onChange({ ...value, version });

    return (
        <View style={styles.root}>
            <View>
                <SectionLabel>{l('Hayvan', 'Animal')}</SectionLabel>
                <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={l('Hayvan', 'Animal')}>
                    {PET_ANIMALS.map((animal) => (
                        <Tile
                            key={animal.id}
                            selected={animal.id === value.animal}
                            onPress={() => pickAnimal(animal.id)}
                            label={l(animal.tr, animal.en)}
                        >
                            <Image source={PET_THUMBS[animal.id][value.animal === animal.id ? value.version : 1]} style={styles.thumb} accessibilityIgnoresInvertColors />
                        </Tile>
                    ))}
                </View>
            </View>

            <View>
                <SectionLabel>{l('Görünüm', 'Look')}</SectionLabel>
                <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel={l('Görünüm', 'Look')}>
                    {PET_VERSIONS.map((version) => (
                        <Tile
                            key={version}
                            selected={version === value.version}
                            onPress={() => pickVersion(version)}
                            label={l(`${petAnimalName(value.animal, l)}, görünüm ${version}`, `${petAnimalName(value.animal, l)}, look ${version}`)}
                        >
                            <Image source={PET_THUMBS[value.animal][version]} style={styles.thumb} accessibilityIgnoresInvertColors />
                        </Tile>
                    ))}
                </View>
            </View>

            {sections === 'all' ? (
                <>
                    <View>
                        <SectionLabel>{l('Aksesuarlar', 'Accessories')}</SectionLabel>
                        <View style={styles.chips} accessibilityLabel={l('Aksesuarlar', 'Accessories')}>
                            {PET_ACCESSORIES.map((accessory) => (
                                <Chip
                                    key={accessory.id}
                                    role="checkbox"
                                    label={l(accessory.tr, accessory.en)}
                                    selected={value.accessories.includes(accessory.id)}
                                    onPress={() => onChange(togglePetAccessory(value, accessory.id))}
                                />
                            ))}
                        </View>
                        <Text style={[styles.note, { color: colors.textMuted }]}>
                            {l(
                                'Boyna, gözlere, ağza ve başa birer tane takılır; aynı yere ikincisini seçersen öncekinin yerini alır.',
                                'One each for the neck, the eyes, the mouth and the head; a second one for the same place takes the first one’s place.',
                            )}
                        </Text>
                    </View>
                </>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    root: { gap: Spacing.lg },
    // Five columns edge to edge: twenty animals fill four rows and the five looks one, every tile
    // lined up under the one above and under its section's label.
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.sm },
    cell: { width: '18.5%', aspectRatio: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
    tile: { borderWidth: 1.5, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    tileSelected: { borderWidth: 2.5 },
    thumb: { width: '92%', height: '92%' },
    note: { fontSize: FontSize.sm, lineHeight: 19, paddingHorizontal: Spacing.xs },
});

import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import {
    accessorySlot,
    choosePetHat,
    PET_ACCESSORIES,
    PET_ANIMALS,
    PET_HAT_COLORS,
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
import { Radius, Type } from '../ui/tokens';
import { drawablePet, petIsHatless } from './PetSprite';
import { PET_HATS, PET_THUMBS } from './petAssets';

const HAT_TILE = 44;

/** One picture of a single choice, with an accent ring when chosen. */
function Tile({ selected, onPress, label, size, children, disabled = false }: {
    selected: boolean;
    onPress: () => void;
    label: string;
    /** A fixed side; without one the tile takes one of the grid's five columns. */
    size?: number;
    children: React.ReactNode;
    disabled?: boolean;
}) {
    const colors = useThemeColors();
    return (
        <PressableScale
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{ checked: selected, disabled }}
            aria-checked={selected}
            style={[
                styles.tile,
                size === undefined ? styles.cell : { width: size, height: size },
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
 * Chooses the study pet: the animal, which of its five looks, its medical accessories and a party
 * hat. It wears one accessory per place (neck, face, head); a hat and a head accessory share the
 * head, so choosing one takes the other off. An animal drawn with its own hat (the giraffe) offers
 * neither. Every tap changes the
 * choice at once; whoever shows the picker decides when it is kept.
 */
export default function PetPicker({ value, onChange, sections = 'all' }: {
    value: StudyPet;
    onChange: (pet: StudyPet) => void;
    /** `animal` shows only the animal and its looks, as the first-run page does. */
    sections?: 'all' | 'animal';
}) {
    const colors = useThemeColors();
    const { l } = useI18n();
    const canWearOnHead = petIsHatless(value.animal);
    // What is worn shows as chosen; head wear kept for an animal that cannot wear it waits unshown.
    const worn = drawablePet(value);

    const pickAnimal = (animal: PetAnimal) => onChange({ ...value, animal });
    const pickVersion = (version: PetVersion) => onChange({ ...value, version });
    const pickHat = (hat: number | null) => onChange(choosePetHat(value, hat));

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
                                    selected={worn.accessories.includes(accessory.id)}
                                    disabled={!canWearOnHead && accessorySlot(accessory.id) === 'head'}
                                    onPress={() => onChange(togglePetAccessory(value, accessory.id))}
                                />
                            ))}
                        </View>
                        <Text style={[styles.note, { color: colors.textMuted }]}>
                            {l(
                                'Boyna, yüze ve başa birer tane takılır; başa takılan parti şapkasının yerini alır.',
                                'One each for the neck, the face and the head; a head accessory takes the party hat’s place.',
                            )}
                        </Text>
                    </View>

                    <View>
                        <SectionLabel>{l('Parti şapkası', 'Party hat')}</SectionLabel>
                        {canWearOnHead ? (
                            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={l('Parti şapkası', 'Party hat')}>
                                <Tile selected={worn.hat === null} onPress={() => pickHat(null)} label={l('Şapka yok', 'No hat')} size={HAT_TILE}>
                                    <Text style={[Type.caption, { color: colors.textSecondary }]}>{l('Yok', 'None')}</Text>
                                </Tile>
                                {PET_HAT_COLORS.map((hat, index) => (
                                    <Tile key={hat.en} selected={worn.hat === index} onPress={() => pickHat(index)} label={l(hat.tr, hat.en)} size={HAT_TILE}>
                                        <Image source={PET_HATS[index]} style={styles.hat} resizeMode="contain" accessibilityIgnoresInvertColors />
                                    </Tile>
                                ))}
                            </View>
                        ) : (
                            <Text style={[styles.note, { color: colors.textMuted }]}>
                                {l(
                                    `${petAnimalName(value.animal, l)} kendi şapkasıyla geliyor; başına başka bir şey takılmıyor.`,
                                    `The ${petAnimalName(value.animal, l).toLowerCase()} comes with its own hat; nothing else goes on its head.`,
                                )}
                            </Text>
                        )}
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
    row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.sm },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
    tile: { borderWidth: 1.5, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    tileSelected: { borderWidth: 2.5 },
    thumb: { width: '92%', height: '92%' },
    hat: { width: '70%', height: '80%' },
    note: { fontSize: FontSize.sm, lineHeight: 19, paddingHorizontal: Spacing.xs },
});

import React from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { petFrameFallback, type PetFrameKind, type StudyPet } from '../../lib/pets';
import PetAccessory from './PetAccessory';
import { PET_FRAMES } from './petAssets';

export function petFrameSource(pet: StudyPet, kind: PetFrameKind) {
    const frames = PET_FRAMES[pet.animal]?.[pet.version] ?? PET_FRAMES.panda[1];
    return frames[petFrameFallback(kind, (k) => Boolean(frames[k]))] ?? frames.base!;
}

/** The accessories, on a canvas of `size` points; drawn over whichever frame is showing. */
export function PetWear({ pet, size }: { pet: StudyPet; size: number }) {
    return (
        <>
            {pet.accessories.map((accessory) => (
                <PetAccessory key={accessory} accessory={accessory} animal={pet.animal} version={pet.version} size={size} />
            ))}
        </>
    );
}

/**
 * The pet standing still in one pose: picker tiles, the empty days of the timeline and the
 * calendar. The Kronometre's own pet moves (`StudyPet`).
 */
export default function PetSprite({ pet, size, kind = 'base', style }: {
    pet: StudyPet;
    size: number;
    kind?: PetFrameKind;
    style?: StyleProp<ViewStyle>;
}) {
    return (
        <View style={[{ width: size, height: size, pointerEvents: 'none' }, style]}>
            <Image
                source={petFrameSource(pet, kind)}
                style={{ width: size, height: size }}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
            />
            <PetWear pet={pet} size={size} />
        </View>
    );
}

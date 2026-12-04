import React from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { petFrameFallback, wearablePet, type PetAnimal, type PetFrameKind, type StudyPet } from '../../lib/pets';
import PetAccessory from './PetAccessory';
import { PET_FACE, PET_FRAMES, PET_HAT_ANCHORS, PET_HAT_ASPECT, PET_HATLESS, PET_HATS } from './petAssets';

const CANVAS = 384;
const HATLESS = new Set(PET_HATLESS);

export const petIsHatless = (animal: PetAnimal) => HATLESS.has(animal);

/** The pet as it will be drawn: hats and head accessories only where the art allows them. */
export function drawablePet(pet: StudyPet): StudyPet {
    return wearablePet(pet, petIsHatless);
}

export function petFrameSource(pet: StudyPet, kind: PetFrameKind) {
    const frames = PET_FRAMES[pet.animal]?.[pet.version] ?? PET_FRAMES.panda[1];
    return frames[petFrameFallback(kind, (k) => Boolean(frames[k]))] ?? frames.base!;
}

/** Hat and accessory, on a canvas of `size` points; drawn over whichever frame is showing. */
export function PetWear({ pet, size }: { pet: StudyPet; size: number }) {
    const wear = drawablePet(pet);
    const scale = size / CANVAS;
    const anchor = PET_HAT_ANCHORS[wear.animal]?.[wear.version];
    const face = PET_FACE[wear.animal]?.[wear.version];
    let hat: React.ReactNode = null;
    if (wear.hat !== null && anchor) {
        const height = (anchor.bottom - anchor.top) * scale;
        const width = height * (PET_HAT_ASPECT[wear.hat] ?? 0.8);
        hat = (
            <Image
                source={PET_HATS[wear.hat]}
                style={{ position: 'absolute', top: anchor.top * scale, left: anchor.x * scale - width / 2, width, height }}
                resizeMode="stretch"
                accessibilityIgnoresInvertColors
            />
        );
    }
    return (
        <>
            {face ? wear.accessories.map((accessory) => <PetAccessory key={accessory} accessory={accessory} face={face} size={size} />) : null}
            {hat}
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

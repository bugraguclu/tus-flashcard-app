import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { NATIVE_DRIVER } from '../../constants/motion';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { keyframes, MotionCurve } from '../../lib/motion';
import { PET_ANIMALS, type StudyPet } from '../../lib/pets';

const POP_MS = 620;
const FADE_MS = 200;

/** -1 when `next` comes before `previous` in the list, +1 after, 0 for the same animal; the short way round. */
export function petStepDirection(previous: StudyPet['animal'], next: StudyPet['animal']): -1 | 0 | 1 {
    const count = PET_ANIMALS.length;
    const from = PET_ANIMALS.findIndex((animal) => animal.id === previous);
    const to = PET_ANIMALS.findIndex((animal) => animal.id === next);
    if (from < 0 || to < 0 || from === to) return 0;
    let diff = to - from;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff > 0 ? 1 : -1;
}

// A squeezed balloon let go: it starts pressed wide and low, springs up a little too tall, then
// wobbles once more, smaller, and settles. Widths and heights move opposite ways, so the pet keeps
// its volume, and it squashes on its feet, not round its middle.
const SQUASH_X = keyframes(1.1, [
    { at: 0.3, value: 0.95, curve: MotionCurve.easeOut },
    { at: 0.55, value: 1.025, curve: MotionCurve.easeInOut },
    { at: 0.78, value: 0.995, curve: MotionCurve.easeInOut },
    { at: 1, value: 1, curve: MotionCurve.easeInOut },
]);
const SQUASH_Y = keyframes(0.88, [
    { at: 0.3, value: 1.06, curve: MotionCurve.easeOut },
    { at: 0.55, value: 0.98, curve: MotionCurve.easeInOut },
    { at: 0.78, value: 1.006, curve: MotionCurve.easeInOut },
    { at: 1, value: 1, curve: MotionCurve.easeInOut },
]);

/**
 * Plays the pet's entrance whenever it appears or changes: a small squash-and-release, and when
 * the animal changes, a short glide in from the side it was stepped from (the next animal from the
 * right, the previous from the left). Reduce Motion fades the new pet in instead.
 */
export default function PetPop({ pet, size, children }: {
    pet: StudyPet;
    /** The pet's drawn size, for how far it glides and where its feet are. */
    size: number;
    children: React.ReactNode;
}) {
    const reduceMotion = useReduceMotion();
    const clock = useRef(new Animated.Value(0)).current;
    const fade = useRef(new Animated.Value(0)).current;
    const glide = useRef(new Animated.Value(0)).current;
    const shown = useRef<StudyPet['animal'] | null>(null);

    useEffect(() => {
        const direction = shown.current === null ? 0 : petStepDirection(shown.current, pet.animal);
        shown.current = pet.animal;
        fade.setValue(0);
        if (reduceMotion) {
            clock.setValue(1);
            glide.setValue(0);
            const animation = Animated.timing(fade, { toValue: 1, duration: FADE_MS, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE_DRIVER });
            animation.start();
            return () => animation.stop();
        }
        clock.setValue(0);
        glide.setValue(direction * size * 0.22);
        const animation = Animated.parallel([
            Animated.timing(clock, { toValue: 1, duration: POP_MS, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER }),
            Animated.timing(fade, { toValue: 1, duration: FADE_MS, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE_DRIVER }),
            Animated.timing(glide, { toValue: 0, duration: POP_MS * 0.45, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: NATIVE_DRIVER }),
        ]);
        animation.start();
        return () => animation.stop();
    }, [pet.animal, pet.version, reduceMotion, size, clock, fade, glide]);

    return (
        <Animated.View
            style={{
                opacity: fade,
                transform: [
                    { translateX: glide },
                    { translateY: size / 2 },
                    { scaleX: clock.interpolate(SQUASH_X) },
                    { scaleY: clock.interpolate(SQUASH_Y) },
                    { translateY: -size / 2 },
                ],
            }}
        >
            {children}
        </Animated.View>
    );
}

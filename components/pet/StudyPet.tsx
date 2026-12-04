import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Easing, Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { NATIVE_DRIVER } from '../../constants/motion';
import { useI18n } from '../../hooks/useI18n';
import PressableScale from '../PressableScale';
import { NO_HOVER_TINT_DATA } from '../../lib/webHover';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { keyframes, MotionCurve } from '../../lib/motion';
import { petAnimalName, petFrameFallback, type PetFrameKind, type PetMood, type StudyPet as StudyPetChoice } from '../../lib/pets';
import { CONFETTI_COLORS, ConfettiBit, PixelHeart, PixelZed } from './PetParticles';
import PetPop from './PetPop';
import { drawablePet, PetWear } from './PetSprite';
import { PET_FACE, PET_FRAMES } from './petAssets';

const CANVAS = 384;
const KINDS: PetFrameKind[] = ['base', 'blink', 'wave', 'love', 'sleep'];
const BREATH_MS = 3400;
const SLEEP_BREATH_MS = 4600;
const BLINK_MS = 4700;
const ZED_MS = 2800;

type Shot = 'pet' | 'hop' | 'goal';
const SHOT_MS: Record<Shot, number> = { pet: 1100, hop: 1300, goal: 1800 };
/** The frame a shot shows while it plays. */
const SHOT_FRAME: Record<Shot, PetFrameKind> = { pet: 'love', hop: 'wave', goal: 'love' };
const CONFETTI = 14;

const linear = Easing.linear;
const easeIn: readonly [number, number, number, number] = [0.55, 0, 1, 0.45];

/** A 0…1 clock read `offset` later, wrapping round: lets two particles share one loop out of step. */
function phase(clock: Animated.Value, offset: number) {
    if (offset === 0) return clock;
    const cut = 1 - offset;
    return clock.interpolate({ inputRange: [0, cut, cut + 1e-4, 1], outputRange: [offset, 1, 0, offset] });
}

const MOOD_TEXT: Record<PetMood, [string, string]> = {
    asleep: ['uyuyor', 'is asleep'],
    awake: ['uyanık', 'is awake'],
    studying: ['seninle çalışıyor', 'is studying with you'],
    proud: ['hedefe ulaştığın için mutlu', 'is happy you reached your goal'],
};

/**
 * The learner's study pet on the Kronometre. It breathes and blinks in place while the screen is in
 * front, sleeps before the day's first study, waves when a session starts, throws confetti when
 * the daily goal is first reached (mid-session too), and shows hearts when it is touched. Reduce
 * Motion keeps it still: only its pose changes.
 */
interface StudyPetProps {
    pet: StudyPetChoice;
    mood: PetMood;
    /** Today's study has reached the daily goal; its false-to-true change is celebrated once. */
    goalReached: boolean;
    goalMinutes: number;
    size: number;
    style?: StyleProp<ViewStyle>;
}

const samePet = (a: StudyPetChoice, b: StudyPetChoice) =>
    a.animal === b.animal && a.version === b.version && a.hat === b.hat && a.accessories.join() === b.accessories.join();

/** The stopwatch ticks every second; the pet only re-renders when what it shows changes. */
export default React.memo(StudyPet, (a, b) =>
    samePet(a.pet, b.pet) && a.mood === b.mood && a.goalReached === b.goalReached && a.goalMinutes === b.goalMinutes
    && a.size === b.size && a.style === b.style);

function StudyPet({ pet, mood, goalReached, goalMinutes, size, style }: StudyPetProps) {
    const { l } = useI18n();
    const reduceMotion = useReduceMotion();
    const wear = drawablePet(pet);
    const frames = PET_FRAMES[wear.animal]?.[wear.version] ?? PET_FRAMES.panda[1];
    const face = PET_FACE[wear.animal]?.[wear.version];

    const [focused, setFocused] = useState(true);
    const [appActive, setAppActive] = useState(AppState.currentState === 'active');
    useFocusEffect(useCallback(() => {
        setFocused(true);
        return () => setFocused(false);
    }, []));
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
        return () => subscription.remove();
    }, []);
    const moving = focused && appActive && !reduceMotion;

    // Idle loops: one linear clock each, interpolated natively.
    const breath = useRef(new Animated.Value(0)).current;
    const blink = useRef(new Animated.Value(0)).current;
    const zed = useRef(new Animated.Value(0)).current;
    const asleep = mood === 'asleep';
    useEffect(() => {
        if (!moving) return undefined;
        const loop = (value: Animated.Value, duration: number) => {
            value.setValue(0);
            return Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: linear, useNativeDriver: NATIVE_DRIVER }));
        };
        const loops = [loop(breath, asleep ? SLEEP_BREATH_MS : BREATH_MS)];
        if (asleep) loops.push(loop(zed, ZED_MS));
        else loops.push(loop(blink, BLINK_MS));
        loops.forEach((animation) => animation.start());
        return () => {
            loops.forEach((animation) => animation.stop());
            // Stopped for good (Reduce Motion, another screen): stand straight, eyes open.
            [breath, blink, zed].forEach((value) => value.setValue(0));
        };
    }, [moving, asleep, breath, blink, zed]);

    // One-shot reactions: a pose for a moment, a hop or nod, and their particles, on one clock.
    const shotClock = useRef(new Animated.Value(1)).current;
    const [shot, setShot] = useState<{ kind: Shot; id: number } | null>(null);
    const shotTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const play = useCallback((kind: Shot) => {
        if (shotTimer.current) clearTimeout(shotTimer.current);
        setShot({ kind, id: Date.now() });
        shotClock.stopAnimation();
        shotClock.setValue(0);
        Animated.timing(shotClock, { toValue: 1, duration: SHOT_MS[kind], easing: linear, useNativeDriver: NATIVE_DRIVER }).start();
        shotTimer.current = setTimeout(() => setShot(null), SHOT_MS[kind]);
    }, [shotClock]);
    useEffect(() => () => { if (shotTimer.current) clearTimeout(shotTimer.current); }, []);

    // A session starting (or resuming from a break) makes it wave. Not on first show.
    const previousMood = useRef(mood);
    useEffect(() => {
        const before = previousMood.current;
        previousMood.current = mood;
        if (before !== mood && mood === 'studying') play('hop');
    }, [mood, play]);

    // Study reaching the goal makes it celebrate, once, even mid-session; changing the goal does not.
    const previousGoal = useRef({ goalReached, goalMinutes });
    useEffect(() => {
        const before = previousGoal.current;
        previousGoal.current = { goalReached, goalMinutes };
        if (goalReached && !before.goalReached && before.goalMinutes === goalMinutes) {
            play('goal');
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        }
    }, [goalReached, goalMinutes, play]);

    const onPet = useCallback(() => {
        play('pet');
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }, [play]);

    const shown: PetFrameKind = shot ? SHOT_FRAME[shot.kind] : asleep ? 'sleep' : 'base';
    const visible = petFrameFallback(shown, (kind) => Boolean(frames[kind]));
    const blinks = visible === 'base' && Boolean(frames.blink) && moving;

    const motion = useMemo(() => {
        const lift = size * 0.012;
        const swell = asleep ? 0.03 : 0.018;
        const breathRange = Array.from({ length: 13 }, (_, i) => i / 12);
        const breathScale = breath.interpolate({ inputRange: breathRange, outputRange: breathRange.map((t) => 1 + (swell * (1 - Math.cos(t * Math.PI * 2))) / 2) });
        const blinkOpacity = blink.interpolate({ inputRange: [0, 0.9, 0.9001, 0.94, 0.9401, 1], outputRange: [0, 0, 1, 1, 0, 0] });
        let shotY: Animated.AnimatedInterpolation<number> | number = 0;
        if (shot && !reduceMotion) {
            const frames = shot.kind === 'pet'
                ? [{ at: 0.12, value: lift * 2 }, { at: 0.3, value: 0, curve: MotionCurve.easeInOut }, { at: 0.42, value: lift * 1.4 }, { at: 0.6, value: 0, curve: MotionCurve.easeInOut }]
                : [{ at: 0.18, value: -size * 0.09 }, { at: 0.34, value: 0, curve: easeIn }, { at: 0.46, value: -size * 0.035 }, { at: 0.58, value: 0, curve: easeIn }];
            shotY = shotClock.interpolate(keyframes(0, frames));
        }
        return { breathScale, blinkOpacity, shotY };
    }, [breath, blink, shotClock, shot, size, asleep, reduceMotion]);

    const scale = size / CANVAS;
    const headX = (face?.cx ?? CANVAS / 2) * scale;
    const headTop = (face?.headTop ?? CANVAS * 0.2) * scale;
    const heartSize = Math.max(12, size * 0.1);
    const travel = reduceMotion ? 0 : 1;

    // Built once per reaction, not on every render, so their native nodes stay attached mid-animation.
    const particles = useMemo(() => (
                <View style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, pointerEvents: 'none' }}>
                    {asleep && !shot ? [0, 0.5].map((offset, index) => {
                        const t = moving ? phase(zed, offset) : null;
                        const zSize = heartSize * (index === 0 ? 0.9 : 0.7);
                        return (
                            <Animated.View
                                key={offset}
                                style={{
                                    position: 'absolute',
                                    left: headX + size * 0.16 + index * size * 0.06,
                                    top: headTop - zSize,
                                    opacity: t ? t.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }) : index === 0 ? 1 : 0,
                                    transform: t ? [
                                        { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.2] }) },
                                        { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.06] }) },
                                    ] : [],
                                }}
                            >
                                <PixelZed size={zSize} />
                            </Animated.View>
                        );
                    }) : null}

                    {shot?.kind === 'pet' ? [-1, 0, 1].map((side, index) => {
                        const start = index * 0.14;
                        const opacity = shotClock.interpolate(keyframes(0, [
                            { at: start, value: 0 },
                            { at: start + 0.12, value: 1 },
                            { at: 0.7 + index * 0.08, value: 1 },
                            { at: 1, value: 0 },
                        ]));
                        const rise = shotClock.interpolate(keyframes(0, [{ at: start, value: 0 }, { at: 1, value: -size * 0.22 * travel }]));
                        return (
                            <Animated.View
                                key={`${shot.id}-${side}`}
                                style={{
                                    position: 'absolute',
                                    left: headX + side * size * 0.2 - heartSize / 2,
                                    top: headTop - heartSize * (side === 0 ? 1.2 : 0.6),
                                    opacity,
                                    transform: [{ translateY: rise }, { scale: side === 0 ? 1 : 0.8 }],
                                }}
                            >
                                <PixelHeart size={heartSize} />
                            </Animated.View>
                        );
                    }) : null}

                    {shot?.kind === 'goal' ? Array.from({ length: CONFETTI }, (_, index) => {
                        const angle = -Math.PI / 2 + ((index / (CONFETTI - 1)) - 0.5) * Math.PI * 1.3;
                        const reach = size * (0.32 + (index % 3) * 0.08) * travel;
                        const dx = Math.cos(angle) * reach;
                        const dy = Math.sin(angle) * reach;
                        const bit = Math.max(6, size * 0.045);
                        return (
                            <Animated.View
                                key={`${shot.id}-${index}`}
                                style={{
                                    position: 'absolute',
                                    left: headX - bit / 2,
                                    top: headTop,
                                    opacity: shotClock.interpolate(keyframes(0, [{ at: 0.08, value: 1 }, { at: 0.7, value: 1 }, { at: 1, value: 0 }])),
                                    transform: [
                                        { translateX: shotClock.interpolate(keyframes(0, [{ at: 0.4, value: dx }, { at: 1, value: dx * 1.15 }])) },
                                        { translateY: shotClock.interpolate(keyframes(0, [{ at: 0.4, value: dy }, { at: 1, value: dy + size * 0.35 * travel, curve: easeIn }])) },
                                        { rotate: shotClock.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(index % 2 ? 1 : -1) * 260 * travel}deg`] }) },
                                    ],
                                }}
                            >
                                <ConfettiBit size={bit} color={CONFETTI_COLORS[index % CONFETTI_COLORS.length]} />
                            </Animated.View>
                        );
                    }) : null}
                </View>
    ), [asleep, shot, moving, size, headX, headTop, heartSize, travel, zed, shotClock]);

    const name = petAnimalName(wear.animal, l);
    const [moodTr, moodEn] = MOOD_TEXT[mood];

    return (
        <PressableScale
            style={[{ width: size, height: size }, style]}
            onPress={onPet}
            // The pet has no box of its own: a square hover tint behind it would show one.
            {...(Platform.OS === 'web' ? { dataSet: NO_HOVER_TINT_DATA } : {})}
            accessibilityRole="button"
            accessibilityLabel={l(`${name}, çalışma arkadaşın, ${moodTr}`, `${name}, your study buddy, ${moodEn}`)}
            accessibilityHint={l('Sevmek için dokun.', 'Tap to pet it.')}
        >
            <PetPop pet={pet} size={size}>
                <Animated.View
                    style={{
                        width: size,
                        height: size,
                        transform: [
                            { translateY: motion.shotY },
                            { translateY: size / 2 },
                            { scaleY: motion.breathScale },
                            { translateY: -size / 2 },
                        ],
                    }}
                >
                    {KINDS.filter((kind) => frames[kind]).map((kind) => (
                        <Animated.Image
                            key={kind}
                            source={frames[kind]!}
                            style={{
                                position: 'absolute',
                                width: size,
                                height: size,
                                opacity: kind === visible ? 1 : kind === 'blink' && blinks ? motion.blinkOpacity : 0,
                            }}
                            resizeMode="contain"
                            accessibilityIgnoresInvertColors
                        />
                    ))}
                    <PetWear pet={pet} size={size} />
                </Animated.View>
            </PetPop>

            {particles}
        </PressableScale>
    );
}


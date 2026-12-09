import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { NATIVE_DRIVER } from '../../constants/motion';
import { OnboardingMotion, onboardingEase, useOnboardingPalette } from '../../constants/onboardingTheme';
import { useAppSettings, useAppSettingsActions } from '../../contexts/AppContext';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import {
    ONBOARDING_SCREENS,
    initialOnboardingAnswers,
    previousScreenIndex,
    type OnboardingAnswers,
    type OnboardingThemeMode,
} from '../../lib/onboarding';
import { saveOnboardingLook } from '../../lib/onboardingApply';
import type { StudyPet } from '../../lib/pets';
import { loadSettings } from '../../lib/settingsStore';
import { DemoCardScreen, QuestionTypeScreen, TimelineScreen } from './ScreensCards';
import { BranchFactsScreen, BranchScreen, DistanceScreen, ExamScreen, ScoreScreen, WelcomeIntroScreen } from './ScreensGoal';
import { GoalCardScreen, PlansScreen, PreparingScreen } from './ScreensPlan';
import { AccentScreen, CardTextScreen } from './ScreensLook';
import { DailyScreen, LookScreen, ReminderScreen } from './ScreensSetup';
import type { ScreenProps } from './screenProps';

export type OnboardingExit = 'decks' | 'catalog' | 'import' | 'editor' | 'signIn';

/**
 * One screen on its way in or out. It arrives from 24 points to the side while it fades in, and
 * leaves the other way in the same 320 ms; going back mirrors both. Under Reduce Motion the two
 * screens only cross-fade.
 */
function Transition({ leaving, direction, animateIn, onGone, children }: {
    leaving: boolean;
    /** 1 going forward, -1 going back. */
    direction: 1 | -1;
    animateIn: boolean;
    onGone: () => void;
    children: React.ReactNode;
}) {
    const reduceMotion = useReduceMotion();
    // 0 waiting at the side, 1 on screen, 2 gone to the other side.
    const place = useRef(new Animated.Value(animateIn ? 0 : 1)).current;
    const gone = useRef(onGone);
    gone.current = onGone;
    const duration = reduceMotion ? OnboardingMotion.reducedFade : OnboardingMotion.screen;

    useEffect(() => {
        const animation = Animated.timing(place, { toValue: leaving ? 2 : 1, duration, easing: onboardingEase, useNativeDriver: NATIVE_DRIVER });
        animation.start(({ finished }) => {
            if (finished && leaving) gone.current();
        });
        return () => animation.stop();
    }, [duration, leaving, place]);

    const shift = OnboardingMotion.screenShift * direction;
    return (
        <Animated.View
            pointerEvents={leaving ? 'none' : 'auto'}
            accessibilityElementsHidden={leaving}
            importantForAccessibility={leaving ? 'no-hide-descendants' : 'auto'}
            style={[
                StyleSheet.absoluteFill,
                {
                    opacity: place.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] }),
                    transform: [{ translateX: reduceMotion ? 0 : place.interpolate({ inputRange: [0, 1, 2], outputRange: [shift, 0, -shift] }) }],
                },
            ]}
        >
            {children}
        </Animated.View>
    );
}

/**
 * The first-run flow: eighteen screens with the bear, from the target branch to the plans. It keeps
 * its answers in memory until the "Planın kuruluyor" screen writes them, so leaving halfway changes
 * nothing but the appearance, and the next launch starts it over.
 */
export default function OnboardingFlow({ initialPet, offerSignIn, onExit }: {
    initialPet: StudyPet | null;
    offerSignIn: boolean;
    /** Leaves the flow for good. `pet` is null when the learner left before choosing one. */
    onExit: (exit: OnboardingExit, pet: StudyPet | null) => void;
}) {
    const palette = useOnboardingPalette();
    const { settings } = useAppSettings();
    const { refreshSettings, previewSettings } = useAppSettingsActions();
    const [answers, setAnswers] = useState<OnboardingAnswers>(() => initialOnboardingAnswers(settings.themeMode, initialPet, settings.accentColor));
    const [index, setIndex] = useState(0);
    const [direction, setDirection] = useState<1 | -1>(1);
    const [leavingIndex, setLeavingIndex] = useState<number | null>(null);
    const moved = useRef(false);

    const go = useCallback((target: number) => {
        setIndex((current) => {
            const bounded = Math.max(0, Math.min(ONBOARDING_SCREENS.length - 1, target));
            if (bounded === current) return current;
            moved.current = true;
            setDirection(bounded > current ? 1 : -1);
            setLeavingIndex(current);
            return bounded;
        });
    }, []);
    const set = useCallback((patch: Partial<OnboardingAnswers>) => setAnswers((current) => ({ ...current, ...patch })), []);
    const onTheme = useCallback((mode: OnboardingThemeMode) => {
        void saveOnboardingLook({ themeMode: mode }).then((saved) => { if (saved) refreshSettings(); });
    }, [refreshSettings]);
    const onAccent = useCallback((accentColor: string) => {
        void saveOnboardingLook({ accentColor }).then((saved) => { if (saved) refreshSettings(); });
    }, [refreshSettings]);
    // While a finger drags in the colour field the flow is recoloured without a save; the release
    // saves through `onAccent`.
    const onAccentPreview = useCallback((accentColor: string) => {
        previewSettings({ ...loadSettings(), accentColor });
    }, [previewSettings]);

    const render = (screenIndex: number) => {
        const props: ScreenProps = {
            answers,
            set,
            next: () => go(screenIndex + 1),
            back: () => go(previousScreenIndex(screenIndex)),
            progress: (screenIndex + 1) / ONBOARDING_SCREENS.length,
        };
        switch (ONBOARDING_SCREENS[screenIndex]) {
            case 'welcome':
                return <WelcomeIntroScreen {...props} onSkip={() => onExit('decks', null)} onSignIn={offerSignIn ? () => onExit('signIn', null) : undefined} />;
            case 'branch': return <BranchScreen {...props} />;
            case 'branchFacts': return <BranchFactsScreen {...props} />;
            case 'exam': return <ExamScreen {...props} />;
            case 'score': return <ScoreScreen {...props} />;
            case 'distance': return <DistanceScreen {...props} />;
            case 'card1': return <DemoCardScreen {...props} card={1} />;
            case 'card2': return <DemoCardScreen {...props} card={2} />;
            case 'timeline': return <TimelineScreen {...props} />;
            case 'questionType': return <QuestionTypeScreen {...props} />;
            case 'daily': return <DailyScreen {...props} />;
            case 'look': return <LookScreen {...props} onTheme={onTheme} />;
            case 'accent': return <AccentScreen {...props} onAccent={onAccent} onAccentPreview={onAccentPreview} />;
            case 'cardText': return <CardTextScreen {...props} cardZoomPercent={settings.cardZoomPercent} />;
            case 'reminder': return <ReminderScreen {...props} />;
            case 'preparing': return <PreparingScreen {...props} />;
            case 'goalCard': return <GoalCardScreen {...props} />;
            default: return <PlansScreen {...props} onFinish={(exit) => onExit(exit, answers.pet)} />;
        }
    };

    const shown = leavingIndex !== null && leavingIndex !== index ? [leavingIndex, index] : [index];
    return (
        <View style={[styles.root, { backgroundColor: palette.page }]}>
            {shown.map((screenIndex) => (
                <Transition
                    key={ONBOARDING_SCREENS[screenIndex]}
                    leaving={screenIndex !== index}
                    direction={direction}
                    animateIn={moved.current}
                    onGone={() => setLeavingIndex((current) => (current === screenIndex ? null : current))}
                >
                    {render(screenIndex)}
                </Transition>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, overflow: 'hidden' },
});

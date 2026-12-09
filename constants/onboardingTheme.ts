import { useMemo } from 'react';
import { Easing } from 'react-native';
import { ensureContrast, hexToOklch, oklchToHex } from '../lib/colorMath';
import { useIsDarkTheme, useThemeColors } from './theme';

/**
 * The first-run flow's own look ("Yontulmuş Yoldaş"): a warm paper page, ink outlines and one
 * accent (the app's turquoise, or the colour the learner picks in the flow). Only what can be
 * pressed has the 2-point edge under it; data cards lie flat. The flow
 * follows the app's light/dark choice, which its own Görünüm screen sets, with these two palettes.
 */
export interface OnboardingPalette {
    /** The page. */
    page: string;
    /** Tracks, disabled faces and the paper edge under the card stack. */
    pageDeep: string;
    ink: string;
    secondary: string;
    muted: string;
    divider: string;
    /** Cards, rows and the balloon. */
    surface: string;
    green: string;
    greenDeep: string;
    greenTint: string;
    /** The primary button's face and its edge. */
    button: string;
    buttonEdge: string;
    onGreen: string;
    disabledText: string;
    disabledEdge: string;
    /** The ring of an unchosen radio dot. */
    dotRing: string;
    /** The amount a chosen row's side note is tinted. */
    chosenNote: string;
    flame: string;
    flameIdle: string;
    /** The dark header of the goal card and what is written on it. */
    cardHead: string;
    onCardHead: string;
    onCardHeadSoft: string;
    cardHeadLabel: string;
    cardHeadRule: string;
    /** The soft shadow under the bear. */
    bearShadow: string;
    /** The sample notification, drawn as iOS draws one. */
    noticeSurface: string;
    noticeBorder: string;
    noticeText: string;
    noticeMuted: string;
    /** Swatches of the three appearance choices. */
    swatchLight: string;
    swatchDark: string;
    swatchRing: string;
    spinnerRing: string;
}

const LIGHT: OnboardingPalette = {
    page: '#f5f1e8',
    pageDeep: '#e9e4d7',
    ink: '#232a33',
    secondary: '#5a646f',
    muted: '#99a0a7',
    divider: '#dcd7ca',
    surface: '#fffefb',
    green: '#1f6f5c',
    greenDeep: '#16554a',
    greenTint: '#eef3f0',
    button: '#1f6f5c',
    buttonEdge: '#16554a',
    onGreen: '#ffffff',
    disabledText: '#8e949a',
    disabledEdge: '#cfcabd',
    dotRing: '#b9b6ab',
    chosenNote: '#16554a',
    flame: '#b9722c',
    flameIdle: '#b3b1a8',
    cardHead: '#232a33',
    onCardHead: '#ffffff',
    onCardHeadSoft: '#cfd4d9',
    cardHeadLabel: '#9fd0c2',
    cardHeadRule: 'rgba(255, 255, 255, 0.16)',
    bearShadow: 'rgba(35, 42, 51, 0.1)',
    noticeSurface: 'rgba(255, 255, 255, 0.82)',
    noticeBorder: 'rgba(35, 42, 51, 0.1)',
    noticeText: '#1c1c1e',
    noticeMuted: '#8a8a8e',
    swatchLight: '#f5f1e8',
    swatchDark: '#171b20',
    swatchRing: '#7d858d',
    spinnerRing: '#c9c5b9',
};

const DARK: OnboardingPalette = {
    ...LIGHT,
    page: '#171b20',
    pageDeep: '#2a3037',
    ink: '#e7eae4',
    secondary: '#a5adb5',
    muted: '#707982',
    divider: '#333b43',
    surface: '#20262d',
    green: '#3da58b',
    greenDeep: '#2a7f6a',
    greenTint: '#1c3530',
    button: '#2a8570',
    buttonEdge: '#1d5f50',
    disabledText: '#707982',
    disabledEdge: '#3a424a',
    dotRing: '#5b646d',
    chosenNote: '#7fd0ba',
    flame: '#e09a52',
    flameIdle: '#5b646d',
    cardHead: '#0f1317',
    bearShadow: 'rgba(0, 0, 0, 0.35)',
    noticeSurface: 'rgba(44, 50, 58, 0.9)',
    noticeBorder: 'rgba(255, 255, 255, 0.1)',
    noticeText: '#f2f2f7',
    noticeMuted: '#9a9aa0',
    spinnerRing: '#5b646d',
};

/** The four grade buttons of the two demo cards: face and edge, as on the study screen's order. */
export const ONBOARDING_GRADE_COLORS = {
    again: { face: '#c94139', edge: '#8f2a24' },
    hard: { face: '#b8680f', edge: '#804607' },
    good: { face: '#1f8a52', edge: '#135f37' },
    easy: { face: '#2b6eab', edge: '#1b4c79' },
} as const;

/**
 * The five-option demo question's marks, the colours the Multiple Choice note type's card draws
 * (lib/multipleChoiceNoteType.ts): the correct option green, a wrong pick red, each as an outline,
 * a light tint and a filled letter.
 */
export const ONBOARDING_OPTION_COLORS = {
    right: { line: '#1e8e3e', tint: 'rgba(30, 142, 62, 0.12)' },
    wrong: { line: '#d93025', tint: 'rgba(217, 48, 37, 0.10)' },
} as const;

const WHITE = '#ffffff';
/** White text keeps at least the contrast it has on the app's own accent (lib/accentTheme.ts). */
const MIN_ON_BUTTON_CONTRAST = 3.4;

/**
 * The palette with its one green swapped for the app's accent. `accent` and `accentLight` are the app theme's tokens, already fitted to the
 * light or dark page; the edges and the dark-page button are stepped from them along the same hue.
 */
export function paletteWithAccent(base: OnboardingPalette, accent: string, accentLight: string, isDark: boolean): OnboardingPalette {
    const { l, c, h } = hexToOklch(accent);
    const shade = (delta: number) => oklchToHex({ l: Math.max(0, Math.min(1, l + delta)), c, h });
    const deep = shade(isDark ? -0.12 : -0.07);
    const button = isDark ? ensureContrast(deep, WHITE, MIN_ON_BUTTON_CONTRAST) : ensureContrast(accent, WHITE, MIN_ON_BUTTON_CONTRAST);
    const buttonL = hexToOklch(button).l;
    return {
        ...base,
        green: accent,
        greenDeep: deep,
        greenTint: accentLight,
        button,
        buttonEdge: oklchToHex({ l: Math.max(0, buttonL - 0.08), c, h }),
        chosenNote: isDark ? shade(0.1) : deep,
        cardHeadLabel: oklchToHex({ l: 0.83, c: Math.min(c, 0.07), h }),
    };
}

/**
 * The flow's colours: the paper palette with its green replaced by the app's accent, which is the
 * app's own turquoise until the learner picks another on the flow's colour screen.
 */
export function useOnboardingPalette(): OnboardingPalette {
    const isDark = useIsDarkTheme();
    const colors = useThemeColors();
    return useMemo(
        () => paletteWithAccent(isDark ? DARK : LIGHT, colors.accent, colors.accentLight, isDark),
        [colors.accent, colors.accentLight, isDark],
    );
}

/** Durations of the flow, in milliseconds, as designed in the prototype. */
export const OnboardingMotion = {
    /** One screen leaving while the next slides 24 points in. */
    screen: 320,
    screenShift: 24,
    /** A new sentence in the bear's balloon. */
    balloon: 200,
    /** A button sinking onto its edge. */
    sink: 80,
    /** The answer opening under the question. */
    reveal: 260,
    /** The grade buttons arriving once the answer is open. */
    grades: 200,
    gradesDelay: 80,
    /** How long the bear's reaction stays before the next card. */
    gradePause: 1100,
    /** Progress bar and fill bars. */
    progress: 300,
    fill: 500,
    /** The dashed gap on the score ruler, and the wait before it. */
    ruler: 450,
    rulerDelay: 150,
    rulerDot: 250,
    /** The card tokens travelling along the timeline. */
    timeline: 600,
    timelineStart: 300,
    timelineStagger: 120,
    /** The countdown card appearing under the exam choice. */
    counterCard: 220,
    countUp: 600,
    countUpShort: 450,
    /** Each line of "Planın kuruluyor", then the pause before the goal card. */
    planStep: 430,
    planDone: 800,
    spinnerTurn: 700,
    /** The bear's wave (two frames) and blink. */
    waveFrame: 260,
    waveFrames: 6,
    blinkEvery: 3400,
    blink: 150,
    /** Cross-fade used instead of every move under Reduce Motion. */
    reducedFade: 150,
} as const;

/** The prototype's one curve: a quick start that settles without overshoot. */
export const onboardingEase = Easing.bezier(0.2, 0.7, 0.2, 1);

export const OnboardingLayout = {
    gutter: 20,
    /** The column never grows past a phone's width on a desktop window. */
    maxWidth: 430,
    border: 1.5,
    edge: 2,
    radius: 14,
    cardRadius: 16,
} as const;

import React, { createContext, useContext, useMemo } from 'react';
import { Platform, useColorScheme, type ColorSchemeName } from 'react-native';
import { applyAccent } from '../lib/accentTheme';
import {
    applyThemePersonalization,
    DEFAULT_THEME_PERSONALIZATION,
    normalizeThemePersonalization,
    type ThemePersonalization,
} from '../lib/themePalettes';

export type ColorScheme = typeof LightColors;
export type ThemeMode = 'system' | 'light' | 'dark';
export type { ThemePersonalization } from '../lib/themePalettes';

/** Theme selection is user-facing and applied live throughout theme-aware screens. */
export const DARK_MODE_UI_ENABLED = true;

const LightColors = {
    bgPrimary: '#f3f5f6',
    bgSecondary: '#f8f9fa',
    bgCard: '#ffffff',
    bgSidebar: '#ffffff',
    bgInput: '#f1f3f4',
    border: '#dde1e4',
    borderLight: '#e9ecee',

    textPrimary: '#24292c',
    textSecondary: '#596166',
    textMuted: '#858d92',

    accent: '#14998a',
    accentLight: '#e4f4f1',
    accentHover: '#0e8275',

    btnAgain: '#c94139',
    btnAgainBg: '#fcecea',
    btnHard: '#b8680f',
    btnHardBg: '#fcf1e3',
    btnGood: '#1f8a52',
    btnGoodBg: '#e6f4ec',
    btnEasy: '#2b6eab',
    btnEasyBg: '#e8f0f8',

    badgeNew: '#2b6eab',
    badgeNewBg: '#e3edf7',
    badgeLearn: '#c0650f',
    badgeLearnBg: '#fcf1e3',
    badgeReview: '#1f8a52',
    badgeReviewBg: '#e4f3ea',
    // The Browser row's card state, written as a quiet label over the question: the badge hues
    // pulled toward the text greys so the word sits with the row instead of shouting over it.
    // Text that is there but asks for nothing, such as a zero count: dimmer than textMuted,
    // as a solid colour rather than opacity (which drifts with what is underneath).
    textFaint: '#b4bbbf',
    stateLabelLearn: '#a5672a',
    stateLabelReview: '#3f7d5d',

    streak: '#e8761a',
    streakBg: '#fdf0e4',
    // The Kronometre's study tools button and cards: an orange dark enough for white text.
    studyTool: '#d9661a',


    // Statistics charts. Card states keep the colours Anki gives them (new blue, learning orange,
    // relearning red, young and mature green), stepped per theme and checked as a set: every pair
    // that sits side by side in a stack stays apart under colour-blindness simulation (ΔE ≥ 8)
    // and with full colour vision (ΔE ≥ 15).
    chartNew: '#2f7fc1',
    chartLearn: '#e08a1e',
    chartRelearn: '#d1453b',
    chartYoung: '#6cc28a',
    chartMature: '#1f7a4a',
    chartFiltered: '#8a63c9',
    chartGood: '#27864e',

    // The reviewer's card panel: a white card on the grey page, as every other card is.
    reviewerCard: '#ffffff',
    reviewerCardBorder: '#e1e5e8',
    // Cloze deletions: the blue catalog cards use, which sits with the green palette, and the
    // tint that marks a deletion still hidden on the question side of any cloze card.
    clozeText: '#1d5fa6',
    clozeTint: 'rgba(29, 95, 166, 0.12)',

    // Roles for chrome that is not a grade or a card state. They keep the values screens used to
    // borrow from the answer buttons and badges, so a Delete stays red if Again ever changes.
    danger: '#c94139',
    dangerBg: '#fcecea',
    warning: '#b8680f',
    warningBg: '#fcf1e3',
    success: '#1f8a52',
    successBg: '#e6f4ec',
    info: '#2b6eab',
    infoBg: '#e3edf7',
    /** Text and icons drawn on an accent or danger fill. */
    onAccent: '#ffffff',
    /** The marked-note star. */
    marked: '#f59e0b',
    /** The chosen segment of a segmented control, raised above its track. */
    segmentSelected: '#ffffff',
    /** Dimming behind a dialog or bottom sheet. */
    scrim: 'rgba(0, 0, 0, 0.4)',
    /** Lighter dimming behind a popover or side menu that stays tied to the screen under it. */
    scrimLight: 'rgba(0, 0, 0, 0.22)',
    /** Dimming behind a speed-dial menu whose labels sit directly on it. */
    scrimStrong: 'rgba(0, 0, 0, 0.6)',
    /** The tint a mouse pointer lays over the control under it (web with a mouse only). */
    hoverOverlay: 'rgba(0, 0, 0, 0.045)',
    /** A list row under the finger (or a held mouse button), as an iPhone table row highlights. */
    rowPressed: '#eceff1',

    white: '#ffffff',
    transparent: 'transparent',
};

const DarkColors: ColorScheme = {
    bgPrimary: '#000000',
    bgSecondary: '#0c0e0f',
    bgCard: '#161a1c',
    bgSidebar: '#0c0e0f',
    bgInput: '#1e2326',
    border: '#30373b',
    borderLight: '#262c2f',

    textPrimary: '#eef1f2',
    textSecondary: '#b3bbbf',
    textMuted: '#858e93',

    accent: '#2db3a3',
    accentLight: '#10302c',
    accentHover: '#45c5b6',

    btnAgain: '#e5574d',
    btnAgainBg: '#3a1d1b',
    btnHard: '#e3953a',
    btnHardBg: '#382916',
    btnGood: '#3cb874',
    btnGoodBg: '#163222',
    btnEasy: '#5aa2e0',
    btnEasyBg: '#172a3d',

    badgeNew: '#5aa2e0',
    badgeNewBg: '#1a2b3d',
    badgeLearn: '#e3953a',
    badgeLearnBg: '#382916',
    badgeReview: '#3cb874',
    badgeReviewBg: '#163222',
    textFaint: '#545c60',
    stateLabelLearn: '#c9a37c',
    stateLabelReview: '#8ab89f',

    streak: '#f0904a',
    streakBg: '#382617',
    studyTool: '#d9661a',

    chartNew: '#3a84ca',
    chartLearn: '#d08000',
    chartRelearn: '#af2934',
    chartYoung: '#54a863',
    chartMature: '#137738',
    chartFiltered: '#9470cd',
    chartGood: '#1d7d3e',

    reviewerCard: '#121618',
    reviewerCardBorder: '#262c30',
    clozeText: '#5aa9f0',
    clozeTint: 'rgba(90, 169, 240, 0.16)',

    danger: '#e5574d',
    dangerBg: '#3a1d1b',
    warning: '#e3953a',
    warningBg: '#382916',
    success: '#3cb874',
    successBg: '#163222',
    info: '#5aa2e0',
    infoBg: '#1a2b3d',
    onAccent: '#ffffff',
    marked: '#f59e0b',
    // On a dark track the card colour is darker than the track itself; the border tone lifts the
    // chosen segment instead of sinking it.
    segmentSelected: '#30373b',
    scrim: 'rgba(0, 0, 0, 0.4)',
    scrimLight: 'rgba(0, 0, 0, 0.22)',
    scrimStrong: 'rgba(0, 0, 0, 0.6)',
    hoverOverlay: 'rgba(255, 255, 255, 0.06)',
    rowPressed: '#22282b',

    white: '#ffffff',
    transparent: 'transparent',
};

// Default export for backward compatibility — light theme. Screens that have not yet
// been migrated to useThemeColors() will keep rendering the light palette regardless
// of the user's theme preference.
export const Colors = LightColors;

const ThemeColorsContext = createContext<ColorScheme>(LightColors);
const ThemeIsDarkContext = createContext<boolean>(false);
const ThemePersonalizationContext = createContext<ThemePersonalization>(DEFAULT_THEME_PERSONALIZATION);

export function resolveThemeColors(
    mode: ThemeMode,
    systemScheme: ColorSchemeName,
    accent?: string,
    personalization?: ThemePersonalization,
): { colors: ColorScheme; isDark: boolean } {
    const effective = mode === 'system' ? systemScheme : mode;
    const isDark = effective === 'dark';
    // The accent colour tints the default look; a chosen theme style (palette, solid, custom,
    // animated) then sets its own colours on top of it.
    const accented = applyAccent(isDark ? DarkColors : LightColors, accent, isDark);
    const colors = applyThemePersonalization(accented, isDark, personalization);
    return { colors, isDark };
}

/**
 * Wraps the app and resolves the user's `themeMode` preference ('system' | 'light' | 'dark')
 * against the OS color scheme, applies the chosen accent colour (lib/accentTheme.ts) and then
 * `themePersonalization` (curated palette, solid color, custom gradient color, or animated theme,
 * lib/themePalettes.ts), feeding the result to useThemeColors() below. Must sit inside AppProvider
 * (needs the persisted settings) and outside anything that calls useThemeColors().
 */
export function ThemeColorsProvider({
    mode,
    accent,
    personalization,
    children,
}: {
    mode: ThemeMode;
    accent?: string;
    personalization?: ThemePersonalization;
    children: React.ReactNode;
}) {
    const systemScheme = useColorScheme();
    const normalized = React.useMemo(
        () => normalizeThemePersonalization(personalization),
        [personalization],
    );
    // One palette object per choice: every themed screen memoises its styles on it.
    const { colors, isDark } = React.useMemo(
        () => resolveThemeColors(mode, systemScheme, accent, normalized),
        [accent, mode, systemScheme, normalized],
    );
    return React.createElement(
        ThemePersonalizationContext.Provider,
        { value: normalized },
        React.createElement(
            ThemeIsDarkContext.Provider,
            { value: isDark },
            React.createElement(ThemeColorsContext.Provider, { value: colors }, children),
        ),
    );
}

/** Hook that returns the color palette for the current theme (preference + system fallback). */
export function useThemeColors(): ColorScheme {
    return useContext(ThemeColorsContext);
}

/**
 * Whether the resolved theme is dark. Card rendering needs the answer as a boolean, not as a
 * palette: Anki hands note types `nightMode night_mode` classes and lets their own stylesheet
 * decide, so an imported deck themes itself instead of being recoloured from outside.
 */
export function useIsDarkTheme(): boolean {
    return useContext(ThemeIsDarkContext);
}

/** Returns the active normalized theme personalization (palette, solid, custom, animated, or default). */
export function useThemePersonalization(): ThemePersonalization {
    return useContext(ThemePersonalizationContext);
}

export const Spacing = {
    /** A hairline gap: between an icon and its caption, or two stacked lines of one label. */
    xxs: 2,
    xs: 4,
    /** Six points: the tight inner padding of chips, badges and toolbar cells. */
    s6: 6,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
};

/** The corner scale. Screens use the roles built on it (`Radius` in components/ui/tokens). */
export const BorderRadius = {
    sm: 8,
    md: 12,
    lg: 16,
    full: 9999,
};

export const FontSize = {
    /** The smallest text the app draws; nothing on iPhone goes under 11 points. */
    xs: 11,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 22,
    xxxl: 28,
    title: 32,
};

interface DropShadow {
    /** Horizontal offset in points; negative casts the shadow to the left. */
    x?: number;
    /** Vertical offset in points. */
    y: number;
    /** Blur radius in points. */
    blur: number;
    /** Opacity of the black shadow, 0–1. */
    opacity: number;
    /** Android's elevation, kept for parity with the shadow's weight. */
    elevation?: number;
}

/**
 * A black drop shadow in the form each platform draws: React Native's shadow props natively and
 * `boxShadow` on web, where react-native-web draws the same shadow but warns on every shadow* prop.
 */
export function dropShadow({ x = 0, y, blur, opacity, elevation }: DropShadow) {
    return Platform.select({
        web: { boxShadow: `${x}px ${y}px ${blur}px rgba(0, 0, 0, ${opacity})` },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: x, height: y },
            shadowOpacity: opacity,
            shadowRadius: blur,
            ...(elevation === undefined ? {} : { elevation }),
        },
    });
}

/**
 * The same shadow cast by a drawn outline (an SVG) instead of a box. Natively a view with no
 * background casts its shadow from what it draws; on web a CSS drop-shadow filter follows the
 * drawing where boxShadow would cast a rectangle. The filter's blur is a standard deviation, half
 * the blur radius boxShadow takes.
 */
export function outlineDropShadow({ x = 0, y, blur, opacity }: DropShadow) {
    return Platform.select({
        web: { filter: `drop-shadow(${x}px ${y}px ${blur / 2}px rgba(0, 0, 0, ${opacity}))` },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: x, height: y },
            shadowOpacity: opacity,
            shadowRadius: blur,
        },
    });
}

const LG_SHADOW: DropShadow = { y: 6, blur: 18, opacity: 0.1, elevation: 6 };

// Shadows only lift what floats (menus, sheets, the FAB) or separate a white card from the
// grey page; they stay soft enough that a hairline border does most of the work.
export const Shadows = {
    sm: dropShadow({ y: 1, blur: 2, opacity: 0.05, elevation: 1 }),
    md: dropShadow({ y: 2, blur: 6, opacity: 0.06, elevation: 3 }),
    lg: dropShadow(LG_SHADOW),
    /** `lg` cast by a drawn outline: the deck list's dock, whose top edge dips around its ＋. */
    lgOutline: outlineDropShadow(LG_SHADOW),
};

import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, useWindowDimensions } from 'react-native';
import { combinedTextScale, effectiveTextMultiplier, scaleTextStyle } from '../lib/textScale';
import { upperCaseActive } from '../lib/i18n';

/**
 * Text and TextInput drawn at the learner's text size: the in-app step (Settings → General → Text
 * size) times the system's (iOS Settings → Display → Text Size), up to `MAX_TEXT_SCALE`. Screens
 * import these instead of React Native's, keep their fixed styles, and get the size;
 * `lib/appText.test.ts` keeps it that way.
 *
 * The system size is applied here and not by React Native (`allowFontScaling={false}` on every
 * native text), so one rule holds for both: large type grows less than body copy, nothing is drawn
 * under 11 points, and a layout that asks `useLayoutTextScale` hears the size text really has.
 *
 * `allowFontScaling={false}` opts a Text out of both the in-app and the system text size, as it
 * does in React Native. `maxFontSizeMultiplier` caps the two together: geometry drawn around a
 * fixed number of glyphs (a calendar day, a badge) uses it instead of guessing at wrap points.
 */

type TextScale = {
    multiplier: number;
    /** Inside another Text, where a missing `fontSize` means the parent's, not the default. */
    nested: boolean;
};

const TextScaleContext = createContext<TextScale>({ multiplier: 1, nested: false });

/**
 * `multiplier` is the in-app step; the system text size comes on top of it, except in a picture of
 * a screen (`ignoreSystemSize`), which keeps its proportions.
 */
export function TextScaleProvider({ multiplier: step, ignoreSystemSize = false, children }: {
    multiplier: number;
    ignoreSystemSize?: boolean;
    children?: React.ReactNode;
}) {
    const { fontScale, width } = useWindowDimensions();
    const multiplier = combinedTextScale(step, ignoreSystemSize ? 1 : fontScale, width);
    const value = useMemo<TextScale>(() => ({ multiplier, nested: false }), [multiplier]);
    return <TextScaleContext.Provider value={value}>{children}</TextScaleContext.Provider>;
}

/**
 * Caps the text size of a bar whose height and controls are fixed: a header's title and buttons, a
 * dialog's action row. iOS stops its own bars at about this size too, and the text a learner reads
 * keeps growing under them.
 */
export function TextScaleCap({ max = BAR_TEXT_CAP, children }: { max?: number; children?: React.ReactNode }) {
    const { multiplier, nested } = useContext(TextScaleContext);
    const capped = Math.min(multiplier, max);
    const value = useMemo<TextScale>(() => ({ multiplier: capped, nested }), [capped, nested]);
    return <TextScaleContext.Provider value={value}>{children}</TextScaleContext.Provider>;
}

/** The app's own largest step: a bar is as large as it was designed for, never larger. */
export const BAR_TEXT_CAP = 1.3;

/**
 * How much larger than designed text is drawn here; 1 means the designed size. Geometry that has
 * to hold a known piece of text, like a table column, grows by this.
 */
export function useLayoutTextScale(): number {
    return useContext(TextScaleContext).multiplier;
}

const NO_TRANSFORM = { textTransform: 'none' } as const;

/**
 * The capitals of plain text styled `textTransform: 'uppercase'`, or null for anything else. iOS
 * applies that style without a language, so "Hedefin" came out "HEDEFIN"; written in capitals here,
 * it reads "HEDEFİN" on every platform.
 */
function capitals(style: { textTransform?: string } | undefined, children: React.ReactNode): string | null {
    if (style?.textTransform !== 'uppercase') return null;
    const parts = React.Children.toArray(children);
    if (!parts.every((part) => typeof part === 'string' || typeof part === 'number')) return null;
    return upperCaseActive(parts.join(''));
}

export type Text = NativeText;
type TextProps = React.ComponentPropsWithRef<typeof NativeText>;

export function Text(props: TextProps) {
    const scale = useContext(TextScaleContext);
    const own = effectiveTextMultiplier(scale.multiplier, props.allowFontScaling, props.maxFontSizeMultiplier);
    const inner = useMemo<TextScale>(() => ({ multiplier: own, nested: true }), [own]);
    // Keep this tree stable at every step: inserting a provider only above/below 1 remounts
    // native text and everything nested in it, losing selection and doing a second layout pass.
    const flat = StyleSheet.flatten(props.style);
    const patch = own === 1 ? null : scaleTextStyle(flat, own, scale.nested);
    const upper = capitals(flat, props.children);
    const base = upper === null ? props.style : [props.style, NO_TRANSFORM];
    return (
        <TextScaleContext.Provider value={inner}>
            <NativeText
                lineBreakStrategyIOS="push-out"
                {...props}
                style={patch ? [base, patch] : base}
                allowFontScaling={false}
                maxFontSizeMultiplier={undefined}
            >
                {upper ?? props.children}
            </NativeText>
        </TextScaleContext.Provider>
    );
}

export type TextInput = NativeTextInput;
type TextInputProps = React.ComponentPropsWithRef<typeof NativeTextInput>;

export function TextInput(props: TextInputProps) {
    const { multiplier } = useContext(TextScaleContext);
    const own = effectiveTextMultiplier(multiplier, props.allowFontScaling, props.maxFontSizeMultiplier);
    const patch = own === 1 ? null : scaleTextStyle(StyleSheet.flatten(props.style), own);
    return (
        <NativeTextInput
            {...props}
            style={patch ? [props.style, patch] : props.style}
            allowFontScaling={false}
            maxFontSizeMultiplier={undefined}
        />
    );
}

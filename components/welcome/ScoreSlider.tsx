import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { OnboardingLayout, useOnboardingPalette } from '../../constants/onboardingTheme';

const THUMB = 28;

/**
 * The mock-score slider: a green track up to a round thumb. A touch anywhere on it moves the thumb
 * there and a drag follows the finger; VoiceOver steps it one point at a time.
 */
export default function ScoreSlider({ value, min, max, step = 1, onChange, dimmed = false, label }: {
    value: number;
    min: number;
    max: number;
    /** The slider snaps to multiples of this. */
    step?: number;
    onChange: (value: number) => void;
    /** Drawn faint while "no score yet" is chosen; touching it brings the score back. */
    dimmed?: boolean;
    label: string;
}) {
    const palette = useOnboardingPalette();
    const [width, setWidth] = useState(0);
    const live = useRef({ width, min, max, step, onChange });
    live.current = { width, min, max, step, onChange };

    // Children take no touches, so a touch's x is always in the track's own coordinates; a drag
    // then follows from where it began.
    const startX = useRef(0);
    const responder = useMemo(() => {
        const moveTo = (x: number) => {
            const { width: w, min: lo, max: hi, step: by, onChange: change } = live.current;
            if (w <= THUMB) return;
            const share = Math.max(0, Math.min(1, (x - THUMB / 2) / (w - THUMB)));
            change(lo + Math.round((share * (hi - lo)) / by) * by);
        };
        return PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: (event) => {
                startX.current = event.nativeEvent.locationX;
                moveTo(startX.current);
            },
            onPanResponderMove: (_event, gesture) => moveTo(startX.current + gesture.dx),
        });
    }, []);

    const share = (value - min) / (max - min);
    const thumbLeft = width > THUMB ? share * (width - THUMB) : 0;
    return (
        <View
            {...responder.panHandlers}
            onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
            style={[styles.root, dimmed && styles.dimmed]}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={label}
            // Without a text iOS speaks now / (max - min) as a percentage: 55 on a 40-80 slider read "138%".
            accessibilityValue={{ min, max, now: value, text: String(value) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(event) => {
                if (event.nativeEvent.actionName === 'increment') onChange(Math.min(max, value + step));
                if (event.nativeEvent.actionName === 'decrement') onChange(Math.max(min, value - step));
            }}
        >
            <View style={[styles.track, { backgroundColor: palette.pageDeep }]} pointerEvents="none">
                <View style={[styles.filled, { backgroundColor: palette.green, width: thumbLeft + THUMB / 2 }]} />
            </View>
            <View
                pointerEvents="none"
                style={[styles.thumbEdge, { left: thumbLeft, backgroundColor: palette.ink }]}
            />
            <View
                pointerEvents="none"
                style={[styles.thumb, { left: thumbLeft, backgroundColor: palette.surface, borderColor: palette.ink }]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: { height: 44, justifyContent: 'center' },
    dimmed: { opacity: 0.4 },
    track: { height: 8, borderRadius: 999, overflow: 'hidden' },
    filled: { height: '100%', borderRadius: 999 },
    thumb: { position: 'absolute', top: 8, width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: OnboardingLayout.border },
    thumbEdge: { position: 'absolute', top: 8 + OnboardingLayout.edge, width: THUMB, height: THUMB, borderRadius: THUMB / 2 },
});

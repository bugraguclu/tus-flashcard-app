import { useEffect, useRef, useState } from 'react';
import {
    View,
    useWindowDimensions,
} from 'react-native';
import { Text } from '../AppText';
import { SettingAnchor } from './SettingAnchor';
import type { SettingsStyles } from './settingsStyles';
import { useI18n } from '../../hooks/useI18n';
import type {
    ReviewTapZone,
} from '../../lib/types';
import BoundedIntegerInput, { type BoundedIntegerInputHandle } from '../BoundedIntegerInput';
import { SegmentedControl } from '../ui/Choice';
import { Stepper } from '../ui/Stepper';
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, RefreshIcon } from '../ui/icons';

import {
    normalizeSwipeSensitivity,
} from '../../lib/reviewerTouchControls';

export type GestureSettingKey = 'swipeLeftAction' | 'swipeRightAction' | 'swipeUpAction' | 'swipeDownAction';
export type SwipeDirection = 'left' | 'right' | 'up' | 'down';
export type TapSide = 'question' | 'answer';
/** Shown as the swipe preset while the directions match neither preset; no segment is chosen. */
export const CUSTOM_SWIPE_LAYOUT = 'custom';
export type GesturePickerTarget =
    | { kind: 'swipe'; field: GestureSettingKey }
    | { kind: 'tap'; side: TapSide; zone: ReviewTapZone };

/** A setting with a few short options: its label and summary over a segmented control. */
export function ChoiceRow<T extends string>({ label, summary, value, options, onChange, styles }: {
    label: string;
    summary?: string;
    value: T;
    options: Array<{ value: T; label: string }>;
    onChange: (value: T) => void;
    styles: SettingsStyles;
}) {
    return (
        <SettingAnchor names={[label]}>
            <View style={styles.block}>
                <View style={styles.blockCopy}>
                    <Text style={styles.label}>{label}</Text>
                    {summary ? <Text style={styles.summary}>{summary}</Text> : null}
                </View>
                <SegmentedControl fill options={options} value={value} onChange={onChange} accessibilityLabel={label} />
            </View>
        </SettingAnchor>
    );
}

export function StepperRow({ label, summary, value, suffix, minimumDigits, step, min, max, wrap = false, inline = false, onChange, styles }: {
    label: string;
    summary?: string;
    value: number;
    suffix?: string;
    minimumDigits?: number;
    step: number;
    min: number;
    max: number;
    wrap?: boolean;
    inline?: boolean;
    onChange: (value: number) => void;
    styles: SettingsStyles;
}) {
    const { l } = useI18n();
    const { width } = useWindowDimensions();
    const summaryBelow = inline && width < 480;
    const inputRef = useRef<BoundedIntegerInputHandle>(null);

    return (
        <SettingAnchor names={[label]}>
        <View style={styles.block}>
            <View style={inline ? styles.inlineStepperLayout : styles.stackedStepperLayout}>
                <View style={inline ? styles.inlineStepperCopy : styles.blockCopy}>
                    <Text style={styles.label}>{label}</Text>
                    {summary && !summaryBelow ? <Text style={styles.summary}>{summary}</Text> : null}
                </View>
                <Stepper
                    onDecrement={() => inputRef.current?.stepBy(-step)}
                    onIncrement={() => inputRef.current?.stepBy(step)}
                    decrementLabel={`${label} ${l('azalt', 'decrease')}`}
                    incrementLabel={`${label} ${l('artır', 'increase')}`}
                    style={inline ? styles.inlineStepper : styles.stackedStepper}
                >
                    <BoundedIntegerInput
                        ref={inputRef}
                        bare
                        value={value}
                        min={min}
                        max={max}
                        wrap={wrap}
                        suffix={suffix}
                        minimumDigits={minimumDigits}
                        onChange={onChange}
                        accessibilityLabel={label}
                    />
                </Stepper>
            </View>
            {summary && summaryBelow ? <Text style={styles.summary}>{summary}</Text> : null}
        </View>
        </SettingAnchor>
    );
}

/** The direction of a swipe, for its row. */
export function SwipeDirectionIcon({ direction, color }: { direction: SwipeDirection; color: string }) {
    const Arrow = { left: ArrowLeftIcon, right: ArrowRightIcon, up: ArrowUpIcon, down: ArrowDownIcon }[direction];
    return <Arrow color={color} size={22} />;
}

/** ↺, for putting something back the way it was. */
export function RestoreIcon({ color, size = 22, styles }: { color: string; size?: number; styles: SettingsStyles }) {
    return (
        <View style={styles.mirrored}>
            <RefreshIcon color={color} size={size} />
        </View>
    );
}

export function SwipeSensitivitySlider({ value, onChange, label, summary, styles }: {
    value: number;
    onChange: (value: number) => void;
    label: string;
    summary: string;
    styles: SettingsStyles;
}) {
    const { l } = useI18n();
    const normalized = normalizeSwipeSensitivity(value);
    const [draft, setDraft] = useState(normalized);
    const [trackWidth, setTrackWidth] = useState(1);

    useEffect(() => setDraft(normalized), [normalized]);

    const valueAt = (locationX: number) => normalizeSwipeSensitivity(
        1 + (Math.max(0, Math.min(trackWidth, locationX - 10)) / trackWidth) * 199,
    );
    const commit = (next: number) => {
        setDraft(next);
        onChange(next);
    };
    const ratio = (draft - 1) / 199;
    const percent = l(`%${draft}`, `${draft}%`);

    return (
        <SettingAnchor names={[label]}>
        <View style={styles.block}>
            <View style={styles.blockCopy}>
                <View style={styles.swipeSensitivityHeader}>
                    <Text style={styles.label}>{label}</Text>
                    <Text style={styles.swipeSensitivityValue}>{percent}</Text>
                </View>
                <Text style={styles.summary}>{summary}</Text>
            </View>
            <View
                style={styles.swipeSliderTouchTarget}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={(event) => setDraft(valueAt(event.nativeEvent.locationX))}
                onResponderMove={(event) => setDraft(valueAt(event.nativeEvent.locationX))}
                onResponderRelease={(event) => commit(valueAt(event.nativeEvent.locationX))}
                onResponderTerminate={() => setDraft(normalized)}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={label}
                accessibilityValue={{ min: 1, max: 200, now: draft, text: percent }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(event) => {
                    if (event.nativeEvent.actionName === 'increment') commit(normalizeSwipeSensitivity(draft + 10));
                    if (event.nativeEvent.actionName === 'decrement') commit(normalizeSwipeSensitivity(draft - 10));
                }}
            >
                <View
                    style={[styles.swipeSliderTrack, { pointerEvents: 'none' }]}
                    onLayout={(event) => setTrackWidth(Math.max(1, event.nativeEvent.layout.width))}
                >
                    <View style={[styles.swipeSliderFill, { width: `${ratio * 100}%` }]} />
                    <View style={[styles.swipeSliderThumb, { left: `${ratio * 100}%` }]} />
                </View>
            </View>
        </View>
        </SettingAnchor>
    );
}

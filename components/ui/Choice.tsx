import React, { useEffect, useRef, useState } from 'react';
import {
    type AccessibilityActionEvent,
    type AccessibilityActionInfo,
    Animated,
    type LayoutRectangle,
    Pressable,
    type StyleProp,
    StyleSheet,
    type TextStyle,
    TouchableOpacity,
    View,
    type ViewStyle,
} from 'react-native';
import { BAR_TEXT_CAP, Text, useLayoutTextScale } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { MotionDuration, MotionEasing, NATIVE_DRIVER, PRESS_OPACITY } from '../../constants/motion';
import { useCrampedText } from '../../hooks/useCrampedText';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { fitCaptionFontSize } from '../../lib/captionFit';
import { focusFaceProps } from './focusFace';
import { CheckIcon, CloseIcon, MinusIcon } from './icons';
import { DISABLED_OPACITY, HIT_TARGET, Radius, Shadow, Type } from './tokens';

/**
 * Picking among options: chips, the segmented control, checkboxes and the tick that marks the
 * chosen row of a list.
 */

interface ChipProps {
    label: string;
    selected?: boolean;
    onPress?: () => void;
    /** Shows a trailing × that removes the filter the chip stands for. */
    onRemove?: () => void;
    removeLabel?: string;
    /** A small icon before the label, e.g. a flag. */
    icon?: React.ReactNode;
    disabled?: boolean;
    /**
     * How the chip speaks: a `button` that is selected (a filter), a `radio` of a set where one is
     * chosen, or a `checkbox` of a set where any may be.
     */
    role?: 'button' | 'radio' | 'checkbox';
    /**
     * What a selected chip says besides "on": `warning` for a value that is cut back, `danger` for
     * one that is switched off. The accent by default.
     */
    tone?: 'accent' | 'warning' | 'danger';
    /** Centres the label with no side padding of its own, for a row of equal chips (`style` gives the width). */
    even?: boolean;
    accessibilityLabel?: string;
    style?: StyleProp<ViewStyle>;
}

/** A capsule that filters a list or picks one of a few short options. */
export function Chip({ label, selected = false, onPress, onRemove, removeLabel, icon, disabled = false, role = 'button', tone = 'accent', even = false, accessibilityLabel, style }: ChipProps) {
    const colors = useThemeColors();
    const [ink, fill] = tone === 'warning' ? [colors.warning, colors.warningBg]
        : tone === 'danger' ? [colors.danger, colors.dangerBg]
            : [colors.accent, colors.accentLight];
    const tint = selected ? ink : colors.textSecondary;
    return (
        <View
            style={[
                styles.chip,
                { borderColor: selected ? ink : colors.border, backgroundColor: selected ? fill : colors.bgCard },
                disabled && styles.disabled,
                style,
            ]}
        >
            <TouchableOpacity
                activeOpacity={PRESS_OPACITY.plain}
                style={[styles.chipBody, onRemove ? styles.chipBodySplit : styles.chipBodyWhole, even && styles.chipBodyEven]}
                onPress={onPress}
                disabled={disabled || !onPress}
                hitSlop={{ top: 6, bottom: 6 }}
                accessibilityRole={role}
                accessibilityLabel={accessibilityLabel ?? label}
                accessibilityState={role === 'button' ? { selected, disabled } : { checked: selected, disabled }}
                aria-selected={role === 'button' ? selected : undefined}
                aria-checked={role === 'button' ? undefined : selected}
                aria-disabled={disabled}
            >
                {icon}
                <Text style={[styles.chipText, { color: tint }, selected && styles.chipTextSelected]} numberOfLines={even ? 1 : undefined} maxFontSizeMultiplier={even ? BAR_TEXT_CAP : undefined}>{label}</Text>
            </TouchableOpacity>
            {onRemove ? (
                <TouchableOpacity
                    activeOpacity={PRESS_OPACITY.plain}
                    style={styles.chipRemove}
                    onPress={onRemove}
                    hitSlop={{ top: 6, right: 6, bottom: 6, left: 2 }}
                    accessibilityRole="button"
                    accessibilityLabel={removeLabel ?? label}
                >
                    <CloseIcon color={tint} size={16} />
                </TouchableOpacity>
            ) : null}
        </View>
    );
}

interface OptionTileProps {
    label: string;
    selected: boolean;
    onPress: () => void;
    /** What the option gives, drawn over the label (or before it with `row`): a sample, a picture. */
    children: React.ReactNode;
    /** Sets the picture beside the label instead of over it. */
    row?: boolean;
    /** `radio` in a radio group; `button` for a tile that is selected. */
    role?: 'radio' | 'button';
    /** The tile's fill while it is not chosen: the card tone, or the input tone inside a card. */
    onSurface?: 'page' | 'card';
    /** Two lines keep a long name whole. */
    labelLines?: number;
    /** A size fitted to the tile, for names that must not break inside a word. */
    labelStyle?: StyleProp<TextStyle>;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** Layout only (width, flex, a minimum height). */
    style?: StyleProp<ViewStyle>;
}

/**
 * One option of a set whose choices are pictures: a page's paper, a label's style, a course. The
 * chosen tile takes the accent's edge and tint. Options that words alone name are a
 * `SegmentedControl`, chips or a list of `ListRow`s.
 */
export function OptionTile({
    label, selected, onPress, children, row = false, role = 'radio', onSurface = 'page', labelLines,
    labelStyle, accessibilityLabel, accessibilityHint, style,
}: OptionTileProps) {
    const colors = useThemeColors();
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[
                styles.tile,
                row && styles.tileRow,
                selected
                    ? { backgroundColor: colors.accentLight, borderColor: colors.accent }
                    : { backgroundColor: onSurface === 'card' ? colors.bgInput : colors.bgCard, borderColor: colors.border },
                style,
            ]}
            onPress={onPress}
            accessibilityRole={role}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={accessibilityHint}
            accessibilityState={role === 'radio' ? { checked: selected } : { selected }}
            aria-checked={role === 'radio' ? selected : undefined}
            aria-selected={role === 'button' ? selected : undefined}
        >
            {children}
            <Text style={[styles.tileLabel, { color: selected ? colors.textPrimary : colors.textSecondary }, labelStyle]} numberOfLines={labelLines}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}

export type BadgeTone = 'accent' | 'neutral' | 'info' | 'warning' | 'danger' | 'success';

/** A small read-only capsule: a status, a count, a label on a row. */
/**
 * A short status word or count beside a title: coloured text with nothing behind it, so it reads
 * as part of the row rather than a sticker on it. `keycap` is the one boxed form, for a keyboard
 * key, where the box is what says "press this".
 */
export function Badge({ label, tone = 'neutral', keycap = false, style }: { label: string; tone?: BadgeTone; keycap?: boolean; style?: StyleProp<ViewStyle> }) {
    const colors = useThemeColors();
    const color = {
        accent: colors.accent,
        neutral: colors.textSecondary,
        info: colors.info,
        warning: colors.stateLabelLearn,
        danger: colors.danger,
        success: colors.stateLabelReview,
    }[tone];
    return (
        <View style={[keycap ? [styles.keycap, { backgroundColor: colors.bgInput, borderColor: colors.border }] : styles.badge, style]}>
            <Text style={[styles.badgeText, { color: keycap ? colors.textSecondary : color }]} numberOfLines={1} maxFontSizeMultiplier={1.4}>{label}</Text>
        </View>
    );
}

export interface SegmentOption<T extends string> {
    value: T;
    label: string;
    /** Spoken instead of `label` when the visible text is an abbreviation such as "%95". */
    accessibilityLabel?: string;
    /** Drawn after the label, e.g. a chevron on a segment that also opens a list of its own. */
    trailing?: React.ReactNode;
    /** For a segment that opens a list in place under the control: whether it is showing. */
    expanded?: boolean;
}

interface SegmentedControlProps<T extends string> {
    options: readonly SegmentOption<T>[];
    value: T;
    onChange: (value: T) => void;
    /** Names the choice for VoiceOver, e.g. "Time range". */
    accessibilityLabel: string;
    /** Stretch across the row instead of hugging the labels. */
    fill?: boolean;
    /** A press on the segment that is already chosen, e.g. to open the list behind its chevron. */
    onPressSelected?: (value: T) => void;
    style?: StyleProp<ViewStyle>;
}

/** The iOS segmented control: a grey track with the chosen segment raised in white. */
export function SegmentedControl<T extends string>({ options, value, onChange, accessibilityLabel, fill = false, onPressSelected, style }: SegmentedControlProps<T>) {
    const colors = useThemeColors();
    // The chosen segment's pill slides to a new choice, easing in and out, instead of jumping
    // there; Reduce Motion, the first placement and a layout change move it at once.
    const reduceMotion = useReduceMotion();
    const cramped = useCrampedText();
    const [layouts, setLayouts] = useState<Partial<Record<T, LayoutRectangle>>>({});
    const pillX = useRef(new Animated.Value(0)).current;
    const pillWidth = useRef(new Animated.Value(0)).current;
    const placedFor = useRef<T | null>(null);
    const sliding = useRef(false);
    const chosen = layouts[value];
    // Segments of equal width cannot give a long label more room, and with large text it was cut
    // ("Seçtikler…"). The labels of such a row shrink together to what the longest one needs, and
    // never below the size they have with text at its normal size. A cramped window shares the row by
    // the labels' length and gives them two lines instead (`segmentFit`), so they keep their size.
    const textScale = Math.min(useLayoutTextScale(), SEGMENT_MAX_TEXT_SCALE);
    const labelSize = fill && textScale > 1 && !cramped
        ? Math.max(FontSize.sm / textScale, Math.min(...options.map((option) => (option.trailing ? FontSize.sm : fitCaptionFontSize(
            option.label, (layouts[option.value]?.width ?? 0) - 2 * SEGMENT_FILL_PADDING, FontSize.sm, textScale,
        )))))
        : FontSize.sm;
    // At the designed size too, a row of equal segments can be too narrow for one label on a small
    // iPhone; it then shares its width by the labels' length as well.
    const [trackWidth, setTrackWidth] = useState(0);
    const equalRoom = (trackWidth - 2 * Spacing.xxs) / options.length - 2 * SEGMENT_FILL_PADDING;
    const shared = fill && (cramped || (trackWidth > 0 && options.some((option) => (
        !option.trailing && [...option.label].length * SEGMENT_EM_WIDTH * FontSize.sm > equalRoom
    ))));
    const hasChoice = options.some((option) => option.value === value);

    useEffect(() => {
        if (!chosen) return undefined;
        // The chosen label turns semibold, so its segment is measured again just after the slide
        // began. That slide goes on to the corrected place: a value set right after a native
        // animation is stopped is overwritten by where the animation was, and on iPhone the pill
        // stayed under the previous choice.
        const slide = placedFor.current !== null && !reduceMotion && (placedFor.current !== value || sliding.current);
        placedFor.current = value;
        if (!slide) {
            pillX.setValue(chosen.x);
            pillWidth.setValue(chosen.width);
            return undefined;
        }
        // The slide is a transform on the native driver: a choice that starts a long read (the
        // Statistics period) keeps the pill moving while JavaScript is busy. Width is layout, which
        // only JavaScript can animate; it changes only between labels of different lengths.
        const timing = { duration: MotionDuration.move, easing: MotionEasing.inOut, isInteraction: false };
        const animation = Animated.parallel([
            Animated.timing(pillX, { ...timing, toValue: chosen.x, useNativeDriver: NATIVE_DRIVER }),
            Animated.timing(pillWidth, { ...timing, toValue: chosen.width, useNativeDriver: false }),
        ]);
        sliding.current = true;
        animation.start(({ finished }) => { if (finished) sliding.current = false; });
        return () => animation.stop();
    }, [chosen?.x, chosen?.width, value, reduceMotion, pillX, pillWidth]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <View
            style={[styles.track, { backgroundColor: colors.bgInput }, fill && styles.trackFill, style]}
            onLayout={fill ? (event) => setTrackWidth(event.nativeEvent.layout.width) : undefined}
            accessibilityRole="tablist"
            accessibilityLabel={accessibilityLabel}
        >
            {chosen ? (
                // The slot slides; the pill inside it takes the width. A view's values are driven by
                // one side only, so the native slide and the JavaScript width need a view each.
                <Animated.View style={[styles.segmentPillSlot, { transform: [{ translateX: pillX }], pointerEvents: 'none' }]}>
                    <Animated.View style={[styles.segmentPill, { width: pillWidth, backgroundColor: colors.segmentSelected }]} />
                </Animated.View>
            ) : null}
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        // One Tab stop for the whole row, on the chosen segment; the arrow keys move
                        // between segments (hooks/useWebKeyboardNavigation.ts).
                        tabIndex={selected || !hasChoice ? 0 : -1}
                        onLayout={(event) => {
                            const layout = event.nativeEvent.layout;
                            setLayouts((current) => {
                                const known = current[option.value];
                                if (known && known.x === layout.x && known.width === layout.width) return current;
                                return { ...current, [option.value]: layout };
                            });
                        }}
                        style={({ pressed }) => [
                            styles.segment,
                            fill && styles.segmentFill,
                            shared && styles.segmentFit,
                            // Until the segments are measured the chosen one carries its own pill.
                            selected && !chosen && [styles.segmentSelected, { backgroundColor: colors.segmentSelected }],
                            pressed && !selected && styles.segmentPressed,
                        ]}
                        onPress={() => {
                            if (!selected) onChange(option.value);
                            else onPressSelected?.(option.value);
                        }}
                        hitSlop={{ top: 6, bottom: 6 }}
                        accessibilityRole="tab"
                        accessibilityLabel={option.accessibilityLabel ?? option.label}
                        accessibilityState={option.expanded === undefined ? { selected } : { selected, expanded: option.expanded }}
                        aria-selected={selected}
                        aria-expanded={option.expanded}
                    >
                        <Text
                            style={[styles.segmentText, { fontSize: labelSize, color: selected ? colors.textPrimary : colors.textSecondary }, selected && styles.segmentTextSelected, (shared || cramped) && styles.segmentTextCentred]}
                            numberOfLines={shared || cramped ? 2 : 1}
                            maxFontSizeMultiplier={SEGMENT_MAX_TEXT_SCALE}
                        >
                            {option.label}
                        </Text>
                        {option.trailing}
                    </Pressable>
                );
            })}
        </View>
    );
}

interface CheckboxProps {
    checked: boolean;
    /** Some of what the box stands for is ticked (a deck whose subdecks are partly chosen). */
    mixed?: boolean;
    onChange?: (checked: boolean) => void;
    /** Spoken label; leave it out when a surrounding row speaks for the box. */
    accessibilityLabel?: string;
    disabled?: boolean;
}

/** A square box with a tick: one of several independent options. */
export function Checkbox({ checked, mixed = false, onChange, accessibilityLabel, disabled = false }: CheckboxProps) {
    const colors = useThemeColors();
    const filled = checked || mixed;
    const box = (
        <View
            {...(onChange ? focusFaceProps : null)}
            style={[
                styles.box,
                { borderColor: filled ? colors.accent : colors.textMuted, backgroundColor: filled ? colors.accent : 'transparent' },
                disabled && styles.disabled,
            ]}
        >
            {checked ? <CheckIcon color={colors.onAccent} size={16} /> : mixed ? <MinusIcon color={colors.onAccent} size={16} /> : null}
        </View>
    );
    if (!onChange) return box;
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={styles.boxTarget}
            onPress={() => onChange(!checked)}
            disabled={disabled}
            accessibilityRole="checkbox"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ checked: checked ? true : mixed ? 'mixed' : false, disabled }}
            aria-checked={checked ? true : mixed ? 'mixed' : false}
            aria-disabled={disabled}
        >
            {box}
        </TouchableOpacity>
    );
}

interface CheckRowProps {
    accessory?: React.ReactNode;
    label: string;
    summary?: string;
    checked: boolean;
    mixed?: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
    /** Spoken instead of the label, e.g. a path read with its separators. */
    accessibilityLabel?: string;
    /** A second action on the row, e.g. renaming what it stands for. */
    onLongPress?: () => void;
    accessibilityActions?: readonly AccessibilityActionInfo[];
    onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
    style?: StyleProp<ViewStyle>;
}

/** A row with a checkbox; the whole row ticks it. */
export function CheckRow({
    label, summary, checked, mixed = false, onChange, disabled = false, accessory,
    accessibilityLabel, onLongPress, accessibilityActions, onAccessibilityAction, style,
}: CheckRowProps) {
    const colors = useThemeColors();
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[styles.checkRow, disabled && styles.disabled, style]}
            onPress={() => onChange(!checked)}
            onLongPress={onLongPress}
            disabled={disabled}
            accessibilityRole="checkbox"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityActions={accessibilityActions}
            onAccessibilityAction={onAccessibilityAction}
            accessibilityState={{ checked: checked ? true : mixed ? 'mixed' : false, disabled }}
            aria-checked={checked ? true : mixed ? 'mixed' : false}
            aria-disabled={disabled}
        >
            <Checkbox checked={checked} mixed={mixed} />
            <View style={styles.checkCopy}>
                <Text style={[styles.checkLabel, { color: colors.textPrimary }]}>{label}</Text>
                {summary ? <Text style={[styles.checkSummary, { color: colors.textMuted }]}>{summary}</Text> : null}
            </View>
            {accessory}
        </TouchableOpacity>
    );
}

/** The tick on the chosen row of a single-choice list. */
export function SelectedMark({ visible = true }: { visible?: boolean }) {
    const colors = useThemeColors();
    return <View style={styles.mark}>{visible ? <CheckIcon color={colors.accent} size={20} /> : null}</View>;
}

/** How far a segment's label follows the text size, and the side padding it has in equal segments. */
const SEGMENT_MAX_TEXT_SCALE = 1.3;
const SEGMENT_FILL_PADDING = 4;
/** An average letter's share of the font size, measured on the app's own segment labels. */
const SEGMENT_EM_WIDTH = 0.52;

const styles = StyleSheet.create({
    disabled: { opacity: DISABLED_OPACITY },
    // Never wider than the row it wraps in: a long label takes a second line instead.
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 32,
        maxWidth: '100%',
        borderRadius: Radius.pill,
        borderWidth: 1,
    },
    chipBody: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.md, minHeight: 32, flexShrink: 1 },
    chipBodyEven: { flex: 1, paddingHorizontal: 0, justifyContent: 'center' },
    chipBodyWhole: { borderRadius: Radius.pill },
    chipBodySplit: { borderTopLeftRadius: Radius.pill, borderBottomLeftRadius: Radius.pill },
    tile: {
        minWidth: HIT_TARGET,
        minHeight: HIT_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.s6,
        padding: Spacing.sm,
        borderRadius: Radius.inset,
        borderWidth: 1,
    },
    tileRow: { flexDirection: 'row', gap: Spacing.xs, padding: Spacing.xs },
    tileLabel: { ...Type.label, textAlign: 'center' },
    chipText: { flexShrink: 1, fontSize: FontSize.sm, fontWeight: '500' },
    chipTextSelected: { fontWeight: '600' },
    chipRemove: { minHeight: 32, paddingRight: Spacing.sm + 2, paddingLeft: 0, justifyContent: 'center', borderTopRightRadius: Radius.pill, borderBottomRightRadius: Radius.pill },
    // A badge mostly sits in a row beside a title, where the row centres it; a column that should
    // not stretch it passes alignSelf.
    badge: { paddingVertical: Spacing.xxs },
    keycap: { paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xxs, borderRadius: Radius.control, borderWidth: StyleSheet.hairlineWidth },
    badgeText: Type.micro,
    track: { flexDirection: 'row', alignSelf: 'flex-start', padding: Spacing.xxs, borderRadius: Radius.inset },
    trackFill: { alignSelf: 'stretch' },
    segment: { minHeight: 30, paddingHorizontal: 10, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.inset - 2 },
    segmentFill: { flex: 1, paddingHorizontal: SEGMENT_FILL_PADDING },
    // Shares the row by the length of the labels, so a long one is not cut beside a short one.
    segmentFit: { flexBasis: 'auto', flexGrow: 1, flexShrink: 1 },
    segmentSelected: Shadow.card,
    // Drawn under the labels once the segments are measured.
    segmentPillSlot: { position: 'absolute', left: 0, top: 2, bottom: 2 },
    segmentPill: { flex: 1, borderRadius: Radius.inset - 2, ...Shadow.card },
    segmentPressed: { opacity: PRESS_OPACITY.plain },
    segmentText: { fontSize: FontSize.sm, fontWeight: '500' },
    segmentTextSelected: { fontWeight: '600' },
    segmentTextCentred: { textAlign: 'center' },
    boxTarget: { minWidth: HIT_TARGET, minHeight: HIT_TARGET, alignItems: 'center', justifyContent: 'center' },
    box: { width: 22, height: 22, borderRadius: 4, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
    checkRow: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm + 2,
    },
    checkCopy: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    checkLabel: { fontSize: FontSize.md },
    checkSummary: { fontSize: FontSize.sm, lineHeight: 18 },
    mark: { width: 24, alignItems: 'center', justifyContent: 'center' },
});

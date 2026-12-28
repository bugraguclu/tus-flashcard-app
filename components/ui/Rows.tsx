import React, { useEffect, useRef } from 'react';
import { Platform, type StyleProp, StyleSheet, Switch, type TextStyle, TouchableOpacity, View, type ViewStyle } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useCrampedText } from '../../hooks/useCrampedText';
import { SelectedMark } from './Choice';
import { ChevronDownIcon, ChevronRightIcon, ChevronUpIcon } from './icons';
import { DISABLED_OPACITY, Type } from './tokens';

/**
 * Rows for a `Card` (or `Section`): each spans the card, pads itself 16 points from its edges and
 * leaves the hairline between rows to the card, so a list reads the same on every screen.
 */

/** The app's switch: accent when on, the border tone when off. */
export function AppSwitch({ value, onValueChange, disabled, accessibilityLabel, passive = false }: {
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
    accessibilityLabel?: string;
    /** Drawn inside a row that takes the press: on the web its checkbox is no Tab stop of its own. */
    passive?: boolean;
}) {
    const colors = useThemeColors();
    const control = useRef<unknown>(null);
    useEffect(() => {
        // react-native-web draws the switch over a checkbox and passes no tabIndex down to it.
        if (Platform.OS === 'web' && passive && control.current instanceof HTMLElement) control.current.tabIndex = -1;
    }, [passive]);
    return (
        <Switch
            // The browser's switch has a colour of its own for the knob while it is on.
            {...(Platform.OS === 'web' ? { dataSet: { switch: 'true' }, activeThumbColor: colors.white } : {})}
            ref={control as React.Ref<Switch>}
            value={value}
            onValueChange={onValueChange}
            disabled={disabled}
            trackColor={{ false: colors.border, true: colors.accent }}
            ios_backgroundColor={colors.border}
            thumbColor={colors.white}
            accessibilityLabel={accessibilityLabel}
            // On its own the iPhone's switch sits at the top of a row instead of its middle.
            style={styles.switch}
        />
    );
}

/** What VoiceOver reads for a row: its title, value and a plain-text summary, in reading order. */
function spokenLabel(title: string, value?: string, summary?: React.ReactNode): string {
    return [title, value, typeof summary === 'string' ? summary : undefined].filter(Boolean).join(', ');
}

function RowText({ title, summary, destructive, titleStyle, valueBelow }: {
    title: string;
    summary?: React.ReactNode;
    destructive?: boolean;
    titleStyle?: StyleProp<TextStyle>;
    /** The row's value, where there is no room for it beside the title. */
    valueBelow?: string;
}) {
    const colors = useThemeColors();
    // A title that needs a third line at the largest text sizes gets it.
    const cramped = useCrampedText();
    return (
        <View style={styles.copy}>
            <Text style={[Type.rowTitle, { color: destructive ? colors.danger : colors.textPrimary }, titleStyle]} numberOfLines={cramped ? undefined : 2}>
                {title}
            </Text>
            {valueBelow ? <Text style={[Type.body, { color: colors.textMuted }]}>{valueBelow}</Text> : null}
            {summary ? <Text style={[Type.caption, { color: colors.textMuted }]}>{summary}</Text> : null}
        </View>
    );
}

interface ListRowProps {
    title: string;
    summary?: React.ReactNode;
    /** A 22-point line icon, drawn in its own column. */
    icon?: React.ReactNode;
    /** The current value, shown before the chevron. */
    value?: string;
    /** Overrides for the value, e.g. a small count beside a long title. */
    valueStyle?: StyleProp<TextStyle>;
    onPress?: () => void;
    /** The trailing ›; on by default for a row that opens something. */
    chevron?: boolean;
    /** Anything else at the row's end: a badge, a spinner. */
    accessory?: React.ReactNode;
    /**
     * Makes the row an option of a single-choice list: a tick marks the chosen one, the row
     * speaks as a radio button and has no chevron.
     */
    selected?: boolean;
    /** Makes the row a disclosure: a down or up chevron, and its expanded state spoken. */
    expanded?: boolean;
    destructive?: boolean;
    disabled?: boolean;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** `link` for a row that leaves the app (a web page); `button` otherwise. */
    accessibilityRole?: 'button' | 'link';
    /** For a row that previews what it names: a typeface drawn in its own face, a size in its own size. */
    titleStyle?: StyleProp<TextStyle>;
    style?: StyleProp<ViewStyle>;
}

/** A row that opens a screen, a picker or runs an action; or an option of a list. */
export function ListRow({
    title,
    summary,
    icon,
    value,
    valueStyle,
    onPress,
    chevron,
    accessory,
    selected,
    expanded,
    destructive = false,
    disabled = false,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole,
    titleStyle,
    style,
}: ListRowProps) {
    const colors = useThemeColors();
    const choice = selected !== undefined;
    const disclosure = expanded !== undefined;
    const showChevron = !choice && !disclosure && (chevron ?? Boolean(onPress));
    // Beside a large title the value has no room of its own: it goes under it.
    const valueBelow = useCrampedText();
    const content = (
        <>
            {icon ? <View style={styles.icon}>{icon}</View> : null}
            <RowText title={title} summary={summary} destructive={destructive} titleStyle={titleStyle} valueBelow={valueBelow ? value : undefined} />
            {value && !valueBelow ? <Text style={[styles.value, { color: colors.textMuted }, valueStyle]} numberOfLines={1}>{value}</Text> : null}
            {accessory}
            {choice ? <SelectedMark visible={selected} /> : null}
            {disclosure
                ? (expanded ? <ChevronUpIcon color={colors.textMuted} size={16} /> : <ChevronDownIcon color={colors.textMuted} size={16} />)
                : null}
            {showChevron ? <ChevronRightIcon color={colors.textMuted} size={16} /> : null}
        </>
    );
    if (!onPress) return <View style={[styles.row, style]}>{content}</View>;
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[styles.row, disabled && styles.disabled, style]}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole={choice ? 'radio' : accessibilityRole ?? 'button'}
            accessibilityLabel={accessibilityLabel ?? spokenLabel(title, value, summary)}
            accessibilityHint={accessibilityHint}
            accessibilityState={{
                disabled,
                ...(choice ? { checked: selected } : {}),
                ...(disclosure ? { expanded } : {}),
            }}
            aria-disabled={disabled}
            aria-checked={choice ? selected : undefined}
            aria-expanded={expanded}
        >
            {content}
        </TouchableOpacity>
    );
}

interface SwitchRowProps {
    title: string;
    summary?: React.ReactNode;
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
    style?: StyleProp<ViewStyle>;
}

/** A setting that is on or off; the whole row toggles it. */
export function SwitchRow({ title, summary, value, onValueChange, disabled = false, style }: SwitchRowProps) {
    return (
        <TouchableOpacity
            style={[styles.row, disabled && styles.disabled, style]}
            onPress={() => onValueChange(!value)}
            disabled={disabled}
            activeOpacity={PRESS_OPACITY.plain}
            accessibilityRole="switch"
            accessibilityLabel={spokenLabel(title, undefined, summary)}
            accessibilityState={{ checked: value, disabled }}
            aria-checked={value}
            aria-disabled={disabled}
        >
            <RowText title={title} summary={summary} />
            {/* The row takes the tap: a switch that also took it would toggle twice on web. */}
            <View style={styles.passive} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <AppSwitch value={value} onValueChange={onValueChange} disabled={disabled} passive />
            </View>
        </TouchableOpacity>
    );
}

interface ValueRowProps {
    label: string;
    /** A read-only value, drawn in tabular figures. */
    value?: string;
    summary?: React.ReactNode;
    /** A control in place of the value: a field, a date picker, a stepper. */
    children?: React.ReactNode;
    /**
     * Keeps a short label ("1. Çalışma") on one line and moves a wide control (a stepper) under it
     * when the row is too narrow for both, instead of breaking the label letter by letter. Every
     * row wraps this way where the text is too large for the window (`useCrampedText`).
     */
    wrapControl?: boolean;
    style?: StyleProp<ViewStyle>;
}

/** A label with its value or its control at the end. */
export function ValueRow({ label, value, summary, children, wrapControl = false, style }: ValueRowProps) {
    const colors = useThemeColors();
    const cramped = useCrampedText();
    const wraps = wrapControl || cramped;
    return (
        <View style={[styles.row, wraps && styles.wrapRow, style]}>
            <View style={wraps ? styles.wrapCopy : styles.copy}>
                <Text style={[Type.body, { color: colors.textPrimary }]} numberOfLines={wrapControl && !cramped ? 1 : undefined}>{label}</Text>
                {summary ? <Text style={[Type.caption, { color: colors.textMuted }]}>{summary}</Text> : null}
            </View>
            {value !== undefined ? (
                <Text style={[Type.bodyStrong, styles.tabular, wraps && styles.wrapControl, { color: colors.textSecondary }]}>{value}</Text>
            ) : null}
            {/* Wrapped under its label, the control still ends the row, as it does beside a shorter label. */}
            {wraps && children ? <View style={styles.wrapControl}>{children}</View> : children}
        </View>
    );
}

interface SelectRowProps {
    label: string;
    /** The chosen option's name. */
    value: string;
    onPress: () => void;
    summary?: React.ReactNode;
    disabled?: boolean;
    /** Spoken instead of "label, value", e.g. when the value is an abbreviation. */
    accessibilityLabel?: string;
    accessibilityHint?: string;
    /** For a row whose options open in place under it: whether they are showing. */
    expanded?: boolean;
    style?: StyleProp<ViewStyle>;
}

/** A label and the chosen option; tapping it opens the list of options. */
export function SelectRow({ label, value, onPress, summary, disabled = false, accessibilityLabel, accessibilityHint, expanded, style }: SelectRowProps) {
    const colors = useThemeColors();
    // As in a `ValueRow`, a value with no room beside its label goes under it, at the row's end.
    const wraps = useCrampedText();
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[styles.row, wraps && styles.wrapRow, disabled && styles.disabled, style]}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? `${label}, ${value}`}
            accessibilityHint={accessibilityHint}
            accessibilityState={expanded === undefined ? { disabled } : { disabled, expanded }}
            aria-disabled={disabled}
            aria-expanded={expanded}
        >
            <View style={wraps ? styles.wrapCopy : styles.copy}>
                <Text style={[Type.body, { color: colors.textPrimary }]}>{label}</Text>
                {summary ? <Text style={[Type.caption, { color: colors.textMuted }]}>{summary}</Text> : null}
            </View>
            {wraps ? (
                <View style={[styles.wrapControl, styles.wrapSelect]}>
                    <Text style={[styles.selectValue, styles.wrapSelectValue, { color: colors.accent }]}>{value}</Text>
                    <ChevronDownIcon color={colors.textMuted} size={16} />
                </View>
            ) : (
                <>
                    <Text style={[styles.selectValue, styles.selectValueBeside, { color: colors.accent }]} numberOfLines={4}>{value}</Text>
                    <ChevronDownIcon color={colors.textMuted} size={16} />
                </>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    switch: { alignSelf: 'center' },
    row: {
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm + 2,
    },
    disabled: { opacity: DISABLED_OPACITY },
    passive: { pointerEvents: 'none' },
    icon: { width: 24, alignItems: 'center', justifyContent: 'center' },
    copy: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    // The copy keeps its own width and the control wraps to the next line when both do not fit.
    wrapRow: { flexWrap: 'wrap', rowGap: Spacing.sm },
    wrapCopy: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto', maxWidth: '100%', gap: Spacing.xxs },
    wrapControl: { marginLeft: 'auto', maxWidth: '100%' },
    wrapSelect: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    wrapSelectValue: { flexShrink: 1 },
    value: { maxWidth: '45%', fontSize: FontSize.md, textAlign: 'right' },
    tabular: { fontVariant: ['tabular-nums'], textAlign: 'right' },
    selectValueBeside: { maxWidth: '55%' },
    selectValue: { fontSize: FontSize.md, fontWeight: '500', textAlign: 'right' },
});

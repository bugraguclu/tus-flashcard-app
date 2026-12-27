import React, { forwardRef } from 'react';
import {
    ActivityIndicator,
    Platform,
    type GestureResponderEvent,
    type Insets,
    type StyleProp,
    StyleSheet,
    TouchableOpacity,
    View,
    type ViewStyle,
} from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useHeldWait } from '../../hooks/useHeldWait';
import PressableScale from '../PressableScale';
import { CloseIcon } from './icons';
import { useInDialogActionRow } from './actionRow';
import { DISABLED_OPACITY, HIT_TARGET, Radius, Type } from './tokens';
import { WaitFade } from './WaitFade';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'plain';

interface ButtonProps {
    label: string;
    onPress: (event: GestureResponderEvent) => void;
    /** For a control that acts as the finger lands (e.g. starting to capture a key). */
    onPressIn?: (event: GestureResponderEvent) => void;
    /**
     * `primary` is the screen's main action (accent fill), `secondary` its companion (outlined),
     * `destructive` deletes or clears (red fill) and `plain` is a text-only action such as Cancel.
     */
    variant?: ButtonVariant;
    /** `compact` fits a header or a toolbar; `regular` is a form's or a sheet's action. */
    size?: 'regular' | 'compact';
    /** A plain button's colour: the accent by default, red for a destructive text action. */
    tone?: 'accent' | 'danger' | 'muted';
    disabled?: boolean;
    /** Blocks presses until the work finishes; a spinner takes the label's place when it takes a while. */
    busy?: boolean;
    /** Drawn before the label, e.g. an icon from `components/ui/icons`. */
    icon?: React.ReactNode;
    /** Drawn after the label, e.g. a chevron that shows the button expands something. */
    trailingIcon?: React.ReactNode;
    /** Layout only (width, flex, margins); the look comes from `variant`. */
    style?: StyleProp<ViewStyle>;
    accessibilityLabel?: string;
    accessibilityHint?: string;
    numberOfLines?: number;
    hitSlop?: Insets;
}

/** The one button: every filled, outlined and text action in the app is drawn by it. */
export const Button = forwardRef<View, ButtonProps>(function Button({
    label,
    onPress,
    onPressIn,
    variant = 'primary',
    size = 'regular',
    tone = 'accent',
    disabled = false,
    busy = false,
    icon,
    trailingIcon,
    style,
    accessibilityLabel,
    accessibilityHint,
    numberOfLines = 2,
    hitSlop,
}, ref) {
    const colors = useThemeColors();
    const compact = size === 'compact';
    const inDialogActions = useInDialogActionRow();
    const plainColor = tone === 'danger' ? colors.danger : tone === 'muted' ? colors.textSecondary : colors.accent;
    const surface: ViewStyle = variant === 'primary'
        ? { backgroundColor: colors.accent }
        : variant === 'destructive'
            ? { backgroundColor: colors.danger }
            : variant === 'secondary'
                ? { backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border }
                : {};
    const labelColor = variant === 'primary' || variant === 'destructive'
        ? colors.onAccent
        : variant === 'secondary' ? colors.textPrimary : plainColor;
    const inactive = disabled || busy;
    const waiting = useHeldWait(busy);
    // A compact control is drawn shorter than a finger; its slop makes up the rest.
    const slop = hitSlop ?? (compact ? { top: 2, bottom: 2 } : undefined);

    // A button with a face sinks under the finger; a text button has no edge to sink, so it only dims.
    const plain = variant === 'plain';
    const Touchable = plain ? TouchableOpacity : PressableScale;
    const content = (
        <>
            {icon}
            <Text
                style={[
                    variant === 'plain' ? Type.textButton : Type.button,
                    compact && styles.compactLabel,
                    styles.label,
                    { color: labelColor },
                ]}
                numberOfLines={numberOfLines}
            >
                {label}
            </Text>
            {trailingIcon}
        </>
    );
    return (
        <Touchable
            ref={ref}
            activeOpacity={plain ? PRESS_OPACITY.plain : PRESS_OPACITY.face}
            style={[
                styles.base,
                compact ? styles.compact : styles.regular,
                variant === 'plain' && styles.plain,
                variant === 'plain' && inDialogActions && styles.plainInDialogActions,
                surface,
                disabled && styles.disabled,
                style,
            ]}
            onPress={onPress}
            onPressIn={onPressIn}
            disabled={inactive}
            hitSlop={slop}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={accessibilityHint}
            accessibilityState={{ disabled: inactive, busy }}
            aria-disabled={inactive}
            aria-busy={busy}
        >
            {waiting ? (
                <>
                    <WaitFade direction="out" style={styles.content}>{content}</WaitFade>
                    <WaitFade style={styles.spinner}>
                        <ActivityIndicator size="small" color={labelColor} />
                    </WaitFade>
                </>
            ) : (
                <View style={styles.content}>{content}</View>
            )}
        </Touchable>
    );
});

interface IconButtonProps {
    /** Spoken by VoiceOver; the icon itself is decorative. */
    accessibilityLabel: string;
    onPress: (event: GestureResponderEvent) => void;
    onLongPress?: (event: GestureResponderEvent) => void;
    onContextMenu?: (event: { preventDefault: () => void; stopPropagation: () => void }) => void;
    children: React.ReactNode;
    accessibilityHint?: string;
    disabled?: boolean;
    /** Marks a toggle's state, e.g. a pinned or active tool. */
    selected?: boolean;
    /** Marks what the button opens as open or closed, e.g. a help panel. */
    expanded?: boolean;
    /** Shown by a browser while the pointer rests on the button. */
    tooltip?: string;
    /** Layout, or a face of its own for a button that floats over content; keep the target 44 points. */
    style?: StyleProp<ViewStyle>;
    hitSlop?: Insets;
}

/** A 44-point, borderless button around one icon: header actions, close and help. */
export function IconButton({
    accessibilityLabel,
    onPress,
    onLongPress,
    onContextMenu,
    children,
    accessibilityHint,
    disabled = false,
    selected,
    expanded,
    tooltip,
    style,
    hitSlop,
}: IconButtonProps) {
    return (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[styles.icon, disabled && styles.disabled, style]}
            onPress={onPress}
            onLongPress={onLongPress}
            {...(Platform.OS === 'web' ? { ...(onContextMenu ? { onContextMenu } : {}), ...(tooltip ? { title: tooltip } : {}) } : {})}
            disabled={disabled}
            hitSlop={hitSlop ?? { top: 4, right: 4, bottom: 4, left: 4 }}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            accessibilityState={{
                disabled,
                ...(selected === undefined ? {} : { selected }),
                ...(expanded === undefined ? {} : { expanded }),
            }}
            aria-disabled={disabled}
            aria-selected={selected}
            aria-expanded={expanded}
        >
            {children}
        </TouchableOpacity>
    );
}

/** Closes a sheet, dialog or full-screen form. */
export function CloseButton({ accessibilityLabel, onPress, color, disabled }: {
    accessibilityLabel: string;
    onPress: () => void;
    /** For a tinted header; the muted text colour otherwise. */
    color?: string;
    /** While what it closes has to stay open, e.g. a pack that is still installing. */
    disabled?: boolean;
}) {
    const colors = useThemeColors();
    return (
        <IconButton accessibilityLabel={accessibilityLabel} onPress={onPress} disabled={disabled}>
            <CloseIcon color={color ?? colors.textSecondary} />
        </IconButton>
    );
}

/** The round “?” beside a heading that opens its explanation. */
export function HelpButton({ accessibilityLabel, accessibilityHint, onPress, expanded }: {
    accessibilityLabel: string;
    /** E.g. the explanation's first sentence, read after the label. */
    accessibilityHint?: string;
    onPress: () => void;
    /** Whether the explanation it opens is showing. */
    expanded?: boolean;
}) {
    const colors = useThemeColors();
    return (
        <IconButton accessibilityLabel={accessibilityLabel} accessibilityHint={accessibilityHint} onPress={onPress} expanded={expanded}>
            <View style={[styles.helpCircle, { borderColor: colors.textMuted }]}>
                <Text style={[styles.helpMark, { color: colors.textSecondary }]} maxFontSizeMultiplier={1.2}>?</Text>
            </View>
        </IconButton>
    );
}

const styles = StyleSheet.create({
    base: {
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: Radius.button,
    },
    regular: { minHeight: 50, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
    compact: { minHeight: 40, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs },
    plain: { minHeight: HIT_TARGET, minWidth: HIT_TARGET, paddingHorizontal: Spacing.md },
    // In a dialog's action row the boxless hit area overlaps the dialog's spacing instead of
    // adding to it (`components/ui/actionRow.ts`).
    plainInDialogActions: { marginVertical: -Spacing.md },
    content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, maxWidth: '100%' },
    // Over the label, which keeps the button's size while it is faded out.
    spinner: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
    label: { textAlign: 'center', flexShrink: 1 },
    compactLabel: { fontSize: FontSize.sm },
    disabled: { opacity: DISABLED_OPACITY },
    icon: {
        width: HIT_TARGET,
        height: HIT_TARGET,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: Radius.pill,
    },
    helpCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    helpMark: { fontSize: FontSize.sm, lineHeight: 16, fontWeight: '600' },
});

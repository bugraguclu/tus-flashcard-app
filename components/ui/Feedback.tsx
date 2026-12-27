import React from 'react';
import { ActivityIndicator, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { Radius, Type } from './tokens';
import { WaitFade } from './WaitFade';

interface EmptyStateProps {
    /** Leave it out when one sentence says it all; `body` is then drawn as the message. */
    title?: string;
    body?: string;
    /** A line icon above the title. */
    icon?: React.ReactNode;
    /** Usually a `Button` that fills the emptiness. */
    action?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
}

/** What a list or screen shows when it has nothing in it yet. */
export function EmptyState({ title, body, icon, action, style }: EmptyStateProps) {
    const colors = useThemeColors();
    return (
        <View style={[styles.empty, style]}>
            {icon ? <View style={styles.emptyIcon}>{icon}</View> : null}
            {title ? <Text style={[Type.sectionTitle, styles.center, { color: colors.textPrimary }]} accessibilityRole="header">{title}</Text> : null}
            {body ? <Text style={[title ? Type.caption : Type.body, styles.center, { color: title ? colors.textMuted : colors.textSecondary }]}>{body}</Text> : null}
            {action ? <View style={styles.emptyAction}>{action}</View> : null}
        </View>
    );
}

interface LoadingStateProps {
    label?: string;
    style?: StyleProp<ViewStyle>;
}

/**
 * A small spinner, with what is loading when it takes a while. It stays blank for
 * `WAIT_INDICATOR_DELAY_MS`: most waits end sooner, and their content then appears straight away.
 */
export function LoadingState({ label, style }: LoadingStateProps) {
    const colors = useThemeColors();
    return (
        <WaitFade style={[styles.loading, style]} accessibilityRole="progressbar" accessibilityLabel={label}>
            <ActivityIndicator color={colors.accent} />
            {label ? <Text style={[Type.caption, styles.center, { color: colors.textMuted }]}>{label}</Text> : null}
        </WaitFade>
    );
}

export type NoticeTone = 'info' | 'warning' | 'danger' | 'success';

interface NoticeProps {
    tone?: NoticeTone;
    title?: string;
    children?: React.ReactNode;
    /** A small line icon before the text, in the notice's colour. */
    icon?: React.ReactNode;
    /** E.g. a compact `Button` that resolves what the notice is about. */
    action?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
}

/** A boxed note under a field or at the top of a form: a warning, an error, a hint or a success. */
export function Notice({ tone = 'info', title, children, icon, action, style }: NoticeProps) {
    const colors = useThemeColors();
    // Every tone sits in the same quiet box; only the title says warning, error or done, so a
    // form is not painted orange or red around the field it is about.
    const palette = {
        info: { border: colors.border, background: colors.bgSecondary, title: colors.textPrimary },
        warning: { border: colors.border, background: colors.bgSecondary, title: colors.warning },
        danger: { border: colors.border, background: colors.bgSecondary, title: colors.danger },
        success: { border: colors.border, background: colors.bgSecondary, title: colors.success },
    }[tone];
    const body = (
        <>
            {title ? <Text style={[styles.noticeTitle, { color: palette.title }]}>{title}</Text> : null}
            {children ? (
                typeof children === 'string'
                    ? <Text style={[Type.caption, { color: tone === 'info' ? colors.textSecondary : colors.textPrimary }]}>{children}</Text>
                    : children
            ) : null}
            {action ? <View style={styles.noticeAction}>{action}</View> : null}
        </>
    );
    return (
        <View
            style={[styles.notice, icon ? styles.noticeWithIcon : null, { borderColor: palette.border, backgroundColor: palette.background }, style]}
            accessibilityLiveRegion="polite"
        >
            {icon ? (
                <>
                    <View style={styles.noticeIcon}>{icon}</View>
                    <View style={styles.noticeBody}>{body}</View>
                </>
            ) : body}
        </View>
    );
}

interface ProgressBarProps {
    /** From 0 to 1. */
    value: number;
    color?: string;
    accessibilityLabel?: string;
    style?: StyleProp<ViewStyle>;
}

/** A thin bar showing how far along something is. */
export function ProgressBar({ value, color, accessibilityLabel, style }: ProgressBarProps) {
    const colors = useThemeColors();
    const fraction = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
    return (
        <View
            style={[styles.track, { backgroundColor: colors.borderLight }, style]}
            accessibilityRole="progressbar"
            accessibilityLabel={accessibilityLabel}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(fraction * 100)}
        >
            <View style={[styles.fill, { width: `${fraction * 100}%`, backgroundColor: color ?? colors.accent }]} />
        </View>
    );
}

const styles = StyleSheet.create({
    center: { textAlign: 'center' },
    empty: {
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.xs,
        paddingVertical: Spacing.xxxl + Spacing.lg,
        paddingHorizontal: Spacing.xl,
    },
    emptyIcon: { marginBottom: Spacing.sm },
    emptyAction: { marginTop: Spacing.lg, alignSelf: 'stretch', alignItems: 'center' },
    loading: { alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl },
    notice: { gap: Spacing.xs, padding: Spacing.md, borderRadius: Radius.inset, borderWidth: 1 },
    noticeWithIcon: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
    noticeIcon: { paddingTop: 1 },
    noticeBody: { flex: 1, minWidth: 0, gap: Spacing.xs },
    noticeTitle: { fontSize: FontSize.sm, fontWeight: '600' },
    noticeAction: { marginTop: Spacing.sm, alignItems: 'flex-start' },
    track: { height: 6, borderRadius: 3, overflow: 'hidden' },
    fill: { height: '100%', borderRadius: 3 },
});

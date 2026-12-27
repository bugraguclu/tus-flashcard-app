import * as Clipboard from 'expo-clipboard';
import { router as globalRouter } from 'expo-router';
import type { ReactNode } from 'react';
import React, { useMemo, useState } from 'react';
import {
    Platform,
    View,
    StyleSheet,
    ScrollView,
    useColorScheme,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../components/AppText';
import { CopyGlyph, ShieldAlertGlyph } from '../../components/UiGlyphs';
import { Button } from '../../components/ui/Button';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from '../../components/ui/icons';
import { Radius, Type } from '../../components/ui/tokens';
import {
    type ColorScheme,
    Colors,
    DARK_MODE_UI_ENABLED,
    FontSize,
    resolveThemeColors,
    Spacing,
    ThemeColorsProvider,
    type ThemeMode,
} from '../../constants/theme';
import { useSystemI18n } from '../../hooks/useI18n';
import { formatErrorReport } from '../../lib/errorLog';
import { errorLog } from '../../lib/errorReporter';
import { isDamagedDatabaseError } from '../../lib/db';
import { CONFIRMATION_MS } from '../../lib/responseTime';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import CollectionRecovery from './CollectionRecovery';
import { hideSplash } from './splashHandoff';

export class AppErrorBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean; damaged: boolean; error: string; report: string }
> {
    state = { hasError: false, damaged: false, error: '', report: '' };

    static getDerivedStateFromError(error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        // On the web a damaged collection can surface in whichever screen reads it first.
        return { hasError: true, damaged: Platform.OS === 'web' && isDamagedDatabaseError(error), error: msg };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
        console.error('[AppErrorBoundary]', error, errorInfo);
        // A crash during startup would otherwise sit behind the launch image forever.
        hideSplash();
        // The details shown and copied are the entry the error log keeps, so neither can hold the
        // text of a card.
        const entry = errorLog.record(error, { kind: 'render', componentStack: errorInfo?.componentStack });
        this.setState({ report: formatErrorReport(entry ? [entry] : []) });
    }

    render() {
        if (this.state.hasError) {
            return (
                <FallbackTheme>
                    {this.state.damaged ? <CollectionRecovery /> : (
                    <LocalizedErrorFallback
                        message={this.state.error}
                        report={this.state.report}
                        onRetry={() => this.setState({ hasError: false, damaged: false, error: '', report: '' })}
                    />
                    )}
                </FallbackTheme>
            );
        }
        return this.props.children;
    }
}

function LocalizedErrorFallback({
    message,
    report,
    onRetry,
}: {
    message: string;
    report: string;
    onRetry: () => void;
}) {
    const { t, l } = useSystemI18n();
    const insets = useSafeAreaInsets();
    const { colors, styles: errorStyles } = useFallbackErrorStyles();
    const [showDetails, setShowDetails] = useState(false);
    const [copied, setCopied] = useState(false);
    const safeMessage = userFacingErrorMessage(message, t('root.errorDescription'));

    const handleReturnHome = () => {
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
            try {
                window.location.href = (process.env.EXPO_BASE_URL || '') + '/';
                return;
            } catch {
                // A blocked navigation still leaves the in-app reset below to fall back on.
            }
        }
        // The crash usually came from the screen that is still on the stack, so returning home
        // has to unwind the navigation state first. Without this the button only clears the
        // boundary and re-renders the same broken screen, which is what Retry already does.
        // The imperative router is used instead of the hook so a navigator that failed during
        // startup cannot take the fallback screen down with it.
        try {
            globalRouter.dismissAll();
        } catch {
            // Nothing was stacked above the tabs.
        }
        try {
            // Pops the tabs back to their deck list; `replace` swapped the reviewer for a second
            // one, which a back swipe then showed. With no deck list on the stack it replaces.
            globalRouter.dismissTo('/decks' as never);
        } catch {
            // The navigator never mounted; clearing the boundary is all that is left.
        }
        onRetry();
    };

    const handleCopyDetails = async () => {
        try {
            await Clipboard.setStringAsync(report);
            setCopied(true);
            setTimeout(() => setCopied(false), CONFIRMATION_MS);
        } catch {
            // Ignore clipboard errors
        }
    };

    return (
        <View style={[errorStyles.container, { paddingTop: Math.max(insets.top, 24), paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={errorStyles.card}>
                <View style={errorStyles.iconBadge}>
                    <ShieldAlertGlyph color={colors.accent} size={38} />
                </View>
                <Text style={errorStyles.title}>{t('root.errorTitle')}</Text>
                <Text style={errorStyles.message}>{safeMessage}</Text>

                <View style={errorStyles.buttonGroup}>
                    <Button label={t('common.retry')} onPress={onRetry} />
                    <Button label={t('root.returnHome')} variant="secondary" onPress={handleReturnHome} />
                </View>

                <Button
                    label={showDetails
                        ? l('Teknik detayları gizle', 'Hide technical details')
                        : l('Teknik detayları göster', 'Show technical details')}
                    icon={showDetails
                        ? <ChevronUpIcon color={colors.textMuted} size={16} />
                        : <ChevronDownIcon color={colors.textMuted} size={16} />}
                    variant="plain"
                    tone="muted"
                    size="compact"
                    onPress={() => setShowDetails(!showDetails)}
                    accessibilityLabel={t('root.technicalDetails')}
                    style={errorStyles.detailsToggle}
                />

                {showDetails && (
                    <View style={errorStyles.detailsBox}>
                        <ScrollView style={errorStyles.detailsScroll} nestedScrollEnabled>
                            <Text style={errorStyles.detailsText} selectable>
                                {report}
                            </Text>
                        </ScrollView>
                        <View style={errorStyles.copyRow}>
                            <Button
                                label={copied ? t('root.errorCopied') : t('root.copyError')}
                                icon={copied
                                    ? <CheckIcon color={colors.accent} size={16} />
                                    : <CopyGlyph color={colors.textSecondary} size={16} />}
                                variant="plain"
                                tone={copied ? 'accent' : 'muted'}
                                size="compact"
                                onPress={handleCopyDetails}
                                accessibilityLabel={t('root.copyError')}
                            />
                        </View>
                    </View>
                )}
            </View>
        </View>
    );
}

// The crash screen sits outside the app's theme provider (it must survive a crash in it), so it
// cannot know the theme chosen in Settings. It follows the phone's own light or dark appearance
// instead and hands that palette to the kit parts it draws (`FallbackTheme`).
const FALLBACK_THEME_MODE: ThemeMode = DARK_MODE_UI_ENABLED ? 'system' : 'light';

function useFallbackErrorStyles() {
    const colors = resolveThemeColors(FALLBACK_THEME_MODE, useColorScheme()).colors;
    const styles = useMemo(() => makeErrorStyles(colors), [colors]);
    return { colors, styles };
}

function FallbackTheme({ children }: { children: React.ReactNode }) {
    return <ThemeColorsProvider mode={FALLBACK_THEME_MODE}>{children}</ThemeColorsProvider>;
}

const makeErrorStyles = (colors: ColorScheme) => StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.bgPrimary,
        paddingHorizontal: Spacing.xl,
    },
    card: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: colors.bgCard,
        borderRadius: Radius.card,
        padding: Spacing.xxl,
        alignItems: 'center',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
    },
    // The glyph stands on the card by itself; a tinted disc behind it only added noise.
    iconBadge: {
        width: 72,
        height: 72,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: Spacing.lg,
    },
    appMark: { width: 72, height: 72 },
    title: {
        ...Type.title,
        color: colors.textPrimary,
        textAlign: 'center',
        marginBottom: Spacing.sm,
        letterSpacing: -0.3,
    },
    message: {
        fontSize: FontSize.md,
        lineHeight: 22,
        color: colors.textMuted,
        textAlign: 'center',
        marginBottom: Spacing.xl,
    },
    buttonGroup: {
        width: '100%',
        gap: Spacing.sm,
    },
    detailsToggle: {
        marginTop: Spacing.md,
    },
    detailsBox: {
        width: '100%',
        marginTop: Spacing.md,
        backgroundColor: colors.bgSecondary,
        borderRadius: Radius.inset,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: colors.border,
        padding: Spacing.md,
    },
    detailsScroll: {
        maxHeight: 140,
    },
    detailsText: {
        fontSize: FontSize.xs,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
        color: colors.textSecondary,
        lineHeight: 18,
    },
    copyRow: {
        alignItems: 'center',
        marginTop: Spacing.sm,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: colors.border,
    },
});

// The web-only startup gate (`WebDbGate`) is rendered into the static document, where the server
// cannot know the visitor's appearance; a themed placeholder would not match on hydration. It and
// the second-tab bar stay on the light palette.
export const errorStyles = makeErrorStyles(Colors);

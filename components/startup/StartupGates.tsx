import type { ReactNode } from 'react';
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import {
    ActivityIndicator,
    Appearance,
    Image,
    Platform,
    View,
} from 'react-native';
import { Text } from '../../components/AppText';
import { TextScaleProvider } from '../../components/AppText';
import SecondaryTabNotice from '../../components/SecondaryTabNotice';
import { ShieldAlertGlyph } from '../../components/UiGlyphs';
import { Button } from '../../components/ui/Button';
import {
    Colors,
    DARK_MODE_UI_ENABLED,
    FontSize,
    Spacing,
    ThemeColorsProvider,
    useThemeColors,
} from '../../constants/theme';
import { useAccount } from '../../contexts/AccountContext';
import { useAppSettings, useStartupStatus } from '../../contexts/AppContext';
import { useSystemI18n } from '../../hooks/useI18n';
import { errorLog } from '../../lib/errorReporter';
import {
    flushDatabaseWrites,
    initWebDb,
    isDamagedDatabaseError,
    isPrimaryTab,
    isSavingFailing,
    isStorageReadError,
    subscribeToSaveState,
} from '../../lib/db';
import { textSizeMultiplier } from '../../lib/textScale';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { errorStyles } from './AppErrorBoundary';
import CollectionRecovery from './CollectionRecovery';
import { useSplashHandoff } from './splashHandoff';

const APP_MARK = require('../../assets/app-mark.png');

/**
 * Shown only when startup outlives the splash. It repeats the splash's own background so the
 * handover reads as the launch image gaining a spinner rather than as a second loading screen.
 */
function StartupProgress() {
    const colors = useThemeColors();
    const { t } = useSystemI18n();
    return (
        <View style={[errorStyles.container, { backgroundColor: colors.bgPrimary }]}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={{ fontSize: FontSize.md, color: colors.textMuted, marginTop: Spacing.lg }}>
                {t('common.loading')}
            </Text>
        </View>
    );
}

/** Ensures the web SQLite (sql.js) database is ready before any screen renders. */
export function WebDbGate({ children }: { children: React.ReactNode }) {
    const { t } = useSystemI18n();
    const [ready, setReady] = useState(Platform.OS !== 'web');
    const [error, setError] = useState<string | null>(null);
    const [damaged, setDamaged] = useState(false);

    useEffect(() => {
        if (Platform.OS !== 'web') return;

        initWebDb()
            .then(() => setReady(true))
            .catch((e) => {
                console.error('[WebDbGate] initWebDb failed:', e);
                errorLog.record(e, { kind: 'startup', fatal: true });
                if (isDamagedDatabaseError(e)) {
                    setDamaged(true);
                    return;
                }
                setError(isStorageReadError(e)
                    ? t('root.storageReadError')
                    : e instanceof Error ? e.message : String(e));
            });
    }, []);

    if (damaged) return <CollectionRecovery />;

    if (error) {
        const safeMessage = userFacingErrorMessage(error, t('common.genericError'));
        return (
            <View style={errorStyles.container}>
                <View style={errorStyles.card}>
                    <View style={errorStyles.iconBadge}>
                        <ShieldAlertGlyph color={Colors.accent} size={38} />
                    </View>
                    <Text style={errorStyles.title}>{t('root.databaseError')}</Text>
                    <Text style={errorStyles.message}>{safeMessage}</Text>
                    <View style={errorStyles.buttonGroup}>
                        <Button
                            label={t('common.retry')}
                            // sql.js keeps a failed WebAssembly start for the life of the page, so a
                            // second attempt in place fails at once; a reload starts everything afresh.
                            onPress={() => window.location.reload()}
                        />
                    </View>
                </View>
            </View>
        );
    }

    if (!ready) {
        return (
            <View style={errorStyles.container}>
                <Image source={APP_MARK} style={errorStyles.appMark} accessibilityIgnoresInvertColors />
                {/* Locale discovery differs between static rendering and the user's browser.
                    Keep the hydration placeholder language-neutral so React can attach without
                    replacing the security-hardened server document. */}
                <Text style={{ fontSize: FontSize.lg, color: Colors.textMuted, marginTop: Spacing.sm }}>TusAnkim</Text>
            </View>
        );
    }

    return (
        <>
            {Platform.OS === 'web' && !isPrimaryTab() && (
                <SecondaryTabNotice message={t('root.secondaryTab')} />
            )}
            {Platform.OS === 'web' ? <SaveFailureNotice /> : null}
            {children}
        </>
    );
}

/** Says that the latest changes are only in this page's memory, for as long as that is so. */
function SaveFailureNotice() {
    const { t } = useSystemI18n();
    const failing = useSyncExternalStore(subscribeToSaveState, isSavingFailing, () => false);
    if (!failing) return null;
    return (
        <SecondaryTabNotice
            message={t('root.saveFailing')}
            // A retry that fails again leaves the line where it is.
            action={{ label: t('common.retry'), onPress: () => { void flushDatabaseWrites().catch(() => undefined); } }}
        />
    );
}

/** Applies the current system/light/dark preference and the text size to every screen. */
export function ThemeGate({ children }: { children: React.ReactNode }) {
    const { settings } = useAppSettings();
    const activeMode = DARK_MODE_UI_ENABLED ? settings.themeMode : 'light';
    const textMultiplier = textSizeMultiplier(settings.textSizeLevel);

    // Our palette only covers what this app draws. Keyboards, native form sheets, scroll
    // indicators and the status bar follow the process-wide trait instead, so an explicit
    // Light/Dark preference has to reach UIKit as well — otherwise a dark collection is
    // reviewed with a white keyboard over it. 'system' clears the override.
    useEffect(() => {
        if (Platform.OS === 'web') return;
        // React Native 0.86 replaced `null` with 'unspecified' as the value that clears the override.
        Appearance.setColorScheme(activeMode === 'system' ? 'unspecified' : activeMode);
    }, [activeMode]);

    return (
        <ThemeColorsProvider mode={activeMode} accent={settings.accentColor}>
            <TextScaleProvider multiplier={textMultiplier}>{children}</TextScaleProvider>
        </ThemeColorsProvider>
    );
}

/**
 * Holds route screens until startup finishes. Several screens read SQLite in state initializers,
 * and a fresh install has no tables until migrations complete. Purchased content is installed
 * later, from the store screen, so this gate never waits on the network. It also waits for the
 * stored account session (a local Keychain read, never the network), so the first screen is
 * already the right one: the deck list, or the welcome sign-in on a new installation.
 */
export function StartupGate({ children }: { children: React.ReactNode }) {
    const { isLoading, startupError } = useStartupStatus();
    const { ready: accountReady } = useAccount();
    const ready = (!isLoading && accountReady) || Boolean(startupError);
    const splashReleased = useSplashHandoff(ready);

    if (ready) return children;
    // Still covered by the launch image: render nothing rather than a placeholder that would
    // be revealed for one frame during the fade.
    return splashReleased ? <StartupProgress /> : null;
}

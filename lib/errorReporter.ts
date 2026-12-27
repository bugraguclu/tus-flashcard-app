import { Platform } from 'react-native';
import { createErrorLog, type ErrorEnvironment } from './errorLog';
import { errorLogStorage } from './errorLogStorage';

/** This device's error log, and the handlers that feed it (`installErrorHandlers`). */

let currentRoute = '';

/** The open screen as Expo Router's route segments: patterns, so no deck, card or invite code. */
export function setErrorLogRoute(segments: readonly string[]): void {
    currentRoute = segments.join('/').slice(0, 100);
}

function appVersion(): string {
    try {
        const Constants = (require('expo-constants') as typeof import('expo-constants')).default;
        const version = Constants.expoConfig?.version ?? '?';
        const build = Constants.platform?.ios?.buildNumber;
        return build ? `${version} (${build})` : version;
    } catch {
        return '?';
    }
}

/** Browser and major version only; the full user agent would say more than a bug needs. */
export function browserName(userAgent: string): string {
    const names: [RegExp, string][] = [
        [/(?:Edg|EdgiOS)\/(\d+)/, 'Edge'],
        [/(?:Firefox|FxiOS)\/(\d+)/, 'Firefox'],
        [/(?:Chrome|CriOS)\/(\d+)/, 'Chrome'],
        [/Version\/(\d+).*Safari/, 'Safari'],
    ];
    for (const [pattern, name] of names) {
        const version = pattern.exec(userAgent)?.[1];
        if (version) return `web ${name} ${version}`;
    }
    return 'web';
}

function systemVersion(): string {
    if (Platform.OS === 'web') return browserName(typeof navigator === 'undefined' ? '' : navigator.userAgent);
    return `${Platform.OS === 'ios' ? 'iOS' : Platform.OS} ${String(Platform.Version)}`;
}

function environment(): ErrorEnvironment {
    return { app: appVersion(), os: systemVersion(), route: currentRoute };
}

export const errorLog = createErrorLog(errorLogStorage, environment);

interface NativeErrorUtils {
    getGlobalHandler(): ((error: unknown, isFatal?: boolean) => void) | undefined;
    setGlobalHandler(handler: (error: unknown, isFatal?: boolean) => void): void;
}

interface ErrorGlobals {
    ErrorUtils?: NativeErrorUtils;
    HermesInternal?: {
        hasPromise?: () => boolean;
        enablePromiseRejectionTracker?: (options: {
            allRejections: boolean;
            onUnhandled: (id: number, rejection: unknown) => void;
        }) => void;
    };
    __tusErrorHandlersInstalled?: boolean;
}

/** How often the learner is told: a timer that keeps failing must not stack one alert on another. */
const SURVIVED_NOTICE_INTERVAL_MS = 30_000;

let onSurvivedError: (() => void) | null = null;
let lastSurvivedNoticeAt = Number.NEGATIVE_INFINITY;

/**
 * Keeps a released iPhone app open when a press, a timer or a callback fails, once the app is on
 * screen. React Native ends the app for any such error, so one broken button closed it in the
 * middle of a card. The error is still logged, and `notify` tells the learner that what they asked
 * for did not happen.
 *
 * This is safe because these errors leave the screen as it was: every write runs in a transaction
 * that rolls back before the error gets here, and a screen that fails to draw never comes this way
 * (React hands it to `AppErrorBoundary`, or to React Native directly). Before startup has finished
 * nothing is registered, and the app still closes rather than hang on its launch image.
 */
export function surviveUncaughtErrors(notify: () => void): () => void {
    onSurvivedError = notify;
    return () => { if (onSurvivedError === notify) onSurvivedError = null; };
}

/** True when the error was dealt with here and the app may go on. */
function survive(): boolean {
    if (!onSurvivedError) return false;
    const now = Date.now();
    if (Math.abs(now - lastSurvivedNoticeAt) < SURVIVED_NOTICE_INTERVAL_MS) return true;
    lastSurvivedNoticeAt = now;
    try {
        onSurvivedError();
    } catch {
        // The notice is a courtesy; failing to show it is no reason to close the app.
    }
    return true;
}

function installNativeHandlers(globals: ErrorGlobals, development: boolean): void {
    const errorUtils = globals.ErrorUtils;
    if (errorUtils) {
        const previous = errorUtils.getGlobalHandler();
        errorUtils.setGlobalHandler((error, isFatal) => {
            // First, because React Native's own handler ends the app on a fatal error.
            errorLog.record(error, { kind: 'uncaught', fatal: isFatal === true });
            // Development keeps its red box.
            if (isFatal && !development && survive()) return;
            previous?.(error, isFatal);
        });
    }
    // React Native watches promises only in development, where its handler shows the red box and is
    // left alone. A released app has no handler, so nothing is replaced here.
    if (!development && globals.HermesInternal?.hasPromise?.()) {
        globals.HermesInternal.enablePromiseRejectionTracker?.({
            allRejections: true,
            onUnhandled: (_id, rejection) => { errorLog.record(rejection, { kind: 'rejection' }); },
        });
    }
}

function installWebHandlers(): void {
    window.addEventListener('error', (event) => {
        // A layout notice every browser raises in normal use, not a failure.
        if (/^ResizeObserver loop/.test(event.message)) return;
        errorLog.record(event.error ?? event.message, { kind: 'uncaught' });
    });
    window.addEventListener('unhandledrejection', (event) => {
        errorLog.record(event.reason, { kind: 'rejection' });
    });
}

/**
 * Starts listening, once. What JavaScript cannot see stays unseen: a crash in native code, the
 * system ending the app for memory or a hang, and an error before this file is loaded.
 */
export function installErrorHandlers(development: boolean = typeof __DEV__ !== 'undefined' && __DEV__): void {
    const globals = globalThis as unknown as ErrorGlobals;
    if (globals.__tusErrorHandlersInstalled) return;
    try {
        if (Platform.OS !== 'web') installNativeHandlers(globals, development);
        // The static web build renders the pages where there is no window.
        else if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') installWebHandlers();
        else return;
        globals.__tusErrorHandlersInstalled = true;
    } catch {
        // The log is a help, never a reason for the app not to open.
    }
}

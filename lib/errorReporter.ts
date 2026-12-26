import { Platform } from 'react-native';
import { createErrorLog, type ErrorEnvironment, formatErrorReport } from './errorLog';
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

/** The newest startup failure as text, for the screens shown when the app cannot open. */
export function startupErrorReport(): string {
    return formatErrorReport(errorLog.entries().filter((entry) => entry.kind === 'startup').slice(0, 1));
}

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

function installNativeHandlers(globals: ErrorGlobals, development: boolean): void {
    const errorUtils = globals.ErrorUtils;
    if (errorUtils) {
        const previous = errorUtils.getGlobalHandler();
        errorUtils.setGlobalHandler((error, isFatal) => {
            // First, because React Native's own handler ends the app on a fatal error.
            errorLog.record(error, { kind: 'uncaught', fatal: isFatal === true });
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

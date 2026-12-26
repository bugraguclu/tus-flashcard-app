// First, so an error in any module loaded after it reaches the error log.
import '../lib/installErrorHandlers';
import { useEffect, useRef, useState } from 'react';
import { Stack, useNavigationContainerRef, usePathname, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import {
    Linking,
    Platform,
    View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
    useIsDarkTheme,
    useThemeColors,
} from '../constants/theme';
import { DialogHost } from '../components/DialogHost';
import { AppProvider, useStartupStatus } from '../contexts/AppContext';
import { AccountProvider } from '../contexts/AccountContext';
import { SyncProvider } from '../contexts/SyncContext';
import { GoldTrialProvider } from '../contexts/GoldTrialContext';
import AccountFirstRunGate from '../components/account/AccountFirstRunGate';
import SignedOutNotice from '../components/account/SignedOutNotice';
import WelcomeGate from '../components/welcome/WelcomeGate';
import { useI18n } from '../hooks/useI18n';
import { onStudyReminderOpened } from '../lib/studyNotifications';
import { onStopwatchAlertOpened } from '../lib/stopwatchNotifications';
import { useStopwatchActivitySync } from '../hooks/useStopwatchActivitySync';
import { useStopwatchReminderSync } from '../hooks/useStopwatchReminderSync';
import { useStudyWidget } from '../hooks/useStudyWidget';
import { externalActionRoute } from '../lib/externalActionRoute';
import { setErrorLogRoute } from '../lib/errorReporter';
import PageTitle, { PageTitleLocaleContext, usePageTitleLocale } from '../components/PageTitle';
import { attachIncomingUrlHandler, incomingUrlNavigation, startIncomingUrls } from '../lib/incomingUrl';
import { externalLinkRejectionText } from '../lib/externalLinkRejection';
import { openWidgetLink, widgetLinkTarget } from '../lib/widgetLink';
import { alert as showAlert } from '../lib/confirm';
import WebAppIntegrations from '../components/WebAppIntegrations';
import { returnToDeckList } from '../lib/backNavigation';
import { AppErrorBoundary } from '../components/startup/AppErrorBoundary';
import { StartupGate, ThemeGate, WebDbGate } from '../components/startup/StartupGates';
// Imported here, ahead of the router, so its `popstate` listener is added before the router's.
import '../lib/webPopStateGuard';

// Hold the native splash until a real screen can paint. Without this it disappears the moment
// the JS bundle mounts — long before migrations finish — so a cold launch shows the launch
// image, then a blank frame, then a placeholder, before any content exists. Called in global
// scope (not an effect) because by the first render the splash may already be gone.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ duration: 250, fade: true });

// Files handed over by Files and x-callback requests are subscribed to here, once, rather than
// when the navigator mounts: one that arrives during startup or behind the crash screen waits in
// lib/incomingUrl.ts, and the launch URL is read once, so a remount cannot open it again.
// AppStack opens them once startup has succeeded. The web build takes files in WebAppIntegrations.
if (Platform.OS !== 'web') startIncomingUrls(Linking);

// Expo's default web template pins html/body/#root to 100% height; without it every
// ScrollView/FlatList on web computes a 0px viewport — content still paints (overflow)
// but nothing can scroll, so long lists appear cut off at the first screenful.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = 'html, body, #root { height: 100%; } body { overflow: hidden; }';
    document.head.appendChild(style);
}

// Routed utility screens behave as native iPhone sheets: UIKit owns the grabber, rounded
// surface and pull-down dismissal. Other platforms keep their existing modal presentation.
const dismissibleSheetPresentation = Platform.OS === 'ios'
    ? {
        presentation: 'formSheet' as const,
        sheetAllowedDetents: [1],
        sheetGrabberVisible: true,
    }
    : { presentation: 'modal' as const };

/** Renders the navigator + DialogHost; lives inside ThemeGate so it can read live theme colors. */
function AppStack() {
    const pathname = usePathname();
    // While drawing, not in an effect: a screen that fails to draw never gets as far as an effect,
    // and the error log would name the screen before it.
    setErrorLogRoute(useSegments());
    const rootOwnsMain = pathname !== '/' && pathname !== '/decks';
    const appMainRef = useRef<View>(null);
    // Written on the element rather than passed as `role`: react-native-web draws a view with the
    // main role as <main> instead of <div>, and that change of element rebuilt every screen under
    // it, so opening the editor from a card lost its shown answer, its undo steps and its ink.
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const main = appMainRef.current as unknown as HTMLElement | null;
        if (rootOwnsMain) {
            main?.setAttribute('role', 'main');
            main?.setAttribute('tabindex', '-1');
        } else {
            main?.removeAttribute('role');
            main?.removeAttribute('tabindex');
        }
    }, [rootOwnsMain]);
    const router = useRouter();
    const colors = useThemeColors();
    const isDarkTheme = useIsDarkTheme();
    const { t, locale } = useI18n();
    usePageTitleLocale(locale);
    const navigationRef = useNavigationContainerRef();
    const { isLoading, startupError } = useStartupStatus();
    // This stack also mounts when startup fails or times out, to show the startup screen; until
    // the collection is open nothing may be opened over that screen (or write beside a migration).
    const startupSucceeded = !isLoading && !startupError;

    // The page's own chrome — scroll bars, native date and time inputs, the mobile address bar and
    // an installed app's title bar — follows the app's Light/Dark/System choice, as UIKit does on
    // iPhone, rather than the system scheme the static page could only guess from.
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined') return;
        document.documentElement.style.colorScheme = isDarkTheme ? 'dark' : 'light';
        document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
            meta.setAttribute('content', colors.bgPrimary);
        });
    }, [colors.bgPrimary, isDarkTheme]);

    // The static page is served as Turkish; once English is chosen, screen readers, hyphenation
    // and the browser's translate offer need the document language to say so.
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined') return;
        document.documentElement.lang = locale;
    }, [locale]);

    // The only handler for file hand-offs and x-callback actions: `app/+native-intent.tsx` keeps
    // Expo Router from also reading these URLs as screen addresses. The queue catches a failing
    // collection lookup, so a bad request cannot take the app down.
    useEffect(() => {
        if (Platform.OS === 'web' || !startupSucceeded) return undefined;
        return attachIncomingUrlHandler((url) => {
            const current = navigationRef.getCurrentRoute() as { name?: string } | undefined;
            const widgetTarget = widgetLinkTarget(url);
            if (widgetTarget) {
                openWidgetLink(widgetTarget, current?.name, router);
                return;
            }
            const navigation = incomingUrlNavigation(url, current?.name, externalActionRoute);
            if (!navigation) return;
            if (navigation.method === 'reject') {
                // A request that cannot be carried out says why instead of doing nothing.
                const { title, message } = externalLinkRejectionText(locale, navigation.rejection);
                showAlert(title, message);
                return;
            }
            if (navigation.method === 'replace') router.replace(navigation.href as any);
            else router.push(navigation.href as any);
        });
    }, [navigationRef, router, startupSucceeded, locale]);

    // The web build takes reminder clicks in WebAppIntegrations, which is mounted below.
    useEffect(() => {
        if (Platform.OS !== 'ios') return undefined;
        return onStudyReminderOpened(() => returnToDeckList(router));
    }, [router]);

    useStopwatchReminderSync(startupSucceeded, locale);
    useStopwatchActivitySync(startupSucceeded, locale);
    useStudyWidget(startupSucceeded, locale);

    // A Kronometre block reminder brings the stopwatch to the front, unless it already is.
    useEffect(() => onStopwatchAlertOpened(() => {
        const current = navigationRef.getCurrentRoute() as { name?: string } | undefined;
        if (current?.name !== 'stopwatch') router.push('/stopwatch' as any);
    }), [router, navigationRef]);

    return (
        <>
            {/* Follows the theme the app resolved rather than iOS ("auto"): the in-app Light/Dark
                choice can differ from the system appearance, and the clock has to stay legible on
                the page that is actually drawn. */}
            <StatusBar style={isDarkTheme ? 'light' : 'dark'} />
            {Platform.OS === 'web' ? <WebAppIntegrations /> : null}
            <View ref={appMainRef} style={{ flex: 1 }} nativeID="tus-app-main">
            <Stack
                screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: colors.bgPrimary },
                    // Screens left behind on the stack keep their state but stop rendering, so a
                    // collection invalidation only costs a re-render on the screen being looked
                    // at instead of on every editor, browser and stats screen still mounted.
                    freezeOnBlur: true,
                }}
            >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen
                    name="catalog"
                    options={{
                        // A screen to browse, opened from Decks: pushed like Statistics or the
                        // browser, so the back swipe works from anywhere on it. As a full-screen
                        // modal it had no gesture at all, only its close button.
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="browser"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="settings"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="stats"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="study-calendar"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="stopwatch"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="study-analysis"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="study-plans"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="study-plan-wizard"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="card-plan"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="study-clear"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="editor"
                    options={{
                        // The note editor is a complete work surface. A full-screen native
                        // presentation prevents iOS from turning it into a rounded page sheet
                        // and keeps nested dialogs (tags, attachments, formatting) attached to
                        // the active screen.
                        presentation: 'fullScreenModal',
                        gestureEnabled: false,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="card-info"
                    options={{
                        ...dismissibleSheetPresentation,
                        gestureEnabled: true,
                        gestureDirection: 'vertical',
                        // The screen draws its own title and back control. A native header on top
                        // of that repeated both and pushed the first section under the bar.
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="import"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="export"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="backups"
                    options={{
                        // Backup management is a canonical full-screen workflow. Keep it out of
                        // a nested sheet so iOS owns the horizontal back gesture and the screen's
                        // own header provides the visible back affordance.
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="empty-cards"
                    options={{
                        // Empty Cards can delete persisted cards, so it is a distinct route with
                        // native back navigation rather than a modal embedded in Decks.
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="error-log"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="sign-in"
                    options={{
                        // A form with a keyboard: a full-screen surface with its own close button,
                        // so a pull on the scroll view can never discard what was typed.
                        presentation: 'fullScreenModal',
                        gestureEnabled: false,
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="account"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen
                    name="invite"
                    options={{
                        presentation: 'card',
                        gestureEnabled: true,
                        gestureDirection: 'horizontal',
                        headerShown: false,
                    }}
                />
                <Stack.Screen name="davet/[code]" options={{ headerShown: false, animation: 'none' }} />
                <Stack.Screen
                    name="note-types"
                    options={{
                        ...dismissibleSheetPresentation,
                        gestureEnabled: true,
                        gestureDirection: 'vertical',
                        headerShown: true,
                        title: t('root.noteTypes'),
                        headerStyle: { backgroundColor: colors.bgSecondary },
                        headerTintColor: colors.accent,
                        // A sheet's title is ink, as on every other sheet and screen; the tint is for controls.
                        headerTitleStyle: { color: colors.textPrimary },
                    }}
                />
                <Stack.Screen
                    name="note-type"
                    options={{
                        // The screen draws the shared ScreenHeader, as every routed screen does.
                        headerShown: false,
                        title: t('root.editNoteType'),
                    }}
                />
            </Stack>
            </View>
            <SignedOutNotice />
            <DialogHost />
        </>
    );
}

export default function RootLayout() {
    const [titleLocale, setTitleLocale] = useState<'tr' | 'en'>('tr');
    return (
        <SafeAreaProvider>
            {/* The browser tab and shared links name the screen; the static pages carry it as well. */}
            <PageTitle locale={titleLocale} />
            <AppErrorBoundary>
                <WebDbGate>
                    <AppProvider>
                        <AccountProvider>
                            <SyncProvider>
                                <GoldTrialProvider>
                                    <PageTitleLocaleContext.Provider value={setTitleLocale}>
                                        <ThemeGate>
                                            <StartupGate>
                                                <WelcomeGate>
                                                    <AccountFirstRunGate>
                                                        <AppStack />
                                                    </AccountFirstRunGate>
                                                </WelcomeGate>
                                            </StartupGate>
                                        </ThemeGate>
                                    </PageTitleLocaleContext.Provider>
                                </GoldTrialProvider>
                            </SyncProvider>
                        </AccountProvider>
                    </AppProvider>
                </WebDbGate>
            </AppErrorBoundary>
        </SafeAreaProvider>
    );
}

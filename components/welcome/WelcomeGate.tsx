import React, { useCallback, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { useIsDarkTheme } from '../../constants/theme';
import { useAccount } from '../../contexts/AccountContext';
import { collectionHasNotes } from '../../lib/accountLocalState';
import { DATA_IMPORT_ROUTE } from '../../lib/dataManagementRoutes';
import {
    dismissWelcome,
    isWelcomeDismissed,
    setPendingWelcomeRoute,
    shouldShowWelcomePage,
} from '../../lib/deckListFirstRun';
import type { StudyPet } from '../../lib/pets';
import { loadStopwatchPrefs, saveStopwatchPrefs } from '../../lib/stopwatchStore';
import { WebKeyboardSupport } from '../account/AccountFirstRunGate';
import OnboardingFlow, { type OnboardingExit } from './OnboardingFlow';

const CHOICE_ROUTE: Record<Exclude<OnboardingExit, 'decks'>, string> = {
    catalog: '/catalog',
    editor: '/editor',
    import: DATA_IMPORT_ROUTE,
    signIn: '/sign-in',
};

/**
 * On a new installation the first-run flow comes before everything else, once. Like the account
 * gate below it, it stands in for the whole navigator rather than sliding over it, so the deck
 * list never flashes first and VoiceOver cannot wander behind it. The deck list opens the screen
 * the learner leaves for over itself, so Back returns there.
 *
 * It is the only welcome: leaving it also settles the account gate's one-time sign-in offer, so a
 * second welcome never follows. Where accounts exist, the first screen offers sign-in as a quiet
 * link, and signing in brings the learner's own settings, so nothing of the flow is kept then.
 *
 * The flow (`OnboardingFlow`) asks for a target branch and an exam date, lets the learner try two
 * cards, notes a daily new-card goal, and sets the appearance, the study buddy, the accent colour, the card
 * text size and a reminder.
 * Only its last screen, Skip or the sign-in link retires it for good; closed halfway, it starts
 * over on the next launch.
 */
export default function WelcomeGate({ children }: { children: React.ReactNode }) {
    const isDark = useIsDarkTheme();
    const { status: accountStatus, resolveFirstRunPrompt } = useAccount();
    const [open, setOpen] = useState(() => shouldShowWelcomePage(collectionHasNotes(), isWelcomeDismissed()));
    const [initialPet] = useState<StudyPet | null>(() => loadStopwatchPrefs().pet ?? null);

    const exit = useCallback((picked: OnboardingExit, chosenPet: StudyPet | null) => {
        if (chosenPet) saveStopwatchPrefs({ ...loadStopwatchPrefs(), pet: chosenPet });
        dismissWelcome();
        resolveFirstRunPrompt();
        setPendingWelcomeRoute(picked === 'decks' ? null : CHOICE_ROUTE[picked]);
        setOpen(false);
    }, [resolveFirstRunPrompt]);

    if (open) {
        return (
            <>
                <StatusBar style={isDark ? 'light' : 'dark'} />
                {Platform.OS === 'web' ? <WebKeyboardSupport /> : null}
                <OnboardingFlow initialPet={initialPet} offerSignIn={accountStatus !== 'disabled'} onExit={exit} />
            </>
        );
    }
    return children;
}

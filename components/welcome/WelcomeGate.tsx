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
import { DEFAULT_STUDY_PET, type StudyPet } from '../../lib/pets';
import { loadStopwatchPrefs, saveStopwatchPrefs } from '../../lib/stopwatchStore';
import { WebKeyboardSupport } from '../account/AccountFirstRunGate';
import PetChoiceScreen from './PetChoiceScreen';
import WelcomeScreen, { type WelcomeChoice } from './WelcomeScreen';

const CHOICE_ROUTE: Record<Exclude<WelcomeChoice, 'decks'>, string> = {
    catalog: '/catalog',
    editor: '/editor',
    import: DATA_IMPORT_ROUTE,
    signIn: '/sign-in',
};

/**
 * On a new installation the welcome page comes before everything else, once. Like the account
 * gate below it, it stands in for the whole navigator rather than sliding over it, so the deck
 * list never flashes first and VoiceOver cannot wander behind it. The deck list opens the screen
 * the learner picks over itself, so Back returns there.
 *
 * It is the only welcome: leaving it also settles the account gate's one-time sign-in offer, so a
 * second welcome never follows. Where accounts exist, the page offers sign-in as a quiet link.
 *
 * Unless the learner signs in, the study buddy page follows before that screen opens: the animal
 * that keeps them company on the Kronometre. Its Continue keeps the pet and retires the welcome
 * for good, so a page closed halfway starts over next launch.
 */
export default function WelcomeGate({ children }: { children: React.ReactNode }) {
    const isDark = useIsDarkTheme();
    const { status: accountStatus, resolveFirstRunPrompt } = useAccount();
    const [step, setStep] = useState<'welcome' | 'pet' | null>(
        () => shouldShowWelcomePage(collectionHasNotes(), isWelcomeDismissed()) ? 'welcome' : null,
    );
    const [choice, setChoice] = useState<WelcomeChoice>('decks');
    const [pet, setPet] = useState<StudyPet>(() => loadStopwatchPrefs().pet ?? DEFAULT_STUDY_PET);

    const finish = useCallback((picked: WelcomeChoice, chosenPet: StudyPet | null) => {
        if (chosenPet) saveStopwatchPrefs({ ...loadStopwatchPrefs(), pet: chosenPet });
        dismissWelcome();
        resolveFirstRunPrompt();
        setPendingWelcomeRoute(picked === 'decks' ? null : CHOICE_ROUTE[picked]);
        setStep(null);
    }, [resolveFirstRunPrompt]);

    // Signing in brings the learner's own settings, the pet among them, so it goes straight there.
    const choose = useCallback((picked: WelcomeChoice) => {
        if (picked === 'signIn') {
            finish(picked, null);
            return;
        }
        setChoice(picked);
        setStep('pet');
    }, [finish]);

    if (step) {
        return (
            <>
                <StatusBar style={isDark ? 'light' : 'dark'} />
                {Platform.OS === 'web' ? <WebKeyboardSupport /> : null}
                {step === 'welcome' ? (
                    <WelcomeScreen onChoose={choose} offerSignIn={accountStatus !== 'disabled'} />
                ) : (
                    <PetChoiceScreen pet={pet} onChange={setPet} onContinue={() => finish(choice, pet)} onBack={() => setStep('welcome')} />
                )}
            </>
        );
    }
    return children;
}

import React, { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SignInScreen from '../components/account/SignInScreen';
import type { SignInMode } from '../components/account/useSignInFlow';
import { useAccount } from '../contexts/AccountContext';
import { useGoldTrial } from '../contexts/GoldTrialContext';

const ROUTE_MODES = new Set<SignInMode>(['login', 'register', 'forgot', 'verify']);

/**
 * Sign in or create an account from Settings, or verify the address from the account page.
 * `?offer=gold` comes from the TUS cards: the screen offers the free trial, and once the account
 * is ready GoldTrialContext opens the cards and goes to the deck list.
 */
export default function SignInRoute() {
    const router = useRouter();
    const params = useLocalSearchParams<{ mode?: string; offer?: string }>();
    const { status } = useAccount();
    const gold = useGoldTrial();
    const trialOffer = params.offer === 'gold' && gold.available;
    const requested = ROUTE_MODES.has(params.mode as SignInMode)
        ? params.mode as SignInMode
        : trialOffer ? 'register' : 'login';
    const initialMode = requested === 'verify' && status !== 'signedIn' ? 'login' : requested;

    const leave = React.useCallback(() => {
        if (router.canGoBack()) router.back();
        else router.replace('/settings' as never);
    }, [router]);
    const { openCardsAfterSignIn } = gold;
    // Closed without an account: the cards were not asked for after all.
    const close = React.useCallback(() => {
        if (trialOffer) openCardsAfterSignIn(false);
        leave();
    }, [leave, openCardsAfterSignIn, trialOffer]);
    const finished = React.useCallback(() => {
        if (trialOffer) openCardsAfterSignIn(true);
        leave();
    }, [leave, openCardsAfterSignIn, trialOffer]);

    // Accounts are off in this build: there is nothing to sign in to.
    useEffect(() => {
        if (status === 'disabled') close();
    }, [close, status]);

    return (
        <SignInScreen
            variant="modal"
            initialMode={initialMode}
            sendCodeOnOpen={initialMode === 'verify'}
            onClose={close}
            onFinished={finished}
            trialOffer={trialOffer}
        />
    );
}

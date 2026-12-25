import type { ImperativeRouter } from 'expo-router';
import { useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';
import { getAllDecks, getBuriedKindsForDeck, getDeck, rebuildFilteredDeck, unburyDeck } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import type { SupportedLocale } from '../../lib/i18n';
import { closeReviewerSurface, openReviewerSurface } from '../../lib/reviewerSurface';
import { resolveSubjectDeckId } from '../../lib/subjects';
import type { AppSettings } from '../../lib/types';
import { chooseUnburyKind } from '../../lib/unburyChoice';
import type { CardPayload } from './useCardPayload';
import type { ReviewerSession } from './useReviewerSession';

interface ReviewerNavigationInput {
    session: ReviewerSession;
    cardPayload: CardPayload;
    router: ImperativeRouter;
    setSelectedDeckName: Dispatch<SetStateAction<string | null>>;
    setSelectedSubject: (subject: string | null) => void;
    setSelectedTopic: (topic: string | null) => void;
    setActiveDeckName: (name: string | null) => void;
    invalidateCollection: (change?: CollectionChange) => void;
    l: (turkish: string, english: string) => string;
    settings: AppSettings;
    locale: SupportedLocale;
    collectionVersion: number;
    selectedDeckName: string | null;
    selectedSubject: string | null;
}

/**
 * Leaving for the deck list, switching the deck being studied, and opening the menus.
 */
export function useReviewerNavigation({
    session, cardPayload, router, setSelectedDeckName, setSelectedSubject, setSelectedTopic,
    setActiveDeckName, invalidateCollection, l, settings, locale, collectionVersion, selectedDeckName,
    selectedSubject,
}: ReviewerNavigationInput) {
    const {
        setDeckPickerVisible, emptyStateDeck, setCustomStudyOpen, currentCard, lastStudiedDeckNameRef,
        setReviewerSurface,
    } = session;
    const { renderPayload } = cardPayload;

    // Anki's reviewer top bar: a back arrow leaves study, and flag/more open the options sheet
    // (the flag button jumps straight to the color list).
    /**
     * Leaving the reviewer goes to the deck list, whichever screen study was started from.
     *
     * This is AnkiMobile's contract for the reviewer's top-left button, and its manual states the
     * destination twice: "If you wish to change to a different deck, you can do so by tapping the
     * top left button", and for the congratulations screen "you can tap the top left button to
     * return to the decks list and select a different one". Anki Desktop's Escape leaves the
     * reviewer for the deck browser in the same way.
     *
     * `router.back()` would instead unwind to the deck overview, or to whichever screen study was
     * opened from, which is a different destination each time and would make the label a lie.
     * `router.navigate()` pushes a second deck list over the reviewer in Expo Router, which keeps
     * the reviewer mounted underneath and grows the stack on every round trip; `dismissTo` pops
     * back to the list at the root of this stack, or replaces the reviewer when there is none.
     * https://docs.ankiweb.net/ankimobile/study-screen
     */
    const handleReturnToDecks = useCallback(() => router.dismissTo('/decks'), [router]);
    const openDeckPicker = useCallback(() => setDeckPickerVisible(true), []);
    const handlePickDeck = useCallback((name: string | null) => {
        setDeckPickerVisible(false);
        setSelectedDeckName(name);
        setSelectedSubject(null);
        setSelectedTopic(null);
        setActiveDeckName(name);
    }, [setSelectedDeckName, setSelectedSubject, setSelectedTopic, setActiveDeckName]);
    const handleRebuildFilteredDeck = useCallback(() => {
        if (!emptyStateDeck?.isFiltered) return;
        rebuildFilteredDeck(emptyStateDeck.id);
        invalidateCollection();
    }, [emptyStateDeck, invalidateCollection]);
    // Anki's congratulations screen asks the overview's question when both kinds are buried.
    const handleUnburyDeck = useCallback(async () => {
        if (!emptyStateDeck) return;
        const kind = await chooseUnburyKind(getBuriedKindsForDeck(emptyStateDeck.id), l);
        if (!kind) return;
        unburyDeck(emptyStateDeck.id, settings.dayRolloverHour, kind);
        invalidateCollection();
    }, [emptyStateDeck, settings.dayRolloverHour, invalidateCollection, l]);
    // Anki opens a new custom session as the current deck; here the reviewer simply studies it.
    const handleCustomStudySession = useCallback((sessionDeckName: string) => {
        setCustomStudyOpen(false);
        handlePickDeck(sessionDeckName);
    }, [handlePickDeck]);
    const deckPickerItems = useMemo(() => {
        try {
            return getAllDecks()
                .sort((a, b) => a.name.localeCompare(b.name, locale));
        } catch (e) {
            console.warn('[Study] deck picker list failed:', e);
            return [];
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [collectionVersion, locale]);
    const activeStudyDeckName = useMemo(() => {
        if (currentCard) {
            // Inside a filtered deck the card is parked in the filtered deck itself. The course
            // the user is actually studying is its home deck (odid), and that is the only one of
            // the two the picker's tree can point at.
            const homeDeckId = renderPayload?.card.odid || currentCard.deckId;
            const cardDeck = getDeck(homeDeckId);
            if (cardDeck?.name) return cardDeck.name;
        }
        if (selectedDeckName) {
            return selectedDeckName;
        }
        if (lastStudiedDeckNameRef.current) {
            return lastStudiedDeckNameRef.current;
        }
        if (selectedSubject) {
            try {
                const subjectDeckId = resolveSubjectDeckId(selectedSubject);
                const subjectDeck = getDeck(subjectDeckId);
                if (subjectDeck?.name) return subjectDeck.name;
            } catch {
                // Ignore subject resolution failures
            }
        }
        return selectedDeckName ?? null;
    }, [selectedDeckName, currentCard, selectedSubject, renderPayload]);
    const openMoreMenu = useCallback(() => {
        setReviewerSurface(openReviewerSurface('tools'));
    }, []);
    const openFlagMenu = useCallback(() => {
        setReviewerSurface(openReviewerSurface('flag'));
    }, []);
    const closeOptionsMenu = useCallback(() => {
        setReviewerSurface((current) => closeReviewerSurface(current, 'tools'));
    }, []);
    const closeFlagMenu = useCallback(() => {
        setReviewerSurface((current) => closeReviewerSurface(current, 'flag'));
    }, []);

    return {
        openFlagMenu, openMoreMenu, handleReturnToDecks, handlePickDeck, handleRebuildFilteredDeck,
        handleUnburyDeck, openDeckPicker, closeOptionsMenu, closeFlagMenu, deckPickerItems,
        activeStudyDeckName, handleCustomStudySession,
    };
}

export type ReviewerNavigation = ReturnType<typeof useReviewerNavigation>;

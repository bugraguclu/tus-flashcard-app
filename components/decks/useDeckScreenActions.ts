import type { ImperativeRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import type { useI18n } from '../../hooks/useI18n';
import { createBackupNow } from '../../lib/backup';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { alert, choose } from '../../lib/confirm';
import { takePendingWelcomeRoute } from '../../lib/deckListFirstRun';
import { createDeck, getDeckByName, setDeckCollapsed } from '../../lib/deckManager';
import { normalizeDeckName } from '../../lib/deckNames';
import { getParentDeckName } from '../../lib/models';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import type { DeckListState } from './useDeckListState';

interface DeckScreenActionsInput {
    list: DeckListState;
    l: (turkish: string, english: string) => string;
    refresh: () => void;
    t: ReturnType<typeof useI18n>['t'];
    router: ImperativeRouter;
}

/**
 * Creating a deck, the ⋮ menu's items, and what waits for a closing menu before it opens.
 */
export function useDeckScreenActions({ list, l, refresh, t, router }: DeckScreenActionsInput) {
    const {
        newDeckName, updateExpandedDecks, setNewDeckName, setShowAddDeck, pendingOverflowRouteRef,
        overflowHandoff, setShowOverflowMenu, pendingOverflowActionRef, modal,
        pendingDeckMenuActionRef, deckMenuHandoff, setModal, setShowAddMenu, setFilteredDeckFormDeck,
        setFilteredDeckFormVisible,
    } = list;

    const handleAddDeck = () => {
        const name = newDeckName.trim();
        if (!name) return;
        // A `::` path may not reach under a catalog deck, which takes no decks of the learner's own.
        for (let parent = getParentDeckName(normalizeDeckName(name)); parent; parent = getParentDeckName(parent)) {
            const ancestor = getDeckByName(parent);
            if (ancestor && isCatalogDeck(ancestor)) {
                alert(l('Korumalı Deste', 'Protected Deck'), l('Dahili TUS destelerine alt deste eklenemez.', 'Cannot add subdecks to built-in TUS decks.'));
                return;
            }
        }

        try {
            const created = createDeck(name);
            // A deck added under a closed parent would stay out of sight; open the path to it.
            const ancestors: string[] = [];
            for (let parent = getParentDeckName(created.name); parent; parent = getParentDeckName(parent)) {
                ancestors.push(parent);
                const ancestor = getDeckByName(parent);
                if (ancestor) setDeckCollapsed(ancestor.id, false);
            }
            if (ancestors.length > 0) {
                updateExpandedDecks((prev) => new Set([...prev, ...ancestors]));
            }
            setNewDeckName('');
            setShowAddDeck(false);
            refresh();
        } catch (e) {
            console.warn('[Decks] createDeck failed:', e);
            alert(t('common.error'), userFacingErrorMessage(e, l('Deste oluşturulamadı.', 'Could not create the deck.')));
        }
    };

    const openOverflowRoute = (path: string) => {
        // iOS must finish dismissing the native overflow Modal before Expo Router presents
        // another modal screen, otherwise UIKit rejects the second presentation.
        if (Platform.OS === 'ios') {
            pendingOverflowRouteRef.current = path;
            overflowHandoff.handOff(() => setShowOverflowMenu(false));
            return;
        }
        setShowOverflowMenu(false);
        router.push(path as any);
    };

    const handleOverflowDismiss = () => {
        const path = pendingOverflowRouteRef.current;
        pendingOverflowRouteRef.current = null;
        if (path) router.push(path as any);
        const action = pendingOverflowActionRef.current;
        pendingOverflowActionRef.current = null;
        action?.();
    };

    // Run an action after the overflow Modal has fully closed. iOS rejects presenting
    // another modal (router screen, Alert) while the menu is still dismissing, so defer
    // via onDismiss; other platforms have no such constraint and run immediately.
    const runAfterOverflowClose = (action: () => void) => {
        if (Platform.OS === 'ios') {
            pendingOverflowActionRef.current = action;
            overflowHandoff.handOff(() => setShowOverflowMenu(false));
            return;
        }
        setShowOverflowMenu(false);
        action();
    };

    // Anki's File > Create Backup writes a snapshot straight away and says so; naming one is
    // still available on the Backups screen.
    const handleCreateBackup = () => {
        runAfterOverflowClose(() => {
            void (async () => {
                try {
                    await createBackupNow();
                    const manageBackups = await choose(
                        l('Yedek oluşturuldu', 'Backup created'),
                        l('Güncel veriler yerel bir yedek olarak kaydedildi.', 'Current data was saved as a local backup.'),
                        l('Yedeklerimi yönet', 'Manage my backups'),
                        t('common.close'),
                        { stacked: true },
                    );
                    if (manageBackups) router.push('/backups');
                } catch (e) {
                    console.warn('[Decks] create backup failed:', e);
                    alert(t('common.error'), l('Yedek oluşturulamadı.', 'Could not create a backup.'));
                }
            })();
        });
    };

    // Run an action once the deck menu has closed. UIKit rejects pushing a screen or presenting
    // another modal while the menu sheet is still mounted, so iOS waits until it reports dismissal,
    // which the hand-off brings to the next frame. With no menu up there is nothing to wait for.
    const runAfterDeckModalClose = (action: () => void) => {
        if (Platform.OS === 'ios' && modal?.kind === 'menu') {
            pendingDeckMenuActionRef.current = action;
            deckMenuHandoff.handOff(() => setModal(null));
            return;
        }
        setModal(null);
        action();
    };

    const openDeckMenuRoute = (path: string) => runAfterDeckModalClose(() => router.push(path as any));

    const handleDeckModalDismiss = () => {
        const action = pendingDeckMenuActionRef.current;
        pendingDeckMenuActionRef.current = null;
        action?.();
    };

    const openCreateDeck = () => {
        setShowAddMenu(false);
        setNewDeckName('');
        setShowAddDeck(true);
    };

    // Anki's "Add" toolbar action: open the note editor targeting the current deck. Passing no
    // deckId lets the editor resolve the last-opened deck (activeDeckName), matching Anki's habit
    // of adding to the deck you last studied.
    // The screen picked on the welcome page opens over this list, once.
    useEffect(() => {
        const route = takePendingWelcomeRoute();
        if (route) router.push(route as any);
    }, [router]);

    const openAddCard = useCallback(() => {
        setShowAddMenu(false);
        router.push('/editor' as any);
    }, [router]);

    const openCreateFilteredDeck = () => {
        setShowAddMenu(false);
        setFilteredDeckFormDeck(null);
        setFilteredDeckFormVisible(true);
    };

    return {
        runAfterDeckModalClose, openDeckMenuRoute, handleOverflowDismiss, openOverflowRoute,
        handleCreateBackup, handleAddDeck, openCreateFilteredDeck, openCreateDeck, openAddCard,
        handleDeckModalDismiss,
    };
}

export type DeckScreenActions = ReturnType<typeof useDeckScreenActions>;

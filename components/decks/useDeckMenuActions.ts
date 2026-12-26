import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import type { useI18n } from '../../hooks/useI18n';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { alert, choose, confirm } from '../../lib/confirm';
import {
    countCardsInDeckDeletion,
    createDeck,
    deleteDeck,
    emptyFilteredDeck,
    filteredDeckBuiltCount,
    getAvailableDeckSubtreeName,
    getBuriedCountForDeck,
    getBuriedKindsForDeck,
    getDeck,
    rebuildFilteredDeck,
    renameDeck,
    setDeckCollapsed,
    setDeckDescription,
    unburyDeck,
} from '../../lib/deckManager';
import { normalizeDeckName } from '../../lib/deckNames';
import { normalizeDeckLeafInput } from '../../lib/deckNavigation';
import { type DeckRowMenuAction, deckRowMenuActions } from '../../lib/deckRowMenu';
import { counterFor, formatCount, type SupportedLocale } from '../../lib/i18n';
import { type Deck, getDeckDisplayName, getParentDeckName } from '../../lib/models';
import type { AppSettings } from '../../lib/types';
import { chooseUnburyKind } from '../../lib/unburyChoice';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { requestDeckShortcut } from '../../modules/deck-shortcuts';
import { remapExpandedDeckPaths } from './deckListScreen';
import type { DeckDragState } from './useDeckDragState';
import type { DeckListState } from './useDeckListState';
import { useDeckMovement } from './useDeckMovement';
import type { DeckScreenActions } from './useDeckScreenActions';

interface DeckMenuActionsInput {
    list: DeckListState;
    screenActions: DeckScreenActions;
    drag: DeckDragState;
    l: (turkish: string, english: string) => string;
    t: ReturnType<typeof useI18n>['t'];
    refresh: () => void;
    locale: SupportedLocale;
    settings: AppSettings;
}

/**
 * What a deck's ••• menu does: rename, subdeck, description, shortcut, rebuild, unbury, delete.
 */
export function useDeckMenuActions({ list, screenActions, drag, l, t, refresh, locale, settings }: DeckMenuActionsInput) {
    const n = counterFor(l);
    const {
        setDeckMenu, setModal, setRenameText, setNewSubdeckName, modal, newSubdeckName,
        updateExpandedDecks, setDescriptionText, setDescriptionMarkdown, setDescriptionDeck,
        descriptionText, descriptionMarkdown, setCustomStudyDeck, setFilteredDeckFormDeck,
        setFilteredDeckFormVisible, renameText, followActiveDeckRename,
    } = list;
    const { runAfterDeckModalClose, openDeckMenuRoute } = screenActions;
    const { animateDeckTreeLayout } = drag;

    // ---- Gear menu actions ----

    const openMenu = useCallback((deck: Deck) => {
        let buriedCount = 0;
        try {
            buriedCount = getBuriedCountForDeck(deck.id);
        } catch (e) {
            // A failed count only leaves Unbury out; the overview still offers it.
            console.warn('[Decks] buried count failed:', e);
        }
        setDeckMenu({
            deck,
            actions: deckRowMenuActions({ isFiltered: Boolean(deck.isFiltered), isCatalog: isCatalogDeck(deck), buriedCount }),
        });
        setModal({ kind: 'menu', deck });
    }, []);

    const openRename = (deck: Deck) => {
        if (isCatalogDeck(deck)) {
            alert(l('Korumalı Deste', 'Protected Deck'), l('Dahili TUS desteleri yeniden adlandırılamaz.', 'Built-in TUS decks cannot be renamed.'));
            return;
        }
        // Anki's Rename prompt starts from the full path, so editing a `::` level moves the deck.
        setRenameText(deck.name);
        setModal({ kind: 'rename', deck });
    };

    const openCreateSubdeck = (deck: Deck) => {
        if (isCatalogDeck(deck)) {
            alert(l('Korumalı Deste', 'Protected Deck'), l('Dahili TUS destelerine alt deste eklenemez.', 'Cannot add subdecks to built-in TUS decks.'));
            return;
        }
        setNewSubdeckName('');
        setModal({ kind: 'create-subdeck', deck });
    };

    const handleCreateSubdeck = () => {
        if (modal?.kind !== 'create-subdeck') return;
        if (!normalizeDeckLeafInput(newSubdeckName)) {
            alert(t('common.error'), l('Alt deste adı boş olamaz.', 'The subdeck name cannot be empty.'));
            return;
        }

        // `::` nests further, as in the top-level Add. An existing name selects that deck, and a
        // new deck starts on the default preset, as in Anki.
        const fullName = `${modal.deck.name}::${newSubdeckName.trim()}`;

        try {
            createDeck(fullName);
            setDeckCollapsed(modal.deck.id, false);
            updateExpandedDecks((prev) => {
                const next = new Set(prev);
                next.add(modal.deck.name);
                return next;
            });
            setModal(null);
            refresh();
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        } catch (e) {
            console.warn('[Decks] create subdeck failed:', e);
            alert(t('common.error'), userFacingErrorMessage(
                e,
                l('Alt deste oluşturulamadı. Lütfen tekrar dene.', 'Could not create the subdeck. Please try again.'),
            ));
        }
    };

    const openDescription = (deck: Deck) => {
        if (isCatalogDeck(deck)) {
            alert(l('Korumalı Deste', 'Protected Deck'), l('Dahili TUS destelerinin açıklaması düzenlenemez.', 'Description of built-in TUS decks cannot be edited.'));
            return;
        }
        setDescriptionText(deck.description ?? '');
        setDescriptionMarkdown(deck.descriptionMarkdown === true);
        setDescriptionDeck(deck);
        setModal({ kind: 'description', deck });
    };

    const handleSaveDescription = () => {
        if (modal?.kind !== 'description') return;
        try {
            setDeckDescription(modal.deck.id, descriptionText, descriptionMarkdown);
            setModal(null);
            refresh();
        } catch (e) {
            console.warn('[Decks] description save failed:', e);
            alert(t('common.error'), l('Deste açıklaması kaydedilemedi.', 'Could not save the deck description.'));
        }
    };

    const handleCreateShortcut = async (deck: Deck) => {
        try {
            const webBase = Platform.OS === 'web' ? process.env.EXPO_BASE_URL || '' : '';
            const url = Linking.createURL(webBase + '/', { queryParams: { deck: deck.name } });
            const visibleDeckName = deck.name.replaceAll('::', ' › ');

            if (Platform.OS === 'android') {
                const status = await requestDeckShortcut(String(deck.id), visibleDeckName, url);
                setModal(null);

                if (status === 'requested') {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
                    setTimeout(() => alert(
                        l('Kısayol isteği gönderildi', 'Shortcut requested'),
                        l(
                            `Ana ekran başlatıcın onay istediğinde kabul et. Kısayol “${visibleDeckName}” destesini doğrudan açar.`,
                            `Accept the request when your Home Screen launcher asks. The shortcut opens “${visibleDeckName}” directly.`,
                        ),
                    ), 0);
                    return;
                }

                await Clipboard.setStringAsync(url);
                setTimeout(() => alert(
                    l('Kısayol bağlantısı hazır', 'Shortcut link ready'),
                    l(
                        `Ana ekran başlatıcın otomatik kısayol eklemeyi desteklemiyor. “${visibleDeckName}” destesini açan bağlantı panoya kopyalandı.`,
                        `Your Home Screen launcher does not support automatic shortcut creation. A link that opens “${visibleDeckName}” was copied to the clipboard.`,
                    ),
                ), 0);
                return;
            }

            if (Platform.OS === 'ios') {
                const status = await requestDeckShortcut(String(deck.id), visibleDeckName, url);
                setModal(null);

                if (status === 'created') {
                    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
                    setTimeout(() => alert(
                        l('Kestirme eklendi', 'Shortcut added'),
                        l(
                            `“${visibleDeckName}” kestirmesi Apple Kestirmeler’e eklendi. Çalıştırdığında bu deste doğrudan açılır.`,
                            `The “${visibleDeckName}” shortcut was added to Apple Shortcuts. Running it opens this deck directly.`,
                        ),
                    ), 300);
                    return;
                }

                if (status === 'cancelled') return;

                // Only a development client lacks the native module; a store build reports
                // `unavailable` only when it could not present the Shortcuts sheet just then.
                setTimeout(() => alert(
                    l('Kestirme eklenemedi', 'Could not add shortcut'),
                    __DEV__ && status === 'unavailable'
                        ? l(
                            'Bu özellik Expo Go yerine TusAnkim uygulama yapısında çalışır. Uygulamayı yeniden derleyip tekrar dene.',
                            'This feature works in a TusAnkim app build rather than Expo Go. Rebuild the app and try again.',
                        )
                        : l('Kestirme eklenemedi. Lütfen tekrar dene.', 'The shortcut could not be added. Please try again.'),
                ), 300);
                return;
            }

            await Clipboard.setStringAsync(url);
            setModal(null);
            setTimeout(() => alert(
                l('Kısayol bağlantısı hazır', 'Shortcut link ready'),
                l(
                    `“${visibleDeckName}” destesini doğrudan açan bağlantı panoya kopyalandı.`,
                    `A link that opens “${visibleDeckName}” directly was copied to the clipboard.`,
                ),
            ), 0);
        } catch (e) {
            console.warn('[Decks] shortcut creation failed:', e);
            alert(t('common.error'), l('Deste kısayolu oluşturulamadı.', 'Could not create the deck shortcut.'));
        }
    };

    const openCustomStudy = (deck: Deck) => {
        setCustomStudyDeck(deck);
        setModal({ kind: 'custom', deck });
    };

    const openFilterOptions = (deck: Deck) => runAfterDeckModalClose(() => {
        setFilteredDeckFormDeck(deck);
        setFilteredDeckFormVisible(true);
    });

    const handleRebuildFilter = (deck: Deck) => {
        rebuildFilteredDeck(deck.id);
        const gathered = filteredDeckBuiltCount(deck.id);
        refresh();
        runAfterDeckModalClose(() => alert(l('Deste yeniden oluşturuldu', 'Deck rebuilt'), l(
            `Kartlar kayıtlı arama ve sıralama kurallarıyla yeniden toplandı (${formatCount(gathered, locale)} kart).`,
            `Cards were gathered again using the saved search and sort rules (${formatCount(gathered, locale)} ${gathered === 1 ? 'card' : 'cards'}).`,
        )));
    };

    /** Custom study variants (forgotten / ahead / preview): build the session and offer to study. */

    const handleRename = () => {
        if (modal?.kind !== 'rename') return;
        if (!normalizeDeckLeafInput(renameText)) return;
        // The field holds the full path, as Anki's Rename does. A name another deck already has
        // gets `+` appended until it is free (`ensure_deck_name_unique`).
        const typedName = normalizeDeckName(renameText);
        if (typedName === modal.deck.name) {
            setModal(null);
            return;
        }

        try {
            const nextName = getAvailableDeckSubtreeName(modal.deck.id, typedName);
            renameDeck(modal.deck.id, nextName);
            const renamedName = getDeck(modal.deck.id)?.name ?? nextName;
            updateExpandedDecks((prev) => remapExpandedDeckPaths(prev, modal.deck.name, renamedName));
            followActiveDeckRename(modal.deck.name, renamedName);
            setModal(null);
            refresh();
        } catch (e) {
            console.warn('[Decks] rename failed:', e);
            alert(t('common.error'), userFacingErrorMessage(
                e,
                l('Deste yeniden adlandırılamadı. Lütfen tekrar dene.', 'Could not rename the deck. Please try again.'),
            ));
        }
    };



    const handleDelete = (deck: Deck) => {
        const cardCount = deck.isFiltered ? 0 : countCardsInDeckDeletion(deck.id);
        confirm(
            l('Desteyi sil', 'Delete Deck'),
            deck.isFiltered
                ? l(`"${getDeckDisplayName(deck.name)}" silinecek; kartlar ait oldukları destelere dönecek.`, `"${getDeckDisplayName(deck.name)}" will be deleted; its cards will return to their original decks.`)
                : l(
                    `“${getDeckDisplayName(deck.name)}”, tüm alt desteleri${cardCount > 0 ? ` ve içindeki ${n(cardCount)} kartla` : 'yle'} birlikte silinecek. Başka destelerde kartı olan notlar ve tekrar geçmişin korunur. Hemen sonra çıkan pencerede Geri al ile geri getirebilirsin.`,
                    `“${getDeckDisplayName(deck.name)}” and all of its subdecks${cardCount > 0 ? `, with ${n(cardCount)} ${cardCount === 1 ? 'card' : 'cards'},` : ''} will be deleted. Notes with cards in other decks and your review history are kept. You can bring it back with Undo in the window that follows.`,
                ),
            () => {
                try {
                    const deletion = deleteDeck(deck.id);
                    setModal(null);
                    refresh();
                    if (deletion) void choose(l('Deste silindi', 'Deck deleted'), deck.isFiltered
                        ? l('Kartlar kendi destelerine döndü.', 'Its cards are back in their own decks.')
                        : l(`${n(deletion.cardCount)} kart etkilendi.`, `${n(deletion.cardCount)} cards affected.`), l('Geri al', 'Undo'), l('Bitti', 'Done')).then((undo) => {
                        if (!undo) return;
                        try { deletion.undo(); refresh(); }
                        catch (error) { alert(t('common.error'), userFacingErrorMessage(error, l('Silme geri alınamadı.', 'Could not undo deletion.'))); }
                    });
                } catch (e) {
                    console.warn('[Decks] delete failed:', e);
                    alert(t('common.error'), l('Deste silinemedi.', 'Could not delete the deck.'));
                }
            },
            { destructive: true, confirmLabel: l('Sil', 'Delete') },
        );
    };

    const requestDelete = (deck: Deck) => {
        if (isCatalogDeck(deck)) {
            alert(l('Korumalı Deste', 'Protected Deck'), l('Dahili TUS desteleri silinemez.', 'Built-in TUS decks cannot be deleted.'));
            return;
        }
        runAfterDeckModalClose(() => handleDelete(deck));
    };

    const requestEmptyFilteredDeck = (deck: Deck) => runAfterDeckModalClose(() => confirm(
        l('Filtrelenmiş desteyi boşalt', 'Empty Filtered Deck'),
        l('Kartlar silinmez; ait oldukları destelere döner.', 'Cards are not deleted; they return to their home decks.'),
        () => {
            emptyFilteredDeck(deck.id);
            refresh();
        },
    ));

    // AnkiDroid's deck menu offers Unbury while the deck holds buried cards and, like the overview,
    // asks which kind to wake when both manually buried cards and buried siblings are waiting.
    const requestUnburyDeck = (deck: Deck) => {
        runAfterDeckModalClose(() => {
            void (async () => {
                try {
                    const kind = await chooseUnburyKind(getBuriedKindsForDeck(deck.id), l);
                    if (!kind) return;
                    const count = unburyDeck(deck.id, settings.dayRolloverHour, kind);
                    refresh();
                    alert(
                        l('Gömülü kartlar açıldı', 'Cards Unburied'),
                        l(`${n(count)} kart yeniden çalışılabilir.`, `${n(count)} ${count === 1 ? 'card is' : 'cards are'} available to study again.`),
                    );
                } catch (e) {
                    console.warn('[Decks] unbury failed:', e);
                    alert(t('common.error'), l('Gömülü kartlar açılamadı.', 'Could not unbury the cards.'));
                }
            })();
        });
    };

    const movement = useDeckMovement(settings.deckMovementEnabled === true, (oldName, nextName) => {
        animateDeckTreeLayout();
        updateExpandedDecks((prev) => remapExpandedDeckPaths(prev, oldName, nextName, getParentDeckName(nextName)));
        followActiveDeckRename(oldName, nextName);
        refresh();
    });

    // The menu is a sheet of its own: a dialog or sheet chosen in it opens once it has gone.
    const handleDeckMenuAction = (deck: Deck, action: DeckRowMenuAction) => {
        switch (action) {
            case 'overview': openDeckMenuRoute(`/deck-overview?deck=${encodeURIComponent(deck.name)}`); return;
            case 'add': openDeckMenuRoute(isCatalogDeck(deck) ? '/editor' : `/editor?deckId=${deck.id}`); return;
            case 'browse': openDeckMenuRoute(`/browser?deck=${encodeURIComponent(deck.name)}`); return;
            case 'move': runAfterDeckModalClose(() => movement.open(deck)); return;
            case 'rename': runAfterDeckModalClose(() => openRename(deck)); return;
            case 'createSubdeck': runAfterDeckModalClose(() => openCreateSubdeck(deck)); return;
            case 'options': openDeckMenuRoute(`/deck-options?deckId=${deck.id}`); return;
            case 'customStudy': runAfterDeckModalClose(() => openCustomStudy(deck)); return;
            case 'export': openDeckMenuRoute(`/export?deck=${encodeURIComponent(deck.name)}`); return;
            case 'filterOptions': openFilterOptions(deck); return;
            case 'rebuild': handleRebuildFilter(deck); return;
            case 'empty': requestEmptyFilteredDeck(deck); return;
            case 'unbury': requestUnburyDeck(deck); return;
            case 'shortcut': void handleCreateShortcut(deck); return;
            case 'description': runAfterDeckModalClose(() => openDescription(deck)); return;
            case 'delete': requestDelete(deck); return;
        }
    };

    return {
        movement, openMenu, handleRename, handleCreateSubdeck, handleSaveDescription,
        handleDeckMenuAction,
    };
}

export type DeckMenuActions = ReturnType<typeof useDeckMenuActions>;

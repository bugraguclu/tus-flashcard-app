import { useCallback } from 'react';
import type { useI18n } from '../../hooks/useI18n';
import { flagForSelection } from '../../lib/browserFlags';
import { flagSelectedCards, toggleSelectedSuspend } from '../../lib/browserSelection';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { alert } from '../../lib/confirm';
import { getDeck } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import { moveCardsToDeckWithFsrs } from '../../lib/fsrsMaintenance';
import type { CardFlag } from '../../lib/models';
import { undoCardsMovedToDeck } from '../../lib/noteManager';
import { setDbSetting } from '../../lib/storage';
import { type BrowserCardSortKey, type BrowserTableMode, setCardSuspended } from '../../lib/studyRepository';
import type { AppSettings } from '../../lib/types';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { ALL_CARD_FLAGS } from './browserHelpers';
import type { BrowserCards } from './useBrowserCards';
import type { BrowserSelection } from './useBrowserSelection';
import type { BrowserState } from './useBrowserState';

interface BrowserActionsInput {
    cards: BrowserCards;
    view: BrowserState;
    selection: BrowserSelection;
    bumpDataVersion: (change?: CollectionChange) => void;
    t: ReturnType<typeof useI18n>['t'];
    l: (turkish: string, english: string) => string;
    settings: AppSettings;
}

/**
 * What the menus do to the selection and to the table's options.
 */
export function useBrowserActions({ cards, view, selection, bumpDataVersion, t, l, settings }: BrowserActionsInput) {
    const { reload } = cards;
    const {
        setShowSelectionMenu, setSelectionTagBaseline, setShowSelectionTags, setShowFlagFilterMenu,
        setSortKey, setShowSortPicker, setSortDescending, setShowAnswerSnippet, setShowScheduleDetails,
        setShowImageThumbnails, setTableMode, setExpandedCard, setShowOptions, flagPickerMode,
        setFlagPickerMode, setFlagFilters, setShowDeckPicker, setLastDeckMove, setShowOverflowMenu,
        lastDeckMove,
    } = view;
    const {
        selectedNotes, closeSelection, selectedActionCardIds, hasCatalogCardsSelected,
        hasCatalogNotesSelected,
    } = selection;

    const refreshSelection = useCallback((change?: CollectionChange) => {
        bumpDataVersion(change);
        reload();
    }, [bumpDataVersion, reload]);

    const runSelectionAction = useCallback((action: () => void, change?: CollectionChange) => {
        setShowSelectionMenu(false);
        try {
            action();
            refreshSelection(change);
        } catch (error) {
            console.warn('[Browser] selection action failed:', error);
            alert(t('common.error'), userFacingErrorMessage(
                error,
                l('İşlem tamamlanamadı. Lütfen tekrar dene.', 'The action could not be completed. Please try again.'),
            ));
        }
    }, [refreshSelection, t, l]);

    const openSelectionTags = useCallback(() => {
        if (selectedNotes.length === 0) return;
        const common = selectedNotes[0].tags.filter((tag) => (
            selectedNotes.every((note) => note.tags.some((candidate) => candidate.normalize('NFC').toLocaleLowerCase() === tag.normalize('NFC').toLocaleLowerCase()))
        ));
        setSelectionTagBaseline(common);
        setShowSelectionMenu(false);
        setShowSelectionTags(true);
    }, [selectedNotes]);

    const openFlagFilter = useCallback(() => {
        setShowFlagFilterMenu((visible) => !visible);
    }, []);

    const updateSort = useCallback((nextSortKey: BrowserCardSortKey) => {
        setSortKey(nextSortKey);
        setDbSetting('browser_sort_key', nextSortKey);
        setShowSortPicker(false);
    }, []);

    const updateSortDirection = useCallback((descending: boolean) => {
        setSortDescending(descending);
        setDbSetting('browser_sort_desc', descending ? '1' : '0');
    }, []);

    const updateBrowserOption = useCallback((key: 'answer' | 'schedule' | 'thumbnails', value: boolean) => {
        if (key === 'answer') setShowAnswerSnippet(value);
        if (key === 'schedule') setShowScheduleDetails(value);
        if (key === 'thumbnails') setShowImageThumbnails(value);
        setDbSetting(`browser_show_${key}`, value ? '1' : '0');
    }, []);

    const updateTableMode = useCallback((mode: BrowserTableMode) => {
        setTableMode(mode);
        setDbSetting('browser_table_mode', mode);
        setExpandedCard(null);
        closeSelection();
        setShowOptions(false);
    }, [closeSelection]);

    const applyFlag = useCallback((flag: CardFlag) => {
        if (flagPickerMode === 'selection') {
            runSelectionAction(
                () => flagSelectedCards(selectedActionCardIds, flagForSelection(selectedActionCardIds, flag)),
                { keepsStudyQueue: true },
            );
        }
        setFlagPickerMode(null);
    }, [flagPickerMode, selectedActionCardIds, runSelectionAction]);

    const toggleFlagFilter = useCallback((flag: CardFlag) => {
        setFlagFilters((current) => (
            current.includes(flag)
                ? current.filter((candidate) => candidate !== flag)
                : [...current, flag].sort((a, b) => a - b)
        ));
    }, []);

    const toggleAllFlagFilters = useCallback(() => {
        setFlagFilters((current) => (
            current.length === ALL_CARD_FLAGS.length ? [] : [...ALL_CARD_FLAGS]
        ));
    }, []);

    const clearNoFlagFilter = useCallback(() => {
        setFlagFilters((current) => {
            const colored = current.filter((candidate) => candidate !== 0);
            return colored.length === 0 ? [...ALL_CARD_FLAGS] : colored;
        });
    }, []);

    const clearColoredFlagFilters = useCallback(() => {
        setFlagFilters((current) => {
            const hasNoFlag = current.includes(0);
            return hasNoFlag ? [0] : [...ALL_CARD_FLAGS];
        });
    }, []);

    const moveSelectionToDeck = useCallback((targetDeckId: number) => {
        const targetDeck = getDeck(targetDeckId);
        if (!targetDeck || targetDeck.isFiltered) return;
        if (hasCatalogCardsSelected || hasCatalogNotesSelected) {
            alert(
                l('Katalog Korumalı', 'Catalog Protected'),
                l('Seçilen kartlar arasında dahili TUS kartları bulunuyor. Dahili TUS kartlarının destesi değiştirilemez.', 'The selection contains built-in TUS cards. Built-in catalog cards cannot be moved to another deck.')
            );
            setShowDeckPicker(false);
            return;
        }
        if (isCatalogDeck(targetDeckId)) {
            alert(
                l('Katalog Korumalı', 'Catalog Protected'),
                l('Katalog destelerine dışarıdan kart taşınamaz.', 'Cards cannot be moved into catalog decks.')
            );
            setShowDeckPicker(false);
            return;
        }
        try {
            const move = moveCardsToDeckWithFsrs(selectedActionCardIds, targetDeckId, settings);
            if (move.length > 0) setLastDeckMove(move);
        } catch (e) {
            alert(t('common.error'), userFacingErrorMessage(e, l('Kartlar taşınamadı.', 'Cards could not be moved.')));
        }
        setShowDeckPicker(false);
        closeSelection();
        bumpDataVersion();
        reload();
    }, [selectedActionCardIds, hasCatalogCardsSelected, hasCatalogNotesSelected, closeSelection, bumpDataVersion, reload, l, t, settings]);

    const undoDeckMove = useCallback(() => {
        setShowOverflowMenu(false);
        if (lastDeckMove.length === 0) return;
        runSelectionAction(() => {
            undoCardsMovedToDeck(lastDeckMove);
            setLastDeckMove([]);
        });
    }, [lastDeckMove, runSelectionAction]);

    const toggleSelectionSuspended = useCallback(() => {
        if (selectedActionCardIds.length === 0) return;
        runSelectionAction(() => { toggleSelectedSuspend(selectedActionCardIds, settings.dayRolloverHour); });
    }, [selectedActionCardIds, settings.dayRolloverHour, runSelectionAction]);

    /** The Suspend button of one row. */
    const toggleSuspend = useCallback((cardId: number, isSuspended: boolean) => {
        runSelectionAction(() => setCardSuspended(cardId, !isSuspended, settings.dayRolloverHour));
    }, [settings.dayRolloverHour, runSelectionAction]);

    return {
        clearColoredFlagFilters, clearNoFlagFilter, toggleSelectionSuspended, openSelectionTags,
        refreshSelection, runSelectionAction, openFlagFilter, toggleAllFlagFilters, toggleFlagFilter,
        undoDeckMove, updateSort, updateSortDirection, applyFlag, updateBrowserOption, updateTableMode,
        moveSelectionToDeck, toggleSuspend,
    };
}

export type BrowserActions = ReturnType<typeof useBrowserActions>;

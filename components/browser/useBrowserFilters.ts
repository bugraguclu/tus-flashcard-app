import { useCallback, useMemo, type Dispatch, type SetStateAction } from 'react';
import { formatCount, type SupportedLocale } from '../../lib/i18n';
import { groupSearchAlternatives, literalSearchNameTerm, upgradeLegacyStateTerms } from '../../lib/searchQuery';
import { renameTagFilters } from '../../lib/tagRename';
import { ALL_CARD_FLAGS } from './browserHelpers';
import type { BrowserScope } from './useBrowserScope';
import type { BrowserSelection } from './useBrowserSelection';
import type { BrowserState } from './useBrowserState';

interface BrowserFiltersInput {
    scope: BrowserScope;
    view: BrowserState;
    selection: BrowserSelection;
    locale: SupportedLocale;
    setDeckName: Dispatch<SetStateAction<string | null>>;
}

/**
 * The filters as one search text, clearing them, and the tools that take that search along.
 */
export function useBrowserFilters({ scope, view, selection, locale, setDeckName }: BrowserFiltersInput) {
    const { scopeDeck, allFilterActive, loading, browserSnapshot } = scope;
    const {
        markedOnly, suspendedOnly, tagFilters, flagFilters, searchQuery, setMarkedOnly,
        setSuspendedOnly, setTagFilters, setFlagFilters, debounceRef, setRawQuery,
        setSearchDraftInvalid, setSearchQuery, setExpandedCard, noteTool, setShowTagFilter,
        setNoteTool, setShowOverflowMenu, setFilteredDeckFormSearch, setShowFilteredDeckForm,
    } = view;
    const { closeSelection } = selection;

    const browserSearch = useMemo(() => {
        const terms: string[] = [];
        if (scopeDeck?.isFiltered) {
            if (scopeDeck.searchQuery?.trim()) terms.push(groupSearchAlternatives(upgradeLegacyStateTerms(scopeDeck.searchQuery)));
        } else if (scopeDeck) {
            terms.push(literalSearchNameTerm('deck:', scopeDeck.name));
        }
        if (markedOnly) terms.push('tag:marked');
        if (suspendedOnly) terms.push('is:suspended');
        if (tagFilters.length === 1) {
            terms.push(literalSearchNameTerm('tag:', tagFilters[0]));
        } else if (tagFilters.length > 1) {
            terms.push(`(${tagFilters.map((tag) => literalSearchNameTerm('tag:', tag)).join(' OR ')})`);
        }
        if (flagFilters.length === 0) {
            terms.push(`-(${ALL_CARD_FLAGS.map((flag) => `flag:${flag}`).join(' OR ')})`);
        } else if (flagFilters.length < ALL_CARD_FLAGS.length) {
            const flags = flagFilters.map((flag) => `flag:${flag}`);
            terms.push(flags.length === 1 ? flags[0] : `(${flags.join(' OR ')})`);
        }
        if (searchQuery.trim()) terms.push(terms.length ? groupSearchAlternatives(searchQuery) : searchQuery.trim());
        return terms.join(' ');
    }, [scopeDeck, markedOnly, suspendedOnly, tagFilters, flagFilters, searchQuery]);

    const hasResultFilter = Boolean(searchQuery.trim()) || !allFilterActive;
    // Loaded-page progress is an implementation detail. Keep the toolbar stable and show only
    // the total number of cards in the current scope/filter, including while search is scanning.
    const scopeCountText = loading ? '…' : formatCount(browserSnapshot?.totalCardCount ?? 0, locale);

    const clearBrowserFilters = useCallback(() => {
        setMarkedOnly(false);
        setSuspendedOnly(false);
        setTagFilters([]);
        setFlagFilters([...ALL_CARD_FLAGS]);
    }, []);

    // A duplicate group is listed here, in place: as Anki's dialog replaces the browser's search,
    // the group's search runs over the whole collection with no filter chips. Sort and table
    // mode stay as they are.
    const showSearchInPlace = useCallback((search: string) => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        setDeckName(null);
        clearBrowserFilters();
        setRawQuery(search);
        setSearchDraftInvalid(false);
        setSearchQuery(search);
        setExpandedCard(null);
        closeSelection();
    }, [clearBrowserFilters, closeSelection, setDeckName]);

    // Rename Tag opens from the tag filter list and returns to it, with the filter following
    // the renamed tag.
    const closeNoteTool = useCallback(() => {
        if (noteTool?.kind === 'rename-tag') setShowTagFilter(true);
        setNoteTool(null);
    }, [noteTool]);
    const followRenamedTag = useCallback((oldName: string, newName: string) => {
        setTagFilters((current) => renameTagFilters(current, oldName, newName));
    }, []);

    const openFilteredDeckDialog = useCallback(() => {
        // The ••• menu hands off to the form (useModalHandoff), so the form opens in the same tap.
        setShowOverflowMenu(false);
        setFilteredDeckFormSearch(browserSearch);
        setShowFilteredDeckForm(true);
    }, [browserSearch]);

    return {
        scopeCountText, clearBrowserFilters, hasResultFilter, openFilteredDeckDialog, closeNoteTool,
        showSearchInPlace, followRenamedTag,
    };
}

export type BrowserFilters = ReturnType<typeof useBrowserFilters>;

import { useCallback, useEffect, useMemo, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useDeferredScreenSnapshot } from '../../hooks/useDeferredScreenSnapshot';
import { type BrowserFlagFacetCounts, getBrowserFlagFilterCounts, getBrowserTagFilterCounts } from '../../lib/browserFilterCounts';
import { isCatalogDeck } from '../../lib/catalogProtection';
import type { CardFlag } from '../../lib/models';
import { getAllTags } from '../../lib/noteManager';
import { getBrowserScopeSnapshot, getBrowserScreenSnapshot } from '../../lib/screenSnapshots';
import type { BrowserCardQuery } from '../../lib/studyRepository';
import type { AppSettings } from '../../lib/types';
import { ALL_CARD_FLAGS, BROWSER_PAGE_SIZE } from './browserHelpers';
import type { BrowserState } from './useBrowserState';

interface BrowserScopeInput {
    view: BrowserState;
    deckName: string | null;
    dataVersion: number;
    dataSettingsKey: string;
    settings: AppSettings;
    localeTag: "tr-TR" | "en-US";
    l: (turkish: string, english: string) => string;
}

/**
 * The decks and filters being shown, as one database query, and the snapshot read for them.
 */
export function useBrowserScope({
    view, deckName, dataVersion, dataSettingsKey, settings, localeTag, l,
}: BrowserScopeInput) {
    const {
        markedOnly, suspendedOnly, tagFilters, flagFilters, tableMode, sortKey, sortDescending,
        schedulingRevision, reloadToken, searchQuery, scopeRepositoryRef, loadedViewKeyRef,
        loadedCountRef, allCards, showFlagFilterMenu, showDeckPicker, deckScopePickerVisible,
    } = view;

    const allFilterActive = !markedOnly
        && !suspendedOnly
        && tagFilters.length === 0
        && flagFilters.length === ALL_CARD_FLAGS.length;
    const hasNoFlagFilter = flagFilters.includes(0);
    const coloredFlagFilters = useMemo(
        () => flagFilters.filter((flag): flag is Exclude<CardFlag, 0> => flag !== 0),
        [flagFilters],
    );
    const browserQueryOptions = useMemo<Omit<BrowserCardQuery, 'deckIds' | 'cardIds' | 'limit' | 'offset'>>(() => ({
        tableMode,
        sortKey,
        descending: sortDescending,
        markedOnly,
        suspendedOnly,
        tags: tagFilters,
        flags: flagFilters.length === ALL_CARD_FLAGS.length ? undefined : flagFilters,
    }), [
        tableMode,
        sortKey,
        sortDescending,
        markedOnly,
        suspendedOnly,
        tagFilters,
        flagFilters,
    ]);
    const browserScopeKey = useMemo(() => JSON.stringify([
        'browser-scope',
        deckName,
        dataVersion,
        schedulingRevision,
        reloadToken,
        dataSettingsKey,
    ]), [deckName, dataVersion, schedulingRevision, reloadToken, dataSettingsKey]);
    const browserSnapshotKey = useMemo(() => JSON.stringify([
        'browser',
        browserScopeKey,
        reloadToken,
        browserQueryOptions,
        searchQuery.trim(),
    ]), [browserScopeKey, reloadToken, browserQueryOptions, searchQuery]);
    // What the list shows, apart from the data underneath it: a new deck, filter, sort or search
    // is a new list, while an edit, a suspend or a pull-to-refresh re-reads the same one.
    const browserViewKey = useMemo(() => JSON.stringify([
        deckName,
        browserQueryOptions,
        searchQuery.trim(),
        dataSettingsKey,
    ]), [deckName, browserQueryOptions, searchQuery, dataSettingsKey]);
    const loadBrowserSnapshot = useCallback(() => {
        const scope = scopeRepositoryRef.current.getOrCreate(
            browserScopeKey,
            () => getBrowserScopeSnapshot(deckName, settings),
        );
        return getBrowserScreenSnapshot({
            scope,
            settings,
            query: browserQueryOptions,
            searchQuery,
            // Re-reading the same list brings back every row already paged in. With only the
            // first page, the list shrank under a learner who had scrolled past it, and editing
            // or suspending one card threw them back to its top.
            pageSize: loadedViewKeyRef.current === browserViewKey
                ? Math.max(BROWSER_PAGE_SIZE, loadedCountRef.current)
                : BROWSER_PAGE_SIZE,
            hasActiveFilters: !allFilterActive,
        });
    }, [browserScopeKey, browserViewKey, deckName, settings, browserQueryOptions, searchQuery, allFilterActive]);
    const {
        snapshot: browserSnapshot,
        loading,
        error: browserSnapshotError,
    } = useDeferredScreenSnapshot(browserSnapshotKey, loadBrowserSnapshot);
    const allDecks = browserSnapshot?.scope.allDecks ?? [];
    const scopeDeck = browserSnapshot?.scope.scopeDeck ?? null;
    const scopedDeckIds = useMemo(
        () => browserSnapshot?.scope.scopedDeckIds
            ? new Set(browserSnapshot.scope.scopedDeckIds)
            : null,
        [browserSnapshot?.scope.scopedDeckIds],
    );
    const filteredScopeCardIds = useMemo(
        () => browserSnapshot?.scope.filteredScopeCardIds
            ? new Set(browserSnapshot.scope.filteredScopeCardIds)
            : null,
        [browserSnapshot?.scope.filteredScopeCardIds],
    );
    const subjects = browserSnapshot?.scope.subjects ?? [];
    const noteTypes = browserSnapshot?.scope.noteTypes ?? [];
    const browserDbQuery = browserSnapshot?.query ?? browserQueryOptions;
    const activeSearchRowIds = browserSnapshot?.searchRowIds ?? null;
    const scopeHasCards = browserSnapshot?.scopeHasCards ?? false;
    const visibleAllCards = allCards;
    const deckById = useMemo(() => new Map(allDecks.map((deck) => [deck.id, deck])), [allDecks]);
    const tagCollectionScope = useMemo(() => ({
        deckIds: scopedDeckIds ? [...scopedDeckIds] : undefined,
        cardIds: filteredScopeCardIds ? [...filteredScopeCardIds] : undefined,
    }), [filteredScopeCardIds, scopedDeckIds]);
    const loadScopedTags = useCallback(
        () => getAllTags(tagCollectionScope),
        [tagCollectionScope],
    );


    const loadScopedTagCounts = useCallback(
        () => getBrowserTagFilterCounts({
            tableMode,
            deckIds: scopedDeckIds ? [...scopedDeckIds] : undefined,
            cardIds: filteredScopeCardIds ? [...filteredScopeCardIds] : undefined,
            markedOnly,
            suspendedOnly,
            flags: flagFilters.length === ALL_CARD_FLAGS.length ? undefined : flagFilters,
        }, searchQuery),
        [tableMode, scopedDeckIds, filteredScopeCardIds, markedOnly, suspendedOnly, flagFilters, searchQuery],
    );
    const flagFacetQuery = useMemo<BrowserCardQuery>(() => ({
        tableMode,
        deckIds: scopedDeckIds ? [...scopedDeckIds] : undefined,
        cardIds: filteredScopeCardIds ? [...filteredScopeCardIds] : undefined,
        markedOnly,
        suspendedOnly,
        tags: tagFilters,
    }), [tableMode, scopedDeckIds, filteredScopeCardIds, markedOnly, suspendedOnly, tagFilters]);
    const flagFacetKey = useMemo(() => JSON.stringify([
        browserScopeKey,
        flagFacetQuery,
        searchQuery.trim(),
    ]), [browserScopeKey, flagFacetQuery, searchQuery]);
    const [flagFacets, setFlagFacets] = useState<{ key: string; counts: BrowserFlagFacetCounts } | null>(null);
    const activeFlagFacetCounts = flagFacets?.key === flagFacetKey ? flagFacets.counts : null;
    const hasBrowserSnapshot = Boolean(browserSnapshot);
    useEffect(() => {
        if (!showFlagFilterMenu || !hasBrowserSnapshot) return;
        if (flagFacets?.key === flagFacetKey) return;
        let cancelled = false;
        const task = InteractionManager.runAfterInteractions(() => {
            try {
                const counts = getBrowserFlagFilterCounts(flagFacetQuery, searchQuery);
                if (!cancelled) setFlagFacets({ key: flagFacetKey, counts });
            } catch (error) {
                console.warn('[Browser] flag facet counts failed:', error);
                if (!cancelled) setFlagFacets(null);
            }
        });
        return () => {
            cancelled = true;
            task.cancel();
        };
    }, [showFlagFilterMenu, hasBrowserSnapshot, flagFacets?.key, flagFacetKey, flagFacetQuery, searchQuery]);


    const batchMoveDeckItems = useMemo(
        () => showDeckPicker
            ? allDecks.filter((deck) => !deck.isFiltered && !isCatalogDeck(deck))
            : [],
        [allDecks, showDeckPicker],
    );
    const deckScopePickerItems = useMemo(
        () => deckScopePickerVisible
            ? [...allDecks].sort((a, b) => a.name.localeCompare(b.name, localeTag))
            : [],
        [allDecks, deckScopePickerVisible, localeTag],
    );
    const scopeTitle = deckName
        ? deckName.replaceAll('::', ' › ')
        : l('Tüm koleksiyon', 'Whole Collection');

    return {
        visibleAllCards, noteTypes, loading, browserSnapshot, browserViewKey, browserSnapshotKey,
        browserSnapshotError, activeSearchRowIds, browserDbQuery, filteredScopeCardIds, scopedDeckIds,
        deckById, scopeDeck, allFilterActive, subjects, scopeTitle, scopeHasCards, coloredFlagFilters,
        hasNoFlagFilter, deckScopePickerItems, activeFlagFacetCounts, loadScopedTags,
        loadScopedTagCounts, batchMoveDeckItems,
    };
}

export type BrowserScope = ReturnType<typeof useBrowserScope>;

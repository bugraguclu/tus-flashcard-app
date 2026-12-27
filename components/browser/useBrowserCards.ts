import { useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, InteractionManager, Keyboard } from 'react-native';
import { type CardFlag, isLegacyTusNoteType, type Note } from '../../lib/models';
import { SearchSyntaxError } from '../../lib/searchQuery';
import { isValidSearchQuery } from '../../lib/searchValidation';
import { SEARCH_PAUSE_MS } from '../../lib/responseTime';
import { getBrowserCards } from '../../lib/studyRepository';
import type { AppSettings, StudyCard } from '../../lib/types';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { usePullToRefresh } from '../PullToRefresh';
import { ALL_CARD_FLAGS, BROWSER_PAGE_SIZE } from './browserHelpers';
import { appendBrowserSearchTerm } from './searchHelpGroups';
import type { BrowserScope } from './useBrowserScope';
import type { BrowserState } from './useBrowserState';

interface BrowserCardsInput {
    scope: BrowserScope;
    view: BrowserState;
    l: (turkish: string, english: string) => string;
    getSchedulingRevision: () => number;
    settings: AppSettings;
}

/**
 * The rows on screen: pages loaded as the list scrolls, pull to refresh, and the search as it is typed.
 */
export function useBrowserCards({ scope, view, l, getSchedulingRevision, settings }: BrowserCardsInput) {
    const {
        visibleAllCards, noteTypes, loading, browserSnapshot, browserViewKey, browserSnapshotKey,
        browserSnapshotError, activeSearchRowIds, browserDbQuery, filteredScopeCardIds, scopedDeckIds,
        deckById,
    } = scope;
    const {
        showNoteTypePicker, pageTaskRef, pageGenerationRef, pageLoadInProgressRef, setLoadingMore,
        loadedCountRef, loadedViewKeyRef, totalCardCountRef, setAllCards, setCardsSnapshotKey,
        setHasMoreCards, setLoadingError, setSelectedCardIds, setReloadToken, tableMode,
        setSchedulingRevision, hasMoreCards, loadingMore, debounceRef, setShowSearchHelp, setRawQuery,
        setSearchDraftInvalid, setSearchQuery, rawQuery, markedOnly, suspendedOnly, tagFilters,
        flagFilters, cardsSnapshotKey, allCards,
    } = view;

    const noteById = useMemo(() => {
        const notes = new Map<number, Note>();
        for (const card of visibleAllCards) {
            if (notes.has(card.noteId)) continue;
            const note = card.rawNote;
            if (note) notes.set(card.noteId, note);
        }
        return notes;
    }, [visibleAllCards]);
    const noteTagsById = useMemo(
        () => new Map([...noteById].map(([noteId, note]) => [noteId, note.tags])),
        [noteById],
    );
    const selectableNoteTypes = useMemo(
        () => showNoteTypePicker
            ? noteTypes.filter((noteType) => !isLegacyTusNoteType(noteType))
            : [],
        [noteTypes, showNoteTypePicker],
    );

    useEffect(() => {
        pageTaskRef.current?.cancel();
        pageTaskRef.current = null;
        pageGenerationRef.current.cancel();
        pageLoadInProgressRef.current = false;
        setLoadingMore(false);
        if (loading || !browserSnapshot) return;
        loadedCountRef.current = browserSnapshot.cards.length;
        loadedViewKeyRef.current = browserViewKey;
        totalCardCountRef.current = browserSnapshot.totalCardCount;
        setAllCards(browserSnapshot.cards);
        setCardsSnapshotKey(browserSnapshotKey);
        setHasMoreCards(
            browserSnapshot.cards.length < browserSnapshot.totalCardCount
            && browserSnapshot.cards.length > 0,
        );
        setLoadingError(null);
    }, [browserSnapshot, browserSnapshotKey, loading]);

    useEffect(() => {
        if (!browserSnapshotError) return;
        setAllCards([]);
        setHasMoreCards(false);
        setSelectedCardIds(new Set());
        setLoadingError(browserSnapshotError instanceof SearchSyntaxError ? l('Geçersiz arama. Terimleri, tırnakları ve parantezleri kontrol et.', 'Invalid search. Check the terms, quotes and parentheses.') : userFacingErrorMessage(
            browserSnapshotError,
            l('Kartlar yüklenemedi. Lütfen tekrar dene.', 'Cards could not be loaded. Please try again.'),
        ));
    }, [browserSnapshotError, l]);

    const reload = useCallback(() => setReloadToken((value) => value + 1), []);
    const listRef = useRef<FlatList<StudyCard>>(null);
    const pull = usePullToRefresh({
        scrollRef: listRef,
        busy: loading,
        labels: tableMode === 'notes'
            ? { refreshing: l('Notların yenileniyor…', 'Refreshing your notes…'), done: l('Notların güncel', 'Your notes are up to date') }
            : { refreshing: l('Kartların yenileniyor…', 'Refreshing your cards…'), done: l('Kartların güncel', 'Your cards are up to date') },
        onRefresh: () => {
            setSchedulingRevision(getSchedulingRevision());
            reload();
        },
    });
    const loadNextPage = useCallback(() => {
        if (!browserSnapshot || !hasMoreCards || loading || loadingMore || pageLoadInProgressRef.current) return;
        pageLoadInProgressRef.current = true;
        setLoadingMore(true);
        const token = pageGenerationRef.current.begin();
        const task = InteractionManager.runAfterInteractions(() => {
            try {
            const total = totalCardCountRef.current;
            const offset = loadedCountRef.current;
            const pageRowIds = activeSearchRowIds?.slice(offset, offset + BROWSER_PAGE_SIZE);
            const cards = getBrowserCards(settings, {
                ...browserDbQuery,
                ...(pageRowIds
                    ? tableMode === 'notes'
                        ? { noteIds: pageRowIds }
                        : { cardIds: pageRowIds }
                    : {}),
                limit: BROWSER_PAGE_SIZE,
                offset: pageRowIds ? 0 : offset,
            });
            const nextLoadedCount = offset + cards.length;
            pageGenerationRef.current.commit(token, () => {
                loadedCountRef.current = nextLoadedCount;
                setAllCards((current) => [...current, ...cards]);
                setHasMoreCards(nextLoadedCount < total && cards.length > 0);
                setLoadingError(null);
            });
        } catch (error) {
            console.error('[Browser] card load failed:', error);
            pageGenerationRef.current.commit(token, () => {
                setLoadingError(userFacingErrorMessage(
                    error,
                    l('Kartlar yüklenemedi. Lütfen tekrar dene.', 'Cards could not be loaded. Please try again.'),
                ));
            });
        } finally {
            if (pageGenerationRef.current.isCurrent(token)) {
                pageLoadInProgressRef.current = false;
                setLoadingMore(false);
                pageTaskRef.current = null;
            }
        }
        });
        pageTaskRef.current = task;
    }, [activeSearchRowIds, browserDbQuery, browserSnapshot, hasMoreCards, loading, loadingMore, settings, tableMode, l]);

    useEffect(() => () => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
            debounceRef.current = null;
        }
    }, []);

    const showSearchSyntaxHelp = useCallback(() => {
        Keyboard.dismiss();
        setShowSearchHelp(true);
    }, []);

    const handleSearch = useCallback((text: string) => {
        setRawQuery(text);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            const valid = isValidSearchQuery(text);
            setSearchDraftInvalid(!valid);
            if (valid) setSearchQuery(text);
        }, SEARCH_PAUSE_MS);
    }, []);

    /** Append a term tapped in the help sheet to whatever is already in the search box. */
    const appendSearchTerm = useCallback((term: string) => {
        setShowSearchHelp(false);
        handleSearch(appendBrowserSearchTerm(rawQuery, term));
    }, [rawQuery, handleSearch]);

    const filteredCards = useMemo(() => {
        // While the next snapshot loads the previous rows stay on screen rather than blanking.
        if (browserSnapshotError) return [];
        let cards = visibleAllCards;

        // Notes-mode rows are already the authoritative, deduplicated database result. A note
        // may have matched because of a sibling card that is not its representative first card,
        // so reapplying card-level filters here would incorrectly hide the whole note.
        if (tableMode === 'notes') return cards;

        if (filteredScopeCardIds) {
            cards = cards.filter((card) => filteredScopeCardIds.has(card.cardId));
        } else if (scopedDeckIds) {
            // A card an imported filtered deck holds still belongs to its home deck (`deck:`).
            cards = cards.filter((card) => scopedDeckIds.has(card.deckId) || scopedDeckIds.has(card.rawCard?.odid ?? 0));
        }

        if (markedOnly) {
            cards = cards.filter((card) => card.noteMarked);
        }

        if (suspendedOnly) {
            cards = cards.filter((card) => card.state.suspended);
        }

        if (tagFilters.length > 0) {
            const required = tagFilters.map((tag) => tag.normalize('NFC').toLocaleLowerCase());
            cards = cards.filter((card) => {
                const noteTags = (noteTagsById.get(card.noteId) ?? [])
                    .map((tag) => tag.normalize('NFC').toLocaleLowerCase());
                // AnkiDroid combines multiple selected tags with OR. Keep this client-side
                // safeguard aligned with the database query so pagination never changes the
                // meaning of the active tag filter.
                return required.some((tag) => noteTags.some((candidate) => candidate === tag || candidate.startsWith(`${tag}::`)));
            });
        }

        if (flagFilters.length < ALL_CARD_FLAGS.length) {
            const selectedFlags = new Set(flagFilters);
            // The flag is the low three bits of the field; Anki reserves the rest. Import masks
            // them off on the way in, so this is belt-and-braces — but it keeps the one rule for
            // reading a flag in every place that reads one.
            cards = cards.filter((card) => selectedFlags.has(((card.rawCard?.flags ?? 0) & 0b111) as CardFlag));
        }

        return cards;
    }, [visibleAllCards, tableMode, filteredScopeCardIds, scopedDeckIds, markedOnly, suspendedOnly, tagFilters, flagFilters, loading, browserSnapshotError, noteTagsById, deckById]);

    useEffect(() => {
        if (loading || cardsSnapshotKey !== browserSnapshotKey) return;
        if (filteredCards.length === 0 && allCards.length > 0) return;
        const visibleIds = new Set(filteredCards.map((card) => card.cardId));
        setSelectedCardIds((current) => {
            if (current.size === 0) return current;
            const next = new Set([...current].filter((cardId) => visibleIds.has(cardId)));
            if (next.size === current.size && [...next].every((cardId) => current.has(cardId))) return current;
            return next;
        });
    }, [filteredCards, loading, cardsSnapshotKey, browserSnapshotKey, allCards.length]);

    return {
        reload, filteredCards, noteById, handleSearch, showSearchSyntaxHelp, listRef, pull,
        loadNextPage, selectableNoteTypes, appendSearchTerm,
    };
}

export type BrowserCards = ReturnType<typeof useBrowserCards>;

import type { useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import type { Deck } from '../../lib/models';
import type { CardFlag } from '../../lib/models';
import type { CardDeckMoveSnapshot } from '../../lib/noteManager';
import { LatestSnapshotGeneration, ScreenSnapshotRepository } from '../../lib/screenSnapshotLoader';
import type { BrowserScopeSnapshot } from '../../lib/screenSnapshots';
import type { BrowserCardSortKey, BrowserTableMode, ResetCardOptions } from '../../lib/studyRepository';
import type { StudyCard } from '../../lib/types';
import type { BrowserNoteTool } from './BrowserNoteTools';
import { ALL_CARD_FLAGS, readBrowserBoolean, readBrowserSortKey, readBrowserTableMode } from './browserHelpers';

interface BrowserStateInput {
    params: ReturnType<typeof useLocalSearchParams>;
    getSchedulingRevision: () => number;
}

/**
 * What Kartlarım holds while it is open: the query and its filters, the table's options, the
 * selection, the open menus and dialogs, and the loaded pages.
 */
export function useBrowserState({ params, getSchedulingRevision }: BrowserStateInput) {
    const [allCards, setAllCards] = useState<StudyCard[]>([]);
    const [cardsSnapshotKey, setCardsSnapshotKey] = useState('');
    const initialRouteSearch = typeof params.initialSearch === 'string' ? params.initialSearch : '';
    const [rawQuery, setRawQuery] = useState(initialRouteSearch);
    const [showSearchHelp, setShowSearchHelp] = useState(false);
    const [searchQuery, setSearchQuery] = useState(initialRouteSearch);
    // A half-typed term (`is:` on the way to `is:new`) keeps the last valid results and selection.
    const [searchDraftInvalid, setSearchDraftInvalid] = useState(false);
    const [markedOnly, setMarkedOnly] = useState(false);
    const [suspendedOnly, setSuspendedOnly] = useState(false);
    const [tagFilters, setTagFilters] = useState<string[]>([]);
    const [flagFilters, setFlagFilters] = useState<CardFlag[]>(() => [...ALL_CARD_FLAGS]);
    const [sortKey, setSortKey] = useState<BrowserCardSortKey>(readBrowserSortKey);
    const [tableMode, setTableMode] = useState<BrowserTableMode>(readBrowserTableMode);
    const [sortDescending, setSortDescending] = useState(() => readBrowserBoolean('browser_sort_desc', false));
    const [showAnswerSnippet, setShowAnswerSnippet] = useState(() => readBrowserBoolean('browser_show_answer', false));
    const [showScheduleDetails, setShowScheduleDetails] = useState(() => readBrowserBoolean('browser_show_schedule', true));
    const [showImageThumbnails, setShowImageThumbnails] = useState(() => readBrowserBoolean('browser_show_thumbnails', true));
    const [imagePreview, setImagePreview] = useState<StudyCard | null>(null);
    const openImagePreview = useCallback((card: StudyCard) => setImagePreview(card), []);
    const [expandedCard, setExpandedCard] = useState<number | null>(null);
    const [showOverflowMenu, setShowOverflowMenu] = useState(false);
    const [deckScopePickerVisible, setDeckScopePickerVisible] = useState(false);
    const [showSortPicker, setShowSortPicker] = useState(false);
    const [showTagFilter, setShowTagFilter] = useState(false);
    const [flagPickerMode, setFlagPickerMode] = useState<'selection' | null>(null);
    const [showFlagFilterMenu, setShowFlagFilterMenu] = useState(false);
    const [showOptions, setShowOptions] = useState(false);
    // Create Filtered Deck opens over Browse with the search composed when it was chosen.
    const [showFilteredDeckForm, setShowFilteredDeckForm] = useState(false);
    const [filteredDeckFormSearch, setFilteredDeckFormSearch] = useState('');
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedCardIds, setSelectedCardIds] = useState<Set<number>>(() => new Set());
    const [currentSelectedCardId, setCurrentSelectedCardId] = useState<number | null>(null);
    const [showDeckPicker, setShowDeckPicker] = useState(false);
    const [showSelectionMenu, setShowSelectionMenu] = useState(false);
    const [showNoteTypePicker, setShowNoteTypePicker] = useState(false);
    const [showSelectionTags, setShowSelectionTags] = useState(false);
    const [selectionTagBaseline, setSelectionTagBaseline] = useState<string[]>([]);
    const [showRepositionDialog, setShowRepositionDialog] = useState(false);
    const [repositionStart, setRepositionStart] = useState('0');
    const [repositionStep, setRepositionStep] = useState('1');
    // Anki remembers the choice and starts with it off.
    const [repositionShiftExisting, setRepositionShiftExisting] = useState(() => readBrowserBoolean('browser_reposition_shift', false));
    const [showDueDialog, setShowDueDialog] = useState(false);
    const [resetDialogOptions, setResetDialogOptions] = useState<ResetCardOptions | null>(null);
    const [dueInput, setDueInput] = useState('0');
    const [showGradePicker, setShowGradePicker] = useState(false);
    const [previewIndex, setPreviewIndex] = useState<number | null>(null);
    const [previewAnswerVisible, setPreviewAnswerVisible] = useState(false);
    const [lastDeckMove, setLastDeckMove] = useState<CardDeckMoveSnapshot[]>([]);
    // Find and Replace and the other note tools open over the list and keep its context.
    const [noteTool, setNoteTool] = useState<BrowserNoteTool | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const [schedulingRevision, setSchedulingRevision] = useState(() => getSchedulingRevision());
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadingError, setLoadingError] = useState<string | null>(null);
    const [hasMoreCards, setHasMoreCards] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const loadedCountRef = useRef(0);
    /** The view (deck, filters, sort, search) whose rows `loadedCountRef` counts. */
    const loadedViewKeyRef = useRef<string | null>(null);
    const totalCardCountRef = useRef(0);
    const pageLoadInProgressRef = useRef(false);
    const pageGenerationRef = useRef(new LatestSnapshotGeneration());
    const pageTaskRef = useRef<{ cancel: () => void } | null>(null);
    const scopeRepositoryRef = useRef(new ScreenSnapshotRepository<BrowserScopeSnapshot>());

    useFocusEffect(useCallback(() => {
        setSchedulingRevision(getSchedulingRevision());
    }, [getSchedulingRevision]));

    useEffect(() => {
        if (!initialRouteSearch) return;
        setRawQuery(initialRouteSearch);
        setSearchQuery(initialRouteSearch);
    }, [initialRouteSearch]);

    const transientSurfaceOpen = showOverflowMenu
        || deckScopePickerVisible
        || showSortPicker
        || showTagFilter
        || showFlagFilterMenu
        || flagPickerMode !== null
        || showOptions
        || showDeckPicker
        || showSelectionMenu
        || showNoteTypePicker
        || showSelectionTags
        || showRepositionDialog
        || resetDialogOptions !== null
        || showDueDialog
        || showGradePicker
        || previewIndex !== null
        || noteTool !== null;

    // Browser actions can be launched while its search field owns the keyboard. Every new
    // popup starts from the full window; input dialogs then use their own avoiding layer.
    useEffect(() => {
        if (transientSurfaceOpen) Keyboard.dismiss();
    }, [transientSurfaceOpen]);

    useEffect(() => {
        if (!showOverflowMenu) setShowFlagFilterMenu(false);
    }, [showOverflowMenu]);

    return {
        markedOnly, suspendedOnly, tagFilters, flagFilters, tableMode, sortKey, sortDescending,
        schedulingRevision, reloadToken, searchQuery, scopeRepositoryRef, loadedViewKeyRef,
        loadedCountRef, allCards, showFlagFilterMenu, showDeckPicker, deckScopePickerVisible,
        setDeckScopePickerVisible, setExpandedCard, showNoteTypePicker, pageTaskRef, pageGenerationRef,
        pageLoadInProgressRef, setLoadingMore, totalCardCountRef, setAllCards, setCardsSnapshotKey,
        setHasMoreCards, setLoadingError, setSelectedCardIds, setReloadToken, setSchedulingRevision,
        hasMoreCards, loadingMore, debounceRef, setShowSearchHelp, setRawQuery, setSearchDraftInvalid,
        setSearchQuery, rawQuery, cardsSnapshotKey, setSelectionMode, setCurrentSelectedCardId,
        setShowSelectionMenu, selectedCardIds, currentSelectedCardId, imagePreview, previewIndex,
        setSelectionTagBaseline, setShowSelectionTags, setShowFlagFilterMenu, setSortKey,
        setShowSortPicker, setSortDescending, setShowAnswerSnippet, setShowScheduleDetails,
        setShowImageThumbnails, setTableMode, setShowOptions, flagPickerMode, setFlagPickerMode,
        setFlagFilters, setShowDeckPicker, setLastDeckMove, setShowOverflowMenu, lastDeckMove,
        setMarkedOnly, setSuspendedOnly, setTagFilters, noteTool, setShowTagFilter, setNoteTool,
        setFilteredDeckFormSearch, setShowFilteredDeckForm, expandedCard, selectionMode,
        showAnswerSnippet, showImageThumbnails, openImagePreview, showScheduleDetails,
        searchDraftInvalid, loadingError, showSelectionMenu, setResetDialogOptions, setDueInput,
        setPreviewAnswerVisible, setPreviewIndex, setRepositionShiftExisting, setRepositionStart,
        setRepositionStep, setShowDueDialog, setShowGradePicker, setShowNoteTypePicker,
        setShowRepositionDialog, showOverflowMenu, showFilteredDeckForm, filteredDeckFormSearch,
        showSortPicker, showTagFilter, showSelectionTags, selectionTagBaseline, resetDialogOptions,
        repositionShiftExisting, repositionStart, repositionStep, showRepositionDialog, dueInput,
        showDueDialog, showGradePicker, previewAnswerVisible, showSearchHelp, setImagePreview,
        showOptions,
    };
}

export type BrowserState = ReturnType<typeof useBrowserState>;

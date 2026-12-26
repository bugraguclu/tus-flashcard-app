import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { InteractionManager } from 'react-native';
import { useModalHandoff } from '../../hooks/useModalHandoff';
import { getBkaCatalogTier } from '../../lib/bkaCatalog';
import { deckNameAfterRename } from '../../lib/currentDeck';
import { buildVisibleDeckRows, deckDisclosureForSnapshot, type DeckListRowModel } from '../../lib/deckListRows';
import { getDeckListSnapshot } from '../../lib/deckListSnapshot';
import { type DeckTreeNode, initializeDeckDisclosureDefaults } from '../../lib/deckManager';
import type { DeckRowMenuAction } from '../../lib/deckRowMenu';
import type { Deck } from '../../lib/models';
import type { AppSettings } from '../../lib/types';
import { createDeckDragCell, type DeckRowLayouts } from './DeckDragCell';
import type { ModalState } from './deckListScreen';

interface DeckListStateInput {
    activeDeckName: string | null;
    setActiveDeckName: (name: string | null) => void;
    catalogInstalled: boolean;
    collectionVersion: number;
    settings: AppSettings;
}

/**
 * What the deck list holds: the rows of its last snapshot and which branches are open, the open menus
 * and dialogs with their fields, and the options the counts are built with.
 */
export function useDeckListState({
    activeDeckName, setActiveDeckName, catalogInstalled, collectionVersion, settings,
}: DeckListStateInput) {
    const expandedDecksRef = useRef<Set<string>>(new Set());
    const expandedInitializedRef = useRef(false);
    const knownDeckIdsRef = useRef<Set<number>>(new Set());
    const deckTreeRef = useRef<DeckTreeNode[]>([]);
    const [visibleRows, setVisibleRows] = useState<DeckListRowModel[]>([]);
    const [snapshotLoading, setSnapshotLoading] = useState(true);
    // Bumped by pull-to-refresh: the deck list is read from the collection again.
    const [refreshNonce, setRefreshNonce] = useState(0);
    // Unknown until the first snapshot, so the Default deck's hint never flashes at a learner who has cards.
    const [ownCardCount, setOwnCardCount] = useState<number | null>(null);
    const snapshotGenerationRef = useRef(0);
    const updateExpandedDecks = useCallback((update: (current: Set<string>) => Set<string>) => {
        expandedDecksRef.current = update(expandedDecksRef.current);
    }, []);
    // The study scope names its deck; keep it on the same deck when that deck's path changes.
    const followActiveDeckRename = useCallback((oldPath: string, newPath: string) => {
        if (!activeDeckName) return;
        const next = deckNameAfterRename(activeDeckName, oldPath, newPath);
        if (next !== activeDeckName) setActiveDeckName(next);
    }, [activeDeckName, setActiveDeckName]);
    const [showAddDeck, setShowAddDeck] = useState(false);
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [showOverflowMenu, setShowOverflowMenu] = useState(false);
    const pendingOverflowRouteRef = useRef<string | null>(null);
    const pendingOverflowActionRef = useRef<(() => void) | null>(null);
    const pendingDeckMenuActionRef = useRef<(() => void) | null>(null);
    const [newDeckName, setNewDeckName] = useState('');
    const [modal, setModal] = useState<ModalState>(null);
    // The ⋮ menu and a deck's ••• menu go at once when an item opens a screen, dialog, sheet or
    // alert, so that one is not held back until the menu has left (useModalHandoff).
    const overflowHandoff = useModalHandoff(showOverflowMenu);
    const deckMenuHandoff = useModalHandoff(modal?.kind === 'menu');
    // The deck a bottom sheet was opened for, kept after `modal` clears so the sheet can slide
    // away with its content still on it.
    const [deckMenu, setDeckMenu] = useState<{ deck: Deck; actions: DeckRowMenuAction[] } | null>(null);
    const [customStudyDeck, setCustomStudyDeck] = useState<Deck | null>(null);
    const [descriptionDeck, setDescriptionDeck] = useState<Deck | null>(null);

    // Modal form fields (filled when the corresponding modal opens).
    const [renameText, setRenameText] = useState('');
    const [newSubdeckName, setNewSubdeckName] = useState('');
    const [descriptionText, setDescriptionText] = useState('');
    const [descriptionMarkdown, setDescriptionMarkdown] = useState(false);
    // Filtered deck form: Create Filtered Deck (no deck) or a filtered deck's options. The deck
    // stays while the form slides away, so closing never flips it to the other mode.
    const [filteredDeckFormDeck, setFilteredDeckFormDeck] = useState<Deck | null>(null);
    const [filteredDeckFormVisible, setFilteredDeckFormVisible] = useState(false);
    const catalogTier = useMemo(
        () => getBkaCatalogTier(),
        [catalogInstalled, collectionVersion],
    );
    const countSettings = useMemo(() => ({
        dayRolloverHour: settings.dayRolloverHour,
        learnAheadMinutes: settings.learnAheadMinutes,
        limitsStartFromTop: settings.limitsStartFromTop,
    }), [settings.dayRolloverHour, settings.learnAheadMinutes, settings.limitsStartFromTop]);

    // Tabs remain mounted while studying. Build the repository snapshot only while this tab is
    // focused, after the native transition has yielded its first frame.
    useFocusEffect(useCallback(() => {
        let active = true;
        const generation = ++snapshotGenerationRef.current;
        setSnapshotLoading(true);
        const task = InteractionManager.runAfterInteractions(() => {
            if (!active || generation !== snapshotGenerationRef.current) return;
            try {
                if (!expandedInitializedRef.current) initializeDeckDisclosureDefaults();
                const snapshot = getDeckListSnapshot(countSettings);
                const disclosure = deckDisclosureForSnapshot(
                    snapshot.decks,
                    expandedInitializedRef.current
                        ? { expanded: expandedDecksRef.current, knownDeckIds: knownDeckIdsRef.current }
                        : null,
                );
                const nextExpanded = disclosure.expanded;
                expandedInitializedRef.current = true;
                expandedDecksRef.current = nextExpanded;
                knownDeckIdsRef.current = disclosure.knownDeckIds;
                deckTreeRef.current = snapshot.tree;
                setVisibleRows(buildVisibleDeckRows(snapshot.tree, nextExpanded));
                setOwnCardCount(snapshot.ownCardCount);
            } catch (error) {
                console.warn('[Decks] deck-list snapshot failed:', error);
            } finally {
                if (active && generation === snapshotGenerationRef.current) setSnapshotLoading(false);
            }
        });
        return () => {
            active = false;
            task.cancel();
        };
    }, [collectionVersion, countSettings, refreshNonce]));

    // Drag-and-drop state: cells report their content-space layout under the deck id, which
    // survives a rename; the active drag tracks the pointer against those rows to pick a target.
    const rowLayouts = useRef<DeckRowLayouts>(new Map());
    // Built once: a new cell component type would remount every row of the list.
    const [DeckDragCell] = useState(() => createDeckDragCell(rowLayouts.current));
    const scrollOffsetRef = useRef(0);
    const listTopRef = useRef(0);

    return {
        snapshotLoading, scrollOffsetRef, setRefreshNonce, catalogTier, ownCardCount, visibleRows,
        updateExpandedDecks, setVisibleRows, deckTreeRef, newDeckName, setNewDeckName, setShowAddDeck,
        pendingOverflowRouteRef, overflowHandoff, setShowOverflowMenu, pendingOverflowActionRef, modal,
        pendingDeckMenuActionRef, deckMenuHandoff, setModal, setShowAddMenu, setFilteredDeckFormDeck,
        setFilteredDeckFormVisible, setDeckMenu, setRenameText, setNewSubdeckName, newSubdeckName,
        setDescriptionText, setDescriptionMarkdown, setDescriptionDeck, descriptionText,
        descriptionMarkdown, setCustomStudyDeck, renameText, followActiveDeckRename, listTopRef,
        rowLayouts, expandedDecksRef, descriptionDeck, showOverflowMenu, showAddDeck, DeckDragCell,
        showAddMenu, deckMenu, filteredDeckFormVisible, filteredDeckFormDeck, customStudyDeck,
    };
}

export type DeckListState = ReturnType<typeof useDeckListState>;

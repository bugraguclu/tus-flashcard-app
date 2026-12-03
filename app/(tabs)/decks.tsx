import { useDeckMovement } from '../../components/decks/useDeckMovement';
import { useReduceMotion } from '../../hooks/useReduceMotion';
// Anki-style deck list: the app's landing screen. Deck tree with per-deck counts,
// tap-to-study (parents include their subdecks), a gear menu per deck (rename,
// options/limits, custom study, delete) and drag-and-drop nesting via the row handle or a held deck name.

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import {
    View,
    AppState,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    PanResponder,
    Animated,
    LayoutAnimation,
    UIManager,
    Platform,
    ActivityIndicator,
    InteractionManager,
    useWindowDimensions,
} from 'react-native';
import { PullToRefreshIndicator, usePullToRefresh } from '../../components/PullToRefresh';
import { Text } from '../../components/AppText';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColors, type ColorScheme, Spacing, FontSize } from '../../constants/theme';
import { exitDuration, MotionSpring, NATIVE_DRIVER } from '../../constants/motion';
import {
    getAllDecks,
    getDeckByName,
    getAvailableDeckSubtreeName,
    getDeck,
    createDeck,
    deleteDeck,
    renameDeck,
    moveDeckUnder,
    rebuildFilteredDeck,
    filteredDeckBuiltCount,
    setDeckCollapsed,
    initializeDeckDisclosureDefaults,
    setDeckDescription,
    emptyFilteredDeck,
    reorderDeckRelative,
    compareDeckDisplayOrder,
    type DeckTreeNode,
    getBuriedCountForDeck,
    getBuriedKindsForDeck,
    unburyDeck,
} from '../../lib/deckManager';
import { getDeckDisplayName, getParentDeckName, type Deck } from '../../lib/models';
import { alert, confirm, choose } from '../../lib/confirm';
import { chooseUnburyKind } from '../../lib/unburyChoice';
import { deckRowMenuActions, type DeckRowMenuAction } from '../../lib/deckRowMenu';
import {
    useAppSettings,
    useCatalogStatus,
    useCollectionInvalidation,
    useStudyScope,
} from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { useModalHandoff } from '../../hooks/useModalHandoff';
import { useDockScroll } from '../../hooks/useDockScroll';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import { formatCount } from '../../lib/i18n';
import { normalizeDeckLeafInput } from '../../lib/deckNavigation';
import { normalizeDeckName } from '../../lib/deckNames';
import { deckNameAfterRename } from '../../lib/currentDeck';
import { createBackupNow } from '../../lib/backup';
import CustomStudyModal from '../../components/CustomStudyModal';
import FilteredDeckOptionsModal from '../../components/FilteredDeckOptionsModal';
import LockGlyph from '../../components/LockGlyph';
import CardsGlyph from '../../components/CardsGlyph';
import StatsGlyph from '../../components/StatsGlyph';
import GearGlyph from '../../components/GearGlyph';
import { StopwatchIcon } from '../../components/stopwatch/StopwatchIcons';
import DeckOverflowGlyph from '../../components/DeckOverflowGlyph';
import { DeckListCounts, DeckListColumnHeaders } from '../../components/decks/DeckListTable';
import DeckAddMenu from '../../components/decks/DeckAddMenu';
import DeckRowMenu from '../../components/decks/DeckRowMenu';
import DeckNameButton from '../../components/decks/DeckNameButton';
import DeckDragHandle from '../../components/decks/DeckDragHandle';
import { createDeckDragCell, type DeckRowLayouts } from '../../components/decks/DeckDragCell';
import { Button, IconButton } from '../../components/ui/Button';
import { SectionLabel } from '../../components/ui/Card';
import { AppDialog } from '../../components/ui/Dialog';
import { EmptyState, LoadingState } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import { Dock, DockItem, useDockClearance } from '../../components/ui/Dock';
import { ArrowUpIcon, ChevronDownIcon, ChevronRightIcon, DragHandleIcon, MoreIcon, PlusIcon, RefreshIcon } from '../../components/ui/icons';
import InfoCircleGlyph from '../../components/InfoCircleGlyph';
import { MenuItem, PopoverMenu } from '../../components/ui/Menu';
import { KeyboardGlyph } from '../../components/UiGlyphs';
import { openKeyboardShortcuts } from '../../lib/keyboardShortcutsHelp';
import { SwitchRow } from '../../components/ui/Rows';
import { AppSheet } from '../../components/ui/Sheet';
import { SheetNoDrag } from '../../components/SwipeDismissSheet';
import { DISABLED_OPACITY, HIT_TARGET, LIST_WIDTH, Shadow, Type, Radius } from '../../components/ui/tokens';
import { centeredInset } from '../../hooks/useCenteredInset';
import { webContextMenuProps } from '../../lib/webContextMenu';
import { HOVER_ROW_DATA } from '../../lib/webHover';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { deckStep } from '../../lib/deckKeyboardReorder';
import { BKA_MANIFEST } from '../../lib/bkaManifest';
import {
    BKA_CATALOG_DEFAULT_ROOT_DECK,
    BKA_CATALOG_PACK,
    getBkaCatalogTier,
} from '../../lib/bkaCatalog';
import { requestDeckShortcut } from '../../modules/deck-shortcuts';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { DATA_EXPORT_ROUTE, DATA_IMPORT_ROUTE } from '../../lib/dataManagementRoutes';
import { getDeckListSnapshot } from '../../lib/deckListSnapshot';
import { DEFAULT_DECK_ID, takePendingWelcomeRoute } from '../../lib/deckListFirstRun';
import {
    buildVisibleDeckRows,
    deckDisclosureForSnapshot,
    toggleDeckBranchRows,
    type DeckListRowModel,
} from '../../lib/deckListRows';
import {
    decodeDeckDropTarget,
    resolveDeckDropTarget,
    ROOT_DROP_TARGET,
    type DeckDropRow,
} from '../../lib/deckDropTarget';

/** Web-only tooltip via HTML title attribute */
function webTitle(text: string): Record<string, string> {
    return Platform.OS === 'web' ? { title: text } : {};
}

type ModalState =
    | { kind: 'menu'; deck: Deck }
    | { kind: 'rename'; deck: Deck }
    | { kind: 'create-subdeck'; deck: Deck }
    | { kind: 'description'; deck: Deck }
    | { kind: 'custom'; deck: Deck }
    | null;

function parseCount(text: string, fallback: number = 0): number {
    const value = parseInt(text, 10);
    return Number.isFinite(value) ? Math.max(0, value) : fallback;
}

// A deliberate spring-open delay prevents a parent from expanding while the pointer merely
// passes over it. 800 ms sits in the familiar 0.6–1.0 s range used by tree/list drag UIs.
const DECK_HOVER_EXPAND_DELAY_MS = 800;

// Expanding or collapsing a deck moves the rows under it this long.
const DECK_TREE_LAYOUT_MS = 190;

/** Keep disclosure state attached to the same decks after an Anki-style subtree rename. */
function remapExpandedDeckPaths(
    paths: Set<string>,
    oldPath: string,
    newPath: string,
    additionallyExpand?: string | null,
): Set<string> {
    const next = new Set<string>();
    for (const path of paths) {
        if (path === oldPath || path.startsWith(`${oldPath}::`)) {
            next.add(`${newPath}${path.slice(oldPath.length)}`);
        } else {
            next.add(path);
        }
    }
    if (additionallyExpand) next.add(additionallyExpand);
    return next;
}

const VirtualizedDeckRow = React.memo(function VirtualizedDeckRow({
    row,
    renderRow,
}: {
    row: DeckListRowModel;
    renderRow: (node: DeckTreeNode, isExpanded: boolean, press: DeckRowPress) => React.ReactElement;
}) {
    // Held per row, so a finger on one name re-renders only that row.
    const [pressed, setPressed] = useState(false);
    return (
        <View>
            {renderRow(row.node, row.isExpanded, { pressed, onPressedChange: setPressed })}
        </View>
    );
});

interface DeckRowPress { pressed: boolean; onPressedChange: (pressed: boolean) => void }

/** Web: the row tints and rings as a whole around its name button (lib/webHover.ts). */
const HOVER_ROW_PROPS = Platform.OS === 'web' ? ({ dataSet: HOVER_ROW_DATA } as object) : {};

export default function DecksScreen() {
    const { t, l, locale } = useI18n();
    const router = useRouter();
    const { width } = useWindowDimensions();
    const isCompact = width < 600;
    const isDesktopWeb = Platform.OS === 'web' && !isCompact;
    // A wide window centres the header, the table and the bottom bar in one column, as a
    // desktop deck list does, instead of stretching the counts to the far edge.
    const listInset = centeredInset(width, LIST_WIDTH);
    const insetStyle = listInset > 0 ? { paddingHorizontal: listInset } : null;
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const { settings } = useAppSettings();
    const reduceMotion = useReduceMotion();
    const { collectionVersion, invalidateCollection } = useCollectionInvalidation();
    const { activeDeckName, setActiveDeckName } = useStudyScope();
    const { catalogInstalled, catalogInstalling } = useCatalogStatus();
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
    const listHeightRef = useRef(0);
    const listContentHeightRef = useRef(0);
    const listWrapRef = useRef<View>(null);
    const deckScrollRef = useRef<FlatList<DeckListRowModel>>(null);
    const hoverExpandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [draggingDeck, setDraggingDeck] = useState<string | null>(null);
    // The dock gets out of the way while the learner moves down a long list on a phone, and stays
    // for a screen reader and in a wide window (lib/dockScroll.ts). A dragged deck needs the whole
    // list to drop onto, so the dock leaves for the drag.
    const screenReaderEnabled = useScreenReaderEnabled();
    const dock = useDockScroll(isCompact && !screenReaderEnabled);
    const dockHidden = dock.hidden || draggingDeck !== null;
    const dockClearance = useDockClearance();
    const revealDock = dock.reveal;
    useFocusEffect(revealDock);
    const deckPull = usePullToRefresh({
        scrollRef: deckScrollRef,
        busy: snapshotLoading,
        enabled: !draggingDeck,
        labels: {
            refreshing: l('Destelerin yenileniyor…', 'Refreshing your decks…'),
            done: l('Destelerin güncel', 'Your decks are up to date'),
        },
        onScroll: (event) => {
            scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
            dock.onScroll(event);
        },
        onRefresh: () => setRefreshNonce((value) => value + 1),
    });
    const draggingRef = useRef<string | null>(null);
    const dropTargetRef = useRef<string | null>(null);
    const [dropTarget, setDropTarget] = useState<string | null>(null);
    const dragPageYRef = useRef<number | null>(null);
    const dragAutoScrollFrameRef = useRef<number | null>(null);
    const dragPreviewTranslateY = useRef(new Animated.Value(72)).current;
    const dragPreviewLift = useRef(new Animated.Value(0)).current;
    // PanResponder must survive the state update fired when dragging begins. Recreating it
    // during that render loses its closure-local `activated` flag and leaves the UI stuck in
    // drag mode without receiving move/release callbacks.
    const dragRespondersRef = useRef(new Map<number, ReturnType<typeof PanResponder.create>>());
    const dragHandlersRef = useRef<{
        begin: (node: DeckTreeNode, pageY: number) => void;
        move: (pageY: number) => void;
        complete: () => void;
        cancel: () => void;
    } | null>(null);

    useFocusEffect(useCallback(() => () => dragHandlersRef.current?.cancel(), []));
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state !== 'active') dragHandlersRef.current?.cancel();
        });
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        if (Platform.OS === 'android') {
            UIManager.setLayoutAnimationEnabledExperimental?.(true);
        }
        return () => {
            if (hoverExpandTimerRef.current) clearTimeout(hoverExpandTimerRef.current);
            if (dragAutoScrollFrameRef.current !== null) {
                cancelAnimationFrame(dragAutoScrollFrameRef.current);
            }
        };
    }, []);

    // Rows already on screen slide to their new places (ease in and out); subdecks that appear fade
    // in easing out, and those that go leave a fifth faster, so a collapse never holds the list up.
    const animateDeckTreeLayout = useCallback(() => {
        if (reduceMotion) return;
        LayoutAnimation.configureNext({
            duration: DECK_TREE_LAYOUT_MS,
            update: { type: LayoutAnimation.Types.easeInEaseOut },
            create: { type: LayoutAnimation.Types.easeOut, property: LayoutAnimation.Properties.opacity },
            delete: {
                type: LayoutAnimation.Types.easeOut,
                property: LayoutAnimation.Properties.opacity,
                duration: exitDuration(DECK_TREE_LAYOUT_MS),
            },
        });
    }, [reduceMotion]);

    // The context learns the install state one effect after this screen first renders, which would
    // flash the locked row at a learner who already owns the pack; the collection itself is the
    // authority on the first frame. A Gold week installs the whole pack too
    // (docs/DENEME_VE_DAVET.md), so it gets no promotion row either.
    const fullCatalogPresent = catalogTier === 'full' || catalogTier === 'gold';
    // Until the learner has a card of their own, the Default deck says what it is for.
    const showDefaultDeckHint = ownCardCount === 0;

    const visibleRowsRef = useRef<DeckTreeNode[]>([]);
    visibleRowsRef.current = visibleRows.map((row) => row.node);
    const decodedDropTarget = decodeDeckDropTarget(dropTarget);
    const dragDropFeedback = useMemo(() => {
        if (!draggingDeck || !decodedDropTarget) return null;
        const dragged = getDeckDisplayName(draggingDeck);
        if (decodedDropTarget.kind === 'root') {
            return {
                title: l(`${dragged} ana seviyeye taşınacak`, `${dragged} will move to the top level`),
                tone: 'root' as const,
            };
        }

        const target = getDeckDisplayName(decodedDropTarget.name);
        if (decodedDropTarget.placement === 'inside') {
            return {
                title: l(`${dragged}, ${target} destesinin alt destesi olacak`, `${dragged} will become a subdeck of ${target}`),
                tone: 'inside' as const,
            };
        }
        if (decodedDropTarget.placement === 'before') {
            return {
                title: l(`${dragged}, ${target} destesinin üstüne yerleşecek`, `${dragged} will be placed above ${target}`),
                tone: 'order' as const,
            };
        }
        return {
            title: l(`${dragged}, ${target} destesinin altına yerleşecek`, `${dragged} will be placed below ${target}`),
            tone: 'order' as const,
        };
    }, [decodedDropTarget, draggingDeck, l]);

    const refresh = useCallback(() => {
        invalidateCollection();
    }, [invalidateCollection]);

    const toggleExpand = useCallback((deck: Deck) => {
        animateDeckTreeLayout();
        updateExpandedDecks((prev) => {
            const next = new Set(prev);
            const willCollapse = next.has(deck.name);
            if (willCollapse) next.delete(deck.name);
            else next.add(deck.name);
            setVisibleRows((rows) => toggleDeckBranchRows(rows, deckTreeRef.current, deck.name, next));
            setDeckCollapsed(deck.id, willCollapse);
            return next;
        });
    }, [animateDeckTreeLayout, updateExpandedDecks]);

    // AnkiMobile: tapping a deck switches straight to study mode. The overview (description,
    // unbury, Study Now) stays one step away in the deck's ••• menu.
    const handleStudyDeck = useCallback((deckName: string) => {
        router.push({ pathname: '/', params: { deck: deckName } } as any);
    }, [router]);

    const handleOpenOverview = useCallback((deckName: string) => {
        router.push(`/deck-overview?deck=${encodeURIComponent(deckName)}` as any);
    }, [router]);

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
        confirm(
            l('Desteyi sil', 'Delete Deck'),
            deck.isFiltered
                ? l(`"${getDeckDisplayName(deck.name)}" silinecek; kartlar ait oldukları destelere dönecek.`, `"${getDeckDisplayName(deck.name)}" will be deleted; its cards will return to their original decks.`)
                : l(`“${getDeckDisplayName(deck.name)}”, tüm alt desteleri ve içindeki kartlarla birlikte silinecek. Başka destelerde kartı olan notlar ve tekrar geçmişin korunur. Hemen sonra çıkan pencerede Geri al ile geri getirebilirsin.`, `“${getDeckDisplayName(deck.name)}” and all of its subdecks and cards will be deleted. Notes with cards in other decks and your review history are kept. You can bring it back with Undo in the window that follows.`),
            () => {
                try {
                    const deletion = deleteDeck(deck.id);
                    setModal(null);
                    refresh();
                    if (deletion) void choose(l('Deste silindi', 'Deck deleted'), deck.isFiltered
                        ? l('Kartlar kendi destelerine döndü.', 'Its cards are back in their own decks.')
                        : l(`${deletion.cardCount} kart etkilendi.`, `${deletion.cardCount} cards affected.`), l('Geri al', 'Undo'), l('Bitti', 'Done')).then((undo) => {
                        if (!undo) return;
                        try { deletion.undo(); refresh(); }
                        catch (error) { alert(t('common.error'), userFacingErrorMessage(error, l('Silme geri alınamadı.', 'Could not undo deletion.'))); }
                    });
                } catch (e) {
                    console.warn('[Decks] delete failed:', e);
                    alert(t('common.error'), l('Deste silinemedi.', 'Could not delete the deck.'));
                }
            },
            { destructive: true },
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
                        l(`${count} kart yeniden çalışılabilir.`, `${count} ${count === 1 ? 'card is' : 'cards are'} available to study again.`),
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

    // ---- Drag & drop ----

    const isDescendantOf = (name: string, ancestor: string) => name.startsWith(`${ancestor}::`);
    const isOverRootDropZone = (listY: number, dragged: string) => (
        Boolean(getParentDeckName(dragged)) && listY >= -64 && listY <= -6
    );

    const clearHoverExpandTimer = () => {
        if (!hoverExpandTimerRef.current) return;
        clearTimeout(hoverExpandTimerRef.current);
        hoverExpandTimerRef.current = null;
    };

    const cancelDragAutoScroll = () => {
        if (dragAutoScrollFrameRef.current === null) return;
        cancelAnimationFrame(dragAutoScrollFrameRef.current);
        dragAutoScrollFrameRef.current = null;
    };

    const resetDeckDrag = () => {
        clearHoverExpandTimer();
        cancelDragAutoScroll();
        draggingRef.current = null;
        dragPageYRef.current = null;
        dropTargetRef.current = null;
        dragPreviewLift.stopAnimation();
        dragPreviewLift.setValue(0);
        setDraggingDeck(null);
        setDropTarget(null);
    };

    const findDropTarget = (pageY: number, dragged: string): string | null => {
        const listY = pageY - listTopRef.current;
        // Keep the top-level target just above the scrolling rows so it never covers the first
        // visible deck, which must remain a valid parent drop target.
        if (isOverRootDropZone(listY, dragged)) return ROOT_DROP_TARGET;
        if (listY < 0 || (listHeightRef.current > 0 && listY > listHeightRef.current)) return null;

        const contentY = listY + scrollOffsetRef.current;
        const candidates: DeckDropRow[] = [];
        for (const row of visibleRowsRef.current) {
            const layout = rowLayouts.current.get(row.deck.id);
            if (!layout) continue;
            const name = row.deck.name;
            const isLockedCatalogTarget = catalogTier === 'trial'
                && row.deck.catalogPack === BKA_CATALOG_PACK;
            candidates.push({
                name,
                y: layout.y,
                h: layout.h,
                invalid: name === dragged
                    || isDescendantOf(name, dragged)
                    || isLockedCatalogTarget
                    || isCatalogDeck(row.deck),
                acceptsInside: !row.deck.isFiltered,
            });
        }
        return resolveDeckDropTarget(contentY, candidates);
    };

    const updateDropTarget = (target: string | null) => {
        if (target === dropTargetRef.current) return;
        clearHoverExpandTimer();
        dropTargetRef.current = target;
        setDropTarget(target);

        if (target) {
            void Haptics.selectionAsync().catch(() => undefined);
        }

        const decoded = decodeDeckDropTarget(target);
        if (!decoded || decoded.kind !== 'deck' || decoded.placement !== 'inside') return;
        const targetRow = visibleRowsRef.current.find((row) => row.deck.name === decoded.name);
        if (!targetRow?.children.length || expandedDecksRef.current.has(decoded.name)) return;

        // Hovering over a collapsed parent opens it, so deeply nested destinations remain
        // reachable without cancelling the current drag.
        hoverExpandTimerRef.current = setTimeout(() => {
            hoverExpandTimerRef.current = null;
            if (!draggingRef.current || dropTargetRef.current !== target) return;
            animateDeckTreeLayout();
            updateExpandedDecks((prev) => {
                if (prev.has(decoded.name)) return prev;
                setDeckCollapsed(targetRow.deck.id, false);
                const next = new Set(prev).add(decoded.name);
                expandedDecksRef.current = next;
                setVisibleRows((rows) => toggleDeckBranchRows(
                    rows,
                    deckTreeRef.current,
                    decoded.name,
                    next,
                ));
                return next;
            });
        }, DECK_HOVER_EXPAND_DELAY_MS);
    };

    const getDragAutoScrollDelta = (pageY: number): number => {
        const viewportHeight = listHeightRef.current;
        if (!viewportHeight) return 0;

        const listY = pageY - listTopRef.current;
        const edge = 96;
        const maxSpeed = 15;
        if (listY < edge && scrollOffsetRef.current > 0) {
            const strength = Math.min(1, Math.max(0, (edge - listY) / edge));
            return -Math.max(2, Math.round(maxSpeed * strength));
        }

        const maxOffset = Math.max(0, listContentHeightRef.current - viewportHeight);
        if (listY > viewportHeight - edge && scrollOffsetRef.current < maxOffset) {
            const strength = Math.min(1, Math.max(0, (listY - (viewportHeight - edge)) / edge));
            return Math.max(2, Math.round(maxSpeed * strength));
        }
        return 0;
    };

    const runDragAutoScrollFrame = () => {
        dragAutoScrollFrameRef.current = null;
        const dragged = draggingRef.current;
        const pageY = dragPageYRef.current;
        if (!dragged || pageY === null) return;

        const delta = getDragAutoScrollDelta(pageY);
        if (delta === 0) return;

        const maxOffset = Math.max(0, listContentHeightRef.current - listHeightRef.current);
        const nextOffset = Math.max(0, Math.min(maxOffset, scrollOffsetRef.current + delta));
        if (nextOffset === scrollOffsetRef.current) return;

        scrollOffsetRef.current = nextOffset;
        deckScrollRef.current?.scrollToOffset({ offset: nextOffset, animated: false });
        updateDropTarget(findDropTarget(pageY, dragged));
        dragAutoScrollFrameRef.current = requestAnimationFrame(runDragAutoScrollFrame);
    };

    const updateDragPreviewPosition = (pageY: number) => {
        const nextY = Math.min(
            Math.max(4, pageY - listTopRef.current - 29),
            Math.max(4, listHeightRef.current - 66),
        );
        dragPreviewTranslateY.setValue(nextY);
    };

    const updateDeckDrag = (pageY: number) => {
        const dragged = draggingRef.current;
        if (!dragged) return;
        dragPageYRef.current = pageY;
        updateDragPreviewPosition(pageY);

        const listY = pageY - listTopRef.current;
        const overRootTarget = isOverRootDropZone(listY, dragged);
        if (overRootTarget || getDragAutoScrollDelta(pageY) === 0) {
            cancelDragAutoScroll();
        } else if (dragAutoScrollFrameRef.current === null) {
            dragAutoScrollFrameRef.current = requestAnimationFrame(runDragAutoScrollFrame);
        }
        updateDropTarget(findDropTarget(pageY, dragged));
    };

    const beginDeckDrag = (node: DeckTreeNode, pageY: number) => {
        if (!movement.allow(node.deck)) return;
        draggingRef.current = node.deck.name;
        dragPageYRef.current = pageY;
        dropTargetRef.current = null;
        setDraggingDeck(node.deck.name);
        setDropTarget(null);
        updateDragPreviewPosition(pageY);
        dragPreviewLift.stopAnimation();
        dragPreviewLift.setValue(0);
        // The picked-up deck rises to full size without overshooting it.
        if (reduceMotion) dragPreviewLift.setValue(1);
        else Animated.spring(dragPreviewLift, {
            toValue: 1,
            ...MotionSpring.lift,
            useNativeDriver: NATIVE_DRIVER,
            isInteraction: false,
        }).start();
        setShowAddMenu(false);

        // Refresh screen-space geometry at gesture time. Safe-area changes, rotation and the
        // Simulator title bar can all make the value captured by the initial onLayout stale.
        listWrapRef.current?.measureInWindow((_x, y, _width, height) => {
            if (y > 0) listTopRef.current = y;
            if (height > 0) listHeightRef.current = height;
            updateDeckDrag(pageY);
        });
        updateDeckDrag(pageY);
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    };

    /**
     * Moves a deck one place among its siblings without dragging: the arrow keys on its handle
     * (web) and VoiceOver's actions on it. Returns whether it moved.
     */
    const stepDeck = (deck: Deck, direction: 'up' | 'down'): boolean => {
        if (!movement.allow(deck)) return false;
        const parent = getParentDeckName(deck.name);
        const siblings = getAllDecks()
            .filter((entry) => getParentDeckName(entry.name) === parent)
            .sort(compareDeckDisplayOrder)
            .map((entry) => ({ id: entry.id, movable: !isCatalogDeck(entry) }));
        const step = deckStep(siblings, deck.id, direction);
        if (!step) return false;
        try {
            reorderDeckRelative(deck.id, step.targetId, step.placement);
            animateDeckTreeLayout();
            refresh();
            return true;
        } catch (e) {
            console.warn('[Decks] keyboard reorder failed:', e);
            alert(t('common.error'), userFacingErrorMessage(
                e,
                l('Deste sıralanamadı. Lütfen tekrar dene.', 'Could not reorder the deck. Please try again.'),
            ));
            return false;
        }
    };

    const completeDeckDrag = () => {
        const dragged = draggingRef.current;
        const target = dropTargetRef.current;
        resetDeckDrag();

        if (!dragged || !target) return;
        const deck = getAllDecks().find((entry) => entry.name === dragged);
        if (!deck || !movement.allow(deck)) return;

        const decoded = decodeDeckDropTarget(target);
        if (!decoded) return;
        if (decoded.kind === 'deck' && decoded.placement !== 'inside') {
            const targetDeck = getDeckByName(decoded.name);
            if (!targetDeck) return;
            try {
                const nextName = reorderDeckRelative(deck.id, targetDeck.id, decoded.placement);
                animateDeckTreeLayout();
                updateExpandedDecks((prev) => remapExpandedDeckPaths(
                    prev,
                    dragged,
                    nextName,
                    getParentDeckName(nextName),
                ));
                followActiveDeckRename(dragged, nextName);
                refresh();
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
            } catch (e) {
                console.warn('[Decks] drag reorder failed:', e);
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
                alert(t('common.error'), userFacingErrorMessage(
                    e,
                    l('Deste sıralanamadı. Lütfen tekrar dene.', 'Could not reorder the deck. Please try again.'),
                ));
            }
            return;
        }

        const targetParent = decoded.kind === 'root' ? null : decoded.name;
        const proposedName = targetParent
            ? `${targetParent}::${getDeckDisplayName(dragged)}`
            : getDeckDisplayName(dragged);
        if (proposedName === dragged) return;

        try {
            const nextName = moveDeckUnder(deck.id, targetParent) ?? dragged;
            if (targetParent) {
                const parent = getDeckByName(targetParent);
                if (parent) setDeckCollapsed(parent.id, false);
            }
            animateDeckTreeLayout();
            updateExpandedDecks((prev) => remapExpandedDeckPaths(
                prev,
                dragged,
                nextName,
                targetParent,
            ));
            followActiveDeckRename(dragged, nextName);
            refresh();
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        } catch (e) {
            console.warn('[Decks] drag move failed:', e);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
            alert(t('common.error'), userFacingErrorMessage(
                e,
                l('Deste taşınamadı. Lütfen tekrar dene.', 'Could not move the deck. Please try again.'),
            ));
        }
    };

    dragHandlersRef.current = {
        begin: beginDeckDrag,
        move: updateDeckDrag,
        complete: completeDeckDrag,
        cancel: resetDeckDrag,
    };

    const getDragResponder = useCallback((node: DeckTreeNode) => {
        const cached = dragRespondersRef.current.get(node.deck.id);
        if (cached) return cached;

        const deckId = node.deck.id;
        let activated = false;
        const finishGesture = () => {
            if (!activated) return;
            activated = false;
            dragHandlersRef.current?.complete();
        };
        const responder = PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderGrant: (event, gesture) => {
                const currentNode = visibleRowsRef.current.find((row) => row.deck.id === deckId);
                if (!currentNode) return;
                activated = true;
                const startPageY = gesture.y0 || event.nativeEvent.pageY;
                dragHandlersRef.current?.begin(currentNode, startPageY);
            },
            onPanResponderMove: (event, gesture) => {
                if (!activated) return;
                dragHandlersRef.current?.move(gesture.moveY || event.nativeEvent.pageY);
            },
            onPanResponderRelease: finishGesture,
            onPanResponderTerminate: () => {
                activated = false;
                dragHandlersRef.current?.cancel();
            },
            onPanResponderTerminationRequest: () => !activated,
        });
        dragRespondersRef.current.set(deckId, responder);
        return responder;
    }, []);

    // ---- Rendering ----

    const renderDeckRow = useCallback((node: DeckTreeNode, isExpanded: boolean, press: DeckRowPress) => {
        const deck = node.deck;
        const hasChildren = node.children.length > 0;
        const displayName = getDeckDisplayName(deck.name);
        const isDragging = draggingDeck === deck.name;
        const rowDropTarget = decodedDropTarget?.kind === 'deck' && decodedDropTarget.name === deck.name
            ? decodedDropTarget
            : null;
        const isInsideDropTarget = rowDropTarget?.placement === 'inside';
        const isDropBefore = rowDropTarget?.placement === 'before';
        const isDropAfter = rowDropTarget?.placement === 'after';
        const rowDropFeedback = rowDropTarget ? dragDropFeedback : null;
        const dragResponder = settings.deckMovementEnabled === true && !deck.isFiltered && !isCatalogDeck(deck)
            ? getDragResponder(node)
            : null;
        const maxIndentDepth = isCompact ? 4 : 10;
        const visualDepth = Math.min(node.depth, maxIndentDepth);
        // FlatList rows are siblings, so retain the former nested hierarchy with bounded padding.
        // Keep the name usable on narrow phones even for deeply nested decks.
        const indentStep = isCompact ? Math.min(16, Math.max(4, (width - 300) / 4)) : 24;
        const contentIndent = 8 + visualDepth * indentStep;

        return (
            <View
                style={[
                    styles.deckRow,
                    { paddingLeft: contentIndent },
                    press.pressed && styles.deckRowPressed,
                    isDragging && (reduceMotion ? { opacity: 0.22 } : styles.deckRowDragging),
                    isInsideDropTarget && styles.deckRowDropTarget,
                ]}
                {...HOVER_ROW_PROPS}
                // A right click opens the same menu as ⋯, as a desktop deck list does.
                {...webContextMenuProps(() => openMenu(deck))}
            >
                {rowDropFeedback && (isDropBefore || isDropAfter) && (
                    <View
                        style={[
                            styles.deckDropLabel,
                            isDropBefore ? styles.deckDropLabelBefore : styles.deckDropLabelAfter,
                            { pointerEvents: 'none' },
                        ]}
                    >
                        <Text style={styles.deckDropLabelText} numberOfLines={1}>
                            {rowDropFeedback.title}
                        </Text>
                    </View>
                )}
                {rowDropFeedback && isInsideDropTarget && (
                    <View style={[styles.deckInsideDropBadge, { pointerEvents: 'none' }]}>
                        <Text style={styles.deckInsideDropBadgeText} numberOfLines={1}>
                            {rowDropFeedback.title}
                        </Text>
                    </View>
                )}
                {hasChildren ? (
                    <IconButton
                        // The row's first column is narrower than an icon button; the slop makes
                        // it a full target.
                        style={styles.expandBtn}
                        onPress={() => toggleExpand(deck)}
                        hitSlop={{ left: 5, right: 5 }}
                        accessibilityLabel={isExpanded ? l('Alt desteleri gizle', 'Hide subdecks') : l('Alt desteleri göster', 'Show subdecks')}
                        expanded={isExpanded}
                    >
                        {isExpanded
                            ? <ChevronDownIcon color={colors.textPrimary} size={20} />
                            : <ChevronRightIcon color={colors.textPrimary} size={20} />}
                    </IconButton>
                ) : (
                    // A deck without subdecks keeps the chevron's column empty, so names line up.
                    // A filtered deck is told apart by its blue italic name, not an icon.
                    <View style={styles.expandBtn} />
                )}

                <DeckNameButton
                    style={styles.deckMain}
                    onPress={() => handleStudyDeck(deck.name)}
                    onPressedChange={press.onPressedChange}
                    onHold={() => movement.allow(deck)}
                    drag={dragResponder ? {
                        begin: (pageY) => dragHandlersRef.current?.begin(node, pageY),
                        move: (pageY) => dragHandlersRef.current?.move(pageY),
                        complete: () => dragHandlersRef.current?.complete(),
                        cancel: () => dragHandlersRef.current?.cancel(),
                    } : undefined}
                    accessibilityLabel={l(`${displayName} destesini çalış`, `Study ${displayName} deck`)}
                    accessibilityHint={dragResponder ? l('Taşımak için basılı tutup sürükle', 'Touch and hold, then drag to move') : undefined}
                    {...webTitle(l(`${displayName}: çalış`, `${displayName}: study`))}
                >
                    <View style={styles.deckNameTouchable}>
                        <View style={styles.deckNameRow}>
                            <Text
                                style={[
                                    styles.deckName,
                                    deck.isFiltered && styles.deckNameFiltered,
                                ]}
                                numberOfLines={isCompact ? 2 : 1}
                            >
                                {displayName}
                            </Text>
                        </View>
                    </View>

                    <DeckListCounts
                        newCount={node.newCount}
                        learnCount={node.learnCount}
                        reviewCount={node.reviewCount}
                    />
                    {showDefaultDeckHint && deck.id === DEFAULT_DECK_ID ? (
                        <Text style={styles.deckHint}>
                            {l('Deste seçmeden eklediğin kartlar buraya gelir.', 'Cards you add without choosing a deck go here.')}
                        </Text>
                    ) : null}
                </DeckNameButton>

                {dragResponder && (
                    <DeckDragHandle
                        style={[styles.dragHandle, isDragging && !reduceMotion && styles.dragHandleActive]}
                        displayName={displayName}
                        panHandlers={dragResponder.panHandlers}
                        onStep={(direction) => stepDeck(deck, direction)}
                    >
                        <DragHandleIcon color={colors.textMuted} />
                    </DeckDragHandle>
                )}
                {!dragResponder && (
                    <DeckNameButton
                        style={styles.dragHandle}
                        secondary
                        onPress={() => movement.allow(deck)}
                        onHold={() => movement.allow(deck)}
                        accessibilityLabel={l(`${displayName} destesini taşı`, `Move ${displayName} deck`)}
                    >
                        {/* Only the icon fades: the keyboard focus ring keeps its full colour. */}
                        <View style={styles.dragHandleDisabled}>
                            <DragHandleIcon color={colors.textMuted} />
                        </View>
                    </DeckNameButton>
                )}

                <IconButton
                    onPress={() => openMenu(deck)}
                    accessibilityLabel={l(`${displayName} deste menüsü`, `${displayName} deck menu`)}
                    // No slop toward the drag handle beside it, which must keep its whole width.
                    hitSlop={{ top: 4, right: 4, bottom: 4, left: 0 }}
                >
                    <MoreIcon color={colors.textMuted} />
                </IconButton>
            </View>
        );
    }, [
        colors,
        decodedDropTarget,
        dragDropFeedback,
        draggingDeck,
        getDragResponder,
        settings.deckMovementEnabled,
        movement.allow,
        reduceMotion,
        handleStudyDeck,
        isCompact,
        l,
        openMenu,
        showDefaultDeckHint,
        styles,
        toggleExpand,
        width,
    ]);

    /**
     * The optional catalog appears in the deck list exactly where a deck would, with its real
     * size and a clear free-unlock action instead of an ad banner above the tree.
     */
    const renderLockedCatalogCard = useCallback(() => (
        <TouchableOpacity
            style={styles.lockedDeckCard}
            onPress={() => router.push('/catalog' as any)}
            accessibilityRole="button"
            accessibilityLabel={l(
                `${BKA_CATALOG_DEFAULT_ROOT_DECK} hazır kart paketi, ${formatCount(BKA_MANIFEST.totals.cards, 'tr')} kart. Ücretsiz kurmak için dokun.`,
                `${BKA_CATALOG_DEFAULT_ROOT_DECK} ready-made card pack, ${formatCount(BKA_MANIFEST.totals.cards, 'en')} cards. Tap to install it for free.`,
            )}
        >
            <View style={styles.lockedDeckIcon}>
                {catalogInstalling
                    ? <ActivityIndicator size="small" color={colors.accent} />
                    : <LockGlyph color={colors.accent} size={20} />}
            </View>
            <View style={styles.lockedDeckCopy}>
                <Text style={styles.lockedDeckName} numberOfLines={1}>{BKA_CATALOG_DEFAULT_ROOT_DECK}</Text>
                <Text style={styles.lockedDeckMeta} numberOfLines={2}>
                    {catalogInstalling
                        ? l('Kartlar kuruluyor…', 'Installing cards…')
                        : l(
                            `${formatCount(BKA_MANIFEST.totals.cards, 'tr')} kart · ${BKA_MANIFEST.totals.courses} ders · ${BKA_MANIFEST.totals.topics} alt deste`,
                            `${formatCount(BKA_MANIFEST.totals.cards, 'en')} cards · ${BKA_MANIFEST.totals.courses} courses · ${BKA_MANIFEST.totals.topics} subdecks`,
                        )}
                </Text>
            </View>
            {!catalogInstalling && (
                <View style={styles.lockedDeckPricePill}>
                    <Text style={styles.lockedDeckPriceText}>{l('Ücretsiz aç', 'Unlock free')}</Text>
                    <ChevronRightIcon color={colors.accent} size={16} />
                </View>
            )}
        </TouchableOpacity>
    ), [catalogInstalling, colors.accent, l, router, styles]);

    // The deck's name fields: the label the old floating outline carried now sits above the field.
    const renderNameField = ({ label, fieldProps, accessibilityLabel }: {
        label: string;
        fieldProps: React.ComponentProps<typeof TextField>;
        accessibilityLabel?: string;
    }) => (
        <View style={styles.dialogField} accessibilityLabel={accessibilityLabel}>
            <Text style={styles.dialogFieldLabel}>{label}</Text>
            <TextField autoFocus returnKeyType="done" {...fieldProps} />
        </View>
    );

    const renameDialog = (
        <AppDialog
            visible={modal?.kind === 'rename'}
            onClose={() => setModal(null)}
            title={l('Desteyi yeniden adlandır', 'Rename deck')}
            actions={(
                <>
                    <Button label={t('common.cancel')} variant="plain" onPress={() => setModal(null)} />
                    <Button
                        label={l('Yeniden adlandır', 'Rename')}
                        onPress={handleRename}
                        disabled={!normalizeDeckLeafInput(renameText)}
                    />
                </>
            )}
        >
            {renderNameField({
                label: l('Yeni ad', 'New name'),
                accessibilityLabel: modal?.kind === 'rename'
                    ? l(
                        `${getDeckDisplayName(modal.deck.name)} destesini yeniden adlandır`,
                        `Rename deck ${getDeckDisplayName(modal.deck.name)}`,
                    )
                    : undefined,
                fieldProps: {
                    value: renameText,
                    onChangeText: setRenameText,
                    onSubmitEditing: handleRename,
                    selectTextOnFocus: true,
                    accessibilityLabel: l('Yeni deste adı', 'New deck name'),
                },
            })}
        </AppDialog>
    );

    const createSubdeckDialog = (
        <AppDialog
            visible={modal?.kind === 'create-subdeck'}
            onClose={() => setModal(null)}
            title={l('Alt deste oluştur', 'Create subdeck')}
            actions={(
                <>
                    <Button label={t('common.cancel')} variant="plain" onPress={() => setModal(null)} />
                    <Button
                        label={l('Oluştur', 'Create')}
                        onPress={handleCreateSubdeck}
                        disabled={!normalizeDeckLeafInput(newSubdeckName)}
                    />
                </>
            )}
        >
            {renderNameField({
                label: l('Ad', 'Name'),
                accessibilityLabel: modal?.kind === 'create-subdeck'
                    ? l(
                        `${getDeckDisplayName(modal.deck.name)} için alt deste oluştur`,
                        `Create a subdeck for ${getDeckDisplayName(modal.deck.name)}`,
                    )
                    : undefined,
                fieldProps: {
                    value: newSubdeckName,
                    onChangeText: setNewSubdeckName,
                    onSubmitEditing: handleCreateSubdeck,
                    accessibilityLabel: l('Alt deste adı', 'Subdeck name'),
                },
            })}
        </AppDialog>
    );

    const descriptionFields = (
        <>
            <View style={styles.dialogField}>
                <SectionLabel>{l('Deste açıklaması', 'Deck description')}</SectionLabel>
                {/* In the iPhone sheet a drag in the text moves the caret, not the sheet. */}
                <SheetNoDrag>
                    <TextField
                        style={styles.descriptionInput}
                        value={descriptionText}
                        onChangeText={setDescriptionText}
                        placeholder={l('Deste genel bakışında gösterilecek açıklama…', 'Description shown on the deck overview…')}
                        multiline
                        autoFocus
                        textAlignVertical="top"
                        accessibilityLabel={l('Deste açıklaması', 'Deck description')}
                    />
                </SheetNoDrag>
            </View>
            <SwitchRow
                title={l('Markdown olarak yorumla', 'Interpret as Markdown')}
                summary={l(
                    'Metni Markdown olarak işler: başlıklar, kalın ve italik yazı, listeler ve bağlantılar biçimli görünür.',
                    'Treats the text as Markdown: headings, bold and italic text, lists and links are shown formatted.',
                )}
                value={descriptionMarkdown}
                onValueChange={setDescriptionMarkdown}
                style={styles.inlineRow}
            />
        </>
    );
    const descriptionActions = (
        <>
            <Button label={t('common.cancel')} variant="plain" onPress={() => setModal(null)} />
            <Button label={t('common.save')} onPress={handleSaveDescription} />
        </>
    );
    const descriptionTitle = descriptionDeck ? descriptionDeck.name.replaceAll('::', ' › ') : '';

    // A centred dialog on wide layouts; on iPhone the same fields sit in a bottom sheet.
    const descriptionEditor = !descriptionDeck ? null : isCompact ? (
        <AppSheet
            visible={modal?.kind === 'description'}
            onClose={() => setModal(null)}
            title={descriptionTitle}
            avoidKeyboard
            backdropLabel={l('Açık pencereyi kapat', 'Close open dialog')}
        >
            <View style={styles.sheetForm}>
                {descriptionFields}
                <View style={styles.sheetActions}>{descriptionActions}</View>
            </View>
        </AppSheet>
    ) : (
        <AppDialog
            visible={modal?.kind === 'description'}
            onClose={() => setModal(null)}
            title={descriptionTitle}
            actions={descriptionActions}
        >
            {descriptionFields}
        </AppDialog>
    );

    const renderVirtualizedRow = useCallback(({ item }: { item: DeckListRowModel }) => (
        <VirtualizedDeckRow
            row={item}
            renderRow={renderDeckRow}
        />
    ), [renderDeckRow]);
    const deckRowKey = useCallback((item: DeckListRowModel) => item.key, []);
    const deckListHeader = useMemo(() => (
        <>
            {fullCatalogPresent ? null : renderLockedCatalogCard()}
        </>
    ), [fullCatalogPresent, renderLockedCatalogCard]);
    const deckListEmpty = useMemo(() => (snapshotLoading ? <LoadingState /> : (
        <EmptyState
            icon={<PlusIcon color={colors.accent} size={36} />}
            title={l('İlk desteni oluştur', 'Create your first deck')}
            body={l('Alttaki ＋ ile bir deste oluştur veya ⋮ › İçe aktar ile Anki’den bir deste getir.', 'Create a deck with ＋ at the bottom, or bring one in from Anki with ⋮ › Import.')}
        />
    )), [colors.accent, l, snapshotLoading]);

    return (
        // The list runs to the screen's bottom edge, behind the floating dock and the home indicator.
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <View style={[styles.header, listInset > 0 && { paddingLeft: Spacing.lg + listInset, paddingRight: Spacing.sm + listInset }]}>
                <Text style={styles.title} accessibilityRole="header">{t('tabs.decks')}</Text>
                <View style={styles.headerActions}>
                    <IconButton onPress={refresh} accessibilityLabel={l('Desteleri yenile', 'Refresh decks')}>
                        <RefreshIcon color={colors.textSecondary} />
                    </IconButton>
                    <IconButton
                        onPress={() => setShowOverflowMenu(true)}
                        accessibilityLabel={l('Diğer seçenekler', 'More options')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <MoreIcon color={colors.textSecondary} />
                    </IconButton>
                </View>
            </View>

            <PopoverMenu
                visible={showOverflowMenu}
                onClose={() => setShowOverflowMenu(false)}
                onDismiss={handleOverflowDismiss}
                closeAtOnce={overflowHandoff.closeAtOnce}
                // Hangs from the bottom of the ⋮ button, flush with the header's right padding.
                anchor={{ top: Spacing.md + HIT_TARGET, right: Spacing.lg + listInset }}
                accessibilityLabel={l('Diğer seçenekler', 'More options')}
            >
                <MenuItem
                    label={l('Boş kartlar', 'Empty Cards')}
                    icon={<DeckOverflowGlyph kind="emptyCards" color={colors.textMuted} size={22} />}
                    onPress={() => openOverflowRoute('/empty-cards')}
                />
                <MenuItem
                    label={t('root.import')}
                    icon={<DeckOverflowGlyph kind="import" color={colors.textMuted} size={22} />}
                    onPress={() => openOverflowRoute(DATA_IMPORT_ROUTE)}
                />
                <MenuItem
                    label={l('Dışa aktar', 'Export')}
                    icon={<DeckOverflowGlyph kind="export" color={colors.textMuted} size={22} />}
                    onPress={() => openOverflowRoute(DATA_EXPORT_ROUTE)}
                />
                <MenuItem
                    label={l('Yedek oluştur', 'Create Backup')}
                    accessibilityLabel={l('Yedek oluştur', 'Create backup')}
                    icon={<DeckOverflowGlyph kind="backup" color={colors.textMuted} size={22} />}
                    onPress={handleCreateBackup}
                />
                <MenuItem
                    label={l('Yedekten geri yükle', 'Restore from Backup')}
                    accessibilityLabel={l('Yedekten geri yükle', 'Restore from backup')}
                    icon={<DeckOverflowGlyph kind="restore" color={colors.textMuted} size={22} />}
                    onPress={() => openOverflowRoute('/backups')}
                />
                <MenuItem icon={<InfoCircleGlyph color={colors.textSecondary} />} label={l('Yardım Merkezi', 'Help Center')} onPress={() => openOverflowRoute('/help')} />
                {Platform.OS === 'web' ? (
                    <MenuItem
                        label={l('Klavye kısayolları', 'Keyboard shortcuts')}
                        icon={<KeyboardGlyph color={colors.textMuted} size={22} />}
                        onPress={() => {
                            setShowOverflowMenu(false);
                            openKeyboardShortcuts();
                        }}
                    />
                ) : null}
            </PopoverMenu>

            <AppDialog
                visible={showAddDeck}
                onClose={() => setShowAddDeck(false)}
                title={l('Deste oluştur', 'Create deck')}
                actions={(
                    <>
                        <Button label={t('common.cancel')} variant="plain" onPress={() => setShowAddDeck(false)} />
                        <Button label={l('Oluştur', 'Create')} onPress={handleAddDeck} disabled={!newDeckName.trim()} />
                    </>
                )}
            >
                {renderNameField({
                    label: l('Deste adı', 'Name'),
                    fieldProps: {
                        value: newDeckName,
                        onChangeText: setNewDeckName,
                        onSubmitEditing: handleAddDeck,
                        accessibilityLabel: l('Deste adı', 'Deck name'),
                    },
                })}
            </AppDialog>

            <DeckListColumnHeaders inset={listInset} />

            <View
                style={styles.listWrap}
                ref={listWrapRef}
                onLayout={(event) => {
                    listHeightRef.current = event.nativeEvent.layout.height;
                    listWrapRef.current?.measureInWindow((_x, y) => {
                        listTopRef.current = y;
                    });
                }}
            >
                <Animated.FlatList
                    ref={deckScrollRef}
                    {...deckPull.scrollProps}
                    style={styles.deckList}
                    contentContainerStyle={insetStyle}
                    data={visibleRows}
                    renderItem={renderVirtualizedRow}
                    keyExtractor={deckRowKey}
                    CellRendererComponent={DeckDragCell}
                    ListHeaderComponent={deckListHeader}
                    ListEmptyComponent={deckListEmpty}
                    ListFooterComponent={<View style={{ height: dockClearance }} />}
                    showsVerticalScrollIndicator={false}
                    scrollEnabled={!draggingDeck}
                    onContentSizeChange={(_width, height) => {
                        listContentHeightRef.current = height;
                        dock.onContentSizeChange(height);
                    }}
                    initialNumToRender={isCompact ? 12 : 20}
                    maxToRenderPerBatch={isCompact ? 10 : 16}
                    windowSize={7}
                    removeClippedSubviews={!draggingDeck}
                />
                <PullToRefreshIndicator binding={deckPull} />

                {draggingDeck && getParentDeckName(draggingDeck) && (
                    <View
                        style={[
                            styles.rootDropZone,
                            dropTarget === ROOT_DROP_TARGET && styles.rootDropZoneActive,
                            { pointerEvents: 'none' },
                        ]}
                    >
                        {dropTarget === ROOT_DROP_TARGET && dragDropFeedback ? (
                            <Text style={[styles.rootDropZoneText, styles.rootDropZoneTextActive]}>
                                {dragDropFeedback.title}
                            </Text>
                        ) : (
                            <View style={styles.rootDropZoneLabel}>
                                <ArrowUpIcon
                                    color={dropTarget === ROOT_DROP_TARGET ? colors.onAccent : colors.accent}
                                    size={16}
                                />
                                <Text style={[
                                    styles.rootDropZoneText,
                                    dropTarget === ROOT_DROP_TARGET && styles.rootDropZoneTextActive,
                                ]}>
                                    {l('Ana seviyeye bırak', 'Drop at top level')}
                                </Text>
                            </View>
                        )}
                    </View>
                )}

                {!isDesktopWeb && draggingDeck && (
                    <Animated.View
                        style={[
                            styles.mobileDragPreview,
                            {
                                opacity: dragPreviewLift.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.72, 1],
                                }),
                                transform: [
                                    { translateY: dragPreviewTranslateY },
                                    {
                                        scale: dragPreviewLift.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.965, 1],
                                        }),
                                    },
                                ],
                            },
                            { pointerEvents: 'none' },
                        ]}
                    >
                        <View style={styles.mobileDragPreviewTitleRow}>
                            <DragHandleIcon color={colors.textMuted} size={20} />
                            <Text style={styles.mobileDragPreviewTitle} numberOfLines={1}>
                                {draggingDeck.replaceAll('::', ' › ')}
                            </Text>
                        </View>
                        {dragDropFeedback && (
                            <Text
                                style={[
                                    styles.mobileDragPreviewHint,
                                    dragDropFeedback.tone === 'order' && styles.mobileDragPreviewHintOrder,
                                ]}
                                numberOfLines={1}
                            >
                                {dragDropFeedback.title}
                            </Text>
                        )}
                    </Animated.View>
                )}
            </View>

            <Dock
                hidden={dockHidden}
                action={{
                    icon: <PlusIcon color={colors.onAccent} size={28} />,
                    label: l('Ekle', 'Add'),
                    onPress: () => setShowAddMenu(true),
                    expanded: showAddMenu,
                }}
            >
                <DockItem
                    label={t('sidebar.myCards')}
                    accessibilityLabel={l('Kartlarımı aç', 'Open Card Browser')}
                    icon={<CardsGlyph color={colors.textPrimary} size={24} />}
                    onPress={() => router.push('/browser' as any)}
                />
                <DockItem
                    label={l('Kronometre', 'Stopwatch')}
                    accessibilityLabel={l('Kronometreyi aç', 'Open stopwatch')}
                    icon={<StopwatchIcon color={colors.textPrimary} size={24} />}
                    onPress={() => router.push('/stopwatch' as any)}
                />
                <DockItem
                    label={t('tabs.statistics')}
                    accessibilityLabel={l('İstatistikleri aç', 'Open statistics')}
                    icon={<StatsGlyph color={colors.textPrimary} size={24} />}
                    onPress={() => router.push('/stats' as any)}
                />
                <DockItem
                    label={t('tabs.settings')}
                    accessibilityLabel={l('Ayarları aç', 'Open settings')}
                    icon={<GearGlyph color={colors.textPrimary} size={24} />}
                    onPress={() => router.push('/settings' as any)}
                />
            </Dock>

            <DeckAddMenu
                visible={showAddMenu}
                onOpen={() => setShowAddMenu(true)}
                onClose={() => setShowAddMenu(false)}
                onCreateFilteredDeck={() => openCreateFilteredDeck()}
                onCreateDeck={openCreateDeck}
                onAddCard={openAddCard}
            />

            {isDesktopWeb && draggingDeck && (
                <View style={styles.dragBanner}>
                    <Text style={styles.dragBannerText}>
                        {dragDropFeedback?.title ?? l(`“${getDeckDisplayName(draggingDeck)}” taşınıyor`, `Moving “${getDeckDisplayName(draggingDeck)}”`)}
                    </Text>
                </View>
            )}

            {/* Kept mounted with the deck it was opened for, so the sheet can slide away. */}
            {movement.picker}
            <DeckRowMenu
                visible={modal?.kind === 'menu'}
                deckName={deckMenu?.deck.name ?? ''}
                actions={deckMenu?.actions ?? []}
                onSelect={(action) => {
                    if (deckMenu) handleDeckMenuAction(deckMenu.deck, action);
                }}
                onClose={() => setModal(null)}
                onDismissed={handleDeckModalDismiss}
                closeAtOnce={deckMenuHandoff.closeAtOnce}
                backdropLabel={l('Açık pencereyi kapat', 'Close open dialog')}
            />
            {renameDialog}
            {createSubdeckDialog}
            {descriptionEditor}

            <FilteredDeckOptionsModal
                visible={filteredDeckFormVisible}
                deck={filteredDeckFormDeck}
                settings={settings}
                onClose={() => setFilteredDeckFormVisible(false)}
                onSaved={refresh}
                // A built deck opens on its overview.
                onCreated={(deckName) => {
                    refresh();
                    handleOpenOverview(deckName);
                }}
            />

            {customStudyDeck ? (
                <CustomStudyModal
                    visible={modal?.kind === 'custom'}
                    deck={customStudyDeck}
                    settings={settings}
                    onClose={() => setModal(null)}
                    onChanged={refresh}
                    // Anki makes the new session the current deck and shows its overview.
                    onSessionCreated={handleOpenOverview}
                />
            ) : null}
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
    // The deck list is one white table under a white header, like a printed contents page:
    // separators and the count colours carry the structure, not tinted panels.
    container: { flex: 1, backgroundColor: colors.bgCard },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingLeft: Spacing.lg,
        paddingRight: Spacing.sm,
        paddingVertical: Spacing.sm,
        backgroundColor: colors.bgCard,
    },
    title: { fontSize: FontSize.xxl, fontWeight: '600', color: colors.textPrimary },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },

    listWrap: { flex: 1, position: 'relative' },
    deckList: { flex: 1 },
    deckRow: {
        position: 'relative',
        flexDirection: 'row',
        // Every control is 44 pt tall, so this is centring for a one-line row; when the counts
        // wrap under a long name, the chevron and buttons stay level with the name.
        alignItems: 'flex-start',
        paddingVertical: 4,
        paddingRight: Spacing.xs,
        backgroundColor: colors.bgCard,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border,
    },
    deckNameRow: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
    lockedDeckCard: {
        flexDirection: 'row',
        alignItems: 'center',
        // Tight enough that "9.575 kart · 12 ders · 106 alt deste" stays on one line at 390 pt.
        marginHorizontal: Spacing.md,
        marginTop: Spacing.md,
        marginBottom: Spacing.sm,
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.md,
        backgroundColor: colors.bgCard,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: Radius.card,
        minHeight: 72,
    },
    // The lock on its own, in a 36-point column; no tinted square behind it.
    lockedDeckIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    lockedDeckCopy: { flex: 1, marginHorizontal: Spacing.sm },
    lockedDeckName: { fontSize: FontSize.md, fontWeight: '600', color: colors.textPrimary },
    lockedDeckMeta: { fontSize: FontSize.sm, color: colors.textMuted, marginTop: Spacing.xxs },
    // The row's call to action as accent text with a chevron, not a filled pill.
    lockedDeckPricePill: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    lockedDeckPriceText: { color: colors.accent, fontSize: FontSize.sm, fontWeight: '600' },
    deckRowPressed: { backgroundColor: colors.rowPressed },
    deckRowDragging: { opacity: 0.22, transform: [{ scale: 0.99 }] },
    deckRowDropTarget: {
        backgroundColor: colors.accentLight,
        transform: [{ scale: 1.006 }],
    },
    deckDropLabel: {
        position: 'absolute',
        left: 42,
        right: 52,
        zIndex: 8,
        alignItems: 'flex-start',
    },
    deckDropLabelBefore: { top: -18 },
    deckDropLabelAfter: { bottom: -18 },
    deckDropLabelText: {
        maxWidth: '100%',
        overflow: 'hidden',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: Radius.control,
        backgroundColor: colors.accent,
        color: colors.onAccent,
        fontSize: FontSize.xs,
        fontWeight: '600',
    },
    deckInsideDropBadge: {
        position: 'absolute',
        left: 42,
        right: 52,
        top: 4,
        zIndex: 8,
        alignItems: 'flex-start',
    },
    deckInsideDropBadgeText: {
        maxWidth: '100%',
        overflow: 'hidden',
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: Radius.control,
        backgroundColor: colors.accent,
        color: colors.onAccent,
        fontSize: FontSize.xs,
        fontWeight: '600',
    },
    expandBtn: { width: 34, height: undefined, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    // The name and its counts share a wrapping line: a name that does not fit beside the
    // counts gets the whole width (a word is never broken) and the counts move under it.
    // The name must not shrink: Yoga would rather narrow it than wrap the counts, which breaks
    // words on iPhone; maxWidth keeps a name longer than the row inside it instead.
    deckMain: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
    // Padding rather than margin: the browser adds a margin on top of maxWidth.
    deckNameTouchable: { flexGrow: 1, flexShrink: 0, flexBasis: 'auto', maxWidth: '100%', paddingLeft: Spacing.xxs, minHeight: 44, justifyContent: 'center' },
    deckName: { flexShrink: 1, fontSize: FontSize.md, fontWeight: '500', color: colors.textPrimary },
    deckNameFiltered: { color: colors.info, fontStyle: 'italic' },
    // A line of its own under the name and counts: the wrapping row puts a full-width child below.
    deckHint: { width: '100%', paddingLeft: Spacing.xxs, paddingBottom: Spacing.xxs, fontSize: FontSize.sm, color: colors.textMuted },
    dragHandle: {
        width: 44,
        height: 44,
        borderRadius: Radius.control,
        alignItems: 'center',
        justifyContent: 'center',
        // A phone browser would otherwise claim the drag as a page scroll before the row moves.
        ...(Platform.OS === 'web' ? ({ cursor: 'grab', touchAction: 'none' } as object) : null),
    },
    dragHandleActive: { backgroundColor: colors.accentLight, transform: [{ scale: 1.08 }] },
    dragHandleDisabled: { opacity: DISABLED_OPACITY },

    rootDropZone: {
        position: 'absolute',
        top: -64,
        left: Spacing.md,
        right: Spacing.md,
        minHeight: 58,
        zIndex: 40,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: colors.accent,
        borderRadius: Radius.inset,
        backgroundColor: colors.bgCard,
        ...Shadow.floating,
    },
    rootDropZoneActive: {
        borderStyle: 'solid',
        backgroundColor: colors.accent,
        transform: [{ scale: 1.015 }],
    },
    rootDropZoneLabel: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    rootDropZoneText: { color: colors.accent, fontSize: FontSize.sm, fontWeight: '600' },
    rootDropZoneTextActive: { color: colors.onAccent },
    mobileDragPreview: {
        position: 'absolute',
        top: 0,
        left: Spacing.lg,
        right: Spacing.lg,
        zIndex: 30,
        minHeight: 58,
        justifyContent: 'center',
        paddingHorizontal: Spacing.md,
        paddingVertical: 8,
        backgroundColor: colors.bgCard,
        borderWidth: 2,
        borderColor: colors.accent,
        borderRadius: Radius.inset,
        ...Shadow.floating,
    },
    mobileDragPreviewTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs + 2 },
    mobileDragPreviewTitle: { flex: 1, color: colors.textPrimary, fontSize: FontSize.md, fontWeight: '600' },
    mobileDragPreviewHint: {
        marginTop: 4,
        color: colors.accent,
        fontSize: FontSize.sm,
        fontWeight: '600',
    },
    mobileDragPreviewHintOrder: { color: colors.textSecondary },

    dragBanner: {
        position: 'absolute',
        bottom: 16,
        left: 16,
        right: 16,
        backgroundColor: colors.accent,
        borderRadius: Radius.inset,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        ...Shadow.floating,
    },
    dragBannerText: { color: colors.onAccent, fontWeight: '500', textAlign: 'center' },

    // The deck dialogs and the description sheet.
    dialogField: { gap: Spacing.xs },
    dialogFieldLabel: { ...Type.caption, fontWeight: '500', color: colors.textSecondary },
    descriptionInput: { minHeight: 150 },
    // A switch row set in a dialog or a sheet lines up with the fields there, not a card's inset.
    inlineRow: { paddingHorizontal: 0 },
    sheetForm: { gap: Spacing.md },
    sheetActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: Spacing.sm },
    });
}

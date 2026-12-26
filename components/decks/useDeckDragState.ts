import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, FlatList, LayoutAnimation, PanResponder, Platform, UIManager, View } from 'react-native';
import { exitDuration } from '../../constants/motion';
import { useDockScroll } from '../../hooks/useDockScroll';
import { useScreenReaderEnabled } from '../../hooks/useScreenReaderEnabled';
import { decodeDeckDropTarget } from '../../lib/deckDropTarget';
import type { DeckListRowModel } from '../../lib/deckListRows';
import type { DeckTreeNode } from '../../lib/deckManager';
import { getDeckDisplayName } from '../../lib/models';
import { usePullToRefresh } from '../PullToRefresh';
import { useDockClearance } from '../ui/Dock';
import type { DeckListState } from './useDeckListState';

// Expanding or collapsing a deck moves the rows under it this long.
const DECK_TREE_LAYOUT_MS = 190;

interface DeckDragStateInput {
    list: DeckListState;
    isCompact: boolean;
    l: (turkish: string, english: string) => string;
    reduceMotion: boolean;
}

/**
 * The refs and animated values a dragged deck moves with, pull to refresh, and the dock that leaves
 * while the list scrolls or a deck is dragged.
 */
export function useDeckDragState({ list, isCompact, l, reduceMotion }: DeckDragStateInput) {
    const { snapshotLoading, scrollOffsetRef, setRefreshNonce, catalogTier, ownCardCount, visibleRows } = list;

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

    return {
        animateDeckTreeLayout, hoverExpandTimerRef, dragAutoScrollFrameRef, draggingRef, dragPageYRef,
        dropTargetRef, dragPreviewLift, setDraggingDeck, setDropTarget, listHeightRef, visibleRowsRef,
        listContentHeightRef, deckScrollRef, dragPreviewTranslateY, listWrapRef, dragHandlersRef,
        dragRespondersRef, draggingDeck, decodedDropTarget, dragDropFeedback, showDefaultDeckHint,
        fullCatalogPresent, deckPull, dockClearance, dock, dropTarget, dockHidden,
    };
}

export type DeckDragState = ReturnType<typeof useDeckDragState>;

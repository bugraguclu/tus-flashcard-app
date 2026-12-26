import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Animated, PanResponder } from 'react-native';
import { MotionSpring, NATIVE_DRIVER } from '../../constants/motion';
import type { useI18n } from '../../hooks/useI18n';
import { BKA_CATALOG_PACK } from '../../lib/bkaCatalog';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { alert } from '../../lib/confirm';
import { type DeckDropRow, decodeDeckDropTarget, resolveDeckDropTarget, ROOT_DROP_TARGET } from '../../lib/deckDropTarget';
import { deckStep } from '../../lib/deckKeyboardReorder';
import { toggleDeckBranchRows } from '../../lib/deckListRows';
import {
    compareDeckDisplayOrder,
    type DeckTreeNode,
    getAllDecks,
    getDeckByName,
    moveDeckUnder,
    reorderDeckRelative,
    setDeckCollapsed,
} from '../../lib/deckManager';
import { type Deck, getDeckDisplayName, getParentDeckName } from '../../lib/models';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import { remapExpandedDeckPaths } from './deckListScreen';
import type { DeckDragState } from './useDeckDragState';
import type { DeckListState } from './useDeckListState';
import type { DeckMenuActions } from './useDeckMenuActions';

// A deliberate spring-open delay prevents a parent from expanding while the pointer merely
// passes over it. 800 ms sits in the familiar 0.6–1.0 s range used by tree/list drag UIs.
const DECK_HOVER_EXPAND_DELAY_MS = 800;

interface DeckDragInput {
    drag: DeckDragState;
    list: DeckListState;
    menuActions: DeckMenuActions;
    reduceMotion: boolean;
    refresh: () => void;
    t: ReturnType<typeof useI18n>['t'];
    l: (turkish: string, english: string) => string;
}

/**
 * Drag and drop in the deck list: finding the target row, scrolling at the edges, opening a branch
 * the pointer rests on, and the move itself. The keyboard's step up and down is here as well.
 */
export function useDeckDrag({ drag, list, menuActions, reduceMotion, refresh, t, l }: DeckDragInput) {
    const {
        hoverExpandTimerRef, dragAutoScrollFrameRef, draggingRef, dragPageYRef, dropTargetRef,
        dragPreviewLift, setDraggingDeck, setDropTarget, listHeightRef, visibleRowsRef,
        animateDeckTreeLayout, listContentHeightRef, deckScrollRef, dragPreviewTranslateY, listWrapRef,
        dragHandlersRef, dragRespondersRef,
    } = drag;
    const {
        listTopRef, scrollOffsetRef, rowLayouts, catalogTier, expandedDecksRef, updateExpandedDecks,
        setVisibleRows, deckTreeRef, setShowAddMenu, followActiveDeckRename,
    } = list;
    const { movement } = menuActions;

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

    return {
        getDragResponder, stepDeck,
    };
}

export type DeckDrag = ReturnType<typeof useDeckDrag>;

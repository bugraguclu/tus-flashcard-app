import { useCallback } from 'react';
import { View } from 'react-native';
import type { Deck } from '../../lib/models';
import type { ColorScheme } from '../../constants/theme';
import { useCrampedText } from '../../hooks/useCrampedText';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { DEFAULT_DECK_ID } from '../../lib/deckListFirstRun';
import type { DeckTreeNode } from '../../lib/deckManager';
import { getDeckDisplayName } from '../../lib/models';
import type { AppSettings } from '../../lib/types';
import { webContextMenuProps } from '../../lib/webContextMenu';
import { Text } from '../AppText';
import { IconButton } from '../ui/Button';
import { ChevronDownIcon, ChevronRightIcon, DragHandleIcon, MoreIcon } from '../ui/icons';
import DeckDragHandle from './DeckDragHandle';
import { DeckListCounts } from './DeckListTable';
import DeckNameButton from './DeckNameButton';
import { type DeckRowPress, HOVER_ROW_PROPS, webTitle } from './deckListScreen';
import type { DeckListStyles } from './deckListStyles';
import type { DeckDrag } from './useDeckDrag';
import type { DeckDragState } from './useDeckDragState';
import type { DeckMenuActions } from './useDeckMenuActions';

interface DeckRowInput {
    drag: DeckDragState;
    dragging: DeckDrag;
    menuActions: DeckMenuActions;
    settings: AppSettings;
    isCompact: boolean;
    width: number;
    styles: DeckListStyles;
    reduceMotion: boolean;
    toggleExpand: (deck: Deck) => void;
    l: (turkish: string, english: string) => string;
    colors: ColorScheme;
    handleStudyDeck: (deckName: string) => void;
}

/**
 * Draws one deck of the list: its name, counts, menu button and, while deck moving is on in
 * Settings, its drag handle.
 */
export function useDeckRow({
    drag, dragging, menuActions, settings, isCompact, width, styles, reduceMotion, toggleExpand, l,
    colors, handleStudyDeck,
}: DeckRowInput) {
    const { draggingDeck, decodedDropTarget, dragDropFeedback, dragHandlersRef, showDefaultDeckHint } = drag;
    const { getDragResponder, stepDeck } = dragging;
    const { openMenu, movement } = menuActions;
    const cramped = useCrampedText();

    // ---- Rendering ----

    const renderDeckRow = useCallback((node: DeckTreeNode, isExpanded: boolean, press: DeckRowPress, last = false) => {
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
                    last && styles.deckRowLast,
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
                    spokenValue={l(
                        `${node.newCount} yeni, ${node.learnCount} öğrenme, ${node.reviewCount} tekrar`,
                        `${node.newCount} new, ${node.learnCount} learning, ${node.reviewCount} review`,
                    )}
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
                                numberOfLines={cramped ? 4 : isCompact ? 3 : 1}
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
                {/* A deck that cannot move keeps a faded handle that says why. */}
                {!dragResponder && settings.deckMovementEnabled === true && (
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
        cramped,
        isCompact,
        l,
        openMenu,
        showDefaultDeckHint,
        styles,
        toggleExpand,
        width,
    ]);

    return {
        renderDeckRow,
    };
}

export type DeckRow = ReturnType<typeof useDeckRow>;

import { useReduceMotion } from '../../hooks/useReduceMotion';
// Anki-style deck list: the app's landing screen. Deck tree with per-deck counts,
// tap-to-study (parents include their subdecks), a gear menu per deck (rename,
// options/limits, custom study, delete) and drag-and-drop nesting via the row handle or a held deck name.

import React, { useState, useMemo, useCallback } from 'react';
import {
    View,
    Animated,
    Platform,
    useWindowDimensions,
} from 'react-native';
import { PullToRefreshIndicator } from '../../components/PullToRefresh';
import { Text } from '../../components/AppText';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColors, Spacing } from '../../constants/theme';
import {
    setDeckCollapsed,
    type DeckTreeNode,
} from '../../lib/deckManager';
import { getDeckDisplayName, getParentDeckName, type Deck } from '../../lib/models';
import {
    useAppSettings,
    useCatalogStatus,
    useCollectionInvalidation,
    useStudyScope,
} from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { useRunningStopwatchCaption } from '../../hooks/useRunningStopwatchCaption';
import CustomStudyModal from '../../components/CustomStudyModal';
import FilteredDeckOptionsModal from '../../components/FilteredDeckOptionsModal';
import CardsGlyph from '../../components/CardsGlyph';
import StatsGlyph from '../../components/StatsGlyph';
import GearGlyph from '../../components/GearGlyph';
import { StopwatchIcon } from '../../components/stopwatch/StopwatchIcons';
import DeckOverflowGlyph from '../../components/DeckOverflowGlyph';
import { DeckListColumnHeaders } from '../../components/decks/DeckListTable';
import DeckAddMenu from '../../components/decks/DeckAddMenu';
import DeckRowMenu from '../../components/decks/DeckRowMenu';
import { Button, IconButton } from '../../components/ui/Button';
import { AppDialog } from '../../components/ui/Dialog';
import { EmptyState, LoadingState } from '../../components/ui/Feedback';
import { Dock, DockItem } from '../../components/ui/Dock';
import { ArrowUpIcon, DragHandleIcon, MoreIcon, PlusIcon, RefreshIcon } from '../../components/ui/icons';
import InfoCircleGlyph from '../../components/InfoCircleGlyph';
import { MenuItem, PopoverMenu } from '../../components/ui/Menu';
import { KeyboardGlyph } from '../../components/UiGlyphs';
import { openKeyboardShortcuts } from '../../lib/keyboardShortcutsHelp';
import { HIT_TARGET, LIST_WIDTH } from '../../components/ui/tokens';
import { centeredInset } from '../../hooks/useCenteredInset';
import { DATA_EXPORT_ROUTE, DATA_IMPORT_ROUTE } from '../../lib/dataManagementRoutes';
import {
    toggleDeckBranchRows,
    type DeckListRowModel,
} from '../../lib/deckListRows';
import {
    ROOT_DROP_TARGET,
} from '../../lib/deckDropTarget';
import { type DeckRowPress } from '../../components/decks/deckListScreen';
import { createStyles } from '../../components/decks/deckListStyles';
import { useDeckListState } from '../../components/decks/useDeckListState';
import { useDeckDragState } from '../../components/decks/useDeckDragState';
import { useDeckScreenActions } from '../../components/decks/useDeckScreenActions';
import { useDeckMenuActions } from '../../components/decks/useDeckMenuActions';
import { useDeckDrag } from '../../components/decks/useDeckDrag';
import { useDeckRow } from '../../components/decks/useDeckRow';
import { useLockedCatalogCard } from '../../components/decks/useLockedCatalogCard';
import { renderDeckDialogs } from '../../components/decks/renderDeckDialogs';

const VirtualizedDeckRow = React.memo(function VirtualizedDeckRow({
    row,
    last,
    renderRow,
}: {
    row: DeckListRowModel;
    /** The list's last row, which has no other row to be divided from. */
    last: boolean;
    renderRow: (node: DeckTreeNode, isExpanded: boolean, press: DeckRowPress, last: boolean) => React.ReactElement;
}) {
    // Held per row, so a finger on one name re-renders only that row.
    const [pressed, setPressed] = useState(false);
    return (
        <View>
            {renderRow(row.node, row.isExpanded, { pressed, onPressedChange: setPressed }, last)}
        </View>
    );
});

export default function DecksScreen() {
    const { t, l, locale } = useI18n();
    const runningStopwatch = useRunningStopwatchCaption();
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
    const list = useDeckListState({ activeDeckName, setActiveDeckName, catalogInstalled, collectionVersion, settings });
    const {
        snapshotLoading, visibleRows,
        updateExpandedDecks, setVisibleRows, deckTreeRef, newDeckName, setNewDeckName, setShowAddDeck,
        overflowHandoff, setShowOverflowMenu, modal,
        deckMenuHandoff, setModal, setShowAddMenu, 
        setFilteredDeckFormVisible, 
        
        listTopRef,
        showOverflowMenu, showAddDeck, DeckDragCell,
        showAddMenu, deckMenu, filteredDeckFormVisible, filteredDeckFormDeck, customStudyDeck,
    } = list;
    const drag = useDeckDragState({ list, isCompact, l, reduceMotion });
    const {
        animateDeckTreeLayout, 
        dragPreviewLift, listHeightRef, 
        listContentHeightRef, deckScrollRef, dragPreviewTranslateY, listWrapRef, 
        draggingDeck, dragDropFeedback, 
        fullCatalogPresent, deckPull, dockClearance, dock, dropTarget, dockHidden,
    } = drag;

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

    const screenActions = useDeckScreenActions({ list, l, refresh, t, router });
    const {
        handleOverflowDismiss, openOverflowRoute,
        handleCreateBackup, handleAddDeck, openCreateFilteredDeck, openCreateDeck, openAddCard,
        handleDeckModalDismiss,
    } = screenActions;

    const menuActions = useDeckMenuActions({ list, screenActions, drag, l, t, refresh, locale, settings });
    const {
        movement, 
        handleDeckMenuAction,
    } = menuActions;

    const dragging = useDeckDrag({ drag, list, menuActions, reduceMotion, refresh, t, l });

    const deckRow = useDeckRow({
        drag, dragging, menuActions, settings, isCompact, width, styles, reduceMotion, toggleExpand, l,
        colors, handleStudyDeck,
    });
    const { renderDeckRow } = deckRow;

    const catalogCard = useLockedCatalogCard({ styles, router, l, catalogInstalling, colors });
    const { renderLockedCatalogCard } = catalogCard;

    const dialogs = renderDeckDialogs({ list, menuActions, styles, l, t, isCompact });
    const { renderNameField, renameDialog, createSubdeckDialog, descriptionEditor } = dialogs;

    const lastRowIndex = visibleRows.length - 1;
    const renderVirtualizedRow = useCallback(({ item, index }: { item: DeckListRowModel; index: number }) => (
        <VirtualizedDeckRow
            row={item}
            last={index === lastRowIndex}
            renderRow={renderDeckRow}
        />
    ), [lastRowIndex, renderDeckRow]);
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
                scrolls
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

            <DeckListColumnHeaders inset={listInset} movable={settings.deckMovementEnabled === true} />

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
                    label={runningStopwatch?.caption ?? l('Kronometre', 'Stopwatch')}
                    accessibilityLabel={`${l('Kronometreyi aç', 'Open stopwatch')}${runningStopwatch ? `. ${runningStopwatch.spoken}` : ''}`}
                    icon={<StopwatchIcon color={runningStopwatch ? colors.accent : colors.textPrimary} size={24} />}
                    active={runningStopwatch !== null}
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

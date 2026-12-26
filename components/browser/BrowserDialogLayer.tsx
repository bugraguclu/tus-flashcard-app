import type { ImperativeRouter } from 'expo-router';
import type { ColorScheme } from '../../constants/theme';
import type { useI18n } from '../../hooks/useI18n';
import { createOrSelectDeck, getDeckByName } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import type { SupportedLocale } from '../../lib/i18n';
import type { Deck } from '../../lib/models';
import { updateNotesTags } from '../../lib/noteManager';
import { getResetCardDefaults, type BrowserCardSortKey } from '../../lib/studyRepository';
import type { AppSettings } from '../../lib/types';
import DeckPickerModal from '../DeckPickerModal';
import FilteredDeckOptionsModal from '../FilteredDeckOptionsModal';
import TagPickerModal from '../TagPickerModal';
import {
    CardPreviewModal,
    ChangeNoteTypeModal,
    DueDateModal,
    GradeNowModal,
    RepositionModal,
    ResetCardsModal,
} from './BrowserDialogs';
import { BrowserImagePreviewSheet } from './BrowserImagePreviewSheet';
import {
    BrowserOptionsModal,
    FlagPickerModal,
    OverflowMenuModal,
    SelectionMenuModal,
    SortPickerModal,
} from './BrowserMenus';
import { BrowserNoteTools } from './BrowserNoteTools';
import { SearchHelpModal } from './SearchHelpModal';
import type { BrowserStyles } from './browserStyles';
import type { BrowserActions } from './useBrowserActions';
import type { BrowserCards } from './useBrowserCards';
import type { BrowserFilters } from './useBrowserFilters';
import type { BrowserScope } from './useBrowserScope';
import type { BrowserSelection } from './useBrowserSelection';
import type { BrowserState } from './useBrowserState';

interface BrowserDialogLayerProps {
    view: BrowserState;
    scope: BrowserScope;
    selection: BrowserSelection;
    actions: BrowserActions;
    cards: BrowserCards;
    filters: BrowserFilters;
    colors: ColorScheme;
    deckName: string | null;
    activeDeckName: string | null;
    l: (turkish: string, english: string) => string;
    t: ReturnType<typeof useI18n>['t'];
    handlePickDeckScope: (name: string | null) => void;
    bumpDataVersion: (change?: CollectionChange) => void;
    router: ImperativeRouter;
    settings: AppSettings;
    locale: SupportedLocale;
    styles: BrowserStyles;
    sortLabels: Record<BrowserCardSortKey, string>;
    windowHeight: number;
    dataVersion: number;
}

/**
 * Every menu, picker and dialog Kartlarım opens over its list.
 */
export function BrowserDialogLayer({
    view, scope, selection, actions, cards, filters, colors, deckName, activeDeckName, l, t,
    handlePickDeckScope, bumpDataVersion, router, settings, locale, styles, sortLabels, windowHeight,
    dataVersion,
}: BrowserDialogLayerProps) {
    const {
        deckScopePickerVisible, setDeckScopePickerVisible, setNoteTool, setResetDialogOptions,
        selectedCardIds, setDueInput, setPreviewAnswerVisible, setPreviewIndex,
        setRepositionShiftExisting, setRepositionStart, setRepositionStep, setShowDeckPicker,
        setShowDueDialog, setShowGradePicker, setShowNoteTypePicker, setShowRepositionDialog,
        setShowSelectionMenu, showSelectionMenu, tableMode, flagFilters, hasMoreCards, lastDeckMove,
        markedOnly, setMarkedOnly, setShowOptions, setShowOverflowMenu, setShowSortPicker,
        setShowTagFilter, setSuspendedOnly, showFlagFilterMenu, showOverflowMenu, suspendedOnly,
        tagFilters, showFilteredDeckForm, filteredDeckFormSearch, setShowFilteredDeckForm,
        showSortPicker, sortDescending, sortKey, showTagFilter, setTagFilters, showSelectionTags,
        selectionTagBaseline, setShowSelectionTags, showNoteTypePicker, resetDialogOptions,
        repositionShiftExisting, repositionStart, repositionStep, showRepositionDialog, dueInput,
        showDueDialog, showGradePicker, previewAnswerVisible, previewIndex, noteTool, flagPickerMode,
        setFlagPickerMode, setShowSearchHelp, showSearchHelp, imagePreview, setImagePreview,
        showAnswerSnippet, showImageThumbnails, showOptions, showScheduleDetails, showDeckPicker,
    } = view;
    const {
        deckScopePickerItems, coloredFlagFilters, activeFlagFacetCounts, hasNoFlagFilter,
        loadScopedTags, loadScopedTagCounts, noteTypes, deckById, batchMoveDeckItems,
    } = scope;
    const {
        closeSelection, hasCatalogCardsSelected, hasCatalogNotesSelected, selectedActionCardIds,
        selectedNoteIds, selectAllVisible, selectionOrderCardIds, previewDeck, previewNote,
        previewNoteType, previewRawCard, selectedCards, selectedNoteTypeIds, imagePreviewPayload,
        selectedCardsDeckName,
    } = selection;
    const {
        openSelectionTags, refreshSelection, runSelectionAction, openFlagFilter, toggleAllFlagFilters,
        toggleFlagFilter, undoDeckMove, updateSort, updateSortDirection, applyFlag,
        updateBrowserOption, updateTableMode, moveSelectionToDeck,
    } = actions;
    const { filteredCards, selectableNoteTypes, appendSearchTerm } = cards;
    const { openFilteredDeckDialog, closeNoteTool, showSearchInPlace, followRenamedTag } = filters;
    return (
        <>
            {deckScopePickerVisible && <DeckPickerModal
                visible={deckScopePickerVisible}
                colors={colors}
                decks={deckScopePickerItems}
                selectedDeckName={deckName}
                activeDeckName={deckName || activeDeckName || null}
                title={l('Deste seç', 'Select Deck')}
                allDecksLabel={l('Tüm koleksiyon', 'Whole Collection')}
                searchPlaceholder={l('Desteleri filtrele', 'Filter decks')}
                emptySearchLabel={l('Aramanla eşleşen deste yok. Kelimelerin başını yaz; örneğin “farm”.', 'No decks match your search. Type the start of a word, for example “anat”.')}
                cancelLabel={t('common.cancel')}
                closeAccessibilityLabel={l('Deste seçiciyi kapat', 'Close deck picker')}
                searchAccessibilityLabel={l('Deste ara', 'Search decks')}
                createAccessibilityLabel={l('Yeni deste oluştur', 'Create new deck')}
                onClose={() => setDeckScopePickerVisible(false)}
                onSelect={handlePickDeckScope}
                onCreateDeck={(name) => {
                    const created = createOrSelectDeck(name);
                    bumpDataVersion();
                    return created.name;
                }}
            />}

            <SelectionMenuModal
                closeSelection={closeSelection}
                hasCatalogCardsSelected={hasCatalogCardsSelected}
                hasCatalogNotesSelected={hasCatalogNotesSelected}
                l={l}
                openNoteTool={setNoteTool}
                openSelectionTags={openSelectionTags}
                openResetDialog={() => setResetDialogOptions(getResetCardDefaults('browser'))}
                refreshSelection={refreshSelection}
                router={router}
                runSelectionAction={runSelectionAction}
                selectedActionCardIds={selectedActionCardIds}
                selectedCardIds={selectedCardIds}
                selectedNoteIds={selectedNoteIds}
                setDueInput={setDueInput}
                setPreviewAnswerVisible={setPreviewAnswerVisible}
                setPreviewIndex={setPreviewIndex}
                setRepositionShiftExisting={setRepositionShiftExisting}
                setRepositionStart={setRepositionStart}
                setRepositionStep={setRepositionStep}
                setShowDeckPicker={setShowDeckPicker}
                setShowDueDialog={setShowDueDialog}
                setShowGradePicker={setShowGradePicker}
                setShowNoteTypePicker={setShowNoteTypePicker}
                setShowRepositionDialog={setShowRepositionDialog}
                setShowSelectionMenu={setShowSelectionMenu}
                settings={settings}
                showSelectionMenu={showSelectionMenu}
                t={t}
                tableMode={tableMode}
            />

            <OverflowMenuModal
                coloredFlagFilters={coloredFlagFilters}
                colors={colors}
                filteredCards={filteredCards}
                flagFilters={flagFilters}
                flagFacetCounts={activeFlagFacetCounts}
                tableMode={tableMode}
                hasMoreCards={hasMoreCards}
                hasNoFlagFilter={hasNoFlagFilter}
                l={l}
                lastDeckMove={lastDeckMove}
                locale={locale}
                markedOnly={markedOnly}
                openFilteredDeckDialog={openFilteredDeckDialog}
                openFlagFilter={openFlagFilter}
                openNoteTool={setNoteTool}
                selectAllVisible={selectAllVisible}
                setMarkedOnly={setMarkedOnly}
                setShowOptions={setShowOptions}
                setShowOverflowMenu={setShowOverflowMenu}
                setShowSortPicker={setShowSortPicker}
                setShowTagFilter={setShowTagFilter}
                setSuspendedOnly={setSuspendedOnly}
                showFlagFilterMenu={showFlagFilterMenu}
                showOverflowMenu={showOverflowMenu}
                styles={styles}
                suspendedOnly={suspendedOnly}
                tagFilters={tagFilters}
                toggleAllFlagFilters={toggleAllFlagFilters}
                toggleFlagFilter={toggleFlagFilter}
                undoDeckMove={undoDeckMove}
            />

            <FilteredDeckOptionsModal
                visible={showFilteredDeckForm}
                deck={null}
                initialSearch={filteredDeckFormSearch}
                settings={settings}
                onClose={() => setShowFilteredDeckForm(false)}
                // A built deck opens on its overview; back returns to Browse as it was.
                onCreated={(deckName) => {
                    bumpDataVersion();
                    router.push(`/deck-overview?deck=${encodeURIComponent(deckName)}` as any);
                }}
            />

            <SortPickerModal
                l={l}
                setShowSortPicker={setShowSortPicker}
                showSortPicker={showSortPicker}
                sortDescending={sortDescending}
                sortKey={sortKey}
                sortLabels={sortLabels}
                styles={styles}
                t={t}
                updateSort={updateSort}
                updateSortDirection={updateSortDirection}
            />

            {showTagFilter && <TagPickerModal
                visible={showTagFilter}
                selectedTags={tagFilters}
                allowCreate={false}
                loadTags={loadScopedTags}
                loadTagCounts={loadScopedTagCounts}
                resultUnit={tableMode}
                title={l('Etikete göre filtrele', 'Filter by Tag')}
                onCancel={() => setShowTagFilter(false)}
                onConfirm={(tags) => {
                    setTagFilters(tags);
                    setShowTagFilter(false);
                }}
                onRenameTag={(tag) => {
                    setShowTagFilter(false);
                    setNoteTool({ kind: 'rename-tag', tag });
                }}
            />}

            {showSelectionTags && <TagPickerModal
                visible={showSelectionTags}
                selectedTags={selectionTagBaseline}
                allowCreate
                title={l('Seçili notların etiketleri', 'Tags for Selected Notes')}
                onCancel={() => setShowSelectionTags(false)}
                onConfirm={(tags) => {
                    const baselineKeys = new Set(selectionTagBaseline.map((tag) => tag.normalize('NFC').toLocaleLowerCase()));
                    const nextKeys = new Set(tags.map((tag) => tag.normalize('NFC').toLocaleLowerCase()));
                    const addTags = tags.filter((tag) => !baselineKeys.has(tag.normalize('NFC').toLocaleLowerCase()));
                    const removeTags = selectionTagBaseline.filter((tag) => !nextKeys.has(tag.normalize('NFC').toLocaleLowerCase()));
                    setShowSelectionTags(false);
                    // Tags belong to notes, so a study session keeps its queue (as in Anki).
                    runSelectionAction(() => updateNotesTags(selectedNoteIds, addTags, removeTags), { keepsStudyQueue: true });
                }}
            />}

            <ChangeNoteTypeModal
                l={l}
                locale={locale}
                runSelectionAction={runSelectionAction}
                selectableNoteTypes={selectableNoteTypes}
                selectedNoteIds={selectedNoteIds}
                setShowNoteTypePicker={setShowNoteTypePicker}
                showNoteTypePicker={showNoteTypePicker}
                styles={styles}
                t={t}
            />

            <ResetCardsModal
                l={l}
                options={resetDialogOptions}
                runSelectionAction={runSelectionAction}
                selectedActionCardIds={selectionOrderCardIds}
                setOptions={setResetDialogOptions}
                styles={styles}
                t={t}
            />

            <RepositionModal
                l={l}
                refreshSelection={refreshSelection}
                repositionShiftExisting={repositionShiftExisting}
                repositionStart={repositionStart}
                repositionStep={repositionStep}
                selectedActionCardIds={selectionOrderCardIds}
                setRepositionShiftExisting={setRepositionShiftExisting}
                setRepositionStart={setRepositionStart}
                setRepositionStep={setRepositionStep}
                setShowRepositionDialog={setShowRepositionDialog}
                showRepositionDialog={showRepositionDialog}
                styles={styles}
                t={t}
            />

            <DueDateModal
                dueInput={dueInput}
                l={l}
                runSelectionAction={runSelectionAction}
                selectedActionCardIds={selectedActionCardIds}
                setDueInput={setDueInput}
                setShowDueDialog={setShowDueDialog}
                settings={settings}
                showDueDialog={showDueDialog}
                t={t}
            />

            <GradeNowModal
                colors={colors}
                l={l}
                runSelectionAction={runSelectionAction}
                selectedActionCardIds={selectedActionCardIds}
                setShowGradePicker={setShowGradePicker}
                settings={settings}
                showGradePicker={showGradePicker}
                styles={styles}
            />

            <CardPreviewModal
                l={l}
                previewAnswerVisible={previewAnswerVisible}
                previewDeck={previewDeck}
                previewIndex={previewIndex}
                previewNote={previewNote}
                previewNoteType={previewNoteType}
                previewRawCard={previewRawCard}
                selectedCards={selectedCards}
                setPreviewAnswerVisible={setPreviewAnswerVisible}
                setPreviewIndex={setPreviewIndex}
                styles={styles}
                tableMode={tableMode}
                windowHeight={windowHeight}
            />

            <BrowserNoteTools
                colors={colors}
                dataVersion={dataVersion}
                l={l}
                locale={locale}
                noteTypes={noteTypes}
                onChanged={refreshSelection}
                onClose={closeNoteTool}
                onShowSearch={showSearchInPlace}
                onTagRenamed={followRenamedTag}
                selectedNoteIds={selectedNoteIds}
                selectedNoteTypeIds={selectedNoteTypeIds}
                styles={styles}
                t={t}
                tool={noteTool}
            />

            <FlagPickerModal
                applyFlag={applyFlag}
                colors={colors}
                flagPickerMode={flagPickerMode}
                l={l}
                locale={locale}
                setFlagPickerMode={setFlagPickerMode}
                styles={styles}
                tableMode={tableMode}
            />

            <SearchHelpModal
                l={l}
                onAdd={appendSearchTerm}
                onClose={() => setShowSearchHelp(false)}
                styles={styles}
                visible={showSearchHelp}
            />

            <BrowserImagePreviewSheet visible={imagePreview !== null} payload={imagePreviewPayload}
                deck={imagePreview ? deckById.get(imagePreview.deckId) ?? null : null}
                audioPlaybackRate={settings.audioPlaybackRate ?? 1}
                onClose={() => setImagePreview(null)} />

            <BrowserOptionsModal
                l={l}
                setShowOptions={setShowOptions}
                showAnswerSnippet={showAnswerSnippet}
                showImageThumbnails={showImageThumbnails}
                showOptions={showOptions}
                showScheduleDetails={showScheduleDetails}
                styles={styles}
                t={t}
                tableMode={tableMode}
                updateBrowserOption={updateBrowserOption}
                updateTableMode={updateTableMode}
            />

            {showDeckPicker && <DeckPickerModal
                visible={showDeckPicker}
                colors={colors}
                decks={batchMoveDeckItems}
                selectedDeckName={selectedCardsDeckName || deckName || null}
                activeDeckName={selectedCardsDeckName || deckName || activeDeckName || null}
                title={l('Seçili Kartların Destesi', 'Deck for Selected Cards')}
                allDecksLabel={null}
                searchPlaceholder={l('Desteleri filtrele', 'Filter decks')}
                emptySearchLabel={l('Aramanla eşleşen deste yok. Kelimelerin başını yaz; örneğin “farm”.', 'No decks match your search. Type the start of a word, for example “anat”.')}
                cancelLabel={t('common.cancel')}
                closeAccessibilityLabel={l('Deste seçiciyi kapat', 'Close deck picker')}
                searchAccessibilityLabel={l('Deste ara', 'Search decks')}
                createAccessibilityLabel={l('Yeni deste oluştur', 'Create new deck')}
                onClose={() => setShowDeckPicker(false)}
                onSelect={(name) => {
                    if (!name) return;
                    const deck = getDeckByName(name);
                    if (deck) moveSelectionToDeck(deck.id);
                }}
                onCreateDeck={(name) => {
                    const created = createOrSelectDeck(name);
                    bumpDataVersion();
                    return created.name;
                }}
            />}
        </>
    );
}

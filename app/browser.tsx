import { useMemo } from 'react';
import {
    Animated,
    View,
    TouchableOpacity,
    Platform,
    useWindowDimensions,
} from 'react-native';
import { Text } from '../components/AppText';
import { studyDataSettingsKey } from '../lib/studyDataSettings';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PullToRefreshIndicator } from '../components/PullToRefresh';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeColors } from '../constants/theme';
import { PRESS_OPACITY } from '../constants/motion';
import { useAppSettings, useCollectionInvalidation, useStudyScope } from '../contexts/AppContext';
import type { StudyCard } from '../lib/types';
import {
    type BrowserCardSortKey,
} from '../lib/studyRepository';
import { useI18n } from '../hooks/useI18n';
import { useRouteDeckScope } from '../hooks/useRouteDeckScope';
import ScreenHeader from '../components/ScreenHeader';
import { Button, HelpButton, IconButton } from '../components/ui/Button';
import { SearchField } from '../components/ui/Fields';
import { EmptyState, LoadingState } from '../components/ui/Feedback';
import { ChevronDownIcon, PlusIcon, MoreIcon } from '../components/ui/icons';
import { createBrowserStyles } from '../components/browser/browserStyles';
import { BrowserCardRow } from '../components/browser/BrowserCardRow';
import { FilterChips, SelectionBar } from '../components/browser/BrowserBars';
import { useCenteredInset } from '../hooks/useCenteredInset';
import { useCrampedText } from '../hooks/useCrampedText';
import { LIST_WIDTH } from '../components/ui/tokens';
import { useBrowserState } from '../components/browser/useBrowserState';
import { useBrowserScope } from '../components/browser/useBrowserScope';
import { useBrowserCards } from '../components/browser/useBrowserCards';
import { useBrowserSelection } from '../components/browser/useBrowserSelection';
import { useBrowserActions } from '../components/browser/useBrowserActions';
import { useBrowserFilters } from '../components/browser/useBrowserFilters';
import { BrowserDialogLayer } from '../components/browser/BrowserDialogLayer';

export default function BrowserScreen() {
    const { height: windowHeight } = useWindowDimensions();
    const { t, l, locale, localeTag } = useI18n();
    const { settings } = useAppSettings();
    const dataSettingsKey = studyDataSettingsKey(settings);
    const {
        collectionVersion: dataVersion,
        invalidateCollection: bumpDataVersion,
        getSchedulingRevision,
    } = useCollectionInvalidation();
    const router = useRouter();
    const params = useLocalSearchParams();
    const colors = useThemeColors();
    const cramped = useCrampedText();
    // "Tüm koleksiyon" beside the add button: it wraps a little before the row does.
    const titleWraps = useCrampedText(350);
    const listInset = useCenteredInset(LIST_WIDTH);
    const styles = useMemo(() => createBrowserStyles(colors, listInset), [colors, listInset]);
    const browserFontScale = (settings.browserFontScalePercent ?? 100) / 100;
    const { activeDeckName } = useStudyScope();
    const routeDeckName = typeof params.deck === 'string' && params.deck ? params.deck : null;
    // The route supplies the initial/deep-linked scope. From that point on, changing scope is a
    // local filter operation: it must not remount the browser or discard search/filter context.
    const [deckName, setDeckName] = useRouteDeckScope(routeDeckName);

    const view = useBrowserState({ params, getSchedulingRevision });
    const {
        markedOnly, suspendedOnly, tagFilters, flagFilters, tableMode, 
        
        deckScopePickerVisible,
        setDeckScopePickerVisible, setExpandedCard, 
        
        
        loadingMore, 
        rawQuery, setSelectionMode, 
        setShowSelectionMenu, selectedCardIds, 
        
        
        setFlagPickerMode,
        setFlagFilters, setShowDeckPicker, setShowOverflowMenu, 
        setMarkedOnly, setSuspendedOnly, setTagFilters, 
        expandedCard, selectionMode,
        showAnswerSnippet, showImageThumbnails, openImagePreview, showScheduleDetails,
        searchDraftInvalid, loadingError, showSelectionMenu,
    } = view;

    const scope = useBrowserScope({ view, deckName, dataVersion, dataSettingsKey, settings, localeTag, l });
    const {
        noteTypes, loading, browserSnapshot, 
        
        deckById, scopeDeck, allFilterActive, subjects, scopeTitle, scopeHasCards, coloredFlagFilters,
        hasNoFlagFilter,
    } = scope;

    const handlePickDeckScope = (name: string | null) => {
        setDeckScopePickerVisible(false);
        setDeckName(name);
        setExpandedCard(null);
    };

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
            return;
        }
        if (routeDeckName) {
            router.replace(`/deck-overview?deck=${encodeURIComponent(routeDeckName)}` as any);
            return;
        }
        router.replace('/decks' as any);
    };
    const cards = useBrowserCards({ scope, view, l, getSchedulingRevision, settings });
    const {
        reload, filteredCards, handleSearch, showSearchSyntaxHelp, listRef, pull,
        loadNextPage,
    } = cards;

    const sortLabels: Record<BrowserCardSortKey, string> = {
        sortField: l('Sıralama alanı', 'Sort Field'),
        cardType: tableMode === 'notes' ? l('Kart sayısı', 'Card Count') : l('Kart türü', 'Card Type'),
        due: tableMode === 'notes' ? l('En yakın vade', 'Earliest Due') : l('Vade', 'Due'),
        deck: l('Deste', 'Deck'),
        created: l('Oluşturulma', 'Created'),
        modified: l('Değiştirilme', 'Modified'),
        interval: tableMode === 'notes' ? l('Ortalama aralık', 'Average Interval') : l('Aralık', 'Interval'),
        ease: tableMode === 'notes' ? l('Ortalama kolaylık', 'Average Ease') : l('Kolaylık', 'Ease'),
        lapses: tableMode === 'notes' ? l('Toplam unutma', 'Total Lapses') : l('Unutma sayısı', 'Lapses'),
        reviews: tableMode === 'notes' ? l('Toplam tekrar', 'Total Reviews') : l('Tekrar sayısı', 'Reviews'),
        stability: tableMode === 'notes' ? l('Ortalama hafıza gücü', 'Average Stability') : l('Hafıza gücü', 'Stability'),
        difficulty: tableMode === 'notes' ? l('Ortalama zorluk', 'Average Difficulty') : l('Zorluk', 'Difficulty'),
        retrievability: tableMode === 'notes' ? l('Ortalama hatırlanabilirlik', 'Average Retrievability') : l('Hatırlanabilirlik', 'Retrievability'),
    };

    const selection = useBrowserSelection({ view, cards, scope });
    const {
        closeSelection, hasCatalogCardsSelected,
        hasCatalogNotesSelected, toggleCardSelection,
    } = selection;

    const actions = useBrowserActions({ cards, view, selection, bumpDataVersion, t, l, settings });
    const {
        clearColoredFlagFilters, clearNoFlagFilter, toggleSelectionSuspended, toggleSuspend,
    } = actions;

    const filters = useBrowserFilters({ scope, view, selection, locale, setDeckName });
    const {
        scopeCountText, clearBrowserFilters, hasResultFilter,
    } = filters;

    const subject = (id: string) => subjects.find((s) => s.id === id);

    const renderCard = ({ item }: { item: StudyCard }) => (
        <BrowserCardRow
            item={item}
            browserFontScale={browserFontScale}
            bumpDataVersion={bumpDataVersion}
            colors={colors}
            deckById={deckById}
            expandedCard={expandedCard}
            l={l}
            locale={locale}
            noteTypes={noteTypes}
            reload={reload}
            router={router}
            selectedCardIds={selectedCardIds}
            selectionMode={selectionMode}
            setExpandedCard={setExpandedCard}
            setSelectionMode={setSelectionMode}
            settings={settings}
            showAnswerSnippet={showAnswerSnippet}
            showImageThumbnails={showImageThumbnails}
            onOpenImage={openImagePreview}
            showScheduleDetails={showScheduleDetails}
            styles={styles}
            subject={subject}
            t={t}
            tableMode={tableMode}
            toggleCardSelection={toggleCardSelection}
            toggleSuspend={toggleSuspend}
        />
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScreenHeader
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={handleBack}
                title={t('sidebar.myCards')}
            />

            <View style={[styles.scopeToolbar, cramped && styles.scopeToolbarWrapped]}>
                <View style={[styles.scopeBlock, cramped && styles.scopeBlockWide]}>
                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={styles.scopeSelector}
                        onPress={() => setDeckScopePickerVisible(true)}
                        hitSlop={{ top: 7, bottom: 7 }}
                        accessibilityRole="button"
                        accessibilityLabel={l(`Kart destesi: ${scopeTitle}`, `Card deck: ${scopeTitle}`)}
                        accessibilityState={{ expanded: deckScopePickerVisible }}
                    >
                        <Text style={styles.scopeSelectorText} numberOfLines={titleWraps ? 2 : 1}>{scopeTitle}</Text>
                        <ChevronDownIcon color={colors.accent} size={16} />
                    </TouchableOpacity>
                    <Text style={styles.scopeCount}>
                        {scopeCountText} {tableMode === 'notes' ? l('not', 'notes') : l('kart', 'cards')}
                    </Text>
                </View>
                {browserSnapshot && !scopeDeck?.isFiltered && (
                    <Button
                        size="compact"
                        style={styles.addCardBtn}
                        icon={<PlusIcon color={colors.onAccent} size={16} />}
                        label={tableMode === 'notes' ? l('Yeni not', 'New Note') : l('Yeni kart', 'New Card')}
                        onPress={() => router.push({
                            pathname: '/editor',
                            params: {
                                ...(scopeDeck
                                    ? { deckId: String(scopeDeck.id) }
                                    : {}),
                            },
                        } as any)}
                        accessibilityLabel={tableMode === 'notes' ? l('Yeni not ekle', 'Add new note') : l('Yeni kart ekle', 'Add new card')}
                    />
                )}
                <IconButton
                    style={styles.moreButton}
                    onPress={() => setShowOverflowMenu(true)}
                    hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                    accessibilityLabel={l('Diğer seçenekler', 'More options')}
                >
                    <MoreIcon color={colors.textSecondary} />
                </IconButton>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchRow}>
                    <SearchField
                        style={styles.searchField}
                        placeholder={tableMode === 'notes'
                            ? l('Notlarda ara', 'Search notes')
                            : l('Kartlarda ara', 'Search cards')}
                        autoCapitalize="none"
                        value={rawQuery}
                        // Clearing comes through `handleSearch` too, so it goes through the same
                        // debounce the typed query does and the list actually returns to every card.
                        onChangeText={handleSearch}
                        clearLabel={l('Aramayı temizle', 'Clear search')}
                        accessibilityLabel={tableMode === 'notes'
                            ? l('Notlarda ara', 'Search notes')
                            : l('Kartlarda ara', 'Search cards')}
                    />
                    <HelpButton
                        accessibilityLabel={l('Arama sözdizimi yardımı', 'Search syntax help')}
                        onPress={showSearchSyntaxHelp}
                    />
                </View>
                {searchDraftInvalid && rawQuery.trim().length > 0 && (
                    <Text style={styles.searchDraftHint} accessibilityLiveRegion="polite">
                        {l('Son geçerli sonuçlar gösteriliyor. Sorgudaki terimleri, tırnakları ve parantezleri kontrol et.', 'Showing the last valid results. Check the search terms, quotes, and parentheses.')}
                    </Text>
                )}
            </View>

            {scopeHasCards && (
            <FilterChips
                allFilterActive={allFilterActive}
                clearBrowserFilters={clearBrowserFilters}
                clearColoredFlagFilters={clearColoredFlagFilters}
                clearNoFlagFilter={clearNoFlagFilter}
                coloredFlagFilters={coloredFlagFilters}
                flagFilters={flagFilters}
                hasNoFlagFilter={hasNoFlagFilter}
                l={l}
                locale={locale}
                markedOnly={markedOnly}
                setFlagFilters={setFlagFilters}
                setMarkedOnly={setMarkedOnly}
                setSuspendedOnly={setSuspendedOnly}
                setTagFilters={setTagFilters}
                styles={styles}
                suspendedOnly={suspendedOnly}
                t={t}
                tagFilters={tagFilters}
            />
            )}

            <View style={styles.list}>
            <Animated.FlatList
                ref={listRef}
                {...pull.scrollProps}
                data={filteredCards}
                renderItem={renderCard}
                keyExtractor={(item) => String(item.cardId)}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                onEndReached={loadNextPage}
                onEndReachedThreshold={0.55}
                initialNumToRender={12}
                maxToRenderPerBatch={12}
                updateCellsBatchingPeriod={40}
                windowSize={7}
                removeClippedSubviews={Platform.OS !== 'web'}
                ListFooterComponent={loadingMore ? (
                    <LoadingState
                        label={tableMode === 'notes' ? l('Notlar yükleniyor…', 'Loading notes…') : l('Kartlar yükleniyor…', 'Loading cards…')}
                    />
                ) : null}
                ListEmptyComponent={!loading ? (
                    <EmptyState
                        style={styles.emptyState}
                        title={loadingError
                            ? tableMode === 'notes' ? l('Notlar yüklenemedi', 'Notes could not be loaded') : l('Kartlar yüklenemedi', 'Cards could not be loaded')
                            : tableMode === 'notes' ? l('Gösterilecek not yok', 'No notes to show') : l('Gösterilecek kart yok', 'No cards to show')}
                        body={loadingError
                            ? loadingError
                            : hasResultFilter
                                ? tableMode === 'notes'
                                    ? l('Arama veya filtrelerle eşleşen not bulunamadı.', 'No notes match the search or filters.')
                                    : l('Arama veya filtrelerle eşleşen kart bulunamadı.', 'No cards match the search or filters.')
                                : scopeDeck?.isFiltered
                                    ? l('Bu filtrelenmiş destede şu anda kart yok.', 'This filtered deck has no cards right now.')
                                : deckName
                                    ? tableMode === 'notes'
                                        ? l('Bu destede henüz not yok. İlk notunu eklemek için Yeni not düğmesini kullan.', 'This deck has no notes yet. Use New Note to add the first one.')
                                        : l('Bu destede henüz kart yok. İlk kartını eklemek için Yeni kart düğmesini kullan.', 'This deck has no cards yet. Use New Card to add the first one.')
                                    : tableMode === 'notes'
                                        ? l('Koleksiyonda henüz not yok. İlk notunu eklemek için Yeni not düğmesini kullan.', 'There are no notes in the collection yet. Use New Note to add the first one.')
                                        : l('Koleksiyonda henüz kart yok. İlk kartını eklemek için Yeni kart düğmesini kullan.', 'There are no cards in the collection yet. Use New Card to add the first one.')}
                    />
                ) : null}
            />
            <PullToRefreshIndicator binding={pull} />
            </View>

            {selectionMode && (
                <SelectionBar
                    closeSelection={closeSelection}
                    colors={colors}
                    hasCatalogCardsSelected={hasCatalogCardsSelected}
                    hasCatalogNotesSelected={hasCatalogNotesSelected}
                    l={l}
                    selectedCardIds={selectedCardIds}
                    setFlagPickerMode={setFlagPickerMode}
                    setShowDeckPicker={setShowDeckPicker}
                    setShowSelectionMenu={setShowSelectionMenu}
                    showSelectionMenu={showSelectionMenu}
                    styles={styles}
                    tableMode={tableMode}
                    toggleSelectionSuspended={toggleSelectionSuspended}
                />
            )}

            <BrowserDialogLayer
                view={view}
                scope={scope}
                selection={selection}
                actions={actions}
                cards={cards}
                filters={filters}
                colors={colors}
                deckName={deckName}
                activeDeckName={activeDeckName}
                l={l}
                t={t}
                handlePickDeckScope={handlePickDeckScope}
                bumpDataVersion={bumpDataVersion}
                router={router}
                settings={settings}
                locale={locale}
                styles={styles}
                sortLabels={sortLabels}
                windowHeight={windowHeight}
                dataVersion={dataVersion}
            />
        </SafeAreaView>
    );
}

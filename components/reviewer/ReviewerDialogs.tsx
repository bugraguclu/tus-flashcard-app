import type { Dispatch, SetStateAction } from 'react';
import type { ColorScheme } from '../../constants/theme';
import type { useI18n } from '../../hooks/useI18n';
import { createOrSelectDeck } from '../../lib/deckManager';
import type { CollectionChange } from '../../lib/deferredInvalidation';
import type { AppSettings } from '../../lib/types';
import { CardOptionsMenu } from '../CardOptionsMenu';
import CatalogUnlockSheet from '../CatalogUnlockSheet';
import CustomStudyModal from '../CustomStudyModal';
import DeckPickerModal from '../DeckPickerModal';
import FilteredDeckOptionsModal from '../FilteredDeckOptionsModal';
import ReviewerFlagMenu from '../ReviewerFlagMenu';
import type { AnswerUndo } from './useAnswerUndo';
import type { CardActions } from './useCardActions';
import type { CardAudio } from './useCardAudio';
import type { CardPayload } from './useCardPayload';
import type { CardSpeech } from './useCardSpeech';
import type { ReviewerGestures } from './useReviewerGestures';
import type { ReviewerNavigation } from './useReviewerNavigation';
import type { ReviewerSession } from './useReviewerSession';
import type { WhiteboardControls } from './useWhiteboardControls';

interface ReviewerDialogsProps {
    session: ReviewerSession;
    navigate: ReviewerNavigation;
    cardPayload: CardPayload;
    cardAudio: CardAudio;
    speech: CardSpeech;
    cardActions: CardActions;
    history: AnswerUndo;
    gestures: ReviewerGestures;
    whiteboardControls: WhiteboardControls;
    colors: ColorScheme;
    selectedDeckName: string | null;
    l: (turkish: string, english: string) => string;
    t: ReturnType<typeof useI18n>['t'];
    invalidateCollection: (change?: CollectionChange) => void;
    setSelectedDeckName: Dispatch<SetStateAction<string | null>>;
    settings: AppSettings;
}

/**
 * The menus, sheets and dialogs the study screen opens over itself.
 */
export function ReviewerDialogs({
    session, navigate, cardPayload, cardAudio, speech, cardActions, history, gestures,
    whiteboardControls, colors, selectedDeckName, l, t, invalidateCollection, setSelectedDeckName,
    settings,
}: ReviewerDialogsProps) {
    const {
        toolsMenuVisible, currentCard, undoStack, undoOpLabel, redoStack, redoOpLabel,
        whiteboardActive, whiteboardHasContent, whiteboardRef, whiteboardStylusOnly,
        voicePlaybackEnabled, flagMenuVisible, deckPickerVisible, setDeckPickerVisible,
        catalogUnlockVisible, setCatalogUnlockVisible, customStudyOpen, emptyStateDeck,
        setCustomStudyOpen, filteredOptionsDeck, setFilteredOptionsDeck,
    } = session;
    const {
        closeOptionsMenu, closeFlagMenu, deckPickerItems, activeStudyDeckName, handlePickDeck,
        handleCustomStudySession,
    } = navigate;
    const {
        currentNoteMarked, hasSiblingCards, isCurrentCardCatalog, renderPayload, currentFlag,
    } = cardPayload;
    const { canReplayAudio } = cardAudio;
    const { replayAudio, handleToggleVoicePlayback } = speech;
    const {
        handleBury, handleToggleSuspendCard, loadResetCardDefaults, handleResetCard, handleSetDueDate,
        handleDeckOptions, handleCardInfo, handleToggleMarkNote, handleBuryNote, handleSuspendNote,
        handleDeleteNote, handleSaveTags, handleFlag,
    } = cardActions;
    const { undoLast, redoLast } = history;
    const { handleAddNote, handleEditNote } = gestures;
    const {
        toggleWhiteboard, toggleWhiteboardStylus, handleClearWhiteboard, handleSaveWhiteboard,
        handleDisableWhiteboard,
    } = whiteboardControls;
    return (
        <>
            <CardOptionsMenu
                visible={toolsMenuVisible}
                onClose={closeOptionsMenu}
                hasCurrentCard={Boolean(currentCard)}
                cardSuspended={currentCard ? currentCard.state.suspended : false}
                noteMarked={currentNoteMarked}
                hasSiblingCards={hasSiblingCards}
                canReplayAudio={canReplayAudio}
                onReplayAudio={replayAudio}
                onBuryCard={handleBury}
                onSuspendCard={handleToggleSuspendCard}
                loadResetCardDefaults={loadResetCardDefaults}
                onResetCard={handleResetCard}
                onSetDueDate={handleSetDueDate}
                onDeckOptions={handleDeckOptions}
                onCardInfo={currentCard ? handleCardInfo : undefined}
                onToggleMarkNote={handleToggleMarkNote}
                onBuryNote={handleBuryNote}
                onSuspendNote={handleSuspendNote}
                canDeleteNote={!isCurrentCardCatalog}
                onDeleteNote={handleDeleteNote}
                canUndo={undoStack.length > 0}
                onUndo={undoLast}
                undoLabel={undoOpLabel}
                canRedo={redoStack.length > 0}
                onRedo={redoLast}
                redoLabel={redoOpLabel}
                onAddNote={handleAddNote}
                onEditNote={handleEditNote}
                noteTags={renderPayload?.note.tags.join(' ') ?? ''}
                onSaveTags={handleSaveTags}
                whiteboardActive={whiteboardActive}
                whiteboardHasContent={whiteboardHasContent}
                onToggleWhiteboard={toggleWhiteboard}
                onUndoWhiteboard={() => whiteboardRef.current?.undo()}
                stylusOnly={whiteboardStylusOnly}
                onToggleStylus={toggleWhiteboardStylus}
                onClearWhiteboard={handleClearWhiteboard}
                onSaveWhiteboard={handleSaveWhiteboard}
                onDisableWhiteboard={handleDisableWhiteboard}
                voicePlaybackEnabled={voicePlaybackEnabled}
                onToggleVoicePlayback={handleToggleVoicePlayback}
            />

            {currentCard && (
                <ReviewerFlagMenu
                    visible={flagMenuVisible}
                    currentFlag={currentFlag}
                    onClose={closeFlagMenu}
                    onSelect={handleFlag}
                />
            )}

            <DeckPickerModal
                visible={deckPickerVisible}
                colors={colors}
                decks={deckPickerItems}
                selectedDeckName={selectedDeckName}
                activeDeckName={activeStudyDeckName}
                title={l('Deste seç', 'Select Deck')}
                allDecksLabel={l('Tüm desteler', 'All Decks')}
                searchPlaceholder={l('Desteleri filtrele', 'Filter decks')}
                emptySearchLabel={l('Aramanla eşleşen deste yok. Kelimelerin başını yaz; örneğin “farm”.', 'No decks match your search. Type the start of a word, for example “anat”.')}
                cancelLabel={t('common.cancel')}
                closeAccessibilityLabel={l('Deste seçiciyi kapat', 'Close deck picker')}
                searchAccessibilityLabel={l('Deste ara', 'Search decks')}
                createAccessibilityLabel={l('Yeni deste oluştur', 'Create new deck')}
                onClose={() => setDeckPickerVisible(false)}
                onSelect={handlePickDeck}
                onCreateDeck={(name) => {
                    const created = createOrSelectDeck(name);
                    invalidateCollection();
                    return created.name;
                }}
            />
            <CatalogUnlockSheet
                visible={catalogUnlockVisible}
                onClose={() => setCatalogUnlockVisible(false)}
                onUnlocked={(rootDeckName) => {
                    setCatalogUnlockVisible(false);
                    setSelectedDeckName(rootDeckName);
                }}
            />
            {/* Kept mounted so the sheet can slide away after it closes. */}
            <CustomStudyModal
                visible={customStudyOpen}
                deck={emptyStateDeck}
                settings={settings}
                onClose={() => setCustomStudyOpen(false)}
                onChanged={invalidateCollection}
                onSessionCreated={handleCustomStudySession}
            />
            {filteredOptionsDeck ? (
                <FilteredDeckOptionsModal
                    visible
                    deck={filteredOptionsDeck}
                    settings={settings}
                    onClose={() => setFilteredOptionsDeck(null)}
                    onSaved={(nextDeckName) => {
                        if (selectedDeckName === filteredOptionsDeck.name && nextDeckName !== selectedDeckName) {
                            setSelectedDeckName(nextDeckName);
                        }
                        setFilteredOptionsDeck(null);
                        invalidateCollection();
                    }}
                />
            ) : null}
        </>
    );
}

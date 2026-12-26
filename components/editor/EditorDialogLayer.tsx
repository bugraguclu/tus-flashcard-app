import type { ImperativeRouter } from 'expo-router';
import { useMemo } from 'react';
import type { ColorScheme } from '../../constants/theme';
import type { useCollectionInvalidation } from '../../contexts/AppContext';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { createOrSelectDeck, getAllDecks, getDeckByName } from '../../lib/deckManager';
import { calloutHtml, tableHtml } from '../../lib/editorToolbar';
import { localizeFieldName, type SupportedLocale } from '../../lib/i18n';
import type { AnkiCard, Note } from '../../lib/models';
import { loadSettings } from '../../lib/storage';
import DeckPickerModal from '../DeckPickerModal';
import NoteTypePickerModal from '../NoteTypePickerModal';
import TagPickerModal from '../TagPickerModal';
import { CustomToolbarEditorModal, CustomToolbarHelpModal } from './CustomToolbarModals';
import { EditorOverflowMenu } from './EditorOverflowMenu';
import { EditorPreviewModal } from './EditorPreviewModal';
import type { EditorStyles } from './editorStyles';
import { FieldPictureSheet } from './FieldPictureSheet';
import {
    CalloutPickerModal,
    ColorPickerModal,
    EditorFontSizeModal,
    FontFamilyPickerModal,
    HtmlSourceModal,
    InlineFontSizePickerModal,
    LineSpacingPickerModal,
    LinkEditorModal,
    MathPickerModal,
    TablePickerModal,
} from './FormatPickerModals';
import type { EditorI18n } from './types';
import type { CustomToolbar } from './useCustomToolbar';
import type { EditorFields } from './useEditorFields';
import type { EditorFormatting } from './useEditorFormatting';
import type { EditorNote } from './useEditorNote';
import type { EditorRoute } from './useEditorRoute';
import type { EditorView } from './useEditorView';

interface EditorDialogLayerProps extends EditorI18n {
    route: EditorRoute;
    note: EditorNote;
    fields: EditorFields;
    formatting: EditorFormatting;
    customToolbar: CustomToolbar;
    view: EditorView;
    handleDelete: () => void;
    previewBodyHeight: number;
    dataVersion: number;
    bumpDataVersion: ReturnType<typeof useCollectionInvalidation>['invalidateCollection'];
    router: ImperativeRouter;
    colors: ColorScheme;
    styles: EditorStyles;
    locale: SupportedLocale;
}

/** Every menu, picker and dialog the editor opens over the note. */
export function EditorDialogLayer({
    route, note, fields, formatting, customToolbar, view, handleDelete, previewBodyHeight, dataVersion,
    bumpDataVersion, router, colors, styles, locale, l, t,
}: EditorDialogLayerProps) {
    const { isCatalog, isContentReadOnly } = route;
    const {
        cardTypeId, selectedNoteType, availableNoteTypes, fieldsToRender, fieldValues, handleFieldChange,
        noteTags, setNoteTags, isEditing, targetDeck, setTargetDeckId,
    } = note;
    const {
        activeFieldIndex, fieldEditorRefs, tappedPicture, setTappedPicture, tappedPictureFieldRef,
        handleSelectNoteType, requestClearFields,
    } = fields;
    const {
        formatState, wrapEditorSelection, runEditorCommand, insertEditorHtml, runAfterFormattingDialogClose,
        applyFontSize, applyFontFamily, applyLineSpacing, confirmLink,
    } = formatting;
    const {
        editingToolbarButtonId, toolbarButtonDraft, setToolbarButtonDraft, saveCustomToolbarButton,
        applyToolbarPreset, requestDeleteCustomToolbarButton, showToolbarHelp, useToolbarButtonTemplate,
    } = customToolbar;
    const {
        showDeckPicker, setShowDeckPicker, showPreview, setShowPreview, previewSide, setPreviewSide,
        showTagPicker, setShowTagPicker, showCardTypePicker, setShowCardTypePicker, showOverflowMenu,
        setShowOverflowMenu, showFontSizePicker, setShowFontSizePicker, showInlineFontSizePicker,
        setShowInlineFontSizePicker, showFontFamilyPicker, setShowFontFamilyPicker, showLineSpacingPicker,
        setShowLineSpacingPicker, showMathPicker, setShowMathPicker, showTablePicker, setShowTablePicker,
        showCalloutPicker, setShowCalloutPicker, showLinkEditor, setShowLinkEditor, linkDraft, setLinkDraft,
        showColorPicker, setShowColorPicker, showHtmlEditor, setShowHtmlEditor, htmlEditorValue,
        setHtmlEditorValue, showCustomToolbarEditor, setShowCustomToolbarEditor, showCustomToolbarHelp,
        setShowCustomToolbarHelp, editorPreferences, updateEditorPreferences,
    } = view;

    const deckPickerDecks = useMemo(
        () => showDeckPicker
            ? getAllDecks().filter((deck) => !deck.isFiltered && !isCatalogDeck(deck))
            : [],
        [dataVersion, showDeckPicker],
    );

    // Read once per opening rather than on every render the open dialog goes through.
    const previewAudioPlaybackRate = useMemo(
        () => (showPreview ? loadSettings().audioPlaybackRate ?? 1.0 : 1.0),
        [showPreview],
    );

    const previewPayload = useMemo(() => {
        if (!showPreview) return null;
        const noteType = selectedNoteType;
        if (!noteType) return null;
        const fields = noteType.fields.map((_, i) => fieldValues[i] || '');
        if (fields.length > 0 && !fields[0]) {
            fields[0] = l('(boş soru)', '(empty question)');
        }
        if (fields.length > 1 && !fields[1]) {
            fields[1] = l('(boş cevap)', '(empty answer)');
        }
        const note: Note = {
            id: -1,
            guid: 'preview',
            noteTypeId: noteType.id,
            mod: 0,
            usn: -1,
            tags: noteTags,
            fields,
            sfld: fields[noteType.sortFieldIdx] || fields[0] || '',
            csum: 0,
            flags: 0,
        };
        const card: AnkiCard = {
            id: -1, noteId: -1, deckId: targetDeck?.id ?? 1, ord: 0, mod: 0, usn: -1,
            type: 0, queue: 0, due: 0, ivl: 0, factor: 0, reps: 0, lapses: 0,
            left: 0, odue: 0, odid: 0, flags: 0, lastReview: 0,
        };
        return { noteType, note, card };
    }, [showPreview, fieldValues, targetDeck?.id, cardTypeId, noteTags, selectedNoteType, l]);

    return (
        <>
            <FieldPictureSheet
                picture={tappedPicture}
                onClose={() => setTappedPicture(null)}
                onChange={(change) => fieldEditorRefs.current[tappedPictureFieldRef.current]?.changePicture(change)}
            />

            <EditorOverflowMenu
                visible={showOverflowMenu}
                isCatalog={isCatalog}
                contentReadOnly={isContentReadOnly}
                isEditing={isEditing}
                preferences={editorPreferences}
                onUpdatePreferences={updateEditorPreferences}
                onClearFields={requestClearFields}
                onDeleteNote={handleDelete}
                onOpenFontSize={() => setShowFontSizePicker(true)}
                onClose={() => setShowOverflowMenu(false)}
                l={l}
            />

            <EditorFontSizeModal
                visible={showFontSizePicker}
                currentSize={editorPreferences.fontSize}
                onChoose={(size) => {
                    updateEditorPreferences({ fontSize: size });
                    setShowFontSizePicker(false);
                }}
                onClose={() => setShowFontSizePicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <TablePickerModal
                visible={showTablePicker}
                onInsertTable={(rows, columns) => runAfterFormattingDialogClose(
                    () => setShowTablePicker(false),
                    () => insertEditorHtml(tableHtml(rows, columns), { block: true }),
                )}
                onClose={() => setShowTablePicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <CalloutPickerModal
                visible={showCalloutPicker}
                onInsertCallout={(tone) => runAfterFormattingDialogClose(
                    () => setShowCalloutPicker(false),
                    () => insertEditorHtml(calloutHtml(tone), { block: true }),
                )}
                onClose={() => setShowCalloutPicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <LinkEditorModal
                visible={showLinkEditor}
                draft={linkDraft}
                onDraftChange={setLinkDraft}
                onConfirm={confirmLink}
                onClose={() => setShowLinkEditor(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <InlineFontSizePickerModal
                visible={showInlineFontSizePicker}
                currentSize={formatState.fontSize}
                onChoose={(size) => runAfterFormattingDialogClose(
                    () => setShowInlineFontSizePicker(false),
                    () => applyFontSize(size),
                )}
                onClose={() => setShowInlineFontSizePicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <FontFamilyPickerModal
                visible={showFontFamilyPicker}
                currentFamily={formatState.fontFamily}
                onChoose={(family) => runAfterFormattingDialogClose(
                    () => setShowFontFamilyPicker(false),
                    () => applyFontFamily(family),
                )}
                onClose={() => setShowFontFamilyPicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <LineSpacingPickerModal
                visible={showLineSpacingPicker}
                currentSpacing={formatState.lineSpacing}
                onChoose={(spacing) => runAfterFormattingDialogClose(
                    () => setShowLineSpacingPicker(false),
                    () => applyLineSpacing(spacing),
                )}
                onClose={() => setShowLineSpacingPicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <MathPickerModal
                visible={showMathPicker}
                onWrap={(prefix, suffix) => runAfterFormattingDialogClose(
                    () => setShowMathPicker(false),
                    () => wrapEditorSelection(prefix, suffix),
                )}
                onClose={() => setShowMathPicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <ColorPickerModal
                visible={showColorPicker}
                onCommand={(command, value) => runAfterFormattingDialogClose(
                    () => setShowColorPicker(false),
                    () => runEditorCommand(command, value),
                )}
                colors={colors}
                onClose={() => setShowColorPicker(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <HtmlSourceModal
                visible={showHtmlEditor}
                fieldName={localizeFieldName(locale, fieldsToRender[activeFieldIndex]?.name ?? '')}
                value={htmlEditorValue}
                onChangeValue={setHtmlEditorValue}
                onSave={() => {
                    handleFieldChange(activeFieldIndex, htmlEditorValue);
                    setShowHtmlEditor(false);
                }}
                onClose={() => setShowHtmlEditor(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <CustomToolbarEditorModal
                visible={showCustomToolbarEditor}
                isEditingButton={Boolean(editingToolbarButtonId)}
                draft={toolbarButtonDraft}
                onDraftChange={setToolbarButtonDraft}
                onApplyPreset={applyToolbarPreset}
                onShowHelp={showToolbarHelp}
                onDelete={requestDeleteCustomToolbarButton}
                onSave={saveCustomToolbarButton}
                onClose={() => setShowCustomToolbarEditor(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <CustomToolbarHelpModal
                visible={showCustomToolbarHelp}
                onUseTemplate={useToolbarButtonTemplate}
                onClose={() => setShowCustomToolbarHelp(false)}
                styles={styles}
                l={l}
                t={t}
            />

            <NoteTypePickerModal
                visible={showCardTypePicker}
                colors={colors}
                selectedId={cardTypeId}
                noteTypes={availableNoteTypes}
                title={l('Not türü', 'Note Type')}
                onSelect={handleSelectNoteType}
                onClose={() => setShowCardTypePicker(false)}
                onManage={() => {
                    setShowCardTypePicker(false);
                    router.push('/note-types');
                }}
                manageLabel={l('Not türlerini yönet…', 'Manage note types…')}
            />

            <DeckPickerModal
                visible={showDeckPicker}
                colors={colors}
                decks={deckPickerDecks}
                selectedDeckName={targetDeck?.name ?? null}
                activeDeckName={targetDeck?.name ?? null}
                title={l('Hedef deste', 'Target Deck')}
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
                    if (!deck) return;
                    setTargetDeckId(deck.id);
                    setShowDeckPicker(false);
                }}
                onCreateDeck={(name) => {
                    const created = createOrSelectDeck(name);
                    bumpDataVersion();
                    return created.name;
                }}
            />

            <TagPickerModal
                visible={showTagPicker}
                selectedTags={noteTags}
                onCancel={() => setShowTagPicker(false)}
                onConfirm={(tags) => {
                    setNoteTags(tags);
                    setShowTagPicker(false);
                }}
            />

            <EditorPreviewModal
                visible={showPreview}
                deck={targetDeck}
                side={previewSide}
                onSideChange={setPreviewSide}
                payload={previewPayload}
                bodyHeight={previewBodyHeight}
                audioPlaybackRate={previewAudioPlaybackRate}
                onClose={() => setShowPreview(false)}
                styles={styles}
                l={l}
                t={t}
            />
        </>
    );
}

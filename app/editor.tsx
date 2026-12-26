import { needsClozeWarning } from '../lib/editorClozeWarning';
import { getEditorNoteType, rememberEditorNoteType } from '../lib/editorNoteTypeMemory';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    View,
    ScrollView,
    KeyboardAvoidingView,
    Keyboard,
    Platform,
    Pressable,
    useWindowDimensions,
    Linking,
} from 'react-native';
import { Text } from '../components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useThemeColors } from '../constants/theme';
import { resolveSubjectDeckId } from '../lib/subjects';
import { confirm, confirmAsync, alert, choose } from '../lib/confirm';
import {
    calloutHtml,
    changeTextCase,
    fontFamilyStyleValue,
    lineHeightStyleValue,
    linkHtml,
    nextCaseMode,
    normalizeLinkUrl,
    stepFontSize,
    tableHtml,
    type EditorCaseMode,
    type EditorFontFamilyKey,
    type EditorFontSize,
    type EditorLineSpacing,
    type EditorToolbarTabId,
} from '../lib/editorToolbar';
import {
    EMPTY_EDITOR_FORMAT_STATE,
    type EditorFormatState,
} from '../lib/editorFormatState';
import { useCollectionInvalidation, useStudyScope } from '../contexts/AppContext';
import {
    createTusCard,
    updateTusCardByCardId,
    deleteTusCardByCardId,
    findDuplicateNote,
    getAnkiCard,
    getAllNoteTypes,
    getCardsForNote,
    getNote,
    getNoteType,
    saveNoteType,
    searchIndexCardFromNote,
    setNoteTagsByCardId,
} from '../lib/noteManager';
import { setFieldSticky } from '../lib/noteTypeEditor';
import { getAllDecks, getDeck, getDeckByName, createOrSelectDeck } from '../lib/deckManager';
import { safeExternalCallbackUrl } from '../lib/externalLinking';
import { goBackOr } from '../lib/backNavigation';
import { BUILTIN_NOTE_TYPES, isLegacyTusNoteType, type AnkiCard, type Note, type NoteTypeField } from '../lib/models';
import MediaAttachButton, { type MediaAttachButtonHandle } from '../components/MediaAttachButton';
import { afterDialogGone } from '../components/editor/afterDialogGone';
import { FieldPictureSheet } from '../components/editor/FieldPictureSheet';
import ImageOcclusionFieldPanel from '../components/image-occlusion/ImageOcclusionFieldPanel';
import { imageOcclusionFields } from '../lib/imageOcclusionNoteType';
import { isMultipleChoiceNoteType, MULTIPLE_CHOICE_ANSWER_FIELD, MULTIPLE_CHOICE_LETTERS, multipleChoiceProblem, multipleChoiceProblemField } from '../lib/multipleChoiceNoteType';
import { MultipleChoiceAnswerField } from '../components/editor/MultipleChoiceAnswerField';
import { parseOcclusionField } from '../lib/imageOcclusion';
import RichTextEditor, {
    type RichTextEditorHandle,
    type FieldPicture,
    type RichTextCommand,
} from '../components/RichTextEditor';
import { isCatalogCard, isCatalogCopyRestricted, isCatalogDeck, isPaidCatalogUnlocked } from '../lib/catalogProtection';
import GoldEditorBlocked from '../components/gold/GoldEditorBlocked';
import TagPickerModal from '../components/TagPickerModal';
import DeckPickerModal from '../components/DeckPickerModal';
import NoteTypePickerModal from '../components/NoteTypePickerModal';
import { dbUpsertFtsCard } from '../lib/db';
import { commitCollectionWrite } from '../lib/collectionWrite';
import { userFacingErrorMessage } from '../lib/userFacingError';
import { useI18n } from '../hooks/useI18n';
import { useCenteredInset } from '../hooks/useCenteredInset';
import { localizeCardTemplateName, localizeFieldName, localizeNoteTypeName } from '../lib/i18n';
import { clozeFieldIndex, countCardsForNote, nextClozeNumber } from '../lib/templates';
import { loadSettings, saveSettings } from '../lib/storage';
import { rememberedCurrentDeck } from '../lib/currentDeck';
import { recomputeMemoryAfterDeckMove } from '../lib/fsrsMaintenance';
import { cardSlot, fitDraftFields, NEW_NOTE_SLOT } from '../lib/editorDraftRecovery';
import { editorDraftKey, hasEditorDraftChanged, isAddScreenFinished, isFirstFieldEmpty, type EditorDraftState } from '../lib/editorDraft';
import TransientNotice, { type TransientNoticeMessage } from '../components/TransientNotice';
import { editorFieldKeys, remapFieldPositions, remapFieldValues, sameFieldLayout } from '../lib/editorFieldLayout';
import { editorFieldFontSize, editorFieldRole } from '../lib/editorFieldStyle';
import { useUnsavedChangesGuard } from '../hooks/useUnsavedChangesGuard';
import { registerTakeoverDraft, takeTakeoverDraft, type TakeoverDraft } from '../lib/webTakeoverDraft';
import {
    CUSTOM_TOOLBAR_PRESETS,
    loadCustomToolbarButtons,
    persistCustomToolbarButtons,
    sanitizeButtonText,
    sanitizeToolbarSnippet,
    type CustomToolbarButton,
    type CustomToolbarPreset,
    type LocalizedPresetText,
} from '../lib/customToolbar';
import { loadNoteTypeStickyFields, saveNoteTypeStickyFields } from '../lib/editorStickyFields';
import { createEditorStyles, EDITOR_WIDTH } from '../components/editor/editorStyles';
import { EyeIcon, PinIcon } from '../components/editor/EditorIcons';
import ScreenHeader from '../components/ScreenHeader';
import { IconButton } from '../components/ui/Button';
import { Notice } from '../components/ui/Feedback';
import { CheckIcon, MoreIcon } from '../components/ui/icons';
import { buildEditorTools } from '../components/editor/editorTools';
import { EditorFormattingToolbar } from '../components/editor/EditorFormattingToolbar';
import { EditorSummaryRows, EditorTargetRows } from '../components/editor/EditorRows';
import { useCaretReveal } from '../components/editor/useCaretReveal';
import { useDraftRecovery } from '../components/editor/useDraftRecovery';
import { PastedQuestionBar } from '../components/editor/PastedQuestionBar';
import { StandaloneKeyboardDoneBar } from '../components/editor/KeyboardDoneButton';
import { EditorOverflowMenu } from '../components/editor/EditorOverflowMenu';
import { EditorPreviewModal } from '../components/editor/EditorPreviewModal';
import { CustomToolbarEditorModal, CustomToolbarHelpModal } from '../components/editor/CustomToolbarModals';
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
} from '../components/editor/FormatPickerModals';

function parseCardId(raw: string | string[] | undefined): number | null {
    if (!raw) return null;
    const value = Array.isArray(raw) ? raw[0] : raw;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * The deck "Add new cards to: current deck" means. The in-memory study scope can still hold the
 * name a deck had before it was renamed or moved; the stored current deck follows the rename, so
 * it is asked when the scope's name finds no deck.
 */
function currentDeckForNewNote(activeDeckName: string | null) {
    for (const name of [activeDeckName, rememberedCurrentDeck()]) {
        const deck = name ? getDeckByName(name) : null;
        if (deck) return deck;
    }
    return null;
}

// The preview dialog picks its card body height before the card renders, so the sheet never
// resizes once the WebView reports its intrinsic height. Everything else in the dialog — title
// with its close button, side toggle and padding — is fixed, and fits in this much.
const PREVIEW_CHROME_HEIGHT = 152;
const PREVIEW_BODY_MIN_HEIGHT = 180;
const PREVIEW_BODY_MAX_HEIGHT = 380;

/**
 * A free Gold-week catalog card opens no editor: its fields would show the card's text in a
 * selectable, copyable editor (docs/DENEME_VE_DAVET.md). Every other note opens as before.
 */
export default function EditorRoute() {
    const params = useLocalSearchParams();
    const cardId = parseCardId(params.cardId) ?? parseCardId(params.id);
    if (cardId !== null && isCatalogCopyRestricted() && isCatalogCard(cardId)) return <GoldEditorBlocked />;
    return <EditorScreen />;
}

function EditorScreen() {
    const { t, l, locale } = useI18n();
    const router = useRouter();
    const params = useLocalSearchParams();
    const { collectionVersion: dataVersion, invalidateCollection: bumpDataVersion } = useCollectionInvalidation();
    const { activeDeckName } = useStudyScope();
    const colors = useThemeColors();
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const editorInset = useCenteredInset(EDITOR_WIDTH);
    const styles = useMemo(() => createEditorStyles(colors, editorInset), [colors, editorInset]);
    const insets = useSafeAreaInsets();
    const previewBodyHeight = Math.max(
        PREVIEW_BODY_MIN_HEIGHT,
        Math.min(PREVIEW_BODY_MAX_HEIGHT, Math.round(screenHeight * 0.85) - PREVIEW_CHROME_HEIGHT),
    );

    const routeCardId = useMemo(() => {
        const explicitCardId = parseCardId(params.cardId);
        if (explicitCardId) return explicitCardId;

        // Legacy route param fallback.
        const legacyId = parseCardId(params.id);
        if (!legacyId) return null;
        return legacyId;
    }, [params.cardId, params.id]);

    const isCatalog = useMemo(() => {
        if (!routeCardId) return false;
        return isCatalogCard(routeCardId);
    }, [routeCardId, dataVersion]);

    const isContentReadOnly = isCatalog && !isPaidCatalogUnlocked();

    const routeDeckId = useMemo(() => parseCardId(params.deckId), [params.deckId]);
    const routeNoteTypeId = useMemo(() => parseCardId(params.noteTypeId), [params.noteTypeId]);
    const routeFieldValues = useMemo(() => {
        if (typeof params.fieldValues !== 'string') return [];
        try {
            const values = JSON.parse(params.fieldValues);
            return Array.isArray(values) ? values.map((value) => String(value ?? '')) : [];
        } catch {
            return [];
        }
    }, [params.fieldValues]);
    const externalSuccessUrl = safeExternalCallbackUrl(
        typeof params.externalSuccessUrl === 'string' ? params.externalSuccessUrl : null,
    ) ?? '';

    // Anki's add dialog has one explicit destination deck. Legacy routes that still pass a
    // subject are translated to that subject's deck, but subject/topic are no longer editor rows.
    const [targetDeckId, setTargetDeckId] = useState<number | null>(() => {
        if (routeCardId) return null;
        const requestedDeck = routeDeckId ? getDeck(routeDeckId) : null;
        if (requestedDeck && !requestedDeck.isFiltered && !isCatalogDeck(requestedDeck)) return requestedDeck.id;
        const legacySubject = typeof params.subject === 'string' ? params.subject : null;
        const legacySubjectDeck = legacySubject ? getDeck(resolveSubjectDeckId(legacySubject)) : null;
        if (legacySubjectDeck && !legacySubjectDeck.isFiltered && !isCatalogDeck(legacySubjectDeck)) return legacySubjectDeck.id;
        if (loadSettings().newCardDeckMode === 'default') {
            const defDeck = getDeckByName('Varsayılan') ?? getDeck(1);
            if (defDeck && !isCatalogDeck(defDeck)) return defDeck.id;
        }
        const activeDeck = currentDeckForNewNote(activeDeckName);
        if (activeDeck && !activeDeck.isFiltered && !isCatalogDeck(activeDeck)) return activeDeck.id;
        return getDeck(1)?.id ?? getAllDecks().find((deck) => !deck.isFiltered && !isCatalogDeck(deck))?.id ?? null;
    });
    const [showDeckPicker, setShowDeckPicker] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [previewSide, setPreviewSide] = useState<'question' | 'answer'>('question');
    const [showTagPicker, setShowTagPicker] = useState(false);
    const [showCardTypePicker, setShowCardTypePicker] = useState(false);
    const [showOverflowMenu, setShowOverflowMenu] = useState(false);
    const [showFontSizePicker, setShowFontSizePicker] = useState(false);
    const [showInlineFontSizePicker, setShowInlineFontSizePicker] = useState(false);
    const [showFontFamilyPicker, setShowFontFamilyPicker] = useState(false);
    const [showLineSpacingPicker, setShowLineSpacingPicker] = useState(false);
    // Word's Shift+F3 walks Sentence → lower → UPPER, and the ribbon's Aa button walks the same
    // cycle. The mode is remembered per run of presses so the third press returns to the start
    // rather than sticking on UPPERCASE.
    const caseModeRef = useRef<EditorCaseMode | null>(null);
    /** The text the last Change Case press wrote, so its own echo does not restart the cycle. */
    const caseTextRef = useRef<string>('');
    const [showMathPicker, setShowMathPicker] = useState(false);
    const [toolbarTab, setToolbarTab] = useState<EditorToolbarTabId>('home');
    const [showTablePicker, setShowTablePicker] = useState(false);
    const [showCalloutPicker, setShowCalloutPicker] = useState(false);
    const [showLinkEditor, setShowLinkEditor] = useState(false);
    const [linkDraft, setLinkDraft] = useState({ url: '', label: '' });
    const [showColorPicker, setShowColorPicker] = useState(false);
    const [showHtmlEditor, setShowHtmlEditor] = useState(false);
    const [htmlEditorValue, setHtmlEditorValue] = useState('');
    const [showCustomToolbarEditor, setShowCustomToolbarEditor] = useState(false);
    const [showCustomToolbarHelp, setShowCustomToolbarHelp] = useState(false);
    const [editingToolbarButtonId, setEditingToolbarButtonId] = useState<string | null>(null);
    const [toolbarButtonDraft, setToolbarButtonDraft] = useState({ buttonText: '', prefix: '', suffix: '' });
    const [customToolbarButtons, setCustomToolbarButtons] = useState<CustomToolbarButton[]>(loadCustomToolbarButtons);

    const passiveOverlayOpen = showPreview
        || showCardTypePicker
        || showOverflowMenu
        || showFontSizePicker
        || showInlineFontSizePicker
        || showFontFamilyPicker
        || showLineSpacingPicker
        || showMathPicker
        || showTablePicker
        || showCalloutPicker
        || showLinkEditor
        || showColorPicker
        || showHtmlEditor
        || showCustomToolbarHelp;

    // Formatting/preview surfaces are not keyboard editors themselves. Let them open against
    // the full iOS window instead of inheriting the rich-text field's keyboard-sized layout.
    useEffect(() => {
        if (passiveOverlayOpen) Keyboard.dismiss();
    }, [passiveOverlayOpen]);
    const [editorPreferences, setEditorPreferences] = useState(() => {
        const settings = loadSettings();
        return {
            fontSize: settings.editorFontSize ?? 16,
            capitalizeSentences: settings.editorCapitalizeSentences !== false,
            toolbarVisible: settings.editorToolbarVisible !== false,
            toolbarScrollable: settings.editorToolbarScrollable !== false,
            pasteClipboardImagesAsPng: Boolean(settings.pasteClipboardImagesAsPng),
        };
    });
    const [formatState, setFormatState] = useState<EditorFormatState>(EMPTY_EDITOR_FORMAT_STATE);
    const [cardTypeId, setCardTypeId] = useState(() => {
        if (routeNoteTypeId != null) return routeNoteTypeId;
        const available = getAllNoteTypes().filter(nt => !isLegacyTusNoteType(nt));
        return getEditorNoteType(
            targetDeckId,
            available.map(nt => nt.id),
            loadSettings().newCardQuestionType ?? 'classic',
            available.filter(nt => isMultipleChoiceNoteType(nt)).map(nt => nt.id),
        );
    });

    const selectedNoteType = useMemo(
        () => getNoteType(cardTypeId) ?? BUILTIN_NOTE_TYPES.find((entry) => entry.id === cardTypeId) ?? null,
        [cardTypeId, dataVersion],
    );
    const isCloze = selectedNoteType?.kind === 'cloze';
    // An Image Occlusion note edits its Occlusion and Image fields through the mask editor.
    const occlusionFields = useMemo(() => imageOcclusionFields(selectedNoteType), [selectedNoteType]);

    const availableNoteTypes = useMemo(() => {
        const list = getAllNoteTypes().filter((nt) => !isLegacyTusNoteType(nt));
        if (selectedNoteType && !list.some((nt) => nt.id === selectedNoteType.id)) {
            list.unshift(selectedNoteType);
        }
        return list;
    }, [dataVersion, selectedNoteType]);

    // The Add screen offers a multiple-choice card first and every other note type behind the
    // second segment, which names the last of them used (Basic until another is chosen).
    const isMultipleChoice = isMultipleChoiceNoteType(selectedNoteType);
    const [otherTypeId, setOtherTypeId] = useState(() => (isMultipleChoice ? 1 : cardTypeId));
    useEffect(() => {
        if (selectedNoteType && !isMultipleChoice) setOtherTypeId(selectedNoteType.id);
    }, [selectedNoteType, isMultipleChoice]);

    // The stand-in pair only appears when the chosen note type has gone missing; it carries no
    // font or size of its own so those fall back to the editor's own preference rather than to a
    // zero that would render the field's text at no height at all.
    const fieldsToRender: NoteTypeField[] = useMemo(() => {
        if (selectedNoteType && selectedNoteType.fields.length > 0) {
            return selectedNoteType.fields;
        }
        return [
            { ord: 0, name: 'Front', sticky: false, rtl: false },
            { ord: 1, name: 'Back', sticky: false, rtl: false },
        ];
    }, [selectedNoteType]);

    const stickyFieldDefaults = useMemo(
        () => (routeCardId ? {} : loadNoteTypeStickyFields(cardTypeId, getNoteType(cardTypeId))),
        [routeCardId, cardTypeId],
    );

    const [fieldValues, setFieldValuesState] = useState<string[]>(() => {
        if (routeFieldValues.length > 0) return routeFieldValues;
        // The form opens on `cardTypeId` (the route's type, else the remembered one), so its
        // field count and pinned values are that type's, not Basic's.
        const noteType = getNoteType(cardTypeId) ?? BUILTIN_NOTE_TYPES.find((entry) => entry.id === cardTypeId);
        const count = noteType?.fields.length ?? 2;
        const initial = new Array(count).fill('');
        if (params.question && typeof params.question === 'string') {
            initial[0] = params.question;
        } else if (!routeCardId && stickyFieldDefaults[0]?.value) {
            initial[0] = stickyFieldDefaults[0].value;
        }
        if (params.answer && typeof params.answer === 'string') {
            initial[1] = params.answer;
        } else if (!routeCardId && stickyFieldDefaults[1]?.value) {
            initial[1] = stickyFieldDefaults[1].value;
        }
        for (let i = 2; i < count; i++) {
            if (!routeCardId && stickyFieldDefaults[i]?.value) {
                initial[i] = stickyFieldDefaults[i].value;
            }
        }
        return initial;
    });
    // Each field reports its edits from its own document, and React applies them on a later
    // render. A save pressed in between would otherwise write the previous render's fields and
    // drop the last words typed, so every write also lands here at once and saving reads this.
    const fieldValuesRef = useRef(fieldValues);
    const setFieldValues = useCallback((next: React.SetStateAction<string[]>) => {
        const resolved = typeof next === 'function' ? next(fieldValuesRef.current) : next;
        fieldValuesRef.current = resolved;
        setFieldValuesState(resolved);
    }, []);

    const [pinnedFields, setPinnedFields] = useState<Set<number>>(() => {
        return new Set(
            Object.entries(stickyFieldDefaults)
                .filter(([_, entry]) => entry.pinned)
                .map(([ord]) => Number(ord)),
        );
    });

    const [activeFieldIndex, setActiveFieldIndex] = useState<number>(0);
    const fieldEditorRefs = useRef<(RichTextEditorHandle | null)[]>([]);
    const attachButtonRefs = useRef<(MediaAttachButtonHandle | null)[]>([]);
    // The picture whose options are open, and the field it sits in; the field outlives the sheet,
    // which applies its change once it has gone.
    const [tappedPicture, setTappedPicture] = useState<FieldPicture | null>(null);
    const tappedPictureFieldRef = useRef(0);
    const toolbarScrollRef = useRef<ScrollView>(null);
    const { scrollProps: caretScrollProps, handleCaretMove, revealView } = useCaretReveal();
    const answerRowRef = useRef<View>(null);

    useEffect(() => {
        toolbarScrollRef.current?.scrollTo({ x: 0, animated: false });
    }, [toolbarTab]);

    const [noteTags, setNoteTags] = useState<string[]>(() => (
        typeof params.tags === 'string' ? params.tags.split(/\s+/).filter(Boolean) : []
    ));
    const [isEditing, setIsEditing] = useState(Boolean(routeCardId));

    const initialDraftRef = useRef<EditorDraftState | null>(
        routeCardId
            ? null
            : {
                fields: fieldValues,
                question: fieldValues[0] || '',
                answer: fieldValues[1] || '',
                reverseAnswer: cardTypeId === 7 ? (fieldValues[2] || '') : '',
                cardTypeId,
                deckId: targetDeckId,
                tags: typeof params.tags === 'string' ? params.tags.split(/\s+/).filter(Boolean) : [],
            },
    );
    const [initialDraftKey, setInitialDraftKey] = useState<string | null>(() => (
        initialDraftRef.current ? editorDraftKey(initialDraftRef.current, isEditing) : null
    ));
    const initialDraftKeyRef = useRef<string | null>(
        initialDraftRef.current ? editorDraftKey(initialDraftRef.current, isEditing) : null
    );
    const resetDraftBaseline = (draft: EditorDraftState | null) => {
        initialDraftRef.current = draft;
        const nextKey = draft ? editorDraftKey(draft, isEditing) : null;
        initialDraftKeyRef.current = nextKey;
        setInitialDraftKey(nextKey);
    };

    const targetDeck = useMemo(() => {
        if (targetDeckId) return getDeck(targetDeckId);
        return currentDeckForNewNote(activeDeckName) ?? getDeck(1);
    }, [targetDeckId, activeDeckName, dataVersion]);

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

    useEffect(() => {
        if (!routeCardId) return;

        resetDraftBaseline(null);

        const card = getAnkiCard(routeCardId);
        if (!card) return;
        const note = getNote(card.noteId);
        if (!note) return;

        const noteType = getNoteType(note.noteTypeId) ?? BUILTIN_NOTE_TYPES.find((entry) => entry.id === note.noteTypeId);
        const count = Math.max(noteType?.fields.length ?? 0, note.fields.length, 2);
        const loadedFields = new Array(count).fill('').map((_, i) => note.fields[i] || '');

        setTargetDeckId(card.deckId);
        setFieldValues(loadedFields);
        setNoteTags(note.tags);
        setCardTypeId(note.noteTypeId);
        setIsEditing(true);
        resetDraftBaseline({
            fields: loadedFields,
            question: loadedFields[0] || '',
            answer: loadedFields[1] || '',
            reverseAnswer: note.noteTypeId === 7 ? loadedFields[2] || '' : '',
            cardTypeId: note.noteTypeId,
            deckId: card.deckId,
            tags: note.tags,
        });
    }, [routeCardId]);

    const takeoverRestoredRef = useRef(false);
    // Web: a read-only tab reloads to become the writer once the other tab closes. A draft typed
    // here before that reload comes back (lib/webTakeoverDraft.ts). Declared after the load above,
    // so for an edited note it lands over the stored fields and still counts as unsaved.
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const draft = takeTakeoverDraft();
        if (!draft) return;
        takeoverRestoredRef.current = true;
        // Fields follow their note type's layout; a draft typed for another type keeps tags and deck.
        if (draft.cardTypeId === cardTypeId) setFieldValues(draft.fields);
        setNoteTags(draft.tags);
        if (draft.deckId !== null) setTargetDeckId(draft.deckId);
        // The app's dialog host registers after this screen's first effects on a fresh page load;
        // a tick later the notice is the app's own dialog rather than the browser's alert.
        setTimeout(() => alert(
            l('Taslak geri yüklendi', 'Draft Restored'),
            l(
                'Diğer sekme kapandığı için sayfa yenilendi; kaydedilmemiş notun geri getirildi. Artık kaydedebilirsin.',
                'The page reloaded because the other tab closed; your unsaved note was brought back. You can save it now.',
            ),
        ), 0);
        // Taken once, when the editor opens after the reload.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // The field identities `fieldValues` is laid out for, and of which note type. The note type screen
    // can add, remove or move this type's fields while the editor is open beneath it, migrating
    // the stored notes at once; the values and pins here then follow their fields, or Save would
    // write each value into whichever field now sits where it used to.
    const fieldLayoutRef = useRef<{ typeId: number; names: string[] } | null>(null);
    useEffect(() => {
        if (!selectedNoteType) return;
        const names = editorFieldKeys(selectedNoteType.fields);
        const previous = fieldLayoutRef.current;
        fieldLayoutRef.current = { typeId: selectedNoteType.id, names };
        // Choosing another note type lays its fields out itself (handleSelectNoteType).
        if (!previous || previous.typeId !== selectedNoteType.id || sameFieldLayout(previous.names, names)) return;
        const card = routeCardId ? getAnkiCard(routeCardId) : null;
        const stored = card ? getNote(card.noteId)?.fields ?? null : null;
        const baseline = initialDraftRef.current;
        setFieldValues(remapFieldValues(previous.names, names, fieldValuesRef.current, baseline?.fields ?? null, stored));
        setPinnedFields((pins) => remapFieldPositions(previous.names, names, pins));
        if (baseline) {
            const fields = stored
                ? names.map((_, index) => stored[index] ?? '')
                : remapFieldValues(previous.names, names, baseline.fields ?? [], null, null);
            resetDraftBaseline({
                ...baseline,
                fields,
                question: fields[0] ?? '',
                answer: fields[1] ?? '',
                reverseAnswer: baseline.cardTypeId === 7 ? fields[2] ?? '' : '',
            });
        }
    }, [selectedNoteType]);

    useEffect(() => {
        if (routeCardId || targetDeckId !== null) return;
        if (loadSettings().newCardDeckMode === 'default') {
            const defDeck = getDeckByName('Varsayılan') ?? getDeck(1);
            setTargetDeckId(defDeck && !isCatalogDeck(defDeck) ? defDeck.id : (getDeck(1)?.id ?? null));
            return;
        }
        const activeDeck = currentDeckForNewNote(activeDeckName);
        setTargetDeckId(activeDeck && !activeDeck.isFiltered && !isCatalogDeck(activeDeck) ? activeDeck.id : (getDeck(1)?.id ?? null));
    }, [routeCardId, targetDeckId, activeDeckName]);

    useEffect(() => {
        if (routeCardId) return;
        if (!routeDeckId) return;
        const requestedDeck = getDeck(routeDeckId);
        if (requestedDeck && !requestedDeck.isFiltered && !isCatalogDeck(requestedDeck)) {
            setTargetDeckId(requestedDeck.id);
            const baseline = initialDraftRef.current;
            if (baseline && baseline.deckId !== requestedDeck.id) {
                resetDraftBaseline({ ...baseline, deckId: requestedDeck.id });
            }
        }
    }, [routeCardId, routeDeckId]);

    const draftDeckSeededRef = useRef(Boolean(routeCardId) || targetDeckId !== null);
    useEffect(() => {
        if (routeCardId || targetDeckId === null || draftDeckSeededRef.current) return;
        draftDeckSeededRef.current = true;
        const baseline = initialDraftRef.current;
        if (baseline) resetDraftBaseline({ ...baseline, deckId: targetDeckId });
    }, [routeCardId, targetDeckId]);

    const draftFromFields = (fields: string[]): EditorDraftState => ({
        fields,
        question: fields[0] || '',
        answer: fields[1] || '',
        reverseAnswer: cardTypeId === 7 ? (fields[2] || '') : '',
        cardTypeId,
        deckId: targetDeckId,
        tags: noteTags,
    });
    const currentDraft: EditorDraftState = useMemo(
        () => draftFromFields(fieldValues),
        [fieldValues, cardTypeId, targetDeckId, noteTags],
    );
    const isDirty = hasEditorDraftChanged(initialDraftKey, currentDraft, isEditing);
    // What a web takeover reload would lose (lib/webTakeoverDraft.ts): read when it happens.
    const takeoverDraftRef = useRef<TakeoverDraft | null>(null);
    takeoverDraftRef.current = isDirty
        ? { fields: fieldValuesRef.current, tags: noteTags, deckId: targetDeckId, cardTypeId }
        : null;
    useEffect(() => registerTakeoverDraft(() => takeoverDraftRef.current), []);
    useUnsavedChangesGuard(isDirty, {
        title: l('Değişiklikler atılsın mı?', 'Discard Changes?'),
        message: isEditing
            ? l('Kaydetmeden kart düzenleme ekranından çıkılsın mı?', 'Leave the card editor without saving?')
            : l('Kaydetmeden not ekleme ekranından çıkılsın mı?', 'Leave the add note screen without saving?'),
    });
    // The draft also outlives an app iOS ends in the background. A form opened with its text filled
    // in (a share, a shortcut) starts from that text, and catalog cards are never copied out.
    const opensPrefilled = routeFieldValues.length > 0 || Boolean(params.question) || Boolean(params.answer);
    useDraftRecovery({
        slot: isCatalog || (!routeCardId && opensPrefilled) ? null : routeCardId ? cardSlot(routeCardId) : NEW_NOTE_SLOT,
        draftKey: isDirty ? currentDraft : null,
        read: () => {
            const draft = draftFromFields(fieldValuesRef.current);
            return hasEditorDraftChanged(initialDraftKeyRef.current, draft, isEditing)
                ? { fields: fieldValuesRef.current, tags: noteTags, deckId: targetDeckId, cardTypeId, baseline: initialDraftKeyRef.current ?? '' }
                : null;
        },
        flush: () => flushFieldEdits(),
        baseline: () => initialDraftKeyRef.current ?? '',
        onRecover: (draft) => {
            if (takeoverRestoredRef.current) return;
            const type = getNoteType(draft.cardTypeId) ?? BUILTIN_NOTE_TYPES.find((entry) => entry.id === draft.cardTypeId);
            if (type && !routeCardId) setCardTypeId(type.id);
            setFieldValues(fitDraftFields(draft.fields, (routeCardId ? fieldValuesRef.current.length : type?.fields.length) ?? fieldsToRender.length));
            setNoteTags(draft.tags);
            const deck = draft.deckId === null ? null : getDeck(draft.deckId);
            if (deck && !isCatalogDeck(deck) && (routeCardId || !deck.isFiltered)) setTargetDeckId(deck.id);
            setAddedNotice({ id: -1, text: l('Yarım kalan not geri getirildi', 'Unfinished note restored') });
        },
    });
    // A save that ends the visit leaves only once the saved draft has become the baseline. Leaving
    // in the same tick would meet the guard above while it still sees the old, unsaved draft.
    const [leaveAfterSave, setLeaveAfterSave] = useState(false);
    useEffect(() => {
        if (!leaveAfterSave) return;
        setLeaveAfterSave(false);
        goBackOr(router);
    }, [leaveAfterSave, router]);

    const cardTypeLabel = selectedNoteType
        ? localizeNoteTypeName(locale, selectedNoteType.name)
        : l('Bilinmeyen', 'Unknown');

    const handleFieldChange = (index: number, value: string) => {
        setFieldValues((prev) => {
            const next = [...prev];
            next[index] = value;
            return next;
        });
    };

    // The note this screen has just added, until the fields move on to the next one. The fields
    // still hold its text while the save is acknowledged, and it must not be reported as a
    // duplicate of itself.
    const [savedNoteId, setSavedNoteId] = useState<number | null>(null);
    // Notes added during this visit, and the passing "added" notice for the latest one.
    const notesAddedRef = useRef(0);
    const [addedNotice, setAddedNotice] = useState<TransientNoticeMessage | null>(null);

    const duplicateNote = useMemo(() => {
        const firstField = fieldValues[0];
        if (!firstField || !firstField.trim()) return null;
        const currentCard = routeCardId ? getAnkiCard(routeCardId) : null;
        return findDuplicateNote(cardTypeId, firstField, currentCard?.noteId ?? savedNoteId ?? undefined);
    }, [fieldValues[0], cardTypeId, routeCardId, savedNoteId, dataVersion]);

    // `findDuplicateNote` already joins the first card's deck, so the name is read off its result
    // rather than fetched again: this runs on every keystroke in the first field.
    const duplicateDeckName = duplicateNote?.deckName
        ? duplicateNote.deckName.replaceAll('::', ' › ')
        : null;

    const leftTypeFieldsRef = useRef(new Map<number, string[]>());
    const handleSelectNoteType = (newId: number) => {
        if (newId === cardTypeId) {
            setShowCardTypePicker(false);
            return;
        }
        const newType = getNoteType(newId) ?? BUILTIN_NOTE_TYPES.find((entry) => entry.id === newId);
        if (!newType) return;

        // What was written under the type being left comes back if the learner returns to it, so
        // a look at the other types does not cost the options of a multiple-choice question.
        leftTypeFieldsRef.current.set(cardTypeId, [...fieldValuesRef.current]);
        const stashed = leftTypeFieldsRef.current.get(newId) ?? [];
        const count = newType.fields.length;
        const nextFields = new Array(count).fill('').map((_, i) => fieldValuesRef.current[i] || stashed[i] || '');

        const stickyDefaults = routeCardId ? {} : loadNoteTypeStickyFields(newId, newType);
        for (let i = 0; i < count; i++) {
            if (!nextFields[i] && stickyDefaults[i]?.value) {
                nextFields[i] = stickyDefaults[i].value;
            }
        }

        setCardTypeId(newId);
        setFieldValues(nextFields);
        setPinnedFields(new Set(
            Object.entries(stickyDefaults)
                .filter(([_, entry]) => entry.pinned)
                .map(([ord]) => Number(ord)),
        ));
        setShowCardTypePicker(false);
    };

    const getActiveEditor = () => {
        return fieldEditorRefs.current[activeFieldIndex] ?? fieldEditorRefs.current[0] ?? null;
    };

    /**
     * Bring every field's newest edit into `fieldValuesRef` before a handler reads the fields: at
     * once on web, while a native field answers once its last edit has been delivered, so a
     * handler that must have it (saving) awaits the promise.
     */
    const flushFieldEdits = () => Promise.all(
        fieldEditorRefs.current.map((fieldEditor) => fieldEditor?.flushChange()),
    ).then(() => undefined);

    const persistStickyFieldValues = (pinned: Set<number> = pinnedFields) => {
        const persisted: Record<number, { pinned: boolean; value: string }> = {};
        if (selectedNoteType) {
            selectedNoteType.fields.forEach((field, index) => {
                if (pinned.has(field.ord)) {
                    persisted[field.ord] = { pinned: true, value: fieldValuesRef.current[index] || '' };
                }
            });
        }
        saveNoteTypeStickyFields(cardTypeId, persisted);
    };

    const togglePinnedField = (fieldOrd: number) => {
        if (isEditing) return;
        setPinnedFields((current) => {
            const next = new Set(current);
            if (next.has(fieldOrd)) next.delete(fieldOrd);
            else next.add(fieldOrd);
            persistStickyFieldValues(next);
            // The pin is the note type's sticky flag in Anki, so it follows the type everywhere.
            try {
                const type = getNoteType(cardTypeId);
                const updated = type ? setFieldSticky(type, fieldOrd, next.has(fieldOrd)) : null;
                if (type && updated && updated !== type) saveNoteType(updated);
            } catch (error) {
                // A protected catalog note type keeps its flags; the local pin still applies.
                console.warn('[Editor] could not store the sticky flag on the note type:', error);
            }
            return next;
        });
    };

    const dismissEditorKeyboard = useCallback(() => {
        Keyboard.dismiss();
        fieldEditorRefs.current.forEach((ref) => ref?.blur());
    }, []);

    /** What a refused save asks for: the caret in that field, or the option letters in view. */
    const goToField = (index: number) => afterDialogGone(() => {
        const field = fieldEditorRefs.current[index];
        if (field) field.focus();
        else revealView(answerRowRef.current);
    });

    // The fields below the one being written that take a caret; the option letters do not.
    const nextFieldIndex = fieldEditorRefs.current.findIndex((field, index) => index > activeFieldIndex && field !== null);
    const goToNextField = nextFieldIndex < 0 ? null : () => fieldEditorRefs.current[nextFieldIndex]?.focus();

    const wrapEditorSelection = (prefix: string, suffix: string) => {
        getActiveEditor()?.wrapSelection(prefix, suffix);
    };

    const runEditorCommand = (command: RichTextCommand, value?: string) => {
        getActiveEditor()?.runCommand(command, value);
    };

    const insertEditorHtml = (html: string, options?: { block?: boolean }) => {
        getActiveEditor()?.insertHtml(html, options);
    };

    const reportPictureFailure = (failed: number, total: number) => {
        if (total === 0) {
            alert(
                l('Dosya eklenmedi', 'File not added'),
                l('Alana yalnızca görsel bırakabilirsin. Diğer dosyaları ataş düğmesiyle ekle.', 'Only pictures can be dropped into a field. Add other files with the paper-clip button.'),
            );
            return;
        }
        alert(
            l('Görsel eklenemedi', 'Picture not added'),
            failed === total
                ? l('Görsel kaydedilemedi. Ataş düğmesiyle eklemeyi dene.', 'The picture could not be stored. Try adding it with the paper-clip button.')
                : l(`${failed} görsel kaydedilemedi; diğerleri eklendi.`, `${failed} of the pictures could not be stored; the others were added.`),
        );
    };

    const applyFontSize = (size: EditorFontSize) => {
        wrapEditorSelection(`<span style="font-size:${size}">`, '</span>');
    };

    /** Word's grow/shrink: one step along the size ladder from whatever the caret already sits in. */
    const stepEditorFontSize = (direction: 1 | -1) => {
        applyFontSize(stepFontSize(formatState.fontSize, direction));
    };

    const applyFontFamily = (key: EditorFontFamilyKey) => {
        const css = fontFamilyStyleValue(key);
        // The default entry writes `inherit` rather than nothing, so choosing it actually clears a
        // family the user set earlier instead of leaving the old span in place.
        wrapEditorSelection(`<span style="font-family:${css ?? 'inherit'}">`, '</span>');
    };

    const applyLineSpacing = (spacing: EditorLineSpacing) => {
        getActiveEditor()?.applyBlockStyle('lineHeight', lineHeightStyleValue(spacing));
    };

    /**
     * Word's Change Case. The selected text is recased here rather than in the document, so the
     * Turkish dotted/dotless i rules in `changeTextCase` apply — WebKit has no locale-aware
     * transform of its own, and an English mapping turns `İSTANBUL` into a broken `i̇stanbul`.
     */
    const cycleTextCase = () => {
        const selected = formatState.selectionText;
        if (!selected) return;
        const mode = nextCaseMode(caseModeRef.current);
        caseModeRef.current = mode;
        const recased = changeTextCase(selected, mode, locale);
        // The replacement stays selected, so the reading that comes back is this text rather than
        // a collapsed caret. Remembering it is what stops that reading from resetting the cycle.
        caseTextRef.current = recased;
        getActiveEditor()?.replaceSelectionText(recased);
    };

    const openLinkEditor = () => {
        Keyboard.dismiss();
        // The selected text is what the link will be put on, so it is already filled in.
        setLinkDraft({ url: '', label: formatState.selectionText.replace(/\s+/g, ' ').trim() });
        setShowLinkEditor(true);
    };

    const confirmLink = () => {
        const html = linkHtml(linkDraft.url, linkDraft.label);
        if (!html) {
            alert(
                l('Bağlantı eklenemedi', 'Link not added'),
                l('Yalnızca http, https ve mailto adresleri eklenebilir.', 'Only http, https and mailto addresses can be added.'),
            );
            return;
        }
        const selected = formatState.selectionText.replace(/\s+/g, ' ').trim();
        const url = normalizeLinkUrl(linkDraft.url);
        runAfterFormattingDialogClose(() => setShowLinkEditor(false), () => {
            // Text that was selected and left as it was keeps its own formatting inside the link.
            if (url && selected && linkDraft.label.trim() === selected) runEditorCommand('createLink', url);
            else insertEditorHtml(html);
        });
    };

    const openCreateToolbarButton = () => {
        Keyboard.dismiss();
        setEditingToolbarButtonId(null);
        setToolbarButtonDraft({ buttonText: '', prefix: '', suffix: '' });
        setShowCustomToolbarEditor(true);
    };

    const openEditToolbarButton = (button: CustomToolbarButton) => {
        Keyboard.dismiss();
        setEditingToolbarButtonId(button.id);
        setToolbarButtonDraft({ buttonText: button.buttonText, prefix: button.prefix, suffix: button.suffix });
        setShowCustomToolbarEditor(true);
    };

    const saveCustomToolbarButton = () => {
        const cleanPrefix = sanitizeToolbarSnippet(toolbarButtonDraft.prefix);
        const cleanSuffix = sanitizeToolbarSnippet(toolbarButtonDraft.suffix);

        if (!cleanPrefix && !cleanSuffix) {
            alert(
                t('common.error'),
                l(
                    'Seçili metnin önüne veya arkasına eklenecek geçerli bir HTML değeri gir (ör. <span>, <mark>, <b>). Güvenlik nedeniyle komut dosyaları ve form etiketleri eklenemez.',
                    'Enter at least one valid HTML value (e.g. <span>, <mark>, <b>). Script and form elements are blocked for security.',
                ),
            );
            return;
        }

        setCustomToolbarButtons((current) => {
            const fallbackIndex = (editingToolbarButtonId
                ? current.findIndex((button) => button.id === editingToolbarButtonId)
                : current.length) + 1;
            const buttonText = sanitizeButtonText(toolbarButtonDraft.buttonText, String(fallbackIndex));

            const nextButton: CustomToolbarButton = {
                id: editingToolbarButtonId ?? `toolbar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                buttonText,
                prefix: cleanPrefix,
                suffix: cleanSuffix,
            };
            const next = editingToolbarButtonId
                ? current.map((button) => button.id === editingToolbarButtonId ? nextButton : button)
                : [...current, nextButton];
            persistCustomToolbarButtons(next);
            return next;
        });
        setShowCustomToolbarEditor(false);
    };

    // Presets carry their own copy rather than a translation key, so the screen resolves them
    // through the same locale helper as everything else it renders.
    const presetText = (text: LocalizedPresetText) => l(text.tr, text.en);

    const applyToolbarPreset = (preset: CustomToolbarPreset) => {
        setToolbarButtonDraft({
            buttonText: presetText(preset.buttonText),
            prefix: preset.prefix,
            suffix: preset.suffix,
        });
    };

    const requestDeleteCustomToolbarButton = () => {
        if (!editingToolbarButtonId) return;
        confirm(
            l('Araç çubuğu öğesi silinsin mi?', 'Remove Toolbar Item?'),
            l('Bu özel düğme araç çubuğundan kaldırılacak.', 'This custom button will be removed from the toolbar.'),
            () => {
                setCustomToolbarButtons((current) => {
                    const next = current.filter((button) => button.id !== editingToolbarButtonId);
                    persistCustomToolbarButtons(next);
                    return next;
                });
                setShowCustomToolbarEditor(false);
            },
            { destructive: true },
        );
    };

    // The two dialogs hand off to each other (useModalHandoff), so the next opens in the same tap.
    const showToolbarHelp = () => {
        setShowCustomToolbarEditor(false);
        setShowCustomToolbarHelp(true);
    };

    const useToolbarButtonTemplate = (preset?: CustomToolbarPreset) => {
        setShowCustomToolbarHelp(false);
        const target = preset ?? CUSTOM_TOOLBAR_PRESETS[0];
        setEditingToolbarButtonId(null);
        setToolbarButtonDraft({
            buttonText: presetText(target.buttonText),
            prefix: target.prefix,
            suffix: target.suffix,
        });
        setShowCustomToolbarEditor(true);
    };

    const openPreview = () => {
        Keyboard.dismiss();
        setPreviewSide('question');
        // The last words typed are still on their way from the field.
        void flushFieldEdits().then(() => requestAnimationFrame(() => {
            setShowPreview(true);
        }));
    };

    // Cmd/Ctrl+Enter saves from anywhere on the web page; inside a field's frame the field's own
    // script sends the same request (lib/richTextEditorScript.ts).
    const handleSaveRef = useRef<(() => Promise<void>) | null>(null);
    useEffect(() => {
        if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
            if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
            event.preventDefault();
            void handleSaveRef.current?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const handleBack = () => {
        goBackOr(router);
    };
    const requestClearFields = () => {
        setShowOverflowMenu(false);
        confirm(
            l('Alanları temizle', 'Clear Fields'),
            l('Sabitlenenler dahil bütün alanlar temizlensin mi? Bu işlem geri alınamaz.', 'Clear every field, pinned ones included? This cannot be undone.'),
            () => {
                setFieldValues(fieldsToRender.map(() => ''));
                leftTypeFieldsRef.current.clear();
                fieldEditorRefs.current[0]?.focus();
            },
            { destructive: true },
        );
    };

    const runAfterFormattingDialogClose = (close: () => void, action: () => void) => {
        close();
        afterDialogGone(action);
    };

    const openCardTemplates = () => {
        Keyboard.dismiss();
        router.push(`/note-type?id=${cardTypeId}`);
    };

    /**
     * The overflow menu's four rows are app preferences, not part of the note being written, so
     * they are written the moment they are toggled. Persisting them from the save path instead
     * meant hiding the toolbar and then leaving without adding a note silently discarded the
     * choice.
     */
    const updateEditorPreferences = (patch: Partial<typeof editorPreferences>) => {
        setEditorPreferences((current) => {
            const next = { ...current, ...patch };
            saveSettings({
                ...loadSettings(),
                editorFontSize: next.fontSize,
                editorCapitalizeSentences: next.capitalizeSentences,
                editorToolbarVisible: next.toolbarVisible,
                editorToolbarScrollable: next.toolbarScrollable,
            });
            return next;
        });
    };

    /**
     * Trial notes keep the narrow tag-only path. Purchased notes use the normal field save.
     */
    const saveInFlightRef = useRef(false);
    // Fields whose attachment is still being compressed or stored.
    const busyAttachmentsRef = useRef(new Set<number>());

    const handleSaveCatalogTags = async () => {
        if (!routeCardId || saveInFlightRef.current) return;
        saveInFlightRef.current = true;
        dismissEditorKeyboard();
        setShowOverflowMenu(false);
        try {
            await commitCollectionWrite(() => setNoteTagsByCardId(routeCardId, noteTags));
            resetDraftBaseline(currentDraft);
            bumpDataVersion({ keepsStudyQueue: true });
            setLeaveAfterSave(true);
        } catch (e) {
            console.warn('[Editor] catalog tag save failed:', e);
            alert(t('common.error'), userFacingErrorMessage(e, l('Etiketler kaydedilemedi.', 'Could not save the tags.')));
        } finally {
            saveInFlightRef.current = false;
        }
    };

    /**
     * Reset the screen for the next note the way Anki's Add dialog does: the pinned fields keep
     * what they hold, everything else empties, and the deck, note type and tags stay as they were
     * chosen. The baseline moves with them so the cleared screen is not immediately dirty.
     */
    const startNextNote = () => {
        const nextFields = fieldsToRender.map((field, index) => (
            pinnedFields.has(field.ord) ? (fieldValuesRef.current[index] || '') : ''
        ));
        setFieldValues(nextFields);
        leftTypeFieldsRef.current.clear();
        setSavedNoteId(null);
        setActiveFieldIndex(0);
        resetDraftBaseline(draftFromFields(nextFields));
        // The fields are controlled, so their documents are cleared by the render this state
        // change causes; the caret is placed once that has happened.
        requestAnimationFrame(() => fieldEditorRefs.current[0]?.focus());
    };

    const handleSave = async (): Promise<void> => {
        if (saveInFlightRef.current) return;
        if (isContentReadOnly) {
            handleSaveCatalogTags();
            return;
        }
        if (busyAttachmentsRef.current.size > 0) {
            alert(
                l('Ek hazırlanıyor', 'Attachment in progress'),
                l('Eklediğin dosya hâlâ hazırlanıyor. Alana yerleşince yeniden kaydet.',
                    'The file you attached is still being prepared. Save again once it is in the field.'),
            );
            return;
        }
        // The keyboard goes first, so anything it commits as the field lets go is flushed as well;
        // the fields are read only once every edit they made has reached this screen.
        dismissEditorKeyboard();
        setShowOverflowMenu(false);
        saveInFlightRef.current = true;
        try {
            await flushFieldEdits();
        } finally {
            saveInFlightRef.current = false;
        }
        const latestFields = fieldValuesRef.current;
        if (!isEditing && isAddScreenFinished(
            fieldsToRender.map((_, index) => latestFields[index] || ''),
            fieldsToRender.map((field) => pinnedFields.has(field.ord)),
            notesAddedRef.current,
        )) {
            goBackOr(router);
            return;
        }
        const savedDraft = draftFromFields(latestFields);
        const currentFields = selectedNoteType
            ? selectedNoteType.fields.map((_, i) => latestFields[i] || '')
            : [...latestFields];

        const mockNote: Note = {
            id: 0,
            guid: '',
            noteTypeId: cardTypeId,
            mod: 0,
            usn: 0,
            tags: noteTags,
            fields: currentFields,
            sfld: currentFields[selectedNoteType?.sortFieldIdx ?? 0] || currentFields[0] || '',
            csum: 0,
            flags: 0,
        };
        const cardsCount = selectedNoteType ? countCardsForNote(selectedNoteType, mockNote) : 0;
        if (occlusionFields && !parseOcclusionField(currentFields[occlusionFields.occlusion] || '').some((shape) => shape.ordinal > 0)) {
            alert(
                t('common.error'),
                currentFields[occlusionFields.image]
                    ? l('En az bir maske çiz. “Maskeleri düzenle”ye dokun.', 'Draw at least one mask. Tap “Edit Masks”.')
                    : l('Önce örtülecek bir görsel seç.', 'Choose a picture to occlude first.'),
            );
            return;
        }
        if (!isEditing && isFirstFieldEmpty(currentFields[0])) {
            const firstFieldName = localizeFieldName(locale, selectedNoteType?.fields[0]?.name ?? '');
            alert(
                t('common.error'),
                l(`“${firstFieldName}” alanı boş. Not eklemek için bu alanı doldur.`,
                    `The “${firstFieldName}” field is empty. Fill it in to add the note.`),
                () => goToField(0),
            );
            return;
        }
        const choiceProblem = isMultipleChoice ? multipleChoiceProblem(currentFields) : null;
        if (choiceProblem) {
            alert(
                t('common.error'),
                choiceProblem === 'options'
                    ? l('En az iki şık yaz.', 'Write at least two options.')
                    : choiceProblem === 'answer'
                    ? l('Doğru şıkkı A–E arasından seç.', 'Choose the correct option from A–E.')
                    : l('Doğru olarak seçtiğin şık boş. Şıkkı yaz ya da başka bir harf seç.', 'The option you marked as correct is empty. Write it or choose another letter.'),
                () => goToField(multipleChoiceProblemField(currentFields, choiceProblem)),
            );
            return;
        }
        if (cardsCount === 0) {
            alert(
                t('common.error'),
                isCloze
                    ? l('En az bir boşluk ekle. Metni seçip araç çubuğundaki […] düğmesine dokun.', 'Add at least one cloze deletion. Select text, then tap […] in the toolbar.')
                    : l('Girilen alanlar hiç kart oluşturmuyor. Lütfen kart oluşturacak en az bir alan doldur.', 'The entered fields do not generate any cards. Please fill in at least one field that generates a card.'),
            );
            return;
        }
        // A card that sits in a filtered deck (as an imported package can leave it) stays there
        // when only its text is edited; a filtered deck is refused only as a new destination.
        const staysInOwnDeck = isEditing && routeCardId != null && targetDeck != null
            && getAnkiCard(routeCardId)?.deckId === targetDeck.id;
        if (!targetDeck || (targetDeck.isFiltered && !staysInOwnDeck)) {
            alert(t('common.error'), l('Lütfen not için bir deste seç.', 'Please choose a deck for the note.'));
            return;
        }

        saveInFlightRef.current = true;
        try {
            if (selectedNoteType && needsClozeWarning(selectedNoteType, mockNote)) {
                const keep = await confirmAsync(
                    l('Boşluk bulunamadı', 'No Cloze Deletion'),
                    l('Bu notta boşluk yok. Metin ve ilk kartı yine de kaydedilsin mi? Boşluk eklemek için metni seçip […] düğmesine dokun veya {{c1::…}} yaz.',
                        'This note has no cloze deletion. Save its text and first card anyway? To add one, select text and tap […], or type {{c1::…}}.'),
                );
                if (!keep) return;
            }
            if (isEditing && routeCardId) {
                const updated = await commitCollectionWrite(() => {
                    const previousDeckId = getAnkiCard(routeCardId)?.deckId;
                    const result = updateTusCardByCardId(routeCardId, {
                        question: currentFields[0] || '',
                        answer: currentFields[1] || '',
                        tags: noteTags,
                        reverseAnswer: cardTypeId === 7 ? currentFields[2] : undefined,
                        deckId: targetDeck.id,
                        fieldValues: currentFields,
                    });
                    if (result) {
                        for (const sibling of getCardsForNote(result.note.id)) {
                            dbUpsertFtsCard(searchIndexCardFromNote(result.note, sibling.id));
                        }
                        // A deck change is Change Deck: with FSRS on, the moved card's memory state
                        // is recomputed at once from its history with the destination preset.
                        recomputeMemoryAfterDeckMove(loadSettings(), previousDeckId, targetDeck.id);
                    }
                    return result;
                });

                if (!updated) {
                    alert(t('common.error'), l('Kart güncellenemedi.', 'Could not update the card.'));
                    return;
                }

                resetDraftBaseline(savedDraft);
                // An edit that left the cards as they were keeps a study session's order, as
                // Anki's does; a new card or a deck move builds the queue again.
                bumpDataVersion({ keepsStudyQueue: !updated.cardsChanged });
                // The edited card itself is the confirmation, as when Anki's editor closes: the
                // screen goes straight back to it instead of asking for one more tap.
                setLeaveAfterSave(true);
            } else {
                let rollbackNoteTypeMemory: (() => void) | undefined;
                const created = await commitCollectionWrite(() => {
                    const result = createTusCard({
                        question: currentFields[0] || '',
                        answer: currentFields[1] || '',
                        tags: noteTags,
                        deckId: targetDeck.id,
                        noteTypeId: cardTypeId,
                        reverseAnswer: cardTypeId === 7 ? currentFields[2] : undefined,
                        fieldValues: currentFields,
                    });

                    for (const generatedCard of result.cards) {
                        dbUpsertFtsCard(searchIndexCardFromNote(result.note, generatedCard.id));
                    }
                    persistStickyFieldValues();
                    rollbackNoteTypeMemory = rememberEditorNoteType(targetDeck.id, cardTypeId);
                    return result;
                }, (result) => {
                    deleteTusCardByCardId(result.card.id);
                    rollbackNoteTypeMemory?.();
                });
                resetDraftBaseline(savedDraft);
                setSavedNoteId(created.note.id);
                bumpDataVersion();
                const savedMessage = l(
                    `Not kaydedildi; ${created.cards.length} kart oluşturuldu.`,
                    `Note saved; ${created.cards.length} card${created.cards.length === 1 ? '' : 's'} created.`,
                );

                // A Shortcuts/x-callback add has one note to write and a caller waiting for it, so
                // it keeps the single acknowledgement and hands control straight back.
                if (externalSuccessUrl) {
                    alert(t('common.completed'), savedMessage, () => {
                        // The caller has its note: leave, so coming back neither shows the saved
                        // text nor lets ✓ add it a second time.
                        goBackOr(router);
                        void Linking.openURL(externalSuccessUrl).catch(() => undefined);
                    });
                    return;
                }

                // Anki's Add window stays open, clears the fields and says "Added" in passing, so
                // a run of notes is one visit with nothing to dismiss between them. Back leaves,
                // and so does ✓ on the cleared form (isAddScreenFinished).
                notesAddedRef.current += 1;
                startNextNote();
                setAddedNotice({
                    id: notesAddedRef.current,
                    text: l(
                        `Not eklendi · ${created.cards.length} kart`,
                        `Note added · ${created.cards.length} card${created.cards.length === 1 ? '' : 's'}`,
                    ),
                });
            }
        } catch (e) {
            console.warn('[Editor] save failed:', e);
            alert(t('common.error'), userFacingErrorMessage(e, l('Not kaydedilemedi.', 'Could not save the note.')));
        } finally {
            saveInFlightRef.current = false;
        }
    };
    handleSaveRef.current = handleSave;

    /**
     * Anki deletes the note, not the one card that was opened, so the confirmation names the note
     * and counts the siblings that go with it rather than promising to remove a single card.
     */
    const handleDelete = () => {
        if (!routeCardId) return;
        setShowOverflowMenu(false);
        if (isCatalog) {
            alert(l('Korumalı Kart', 'Protected Card'), l('Dahili TUS kartları silinemez.', 'Built-in TUS cards cannot be deleted.'));
            return;
        }

        const card = getAnkiCard(routeCardId);
        const siblingCount = card ? getCardsForNote(card.noteId).length : 1;
        confirm(
            l('Notu sil', 'Delete Note'),
            siblingCount > 1
                ? l(
                    `Bu not ve ondan üretilen ${siblingCount} kart silinsin mi? Silme sonrasında geri alabilirsin.`,
                    `Delete this note and the ${siblingCount} cards it generates? You can undo after deletion.`,
                )
                : l(
                    'Bu not silinsin mi? Silme sonrasında geri alabilirsin.',
                    'Delete this note? You can undo after deletion.',
                ),
            () => {
                try {
                    const deletion = deleteTusCardByCardId(routeCardId);
                    // The note is gone, so the unsaved-changes guard must not stop the screen from
                    // closing over a draft that no longer has anything to be saved into.
                    resetDraftBaseline(draftFromFields(fieldValuesRef.current));
                    bumpDataVersion();
                    void choose(l('Silindi', 'Deleted'), l(`${deletion?.cardCount ?? siblingCount} kart silindi. Geri almak için şimdi Geri al'a dokun; bu pencere kapanınca geri alınamaz.`, `${deletion?.cardCount ?? siblingCount} cards deleted. Tap Undo now to restore them; once this window closes, it cannot be undone.`), l('Geri al', 'Undo'), l('Bitti', 'Done')).then((undo) => {
                        if (!undo) { goBackOr(router); return; }
                        try { deletion?.undo(); bumpDataVersion(); }
                        catch (error) { alert(t('common.error'), userFacingErrorMessage(error, l('Silme geri alınamadı.', 'Could not undo deletion.'))); }
                    });
                } catch (e) {
                    console.warn('[Editor] delete failed:', e);
                    alert(t('common.error'), l('Not silinemedi.', 'Could not delete the note.'));
                }
            },
            { destructive: true },
        );
    };

    const toolsByKey = buildEditorTools(l, {
        runCommand: runEditorCommand,
        wrapSelection: wrapEditorSelection,
        stepFontSize: stepEditorFontSize,
        cycleTextCase,
        openColorPicker: () => setShowColorPicker(true),
        openFontFamilyPicker: () => { Keyboard.dismiss(); setShowFontFamilyPicker(true); },
        openInlineFontSizePicker: () => setShowInlineFontSizePicker(true),
        openLineSpacingPicker: () => { Keyboard.dismiss(); setShowLineSpacingPicker(true); },
        openAttachMenu: () => attachButtonRefs.current[fieldEditorRefs.current[activeFieldIndex] ? activeFieldIndex : 0]?.open(),
        openTablePicker: () => { Keyboard.dismiss(); setShowTablePicker(true); },
        openLinkEditor,
        openCalloutPicker: () => { Keyboard.dismiss(); setShowCalloutPicker(true); },
        openMathPicker: () => setShowMathPicker(true),
        openHtmlSource: () => {
            Keyboard.dismiss();
            // Opened with the last keystroke still on its way, the source would overwrite it on save.
            void flushFieldEdits().then(() => {
                setHtmlEditorValue(fieldValuesRef.current[activeFieldIndex] ?? '');
                setShowHtmlEditor(true);
            });
        },
    });

    return (
        <View style={styles.container}>
            <View style={[{ height: insets.top, backgroundColor: colors.bgCard }, { pointerEvents: 'none' }]} />
            <ScreenHeader
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={handleBack}
                title={isEditing ? t('root.editCard') : l('Not ekle', 'Add note')}
                actions={(
                    <>
                        {(!isContentReadOnly || isDirty) && (
                            <IconButton
                                onPress={handleSave}
                                accessibilityLabel={isContentReadOnly
                                    ? l('Etiketleri kaydet', 'Save tags')
                                    : isEditing ? l('Değişiklikleri kaydet', 'Save changes') : l('Notu kaydet', 'Save note')}
                            >
                                <CheckIcon color={colors.accent} size={24} />
                            </IconButton>
                        )}
                        <IconButton onPress={openPreview} accessibilityLabel={l('Kartı önizle', 'Preview card')}>
                            <EyeIcon color={colors.accent} />
                        </IconButton>
                        <IconButton onPress={() => setShowOverflowMenu(true)} accessibilityLabel={l('Diğer seçenekler', 'More options')}>
                            <MoreIcon color={colors.accent} />
                        </IconButton>
                    </>
                )}
            />
            {/* Hangs under the header over the form, whatever the keyboard covers below. */}
            <View style={{ height: 0, zIndex: 20 }}>
                <TransientNotice message={addedNotice} />
            </View>
            <KeyboardAvoidingView
                style={styles.keyboardArea}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}
            >
            <ScrollView
                {...caretScrollProps}
                style={styles.editorScroll}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            >
                {/*
                  * The note type is fixed once a note exists, as it is in Anki's edit dialog.
                  * The row still answers a press: a tap that does nothing and says nothing
                  * reads as a broken control rather than a locked one.
                  */}
                <EditorTargetRows
                    typeLabel={cardTypeLabel}
                    typeChoice={{
                        multipleChoice: availableNoteTypes.find((noteType) => isMultipleChoiceNoteType(noteType)) ?? null,
                        others: availableNoteTypes.filter((noteType) => !isMultipleChoiceNoteType(noteType)),
                        selectedId: cardTypeId,
                        otherId: otherTypeId,
                        nameOf: (noteType) => localizeNoteTypeName(locale, noteType.name),
                        summaryOf: (noteType) => {
                            const fieldCount = noteType.fields.length;
                            const cardCount = noteType.templates.length;
                            return noteType.kind === 'cloze'
                                ? l(`${fieldCount} alan · boşluk başına 1 kart`, `${fieldCount} fields · 1 card per cloze`)
                                : l(`${fieldCount} alan · ${cardCount} kart`, `${fieldCount} fields · ${cardCount} ${cardCount === 1 ? 'card' : 'cards'}`);
                        },
                        onSelect: handleSelectNoteType,
                        onManage: () => router.push('/note-types'),
                    }}
                    typeLocked={isEditing || isCatalog}
                    onPressType={() => {
                        if (isCatalog) {
                            alert(l('Korumalı Kart', 'Protected Card'), l('Dahili TUS kartlarının not türü değiştirilemez.', 'Note type of built-in TUS cards cannot be changed.'));
                            return;
                        }
                        if (isEditing) {
                            alert(
                                l('Not türü değiştirilemez', 'Note Type Is Fixed'),
                                l(
                                    "Var olan bir notun türü bu ekrandan değiştirilemez. Türü değiştirmek için Kartlarım'da notu seçip Diğer › Not türünü değiştir'i kullan.",
                                    'An existing note keeps its note type on this screen. To change it, select the note in the Card Browser and use More › Change note type.',
                                ),
                            );
                            return;
                        }
                        setShowCardTypePicker(true);
                    }}
                    deckLabel={targetDeck?.name.replaceAll('::', ' › ') ?? '—'}
                    deckLocked={isCatalog}
                    onPressDeck={() => {
                        if (isCatalog) {
                            alert(l('Korumalı Kart', 'Protected Card'), l('Dahili TUS kartları başka bir desteye taşınamaz.', 'Built-in TUS cards cannot be moved to another deck.'));
                            return;
                        }
                        setShowDeckPicker(true);
                    }}
                    l={l}
                />

                {fieldsToRender.map((field, index) => {
                    if (occlusionFields && index === occlusionFields.image) return null;
                    if (occlusionFields && index === occlusionFields.occlusion) {
                        return (
                            <ImageOcclusionFieldPanel
                                key={`${selectedNoteType?.id ?? cardTypeId}-occlusion`}
                                occlusion={fieldValues[occlusionFields.occlusion] || ''}
                                image={fieldValues[occlusionFields.image] || ''}
                                editable={!isContentReadOnly}
                                onChange={(occlusion, image) => setFieldValues((prev) => {
                                    const next = [...prev];
                                    next[occlusionFields.occlusion] = occlusion;
                                    next[occlusionFields.image] = image;
                                    return next;
                                })}
                            />
                        );
                    }
                    if (isMultipleChoice && field.name === MULTIPLE_CHOICE_ANSWER_FIELD) {
                        return (
                            <MultipleChoiceAnswerField
                                key={`${selectedNoteType?.id ?? cardTypeId}-answer`}
                                rowRef={answerRowRef}
                                value={fieldValues[index] || ''}
                                editable={!isContentReadOnly}
                                onChange={(letter) => handleFieldChange(index, letter)}
                                l={l}
                            />
                        );
                    }
                    const localizedName = localizeFieldName(locale, field.name);
                    const isPinned = pinnedFields.has(field.ord);
                    // Anki stores a font, a size and a right-to-left flag on every field; the
                    // rules for an unset or unusable value live in lib/editorFieldStyle.ts.
                    const fieldFontSize = editorFieldFontSize(field.fontSize, editorPreferences.fontSize);
                    const placeholder = isCloze && index === 0
                        ? l('Metni yaz, sonra gizlenecek bölümü seçip […] düğmesine dokun…', 'Enter text, then select the part to hide and tap […]…')
                        : isCloze && index === 1
                        ? l('İsteğe bağlı ek arka metni…', 'Optional extra text for the back…')
                        : editorFieldRole(selectedNoteType, field.name) === 'addReverse'
                        ? l('Ters kart da istiyorsan herhangi bir şey yaz…', 'Type anything to also make the reverse card…')
                        : editorFieldRole(selectedNoteType, field.name) === 'typedAnswer'
                        ? l('Çalışırken yazacağın cevap…', 'The answer you will type when studying…')
                        : isMultipleChoice && index === 0
                        ? l('Soru kökünü yaz…', 'Enter the question…')
                        : isMultipleChoice && (MULTIPLE_CHOICE_LETTERS as readonly string[]).includes(field.name)
                        ? l(`${field.name} şıkkı…`, `Option ${field.name}…`)
                        : l(`${localizedName} yaz…`, `Enter ${localizedName}…`);

                    return (
                        <React.Fragment key={`${selectedNoteType?.id ?? cardTypeId}-field-${field.ord}-${index}`}>
                            <View style={styles.fieldLabelRow}>
                                <Text style={styles.fieldName}>{localizedName}</Text>
                                {!isContentReadOnly && (
                                    <View style={styles.fieldActions}>
                                        <IconButton
                                            onPress={() => togglePinnedField(field.ord)}
                                            disabled={isEditing}
                                            selected={isPinned}
                                            accessibilityLabel={isPinned
                                                ? l(`${localizedName} alanının sabitlemesini kaldır`, `Unpin ${localizedName} field`)
                                                : l(`${localizedName} alanını sabitle`, `Pin ${localizedName} field`)}
                                        >
                                            <PinIcon color={isPinned ? colors.accent : colors.textMuted} />
                                        </IconButton>
                                        <MediaAttachButton
                                            ref={(el) => { attachButtonRefs.current[index] = el; }}
                                            onBeforeOpen={dismissEditorKeyboard}
                                            // The attachment goes in at the caret with the keyboard left down.
                                            onInsert={(snippet) => fieldEditorRefs.current[index]?.insertHtml(snippet, { focus: false })}
                                            onBusyChange={(busy) => {
                                                if (busy) busyAttachmentsRef.current.add(index);
                                                else busyAttachmentsRef.current.delete(index);
                                            }}
                                        />
                                    </View>
                                )}
                            </View>
                            <RichTextEditor
                                ref={(el) => {
                                    fieldEditorRefs.current[index] = el;
                                }}
                                // A keyboard on the web types straight into a new note, as Add does
                                // in Anki; on the iPhone the software keyboard waits for a tap.
                                autoFocus={Platform.OS === 'web' && !isEditing && index === 0}
                                value={fieldValues[index] || ''}
                                editable={!isContentReadOnly}
                                onChange={(val) => handleFieldChange(index, val)}
                                onFocus={() => {
                                    if (isContentReadOnly) return;
                                    setActiveFieldIndex(index);
                                    // The toolbar now belongs to this field, so it is blanked until this field's
                                    // own document answers instead of showing the previous field's state.
                                    setFormatState(EMPTY_EDITOR_FORMAT_STATE);
                                    fieldEditorRefs.current[index]?.requestFormatState();
                                }}
                                onFormatStateChange={(state) => {
                                    if (activeFieldIndex !== index) return;
                                    // A new selection starts Word's case cycle over at Sentence case;
                                    // the echo of the run this cycle just wrote does not.
                                    if (state.selectionText !== caseTextRef.current) caseModeRef.current = null;
                                    setFormatState(state);
                                }}
                                onCaretMove={() => handleCaretMove(fieldEditorRefs.current[index])}
                                onShortcut={(shortcut) => {
                                    if (activeFieldIndex !== index) return;
                                    if (shortcut === 'growFont') stepEditorFontSize(1);
                                    else if (shortcut === 'shrinkFont') stepEditorFontSize(-1);
                                    else if (shortcut === 'changeCase') cycleTextCase();
                                    else if (shortcut === 'save') void handleSave();
                                }}
                                onPicturePress={(picture) => {
                                    dismissEditorKeyboard();
                                    tappedPictureFieldRef.current = index;
                                    setTappedPicture(picture);
                                }}
                                pictureOptionsLabel={l('Görsel seçenekleri', 'Picture options')}
                                onPictureFailed={reportPictureFailure}
                                placeholder={placeholder}
                                colors={colors}
                                fontSize={fieldFontSize}
                                fontFamily={field.font}
                                rtl={field.rtl}
                                capitalizeSentences={editorPreferences.capitalizeSentences}
                                pasteClipboardImagesAsPng={editorPreferences.pasteClipboardImagesAsPng}
                                scrollMode="contained"
                                maxHeight={320}
                                mountDelayMs={index === 0 ? 0 : Math.min(index * 120, 360)}
                            />
                            {index === 0 && duplicateNote && (
                                <View
                                    style={styles.duplicateWarning}
                                    accessibilityRole="alert"
                                    accessibilityLabel={l(
                                        `Yinelenen not uyarısı: ${duplicateNote.firstField}`,
                                        `Duplicate note warning: ${duplicateNote.firstField}`,
                                    )}
                                >
                                    <Notice tone="warning" title={l('Yinelenen ilk alan bulundu', 'Duplicate first field found')}>
                                        {duplicateDeckName
                                            ? l(
                                                `"${duplicateDeckName}" destesinde aynı ilk alana sahip bir not var. Kaydedebilirsin ancak kartlar yinelenmiş olabilir.`,
                                                `A note with the same first field exists in "${duplicateDeckName}". You can still save, but cards may be duplicated.`,
                                            )
                                            : l(
                                                'Koleksiyonda aynı ilk alana sahip bir not var. Kaydedebilirsin ancak kartlar yinelenmiş olabilir.',
                                                'A note with the same first field exists in the collection. You can still save, but cards may be duplicated.',
                                            )}
                                    </Notice>
                                </View>
                            )}
                        </React.Fragment>
                    );
                })}

                <EditorSummaryRows
                    tags={noteTags}
                    cards={selectedNoteType?.templates.map((template) => localizeCardTemplateName(locale, template.name)) ?? []}
                    onPressTags={() => {
                        Keyboard.dismiss();
                        setShowTagPicker(true);
                    }}
                    onPressCards={openCardTemplates}
                    l={l}
                />
                <Pressable
                    style={styles.scrollBottomDismissArea}
                    onPress={dismissEditorKeyboard}
                    accessible={false}
                    // Only a place to tap; react-native-web would otherwise make it a Tab stop.
                    tabIndex={-1}
                />
            </ScrollView>

            {isMultipleChoice && !isContentReadOnly && (
                <PastedQuestionBar fields={fieldValues} onChange={setFieldValues} l={l} />
            )}

            {!isContentReadOnly && editorPreferences.toolbarVisible && (
                <EditorFormattingToolbar
                    toolbarTab={toolbarTab}
                    onSelectTab={setToolbarTab}
                    tools={toolsByKey}
                    formatState={formatState}
                    isCloze={isCloze}
                    onCloze={(same) => {
                        // The toolbar only offers this button on a cloze note, so the type is known here.
                        // As in Anki, the cloze goes into the field being edited and is numbered over
                        // every field of the note; a long press reuses the highest number (EDT-3).
                        if (!selectedNoteType) return;
                        const targetIndex = fieldEditorRefs.current[activeFieldIndex] ? activeFieldIndex : clozeFieldIndex(selectedNoteType);
                        const targetEditor = fieldEditorRefs.current[targetIndex] ?? getActiveEditor();
                        void flushFieldEdits().then(() => {
                            targetEditor?.runCommand('cloze', String(nextClozeNumber(fieldValuesRef.current, same)));
                        });
                    }}
                    customButtons={customToolbarButtons}
                    onCustomButtonPress={(button) => wrapEditorSelection(button.prefix, button.suffix)}
                    onCustomButtonLongPress={openEditToolbarButton}
                    onCreateCustomButton={openCreateToolbarButton}
                    onDismissKeyboard={dismissEditorKeyboard}
                    onNextField={goToNextField}
                    scrollable={editorPreferences.toolbarScrollable}
                    scrollRef={toolbarScrollRef}
                    screenWidth={screenWidth}
                    colors={colors}
                    styles={styles}
                    l={l}
                />
            )}

            {!isContentReadOnly && !editorPreferences.toolbarVisible && (
                <StandaloneKeyboardDoneBar
                    onPress={dismissEditorKeyboard}
                    onNext={goToNextField}
                    colors={colors}
                    styles={styles}
                    l={l}
                />
            )}
            </KeyboardAvoidingView>
            <View style={[{ height: insets.bottom, backgroundColor: colors.bgCard }, { pointerEvents: 'none' }]} />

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
        </View>
    );
}

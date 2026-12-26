import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import type { EditorToolbarTabId } from '../../lib/editorToolbar';
import { loadSettings, saveSettings } from '../../lib/storage';
import type { TransientNoticeMessage } from '../TransientNotice';

export type EditorView = ReturnType<typeof useEditorView>;

/** Which menu, picker or dialog is open over the note, and how the learner likes the editor set up. */
export function useEditorView() {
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
    /** The passing notice under the header: a note was added, or an unfinished one came back. */
    const [addedNotice, setAddedNotice] = useState<TransientNoticeMessage | null>(null);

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

    return {
        showDeckPicker, setShowDeckPicker, showPreview, setShowPreview, previewSide, setPreviewSide,
        showTagPicker, setShowTagPicker, showCardTypePicker, setShowCardTypePicker,
        showOverflowMenu, setShowOverflowMenu, showFontSizePicker, setShowFontSizePicker,
        showInlineFontSizePicker, setShowInlineFontSizePicker, showFontFamilyPicker, setShowFontFamilyPicker,
        showLineSpacingPicker, setShowLineSpacingPicker, showMathPicker, setShowMathPicker,
        toolbarTab, setToolbarTab, showTablePicker, setShowTablePicker, showCalloutPicker, setShowCalloutPicker,
        showLinkEditor, setShowLinkEditor, linkDraft, setLinkDraft, showColorPicker, setShowColorPicker,
        showHtmlEditor, setShowHtmlEditor, htmlEditorValue, setHtmlEditorValue,
        showCustomToolbarEditor, setShowCustomToolbarEditor, showCustomToolbarHelp, setShowCustomToolbarHelp,
        editorPreferences, updateEditorPreferences, addedNotice, setAddedNotice,
    };
}

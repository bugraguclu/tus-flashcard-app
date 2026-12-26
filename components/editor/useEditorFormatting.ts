import { useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { alert } from '../../lib/confirm';
import { EMPTY_EDITOR_FORMAT_STATE, type EditorFormatState } from '../../lib/editorFormatState';
import {
    changeTextCase,
    fontFamilyStyleValue,
    lineHeightStyleValue,
    linkHtml,
    nextCaseMode,
    normalizeLinkUrl,
    stepFontSize,
    type EditorCaseMode,
    type EditorFontFamilyKey,
    type EditorFontSize,
    type EditorLineSpacing,
} from '../../lib/editorToolbar';
import type { SupportedLocale } from '../../lib/i18n';
import { clozeFieldIndex, nextClozeNumber } from '../../lib/templates';
import type { RichTextCommand } from '../RichTextEditor';
import { afterDialogGone } from './afterDialogGone';
import { buildEditorTools } from './editorTools';
import type { EditorI18n } from './types';
import type { EditorFields } from './useEditorFields';
import type { EditorNote } from './useEditorNote';
import type { EditorView } from './useEditorView';

export type EditorFormatting = ReturnType<typeof useEditorFormatting>;

interface EditorFormattingInput {
    note: EditorNote;
    fields: EditorFields;
    view: EditorView;
    locale: SupportedLocale;
    l: EditorI18n['l'];
}

/** What the toolbar and its dialogs do to the text of the field being edited. */
export function useEditorFormatting({ note, fields, view, locale, l }: EditorFormattingInput) {
    const { selectedNoteType, fieldValuesRef } = note;
    const { activeFieldIndex, fieldEditorRefs, attachButtonRefs, getActiveEditor, flushFieldEdits } = fields;
    const {
        linkDraft, setLinkDraft, setShowLinkEditor, setShowColorPicker, setShowFontFamilyPicker,
        setShowInlineFontSizePicker, setShowLineSpacingPicker, setShowTablePicker, setShowCalloutPicker,
        setShowMathPicker, setHtmlEditorValue, setShowHtmlEditor,
    } = view;

    // Word's Shift+F3 walks Sentence → lower → UPPER, and the ribbon's Aa button walks the same
    // cycle. The mode is remembered per run of presses so the third press returns to the start
    // rather than sticking on UPPERCASE.
    const caseModeRef = useRef<EditorCaseMode | null>(null);
    /** The text the last Change Case press wrote, so its own echo does not restart the cycle. */
    const caseTextRef = useRef<string>('');
    const [formatState, setFormatState] = useState<EditorFormatState>(EMPTY_EDITOR_FORMAT_STATE);

    const wrapEditorSelection = (prefix: string, suffix: string) => {
        getActiveEditor()?.wrapSelection(prefix, suffix);
    };

    const runEditorCommand = (command: RichTextCommand, value?: string) => {
        getActiveEditor()?.runCommand(command, value);
    };

    const insertEditorHtml = (html: string, options?: { block?: boolean }) => {
        getActiveEditor()?.insertHtml(html, options);
    };

    const runAfterFormattingDialogClose = (close: () => void, action: () => void) => {
        close();
        afterDialogGone(action);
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

    const insertCloze = (same?: boolean) => {
        // The toolbar only offers this button on a cloze note, so the type is known here.
        // As in Anki, the cloze goes into the field being edited and is numbered over
        // every field of the note; a long press reuses the highest number (EDT-3).
        if (!selectedNoteType) return;
        const targetIndex = fieldEditorRefs.current[activeFieldIndex] ? activeFieldIndex : clozeFieldIndex(selectedNoteType);
        const targetEditor = fieldEditorRefs.current[targetIndex] ?? getActiveEditor();
        void flushFieldEdits().then(() => {
            targetEditor?.runCommand('cloze', String(nextClozeNumber(fieldValuesRef.current, same)));
        });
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

    return {
        formatState, setFormatState, caseModeRef, caseTextRef, wrapEditorSelection, runEditorCommand,
        insertEditorHtml, runAfterFormattingDialogClose, applyFontSize, stepEditorFontSize, applyFontFamily,
        applyLineSpacing, cycleTextCase, confirmLink, insertCloze, toolsByKey,
    };
}

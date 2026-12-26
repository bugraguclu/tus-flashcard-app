import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, type ScrollView, type View } from 'react-native';
import { alert, confirm } from '../../lib/confirm';
import { loadNoteTypeStickyFields, saveNoteTypeStickyFields } from '../../lib/editorStickyFields';
import { BUILTIN_NOTE_TYPES } from '../../lib/models';
import { getNoteType, saveNoteType } from '../../lib/noteManager';
import { setFieldSticky } from '../../lib/noteTypeEditor';
import type { MediaAttachButtonHandle } from '../MediaAttachButton';
import type { FieldPicture, RichTextEditorHandle } from '../RichTextEditor';
import { afterDialogGone } from './afterDialogGone';
import type { EditorI18n } from './types';
import { useCaretReveal } from './useCaretReveal';
import type { EditorNote } from './useEditorNote';
import type { EditorView } from './useEditorView';

export type EditorFields = ReturnType<typeof useEditorFields>;

interface EditorFieldsInput {
    note: EditorNote;
    view: EditorView;
    routeCardId: number | null;
    l: EditorI18n['l'];
}

/**
 * The field documents of the form: which one is typed in, reading their latest edits, and what the
 * form does to all of them at once (another note type, pins, clearing).
 */
export function useEditorFields({ note, view, routeCardId, l }: EditorFieldsInput) {
    const {
        cardTypeId, setCardTypeId, selectedNoteType, fieldsToRender, fieldValuesRef, setFieldValues,
        pinnedFields, setPinnedFields, isEditing,
    } = note;
    const { toolbarTab, setShowCardTypePicker, setShowOverflowMenu } = view;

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

    // Fields whose attachment is still being compressed or stored.
    const busyAttachmentsRef = useRef(new Set<number>());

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
            { destructive: true, confirmLabel: l('Temizle', 'Clear') },
        );
    };

    return {
        activeFieldIndex, setActiveFieldIndex, fieldEditorRefs, attachButtonRefs, tappedPicture, setTappedPicture,
        tappedPictureFieldRef, toolbarScrollRef, caretScrollProps, handleCaretMove, answerRowRef, busyAttachmentsRef,
        leftTypeFieldsRef, handleSelectNoteType, getActiveEditor, flushFieldEdits, persistStickyFieldValues,
        togglePinnedField, dismissEditorKeyboard, goToField, goToNextField, reportPictureFailure,
        requestClearFields,
    };
}

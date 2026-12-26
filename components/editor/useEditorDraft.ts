import type { ImperativeRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard';
import { goBackOr } from '../../lib/backNavigation';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { alert } from '../../lib/confirm';
import { getDeck, getDeckByName } from '../../lib/deckManager';
import { editorDraftKey, hasEditorDraftChanged, type EditorDraftState } from '../../lib/editorDraft';
import { cardSlot, fitDraftFields, NEW_NOTE_SLOT } from '../../lib/editorDraftRecovery';
import { editorFieldKeys, remapFieldPositions, remapFieldValues, sameFieldLayout } from '../../lib/editorFieldLayout';
import { BUILTIN_NOTE_TYPES } from '../../lib/models';
import { getAnkiCard, getNote, getNoteType } from '../../lib/noteManager';
import { loadSettings } from '../../lib/storage';
import { registerTakeoverDraft, takeTakeoverDraft, type TakeoverDraft } from '../../lib/webTakeoverDraft';
import { currentDeckForNewNote } from './editorScreen';
import type { EditorI18n } from './types';
import { useDraftRecovery } from './useDraftRecovery';
import type { EditorFields } from './useEditorFields';
import type { EditorNote } from './useEditorNote';
import type { EditorRoute } from './useEditorRoute';
import type { EditorView } from './useEditorView';

export type EditorDraft = ReturnType<typeof useEditorDraft>;

interface EditorDraftInput {
    route: EditorRoute;
    note: EditorNote;
    fields: EditorFields;
    view: EditorView;
    activeDeckName: string | null;
    router: ImperativeRouter;
    l: EditorI18n['l'];
}

/**
 * Loads the note into the form and knows what of it is unsaved: the baseline a draft is measured
 * against, a draft brought back after a web tab takeover, the question asked before unsaved text
 * is left behind, the copy that outlives an app ended in the background, and leaving once a save has
 * settled. The effects here run in this order on purpose: whatever brings a draft back comes after
 * the one that loads the card, because it is written over it.
 */
export function useEditorDraft({ route, note, fields: { flushFieldEdits }, view: { setAddedNotice }, activeDeckName, router, l }: EditorDraftInput) {
    const { params, routeCardId, routeDeckId, routeFieldValues, isCatalog } = route;
    const {
        targetDeckId, setTargetDeckId, cardTypeId, setCardTypeId, selectedNoteType, fieldsToRender,
        fieldValues, fieldValuesRef, setFieldValues, setPinnedFields, noteTags, setNoteTags, isEditing, setIsEditing,
    } = note;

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

    return { resetDraftBaseline, draftFromFields, currentDraft, isDirty, setLeaveAfterSave };
}

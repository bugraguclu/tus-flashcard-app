import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { getAllDecks, getDeck, getDeckByName } from '../../lib/deckManager';
import { getEditorNoteType } from '../../lib/editorNoteTypeMemory';
import { loadNoteTypeStickyFields } from '../../lib/editorStickyFields';
import { imageOcclusionFields } from '../../lib/imageOcclusionNoteType';
import { BUILTIN_NOTE_TYPES, isLegacyTusNoteType, type NoteTypeField } from '../../lib/models';
import { isMultipleChoiceNoteType } from '../../lib/multipleChoiceNoteType';
import { getAllNoteTypes, getNoteType } from '../../lib/noteManager';
import { loadSettings } from '../../lib/storage';
import { resolveSubjectDeckId } from '../../lib/subjects';
import { currentDeckForNewNote } from './editorScreen';
import type { EditorRoute } from './useEditorRoute';

export type EditorNote = ReturnType<typeof useEditorNote>;

interface EditorNoteInput {
    route: EditorRoute;
    activeDeckName: string | null;
    dataVersion: number;
}

/** The note on the form: its type and fields, what is written in them, its deck, tags and pins. */
export function useEditorNote({ route, activeDeckName, dataVersion }: EditorNoteInput) {
    const { params, routeCardId, routeDeckId, routeNoteTypeId, routeFieldValues } = route;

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

    const [noteTags, setNoteTags] = useState<string[]>(() => (
        typeof params.tags === 'string' ? params.tags.split(/\s+/).filter(Boolean) : []
    ));
    const [isEditing, setIsEditing] = useState(Boolean(routeCardId));

    const targetDeck = useMemo(() => {
        if (targetDeckId) return getDeck(targetDeckId);
        return currentDeckForNewNote(activeDeckName) ?? getDeck(1);
    }, [targetDeckId, activeDeckName, dataVersion]);

    const handleFieldChange = (index: number, value: string) => {
        setFieldValues((prev) => {
            const next = [...prev];
            next[index] = value;
            return next;
        });
    };

    return {
        targetDeckId, setTargetDeckId, targetDeck, cardTypeId, setCardTypeId, selectedNoteType, isCloze,
        occlusionFields, availableNoteTypes, isMultipleChoice, otherTypeId, fieldsToRender,
        fieldValues, fieldValuesRef, setFieldValues, handleFieldChange, pinnedFields, setPinnedFields,
        noteTags, setNoteTags, isEditing, setIsEditing,
    };
}

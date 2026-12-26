import type { ImperativeRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import type { useCollectionInvalidation } from '../../contexts/AppContext';
import { goBackOr } from '../../lib/backNavigation';
import { commitCollectionWrite } from '../../lib/collectionWrite';
import { alert, confirmAsync } from '../../lib/confirm';
import { dbUpsertFtsCard } from '../../lib/db';
import { needsClozeWarning } from '../../lib/editorClozeWarning';
import { isAddScreenFinished, isFirstFieldEmpty } from '../../lib/editorDraft';
import { rememberEditorNoteType } from '../../lib/editorNoteTypeMemory';
import { recomputeMemoryAfterDeckMove } from '../../lib/fsrsMaintenance';
import { localizeFieldName, type SupportedLocale } from '../../lib/i18n';
import { parseOcclusionField } from '../../lib/imageOcclusion';
import type { Note } from '../../lib/models';
import { multipleChoiceProblem, multipleChoiceProblemField } from '../../lib/multipleChoiceNoteType';
import {
    createTusCard,
    deleteTusCardByCardId,
    findDuplicateNote,
    getAnkiCard,
    getCardsForNote,
    searchIndexCardFromNote,
    setNoteTagsByCardId,
    updateTusCardByCardId,
} from '../../lib/noteManager';
import { loadSettings } from '../../lib/storage';
import { countCardsForNote } from '../../lib/templates';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import type { EditorI18n } from './types';
import type { EditorDraft } from './useEditorDraft';
import type { EditorFields } from './useEditorFields';
import type { EditorNote } from './useEditorNote';
import type { EditorRoute } from './useEditorRoute';
import type { EditorView } from './useEditorView';

export type EditorSave = ReturnType<typeof useEditorSave>;

interface EditorSaveInput extends EditorI18n {
    route: EditorRoute;
    note: EditorNote;
    fields: EditorFields;
    draft: EditorDraft;
    view: EditorView;
    dataVersion: number;
    bumpDataVersion: ReturnType<typeof useCollectionInvalidation>['invalidateCollection'];
    router: ImperativeRouter;
    locale: SupportedLocale;
}

/**
 * Saves the note: the checks it has to pass, the write, and what the screen does next. Also the
 * warning that another note already has this first field.
 */
export function useEditorSave({
    route, note, fields, draft, view, dataVersion, bumpDataVersion, router, locale, l, t,
}: EditorSaveInput) {
    const { routeCardId, isContentReadOnly, externalSuccessUrl } = route;
    const {
        cardTypeId, selectedNoteType, isCloze, isMultipleChoice, occlusionFields, fieldsToRender,
        fieldValues, fieldValuesRef, setFieldValues, pinnedFields, noteTags, isEditing, targetDeck,
    } = note;
    const {
        setActiveFieldIndex, fieldEditorRefs, busyAttachmentsRef, leftTypeFieldsRef, flushFieldEdits,
        persistStickyFieldValues, dismissEditorKeyboard, goToField,
    } = fields;
    const { resetDraftBaseline, draftFromFields, currentDraft, setLeaveAfterSave } = draft;
    const { setShowOverflowMenu, setAddedNotice } = view;

    // The note this screen has just added, until the fields move on to the next one. The fields
    // still hold its text while the save is acknowledged, and it must not be reported as a
    // duplicate of itself.
    const [savedNoteId, setSavedNoteId] = useState<number | null>(null);
    // Notes added during this visit, and the passing "added" notice for the latest one.
    const notesAddedRef = useRef(0);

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

    /**
     * Trial notes keep the narrow tag-only path. Purchased notes use the normal field save.
     */
    const saveInFlightRef = useRef(false);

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

    return { duplicateNote, duplicateDeckName, handleSave };
}

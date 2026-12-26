import type { ImperativeRouter } from 'expo-router';
import { alert } from '../../lib/confirm';
import { localizeNoteTypeName, type SupportedLocale } from '../../lib/i18n';
import { isMultipleChoiceNoteType } from '../../lib/multipleChoiceNoteType';
import { EditorTargetRows } from './EditorRows';
import type { EditorI18n } from './types';
import type { EditorFields } from './useEditorFields';
import type { EditorNote } from './useEditorNote';
import type { EditorRoute } from './useEditorRoute';
import type { EditorView } from './useEditorView';

interface EditorNoteTargetProps {
    route: EditorRoute;
    note: EditorNote;
    fields: EditorFields;
    view: EditorView;
    router: ImperativeRouter;
    locale: SupportedLocale;
    l: EditorI18n['l'];
}

/**
 * The note's type and deck, above its fields.
 *
 * The note type is fixed once a note exists, as it is in Anki's edit dialog. The row still answers
 * a press: a tap that does nothing and says nothing reads as a broken control rather than a locked
 * one.
 */
export function EditorNoteTarget({ route, note, fields, view, router, locale, l }: EditorNoteTargetProps) {
    const { isCatalog } = route;
    const { selectedNoteType, availableNoteTypes, cardTypeId, otherTypeId, isEditing, targetDeck } = note;
    const { handleSelectNoteType } = fields;
    const { setShowCardTypePicker, setShowDeckPicker } = view;
    const cardTypeLabel = selectedNoteType
        ? localizeNoteTypeName(locale, selectedNoteType.name)
        : l('Bilinmeyen', 'Unknown');

    return (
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
    );
}

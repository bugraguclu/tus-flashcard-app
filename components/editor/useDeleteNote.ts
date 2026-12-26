import type { ImperativeRouter } from 'expo-router';
import type { useCollectionInvalidation } from '../../contexts/AppContext';
import { goBackOr } from '../../lib/backNavigation';
import { alert, choose, confirm } from '../../lib/confirm';
import { deleteTusCardByCardId, getAnkiCard, getCardsForNote } from '../../lib/noteManager';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import type { EditorI18n } from './types';
import type { EditorDraft } from './useEditorDraft';
import type { EditorNote } from './useEditorNote';
import type { EditorRoute } from './useEditorRoute';
import type { EditorView } from './useEditorView';

interface DeleteNoteInput extends EditorI18n {
    route: EditorRoute;
    note: EditorNote;
    draft: EditorDraft;
    view: EditorView;
    bumpDataVersion: ReturnType<typeof useCollectionInvalidation>['invalidateCollection'];
    router: ImperativeRouter;
}

/** The ••• menu's Delete note, with its confirmation and the undo offered right after. */
export function useDeleteNote({ route, note, draft, view, bumpDataVersion, router, l, t }: DeleteNoteInput) {
    const { routeCardId, isCatalog } = route;
    const { fieldValuesRef } = note;
    const { resetDraftBaseline, draftFromFields } = draft;
    const { setShowOverflowMenu } = view;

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
            { destructive: true, confirmLabel: l('Sil', 'Delete') },
        );
    };

    return { handleDelete };
}

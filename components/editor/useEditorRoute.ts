import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { isCatalogCard, isPaidCatalogUnlocked } from '../../lib/catalogProtection';
import { safeExternalCallbackUrl } from '../../lib/externalLinking';
import { parseCardId } from './editorScreen';

export type EditorRoute = ReturnType<typeof useEditorRoute>;

/** What the editor was opened for: a stored card, or a new note with the values a link gave it. */
export function useEditorRoute({ dataVersion }: { dataVersion: number }) {
    const params = useLocalSearchParams();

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

    return {
        params, routeCardId, isCatalog, isContentReadOnly, routeDeckId, routeNoteTypeId, routeFieldValues,
        externalSuccessUrl,
    };
}

import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useI18n } from '../../hooks/useI18n';
import { useThemeColors } from '../../constants/theme';
import { isCatalogDeck } from '../../lib/catalogProtection';
import { alert, confirm } from '../../lib/confirm';
import { createDeck, getAllDecks, moveDeckUnder } from '../../lib/deckManager';
import { getParentDeckName, type Deck } from '../../lib/models';
import { userFacingErrorMessage } from '../../lib/userFacingError';
import DeckPickerModal from '../DeckPickerModal';

export const DECK_MOVEMENT_SETTINGS_ROUTE = '/settings/general?setting=deckMovementEnabled' as const;

/** All list entry points share the same opt-in; repository guards remain authoritative. */
export function useDeckMovement(enabled: boolean, onMoved: (oldName: string, newName: string) => void) {
    const router = useRouter();
    const { l } = useI18n();
    const colors = useThemeColors();
    const [moving, setMoving] = useState<Deck | null>(null);
    const allow = useCallback((deck: Deck) => {
        if (isCatalogDeck(deck)) {
            alert(l('Bu deste taşınamaz', 'This deck cannot be moved'), l('TUS Kartları destelerini taşıyamazsınız.', 'TUS Cards decks cannot be moved.'));
            return false;
        }
        if (!enabled) {
            confirm(l('Destelerini taşıma kapalı', 'Deck moving is off'),
                l('Destelerini taşımak için Ayarlar’dan deste taşımayı açabilirsin.', 'Enable deck moving in Settings to move your decks.'),
                () => router.push(DECK_MOVEMENT_SETTINGS_ROUTE),
                { confirmLabel: l('Ayara git', 'Go to setting') });
            return false;
        }
        if (deck.isFiltered) {
            alert(l('Bu deste taşınamaz', 'This deck cannot be moved'), l('Filtrelenmiş desteler alt deste olarak taşınamaz.', 'Filtered decks cannot be moved into the deck tree.'));
            return false;
        }
        return true;
    }, [enabled, l, router]);
    const open = (deck: Deck) => { if (allow(deck)) setMoving(deck); };
    const decks = moving ? getAllDecks().filter((deck) => !deck.isFiltered && !isCatalogDeck(deck)
        && deck.id !== moving.id && !deck.name.startsWith(`${moving.name}::`)) : [];
    const picker = <DeckPickerModal
        visible={moving !== null} colors={colors} decks={decks}
        selectedDeckName={moving ? getParentDeckName(moving.name) : null}
        title={l('Desteyi taşı', 'Move deck')} allDecksLabel={l('Ana seviye', 'Top level')}
        searchPlaceholder={l('Hedef deste ara', 'Search destination decks')}
        emptySearchLabel={l('Deste bulunamadı', 'No decks found')}
        cancelLabel={l('Vazgeç', 'Cancel')} closeAccessibilityLabel={l('Kapat', 'Close')}
        searchAccessibilityLabel={l('Hedef deste ara', 'Search destination decks')}
        createAccessibilityLabel={l('Hedef deste oluştur', 'Create destination deck')}
        onClose={() => setMoving(null)}
        onCreateDeck={(name) => createDeck(name).name}
        onSelect={(parent) => {
            if (!moving) return;
            const deck = moving;
            setMoving(null);
            if (!allow(deck)) return;
            try {
                const name = moveDeckUnder(deck.id, parent);
                if (name) onMoved(deck.name, name);
            } catch (error) {
                alert(l('Deste taşınamadı', 'Could not move deck'), userFacingErrorMessage(error, l('Lütfen tekrar deneyin.', 'Please try again.')));
            }
        }}
    />;
    return { allow, open, picker };
}

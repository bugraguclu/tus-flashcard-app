/**
 * The top of the Deck Options screen: Save and the preset menu in the header, the deck and preset
 * rows the form edits, and the line that says what the last save did.
 */
import type { RefObject } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { Button, IconButton } from '../ui/Button';
import { Card } from '../ui/Card';
import { MoreIcon } from '../ui/icons';
import { SelectRow } from '../ui/Rows';
import { Type } from '../ui/tokens';
import { createOrSelectDeck, getDeckByName } from '../../lib/deckManager';
import { getDeckDisplayName, type Deck } from '../../lib/models';
import DeckPickerModal from '../DeckPickerModal';
import type { Localize } from './types';

export type DeckOptionsSaveState = 'idle' | 'saving' | 'saved' | 'error';

/** The header's Save button and the ••• preset menu button. */
export function DeckOptionsHeaderActions({
    l, saveState, isDirty, onSave, presetMenuButtonRef, onOpenPresetActions, presetActionsOpen,
}: {
    l: Localize;
    saveState: DeckOptionsSaveState;
    isDirty: boolean;
    onSave: () => void;
    presetMenuButtonRef: RefObject<View | null>;
    onOpenPresetActions: () => void;
    presetActionsOpen: boolean;
}) {
    const colors = useThemeColors();
    const saveDisabled = saveState === 'saving' || !isDirty;
    const saveLabel = saveState === 'saving'
        ? l('Kaydediliyor…', 'Saving…')
        : isDirty
            ? l('Kaydet', 'Save')
            : l('Kaydedildi', 'Saved');

    return (
        <>
            <Button
                label={saveLabel}
                // Accent text, not a filled block in the header; grey once saved.
                variant="plain"
                tone={isDirty ? undefined : 'muted'}
                size="compact"
                onPress={onSave}
                disabled={saveDisabled}
                busy={saveState === 'saving'}
            />
            {/* The menu hangs under this button, so its place on screen is measured. */}
            <View ref={presetMenuButtonRef} collapsable={false}>
                <IconButton
                    onPress={onOpenPresetActions}
                    accessibilityLabel={l('Ayar grubu işlemleri', 'Preset actions')}
                    expanded={presetActionsOpen}
                >
                    <MoreIcon color={colors.accent} />
                </IconButton>
            </View>
        </>
    );
}

/** What the form edits: the deck, and the preset it shares with other decks. */
export function DeckOptionsTargetCard({
    l, deckName, presetName, usedBy, onOpenDeckPicker, onOpenPresetPicker,
}: {
    l: Localize;
    deckName: string;
    presetName: string;
    usedBy: number;
    onOpenDeckPicker: () => void;
    onOpenPresetPicker: () => void;
}) {
    return (
        <Card divided style={styles.fullWidth}>
            <SelectRow
                label={l('Deste', 'Deck')}
                value={getDeckDisplayName(deckName)}
                onPress={() => { Keyboard.dismiss(); onOpenDeckPicker(); }}
                accessibilityLabel={l(`Deste: ${deckName.replaceAll('::', ' › ')}`, `Deck: ${deckName.replaceAll('::', ' › ')}`)}
            />
            <SelectRow
                label={l('Ayar grubu', 'Preset')}
                summary={l(`${usedBy} deste`, `${usedBy} decks`)}
                value={presetName}
                onPress={() => { Keyboard.dismiss(); onOpenPresetPicker(); }}
                accessibilityLabel={l(
                    `Ayar grubu: ${presetName}, ${usedBy} destede kullanılıyor. Değiştirmek için dokunun.`,
                    `Preset: ${presetName}, used by ${usedBy} decks. Tap to change.`,
                )}
            />
        </Card>
    );
}

/**
 * One caption line, kept in the layout while it has nothing to say, so the form under it does
 * not jump as the first change is typed.
 */
export function DeckOptionsSaveStatus({
    l, saveState, isDirty, errorCount, saveMessage,
}: {
    l: Localize;
    saveState: DeckOptionsSaveState;
    isDirty: boolean;
    /** How many fields the validation rejects. */
    errorCount: number;
    saveMessage: string;
}) {
    const colors = useThemeColors();
    const hasValidationErrors = errorCount > 0;
    const currentStatusMessage = hasValidationErrors && isDirty
        ? l(
            `${errorCount} alanı düzeltmeniz gerekiyor.`,
            `${errorCount} fields need attention.`,
        )
        : saveMessage || (isDirty ? l('Kaydedilmemiş değişiklikler var.', 'There are unsaved changes.') : '');
    const statusColor = (hasValidationErrors && isDirty) || saveState === 'error'
        ? colors.danger
        : saveState === 'saved' ? colors.success : colors.warning;

    return (
        <View
            style={[
                styles.fullWidth,
                styles.saveStatus,
                !currentStatusMessage && styles.saveStatusHidden,
                { pointerEvents: currentStatusMessage ? 'auto' : 'none' },
            ]}
            accessibilityLiveRegion="polite"
        >
            <View style={[styles.saveStatusDot, { backgroundColor: statusColor }]} />
            <Text style={[Type.caption, styles.saveStatusText, { color: statusColor }]}>{currentStatusMessage || ' '}</Text>
        </View>
    );
}

/** The deck picker the deck row opens; a deck created in it is picked by the screen afterwards. */
export function DeckOptionsDeckPicker({
    l, cancelLabel, decks, deckName, onClose, onPick, onDeckCreated,
}: {
    l: Localize;
    cancelLabel: string;
    decks: Deck[];
    deckName: string;
    onClose: () => void;
    onPick: (deckId: number) => void;
    /** A deck was created here: the screen re-reads its decks. */
    onDeckCreated: () => void;
}) {
    const colors = useThemeColors();
    return (
        <DeckPickerModal
            visible
            colors={colors}
            decks={decks}
            selectedDeckName={deckName}
            activeDeckName={deckName}
            title={l('Deste seç', 'Choose Deck')}
            allDecksLabel={null}
            searchPlaceholder={l('Desteleri filtrele', 'Filter decks')}
            emptySearchLabel={l('Aramanızla eşleşen deste yok. Kelimelerin başını yazın; örneğin “farm”.', 'No decks match your search. Type the start of a word, for example “anat”.')}
            cancelLabel={cancelLabel}
            closeAccessibilityLabel={l('Deste seçiciyi kapat', 'Close deck picker')}
            searchAccessibilityLabel={l('Deste ara', 'Search decks')}
            createAccessibilityLabel={l('Yeni deste oluştur', 'Create new deck')}
            onClose={onClose}
            onSelect={(pickedName) => {
                if (!pickedName) return;
                const picked = getDeckByName(pickedName);
                if (!picked) return;
                onPick(picked.id);
            }}
            onCreateDeck={(name) => {
                try {
                    const created = createOrSelectDeck(name);
                    onDeckCreated();
                    return created.name;
                } catch (e) {
                    console.warn('[DeckOptions] create deck failed:', e);
                    return null;
                }
            }}
        />
    );
}

const styles = StyleSheet.create({
    fullWidth: { width: '100%' },
    // Pulled into the gap between the two cards, so the empty line leaves no hole.
    saveStatus: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 18, marginVertical: -Spacing.xs, paddingHorizontal: Spacing.xs },
    saveStatusHidden: { opacity: 0 },
    saveStatusDot: { width: 8, height: 8, borderRadius: 4 },
    saveStatusText: { flex: 1 },
});

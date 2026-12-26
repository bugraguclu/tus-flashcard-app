/**
 * The ••• menu's preset actions on the Deck Options screen — Add, Clone, Rename, Restore Defaults
 * and Remove — with the name dialogs they open. Each only changes what the screen shows; Save
 * writes them (`usePresetStaging`). The screen (`app/deck-options.tsx`) owns the form.
 */
import { useState } from 'react';
import { alert, confirm } from '../../lib/confirm';
import { presetWithDefaults } from '../../lib/deckManager';
import { DEFAULT_DECK_CONFIG, getDeckDisplayName, type Deck, type DeckConfig } from '../../lib/models';
import { PresetActionsMenu, RenamePresetModal } from './PresetModals';
import type { usePresetStaging } from './usePresetStaging';
import type { Localize, Translate } from './types';

export interface PresetActionsInput {
    l: Localize;
    deck: Deck | null;
    configId: number;
    setConfigId: (id: number) => void;
    presetStaging: ReturnType<typeof usePresetStaging>;
    presetName: string;
    usedBy: number;
    /** Whether the preset on screen has edits Save has not stored. */
    presetEditsUnsaved: () => boolean;
    /** Show another preset in the form (the screen's `applyPresetSelection`). */
    applyPresetSelection: (nextId: number, preset?: DeckConfig, keepDeckEdits?: boolean) => void;
    /** Fill the form with `defaults`, waiting for Save. */
    showDefaults: (defaults: DeckConfig) => void;
}

export function usePresetActions({
    l, deck, configId, setConfigId, presetStaging, presetName, usedBy, presetEditsUnsaved,
    applyPresetSelection, showDefaults,
}: PresetActionsInput) {
    const [renameOpen, setRenameOpen] = useState(false);
    const [renameText, setRenameText] = useState('');
    // Add and Clone ask for a name first (DST-8); nothing is written until Save (P3).
    const [newPresetOpen, setNewPresetOpen] = useState<'add' | 'clone' | null>(null);
    const [newPresetName, setNewPresetName] = useState('');

    // Anki asks for a name, then shows the new preset straight away; nothing is written until
    // Save, and leaving without saving forgets it (usePresetStaging).
    const createNamedPreset = () => {
        const name = newPresetName.trim();
        if (!name) {
            alert(l('Geçersiz ad', 'Invalid name'), l('Ayar grubu adı boş olamaz.', 'The preset name cannot be empty.'));
            return;
        }
        const mode = newPresetOpen;
        setNewPresetOpen(null);
        if (mode === 'clone') {
            // Clone Preset copies the current preset with the edits on screen, which stay in the form.
            const preset = presetStaging.stageAdd(name, presetStaging.presetFor(configId));
            setConfigId(preset.id);
            return;
        }
        // Add Preset starts from the built-in defaults, not from another preset. The deck's own
        // limits, description and the collection switches are not the preset's, so their edits stay.
        const preset = presetStaging.stageAdd(name, null);
        applyPresetSelection(preset.id, preset, true);
    };

    const handleAddPreset = () => {
        if (!deck) return;
        const ask = () => {
            setNewPresetName(getDeckDisplayName(deck.name));
            setNewPresetOpen('add');
        };
        if (!presetEditsUnsaved()) ask();
        else confirm(
            l('Yeni ayar grubu ekle', 'Add a new preset'),
            l('Bu ayar grubundaki kaydedilmemiş değişiklikler bırakılacak.', 'Unsaved changes to this preset will be discarded.'),
            ask,
            { destructive: true, confirmLabel: l('Değişiklikleri bırak', 'Discard changes') },
        );
    };

    const handleClonePreset = () => {
        if (!deck) return;
        setNewPresetName(l(`${getDeckDisplayName(deck.name)} ayarları`, `${getDeckDisplayName(deck.name)} options`));
        setNewPresetOpen('clone');
    };

    const handleRenamePreset = () => {
        setRenameText(presetName);
        setRenameOpen(true);
    };

    const saveRename = () => {
        const nextName = renameText.trim();
        if (!nextName) {
            alert(l('Geçersiz ad', 'Invalid name'), l('Ayar grubu adı boş olamaz.', 'The preset name cannot be empty.'));
            return;
        }
        // Written with the rest of the screen on Save.
        presetStaging.stageRename(configId, nextName);
        setRenameOpen(false);
    };

    const handleRestoreDefaults = () => {
        confirm(
            l('Varsayılana dön', 'Restore Defaults'),
            l(
                `“${presetName}” ayar grubunun seçenekleri varsayılan değerlere dönecek ve Kaydet’e bastığında bu grubu kullanan ${usedBy} desteye uygulanacak. Ayar grubu adı, deste özel limitleri, yalnızca bugünkü limitler ve deste açıklaması korunur.`,
                `The options in “${presetName}” will return to their defaults and apply to the ${usedBy} decks using this preset when you save. The preset name, deck-specific limits, today-only limits, and deck description are kept.`,
            ),
            () => {
                // Only the form changes, as with Anki's revert buttons; Save writes the preset.
                // Built from the preset as staged, so one added here keeps its own id and name.
                showDefaults(presetWithDefaults(presetStaging.presetFor(configId)));
            },
            { destructive: true, confirmLabel: l('Varsayılana dön', 'Restore Defaults') },
        );
    };

    const handleDeletePreset = () => {
        if (configId === DEFAULT_DECK_CONFIG.id) {
            alert(l('Bilgi', 'Info'), l('Varsayılan ayar grubu silinemez.', 'The default preset cannot be deleted.'));
            return;
        }
        confirm(
            l('Ayar grubunu kaldır', 'Remove Preset'),
            l(
                `“${presetName}” kaydettiğinde kaldırılacak; bu grubu kullanan ${usedBy} deste varsayılan ayar grubuna geçecek.`,
                `“${presetName}” will be removed when you save; ${usedBy} decks using it will move to the default preset.`,
            ),
            () => {
                // As in Anki, removal is part of the unsaved form: leaving without saving keeps it.
                presetStaging.stageRemove(configId);
                applyPresetSelection(DEFAULT_DECK_CONFIG.id);
            },
            { destructive: true, confirmLabel: l('Kaldır', 'Remove') },
        );
    };

    return {
        renameOpen,
        setRenameOpen,
        renameText,
        setRenameText,
        newPresetOpen,
        setNewPresetOpen,
        newPresetName,
        setNewPresetName,
        createNamedPreset,
        handleAddPreset,
        handleClonePreset,
        handleRenamePreset,
        saveRename,
        handleRestoreDefaults,
        handleDeletePreset,
    };
}

/** The ••• menu of preset actions, hung under its button. */
export function PresetMenu({
    actions, l, menuOpen, onCloseMenu, menuAnchor, onSaveToSubdecks,
}: {
    actions: ReturnType<typeof usePresetActions>;
    l: Localize;
    menuOpen: boolean;
    onCloseMenu: () => void;
    menuAnchor: { top: number; right: number } | undefined;
    onSaveToSubdecks: () => void;
}) {
    return (
        <PresetActionsMenu
            visible={menuOpen}
            // Anki's Save menu, in its order (SaveButton.svelte): the Save button beside it
            // saves, and changing the preset has its own row at the top of the screen.
            // Restore Defaults stands in for Anki's per-option revert buttons; Remove is
            // last, where iOS puts a destructive action.
            actions={[
                { label: l('Ayar grubu ekle', 'Add Preset'), action: actions.handleAddPreset },
                { label: l('Ayar grubunu kopyala', 'Clone Preset'), action: actions.handleClonePreset },
                { label: l('Ayar grubunu yeniden adlandır', 'Rename Preset'), action: actions.handleRenamePreset },
                { label: l('Varsayılana dön', 'Restore Defaults'), action: actions.handleRestoreDefaults },
                { label: l('Kaydet ve tüm alt destelere uygula', 'Save to All Subdecks'), action: onSaveToSubdecks },
                { label: l('Ayar grubunu kaldır', 'Remove Preset'), action: actions.handleDeletePreset, destructive: true },
            ]}
            onClose={onCloseMenu}
            anchor={menuAnchor}
            accessibilityLabel={l('Ayar grubu işlemleri', 'Preset actions')}
        />
    );
}

/** The name dialogs the menu's Add, Clone and Rename open. */
export function PresetNameDialogs({ actions, l, t }: {
    actions: ReturnType<typeof usePresetActions>;
    l: Localize;
    t: Translate;
}) {
    return (
        <>
            {actions.newPresetOpen ? (
                <RenamePresetModal
                    title={actions.newPresetOpen === 'clone' ? l('Ayar grubunu kopyala', 'Clone Preset') : l('Ayar grubu ekle', 'Add Preset')}
                    value={actions.newPresetName}
                    onChangeValue={actions.setNewPresetName}
                    onSave={actions.createNamedPreset}
                    onClose={() => actions.setNewPresetOpen(null)}
                    l={l}
                    t={t}
                />
            ) : null}

            {actions.renameOpen ? (
                <RenamePresetModal
                    value={actions.renameText}
                    onChangeValue={actions.setRenameText}
                    onSave={actions.saveRename}
                    onClose={() => actions.setRenameOpen(false)}
                    l={l}
                    t={t}
                />
            ) : null}
        </>
    );
}

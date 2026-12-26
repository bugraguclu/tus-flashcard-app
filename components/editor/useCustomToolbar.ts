import { useState } from 'react';
import { Keyboard } from 'react-native';
import { alert, confirm } from '../../lib/confirm';
import {
    CUSTOM_TOOLBAR_PRESETS,
    loadCustomToolbarButtons,
    persistCustomToolbarButtons,
    sanitizeButtonText,
    sanitizeToolbarSnippet,
    type CustomToolbarButton,
    type CustomToolbarPreset,
    type LocalizedPresetText,
} from '../../lib/customToolbar';
import type { EditorI18n } from './types';
import type { EditorView } from './useEditorView';

export type CustomToolbar = ReturnType<typeof useCustomToolbar>;

/** The learner's own toolbar buttons: writing one, starting from a ready-made one, removing it. */
export function useCustomToolbar({ view, l, t }: EditorI18n & { view: EditorView }) {
    const { setShowCustomToolbarEditor, setShowCustomToolbarHelp } = view;
    const [editingToolbarButtonId, setEditingToolbarButtonId] = useState<string | null>(null);
    const [toolbarButtonDraft, setToolbarButtonDraft] = useState({ buttonText: '', prefix: '', suffix: '' });
    const [customToolbarButtons, setCustomToolbarButtons] = useState<CustomToolbarButton[]>(loadCustomToolbarButtons);

    const openCreateToolbarButton = () => {
        Keyboard.dismiss();
        setEditingToolbarButtonId(null);
        setToolbarButtonDraft({ buttonText: '', prefix: '', suffix: '' });
        setShowCustomToolbarEditor(true);
    };

    const openEditToolbarButton = (button: CustomToolbarButton) => {
        Keyboard.dismiss();
        setEditingToolbarButtonId(button.id);
        setToolbarButtonDraft({ buttonText: button.buttonText, prefix: button.prefix, suffix: button.suffix });
        setShowCustomToolbarEditor(true);
    };

    const saveCustomToolbarButton = () => {
        const cleanPrefix = sanitizeToolbarSnippet(toolbarButtonDraft.prefix);
        const cleanSuffix = sanitizeToolbarSnippet(toolbarButtonDraft.suffix);

        if (!cleanPrefix && !cleanSuffix) {
            alert(
                t('common.error'),
                l(
                    'Seçili metnin önüne veya arkasına eklenecek geçerli bir HTML değeri gir (ör. <span>, <mark>, <b>). Güvenlik nedeniyle komut dosyaları ve form etiketleri eklenemez.',
                    'Enter at least one valid HTML value (e.g. <span>, <mark>, <b>). Script and form elements are blocked for security.',
                ),
            );
            return;
        }

        setCustomToolbarButtons((current) => {
            const fallbackIndex = (editingToolbarButtonId
                ? current.findIndex((button) => button.id === editingToolbarButtonId)
                : current.length) + 1;
            const buttonText = sanitizeButtonText(toolbarButtonDraft.buttonText, String(fallbackIndex));

            const nextButton: CustomToolbarButton = {
                id: editingToolbarButtonId ?? `toolbar-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                buttonText,
                prefix: cleanPrefix,
                suffix: cleanSuffix,
            };
            const next = editingToolbarButtonId
                ? current.map((button) => button.id === editingToolbarButtonId ? nextButton : button)
                : [...current, nextButton];
            persistCustomToolbarButtons(next);
            return next;
        });
        setShowCustomToolbarEditor(false);
    };

    // Presets carry their own copy rather than a translation key, so the screen resolves them
    // through the same locale helper as everything else it renders.
    const presetText = (text: LocalizedPresetText) => l(text.tr, text.en);

    const applyToolbarPreset = (preset: CustomToolbarPreset) => {
        setToolbarButtonDraft({
            buttonText: presetText(preset.buttonText),
            prefix: preset.prefix,
            suffix: preset.suffix,
        });
    };

    const requestDeleteCustomToolbarButton = () => {
        if (!editingToolbarButtonId) return;
        confirm(
            l('Araç çubuğu öğesi silinsin mi?', 'Remove Toolbar Item?'),
            l('Bu özel düğme araç çubuğundan kaldırılacak.', 'This custom button will be removed from the toolbar.'),
            () => {
                setCustomToolbarButtons((current) => {
                    const next = current.filter((button) => button.id !== editingToolbarButtonId);
                    persistCustomToolbarButtons(next);
                    return next;
                });
                setShowCustomToolbarEditor(false);
            },
            { destructive: true, confirmLabel: l('Sil', 'Delete') },
        );
    };

    // The two dialogs hand off to each other (useModalHandoff), so the next opens in the same tap.
    const showToolbarHelp = () => {
        setShowCustomToolbarEditor(false);
        setShowCustomToolbarHelp(true);
    };

    const useToolbarButtonTemplate = (preset?: CustomToolbarPreset) => {
        setShowCustomToolbarHelp(false);
        const target = preset ?? CUSTOM_TOOLBAR_PRESETS[0];
        setEditingToolbarButtonId(null);
        setToolbarButtonDraft({
            buttonText: presetText(target.buttonText),
            prefix: target.prefix,
            suffix: target.suffix,
        });
        setShowCustomToolbarEditor(true);
    };

    return {
        editingToolbarButtonId, toolbarButtonDraft, setToolbarButtonDraft, customToolbarButtons,
        openCreateToolbarButton, openEditToolbarButton, saveCustomToolbarButton, applyToolbarPreset,
        requestDeleteCustomToolbarButton, showToolbarHelp, useToolbarButtonTemplate,
    };
}

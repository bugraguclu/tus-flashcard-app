import React from 'react';
import { View } from 'react-native';
import type { useI18n } from '../../hooks/useI18n';
import { normalizeDeckLeafInput } from '../../lib/deckNavigation';
import { getDeckDisplayName } from '../../lib/models';
import { Text } from '../AppText';
import { SheetNoDrag } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { SectionLabel } from '../ui/Card';
import { AppDialog } from '../ui/Dialog';
import { TextField } from '../ui/Fields';
import { SwitchRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import type { DeckListStyles } from './deckListStyles';
import type { DeckListState } from './useDeckListState';
import type { DeckMenuActions } from './useDeckMenuActions';

interface renderDeckDialogsInput {
    list: DeckListState;
    menuActions: DeckMenuActions;
    styles: DeckListStyles;
    l: (turkish: string, english: string) => string;
    t: ReturnType<typeof useI18n>['t'];
    isCompact: boolean;
}

/**
 * The dialogs a deck's menu opens: rename, new subdeck and description.
 */
export function renderDeckDialogs({ list, menuActions, styles, l, t, isCompact }: renderDeckDialogsInput) {
    const {
        modal, setModal, renameText, setRenameText, newSubdeckName, setNewSubdeckName, descriptionText,
        setDescriptionText, descriptionMarkdown, setDescriptionMarkdown, descriptionDeck,
    } = list;
    const { handleRename, handleCreateSubdeck, handleSaveDescription } = menuActions;

    // The deck's name fields: the label the old floating outline carried now sits above the field.
    const renderNameField = ({ label, fieldProps, accessibilityLabel }: {
        label: string;
        fieldProps: React.ComponentProps<typeof TextField>;
        accessibilityLabel?: string;
    }) => (
        <View style={styles.dialogField} accessibilityLabel={accessibilityLabel}>
            <Text style={styles.dialogFieldLabel}>{label}</Text>
            <TextField autoFocus returnKeyType="done" {...fieldProps} />
        </View>
    );

    const renameDialog = (
        <AppDialog
            scrolls
            visible={modal?.kind === 'rename'}
            onClose={() => setModal(null)}
            title={l('Desteyi yeniden adlandır', 'Rename deck')}
            actions={(
                <>
                    <Button label={t('common.cancel')} variant="plain" onPress={() => setModal(null)} />
                    <Button
                        label={l('Yeniden adlandır', 'Rename')}
                        onPress={handleRename}
                        disabled={!normalizeDeckLeafInput(renameText)}
                    />
                </>
            )}
        >
            {renderNameField({
                label: l('Yeni ad', 'New name'),
                accessibilityLabel: modal?.kind === 'rename'
                    ? l(
                        `${getDeckDisplayName(modal.deck.name)} destesini yeniden adlandır`,
                        `Rename deck ${getDeckDisplayName(modal.deck.name)}`,
                    )
                    : undefined,
                fieldProps: {
                    value: renameText,
                    onChangeText: setRenameText,
                    onSubmitEditing: handleRename,
                    selectTextOnFocus: true,
                    accessibilityLabel: l('Yeni deste adı', 'New deck name'),
                },
            })}
        </AppDialog>
    );

    const createSubdeckDialog = (
        <AppDialog
            scrolls
            visible={modal?.kind === 'create-subdeck'}
            onClose={() => setModal(null)}
            title={l('Alt deste oluştur', 'Create subdeck')}
            actions={(
                <>
                    <Button label={t('common.cancel')} variant="plain" onPress={() => setModal(null)} />
                    <Button
                        label={l('Oluştur', 'Create')}
                        onPress={handleCreateSubdeck}
                        disabled={!normalizeDeckLeafInput(newSubdeckName)}
                    />
                </>
            )}
        >
            {renderNameField({
                label: l('Ad', 'Name'),
                accessibilityLabel: modal?.kind === 'create-subdeck'
                    ? l(
                        `${getDeckDisplayName(modal.deck.name)} için alt deste oluştur`,
                        `Create a subdeck for ${getDeckDisplayName(modal.deck.name)}`,
                    )
                    : undefined,
                fieldProps: {
                    value: newSubdeckName,
                    onChangeText: setNewSubdeckName,
                    onSubmitEditing: handleCreateSubdeck,
                    accessibilityLabel: l('Alt deste adı', 'Subdeck name'),
                },
            })}
        </AppDialog>
    );

    const descriptionFields = (
        <>
            <View style={styles.dialogField}>
                <SectionLabel>{l('Deste açıklaması', 'Deck description')}</SectionLabel>
                {/* In the iPhone sheet a drag in the text moves the caret, not the sheet. */}
                <SheetNoDrag>
                    <TextField
                        style={styles.descriptionInput}
                        value={descriptionText}
                        onChangeText={setDescriptionText}
                        placeholder={l('Deste genel bakışında gösterilecek açıklama…', 'Description shown on the deck overview…')}
                        multiline
                        autoFocus
                        textAlignVertical="top"
                        accessibilityLabel={l('Deste açıklaması', 'Deck description')}
                    />
                </SheetNoDrag>
            </View>
            <SwitchRow
                title={l('Markdown olarak yorumla', 'Interpret as Markdown')}
                summary={l(
                    'Metni Markdown olarak işler: başlıklar, kalın ve italik yazı, listeler ve bağlantılar biçimli görünür.',
                    'Treats the text as Markdown: headings, bold and italic text, lists and links are shown formatted.',
                )}
                value={descriptionMarkdown}
                onValueChange={setDescriptionMarkdown}
                style={styles.inlineRow}
            />
        </>
    );
    const descriptionActions = (
        <>
            <Button label={t('common.cancel')} variant="plain" onPress={() => setModal(null)} />
            <Button label={t('common.save')} onPress={handleSaveDescription} />
        </>
    );
    const descriptionTitle = descriptionDeck ? descriptionDeck.name.replaceAll('::', ' › ') : '';

    // A centred dialog on wide layouts; on iPhone the same fields sit in a bottom sheet.
    const descriptionEditor = !descriptionDeck ? null : isCompact ? (
        <AppSheet
            scrolls
            visible={modal?.kind === 'description'}
            onClose={() => setModal(null)}
            title={descriptionTitle}
            avoidKeyboard
            backdropLabel={l('Açık pencereyi kapat', 'Close open dialog')}
        >
            <View style={styles.sheetForm}>
                {descriptionFields}
                <View style={styles.sheetActions}>{descriptionActions}</View>
            </View>
        </AppSheet>
    ) : (
        <AppDialog
            scrolls
            visible={modal?.kind === 'description'}
            onClose={() => setModal(null)}
            title={descriptionTitle}
            actions={descriptionActions}
        >
            {descriptionFields}
        </AppDialog>
    );

    return {
        renderNameField, renameDialog, createSubdeckDialog, descriptionEditor,
    };
}

export type DeckDialogs = ReturnType<typeof renderDeckDialogs>;

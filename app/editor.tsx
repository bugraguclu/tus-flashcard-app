import { useMemo, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeColors } from '../constants/theme';
import { useCollectionInvalidation, useStudyScope } from '../contexts/AppContext';
import { useCenteredInset } from '../hooks/useCenteredInset';
import { useI18n } from '../hooks/useI18n';
import { goBackOr } from '../lib/backNavigation';
import { isCatalogCard, isCatalogCopyRestricted } from '../lib/catalogProtection';
import { localizeCardTemplateName } from '../lib/i18n';
import { getAnkiCard } from '../lib/noteManager';
import GoldEditorBlocked from '../components/gold/GoldEditorBlocked';
import ScreenHeader from '../components/ScreenHeader';
import TransientNotice from '../components/TransientNotice';
import { IconButton } from '../components/ui/Button';
import { CheckIcon, MoreIcon } from '../components/ui/icons';
import EditorCardMissing from '../components/editor/EditorCardMissing';
import { EditorDialogLayer } from '../components/editor/EditorDialogLayer';
import { EditorFieldList } from '../components/editor/EditorFieldList';
import { EditorFormattingToolbar } from '../components/editor/EditorFormattingToolbar';
import { EyeIcon } from '../components/editor/EditorIcons';
import { EditorNoteTarget } from '../components/editor/EditorNoteTarget';
import { EditorSummaryRows } from '../components/editor/EditorRows';
import { parseCardId, previewBodyHeightFor } from '../components/editor/editorScreen';
import { createEditorStyles, EDITOR_WIDTH } from '../components/editor/editorStyles';
import { StandaloneKeyboardDoneBar } from '../components/editor/KeyboardDoneButton';
import { PastedQuestionBar } from '../components/editor/PastedQuestionBar';
import { useCustomToolbar } from '../components/editor/useCustomToolbar';
import { useDeleteNote } from '../components/editor/useDeleteNote';
import { useEditorDraft } from '../components/editor/useEditorDraft';
import { useEditorFields } from '../components/editor/useEditorFields';
import { useEditorFormatting } from '../components/editor/useEditorFormatting';
import { useEditorNote } from '../components/editor/useEditorNote';
import { useEditorRoute } from '../components/editor/useEditorRoute';
import { useEditorSave } from '../components/editor/useEditorSave';
import { useEditorView } from '../components/editor/useEditorView';
import { KEYBOARD_DISMISS_MODE } from '../lib/keyboardDismiss';

/**
 * A free Gold-week catalog card opens no editor: its fields would show the card's text in a
 * selectable, copyable editor (docs/DENEME_VE_DAVET.md). Every other note opens as before.
 */
export default function EditorRoute() {
    const params = useLocalSearchParams();
    const cardId = parseCardId(params.cardId) ?? parseCardId(params.id);
    // Asked once, on opening: deleting the card from the editor itself leaves on its own.
    const [missing] = useState(() => cardId !== null && !getAnkiCard(cardId));
    if (missing) return <EditorCardMissing />;
    if (cardId !== null && isCatalogCopyRestricted() && isCatalogCard(cardId)) return <GoldEditorBlocked />;
    return <EditorScreen />;
}

function EditorScreen() {
    const { t, l, locale } = useI18n();
    const router = useRouter();
    const { collectionVersion: dataVersion, invalidateCollection: bumpDataVersion } = useCollectionInvalidation();
    const { activeDeckName } = useStudyScope();
    const colors = useThemeColors();
    const { width: screenWidth, height: screenHeight } = useWindowDimensions();
    const editorInset = useCenteredInset(EDITOR_WIDTH);
    const styles = useMemo(() => createEditorStyles(colors, editorInset), [colors, editorInset]);
    const insets = useSafeAreaInsets();
    const previewBodyHeight = previewBodyHeightFor(screenHeight);

    // Keep this order, it is the order the effects run in: the form and its fields first, then the
    // draft, which loads a stored note and puts an unfinished one over it, then what saves it.
    const route = useEditorRoute({ dataVersion });
    const view = useEditorView();
    const note = useEditorNote({ route, activeDeckName, dataVersion });
    const fields = useEditorFields({ note, view, routeCardId: route.routeCardId, l });
    const draft = useEditorDraft({ route, note, fields, view, activeDeckName, router, l });
    const formatting = useEditorFormatting({ note, fields, view, locale, l });
    const customToolbar = useCustomToolbar({ view, l, t });
    const save = useEditorSave({ route, note, fields, draft, view, dataVersion, bumpDataVersion, router, locale, l, t });
    const { handleDelete } = useDeleteNote({ route, note, draft, view, bumpDataVersion, router, l, t });

    const { isContentReadOnly } = route;
    const {
        cardTypeId, selectedNoteType, isCloze, isMultipleChoice, fieldValues, setFieldValues, noteTags, isEditing,
    } = note;
    const { caretScrollProps, dismissEditorKeyboard, flushFieldEdits, goToNextField, toolbarScrollRef } = fields;
    const { isDirty } = draft;
    const { handleSave } = save;
    const {
        toolbarTab, setToolbarTab, editorPreferences, addedNotice, setShowOverflowMenu, setShowTagPicker,
        setShowPreview, setPreviewSide,
    } = view;

    const openPreview = () => {
        Keyboard.dismiss();
        setPreviewSide('question');
        // The last words typed are still on their way from the field.
        void flushFieldEdits().then(() => requestAnimationFrame(() => {
            setShowPreview(true);
        }));
    };

    const handleBack = () => {
        goBackOr(router);
    };

    const openCardTemplates = () => {
        Keyboard.dismiss();
        router.push(`/note-type?id=${cardTypeId}`);
    };

    return (
        <View style={styles.container}>
            <View style={[{ height: insets.top, backgroundColor: colors.bgCard }, { pointerEvents: 'none' }]} />
            <ScreenHeader
                backAccessibilityLabel={l('Geri dön', 'Go back')}
                onBack={handleBack}
                title={isEditing ? t('root.editCard') : l('Not ekle', 'Add note')}
                actions={(
                    <>
                        {(!isContentReadOnly || isDirty) && (
                            <IconButton
                                onPress={handleSave}
                                accessibilityLabel={isContentReadOnly
                                    ? l('Etiketleri kaydet', 'Save tags')
                                    : isEditing ? l('Değişiklikleri kaydet', 'Save changes') : l('Notu kaydet', 'Save note')}
                            >
                                <CheckIcon color={colors.accent} size={24} />
                            </IconButton>
                        )}
                        <IconButton onPress={openPreview} accessibilityLabel={l('Kartı önizle', 'Preview card')}>
                            <EyeIcon color={colors.accent} />
                        </IconButton>
                        <IconButton onPress={() => setShowOverflowMenu(true)} accessibilityLabel={l('Diğer seçenekler', 'More options')}>
                            <MoreIcon color={colors.accent} />
                        </IconButton>
                    </>
                )}
            />
            {/* Hangs under the header over the form, whatever the keyboard covers below. */}
            <View style={{ height: 0, zIndex: 20 }}>
                <TransientNotice message={addedNotice} />
            </View>
            <KeyboardAvoidingView
                style={styles.keyboardArea}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}
            >
            <ScrollView
                {...caretScrollProps}
                style={styles.editorScroll}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode={KEYBOARD_DISMISS_MODE}
            >
                <EditorNoteTarget
                    route={route}
                    note={note}
                    fields={fields}
                    view={view}
                    router={router}
                    locale={locale}
                    l={l}
                />

                <EditorFieldList
                    route={route}
                    note={note}
                    fields={fields}
                    formatting={formatting}
                    save={save}
                    view={view}
                    colors={colors}
                    styles={styles}
                    locale={locale}
                    l={l}
                />

                <EditorSummaryRows
                    tags={noteTags}
                    cards={selectedNoteType?.templates.map((template) => localizeCardTemplateName(locale, template.name)) ?? []}
                    onPressTags={() => {
                        Keyboard.dismiss();
                        setShowTagPicker(true);
                    }}
                    onPressCards={openCardTemplates}
                    l={l}
                />
                <Pressable
                    style={styles.scrollBottomDismissArea}
                    onPress={dismissEditorKeyboard}
                    accessible={false}
                    // Only a place to tap; react-native-web would otherwise make it a Tab stop.
                    tabIndex={-1}
                />
            </ScrollView>

            {isMultipleChoice && !isContentReadOnly && (
                <PastedQuestionBar fields={fieldValues} onChange={setFieldValues} l={l} />
            )}

            {!isContentReadOnly && editorPreferences.toolbarVisible && (
                <EditorFormattingToolbar
                    toolbarTab={toolbarTab}
                    onSelectTab={setToolbarTab}
                    tools={formatting.toolsByKey}
                    formatState={formatting.formatState}
                    isCloze={isCloze}
                    onCloze={formatting.insertCloze}
                    customButtons={customToolbar.customToolbarButtons}
                    onCustomButtonPress={(button) => formatting.wrapEditorSelection(button.prefix, button.suffix)}
                    onCustomButtonLongPress={customToolbar.openEditToolbarButton}
                    onCreateCustomButton={customToolbar.openCreateToolbarButton}
                    onDismissKeyboard={dismissEditorKeyboard}
                    onNextField={goToNextField}
                    scrollable={editorPreferences.toolbarScrollable}
                    scrollRef={toolbarScrollRef}
                    screenWidth={screenWidth}
                    colors={colors}
                    styles={styles}
                    l={l}
                />
            )}

            {!isContentReadOnly && !editorPreferences.toolbarVisible && (
                <StandaloneKeyboardDoneBar
                    onPress={dismissEditorKeyboard}
                    onNext={goToNextField}
                    colors={colors}
                    styles={styles}
                    l={l}
                />
            )}
            </KeyboardAvoidingView>
            <View style={[{ height: insets.bottom, backgroundColor: colors.bgCard }, { pointerEvents: 'none' }]} />

            <EditorDialogLayer
                route={route}
                note={note}
                fields={fields}
                formatting={formatting}
                customToolbar={customToolbar}
                view={view}
                handleDelete={handleDelete}
                previewBodyHeight={previewBodyHeight}
                dataVersion={dataVersion}
                bumpDataVersion={bumpDataVersion}
                router={router}
                colors={colors}
                styles={styles}
                locale={locale}
                l={l}
                t={t}
            />
        </View>
    );
}

import React from 'react';
import { Platform, View } from 'react-native';
import type { ColorScheme } from '../../constants/theme';
import { EMPTY_EDITOR_FORMAT_STATE } from '../../lib/editorFormatState';
import { editorFieldFontSize, editorFieldRole } from '../../lib/editorFieldStyle';
import { localizeFieldName, type SupportedLocale } from '../../lib/i18n';
import { MULTIPLE_CHOICE_ANSWER_FIELD, MULTIPLE_CHOICE_LETTERS } from '../../lib/multipleChoiceNoteType';
import { Text } from '../AppText';
import ImageOcclusionFieldPanel from '../image-occlusion/ImageOcclusionFieldPanel';
import MediaAttachButton from '../MediaAttachButton';
import RichTextEditor from '../RichTextEditor';
import { IconButton } from '../ui/Button';
import { Notice } from '../ui/Feedback';
import { PinIcon } from './EditorIcons';
import type { EditorStyles } from './editorStyles';
import { MultipleChoiceAnswerField } from './MultipleChoiceAnswerField';
import type { EditorI18n } from './types';
import type { EditorFields } from './useEditorFields';
import type { EditorFormatting } from './useEditorFormatting';
import type { EditorNote } from './useEditorNote';
import type { EditorRoute } from './useEditorRoute';
import type { EditorSave } from './useEditorSave';
import type { EditorView } from './useEditorView';

interface EditorFieldListProps {
    route: EditorRoute;
    note: EditorNote;
    fields: EditorFields;
    formatting: EditorFormatting;
    save: EditorSave;
    view: EditorView;
    colors: ColorScheme;
    styles: EditorStyles;
    locale: SupportedLocale;
    l: EditorI18n['l'];
}

/** The note's fields, each under its name with its pin and paper-clip. */
export function EditorFieldList({
    route, note, fields, formatting, save, view, colors, styles, locale, l,
}: EditorFieldListProps) {
    const { isContentReadOnly } = route;
    const {
        cardTypeId, selectedNoteType, isCloze, isMultipleChoice, occlusionFields, fieldsToRender,
        fieldValues, setFieldValues, handleFieldChange, pinnedFields, isEditing,
    } = note;
    const {
        activeFieldIndex, setActiveFieldIndex, fieldEditorRefs, attachButtonRefs, setTappedPicture,
        tappedPictureFieldRef, handleCaretMove, answerRowRef, busyAttachmentsRef, togglePinnedField, dismissEditorKeyboard,
        reportPictureFailure,
    } = fields;
    const { setFormatState, caseModeRef, caseTextRef, stepEditorFontSize, cycleTextCase } = formatting;
    const { duplicateNote, duplicateDeckName, handleSave } = save;
    const { editorPreferences } = view;

    return (
        <>
            {fieldsToRender.map((field, index) => {
                if (occlusionFields && index === occlusionFields.image) return null;
                if (occlusionFields && index === occlusionFields.occlusion) {
                    return (
                        <ImageOcclusionFieldPanel
                            key={`${selectedNoteType?.id ?? cardTypeId}-occlusion`}
                            occlusion={fieldValues[occlusionFields.occlusion] || ''}
                            image={fieldValues[occlusionFields.image] || ''}
                            editable={!isContentReadOnly}
                            onChange={(occlusion, image) => setFieldValues((prev) => {
                                const next = [...prev];
                                next[occlusionFields.occlusion] = occlusion;
                                next[occlusionFields.image] = image;
                                return next;
                            })}
                        />
                    );
                }
                if (isMultipleChoice && field.name === MULTIPLE_CHOICE_ANSWER_FIELD) {
                    return (
                        <MultipleChoiceAnswerField
                            key={`${selectedNoteType?.id ?? cardTypeId}-answer`}
                            rowRef={answerRowRef}
                            value={fieldValues[index] || ''}
                            editable={!isContentReadOnly}
                            onChange={(letter) => handleFieldChange(index, letter)}
                            l={l}
                        />
                    );
                }
                const localizedName = localizeFieldName(locale, field.name);
                const isPinned = pinnedFields.has(field.ord);
                // Anki stores a font, a size and a right-to-left flag on every field; the
                // rules for an unset or unusable value live in lib/editorFieldStyle.ts.
                const fieldFontSize = editorFieldFontSize(field.fontSize, editorPreferences.fontSize);
                const placeholder = isCloze && index === 0
                    ? l('Metni yaz, sonra gizlenecek bölümü seçip […] düğmesine dokun…', 'Enter text, then select the part to hide and tap […]…')
                    : isCloze && index === 1
                    ? l('İsteğe bağlı ek arka metni…', 'Optional extra text for the back…')
                    : editorFieldRole(selectedNoteType, field.name) === 'addReverse'
                    ? l('Ters kart da istiyorsan herhangi bir şey yaz…', 'Type anything to also make the reverse card…')
                    : editorFieldRole(selectedNoteType, field.name) === 'typedAnswer'
                    ? l('Çalışırken yazacağın cevap…', 'The answer you will type when studying…')
                    : isMultipleChoice && index === 0
                    ? l('Soru kökünü yaz…', 'Enter the question…')
                    : isMultipleChoice && (MULTIPLE_CHOICE_LETTERS as readonly string[]).includes(field.name)
                    ? l(`${field.name} şıkkı…`, `Option ${field.name}…`)
                    : l(`${localizedName} yaz…`, `Enter ${localizedName}…`);

                return (
                    <React.Fragment key={`${selectedNoteType?.id ?? cardTypeId}-field-${field.ord}-${index}`}>
                        <View style={styles.fieldLabelRow}>
                            <Text style={styles.fieldName}>{localizedName}</Text>
                            {!isContentReadOnly && (
                                <View style={styles.fieldActions}>
                                    <IconButton
                                        onPress={() => togglePinnedField(field.ord)}
                                        disabled={isEditing}
                                        selected={isPinned}
                                        accessibilityLabel={isPinned
                                            ? l(`${localizedName} alanının sabitlemesini kaldır`, `Unpin ${localizedName} field`)
                                            : l(`${localizedName} alanını sabitle`, `Pin ${localizedName} field`)}
                                    >
                                        <PinIcon color={isPinned ? colors.accent : colors.textMuted} />
                                    </IconButton>
                                    <MediaAttachButton
                                        ref={(el) => { attachButtonRefs.current[index] = el; }}
                                        onBeforeOpen={dismissEditorKeyboard}
                                        // The attachment goes in at the caret with the keyboard left down.
                                        onInsert={(snippet) => fieldEditorRefs.current[index]?.insertHtml(snippet, { focus: false })}
                                        onBusyChange={(busy) => {
                                            if (busy) busyAttachmentsRef.current.add(index);
                                            else busyAttachmentsRef.current.delete(index);
                                        }}
                                    />
                                </View>
                            )}
                        </View>
                        <RichTextEditor
                            ref={(el) => {
                                fieldEditorRefs.current[index] = el;
                            }}
                            // A keyboard on the web types straight into a new note, as Add does
                            // in Anki; on the iPhone the software keyboard waits for a tap.
                            autoFocus={Platform.OS === 'web' && !isEditing && index === 0}
                            value={fieldValues[index] || ''}
                            editable={!isContentReadOnly}
                            onChange={(val) => handleFieldChange(index, val)}
                            onFocus={() => {
                                if (isContentReadOnly) return;
                                setActiveFieldIndex(index);
                                // The toolbar now belongs to this field, so it is blanked until this field's
                                // own document answers instead of showing the previous field's state.
                                setFormatState(EMPTY_EDITOR_FORMAT_STATE);
                                fieldEditorRefs.current[index]?.requestFormatState();
                            }}
                            onFormatStateChange={(state) => {
                                if (activeFieldIndex !== index) return;
                                // A new selection starts Word's case cycle over at Sentence case;
                                // the echo of the run this cycle just wrote does not.
                                if (state.selectionText !== caseTextRef.current) caseModeRef.current = null;
                                setFormatState(state);
                            }}
                            onCaretMove={() => handleCaretMove(fieldEditorRefs.current[index])}
                            onShortcut={(shortcut) => {
                                if (activeFieldIndex !== index) return;
                                if (shortcut === 'growFont') stepEditorFontSize(1);
                                else if (shortcut === 'shrinkFont') stepEditorFontSize(-1);
                                else if (shortcut === 'changeCase') cycleTextCase();
                                else if (shortcut === 'save') void handleSave();
                            }}
                            onPicturePress={(picture) => {
                                dismissEditorKeyboard();
                                tappedPictureFieldRef.current = index;
                                setTappedPicture(picture);
                            }}
                            pictureOptionsLabel={l('Görsel seçenekleri', 'Picture options')}
                            onPictureFailed={reportPictureFailure}
                            placeholder={placeholder}
                            colors={colors}
                            fontSize={fieldFontSize}
                            fontFamily={field.font}
                            rtl={field.rtl}
                            capitalizeSentences={editorPreferences.capitalizeSentences}
                            pasteClipboardImagesAsPng={editorPreferences.pasteClipboardImagesAsPng}
                            scrollMode="contained"
                            maxHeight={320}
                            mountDelayMs={index === 0 ? 0 : Math.min(index * 120, 360)}
                        />
                        {index === 0 && duplicateNote && (
                            <View
                                style={styles.duplicateWarning}
                                accessibilityRole="alert"
                                accessibilityLabel={l(
                                    `Yinelenen not uyarısı: ${duplicateNote.firstField}`,
                                    `Duplicate note warning: ${duplicateNote.firstField}`,
                                )}
                            >
                                <Notice tone="warning" title={l('Yinelenen ilk alan bulundu', 'Duplicate first field found')}>
                                    {duplicateDeckName
                                        ? l(
                                            `"${duplicateDeckName}" destesinde aynı ilk alana sahip bir not var. Kaydedebilirsin ancak kartlar yinelenmiş olabilir.`,
                                            `A note with the same first field exists in "${duplicateDeckName}". You can still save, but cards may be duplicated.`,
                                        )
                                        : l(
                                            'Koleksiyonda aynı ilk alana sahip bir not var. Kaydedebilirsin ancak kartlar yinelenmiş olabilir.',
                                            'A note with the same first field exists in the collection. You can still save, but cards may be duplicated.',
                                        )}
                                </Notice>
                            </View>
                        )}
                    </React.Fragment>
                );
            })}
        </>
    );
}

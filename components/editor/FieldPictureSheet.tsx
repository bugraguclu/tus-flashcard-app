import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { useModalHandoff } from '../../hooks/useModalHandoff';
import { alert } from '../../lib/confirm';
import { FIELD_PICTURE_SIZES, fieldPictureSize, isEditablePicture, type FieldPictureSizeKey } from '../../lib/fieldPicture';
import { mediaDisplayUri } from '../image-occlusion/occlusionMedia';
import PhotoEditorModal, { type EditablePhoto } from '../photo-editor/PhotoEditorModal';
import type { FieldPicture, FieldPictureChange } from '../RichTextEditor';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SegmentedControl } from '../ui/Choice';
import { TrashIcon } from '../ui/icons';
import { MenuItem } from '../ui/Menu';
import { AppSheet } from '../ui/Sheet';
import { Type } from '../ui/tokens';
import { CropIcon } from './AttachmentIcons';

/** Should the sheet's dismissal go unreported, what was chosen in it runs all the same. */
const SHEET_GONE_FALLBACK_MS = 700;

interface FieldPictureSheetProps {
    /** The tapped picture, or null while the sheet is closed. */
    picture: FieldPicture | null;
    onClose: () => void;
    /** Applies one change to that picture; runs after the sheet has gone. */
    onChange: (change: FieldPictureChange) => void;
}

/** What can be done with a picture already in a note field: its size on the card, a crop, removal. */
export function FieldPictureSheet({ picture, onClose, onChange }: FieldPictureSheetProps) {
    const { l, t } = useI18n();
    const colors = useThemeColors();
    const handoff = useModalHandoff(picture !== null);
    const [photoToEdit, setPhotoToEdit] = useState<EditablePhoto | null>(null);
    // The sheet keeps showing the picture it was opened for while it slides away.
    const shownRef = useRef<FieldPicture | null>(null);
    if (picture) shownRef.current = picture;
    const shown = picture ?? shownRef.current;

    const pendingRef = useRef<(() => void) | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const runPending = () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = null;
        const action = pendingRef.current;
        pendingRef.current = null;
        action?.();
    };
    /** The field takes no edit, and iOS no second modal, while the sheet is still up. */
    const closeThen = (action: () => void) => {
        pendingRef.current = action;
        handoff.handOff(onClose);
        timerRef.current = setTimeout(runPending, SHEET_GONE_FALLBACK_MS);
    };

    const editPicture = async (filename: string) => {
        const uri = await mediaDisplayUri(filename);
        if (!uri) {
            alert(t('common.error'), l('Bu görselin dosyası bulunamadı.', 'The file of this picture was not found.'));
            return;
        }
        // The edited copy is stored under a new time stamp, so the old ones come off its name.
        setPhotoToEdit({ uri, name: filename.replace(/^(?:\d{13}_)+/, '') });
    };

    return (
        <>
            <AppSheet
                scrolls
                visible={picture !== null}
                onClose={onClose}
                title={l('Görsel', 'Picture')}
                backdropLabel={l('Görsel seçeneklerini kapat', 'Close picture options')}
                onDismiss={runPending}
                closeAtOnce={handoff.closeAtOnce}
            >
                <View style={styles.size}>
                    <Text style={[Type.label, { color: colors.textSecondary }]}>{l('Karttaki genişliği', 'Width on the card')}</Text>
                    <SegmentedControl<FieldPictureSizeKey | 'other'>
                        fill
                        accessibilityLabel={l('Karttaki genişliği', 'Width on the card')}
                        options={FIELD_PICTURE_SIZES.map((size) => ({ value: size.key, label: l(size.tr, size.en) }))}
                        value={fieldPictureSize(shown?.width ?? '')}
                        onChange={(key) => {
                            const size = FIELD_PICTURE_SIZES.find((entry) => entry.key === key);
                            if (size) closeThen(() => onChange({ action: 'width', value: size.width }));
                        }}
                    />
                </View>
                <Card divided>
                    {shown && isEditablePicture(shown.filename) ? (
                        <MenuItem
                            label={l('Kırp ve düzenle', 'Crop & edit')}
                            icon={<CropIcon color={colors.textMuted} size={22} />}
                            onPress={() => closeThen(() => { void editPicture(shown.filename); })}
                        />
                    ) : null}
                    <MenuItem
                        label={l('Görseli kaldır', 'Remove picture')}
                        icon={<TrashIcon color={colors.danger} size={22} />}
                        destructive
                        onPress={() => closeThen(() => onChange({ action: 'remove' }))}
                    />
                </Card>
                <Button label={t('common.cancel')} variant="plain" onPress={onClose} style={styles.cancel} />
            </AppSheet>
            <PhotoEditorModal
                visible={photoToEdit !== null}
                photo={photoToEdit}
                onClose={() => setPhotoToEdit(null)}
                onSaved={(filename) => onChange({ action: 'replace', value: filename })}
            />
        </>
    );
}

const styles = StyleSheet.create({
    size: { gap: Spacing.xs, marginBottom: Spacing.md },
    cancel: { marginTop: Spacing.sm },
});

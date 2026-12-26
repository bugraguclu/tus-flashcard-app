import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Spacing, FontSize, useThemeColors, type ColorScheme } from '../constants/theme';
import ScreenHeader from '../components/ScreenHeader';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ListRow } from '../components/ui/Rows';
import { PlusIcon } from '../components/ui/icons';
import { useCollectionInvalidation } from '../contexts/AppContext';
import { getAllNoteTypes } from '../lib/noteManager';
import { isLegacyTusNoteType, type NoteType } from '../lib/models';
import { noteCountsByType } from '../lib/noteTypeManage';
import { useI18n } from '../hooks/useI18n';
import { useSystemSheetHasGrabber } from '../hooks/useSheetPresentation';
import { counterFor, localizeNoteTypeName } from '../lib/i18n';
import { goBackOr } from '../lib/backNavigation';
import AddNoteTypeSheet from '../components/note-types/AddNoteTypeSheet';

export default function NoteTypesScreen() {
    const { l, t, locale } = useI18n();
    const n = counterFor(l);
    const router = useRouter();
    const { collectionVersion: dataVersion, invalidateCollection: bumpDataVersion } = useCollectionInvalidation();
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors), [colors]);
    const noteTypes = useMemo(() => getAllNoteTypes().filter((noteType) => !isLegacyTusNoteType(noteType)), [dataVersion]);
    const noteCounts = useMemo(() => noteCountsByType(), [dataVersion]);
    const [adding, setAdding] = useState(false);
    // An iPhone sheet's grabber and a pull-down close it; on an iPad or the web it closes with ×.
    const hasGrabber = useSystemSheetHasGrabber();

    // Anki's Add: the learner picks what to start from and names it first (AddNoteTypeSheet).
    const handleCreated = (noteType: NoteType) => {
        setAdding(false);
        // A note type without notes has no cards, so a study session keeps its queue.
        bumpDataVersion({ keepsStudyQueue: true });
        router.push(`/note-type?id=${noteType.id}`);
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={hasGrabber && styles.headerUnderGrabber}>
                <ScreenHeader
                    leading={hasGrabber ? 'none' : 'close'}
                    title={t('root.noteTypes')}
                    backAccessibilityLabel={t('common.close')}
                    onBack={() => goBackOr(router)}
                />
            </View>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.help}>{l('Not türlerini, alanlarını ve kart şablonlarını düzenle. Yeni not türü hazır bir türle başlar ya da kendi türlerinden birinin kopyasıdır.', 'Edit note types, their fields and card templates. A new note type starts from a stock type or as a copy of one of yours.')}</Text>

                <Card divided>
                    {noteTypes.map((nt) => {
                        const notes = noteCounts.get(nt.id) ?? 0;
                        // A plain string, so the row speaks it after the name.
                        const summary = [
                            l(`${n(notes)} not`, `${n(notes)} ${notes === 1 ? 'note' : 'notes'}`),
                            l(`${nt.fields.length} alan`, `${nt.fields.length} fields`),
                            l(`${nt.templates.length} şablon`, `${nt.templates.length} templates`),
                            nt.kind === 'cloze' ? l('boşluk doldurma', 'cloze') : l('standart', 'standard'),
                        ].join(' · ');
                        return (
                            <ListRow
                                key={nt.id}
                                title={localizeNoteTypeName(locale, nt.name)}
                                summary={summary}
                                onPress={() => router.push(`/note-type?id=${nt.id}`)}
                            />
                        );
                    })}
                </Card>

                <Button
                    variant="plain"
                    icon={<PlusIcon color={colors.accent} size={18} />}
                    label={l('Yeni not türü', 'New Note Type')}
                    accessibilityLabel={l('Yeni not türü ekle', 'Add a note type')}
                    onPress={() => setAdding(true)}
                    style={styles.addButton}
                />
            </ScrollView>
            <AddNoteTypeSheet visible={adding} onClose={() => setAdding(false)} onCreated={handleCreated} />
        </SafeAreaView>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bgPrimary },
    // Clear of the native sheet's grabber.
    headerUnderGrabber: { paddingTop: Spacing.md, backgroundColor: colors.bgCard },
    content: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: Spacing.lg, gap: Spacing.sm },
    help: { fontSize: FontSize.sm, color: colors.textSecondary, marginBottom: Spacing.sm },
    addButton: { marginTop: Spacing.sm, alignSelf: 'flex-start' },
    });
}

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { MAX_STUDY_NOTE_LENGTH, type RunningStopwatch } from '../../lib/stopwatch';
import { SheetNoDrag, SheetScrollView } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { TextField } from '../ui/Fields';
import { SelectRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import { Type } from '../ui/tokens';
import { StudyTypePicker, SubjectGridPicker } from './StudyPickers';
import { studyTypeLabel } from './StudyTypeChips';

/** What can be corrected while the stopwatch runs. */
export type RunningSessionDetails = Pick<RunningStopwatch, 'subject' | 'kind' | 'pass' | 'note'>;

interface RunningSessionSheetProps {
    visible: boolean;
    /** The running session, or null once it is finished. */
    session: RunningSessionDetails | null;
    recentSubjects: string[];
    /** The pass a "N. Tekrar" session of the subject continues, from its latest one. */
    passOf: (subject: string) => number;
    onClose: () => void;
    onSave: (details: RunningSessionDetails) => void;
}

const EMPTY: RunningSessionDetails = { subject: '', kind: 'pass', pass: 1, note: '' };

/**
 * The session the stopwatch is timing, corrected while it runs: its subject and type, for one
 * started on the wrong course, and its note ("Çalışma Notu"). The time measured is untouched.
 */
export default function RunningSessionSheet({ visible, session, recentSubjects, passOf, onClose, onSave }: RunningSessionSheetProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const [draft, setDraft] = useState<RunningSessionDetails>(session ?? EMPTY);
    const [picker, setPicker] = useState<'subject' | 'type' | null>(null);
    // Read when the sheet opens only: the screen under it re-renders as its clock ticks.
    const sessionRef = useRef(session);
    sessionRef.current = session;

    useEffect(() => {
        if (!visible || !sessionRef.current) return;
        const { subject, kind, pass, note } = sessionRef.current;
        setDraft({ subject, kind, pass, note });
        setPicker(null);
    }, [visible]);

    const change = (patch: Partial<RunningSessionDetails>) => setDraft((current) => ({ ...current, ...patch }));
    const typeLabel = studyTypeLabel(l, draft.kind, draft.pass);
    const overlay = picker === 'subject' ? (
        <SubjectGridPicker
            selected={draft.subject}
            recentSubjects={recentSubjects}
            onSelect={(subject) => {
                change({ subject, pass: passOf(subject) });
                setPicker(null);
            }}
            onClose={() => setPicker(null)}
        />
    ) : picker === 'type' ? (
        <StudyTypePicker
            kind={draft.kind}
            pass={draft.pass}
            onSelect={(kind, pass) => {
                change(pass === null ? { kind } : { kind, pass });
                setPicker(null);
            }}
            onClose={() => setPicker(null)}
        />
    ) : null;

    return (
        <AppSheet
            visible={visible}
            onClose={onClose}
            title={l('Çalışan oturum', 'Running session')}
            avoidKeyboard
            overlay={overlay}
            onCloseOverlay={() => setPicker(null)}
        >
            <SheetScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <Card divided>
                    <SelectRow
                        label={l('Ders', 'Subject')}
                        value={draft.subject}
                        onPress={() => setPicker('subject')}
                        expanded={picker === 'subject'}
                        accessibilityLabel={l(`Ders: ${draft.subject}`, `Subject: ${draft.subject}`)}
                        accessibilityHint={l('Ders listesini açar', 'Opens the subject list')}
                    />
                    <SelectRow
                        label={l('Tür', 'Type')}
                        value={typeLabel}
                        onPress={() => setPicker('type')}
                        expanded={picker === 'type'}
                        accessibilityLabel={l(`Tür: ${typeLabel}`, `Type: ${typeLabel}`)}
                        accessibilityHint={l('Tür listesini açar', 'Opens the type list')}
                    />
                </Card>
                <View style={styles.noteSection}>
                    <SheetNoDrag>
                        <TextField
                            label={l('Çalışma notu', 'Study note')}
                            value={draft.note}
                            onChangeText={(note) => change({ note })}
                            placeholder={l('Sayfa 120-140 arasını çalıştım, 30 soru çözdüm.', 'Studied pages 120-140, solved 30 questions.')}
                            maxLength={MAX_STUDY_NOTE_LENGTH}
                            multiline
                            accessibilityLabel={l('Çalışma notu', 'Study note')}
                            accessibilityHint={l(`En fazla ${MAX_STUDY_NOTE_LENGTH} karakter`, `Up to ${MAX_STUDY_NOTE_LENGTH} characters`)}
                        />
                    </SheetNoDrag>
                    <Text style={[Type.caption, styles.count, { color: colors.textMuted }]}>
                        {l(`Kalan: ${MAX_STUDY_NOTE_LENGTH - draft.note.length}`, `${MAX_STUDY_NOTE_LENGTH - draft.note.length} left`)}
                    </Text>
                </View>
                <Text style={[Type.caption, { color: colors.textSecondary }]}>
                    {l('Kronometre çalışmaya devam eder; ölçülen süre değişmez.', 'The stopwatch keeps running; the time measured does not change.')}
                </Text>
                <Button label={l('Kaydet', 'Save')} onPress={() => visible && onSave(draft)} />
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    scroll: { flexShrink: 1 },
    body: { gap: Spacing.md, paddingTop: Spacing.xs, paddingBottom: Spacing.md },
    noteSection: { gap: Spacing.xs },
    count: { alignSelf: 'flex-end', fontVariant: ['tabular-nums'] },
});

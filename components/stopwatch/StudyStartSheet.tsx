import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import type { StudyKind } from '../../lib/stopwatch';
import { DEFAULT_STOPWATCH_PROGRAM, type StopwatchProgram } from '../../lib/stopwatchProgram';
import { SheetScrollView } from '../SwipeDismissSheet';
import StopwatchProgramEditor from './StopwatchProgramEditor';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SelectRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import { PlayIcon } from './StopwatchIcons';
import { StudyTypePicker, SubjectGridPicker } from './StudyPickers';
import { studyTypeLabel } from './StudyTypeChips';

export interface StudyChoice {
    program?: StopwatchProgram;
    subject: string;
    kind: StudyKind;
    pass: number;
}

interface StudyStartSheetProps {
    visible: boolean;
    /** What the sheet offers first: the last subject and type started. */
    initial: StudyChoice;
    initialProgram?: StopwatchProgram;
    recentSubjects: string[];
    /** The pass a new "N. Tekrar" session of the subject continues, from its latest one. */
    passOf: (subject: string) => number;
    onClose: () => void;
    onStart: (choice: StudyChoice) => void | Promise<void>;
}

/**
 * "Çalışmaya Başla": the course ("Ders seç") and the type ("Tür Seç") the stopwatch starts
 * with, chosen with the same pickers as the hand-entry form, then "Başla".
 */
export default function StudyStartSheet({ visible, initial, initialProgram, recentSubjects, passOf, onClose, onStart }: StudyStartSheetProps) {
    const { l } = useI18n();
    const colors = useThemeColors();
    const startingRef = useRef(false);
    const [starting, setStarting] = useState(false);
    const [choice, setChoice] = useState<StudyChoice>(initial);
    const [program, setProgram] = useState(initialProgram ?? DEFAULT_STOPWATCH_PROGRAM);
    const [startMs, setStartMs] = useState(Date.now);
    const [picker, setPicker] = useState<'subject' | 'type' | null>(null);
    // Read when the sheet opens only: the screen under it re-renders as its clock ticks.
    const initialRef = useRef({ initial, initialProgram });
    initialRef.current = { initial, initialProgram };

    useEffect(() => {
        if (!visible) return;
        setChoice(initialRef.current.initial);
        setProgram(initialRef.current.initialProgram ?? DEFAULT_STOPWATCH_PROGRAM);
        setStartMs(Date.now());
        setPicker(null);
    }, [visible]);

    // The block times below start from now, so they move on with the clock while the sheet is open.
    useEffect(() => {
        if (!visible) return undefined;
        const timer = setInterval(() => setStartMs(Date.now()), 15_000);
        return () => clearInterval(timer);
    }, [visible]);

    const chooseSubject = (subject: string) => {
        // A pass continues the subject where its latest pass stopped; another type keeps it too.
        setChoice((current) => ({ ...current, subject, pass: passOf(subject) }));
        // Picking a subject is the grid's whole job, as in the session editor.
        setPicker(null);
    };

    const typeLabel = studyTypeLabel(l, choice.kind, choice.pass);
    const overlay = picker === 'subject' ? (
        <SubjectGridPicker
            selected={choice.subject}
            recentSubjects={recentSubjects}
            onSelect={chooseSubject}
            onClose={() => setPicker(null)}
        />
    ) : picker === 'type' ? (
        <StudyTypePicker
            kind={choice.kind}
            pass={choice.pass}
            onSelect={(kind, pass) => {
                setChoice((current) => ({ ...current, kind, pass: pass ?? current.pass }));
                setPicker(null);
            }}
            onClose={() => setPicker(null)}
        />
    ) : null;

    return (
        <AppSheet
            visible={visible}
            onClose={() => { if (!startingRef.current) onClose(); }}
            swipeEnabled={!starting}
            title={l('Çalışmaya başla', 'Start studying')}
            overlay={overlay}
            onCloseOverlay={() => setPicker(null)}
        >
            <SheetScrollView contentContainerStyle={styles.body} style={{ flexShrink: 1 }}>
                <Card divided>
                    <SelectRow
                        label={l('Ders seç', 'Subject')}
                        value={choice.subject}
                        onPress={() => setPicker('subject')}
                        expanded={picker === 'subject'}
                        accessibilityLabel={l(`Ders: ${choice.subject}`, `Subject: ${choice.subject}`)}
                        accessibilityHint={l('Ders listesini açar', 'Opens the subject list')}
                    />
                    <SelectRow
                        label={l('Tür seç', 'Type')}
                        value={typeLabel}
                        onPress={() => setPicker('type')}
                        expanded={picker === 'type'}
                        accessibilityLabel={l(`Tür: ${typeLabel}`, `Type: ${typeLabel}`)}
                        accessibilityHint={l('Tür listesini açar', 'Opens the type list')}
                    />
                </Card>
                <StopwatchProgramEditor program={program} onChange={setProgram} startMs={startMs} />
                <Button
                    label={l('Başla', 'Start')}
                    icon={<PlayIcon color={colors.onAccent} size={22} />}
                    // A sheet that is already closing has started once; a second tap must not start again.
                    onPress={async () => {
                        if (!visible || startingRef.current) return;
                        startingRef.current = true;
                        setStarting(true);
                        try {
                            await onStart({ ...choice, program });
                        } finally {
                            startingRef.current = false;
                            setStarting(false);
                        }
                    }}
                    disabled={starting}
                    accessibilityLabel={l(`${choice.subject}, ${typeLabel}: kronometreyi başlat`, `Start the stopwatch: ${choice.subject}, ${typeLabel}`)}
                />
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    body: { gap: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.md },
});

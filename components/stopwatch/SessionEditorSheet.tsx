import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { alert } from '../../lib/confirm';
import {
    MAX_BREAK_COUNT,
    MAX_STUDY_NOTE_LENGTH,
    clampBreakCount,
    draftFromManualEntry,
    formatGoalClock,
    formatStudyTotal,
    freeEntrySpan,
    manualSessionProblem,
    overlappingSession,
    type ManualSessionProblem,
    type SessionSpan,
    type StudyKind,
    type StudySessionDraft,
} from '../../lib/stopwatch';
import { fetchStudySessionsBetween, loadRunningStopwatch } from '../../lib/stopwatchStore';
import { formatClockHhMm, type StudySession } from '../../lib/studyCalendar';
import { SheetNoDrag, SheetScrollView } from '../SwipeDismissSheet';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Feedback';
import { TextField } from '../ui/Fields';
import { SelectRow, ValueRow } from '../ui/Rows';
import { AppSheet } from '../ui/Sheet';
import { Stepper } from '../ui/Stepper';
import { Type } from '../ui/tokens';
import type { StudyChoice } from './StudyStartSheet';
import { StudyTypePicker, SubjectGridPicker } from './StudyPickers';
import { studyTypeLabel } from './StudyTypeChips';
import TimePickerPanel from './TimePickerPanel';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Longest total break the form steps to: the longest a session may span. */
const MAX_BREAK_MINUTES = 24 * 60;

export interface SessionEditorInitial {
    /** The stored session being corrected, or null for a new session filled in from `fromStopwatch`. */
    recordId: number | null;
    /**
     * The running stopwatch, which measured under five minutes of study, being corrected into a
     * session: saving replaces the stopwatch, so it is not taken for an overlapping session.
     */
    fromStopwatch?: boolean;
    subject: string;
    kind: StudyKind;
    pass: number;
    startMs: number;
    endMs: number;
    studyMs: number;
    breakMs: number;
    breakCount: number;
    note: string;
}

/** A Kronometre session as the editor opens it, or null for a card session, which is not edited. */
export function editorInitialFor(session: StudySession): (SessionEditorInitial & { recordId: number }) | null {
    if (session.source === 'cards' || session.recordId === null) return null;
    return {
        recordId: session.recordId,
        subject: session.subject,
        kind: session.kind ?? 'pass',
        pass: session.pass ?? 1,
        startMs: session.startMs,
        endMs: session.endMs,
        studyMs: session.studyMs,
        breakMs: session.breakMs,
        breakCount: session.breakCount ?? 0,
        note: session.note,
    };
}

interface SessionEditorSheetProps {
    visible: boolean;
    /** The session being edited, or null to add a new one. */
    initial: SessionEditorInitial | null;
    /** The subject and type a new session starts with. */
    defaultChoice: StudyChoice;
    recentSubjects: string[];
    passOf: (subject: string) => number;
    onClose: () => void;
    onSave: (draft: StudySessionDraft, recordId: number | null) => void | Promise<void>;
}

type Field = 'start' | 'end';

const startOfMinute = (ms: number) => Math.floor(ms / MINUTE_MS) * MINUTE_MS;

/**
 * "Geçmiş Çalışmanı Ekle": a session studied without the stopwatch, entered by hand as
 * TUSBuddy takes it — the course and type, when it started and ended, how many breaks it had and
 * how long they were in all, and a note — or an existing session corrected after the fact. The
 * study time is the span less the breaks. Times the learner does not touch keep their exact
 * stored value, so correcting only a note never rounds a measured session to the minute.
 */
/**
 * The earliest time the wheels offer: 24 hours ago, which is as far back as a new session may
 * start, or, for a session being corrected, the midnight of its own day if that is earlier.
 */
export function wheelStartMs(editedStartMs: number | null, nowMs: number = Date.now()): number {
    const dayAgo = startOfMinute(nowMs) - DAY_MS;
    if (editedStartMs === null) return dayAgo;
    const edited = new Date(editedStartMs);
    return Math.min(dayAgo, new Date(edited.getFullYear(), edited.getMonth(), edited.getDate()).getTime());
}

/** A new entry opens as the last hour no session takes up, the one the stopwatch is timing included. */
export function newEntrySpan(nowMs: number = Date.now()): { startMs: number; endMs: number } {
    let taken: Pick<SessionSpan, 'startMs' | 'endMs'>[] = [];
    try {
        const running = loadRunningStopwatch();
        taken = [
            ...fetchStudySessionsBetween(nowMs - DAY_MS, nowMs),
            ...(running ? [{ startMs: running.startedAtMs, endMs: nowMs }] : []),
        ];
    } catch (error) {
        // The form still opens; saving checks the other sessions again.
        console.warn('[Stopwatch] free time lookup failed:', error);
    }
    return freeEntrySpan(nowMs, taken);
}

export default function SessionEditorSheet({
    visible,
    initial,
    defaultChoice,
    recentSubjects,
    passOf,
    onClose,
    onSave,
}: SessionEditorSheetProps) {
    const { l, locale, localeTag } = useI18n();
    const colors = useThemeColors();
    const savingRef = useRef(false);
    const [saving, setSaving] = useState(false);
    const [subject, setSubject] = useState('');
    const [kind, setKind] = useState<StudyKind>('pass');
    const [pass, setPass] = useState(1);
    const [startMs, setStartMs] = useState(0);
    const [endMs, setEndMs] = useState(0);
    const [breakMs, setBreakMs] = useState(0);
    const [breakCount, setBreakCount] = useState(0);
    const [note, setNote] = useState('');
    const [picker, setPicker] = useState<'subject' | 'type' | null>(null);
    const [openField, setOpenField] = useState<Field | null>(null);
    // Kept from when the sheet opened: the parent clears `initial` as it closes, and the sheet must
    // still read as the session it edited while it slides away.
    const [original, setOriginal] = useState<SessionEditorInitial | null>(null);
    const recordId = original?.recordId ?? null;
    // Read when the sheet opens only: the screen under it re-renders as its clock ticks.
    const openedWith = useRef({ initial, defaultChoice });
    openedWith.current = { initial, defaultChoice };

    useEffect(() => {
        if (!visible) return;
        const { initial: editing, defaultChoice: choice } = openedWith.current;
        setPicker(null);
        setOpenField(null);
        setOriginal(editing);
        if (editing) {
            setSubject(editing.subject);
            setKind(editing.kind);
            setPass(editing.pass);
            setStartMs(editing.startMs);
            setEndMs(editing.endMs);
            setBreakMs(editing.breakMs);
            setBreakCount(editing.breakCount);
            setNote(editing.note);
        } else {
            const span = newEntrySpan();
            setSubject(choice.subject);
            setKind(choice.kind);
            setPass(choice.pass);
            setStartMs(span.startMs);
            setEndMs(span.endMs);
            setBreakMs(0);
            setBreakCount(0);
            setNote('');
        }
    }, [visible]);

    // A session saved before breaks were counted may hold break time with no count; correcting
    // only its note or its subject must not be refused for that.
    const breaksUntouched = original !== null && breakMs === original.breakMs && breakCount === original.breakCount;
    const measuredTimesUnchanged = recordId !== null
        && original !== null && startMs === original.startMs && endMs === original.endMs && breakMs === original.breakMs;
    // The 24-hour limit is for adding a session; a stored one, however old, can be corrected.
    const validationProblem = manualSessionProblem({ startMs, endMs, breakMs, breakCount: breaksUntouched ? undefined : breakCount }, Date.now(), original !== null);
    // A note-only edit preserves older measured recordings even when the clock or entry limits changed.
    const problem: ManualSessionProblem | null = measuredTimesUnchanged
        ? !breaksUntouched && breakMs >= MINUTE_MS && breakCount <= 0 ? 'breakCount' : null
        : validationProblem;
    const problemText = (value: ManualSessionProblem) => {
        switch (value) {
            case 'past': return l('Yalnızca son 24 saat içinde başlayan bir çalışma ekleyebilirsin.', 'A new session must have started within the last 24 hours.');
            case 'order': return l('Çalışma bitişi, başlangıcından sonra olmalı.', 'The session must end after it starts.');
            case 'future': return l('Çalışma gelecekte bitemez.', 'A session cannot end in the future.');
            case 'tooLong': return l('Bir çalışma 24 saatten uzun olamaz.', 'A session cannot be longer than 24 hours.');
            case 'break': return l('Mola süresi, başlangıç ile bitiş arasındaki süreyi aşamaz.', 'The breaks cannot be longer than the session.');
            case 'breakCount': return l('Mola süresi girildiği için mola sayısı sıfırdan büyük olmalıdır.', 'A break time is entered, so the number of breaks must be above zero.');
            default: return original?.fromStopwatch
                ? l('Kronometre beş dakikadan kısa çalışma ölçtü. Bitiş saatini veya toplam molayı düzelt.', 'The stopwatch measured under five minutes of study. Correct the end or the total break.')
                : l('Molalar düşüldükten sonra en az 5 dakika çalışma kalmalı.', 'At least five minutes of study must be left after the breaks.');
        }
    };
    const error = !subject ? l('Bir ders seç.', 'Choose a subject.') : problem ? problemText(problem) : null;

    const dateLabel = (ms: number) => {
        const date = new Date(ms);
        const today = new Date();
        const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
        const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
        const time = date.toLocaleTimeString(localeTag, { hour: '2-digit', minute: '2-digit', hour12: false });
        if (sameDay(date, today)) return l(`Bugün ${time}`, `Today ${time}`);
        if (sameDay(date, yesterday)) return l(`Dün ${time}`, `Yesterday ${time}`);
        return `${date.toLocaleDateString(localeTag, { day: 'numeric', month: 'short' })} ${time}`;
    };

    const changeField = (field: Field, ms: number) => {
        if (field === 'start') setStartMs(startOfMinute(ms));
        else setEndMs(startOfMinute(ms));
    };

    /**
     * Another stored session, or the stopwatch running now, whose time the entry overlaps. A session
     * whose times are left as they were is not checked again, so sessions that overlapped before
     * this check existed can still have their notes corrected.
     */
    const findOverlap = (): (SessionSpan & { subject: string; running: boolean }) | null => {
        const spans: (SessionSpan & { subject: string; running: boolean })[] = fetchStudySessionsBetween(startMs, endMs)
            .map((session) => ({ id: session.id, startMs: session.startMs, endMs: session.endMs, subject: session.subject, running: false }));
        const running = original?.fromStopwatch ? null : loadRunningStopwatch();
        if (running) spans.push({ id: null, startMs: running.startedAtMs, endMs: Date.now(), subject: running.subject, running: true });
        return overlappingSession({ startMs, endMs }, spans, recordId);
    };

    const save = async () => {
        // A sheet that is already closing has saved once; a second tap must not add the session again.
        if (error || !visible || savingRef.current) return;
        const draft = draftFromManualEntry({ subject, kind, pass, startMs, endMs, breakMs, breakCount, note });
        // Untouched times keep the study time as stored, which an older session may hold as less
        // than its span less its breaks; it is never reinterpreted by an edit of its note alone.
        const timesUnchanged = recordId !== null && original !== null
            && startMs === original.startMs && endMs === original.endMs && breakMs === original.breakMs;
        const spanUnchanged = original !== null && startMs === original.startMs && endMs === original.endMs;
        let clash: ReturnType<typeof findOverlap>;
        try {
            clash = spanUnchanged ? null : findOverlap();
        } catch (error) {
            console.warn('[Stopwatch] overlap check failed:', error);
            alert(l('Kaydedilemedi', 'Could not save'), l('Diğer çalışmalar kontrol edilemedi. Lütfen yeniden dene.', 'Other sessions could not be checked. Please try again.'));
            return;
        }
        if (clash) {
            alert(
                l('Çalışmalar çakışıyor', 'Sessions overlap'),
                l(
                    `${recordId === null
                        ? 'Eklemek istediğin çalışmanın zaman aralığı var olan başka bir çalışma ile çakışıyor!'
                        : 'Belirttiğin çalışma aralığı var olan başka bir çalışma ile çakışıyor!'}\n\n${clash.subject}: ${formatClockHhMm(clash.startMs)} – ${clash.running ? 'devam ediyor' : formatClockHhMm(clash.endMs)}`,
                    `This session's time overlaps another session.\n\n${clash.subject}: ${formatClockHhMm(clash.startMs)} – ${clash.running ? 'running now' : formatClockHhMm(clash.endMs)}`,
                ),
            );
            return;
        }
        savingRef.current = true;
        setSaving(true);
        try {
            await onSave(timesUnchanged ? { ...draft, studyMs: original.studyMs } : draft, recordId);
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };

    const breakMinutes = Math.floor(breakMs / MINUTE_MS);
    const saveLabel = original?.fromStopwatch
        ? l('Kaydet ve kronometreyi kapat', 'Save and stop the stopwatch')
        : recordId !== null ? l('Değişiklikleri kaydet', 'Save changes') : l('Çalışma ekle', 'Add session');
    const typeLabel = studyTypeLabel(l, kind, pass);
    const overlay = picker === 'subject' ? (
        <SubjectGridPicker
            selected={subject}
            recentSubjects={recentSubjects}
            onSelect={(chosen) => {
                setSubject(chosen);
                // A new session continues the subject's pass; an edited one keeps its own.
                if (recordId === null) setPass(passOf(chosen));
                setPicker(null);
            }}
            onClose={() => setPicker(null)}
        />
    ) : picker === 'type' ? (
        <StudyTypePicker
            kind={kind}
            pass={pass}
            onSelect={(nextKind, nextPass) => {
                setKind(nextKind);
                if (nextPass !== null) setPass(nextPass);
                setPicker(null);
            }}
            onClose={() => setPicker(null)}
        />
    ) : openField ? (
        <TimePickerPanel
            value={openField === 'start' ? startMs : endMs}
            // As in TUSBuddy, the date wheel holds only yesterday and today — or, for a session
            // being corrected, every day from its own on.
            minimumMs={wheelStartMs(original?.startMs ?? null)}
            label={openField === 'start' ? l('Çalışma başlangıcı', 'Start') : l('Çalışma bitişi', 'End')}
            onCancel={() => setOpenField(null)}
            onConfirm={(ms) => {
                changeField(openField, ms);
                setOpenField(null);
            }}
        />
    ) : null;

    const timeRow = (field: Field, label: string, ms: number) => (
        <SelectRow
            label={label}
            value={dateLabel(ms)}
            expanded={openField === field}
            onPress={() => setOpenField(field)}
            accessibilityLabel={`${label}: ${dateLabel(ms)}`}
            accessibilityHint={l('Tarih ve saat seçiciyi açar', 'Opens the date and time picker')}
        />
    );
    // Break time belongs to at least one break, and no break has none, so the two follow each other
    // over zero instead of the form refusing what was entered.
    const stepBreakMinutes = (direction: 1 | -1) => {
        const minutes = Math.max(0, Math.min(MAX_BREAK_MINUTES, breakMinutes + direction));
        setBreakMs(minutes * MINUTE_MS);
        if (minutes > 0 && breakCount === 0) setBreakCount(1);
    };
    const stepBreakCount = (direction: 1 | -1) => {
        const count = clampBreakCount(breakCount + direction);
        setBreakCount(count);
        if (count === 0) setBreakMs(0);
    };
    // Untouched times keep the study time as stored, as saving does.
    const studyMs = measuredTimesUnchanged && original ? original.studyMs : Math.max(0, endMs - startMs - breakMs);

    return (
        <AppSheet
            visible={visible}
            onClose={() => { if (!savingRef.current) onClose(); }}
            swipeEnabled={!saving}
            avoidKeyboard
            overlay={overlay}
            onCloseOverlay={() => {
                setPicker(null);
                setOpenField(null);
            }}
            overlayPlacement={openField ? 'bottom' : 'center'}
            title={recordId !== null || original?.fromStopwatch ? l('Çalışmanı düzenle', 'Edit your session') : l('Geçmiş çalışmanı ekle', 'Add a past session')}
        >
            <SheetScrollView
                style={styles.form}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <Card divided>
                    <SelectRow
                        label={l('Ders seç', 'Subject')}
                        value={subject || l('Seç', 'Choose')}
                        onPress={() => setPicker('subject')}
                        expanded={picker === 'subject'}
                        accessibilityLabel={l(`Ders: ${subject || 'seçilmedi'}`, `Subject: ${subject || 'none'}`)}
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
                <Card divided>
                    {timeRow('start', l('Çalışma başlangıcı', 'Start'), startMs)}
                    {timeRow('end', l('Çalışma bitişi', 'End'), endMs)}
                </Card>
                {original?.fromStopwatch || recordId === null ? (
                    <Notice tone="info">
                        <Text style={[Type.caption, { color: original?.fromStopwatch ? colors.textPrimary : colors.textSecondary }]}>
                            {original?.fromStopwatch
                                ? l(
                                    'Kronometre beş dakikadan kısa çalışma ölçtü. Bitiş saatini ve toplam molayı gerçekte olduğu gibi düzelt; kaydedince kronometre kapanır.',
                                    'The stopwatch measured under five minutes of study. Correct the end and the total break to what they really were; saving stops the stopwatch.',
                                )
                                : l(
                                    'Yalnızca son 24 saat içinde başladığın bir çalışmayı ekleyebilirsin. Eklediğin çalışma günlük hedefine, takvimine ve çalışma serine sayılır.',
                                    'You can add a session that started within the last 24 hours. It counts towards your daily goal, calendar and streak.',
                                )}
                        </Text>
                    </Notice>
                ) : null}
                <Card divided>
                    <ValueRow label={l('Mola sayısı', 'Breaks')}>
                        <Stepper
                            value={String(breakCount)}
                            onDecrement={() => stepBreakCount(-1)}
                            onIncrement={() => stepBreakCount(1)}
                            decrementLabel={l('Bir mola az', 'One break fewer')}
                            incrementLabel={l('Bir mola fazla', 'One break more')}
                            canDecrement={breakCount > 0}
                            canIncrement={breakCount < MAX_BREAK_COUNT}
                        />
                    </ValueRow>
                    <ValueRow label={l('Toplam mola süresi', 'Total break')}>
                        <Stepper
                            value={formatGoalClock(breakMinutes)}
                            onDecrement={() => stepBreakMinutes(-1)}
                            onIncrement={() => stepBreakMinutes(1)}
                            decrementLabel={l('Bir dakika az mola', 'One minute less break')}
                            incrementLabel={l('Bir dakika fazla mola', 'One minute more break')}
                            canDecrement={breakMs > 0}
                            canIncrement={breakMinutes < MAX_BREAK_MINUTES}
                        />
                    </ValueRow>
                    <ValueRow
                        label={l('Çalışma süresi', 'Study time')}
                        summary={l('Başlangıç ile bitiş arasından mola çıkarılır.', 'The time from start to end less the break.')}
                        value={formatStudyTotal(studyMs, locale)}
                    />
                </Card>

                <View style={styles.noteSection}>
                    <SheetNoDrag>
                        <TextField
                            label={l('Çalışma notu', 'Study note')}
                            style={styles.noteField}
                            value={note}
                            onChangeText={setNote}
                            placeholder={l('Sayfa 120-140 arasını çalıştım, 30 soru çözdüm.', 'Studied pages 120-140, solved 30 questions.')}
                            maxLength={MAX_STUDY_NOTE_LENGTH}
                            multiline
                            accessibilityLabel={l('Çalışma notu', 'Study note')}
                            accessibilityHint={l(`En fazla ${MAX_STUDY_NOTE_LENGTH} karakter`, `Up to ${MAX_STUDY_NOTE_LENGTH} characters`)}
                        />
                    </SheetNoDrag>
                    <Text style={[Type.caption, styles.noteCount, { color: colors.textMuted }]}>
                        {l(`Kalan: ${MAX_STUDY_NOTE_LENGTH - note.length}`, `${MAX_STUDY_NOTE_LENGTH - note.length} left`)}
                    </Text>
                </View>

                <Button
                    label={saveLabel}
                    onPress={save}
                    disabled={Boolean(error) || saving}
                    accessibilityLabel={saveLabel}
                />
                {error ? <Text style={[Type.bodyStrong, styles.error, { color: colors.danger }]} accessibilityLiveRegion="polite">{error}</Text> : null}
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({
    form: { flexShrink: 1 },
    content: { gap: Spacing.md, paddingTop: Spacing.xs, paddingBottom: Spacing.xs },
    noteSection: { gap: Spacing.xs },
    noteField: { alignSelf: 'stretch' },
    noteCount: { alignSelf: 'flex-end', fontVariant: ['tabular-nums'] },
    error: { textAlign: 'center' },
});

import { StyleSheet, View } from 'react-native';
import { Spacing, useThemeColors } from '../../constants/theme';
import { useI18n } from '../../hooks/useI18n';
import { Text } from '../AppText';
import { formatHeroDuration } from '../../lib/stopwatch';
import { formatClockHhMm } from '../../lib/studyCalendar';
import { appendProgramSession, stepProgramMinutes, programPhasePosition, MAX_PROGRAM_BLOCK_MINUTES, MIN_PROGRAM_STUDY_MINUTES, MIN_PROGRAM_BREAK_MINUTES, MAX_PROGRAM_SESSIONS, type StopwatchProgram } from '../../lib/stopwatchProgram';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { SegmentedControl } from '../ui/Choice';
import { ValueRow } from '../ui/Rows';
import { ProgressBar } from '../ui/Feedback';
import { Type } from '../ui/tokens';
import { Stepper } from '../ui/Stepper';

interface Props {
    program: StopwatchProgram;
    onChange: (program: StopwatchProgram) => void;
    startMs: number;
    allowModeChange?: boolean;
    minimumSessions?: number;
    liveProgress?: { studyMs: number; breakMs: number };
}

/** The three study modes observed in TUS Buddy's start form, drawn with our shared controls. */
export default function StopwatchProgramEditor({ program, onChange, startMs, allowModeChange = true, minimumSessions = 1, liveProgress }: Props) {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    const sessions = program.mode === 'sessions';
    const count = sessions ? program.studyMinutes.length : 1;
    const minutes = (value: number) => formatHeroDuration(value * 60_000, locale);
    const changeMinutes = (kind: 'studyMinutes' | 'breakMinutes', index: number, direction: 1 | -1) => {
        const values = [...program[kind]];
        values[index] = stepProgramMinutes(values[index] ?? 15, kind === 'studyMinutes' ? 'study' : 'break', direction);
        onChange({ ...program, [kind]: values, ...(kind === 'breakMinutes' ? { nextBreakMinutes: values[index] } : {}) });
    };
    const control = (phase: 'study' | 'break', index: number) => {
        const duration = (phase === 'study' ? program.studyMinutes : program.breakMinutes)[index] ?? 15;
        const position = liveProgress ? programPhasePosition(program, phase, phase === 'study' ? liveProgress.studyMs : liveProgress.breakMs) : null;
        const share = !position ? null : position.index > index ? 1 : position.index < index ? 0 : Math.min(1, position.elapsedMs / position.durationMs);
        const completed = share === 1;
        const minimum = phase === 'study' ? MIN_PROGRAM_STUDY_MINUTES : MIN_PROGRAM_BREAK_MINUTES;
        return (
            <View style={styles.blockValue}>
                {completed ? (
                    <Text style={[Type.bodyStrong, { color: colors.textSecondary }]}>{minutes(duration)}</Text>
                ) : (
                    <Stepper
                        value={minutes(duration)}
                        onDecrement={() => changeMinutes(phase === 'study' ? 'studyMinutes' : 'breakMinutes', index, -1)}
                        onIncrement={() => changeMinutes(phase === 'study' ? 'studyMinutes' : 'breakMinutes', index, 1)}
                        decrementLabel={phase === 'study' ? l(`${index + 1}. çalışma süresini kısalt`, `Shorten study ${index + 1}`) : l(`${index + 1}. molayı kısalt`, `Shorten break ${index + 1}`)}
                        incrementLabel={phase === 'study' ? l(`${index + 1}. çalışma süresini uzat`, `Lengthen study ${index + 1}`) : l(`${index + 1}. molayı uzat`, `Lengthen break ${index + 1}`)}
                        canDecrement={duration > minimum}
                        canIncrement={duration < MAX_PROGRAM_BLOCK_MINUTES}
                    />
                )}
                {share !== null ? (
                    <ProgressBar
                        value={share}
                        color={completed ? colors.success : colors.accent}
                        accessibilityLabel={phase === 'study' ? l(`${index + 1}. çalışma ilerlemesi`, `Study ${index + 1} progress`) : l(`${index + 1}. mola ilerlemesi`, `Break ${index + 1} progress`)}
                    />
                ) : null}
            </View>
        );
    };
    let offset = 0;
    const rows = Array.from({ length: count }, (_, index) => {
        const start = startMs + offset * 60_000;
        offset += program.studyMinutes[index];
        const breakStart = startMs + offset * 60_000;
        const hasBreak = !sessions || index < count - 1;
        if (hasBreak) offset += program.breakMinutes[index] ?? 15;
        return (
            <View key={index} style={styles.rows}>
                <Card divided>
                    <ValueRow wrapControl label={sessions ? l(`${index + 1}. Çalışma`, `Study ${index + 1}`) : l('Çalışma', 'Study')} summary={formatClockHhMm(start)}>
                        {control('study', index)}
                    </ValueRow>
                    {hasBreak ? (
                        <ValueRow wrapControl label={l('Mola', 'Break')} summary={formatClockHhMm(breakStart)}>
                            {control('break', index)}
                        </ValueRow>
                    ) : null}
                </Card>
            </View>
        );
    });

    return (
        <View style={styles.body}>
            {allowModeChange ? <SegmentedControl
                fill
                accessibilityLabel={l('Çalışma modu', 'Study mode')}
                options={[
                    { value: 'free', label: l('Serbest', 'Free') },
                    { value: 'fixed', label: l('Sabit süreli', 'Fixed') },
                    { value: 'sessions', label: l('Oturumlu', 'Sessions') },
                ]}
                value={program.mode}
                onChange={(mode) => onChange({ ...program, mode, nextBreakMinutes: program.breakMinutes[program.breakMinutes.length - 1] ?? program.nextBreakMinutes ?? 15, breakMinutes: program.breakMinutes.length ? program.breakMinutes : [program.nextBreakMinutes ?? 15] })}
            /> : null}
            {program.mode === 'free' ? (
                <Card>
                    <ValueRow label={l('Serbest çalışma', 'Free study')} summary={l('Süre sınırı yok. Sen sonlandırdığında biter.', 'No time limit. Ends when you finish it.')} />
                </Card>
            ) : <>
                {rows}
                {sessions ? (
                    <View style={styles.buttons}>
                        <Button
                            label={l('Oturum ekle', 'Add session')}
                            variant="secondary"
                            size="compact"
                            disabled={count >= MAX_PROGRAM_SESSIONS}
                            onPress={() => onChange(appendProgramSession(program))}
                        />
                        <Button
                            label={l('Son oturumu kaldır', 'Remove last session')}
                            variant="plain"
                            tone="danger"
                            size="compact"
                            disabled={count <= minimumSessions}
                            onPress={() => onChange({ ...program, studyMinutes: program.studyMinutes.slice(0, -1), breakMinutes: program.breakMinutes.slice(0, Math.max(0, count - 2)) })}
                        />
                    </View>
                ) : null}
                <Card>
                    <ValueRow
                        label={sessions ? l('Bitiş', 'End') : l('Başa döner', 'Repeats')}
                        summary={sessions
                            ? `${formatClockHhMm(startMs + offset * 60_000)} · ${l(`${count} oturum`, `${count} sessions`)} · ${minutes(program.studyMinutes.slice(0, count).reduce((total, value) => total + value, 0))} ${l('çalışma', 'study')} · ${minutes(program.breakMinutes.slice(0, count - 1).reduce((total, value) => total + value, 0))} ${l('mola', 'break')}`
                            : `${formatClockHhMm(startMs + offset * 60_000)} · ${l('Durdurana kadar tekrar eder.', 'Repeats until you stop.')}`}
                    />
                </Card>
            </>}
        </View>
    );
}

const styles = StyleSheet.create({
    body: { gap: Spacing.md },
    rows: { gap: Spacing.sm },
    blockValue: { minWidth: 160, gap: Spacing.sm },
    buttons: { gap: Spacing.xs },
});

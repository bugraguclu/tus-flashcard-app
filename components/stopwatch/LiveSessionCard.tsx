import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useI18n } from '../../hooks/useI18n';
import type { StopwatchProgram } from '../../lib/stopwatchProgram';
import StopwatchProgramEditor from './StopwatchProgramEditor';
import { IconButton } from '../ui/Button';
import { formatStopwatchClock, type BlockProgress, type StudyKind } from '../../lib/stopwatch';
import { formatClockHhMm, formatSessionDuration } from '../../lib/studyCalendar';
import type { BlockStatusText } from '../../lib/stopwatchBlockStatus';
import { PencilIcon } from '../ui/icons';
import { BookIcon, CheckIcon } from './StopwatchIcons';
import { studyTypeLabel } from './StudyTypeChips';
import { SubjectTile } from './SubjectArt';
import { TimelineTitle } from './TimelineTitle';
import { timelineStyles } from './timelineStyles';

const MINUTE_MS = 60_000;

/** The stopwatch that is running now, shown as today's latest entry. */
export interface LiveSession {
    program?: StopwatchProgram;
    programIndex?: number;
    /** The current study block or break against its length, and in words; null when it has none. */
    progress: BlockProgress | null;
    status: BlockStatusText | null;
    subject: string;
    kind: StudyKind;
    pass: number;
    startMs: number;
    studyMs: number;
    breakMs: number;
    /** Time in the current study block or break. */
    phaseMs: number;
    onBreak: boolean;
    note: string;
}

interface LiveSessionCardProps {
    live: LiveSession;
    /** Opens the session's subject, type and note. */
    onEdit: () => void;
    onProgramChange?: (program: StopwatchProgram) => void;
}

/**
 * The session the stopwatch is timing, at the top of today as TUSBuddy shows it: the pencil beside
 * it for the session's subject, type and note (a tap on the card opens them too), the course's
 * picture, its study and break so far, "Oturum süren" (on a break, "Mola süren"), the note (or "İyi çalışmalar"; on a break, "Molanın keyfini
 * çıkar") and how far the current study block or break has gone against its length — "%60 · 20
 * dk kaldı", "%100 · 15 dk aşıldı", "Mola aşımı: 3 dk" — with the start of its time range.
 */
export default function LiveSessionCard({ live, onEdit, onProgramChange }: LiveSessionCardProps) {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    const styles = timelineStyles(colors);
    const progress = live.progress;
    const status = live.status?.card ?? null;
    const type = studyTypeLabel(l, live.kind, live.pass);
    const barColor = live.onBreak ? colors.streak : colors.success;

    const statusColor = progress && progress.remainingMs <= 0
        ? live.onBreak ? colors.danger : colors.success
        : colors.textSecondary;
    const message = live.onBreak
        ? l('Molanın keyfini çıkar', 'Enjoy your break')
        : live.note || l('İyi çalışmalar', 'Happy studying');

    return (
        <View style={styles.row}>
            <View style={styles.gutter}>
                <View style={styles.line} />
                <View style={[styles.sideButtonSlot, local.gutterControls, local.noteControl]}>
                    <IconButton
                        onPress={onEdit}
                        accessibilityLabel={l('Çalışan oturumun dersini, türünü ve notunu düzenle', 'Edit the running session\'s subject, type and note')}
                        accessibilityHint={live.note ? l(`Not: ${live.note}`, `Note: ${live.note}`) : undefined}
                    >
                        <PencilIcon color={colors.accent} size={20} />
                    </IconButton>
                </View>
                <View style={[styles.nodeSlot, local.gutterControls, { pointerEvents: 'none' }]}>
                    <View style={styles.node}>
                        <CheckIcon color={colors.accent} size={18} />
                    </View>
                </View>
            </View>
            <View style={styles.column}>
                <View style={[styles.card, local.card]}>
                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={local.details}
                        onPress={onEdit}
                        accessibilityRole="button"
                        accessibilityLabel={live.onBreak
                            ? l(
                                `Şu an ${live.subject}, ${type}, molada. Mola süren ${formatStopwatchClock(live.phaseMs)}.${status ? ` ${status}.` : ''}`,
                                `Now ${live.subject}, ${type}, on a break. Break time ${formatStopwatchClock(live.phaseMs)}.${status ? ` ${status}.` : ''}`,
                            )
                            : l(
                                `Şu an ${live.subject}, ${type}. Oturum süren ${formatStopwatchClock(live.studyMs)}.${status ? ` ${status}.` : ''}`,
                                `Now ${live.subject}, ${type}. Session time ${formatStopwatchClock(live.studyMs)}.${status ? ` ${status}.` : ''}`,
                            )}
                        accessibilityHint={l('Dersi, türü ve notu düzenlemek için aç', 'Opens the subject, type and note to edit')}
                    >
                        <View style={local.top}>
                            <SubjectTile subject={live.subject} />
                            <View style={styles.body}>
                                <TimelineTitle subject={live.subject} type={type} />
                                <View style={styles.metricsRow}>
                                    <View style={styles.metric}>
                                        <Text style={styles.metricLabel}>{l('Çalışma', 'Study')}</Text>
                                        <Text style={styles.metricValue}>{formatSessionDuration(Math.floor(live.studyMs / MINUTE_MS) * MINUTE_MS, locale)}</Text>
                                    </View>
                                    <View style={styles.metric}>
                                        <Text style={styles.metricLabelBreak}>{l('Mola', 'Break')}</Text>
                                        <Text style={styles.metricValue}>{formatSessionDuration(Math.floor(live.breakMs / MINUTE_MS) * MINUTE_MS, locale)}</Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                        <View style={local.sessionPill}>
                            <Text style={[local.sessionText, { color: colors.textSecondary }]}>
                                {live.onBreak ? l('Mola süren: ', 'Break time: ') : l('Oturum süren: ', 'Session time: ')}
                                {/* A break shows in the clock's colour; nothing sits behind the line. */}
                                <Text style={[local.sessionClock, { color: live.onBreak ? colors.streak : colors.textPrimary }]}>{formatStopwatchClock(live.phaseMs)}</Text>
                            </Text>
                        </View>
                        <View style={[local.rule, { backgroundColor: colors.borderLight }]} />
                        <View style={local.messageRow}>
                            <View style={local.bookBadge}>
                                <BookIcon color={live.onBreak ? colors.streak : colors.success} size={16} />
                            </View>
                            <Text style={[local.message, { color: live.onBreak ? colors.streak : colors.textPrimary }]} numberOfLines={2}>{message}</Text>
                        </View>
                    </TouchableOpacity>
                    {progress ? (
                        <View style={local.progress}>
                            <View style={local.progressLabels}>
                                <Text style={[local.percent, { color: colors.textSecondary }]}>
                                    {l(`%${Math.floor(progress.share * 100)}`, `${Math.floor(progress.share * 100)}%`)}
                                </Text>
                                <Text style={[local.status, { color: statusColor }]}>{status}</Text>
                            </View>
                            <View style={[local.track, { backgroundColor: colors.bgInput }]}>
                                <View style={[local.fill, { width: `${progress.share * 100}%`, backgroundColor: barColor }]} />
                            </View>
                        </View>
                    ) : null}
                    {live.program?.mode === 'sessions' && onProgramChange ? (
                        <StopwatchProgramEditor
                            program={live.program}
                            onChange={onProgramChange}
                            startMs={live.startMs}
                            allowModeChange={false}
                            liveProgress={{ studyMs: live.studyMs, breakMs: live.breakMs }}
                            minimumSessions={(live.programIndex ?? 0) + 1}
                        />
                    ) : null}
                </View>
                <Text style={styles.timeRange}>
                    {l('Zaman aralığı', 'Time range')}: {formatClockHhMm(live.startMs)} – …
                </Text>
            </View>
        </View>
    );
}

const local = StyleSheet.create({
    // The program may grow far past the viewport; its note control stays beside the metadata.
    gutterControls: { top: Spacing.sm, bottom: undefined, height: 96 },
    // The decorative timeline node must not cover the note button's keyboard ring.
    noteControl: { zIndex: 1 },
    card: { flexDirection: 'column', gap: Spacing.sm },
    // Subject, type, time and note: a tap opens them to be corrected. Always taller than 44 points.
    details: { gap: Spacing.sm, minHeight: 44 },
    top: { flexDirection: 'row', gap: Spacing.md },
    sessionPill: { alignItems: 'center', paddingVertical: Spacing.xxs },
    sessionText: { fontSize: FontSize.md },
    sessionClock: { fontWeight: '600', fontVariant: ['tabular-nums'] },
    rule: { height: StyleSheet.hairlineWidth },
    messageRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    // The book glyph on its own before the note.
    bookBadge: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
    message: { flex: 1, fontSize: FontSize.md, fontWeight: '500' },
    progress: { gap: 4 },
    progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
    percent: { fontSize: FontSize.sm, fontVariant: ['tabular-nums'] },
    status: { fontSize: FontSize.sm, fontWeight: '600' },
    track: { height: 6, borderRadius: 3, overflow: 'hidden' },
    fill: { height: 6, borderRadius: 3 },
});

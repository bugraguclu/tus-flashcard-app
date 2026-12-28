import { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { centeredInset } from '../../hooks/useCenteredInset';
import { BAR_TEXT_CAP, Text, useLayoutTextScale } from '../AppText';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import PressableScale from '../PressableScale';
import { Button } from '../ui/Button';
import { ProgressBar } from '../ui/Feedback';
import { Radius } from '../ui/tokens';
import { useI18n } from '../../hooks/useI18n';
import {
    MAX_GOAL_MINUTES,
    MIN_GOAL_MINUTES,
    formatGoalClock,
    formatHeroDuration,
    formatStopwatchClock,
    goalProgress,
    type RunningStopwatch,
    type StopwatchElapsed,
} from '../../lib/stopwatch';
import type { BlockStatusText } from '../../lib/stopwatchBlockStatus';
import ProgressRing from './ProgressRing';
import { HeroStepper } from './HeroStepper';
import { PauseIcon, PlayIcon, StopIcon } from './StopwatchIcons';

const MINUTE_MS = 60_000;

interface StopwatchHeroProps {
    /** Today's study time, the running stopwatch's included. */
    todayStudyMs: number;
    goalMinutes: number;
    running: RunningStopwatch | null;
    elapsed: StopwatchElapsed | null;
    /** Time left in the running study block or break; null when it has no set length. */
    blockStatus: BlockStatusText | null;
    onStepGoal: (direction: 1 | -1) => void;
    onStart: () => void;
    onPause: () => void;
    onResume: () => void;
    onFinish: () => void;
}

/**
 * The top of the Kronometre, as TUSBuddy lays it out. Idle: two halves — today's study time on a
 * ring that fills towards the daily goal, and the goal's − / + over "Başla", each centred in its
 * half. Running: today against the goal on a bar, the subject, the session's study time as a
 * large clock, how long the study block still has (on a break, the break's time and what is left
 * of it), and "Sonlandır" and "Mola Ver" / "Devam Et".
 */
export default function StopwatchHero({
    todayStudyMs,
    goalMinutes,
    running,
    elapsed,
    blockStatus,
    onStepGoal,
    onStart,
    onPause,
    onResume,
    onFinish,
}: StopwatchHeroProps) {
    const { l, locale } = useI18n();
    const colors = useThemeColors();
    const { width } = useWindowDimensions();
    // A wide window keeps the ring and the goal over the centred timeline, not at its edges.
    const inset = centeredInset(width);
    const heroInset = inset > 0 ? { paddingHorizontal: Spacing.lg + inset } : null;
    const designedRing = Math.min(140, Math.max(106, width * 0.29));
    const textScale = useLayoutTextScale();
    // The ring grows with the text it holds, up to the half of the hero it sits in.
    const ringScale = Math.max(1, Math.min(textScale, ((width - inset * 2 - Spacing.lg * 2) / 2 - Spacing.sm) / designedRing));
    const ringSize = Math.round(designedRing * ringScale);
    const ringStroke = Math.round(ringSize * 0.075);
    // The goal and "Başla" keep TUSBuddy's width at the designed text size and grow with larger
    // text, up to the half of the hero they sit in.
    const controlWidth = Math.round(Math.min((width - Spacing.lg * 2) / 2 - Spacing.xs, CONTROL_WIDTH * Math.max(1, textScale)));
    const styles = useMemo(() => createStyles(colors), [colors]);
    const total = formatHeroDuration(todayStudyMs, locale);
    const goal = formatHeroDuration(goalMinutes * MINUTE_MS, locale);
    const progress = goalProgress(todayStudyMs, goalMinutes);

    if (running) {
        const onBreak = running.phase === 'break';
        const sessionClock = formatStopwatchClock(elapsed?.studyMs ?? 0);
        const summary = l(
            `${running.subject} çalışılıyor${onBreak ? ', molada' : ''}. Bu oturum ${sessionClock}.${blockStatus ? ` ${blockStatus.hero}.` : ''} Bugün ${total}, hedef ${goal}.`,
            `Studying ${running.subject}${onBreak ? ', on a break' : ''}. This session ${sessionClock}.${blockStatus ? ` ${blockStatus.hero}.` : ''} Today ${total} of a ${goal} goal.`,
        );
        return (
            <View style={[styles.hero, styles.heroRunning, heroInset]}>
                <View accessible accessibilityRole="summary" accessibilityLabel={summary} style={styles.runningTop}>
                    <View style={styles.todayRow}>
                        <Text style={styles.todayLabel}>
                            {l('Bugün: ', 'Today: ')}
                            <Text style={styles.todayValue}>{total}</Text>
                        </Text>
                        <Text style={styles.todayLabel}>
                            {l('Hedef: ', 'Goal: ')}
                            <Text style={styles.todayValue}>{goal}</Text>
                        </Text>
                    </View>
                    <ProgressBar value={progress} style={styles.goalTrack} />
                    {/* In capitals over the clock, as TUSBuddy shows it ("ANATOMİ"); Turkish rules keep the dotted İ. */}
                    <Text style={styles.runningSubject} numberOfLines={2}>
                        {running.subject.toLocaleUpperCase(locale === 'tr' ? 'tr-TR' : 'en-US')}
                    </Text>
                    {/* Already large; capped so the largest text sizes still fit it on one line. */}
                    <Text style={styles.bigClock} numberOfLines={1} maxFontSizeMultiplier={1.25}>{sessionClock}</Text>
                    {onBreak ? (
                        <Text style={styles.breakLine} accessibilityLiveRegion="polite">
                            {l('Mola: ', 'Break: ')}{formatStopwatchClock(elapsed?.phaseMs ?? 0)}
                            {blockStatus ? ` · ${blockStatus.hero}` : ''}
                        </Text>
                    ) : blockStatus ? (
                        <Text style={[styles.blockLine, blockStatus.over && styles.blockLineOver]}>{blockStatus.hero}</Text>
                    ) : null}
                </View>
                <View style={styles.runningButtons}>
                    <Button
                        variant="secondary"
                        size="compact"
                        label={l('Sonlandır', 'Finish')}
                        icon={<StopIcon color={colors.accent} size={18} />}
                        onPress={onFinish}
                        accessibilityLabel={l('Çalışmayı sonlandır ve kaydet', 'Finish and save the session')}
                        style={styles.runningButton}
                    />
                    <Button
                        size="compact"
                        label={onBreak ? l('Devam et', 'Resume') : l('Mola ver', 'Break')}
                        icon={onBreak ? <PlayIcon color={colors.onAccent} size={18} /> : <PauseIcon color={colors.onAccent} size={18} />}
                        onPress={onBreak ? onResume : onPause}
                        accessibilityLabel={onBreak ? l('Moladan dön, devam et', 'End the break and resume') : l('Mola ver', 'Take a break')}
                        style={styles.runningButton}
                    />
                </View>
            </View>
        );
    }

    // "4s 55dk" at the size of "0 dk" would reach the ring and its knob. Sized by length rather
    // than with adjustsFontSizeToFit, which the web build does not support.
    const totalFontSize = total.length > 9 ? FontSize.md : total.length > 7 ? FontSize.lg : FontSize.xl;
    return (
        <View style={[styles.hero, heroInset]}>
            <View style={styles.row}>
                <View style={styles.half}>
                    <View
                        accessible
                        accessibilityRole="summary"
                        accessibilityLabel={l(`Bugün toplam çalışma ${total}, hedef ${goal}.`, `Studied today: ${total} of a ${goal} goal.`)}
                    >
                        <ProgressRing
                            size={ringSize}
                            strokeWidth={ringStroke}
                            progress={progress}
                            trackColor={colors.border}
                            progressColor={colors.accent}
                            knobColor={colors.accent}
                            knobDotColor={colors.bgPrimary}
                        >
                            {/* This copy already fills the ring's centre at the designed size, so it
                                grows only as much as the ring does. */}
                            <View style={[styles.ringCenter, { maxWidth: ringSize - ringStroke * 2 - 8 }]}>
                                <Text style={styles.ringLabel} maxFontSizeMultiplier={ringScale}>{l('Toplam\nçalışma süresi', 'Total\nstudy time')}</Text>
                                <Text style={[styles.ringValue, { fontSize: totalFontSize }]} numberOfLines={1} maxFontSizeMultiplier={ringScale}>{total}</Text>
                            </View>
                        </ProgressRing>
                    </View>
                </View>

                <View style={styles.half}>
                    <View style={[styles.controls, { width: controlWidth }]}>
                        <Text style={styles.goalLabel} numberOfLines={2} maxFontSizeMultiplier={BAR_TEXT_CAP}>
                            {l('Günlük hedef', 'Daily goal')}
                        </Text>
                        <HeroStepper
                            value={formatGoalClock(goalMinutes)}
                            onStep={onStepGoal}
                            decreaseLabel={l('Günlük hedefi yarım saat azalt', 'Lower the daily goal by half an hour')}
                            increaseLabel={l('Günlük hedefi yarım saat artır', 'Raise the daily goal by half an hour')}
                            canDecrease={goalMinutes > MIN_GOAL_MINUTES}
                            canIncrease={goalMinutes < MAX_GOAL_MINUTES}
                        />
                        <PressableScale
                            style={styles.startButton}
                            activeOpacity={PRESS_OPACITY.face}
                            onPress={onStart}
                            hitSlop={{ top: 4, bottom: 4 }}
                            accessibilityRole="button"
                            accessibilityLabel={l('Kronometreyi başlat', 'Start the stopwatch')}
                        >
                            <View style={styles.startIcon}>
                                <PlayIcon color={colors.accent} size={22} />
                            </View>
                            <Text style={styles.startText} numberOfLines={1} maxFontSizeMultiplier={BAR_TEXT_CAP}>{l('Başla', 'Start')}</Text>
                        </PressableScale>
                    </View>
                </View>
            </View>
        </View>
    );
}

/** Width of the goal stepper and of "Başla" under it, which TUSBuddy draws the same width. */
const CONTROL_WIDTH = 128;

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        // A plain top on the page's own background: the ring, the clock and the accent buttons
        // carry the colour, not a painted block behind them.
        hero: {
            backgroundColor: colors.bgPrimary,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.border,
            paddingHorizontal: Spacing.lg,
            paddingTop: Spacing.sm,
            paddingBottom: Spacing.xl,
            gap: Spacing.md,
            // Above the list that scrolls under it, so its shadow falls on the list.
            zIndex: 1,
        },
        heroRunning: { paddingTop: Spacing.xs, gap: Spacing.sm, paddingBottom: Spacing.lg },
        row: { flexDirection: 'row', alignItems: 'center' },
        half: { flex: 1, alignItems: 'center' },
        ringCenter: { alignItems: 'center', gap: Spacing.xxs },
        ringLabel: { fontSize: FontSize.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 16 },
        ringValue: { fontWeight: '600', color: colors.textPrimary, marginTop: Spacing.xxs },
        controls: { alignItems: 'stretch', gap: Spacing.sm },
        goalLabel: { fontSize: FontSize.lg, fontWeight: '600', color: colors.textPrimary, textAlign: 'center' },
        startButton: {
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 40,
            marginTop: Spacing.sm,
            backgroundColor: colors.bgCard,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.border,
            borderRadius: Radius.pill,
            paddingLeft: 4,
            paddingRight: Spacing.md,
        },
        startIcon: {
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
        },
        startText: { flex: 1, textAlign: 'center', fontSize: FontSize.xxl, fontWeight: '600', color: colors.accent },
        runningTop: { alignItems: 'center', gap: Spacing.s6 },
        todayRow: { alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, justifyContent: 'space-between', paddingHorizontal: Spacing.xs },
        todayLabel: { fontSize: FontSize.md, color: colors.textSecondary },
        todayValue: { color: colors.textPrimary, fontWeight: '600' },
        goalTrack: { alignSelf: 'stretch' },
        runningSubject: { textAlign: 'center', marginTop: Spacing.xs, fontSize: FontSize.md, fontWeight: '600', color: colors.accent },
        bigClock: { fontSize: 54, lineHeight: 62, fontWeight: '600', color: colors.textPrimary, fontVariant: ['tabular-nums'] },
        breakLine: { fontSize: FontSize.md, fontWeight: '600', color: colors.streak, fontVariant: ['tabular-nums'] },
        blockLine: { fontSize: FontSize.md, fontWeight: '500', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
        blockLineOver: { fontWeight: '600', color: colors.streak },
        runningButtons: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.md },
        runningButton: { minWidth: 132, flexShrink: 1 },
    });
}

import { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../AppText';
import { FontSize, Spacing, useThemeColors, type ColorScheme } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useI18n } from '../../hooks/useI18n';
import { dayNumberToYmd } from '../../lib/ankiState';
import { studySubjectKey } from '../../lib/stopwatch';
import type { StudySession } from '../../lib/studyCalendar';
import { petCaption, type PetMood, type StudyPet as StudyPetChoice } from '../../lib/pets';
import StudyPet from '../pet/StudyPet';
import type { StopwatchProgram } from '../../lib/stopwatchProgram';
import type { StudyPlanBlock } from '../../lib/studyPlans';
import LiveSessionCard, { type LiveSession } from './LiveSessionCard';
import NoStudyPlanCard from './NoStudyPlanCard';
import PlannedStudyCard from './PlannedStudyCard';
import EmptyDayCard from './EmptyDayCard';
import StudySessionCard from './StudySessionCard';
import { CalendarIcon, HourglassIcon } from './StopwatchIcons';
import { TIMELINE_LINE_X, timelineStyles } from './timelineStyles';
import { Card } from '../ui/Card';
import { ListRow } from '../ui/Rows';
import { Shadow, Radius } from '../ui/tokens';

export interface TimelineDay {
    dayNumber: number;
    studyMs: number;
    /** Latest first. */
    sessions: StudySession[];
}

interface StopwatchTimelineProps {
    /** Today first, then the days before it. */
    days: TimelineDay[];
    examDaysLeft: number | null;
    /** "Gizle" was pressed: only the hourglass shows, and tapping it shows the days again. */
    examHidden: boolean;
    onShowExam: () => void;
    live: LiveSession | null;
    /** Length of a study block and of a break, which the running session's card counts against. */
    focusMinutes: number;
    breakMinutes: number;
    onOpenExamSettings: () => void;
    onSessionMenu: (session: StudySession) => void;
    onEditLiveNote: () => void;
    onProgramChange?: (program: StopwatchProgram) => void;
    onOpenCalendar: () => void;
    /** Today's blocks from "Çalışma Planlama". */
    todayPlans: StudyPlanBlock[];
    /** Time still to study in each of today's blocks, by block id. */
    planLeftMs: ReadonlyMap<string, number>;
    /** Whether "Çalışma Planlama" holds any plan; without one, today offers to create it. */
    hasStudyPlans: boolean;
    onOpenPlans: () => void;
    onCreatePlan: () => void;
    onStartPlanned: (plan: StudyPlanBlock) => void;
    /** The study pet that heads Today, and what it is doing. */
    pet: StudyPetChoice;
    petMood: PetMood;
    petGoalReached: boolean;
    goalMinutes: number;
}

/**
 * "Son Çalışmaların": today and yesterday as a vertical timeline, as TUSBuddy's stopwatch shows
 * them. Today lists the running session, the day's sessions latest first and its plans with the
 * time still to study; yesterday says so when it had no study, which is what makes a broken streak
 * visible. Every earlier day is in the Study Calendar, at the bottom.
 */
export default function StopwatchTimeline({
    days,
    examDaysLeft,
    examHidden,
    onShowExam,
    live,
    focusMinutes,
    breakMinutes,
    onOpenExamSettings,
    onSessionMenu,
    onEditLiveNote,
    onProgramChange,
    onOpenCalendar,
    todayPlans,
    planLeftMs,
    hasStudyPlans,
    onOpenPlans,
    onCreatePlan,
    onStartPlanned,
    pet,
    petMood,
    petGoalReached,
    goalMinutes,
}: StopwatchTimelineProps) {
    const { l, localeTag } = useI18n();
    const colors = useThemeColors();
    const shared = timelineStyles(colors);
    const styles = useMemo(() => createStyles(colors), [colors]);
    const liveKey = live ? studySubjectKey(live.subject) : null;

    const dayLabel = (dayNumber: number, index: number) => {
        if (index === 0) return l('Bugün', 'Today');
        if (index === 1) return l('Dün', 'Yesterday');
        return new Date(`${dayNumberToYmd(dayNumber)}T12:00:00`)
            .toLocaleDateString(localeTag, { day: 'numeric', month: 'long' });
    };

    const examLabel = examDaysLeft === null || examDaysLeft < 0
        ? l('Sınav tarihi ekle', 'Add exam date')
        : examDaysLeft === 0
            ? l('Sınav bugün', 'Exam day')
            : l(`${examDaysLeft} gün kaldı`, examDaysLeft === 1 ? '1 day left' : `${examDaysLeft} days left`);

    // Hidden ("Gizle"), only the hourglass is left, and tapping it shows the days again.
    const examChip = (
        <TouchableOpacity
            activeOpacity={PRESS_OPACITY.plain}
            style={[styles.examChip, examHidden && styles.examChipHidden]}
            onPress={examHidden ? onShowExam : onOpenExamSettings}
            // The chip stays 29 points tall; the slop completes its 44-point target.
            hitSlop={{ top: 8, bottom: 8, left: examHidden ? 8 : 0, right: examHidden ? 8 : 0 }}
            accessibilityRole="button"
            accessibilityLabel={examHidden
                ? l('Sınava kalan günü göster', 'Show the days left to the exam')
                : examDaysLeft !== null && examDaysLeft >= 0
                    ? l(`Sınava ${examLabel}. Hedeflediğin TUS'u değiştir.`, `${examLabel} until the exam. Change your target TUS.`)
                    : examLabel}
        >
            <HourglassIcon color={colors.accent} sandColor={colors.accentLight} size={examHidden ? 18 : 16} />
            {examHidden ? null : <Text style={styles.examText}>{examLabel}</Text>}
        </TouchableOpacity>
    );

    return (
        <View>
            {days.map((day, index) => (
                <View key={day.dayNumber}>
                    <View style={shared.dayHeader}>
                        <View style={[styles.headerLine, index === 0 && styles.headerLineFirst]} />
                        <View style={shared.dayChipSlot}>
                            <View style={shared.dayChip}>
                                <Text style={shared.dayChipText}>{dayLabel(day.dayNumber, index)}</Text>
                            </View>
                        </View>
                        {index === 0 ? <View style={shared.dayHeaderAccessory}>{examChip}</View> : null}
                    </View>

                    {index === 0 ? (
                        <View style={shared.row}>
                            <View style={shared.gutter}><View style={shared.line} /></View>
                            <View style={[shared.column, styles.todayPet]}>
                                <StudyPet pet={pet} mood={petMood} goalReached={petGoalReached} goalMinutes={goalMinutes} size={96} />
                                <Text style={styles.todayPetText}>{petCaption(petMood, pet.animal, l)}</Text>
                            </View>
                        </View>
                    ) : null}

                    {index === 0 && live ? (
                        <LiveSessionCard
                            live={live}
                            focusMinutes={focusMinutes}
                            breakMinutes={breakMinutes}
                            onEditNote={onEditLiveNote}
                            onProgramChange={onProgramChange}
                        />
                    ) : null}

                    {day.sessions.map((session) => (
                        <StudySessionCard key={session.key} session={session} onOpenMenu={onSessionMenu} />
                    ))}

                    {index === 0 ? todayPlans.map((planned) => (
                        <PlannedStudyCard
                            key={planned.id}
                            plan={planned}
                            remainingMs={planLeftMs.get(planned.id) ?? planned.durationMinutes * 60_000}
                            onOpen={onOpenPlans}
                            onStart={liveKey === studySubjectKey(planned.subject) ? undefined : () => onStartPlanned(planned)}
                        />
                    )) : null}
                    {index === 0 && todayPlans.length === 0 ? (
                        <NoStudyPlanCard hasPlans={hasStudyPlans} onPress={hasStudyPlans ? onOpenPlans : onCreatePlan} />
                    ) : null}

                    {index > 0 && day.sessions.length === 0 ? <EmptyDayCard kind="noStudy" pet={pet} /> : null}
                </View>
            ))}

            <Card style={styles.calendarCard}>
                <ListRow
                    icon={<CalendarIcon color={colors.accent} size={24} />}
                    title={l('Çalışma takvimin', 'Your study calendar')}
                    summary={l('Tüm çalışmalarını takvimde gör', 'See all your sessions on the calendar')}
                    onPress={onOpenCalendar}
                    accessibilityLabel={l('Çalışma takvimin. Tüm çalışmalarını takvimde gör.', 'Your study calendar. See all your sessions on the calendar.')}
                />
            </Card>
        </View>
    );
}

function createStyles(colors: ColorScheme) {
    return StyleSheet.create({
        headerLine: {
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: TIMELINE_LINE_X,
            width: 1,
            backgroundColor: colors.border,
        },
        headerLineFirst: { top: '60%' },
        examChip: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: Spacing.xs,
            backgroundColor: colors.bgCard,
            borderRadius: Radius.inset,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: colors.border,
            paddingHorizontal: Spacing.sm,
            paddingVertical: 5,
            ...Shadow.card,
        },
        // A square around the hourglass alone, as TUSBuddy shows a hidden countdown.
        examChipHidden: { paddingHorizontal: 0, width: 32, height: 32, justifyContent: 'center' },
        examText: { fontSize: FontSize.md, fontWeight: '500', color: colors.textPrimary },
        todayPet: { alignItems: 'center', paddingVertical: Spacing.sm, gap: Spacing.xs },
        todayPetText: { fontSize: FontSize.md, fontWeight: '500', color: colors.textPrimary },
        calendarCard: { marginHorizontal: Spacing.lg, marginTop: Spacing.xxl },
    });
}

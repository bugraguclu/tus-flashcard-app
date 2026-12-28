// One day of the study calendars: the Statistics week strip and the Çalışma Takvimi grid draw
// every day with this box, so a studied day looks the same wherever the learner sees it.

import { useMemo } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Text } from './AppText';
import { FontSize, useThemeColors, type ColorScheme } from '../constants/theme';
import { Radius } from './ui/tokens';
import { focusFaceProps } from './ui/focusFace';

const DAY_MS = 86400000;

/** Monday-first weekday index of a study-day number (its date is encoded at UTC midnight). */
export function mondayIndex(dayNumber: number): number {
    return (new Date(dayNumber * DAY_MS).getUTCDay() + 6) % 7;
}

/** "14 – 20 Tem 2026" for one month, "29 Haz – 5 Tem 2026" across months, years spelled out when they differ. */
export function formatWeekRange(monday: number, sunday: number, localeTag: string): string {
    const from = new Date(monday * DAY_MS);
    const to = new Date(sunday * DAY_MS);
    const fromDay = from.getUTCDate();
    const toDay = to.getUTCDate();
    const monthFormatter = new Intl.DateTimeFormat(localeTag, { month: 'short', timeZone: 'UTC' });
    const fromMonth = monthFormatter.format(from);
    const toMonth = monthFormatter.format(to);
    const fromYear = from.getUTCFullYear();
    const toYear = to.getUTCFullYear();

    if (fromYear !== toYear) {
        return `${fromDay} ${fromMonth} ${fromYear} – ${toDay} ${toMonth} ${toYear}`;
    }
    if (fromMonth !== toMonth) {
        return `${fromDay} ${fromMonth} – ${toDay} ${toMonth} ${toYear}`;
    }
    return `${fromDay} – ${toDay} ${fromMonth} ${toYear}`;
}

/** Monday-first weekday labels above the boxes. */
export function studyWeekdayLabels(l: (tr: string, en: string) => string): string[] {
    return l('Pzt,Sal,Çar,Per,Cum,Cmt,Paz', 'Mon,Tue,Wed,Thu,Fri,Sat,Sun').split(',');
}

/** Seven columns have to fit side by side, so a day's own text stops growing here. */
export const WEEKDAY_TEXT_CAP = 1.3;

export function studyDayBoxSize(isCompact: boolean): number {
    return isCompact ? 32 : 36;
}

interface StudyDayBoxProps extends Omit<ViewProps, 'style' | 'children'> {
    dateOfMonth: number;
    studied: boolean;
    isToday: boolean;
    /** Faded: a day still to come, or a neighbouring month's day in a month grid. */
    dimmed?: boolean;
    /** The day the calendar's list is at; its outline replaces today's own. */
    selected?: boolean;
    isCompact: boolean;
    /** Full-contrast date numbers. */
    highContrast?: boolean;
}

/** Studied days are filled orange with a dot, today is outlined orange, other days are bare numbers. */
export default function StudyDayBox({
    dateOfMonth,
    studied,
    isToday,
    dimmed = false,
    selected = false,
    isCompact,
    highContrast = false,
    ...viewProps
}: StudyDayBoxProps) {
    const colors = useThemeColors();
    const styles = useMemo(() => createStyles(colors, isCompact, highContrast), [colors, isCompact, highContrast]);

    return (
        <View
            {...focusFaceProps}
            {...viewProps}
            style={[
                styles.box,
                studied && styles.boxStudied,
                isToday && !studied && styles.boxToday,
                dimmed && styles.boxDimmed,
                // The day the calendar's list is at, today and days still to come included.
                selected && styles.boxSelected,
            ]}
        >
            <Text maxFontSizeMultiplier={WEEKDAY_TEXT_CAP} style={[styles.date, studied && !dimmed && styles.dateStudied, dimmed && styles.dateDimmed]}>
                {dateOfMonth}
            </Text>
            {studied && !dimmed && <View style={styles.dot} />}
        </View>
    );
}

function createStyles(colors: ColorScheme, isCompact: boolean, highContrast: boolean) {
    const size = studyDayBoxSize(isCompact);
    return StyleSheet.create({
        box: {
            width: size,
            height: size,
            borderRadius: Radius.inset,
            borderWidth: 1.5,
            // A day with nothing in it is its number alone; Increase Contrast keeps the outline.
            borderColor: highContrast ? colors.border : 'transparent',
            backgroundColor: highContrast ? colors.bgCard : 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
        },
        boxStudied: { backgroundColor: colors.streak, borderColor: colors.streak },
        // Today is marked by its outline alone.
        boxToday: { borderColor: colors.streak },
        boxSelected: { borderColor: colors.accent, borderWidth: 2 },
        // Another month's day: no box, its number in a fixed faint grey rather than faded with opacity.
        boxDimmed: { borderColor: 'transparent', backgroundColor: 'transparent' },
        date: { color: highContrast ? colors.textPrimary : colors.textSecondary, fontSize: FontSize.sm, fontWeight: '600' },
        dateStudied: { color: colors.onAccent },
        dateDimmed: { color: highContrast ? colors.textSecondary : colors.textFaint },
        dot: { position: 'absolute', bottom: 3, width: 3, height: 3, borderRadius: 2, backgroundColor: colors.onAccent },
    });
}

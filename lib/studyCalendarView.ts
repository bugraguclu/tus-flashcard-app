import { dayNumberToYmd } from './ankiState';
import type { CalendarCell } from './studyCalendar';

/** Inclusive study-day range, independent of wall-clock timezone or rollover hour. */
export interface StudyCalendarRange {
    startDayNumber: number;
    endDayNumber: number;
}

/** Custom periods use the same study-day cells as the weekly and monthly calendars. */
export function buildStudyRangeCells(range: StudyCalendarRange): CalendarCell[] {
    const cells: CalendarCell[] = [];
    for (let dayNumber = range.startDayNumber; dayNumber <= range.endDayNumber; dayNumber += 1) {
        const [year, month, day] = dayNumberToYmd(dayNumber).split('-').map(Number);
        cells.push({ dayNumber, year: year!, month: month! - 1, day: day!, inRange: true });
    }
    return cells;
}

/** One selected day narrows both recorded sessions and planned blocks; null shows the period. */
export function studyTimelineDayNumbers(cells: CalendarCell[], selectedDayNumber: number | null): ReadonlySet<number> {
    return new Set(cells
        .filter((cell) => cell.inRange && (selectedDayNumber === null || cell.dayNumber === selectedDayNumber))
        .map((cell) => cell.dayNumber));
}

/**
 * What a day of the calendar's timeline says when it is empty, as TUSBuddy's calendar does: a day
 * up to today without a session says "Hiç çalışmanız yok!", and a day from today on without a
 * plan says "Planlanmış çalışma yok!" — today can say both.
 */
export function emptyDayMarks(
    dayNumber: number,
    todayDayNumber: number,
    sessionCount: number,
    planCount: number,
): { noStudy: boolean; noPlan: boolean } {
    return {
        noStudy: sessionCount === 0 && dayNumber <= todayDayNumber,
        noPlan: planCount === 0 && dayNumber >= todayDayNumber,
    };
}

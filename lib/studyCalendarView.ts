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

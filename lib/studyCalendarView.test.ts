import { describe, expect, it } from 'vitest';
import { ymdToLocalDayNumber } from './ankiState';
import { buildMonthGrid } from './studyCalendar';
import { buildStudyRangeCells, studyTimelineDayNumbers } from './studyCalendarView';

const day = (ymd: string) => ymdToLocalDayNumber(ymd, -1);

describe('study calendar display scope', () => {
    it('includes both endpoints across a year boundary with exact calendar dates', () => {
        const cells = buildStudyRangeCells({ startDayNumber: day('2026-12-31'), endDayNumber: day('2027-01-02') });
        expect(cells).toEqual([
            { dayNumber: day('2026-12-31'), year: 2026, month: 11, day: 31, inRange: true },
            { dayNumber: day('2027-01-01'), year: 2027, month: 0, day: 1, inRange: true },
            { dayNumber: day('2027-01-02'), year: 2027, month: 0, day: 2, inRange: true },
        ]);
    });

    it('keeps leap days and supports a single-day period', () => {
        expect(buildStudyRangeCells({ startDayNumber: day('2028-02-28'), endDayNumber: day('2028-03-01') })
            .map((cell) => cell.day)).toEqual([28, 29, 1]);
        expect(buildStudyRangeCells({ startDayNumber: day('2026-11-24'), endDayNumber: day('2026-11-24') })).toHaveLength(1);
    });

    it('excludes borrowed month-edge cells with no selection and after selecting an outside day', () => {
        const cells = buildMonthGrid(2026, 10, 4);
        const wholeMonth = studyTimelineDayNumbers(cells, null);
        expect(wholeMonth.size).toBe(30);
        expect(wholeMonth.has(day('2026-10-31'))).toBe(false);
        expect(wholeMonth.has(day('2026-12-01'))).toBe(false);
        expect([...studyTimelineDayNumbers(cells, day('2026-11-24'))]).toEqual([day('2026-11-24')]);
        expect(studyTimelineDayNumbers(cells, day('2026-10-31')).size).toBe(0);
    });
});

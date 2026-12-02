import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ View: 'View' }));
vi.mock('../hooks/useI18n', () => ({ useI18n: () => ({ localeTag: 'tr-TR', l: (tr: string) => tr }) }));
vi.mock('../components/ui/Rows', () => ({ SelectRow: 'SelectRow' }));
vi.mock('../components/ui/DateRangeCalendar', () => ({ DateRangeCalendar: 'DateRangeCalendar' }));
vi.mock('../components/stopwatch/StudyCalendarRangePicker', () => ({ default: 'StudyCalendarRangePicker' }));
vi.mock('../contexts/AppContext', () => ({ useAppSettings: () => ({ settings: { dayRolloverHour: 4 } }) }));
import { useStudyDateRangeFields } from '../components/stopwatch/StudyToolControls';
import { localDayNumber, ymdToLocalDayNumber } from './ankiState';

const change = vi.fn();
let renderer: TestRenderer.ReactTestRenderer;
function Form() {
    const dates = useStudyDateRangeFields({
        fromYmd: '2026-11-30', throughYmd: '2026-12-30',
        startLabel: 'Başlangıç', endLabel: 'Bitiş', onChange: change,
    });
    return React.createElement(React.Fragment, null, dates.startField, dates.endField, dates.picker, dates.calendar);
}
const picker = () => renderer.root.findByType('StudyCalendarRangePicker' as any);
const open = (index: number) => act(() => renderer.root.findAllByType('SelectRow' as any)[index]!.props.onPress());
beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => { act(() => renderer?.unmount()); change.mockReset(); });

it('opens either endpoint and dismisses an uncommitted range without changing the form', () => {
    act(() => { renderer = TestRenderer.create(React.createElement(Form)); });
    open(1);
    expect(picker().props.visible).toBe(true);
    expect(picker().props.initialEndpoint).toBe('end');
    expect(renderer.root.findByType('DateRangeCalendar' as any).props.initialEndpoint).toBe('end');
    act(() => picker().props.onClose());
    expect(change).not.toHaveBeenCalled();
    expect(picker().props.visible).toBe(false);
    open(0);
    expect(picker().props.initialEndpoint).toBe('start');
    expect(picker().props.range).toEqual({
        startDayNumber: ymdToLocalDayNumber('2026-11-30', 0), endDayNumber: ymdToLocalDayNumber('2026-12-30', 0),
    });
});

it('applies both calendar days together and closes the selector', () => {
    act(() => { renderer = TestRenderer.create(React.createElement(Form)); });
    open(0);
    act(() => picker().props.onApply({
        startDayNumber: ymdToLocalDayNumber('2026-12-31', 0), endDayNumber: ymdToLocalDayNumber('2027-01-02', 0),
    }));
    expect(change).toHaveBeenCalledExactlyOnceWith('2026-12-31', '2027-01-02');
    expect(picker().props.visible).toBe(false);
    expect(renderer.root.findAllByType('DateRangeCalendar' as any)).toHaveLength(0);
});

it("marks today as the study day: before the rollover hour it is still yesterday", () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
        vi.setSystemTime(new Date(2026, 11, 3, 1, 30));
        act(() => { renderer = TestRenderer.create(React.createElement(Form)); });
        open(0);
        expect(picker().props.todayDayNumber).toBe(ymdToLocalDayNumber('2026-12-02', 0));
        expect(picker().props.todayDayNumber).toBe(localDayNumber(Date.now(), 4));
    } finally {
        vi.useRealTimers();
    }
});

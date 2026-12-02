import { useState } from 'react';
import { View } from 'react-native';
import { useAppSettings } from '../../contexts/AppContext';
import { useI18n } from '../../hooks/useI18n';
import { dayNumberToYmd, localDayNumber, ymdToLocalDayNumber } from '../../lib/ankiState';
import { ymdToLocalDate } from '../../lib/studyPlans';
import { SelectRow } from '../ui/Rows';
import { DateRangeCalendar, type CalendarDateRange } from '../ui/DateRangeCalendar';
import StudyCalendarRangePicker from './StudyCalendarRangePicker';

/** The study forms share the calendar's draft range; dismissal never changes the form. */
export function useStudyDateRangeFields({ fromYmd, throughYmd, onChange, startLabel, endLabel }: {
    fromYmd: string;
    throughYmd: string;
    onChange: (fromYmd: string, throughYmd: string) => void;
    startLabel: string;
    endLabel: string;
}) {
    const { localeTag, l } = useI18n();
    const [endpoint, setEndpoint] = useState<'start' | 'end' | null>(null);
    const close = () => setEndpoint(null);
    const { settings } = useAppSettings();
    // The study day, as the forms' own defaults use it: before the rollover hour it is still yesterday.
    const todayDayNumber = localDayNumber(Date.now(), settings.dayRolloverHour);
    const range = {
        startDayNumber: ymdToLocalDayNumber(fromYmd, todayDayNumber),
        endDayNumber: ymdToLocalDayNumber(throughYmd, todayDayNumber),
    };
    const apply = (next: CalendarDateRange) => {
        onChange(dayNumberToYmd(next.startDayNumber), dayNumberToYmd(next.endDayNumber));
        close();
    };
    const dateLabel = (ymd: string) => ymdToLocalDate(ymd).toLocaleDateString(localeTag, { day: 'numeric', month: 'short', year: 'numeric' });
    const field = (key: 'start' | 'end', label: string, ymd: string) => (
        <SelectRow label={label} value={dateLabel(ymd)} onPress={() => setEndpoint(key)}
            accessibilityHint={l('Takvimden tarih aralığı seç', 'Choose a date range from the calendar')} />
    );
    return {
        visible: endpoint !== null,
        close,
        startField: field('start', startLabel, fromYmd),
        endField: field('end', endLabel, throughYmd),
        // An existing sheet shows this as its next surface, avoiding stacked native modals.
        calendar: endpoint === null ? null : (
            <View style={{ width: '100%', maxWidth: 360, alignSelf: 'center' }}>
                <DateRangeCalendar range={range} todayDayNumber={todayDayNumber} initialEndpoint={endpoint} onApply={apply} />
            </View>
        ),
        picker: <StudyCalendarRangePicker visible={endpoint !== null} range={range} todayDayNumber={todayDayNumber}
            initialEndpoint={endpoint ?? 'start'} onApply={apply} onClose={close} />,
    };
}

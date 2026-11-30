import { View, StyleSheet } from 'react-native';
import { useI18n } from '../../hooks/useI18n';
import type { StudyCalendarRange } from '../../lib/studyCalendarView';
import { DateRangeCalendar } from '../ui/DateRangeCalendar';
import { AppSheet } from '../ui/Sheet';
import { SheetScrollView } from '../SwipeDismissSheet';

interface StudyCalendarRangePickerProps {
    visible: boolean;
    initialEndpoint?: 'start' | 'end';
    range: StudyCalendarRange;
    todayDayNumber: number;
    onApply: (range: StudyCalendarRange) => void;
    onClose: () => void;
}

/** Reopening starts a fresh draft; dismissing the sheet leaves the visible period alone. */
export default function StudyCalendarRangePicker({ visible, range, todayDayNumber, onApply, onClose, initialEndpoint }: StudyCalendarRangePickerProps) {
    const { l } = useI18n();
    return (
        <AppSheet visible={visible} onClose={onClose} title={l('Tarih aralığı', 'Date range')}>
            <SheetScrollView>
                <View style={styles.calendar}>
                    {visible ? <DateRangeCalendar initialEndpoint={initialEndpoint} range={range} todayDayNumber={todayDayNumber} onApply={onApply} /> : null}
                </View>
            </SheetScrollView>
        </AppSheet>
    );
}

const styles = StyleSheet.create({ calendar: { width: '100%', maxWidth: 360, alignSelf: 'center' } });

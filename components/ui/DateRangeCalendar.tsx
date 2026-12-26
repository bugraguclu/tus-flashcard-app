import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from '../AppText';
import { Spacing, useThemeColors } from '../../constants/theme';
import { PRESS_OPACITY } from '../../constants/motion';
import { useI18n } from '../../hooks/useI18n';
import { dayNumberToYmd, ymdToLocalDayNumber } from '../../lib/ankiState';
import { buildMonthGrid } from '../../lib/studyCalendar';
import { Button, IconButton } from './Button';
import { BackIcon, ForwardIcon } from './icons';
import { HIT_TARGET, Radius, Type } from './tokens';

export interface CalendarDateRange {
    startDayNumber: number;
    endDayNumber: number;
}

interface DateRangeCalendarProps {
    range: CalendarDateRange;
    initialEndpoint?: Endpoint;
    todayDayNumber: number;
    onApply: (range: CalendarDateRange) => void;
}

type CalendarView = 'days' | 'months' | 'years';
type Endpoint = 'start' | 'end';
// Shared YYYY-MM-DD helpers accept four-digit years.
const MIN_YEAR = 1000;
const MAX_YEAR = 9999;
const DAY_MS = 86_400_000;
const WEEKDAY_HEIGHT = 28;
/** The most weeks a month spans on a Monday-first grid. */
const MAX_WEEKS = 6;

function anchorFor(dayNumber: number): [number, number] {
    const [year, month] = dayNumberToYmd(dayNumber).split('-').map(Number);
    return [year!, month! - 1];
}

/** A draft range picker: choosing dates never commits until the learner presses Apply. */
export function DateRangeCalendar({ range, todayDayNumber, onApply, initialEndpoint }: DateRangeCalendarProps) {
    const colors = useThemeColors();
    const { l, localeTag } = useI18n();
    const [[year, month], setAnchor] = useState(() => anchorFor(initialEndpoint === 'start' ? range.startDayNumber : range.endDayNumber));
    const [view, setView] = useState<CalendarView>('days');
    const [start, setStart] = useState(range.startDayNumber);
    const [end, setEnd] = useState<number | null>(range.endDayNumber);
    const [endpoint, setEndpoint] = useState<Endpoint>(initialEndpoint ?? 'start');

    useEffect(() => {
        setStart(range.startDayNumber);
        setEnd(range.endDayNumber);
        setAnchor(anchorFor(initialEndpoint === 'start' ? range.startDayNumber : range.endDayNumber));
        setEndpoint(initialEndpoint ?? 'start');
        setView('days');
    }, [range.startDayNumber, range.endDayNumber, initialEndpoint]);

    const months = useMemo(() => Array.from({ length: 12 }, (_, index) => (
        new Intl.DateTimeFormat(localeTag, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, index, 1)))
    )), [localeTag]);
    const weekdays = useMemo(() => Array.from({ length: 7 }, (_, index) => (
        new Intl.DateTimeFormat(localeTag, { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, index + 1)))
    )), [localeTag]);
    const cells = useMemo(() => buildMonthGrid(year, month, 0), [year, month]);
    const yearStart = Math.max(MIN_YEAR, Math.min(MAX_YEAR - 11, Math.floor(year / 12) * 12));
    const complete = end !== null && end >= start;
    const dateLabel = (dayNumber: number, full = false) => new Intl.DateTimeFormat(localeTag, {
        day: 'numeric', month: full ? 'long' : 'short', year: 'numeric',
        ...(full ? { weekday: 'long' as const } : {}), timeZone: 'UTC',
    }).format(new Date(dayNumber * DAY_MS));

    function select(dayNumber: number) {
        if (endpoint === 'start' || dayNumber < start) {
            setStart(dayNumber);
            setEnd(null);
            setEndpoint('end');
        } else {
            setEnd(dayNumber);
            setEndpoint('start');
        }
        setAnchor(anchorFor(dayNumber));
        setView('days');
    }

    function chooseEndpoint(next: Endpoint) {
        setEndpoint(next);
        const date = next === 'start' ? start : end;
        if (date !== null) setAnchor(anchorFor(date));
        setView('days');
    }

    function move(direction: number) {
        if (view === 'years') {
            setAnchor([Math.max(MIN_YEAR, Math.min(MAX_YEAR, year + direction * 12)), month]);
        } else if (view === 'months') {
            setAnchor([year + direction, month]);
        } else {
            const date = new Date(year, month + direction, 1);
            setAnchor([date.getFullYear(), date.getMonth()]);
        }
    }

    const canPrevious = view === 'years' ? yearStart > MIN_YEAR : year > MIN_YEAR || (view === 'days' && month > 0);
    const canNext = view === 'years' ? yearStart + 11 < MAX_YEAR : year < MAX_YEAR || (view === 'days' && month < 11);
    // Always six weeks tall: a month of four or five weeks would otherwise shrink the sheet and
    // move Apply as the learner pages through the months.
    const gridHeight = MAX_WEEKS * HIT_TARGET + WEEKDAY_HEIGHT;
    // A month of four or five weeks spreads its rows over the same height (each day stays one
    // touch target tall), so no empty band is left under its last week.
    const rowGap = (MAX_WEEKS * HIT_TARGET) / Math.max(1, cells.length / 7) - HIT_TARGET;
    const rowStyle = { marginVertical: rowGap / 2 };

    return (
        <View style={styles.root}>
            <View style={styles.navigation}>
                <IconButton accessibilityLabel={l('Önceki takvim dönemi', 'Previous calendar period')} disabled={!canPrevious} onPress={() => move(-1)}>
                    <BackIcon color={colors.textSecondary} />
                </IconButton>
                <View style={styles.heading}>
                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={styles.headingButton}
                        onPress={() => setView(view === 'months' ? 'days' : 'months')}
                        accessibilityRole="button" accessibilityLabel={l('Ay seç', 'Choose month')}
                        accessibilityState={{ expanded: view === 'months' }} aria-expanded={view === 'months'}
                    >
                        <Text style={[Type.bodyStrong, styles.centered, { color: view === 'months' ? colors.accent : colors.textPrimary }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{months[month]}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        activeOpacity={PRESS_OPACITY.plain}
                        style={styles.headingButton}
                        onPress={() => setView(view === 'years' ? 'days' : 'years')}
                        accessibilityRole="button" accessibilityLabel={l('Yıl seç', 'Choose year')}
                        accessibilityState={{ expanded: view === 'years' }} aria-expanded={view === 'years'}
                    >
                        <Text style={[Type.bodyStrong, { color: view === 'years' ? colors.accent : colors.textPrimary }]} maxFontSizeMultiplier={1.2}>{year}</Text>
                    </TouchableOpacity>
                </View>
                <IconButton accessibilityLabel={l('Sonraki takvim dönemi', 'Next calendar period')} disabled={!canNext} onPress={() => move(1)}>
                    <ForwardIcon color={colors.textSecondary} />
                </IconButton>
            </View>
            <View style={styles.endpoints}>
                {(['start', 'end'] as const).map((key) => {
                    const label = key === 'start' ? l('Başlangıç', 'Start') : l('Bitiş', 'End');
                    const selected = endpoint === key;
                    const dayNumber = key === 'start' ? start : end;
                    return (
                        <TouchableOpacity activeOpacity={PRESS_OPACITY.plain} key={key} style={styles.endpoint} onPress={() => chooseEndpoint(key)}
                            accessibilityRole="button" accessibilityLabel={key === 'start' ? l('Başlangıç tarihi seç', 'Choose start date') : l('Bitiş tarihi seç', 'Choose end date')}
                            accessibilityValue={{ text: dayNumber === null ? l('Tarih seç', 'Choose date') : dateLabel(dayNumber) }}
                            accessibilityState={{ selected }} aria-selected={selected} aria-pressed={selected}
                        >
                            <Text style={[Type.micro, { color: selected ? colors.accent : colors.textMuted }]}>{label}</Text>
                            <Text style={[Type.bodyStrong, styles.centered, { color: selected ? colors.accent : colors.textPrimary }]} maxFontSizeMultiplier={1.2} numberOfLines={1}>
                                {dayNumber === null ? l('Tarih seç', 'Choose date') : dateLabel(dayNumber)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
            <View style={{ height: gridHeight }}>
                {view === 'days' ? (
                    <>
                        <View style={styles.weekdays} accessibilityElementsHidden aria-hidden>
                            {weekdays.map((label) => <Text key={label} style={[Type.micro, styles.weekday, { color: colors.textMuted }]} maxFontSizeMultiplier={1.2}>{label}</Text>)}
                        </View>
                        <View style={styles.grid} accessibilityRole="none">
                            {cells.map((cell, index) => {
                                if (!cell.inRange) return <View key={cell.dayNumber} style={[styles.day, rowStyle]} />;
                                const selected = cell.dayNumber >= start && end !== null && cell.dayNumber <= end;
                                const edge = cell.dayNumber === start || cell.dayNumber === end;
                                const today = cell.dayNumber === todayDayNumber;
                                return (
                                    <TouchableOpacity activeOpacity={PRESS_OPACITY.plain} key={cell.dayNumber}
                                        style={[styles.day, rowStyle, selected && { backgroundColor: colors.accentLight },
                                            selected && index % 7 === 0 && styles.rangeLeft,
                                            selected && index % 7 === 6 && styles.rangeRight,
                                            edge && { backgroundColor: colors.accent, borderRadius: Radius.control }]}
                                        hitSlop={{ left: Spacing.xs, right: Spacing.xs }} onPress={() => select(cell.dayNumber)}
                                        accessibilityRole="button" accessibilityLabel={dateLabel(cell.dayNumber, true)}
                                        accessibilityHint={endpoint === 'start' ? l('Başlangıç tarihini seçer', 'Choose the start date') : l('Bitiş tarihini seçer', 'Choose the end date')}
                                        accessibilityState={{ selected: selected || edge }} aria-selected={selected || edge} aria-pressed={selected || edge} aria-current={today ? 'date' : undefined}
                                    >
                                        <Text style={[Type.body, { color: edge ? colors.onAccent : selected ? colors.accent : colors.textPrimary }]} maxFontSizeMultiplier={1.2}>{cell.day}</Text>
                                        {today && <View style={[styles.todayDot, { backgroundColor: edge ? colors.onAccent : colors.accent }]} />}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </>
                ) : (
                    <View style={[styles.options, { height: gridHeight }]}>
                        {(view === 'months' ? months : Array.from({ length: 12 }, (_, index) => yearStart + index)).map((label, index) => {
                            const selected = view === 'months' ? index === month : label === year;
                            return (
                                <View key={label} style={styles.optionSlot}>
                                    <TouchableOpacity activeOpacity={PRESS_OPACITY.plain} style={[styles.option, { backgroundColor: selected ? colors.accent : colors.bgInput }]}
                                        onPress={() => {
                                            if (view === 'months') {
                                                // The parser preserves a calendar day independently of rollover/time zone.
                                                const first = `${year}-${String(index + 1).padStart(2, '0')}-01`;
                                                setAnchor(anchorFor(ymdToLocalDayNumber(first, start)));
                                                setView('days');
                                            } else {
                                                setAnchor([Number(label), month]);
                                                setView('months');
                                            }
                                        }}
                                        accessibilityRole="button" accessibilityLabel={String(label)} accessibilityState={{ selected }} aria-selected={selected} aria-pressed={selected}
                                    >
                                        <Text style={[Type.body, styles.centered, { color: selected ? colors.onAccent : colors.textPrimary }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{label}</Text>
                                    </TouchableOpacity>
                                </View>
                            );
                        })}
                    </View>
                )}
            </View>
            <View style={[styles.footer, { borderTopColor: colors.border }]}>
                <Button label={l('Bugün', 'Today')} variant="plain" size="compact" onPress={() => select(todayDayNumber)} />
                <Button label={l('Uygula', 'Apply')} size="compact" style={styles.apply} disabled={!complete}
                    onPress={() => { if (end !== null && end >= start) onApply({ startDayNumber: start, endDayNumber: end }); }} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { width: '100%', maxWidth: 380, alignSelf: 'center', gap: Spacing.sm },
    navigation: { flexDirection: 'row', alignItems: 'center' },
    heading: { flex: 1, minWidth: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Spacing.xxs },
    headingButton: { minWidth: HIT_TARGET, minHeight: HIT_TARGET, justifyContent: 'center', paddingHorizontal: Spacing.xs, flexShrink: 1 },
    centered: { textAlign: 'center' },
    endpoints: { flexDirection: 'row', gap: Spacing.sm },
    endpoint: { flex: 1, minWidth: 0, minHeight: HIT_TARGET, justifyContent: 'center', alignItems: 'center', gap: Spacing.xs, paddingVertical: Spacing.xs },
    weekdays: { flexDirection: 'row', height: WEEKDAY_HEIGHT, alignItems: 'center' },
    weekday: { width: '14.285714%', textAlign: 'center' },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    day: { width: '14.285714%', height: HIT_TARGET, alignItems: 'center', justifyContent: 'center' },
    rangeLeft: { borderTopLeftRadius: Radius.control, borderBottomLeftRadius: Radius.control },
    rangeRight: { borderTopRightRadius: Radius.control, borderBottomRightRadius: Radius.control },
    todayDot: { position: 'absolute', bottom: Spacing.xs, width: Spacing.xs, height: Spacing.xs, borderRadius: Radius.pill },
    options: { flexDirection: 'row', flexWrap: 'wrap' },
    optionSlot: { width: '33.333333%', height: '25%', padding: Spacing.xs },
    option: { flex: 1, minHeight: HIT_TARGET, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.control, paddingHorizontal: Spacing.xs },
    footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Spacing.md, marginTop: Spacing.xs, borderTopWidth: StyleSheet.hairlineWidth },
    apply: { minHeight: HIT_TARGET },
});

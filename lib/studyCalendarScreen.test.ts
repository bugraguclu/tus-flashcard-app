// Exercise the calendar's local filters with real study-day grids and aggregation. The list and
// visual parts are lightweight hosts; the screen still builds the sessions and plans it displays.
import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StudyReviewRow } from './studyCalendar';
import type { StudyPlanBlock } from './studyPlans';

const h = vi.hoisted(() => ({
    dayParam: undefined as string | undefined,
    rows: [] as StudyReviewRow[],
    plans: [] as StudyPlanBlock[],
    router: { push: vi.fn(), replace: vi.fn(), back: vi.fn() },
    invalidation: { collectionVersion: 1, invalidateCollection: () => {}, getSchedulingRevision: () => 1 },
}));

vi.mock('react-native', async () => {
    const { createElement, forwardRef } = await import('react');
    const SectionList = forwardRef((props: any, ref: any) => createElement('SectionList', { ...props, ref },
        props.sections.map((section: any) => createElement('Section', { key: section.dayNumber },
            props.renderSectionHeader?.({ section }),
            ...section.data.map((item: any) => createElement('Item', { key: item.key }, props.renderItem({ item }))),
            props.renderSectionFooter?.({ section }),
        )),
        props.sections.length === 0 ? props.ListEmptyComponent : null,
    ));
    return {
        Platform: { OS: 'ios' },
        Animated: { SectionList }, SectionList,
        FlatList: (props: any) => createElement('FlatList', props, props.data.map((item: any, index: number) => createElement('FlatListItem', { key: props.keyExtractor?.(item) ?? index }, props.renderItem({ item, index })))),
        StyleSheet: { create: (styles: unknown) => styles },
        useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
        TouchableOpacity: 'TouchableOpacity', View: 'View',
    };
});
vi.mock('react-native-safe-area-context', () => ({
    SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
vi.mock('expo-router', async () => {
    const { useEffect } = await import('react');
    return {
        useRouter: () => h.router,
        useNavigation: () => ({}),
        useLocalSearchParams: () => ({ day: h.dayParam }),
        useFocusEffect: (callback: () => void) => useEffect(callback, [callback]),
    };
});
vi.mock('../constants/theme', () => {
    const colors = new Proxy({}, { get: () => '#000' });
    const sizes = new Proxy({}, { get: () => 8 });
    return { useThemeColors: () => colors, FontSize: sizes, Spacing: sizes, BorderRadius: sizes, Shadows: new Proxy({}, { get: () => ({}) }) };
});
vi.mock('../components/AppText', () => ({ Text: 'Text' }));
vi.mock('../hooks/useI18n', () => ({ useI18n: () => ({ l: (tr: string) => tr, locale: 'tr', localeTag: 'tr-TR' }) }));
vi.mock('../contexts/AppContext', () => ({
    useAppSettings: () => ({ settings: { dayRolloverHour: 4 } }),
    useCollectionInvalidation: () => h.invalidation,
}));
vi.mock('../hooks/useDeferredScreenSnapshot', async () => {
    const { useMemo } = await import('react');
    return { useDeferredScreenSnapshot: (key: string, load: () => unknown) => ({
        snapshot: useMemo(load, [key]), loading: false, error: null,
    }) };
});
vi.mock('../hooks/useStudySubjects', () => ({ useStudySubjects: () => ({ recentSubjects: [], loadRecentSubjects: () => {}, passOf: () => 1 }) }));
vi.mock('../components/PullToRefresh', () => ({
    PullToRefreshIndicator: () => null,
    usePullToRefresh: () => ({ scrollProps: {} }),
}));
vi.mock('../components/ScreenHeader', () => ({ default: 'ScreenHeader', HeaderIconButton: 'HeaderIconButton' }));
vi.mock('../components/StudyDayBox', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../components/StudyDayBox')>()), default: 'StudyDayBox',
}));
vi.mock('../components/stopwatch/SessionActionsMenu', () => ({ default: 'SessionActionsMenu' }));
vi.mock('../components/stopwatch/SessionEditorSheet', () => ({ default: 'SessionEditorSheet', editorInitialFor: () => null }));
vi.mock('../components/stopwatch/StopwatchIcons', () => ({ AnalyticsIcon: () => null, CalendarIcon: () => null, StopwatchIcon: () => null }));
vi.mock('../components/stopwatch/PlannedStudyCard', () => ({ default: 'PlannedStudyCard' }));
vi.mock('../components/stopwatch/StudySessionCard', () => ({ default: 'StudySessionCard' }));
vi.mock('../components/stopwatch/StudyToolsMenu', () => ({ default: () => null }));
vi.mock('../components/stopwatch/StudyTypeChips', () => ({ studyTypeLabel: () => '' }));
vi.mock('../components/stopwatch/timelineStyles', () => ({ timelineStyles: () => ({}) }));
vi.mock('../components/stopwatch/StudyCalendarRangePicker', () => ({ default: 'StudyCalendarRangePicker' }));
vi.mock('../components/ui/Button', () => ({ Button: 'Button', IconButton: 'IconButton' }));
vi.mock('../components/ui/Fab', () => ({ Fab: 'Fab', FAB_SIZE: 56 }));
vi.mock('../components/ui/Choice', () => ({ SegmentedControl: 'SegmentedControl' }));
vi.mock('../components/ui/Feedback', () => ({ EmptyState: 'EmptyState', LoadingState: 'LoadingState' }));
vi.mock('../components/ui/icons', () => ({ BackIcon: () => null, ForwardIcon: () => null, ChevronDownIcon: () => null }));
vi.mock('./db', () => ({ getDB: () => { throw new Error('Unexpected database call'); } }));
vi.mock('./bkaCatalog', () => ({ getBkaCatalogRootDeckName: () => null }));
vi.mock('./stopwatchStore', () => ({ deleteStudySession: () => {}, updateStudySession: () => {}, fetchStudySessionsBetween: () => [] }));
vi.mock('./studyPlanStore', () => ({ readStudyPlansForDisplay: () => h.plans }));
vi.mock('./reviewLogger', () => ({ getStudiedDaysBetween: () => new Set(h.rows.map((row) => new Date(row.atMs).toISOString().slice(0, 10))) }));
vi.mock('./confirm', () => ({ alert: () => {}, confirm: () => {} }));
vi.mock('./studyCalendar', async (importOriginal) => {
    const actual = await importOriginal<typeof import('./studyCalendar')>();
    return { ...actual, getStudyCalendarSnapshot: (cells: { dayNumber: number }[], rolloverHour: number) => actual.aggregateStudyCalendar(h.rows, {
        rolloverHour, dayNumbers: new Set(cells.map((cell) => cell.dayNumber)), timerSessions: [],
    }) };
});

import StudyCalendarScreen from '../app/study-calendar';
import { ymdToLocalDayNumber } from './ankiState';

let renderer: TestRenderer.ReactTestRenderer | undefined;
const root = () => renderer!.root;
const isHost = (node: ReactTestInstance, name: string) => (node.type as unknown) === name;
const hosts = (name: string) => root().findAll((node) => isHost(node, name));
const sessions = () => hosts('StudySessionCard').map((node) => node.props.session.subject);
const plans = () => hosts('PlannedStudyCard').map((node) => node.props.plan.subject);
const press = (node: ReactTestInstance) => act(() => { node.props.onPress(); });
function chooseDay(day: number) {
    const box = hosts('StudyDayBox').find((node) => node.props.dateOfMonth === day && !node.props.dimmed);
    if (!box?.parent) throw new Error(`No visible day ${day}`);
    press(box.parent);
}
function pressLabel(label: string) {
    const button = root().find((node) => (isHost(node, 'Button') || isHost(node, 'IconButton')) && node.props.accessibilityLabel === label);
    press(button);
}
function mount() {
    act(() => { renderer = TestRenderer.create(React.createElement(StudyCalendarScreen)); });
}
function row(ymd: string, subject: string, cardId: number): StudyReviewRow {
    return { atMs: new Date(`${ymd}T12:00:00`).getTime(), timeMs: 30_000, cardId, deckName: subject };
}
function plan(ymd: string, subject: string): StudyPlanBlock {
    return { id: subject, title: subject, subject, kind: 'pass', pass: 1, fromYmd: ymd, throughYmd: ymd,
        weekdays: [0, 1, 2, 3, 4, 5, 6], startMinute: 540, durationMinutes: 60, note: '' };
}

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T12:00:00'));
    h.dayParam = undefined;
    h.router.push.mockClear(); h.router.replace.mockClear();
    h.rows = [row('2026-10-31', 'Ekim', 1), row('2026-11-06', 'Anatomi', 2), row('2026-11-08', 'Patoloji', 3), row('2026-12-01', 'Aralık', 4)];
    h.plans = [plan('2026-11-06', 'Plan 6'), plan('2026-11-08', 'Plan 8'), plan('2026-12-01', 'Plan Aralık')];
});
afterEach(() => {
    if (renderer) act(() => { renderer?.unmount(); });
    renderer = undefined;
    vi.useRealTimers();
});

describe('Study Calendar day and range scope', () => {
    it('starts with the month, filters sessions and plans to a tapped day, and toggles back to the month', () => {
        mount();
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
        expect(plans()).toEqual(['Plan 6', 'Plan 8']);
        chooseDay(6);
        expect(sessions()).toEqual(['Anatomi']);
        expect(plans()).toEqual(['Plan 6']);
        chooseDay(6);
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
        expect(plans()).toEqual(['Plan 6', 'Plan 8']);
        expect(h.router.push).not.toHaveBeenCalled();
        expect(h.router.replace).not.toHaveBeenCalled();
    });

    it('shows an empty selected day without leaking other days, then restores its range', () => {
        mount();
        chooseDay(10);
        expect(sessions()).toEqual([]);
        expect(plans()).toEqual([]);
        expect(hosts('EmptyState')[0].props.title).toContain('gün');
        chooseDay(10);
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
    });

    it('honors a deep-linked day as a filter and clears it when paging to the next week', () => {
        h.dayParam = '2026-11-08';
        mount();
        expect(sessions()).toEqual(['Patoloji']);
        expect(plans()).toEqual(['Plan 8']);
        chooseDay(8);
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
        chooseDay(8);
        pressLabel('Sonraki hafta');
        expect(sessions()).toEqual([]);
        expect(hosts('StudyDayBox').some((node) => node.props.selected)).toBe(false);
    });

    it('switches modes on the page currently being viewed after a month step', () => {
        mount();
        chooseDay(6);
        pressLabel('Sonraki ay');
        expect(sessions()).toEqual(['Aralık']);
        expect(plans()).toEqual(['Plan Aralık']);
        act(() => { hosts('SegmentedControl')[0].props.onChange('week'); });
        const title = hosts('Button').find((node) => node.props.accessibilityLabel === 'Tarih aralığı seç');
        expect(title?.props.label).toMatch(/Ara/);
        expect(sessions()).not.toContain('Anatomi');
        expect(sessions()).not.toContain('Patoloji');
        expect(hosts('StudyDayBox').some((node) => node.props.selected)).toBe(false);
    });

    it('dismisses the range picker without changing the selected day or current month', () => {
        mount();
        chooseDay(6);
        pressLabel('Tarih aralığı seç');
        const picker = hosts('StudyCalendarRangePicker')[0];
        expect(picker.props.visible).toBe(true);
        act(() => { picker.props.onClose(); });
        expect(hosts('StudyCalendarRangePicker')[0].props.visible).toBe(false);
        expect(sessions()).toEqual(['Anatomi']);
        expect(plans()).toEqual(['Plan 6']);
        expect(hosts('StudyDayBox').find((node) => node.props.selected)?.props.dateOfMonth).toBe(6);
        chooseDay(6);
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
    });

    it('allows a one-day custom range and keeps it after dismissing another edit', () => {
        mount();
        pressLabel('Tarih aralığı seç');
        const day = ymdToLocalDayNumber('2026-11-08', -1);
        act(() => { hosts('StudyCalendarRangePicker')[0].props.onApply({ startDayNumber: day, endDayNumber: day }); });
        expect(sessions()).toEqual(['Patoloji']);
        expect(plans()).toEqual(['Plan 8']);
        pressLabel('Tarih aralığı seç');
        expect(hosts('StudyCalendarRangePicker')[0].props.range).toEqual({ startDayNumber: day, endDayNumber: day });
        act(() => { hosts('StudyCalendarRangePicker')[0].props.onClose(); });
        expect(sessions()).toEqual(['Patoloji']);
        expect(plans()).toEqual(['Plan 8']);
        expect(hosts('StudyDayBox')).toHaveLength(1);
    });

    it('applies an inclusive custom range locally and keeps that range when a day selection is cleared', () => {
        h.rows.push(row('2026-11-05', 'Önceki gün', 5), row('2026-11-09', 'Sonraki gün', 6));
        mount();
        pressLabel('Tarih aralığı seç');
        const picker = hosts('StudyCalendarRangePicker')[0];
        expect(picker.props.visible).toBe(true);
        act(() => { picker.props.onApply({ startDayNumber: ymdToLocalDayNumber('2026-11-06', -1), endDayNumber: ymdToLocalDayNumber('2026-11-08', -1) }); });
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
        expect(plans()).toEqual(['Plan 6', 'Plan 8']);
        chooseDay(7);
        expect(sessions()).toEqual([]);
        chooseDay(7);
        expect(sessions()).toEqual(['Anatomi', 'Patoloji']);
        expect(hosts('StudyCalendarRangePicker')[0].props.visible).toBe(false);
        expect(h.router.push).not.toHaveBeenCalled();
        expect(h.router.replace).not.toHaveBeenCalled();
    });
});

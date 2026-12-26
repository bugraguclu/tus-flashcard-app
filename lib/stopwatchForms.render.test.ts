import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ fetch: vi.fn(), running: vi.fn(), alert: vi.fn() }));
vi.mock('react-native', () => ({ View: 'View', StyleSheet: { create: (styles: unknown) => styles } }));
vi.mock('../components/AppText', () => ({ Text: 'Text' }));
vi.mock('../constants/theme', () => ({ Spacing: {}, FontSize: {}, BorderRadius: {}, Shadows: {}, useThemeColors: () => ({}) }));
vi.mock('../hooks/useI18n', () => ({ useI18n: () => ({ l: (tr: string) => tr, locale: 'tr', localeTag: 'tr-TR' }) }));
vi.mock('../components/SwipeDismissSheet', () => ({ SheetScrollView: 'SheetScrollView', SheetNoDrag: 'SheetNoDrag' }));
vi.mock('../components/ui/Button', () => ({ Button: 'Button' }));
vi.mock('../components/ui/Card', () => ({ Card: 'Card' }));
vi.mock('../components/ui/Fields', () => ({ TextField: 'TextField' }));
vi.mock('../components/ui/Feedback', () => ({ Notice: 'Notice' }));
vi.mock('../components/ui/Rows', () => ({ SelectRow: 'SelectRow', ValueRow: 'ValueRow' }));
vi.mock('../components/ui/Stepper', () => ({ Stepper: 'Stepper' }));
vi.mock('../components/ui/Sheet', () => ({ AppSheet: 'AppSheet' }));
vi.mock('../components/stopwatch/StudyPickers', () => ({ StudyTypePicker: 'StudyTypePicker', SubjectGridPicker: 'SubjectGridPicker' }));
vi.mock('../components/stopwatch/StudyTypeChips', () => ({ studyTypeLabel: () => '1. Tekrar' }));
vi.mock('../components/stopwatch/TimePickerPanel', () => ({ default: 'TimePickerPanel' }));
vi.mock('./stopwatchStore', () => ({ fetchStudySessionsBetween: mocks.fetch, loadRunningStopwatch: mocks.running }));
vi.mock('./studyCalendar', () => ({ formatClockHhMm: () => '10:00' }));
vi.mock('./confirm', () => ({ alert: mocks.alert }));
import SessionEditorSheet, { newEntrySpan, wheelStartMs, type SessionEditorInitial } from '../components/stopwatch/SessionEditorSheet';
let renderer: TestRenderer.ReactTestRenderer;
const save = vi.fn();
const close = vi.fn();
const T0 = 1_800_000_000_000;
const mount = (initial: SessionEditorInitial | null = null) => act(() => {
    renderer = TestRenderer.create(React.createElement(SessionEditorSheet, {
        visible: true, initial, defaultChoice: { subject: 'Anatomi', kind: 'pass', pass: 1 }, recentSubjects: [], passOf: () => 1, onClose: close, onSave: save,
    }));
});
const prepareNew = () => {
    act(() => renderer.root.findAllByType('SelectRow' as any).find((row) => row.props.label === 'Çalışma başlangıcı')!.props.onPress());
    act(() => renderer.root.findByType('AppSheet' as any).props.overlay.props.onConfirm(T0));
};
const button = () => renderer.root.findByType('Button' as any);
beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
beforeEach(() => {
    vi.useFakeTimers(); vi.setSystemTime(T0 + 3_600_000);
    mocks.fetch.mockReset().mockReturnValue([]); mocks.running.mockReset().mockReturnValue(null); mocks.alert.mockReset();
    save.mockReset(); close.mockReset();
});
afterEach(() => { if (renderer) act(() => renderer.unmount()); vi.useRealTimers(); });
it('keeps a previously stored short session editable without reinterpreting its duration', async () => {
    const initial: SessionEditorInitial = { recordId: 42, subject: 'Anatomi', kind: 'pass', pass: 1, startMs: T0, endMs: T0 + 180_000, studyMs: 120_123, breakMs: 0, breakCount: 0, note: '' };
    mount(initial);
    expect(button().props.disabled).toBe(false);
    await act(async () => { await button().props.onPress(); });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ studyMs: 120_123, startMs: T0, endMs: T0 + 180_000 }), 42);
});
it('does not save when other sessions cannot be checked for overlap', async () => {
    mount(); prepareNew(); mocks.fetch.mockImplementation(() => { throw new Error('read failed'); });
    await act(async () => { await button().props.onPress(); });
    expect(save).not.toHaveBeenCalled();
    expect(mocks.alert).toHaveBeenCalledWith('Kaydedilemedi', expect.any(String));
});
it('saves only once and prevents dismissing the form while its durable write is pending', async () => {
    let finish!: () => void;
    save.mockReturnValue(new Promise<void>((resolve) => { finish = resolve; }));
    mount(); prepareNew(); let first!: Promise<void>;
    act(() => { first = button().props.onPress(); void button().props.onPress(); });
    expect(save).toHaveBeenCalledOnce();
    expect(button().props.disabled).toBe(true);
    act(() => renderer.root.findByType('AppSheet' as any).props.onClose());
    expect(close).not.toHaveBeenCalled();
    await act(async () => { finish(); await first; });
    expect(button().props.disabled).toBe(false);
});


it('keeps a measured recording editable when its span exceeds the manual-entry limit or the clock moved back', async () => {
    const initial: SessionEditorInitial = { recordId: 43, subject: 'Anatomi', kind: 'pass', pass: 1, startMs: T0, endMs: T0 + 30 * 3_600_000, studyMs: 30 * 3_600_000 - 123, breakMs: 0, breakCount: 0, note: '' };
    mount(initial);
    expect(button().props.disabled).toBe(false);
    await act(async () => { await button().props.onPress(); });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ studyMs: initial.studyMs, startMs: initial.startMs, endMs: initial.endMs }), 43);
});

it('opens a new entry as the hour just ended, with nothing to correct (L2)', () => {
    mount();
    expect(button().props.disabled).toBe(false);
    const rows = renderer.root.findAllByType('SelectRow' as any).map((row) => row.props.label);
    expect(rows).toContain('Çalışma başlangıcı');
    expect(newEntrySpan(T0 + 3_600_000 + 30_000)).toEqual({ startMs: T0, endMs: T0 + 3_600_000 });
});

it('offers wheels from 24 hours back for a new entry, and from the session\'s own day for an edit (L3)', () => {
    const now = T0 + 3_600_000;
    expect(wheelStartMs(null, now)).toBe(now - 86_400_000);
    const old = now - 3 * 86_400_000;
    const midnight = new Date(old); midnight.setHours(0, 0, 0, 0);
    expect(wheelStartMs(old, now)).toBe(midnight.getTime());
});

it('lets the start of a session older than 24 hours be corrected (A2)', async () => {
    const start = T0 - 3 * 86_400_000;
    const initial: SessionEditorInitial = { recordId: 44, subject: 'Anatomi', kind: 'pass', pass: 1, startMs: start, endMs: start + 7_200_000, studyMs: 7_200_000, breakMs: 0, breakCount: 0, note: '' };
    mount(initial);
    act(() => renderer.root.findAllByType('SelectRow' as any).find((row) => row.props.label === 'Çalışma başlangıcı')!.props.onPress());
    act(() => renderer.root.findByType('AppSheet' as any).props.overlay.props.onConfirm(start + 1_800_000));
    expect(button().props.disabled).toBe(false);
    await act(async () => { await button().props.onPress(); });
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ startMs: start + 1_800_000, endMs: start + 7_200_000, studyMs: 5_400_000 }), 44);
});

it('opens a new entry on free time, before the running stopwatch', () => {
    const now = T0 + 3_600_000;
    mocks.running.mockReturnValue({ subject: 'Patoloji', startedAtMs: now - 1_800_000 });
    expect(newEntrySpan(now)).toEqual({ startMs: now - 5_400_000, endMs: now - 1_800_000 });
    mocks.running.mockImplementation(() => { throw new Error('read failed'); });
    expect(newEntrySpan(now)).toEqual({ startMs: T0, endMs: now });
});

it('keeps the break count and the break time in step over zero, and shows the study time left', () => {
    mount();
    const row = (label: string) => renderer.root.findAllByType('ValueRow' as any).find((item) => item.props.label === label)!;
    const stepper = (label: string) => row(label).findByType('Stepper' as any).props;
    expect(row('Çalışma süresi').props.value).toBe('1 sa');
    act(() => stepper('Toplam mola süresi').onIncrement());
    expect(stepper('Mola sayısı').value).toBe('1');
    expect(row('Çalışma süresi').props.value).toBe('59 dk');
    expect(button().props.disabled).toBe(false);
    act(() => stepper('Mola sayısı').onDecrement());
    expect(stepper('Toplam mola süresi').value).toBe('00:00');
    expect(row('Çalışma süresi').props.value).toBe('1 sa');
});

it('closes the subject list once a subject is chosen', () => {
    mount();
    act(() => renderer.root.findAllByType('SelectRow' as any).find((item) => item.props.label === 'Ders seç')!.props.onPress());
    act(() => renderer.root.findByType('AppSheet' as any).props.overlay.props.onSelect('Patoloji'));
    expect(renderer.root.findByType('AppSheet' as any).props.overlay).toBeNull();
    expect(renderer.root.findAllByType('SelectRow' as any)[0].props.value).toBe('Patoloji');
});

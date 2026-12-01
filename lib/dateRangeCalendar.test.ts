import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ english: false }));
vi.mock('react-native', () => ({
    StyleSheet: { create: (styles: unknown) => styles, hairlineWidth: 0.5 },
    View: 'View', TouchableOpacity: 'TouchableOpacity', ActivityIndicator: 'ActivityIndicator', Platform: { OS: 'ios', select: (options: Record<string, unknown>) => options.ios ?? options.default },
}));
vi.mock('../components/AppText', () => ({ Text: 'Text' }));
vi.mock('../components/PressableScale', () => ({ default: 'PressableScale' }));
vi.mock('../components/ui/icons', () => ({ BackIcon: 'BackIcon', ForwardIcon: 'ForwardIcon', CloseIcon: 'CloseIcon' }));
vi.mock('../constants/theme', () => ({
    Spacing: { xxs: 2, xs: 4, s6: 6, sm: 8, md: 12, lg: 16 },
    FontSize: { xs: 11, sm: 12, md: 14, lg: 16, xl: 18 },
    BorderRadius: { sm: 8, md: 12, lg: 16, full: 999 }, Shadows: { sm: {}, lg: {} },
    useThemeColors: () => ({ accent: 'teal', accentLight: 'lightTeal', onAccent: 'white', bgInput: 'input', textPrimary: 'ink', textSecondary: 'grey', textMuted: 'muted', border: 'line' }),
}));
vi.mock('../hooks/useI18n', () => ({ useI18n: () => ({
    l: (tr: string, en: string) => env.english ? en : tr,
    localeTag: env.english ? 'en-US' : 'tr-TR',
}) }));
vi.mock('./db', () => ({ getDB: () => { throw new Error('Calendar picker must not query the database'); } }));
vi.mock('./bkaCatalog', () => ({ getBkaCatalogRootDeckName: () => null }));
vi.mock('./stopwatchStore', () => ({ fetchStudySessionsBetween: () => [] }));

import { DateRangeCalendar } from '../components/ui/DateRangeCalendar';
import { ymdToLocalDayNumber } from './ankiState';

const day = (ymd: string) => ymdToLocalDayNumber(ymd, Number.NaN);
const range = { startDayNumber: day('2026-10-05'), endDayNumber: day('2026-10-11') };
const todayDayNumber = day('2026-11-24');
const onApply = vi.fn();
let renderer: TestRenderer.ReactTestRenderer | undefined;

function render(initialEndpoint?: 'start' | 'end') {
    act(() => { renderer = TestRenderer.create(React.createElement(DateRangeCalendar, { range, todayDayNumber, onApply, initialEndpoint })); });
}
function button(label: string): ReactTestInstance {
    return renderer!.root.find((node) => node.type as unknown === 'TouchableOpacity' && node.props.accessibilityLabel === label);
}
function press(label: string) { act(() => { button(label).props.onPress(); }); }
function choose(ymd: string) {
    const label = new Intl.DateTimeFormat(env.english ? 'en-US' : 'tr-TR', {
        day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', timeZone: 'UTC',
    }).format(new Date(`${ymd}T12:00:00Z`));
    press(label);
}
const flat = (style: unknown): Record<string, unknown> => Object.assign({}, ...(Array.isArray(style) ? style : [style]).filter(Boolean));
const footprint = () => renderer!.root.findAll((node) => node.type as unknown === 'View' && typeof node.props.style?.height === 'number' && !Array.isArray(node.props.style))[0]!.props.style.height;

beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(() => {
    if (renderer) act(() => renderer!.unmount());
    renderer = undefined;
    env.english = false;
    onApply.mockReset();
});

describe('DateRangeCalendar', () => {
    it('opens on the requested end date and preserves the start when editing only the end', () => {
        render('end');
        expect(button('Bitiş tarihi seç').props['aria-pressed']).toBe(true);
        choose('2026-10-15');
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: day('2026-10-05'), endDayNumber: day('2026-10-15') });
    });

    it('keeps partial and complete draft choices local until Apply', () => {
        render();
        expect(onApply).not.toHaveBeenCalled();
        choose('2026-10-08');
        expect(button('Uygula').props.disabled).toBe(true);
        expect(button('Bitiş tarihi seç').props['aria-pressed']).toBe(true);
        // Even an accidentally dispatched callback cannot commit an incomplete draft.
        press('Uygula');
        expect(onApply).not.toHaveBeenCalled();
        choose('2026-10-09');
        expect(button('Uygula').props.disabled).toBe(false);
        expect(onApply).not.toHaveBeenCalled();
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: day('2026-10-08'), endDayNumber: day('2026-10-09') });
    });

    it('allows one day as both endpoints', () => {
        render();
        choose('2026-10-08');
        choose('2026-10-08');
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: day('2026-10-08'), endDayNumber: day('2026-10-08') });
    });

    it('treats a reverse end choice as a new start and waits for its end', () => {
        render();
        choose('2026-10-20');
        choose('2026-10-10');
        expect(button('Uygula').props.disabled).toBe(true);
        expect(button('Başlangıç tarihi seç').props.accessibilityValue.text).toContain('10');
        choose('2026-10-12');
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: day('2026-10-10'), endDayNumber: day('2026-10-12') });
    });

    it('uses Today in the same endpoint flow and navigates to its month', () => {
        render();
        press('Bugün');
        expect(button('Uygula').props.disabled).toBe(true);
        choose('2026-11-25');
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: todayDayNumber, endDayNumber: day('2026-11-25') });
    });

    it('keeps one height whether a month spans four, five or six weeks', () => {
        // October 2026 spans five weeks; February 2027 four; March 2027 five; August 2027 six.
        render();
        const height = footprint();
        expect(height).toBe(6 * 44 + 28);
        for (let step = 0; step < 10; step += 1) {
            press('Sonraki takvim dönemi');
            expect(footprint()).toBe(height);
        }
    });

    it('spreads a shorter month\'s weeks over the six-week height, each day still a touch target', () => {
        render();
        const days = () => renderer!.root.findAll((node) => node.type as unknown === 'TouchableOpacity' && /2026|2027/.test(String(node.props.accessibilityLabel ?? '')));
        // October 2026 spans five weeks: 264 points over five rows leaves 8.8 points between them.
        const style = flat(days()[0]!.props.style);
        expect(style.height).toBe(44);
        expect((style.marginVertical as number) * 2 + 44).toBeCloseTo((6 * 44) / 5);
    });

    it('navigates month and year grids without committing or changing the starting footprint', () => {
        render();
        const height = footprint();
        press('Ay seç');
        expect(footprint()).toBe(height);
        expect(button('Ekim').props['aria-pressed']).toBe(true);
        press('Yıl seç');
        expect(footprint()).toBe(height);
        press('Sonraki takvim dönemi');
        press('2028');
        press('Şubat');
        choose('2028-02-29');
        expect(onApply).not.toHaveBeenCalled();
        choose('2028-02-29');
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: day('2028-02-29'), endDayNumber: day('2028-02-29') });
    });

    it('edits either endpoint and crosses year boundaries with the period arrows', () => {
        render();
        press('Ay seç');
        press('Aralık');
        choose('2026-12-31');
        press('Sonraki takvim dönemi');
        choose('2027-01-02');
        press('Bitiş tarihi seç');
        choose('2027-01-03');
        press('Uygula');
        expect(onApply).toHaveBeenCalledExactlyOnceWith({ startDayNumber: day('2026-12-31'), endDayNumber: day('2027-01-03') });
    });

    it('exposes English names and selected range dates with touch-size day rows', () => {
        env.english = true;
        render();
        expect(button('Apply').props.disabled).toBe(false);
        expect(button('Choose month').props['aria-expanded']).toBe(false);
        const dates = renderer!.root.findAll((node) => node.type as unknown === 'TouchableOpacity' && node.props.accessibilityHint === 'Choose the start date');
        expect(dates).toHaveLength(31);
        expect(dates.filter((node) => node.props['aria-pressed'])).toHaveLength(7);
        dates.forEach((node) => {
            expect(flat(node.props.style).height).toBeGreaterThanOrEqual(44);
            expect(node.props.hitSlop.left).toBeGreaterThan(0);
        });
        expect(button('Choose start date').props.accessibilityValue.text).toBe('Oct 5, 2026');
    });
});

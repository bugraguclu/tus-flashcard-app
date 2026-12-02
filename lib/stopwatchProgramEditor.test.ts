// The program editor's rows: labels that stay on one line at phone width, and the fixed mode's
// "Başa döner" time, as TUSBuddy shows it.
import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ StyleSheet: { create: (styles: unknown) => styles }, View: 'View' }));
vi.mock('../constants/theme', () => ({ Spacing: new Proxy({}, { get: () => 8 }), useThemeColors: () => new Proxy({}, { get: () => '#000' }) }));
vi.mock('../hooks/useI18n', () => ({ useI18n: () => ({ l: (tr: string) => tr, locale: 'tr' }) }));
vi.mock('../components/AppText', () => ({ Text: 'Text' }));
vi.mock('../components/ui/Button', () => ({ Button: 'Button' }));
vi.mock('../components/ui/Card', () => ({ Card: 'Card' }));
vi.mock('../components/ui/Choice', () => ({ SegmentedControl: 'SegmentedControl' }));
vi.mock('../components/ui/Rows', () => ({ ValueRow: 'ValueRow' }));
vi.mock('../components/ui/Feedback', () => ({ ProgressBar: 'ProgressBar' }));
vi.mock('../components/ui/tokens', () => ({ Type: { bodyStrong: {} } }));
vi.mock('../components/ui/Stepper', () => ({ Stepper: 'Stepper' }));

import StopwatchProgramEditor from '../components/stopwatch/StopwatchProgramEditor';
import { formatClockHhMm } from './studyCalendar';
import type { StopwatchProgram } from './stopwatchProgram';

const START = new Date(2026, 11, 2, 9, 0).getTime();

function rows(program: StopwatchProgram): ReactTestInstance[] {
    let renderer: TestRenderer.ReactTestRenderer | undefined;
    act(() => {
        renderer = TestRenderer.create(React.createElement(StopwatchProgramEditor, { program, onChange: () => {}, startMs: START }));
    });
    return renderer!.root.findAll((node) => (node.type as unknown) === 'ValueRow');
}

describe('StopwatchProgramEditor', () => {
    it('keeps every block label on one line, letting the stepper wrap under it instead', () => {
        const found = rows({ mode: 'sessions', studyMinutes: [50, 40], breakMinutes: [10] });
        const blocks = found.filter((row) => row.props.children);
        expect(blocks.map((row) => row.props.label)).toEqual(['1. Çalışma', 'Mola', '2. Çalışma']);
        expect(blocks.every((row) => row.props.wrapControl === true)).toBe(true);
    });

    it('says at what time a fixed program returns to its start', () => {
        const found = rows({ mode: 'fixed', studyMinutes: [50], breakMinutes: [10] });
        const repeat = found.find((row) => row.props.label === 'Başa döner')!;
        expect(repeat.props.summary).toBe(`${formatClockHhMm(START + 60 * 60_000)} · Durdurana kadar tekrar eder.`);
    });
});

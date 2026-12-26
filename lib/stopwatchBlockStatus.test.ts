import { describe, expect, it } from 'vitest';
import { pauseStopwatch, resumeStopwatch, startStopwatch } from './stopwatch';
import { blockStatusText, runningBlock } from './stopwatchBlockStatus';
import { blockProgress } from './stopwatchDisplay';
import type { StopwatchProgram } from './stopwatchProgram';

const T0 = 1_800_000_000_000;
const MINUTE = 60_000;
const prefs = { focusMinutes: 50, breakMinutes: 10 };
const heroOf = (state: ReturnType<typeof startStopwatch>, minutes: number) => runningBlock(state, prefs, T0 + minutes * MINUTE, 'tr').status?.hero;

describe('the running block in words', () => {
    it('counts down to the break, then says how far past it the study is', () => {
        const fixed = startStopwatch('Anatomi', 1, T0, 'pass', { mode: 'fixed', studyMinutes: [60], breakMinutes: [15] });
        expect(heroOf(fixed, 0)).toBe('Molaya 1 sa');
        expect(heroOf(fixed, 40)).toBe('Molaya 20 dk');
        expect(heroOf(fixed, 59.5)).toBe('Molaya 1 dk');
        expect(heroOf(fixed, 60)).toBe('Mola zamanı');
        expect(heroOf(fixed, 125)).toBe('Mola zamanı · 1 sa 5 dk aşıldı');
    });

    it('says what is left of a break and how far it has run over', () => {
        const paused = pauseStopwatch(startStopwatch('Anatomi', 1, T0, 'pass', { mode: 'fixed', studyMinutes: [60], breakMinutes: [15] }), T0 + 60 * MINUTE);
        expect(heroOf(paused, 65)).toBe('10 dk kaldı');
        expect(heroOf(paused, 78)).toBe('3 dk aşıldı');
        expect(runningBlock(paused, prefs, T0 + 78 * MINUTE, 'tr').status?.card).toBe('Mola aşımı: 3 dk');
    });

    it('names the end of an ordered program on its last session, which no break follows', () => {
        const program: StopwatchProgram = { mode: 'sessions', studyMinutes: [30, 30], breakMinutes: [10] };
        const started = startStopwatch('Anatomi', 1, T0, 'pass', program);
        expect(heroOf(started, 10)).toBe('Molaya 20 dk');
        const second = resumeStopwatch(pauseStopwatch(started, T0 + 30 * MINUTE), T0 + 40 * MINUTE);
        expect(runningBlock(second, prefs, T0 + 50 * MINUTE, 'tr')).toMatchObject({ programIndex: 1, status: { hero: 'Programın bitmesine 20 dk' } });
        expect(heroOf(second, 75)).toBe('Program tamamlandı · 5 dk aşıldı');
    });

    it('gives a break taken after every planned one its own length', () => {
        const program: StopwatchProgram = { mode: 'sessions', studyMinutes: [30, 30], breakMinutes: [10] };
        const second = resumeStopwatch(pauseStopwatch(startStopwatch('Anatomi', 1, T0, 'pass', program), T0 + 30 * MINUTE), T0 + 40 * MINUTE);
        const extra = pauseStopwatch(second, T0 + 70 * MINUTE);
        expect(heroOf(extra, 73)).toBe('7 dk kaldı');
    });

    it('says nothing in free mode, and speaks English too', () => {
        expect(runningBlock(startStopwatch('Anatomi', 1, T0, 'pass', { mode: 'free', studyMinutes: [60], breakMinutes: [15] }), prefs, T0 + MINUTE, 'tr').status).toBeNull();
        expect(blockStatusText(blockProgress(40 * MINUTE, 60), 'break', 'en')?.hero).toBe('Break in 20 min');
        expect(blockStatusText(blockProgress(63 * MINUTE, 60), 'end', 'en')?.card).toBe('Program complete · 3 min over');
    });
});

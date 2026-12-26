import { describe, expect, it } from 'vitest';
import { CHART_ENTRANCE_MS, CHART_MAX_LAYERS, chartEntranceVerdict, chartEntranceWindow, chartLayers } from './chartEntrance';
import { CHART_STAGGER_MAX_MS, MotionDuration } from './motion';

describe('chart entrance timing', () => {
    it('finishes within 450 ms however many bars there are', () => {
        expect(CHART_ENTRANCE_MS).toBe(MotionDuration.chartBar + CHART_STAGGER_MAX_MS);
        expect(CHART_ENTRANCE_MS).toBeLessThanOrEqual(450);
        for (const count of [1, 2, 7, 12, 40]) {
            for (let index = 0; index < count; index += 1) {
                const { start, end } = chartEntranceWindow(index, count);
                expect(start).toBeGreaterThanOrEqual(0);
                expect(end).toBeLessThanOrEqual(1);
                expect((end - start) * CHART_ENTRANCE_MS).toBeCloseTo(MotionDuration.chartBar);
            }
        }
    });

    it('starts neighbours 20 ms apart while they are few and squeezes the steps when they are many', () => {
        const delay = (index: number, count: number) => chartEntranceWindow(index, count).start * CHART_ENTRANCE_MS;
        expect(delay(0, 4)).toBe(0);
        expect(delay(1, 4)).toBeCloseTo(20);
        expect(delay(3, 4)).toBeCloseTo(60);
        expect(delay(CHART_MAX_LAYERS - 1, CHART_MAX_LAYERS)).toBeCloseTo(CHART_STAGGER_MAX_MS);
        // A lone bar has no neighbour to wait for.
        expect(delay(0, 1)).toBe(0);
    });
});

describe('chartLayers', () => {
    it('gives every bar its own layer up to the limit', () => {
        expect(chartLayers(3)).toEqual([{ first: 0, last: 0 }, { first: 1, last: 1 }, { first: 2, last: 2 }]);
        expect(chartLayers(0)).toEqual([]);
    });

    it('covers hundreds of bars once each, in order, with a dozen even layers', () => {
        for (const count of [13, 24, 53, 365, 1000]) {
            const layers = chartLayers(count);
            expect(layers).toHaveLength(CHART_MAX_LAYERS);
            expect(layers.flatMap(({ first, last }) => Array.from({ length: last - first + 1 }, (_, i) => first + i)))
                .toEqual(Array.from({ length: count }, (_, i) => i));
            const sizes = layers.map(({ first, last }) => last - first + 1);
            expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
        }
    });
});

describe('chartEntranceVerdict', () => {
    it('waits below the fold and plays once 48 points of the chart are in view', () => {
        expect(chartEntranceVerdict(900, 176, 844)).toBe('wait');
        expect(chartEntranceVerdict(844 - 43, 176, 844)).toBe('wait');
        expect(chartEntranceVerdict(844 - 44, 176, 844)).toBe('play');
        expect(chartEntranceVerdict(200, 176, 844)).toBe('play');
        // A long list of decks starts at its first rows, a bar 12 points high at a quarter of it.
        expect(chartEntranceVerdict(844 - 48, 3000, 844)).toBe('play');
        expect(chartEntranceVerdict(844 - 3, 12, 844)).toBe('play');
        // Scrolled partly past the top, it can still be seen.
        expect(chartEntranceVerdict(-100, 176, 844)).toBe('play');
    });

    it('never leaves the bars hidden when the chart was passed or could not be measured', () => {
        expect(chartEntranceVerdict(-400, 176, 844)).toBe('skip');
        expect(chartEntranceVerdict(NaN, 176, 844)).toBe('skip');
        expect(chartEntranceVerdict(undefined as unknown as number, 176, 844)).toBe('skip');
        expect(chartEntranceVerdict(0, 0, 844)).toBe('skip');
        expect(chartEntranceVerdict(100, 176, 0)).toBe('skip');
    });
});

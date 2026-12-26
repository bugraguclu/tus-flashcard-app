/**
 * The entrance of a statistics chart as plain numbers: which bars move together, when each group
 * starts, and when the chart has come far enough into view for the learner to see it happen.
 * `hooks/useChartEntrance.ts` plays it on the layers of `components/stats/ChartEntrance.tsx`.
 */
import { CHART_STAGGER_MAX_MS, CHART_STAGGER_STEP_MS, MotionDuration } from './motion';

/** The whole entrance, first bar to last. One linear clock of this length drives every bar. */
export const CHART_ENTRANCE_MS = MotionDuration.chartBar + CHART_STAGGER_MAX_MS;
/**
 * The most layers a chart's bars are split into. A year of days is hundreds of bars; neighbours
 * share a layer, so the entrance moves a dozen views whatever the chart holds.
 */
export const CHART_MAX_LAYERS = 12;

export interface ChartLayer {
    /** First and last bucket drawn in the layer. */
    first: number;
    last: number;
}

/** Neighbouring buckets grouped into at most `maxLayers` layers of nearly equal size. */
export function chartLayers(count: number, maxLayers: number = CHART_MAX_LAYERS): ChartLayer[] {
    const layers = Math.min(Math.max(0, Math.floor(count)), Math.max(1, maxLayers));
    return Array.from({ length: layers }, (_, index) => ({
        first: Math.floor((index * count) / layers),
        last: Math.floor(((index + 1) * count) / layers) - 1,
    }));
}

/** The part of the 0…1 clock in which the layer (or row) at `index` of `count` grows. */
export function chartEntranceWindow(index: number, count: number): { start: number; end: number } {
    const step = Math.min(CHART_STAGGER_STEP_MS, CHART_STAGGER_MAX_MS / Math.max(1, count - 1));
    const delay = Math.min(Math.max(0, index) * step, CHART_STAGGER_MAX_MS);
    return { start: delay / CHART_ENTRANCE_MS, end: (delay + MotionDuration.chartBar) / CHART_ENTRANCE_MS };
}

/** This much of a chart, in points, is enough of it on screen to start… */
const VISIBLE_POINTS = 48;
/** …or this share of a chart too low for that. */
const VISIBLE_SHARE = 0.25;

/**
 * What a chart that has not entered yet does at its place in the window: `wait` below the fold,
 * `play` once its top is in view, and `skip` (stand there finished) when it was scrolled past, or
 * when its place is not known: bars must never stay hidden because a measurement failed.
 */
export function chartEntranceVerdict(top: number, height: number, windowHeight: number): 'wait' | 'play' | 'skip' {
    if (![top, height, windowHeight].every(Number.isFinite) || height <= 0 || windowHeight <= 0) return 'skip';
    if (top + height <= 0) return 'skip';
    return windowHeight - top >= Math.min(VISIBLE_POINTS, height * VISIBLE_SHARE) ? 'play' : 'wait';
}

// The bar chart's entrance: it waits for the learner to reach the chart, plays once, never draws a
// bar again on the way, and does not play at all under Reduce Motion.
import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
    y: 1000,
    reduceMotion: false,
    timings: [] as Array<{ config: Record<string, unknown>; finish: () => void }>,
}));

vi.mock('react-native', () => {
    class AnimatedValue {
        interpolate = (config: unknown) => config;
        stopAnimation = () => {};
    }
    return {
        Platform: { OS: 'ios', select: (spec: any) => spec.ios ?? spec.default },
        StyleSheet: { create: (styles: unknown) => styles, hairlineWidth: 0.5 },
        Animated: {
            Value: AnimatedValue,
            View: 'Animated.View',
            timing: (_value: unknown, config: Record<string, unknown>) => ({
                start: (done?: () => void) => { h.timings.push({ config, finish: () => done?.() }); },
            }),
        },
        Easing: { linear: (t: number) => t, bezier: () => (t: number) => t },
        View: 'View',
        PanResponder: { create: () => ({ panHandlers: {} }) },
        useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
        useColorScheme: () => 'light',
    };
});
vi.mock('expo-haptics', () => ({ selectionAsync: vi.fn() }));
vi.mock('../hooks/useReduceMotion', () => ({ useReduceMotion: () => h.reduceMotion }));
vi.mock('../components/AppText', () => ({ Text: 'Text' }));
vi.mock('../components/SideDragArea', () => ({
    SIDE_DRAG_IS_NATIVE: true,
    default: ({ children, ...props }: any) => React.createElement('SideDragArea', props, children),
}));

import StatsBarChart from '../components/stats/StatsBarChart';
import { ChartEntranceProvider, type ChartEntranceScope } from '../hooks/useChartEntrance';
import { CHART_ENTRANCE_MS, CHART_MAX_LAYERS } from './chartEntrance';

beforeAll(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
});
beforeEach(() => {
    h.y = 1000;
    h.reduceMotion = false;
    h.timings = [];
});

const pointsOf = (count: number, value = 5) => Array.from({ length: count }, (_, index) => ({
    label: `G${index}`, detail: `Gün ${index}`, values: [value, value],
}));

function mountChart(count: number) {
    const checks = new Set<() => void>();
    const scope: ChartEntranceScope = {
        subscribe: (check) => { checks.add(check); return () => { checks.delete(check); }; },
        check: () => checks.forEach((check) => check()),
    };
    const chart = (points = pointsOf(count)) => React.createElement(ChartEntranceProvider, {
        value: scope,
        children: React.createElement(StatsBarChart, {
            points,
            series: [{ key: 'a', label: 'A', color: '#111' }, { key: 'b', label: 'B', color: '#222' }],
            summary: { title: 'Toplam', value: '10' },
            formatValue: String,
            emptyTitle: 'Boş',
            accessibilityLabel: 'Grafik',
        }),
    });
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => {
        tree = TestRenderer.create(chart(), {
            createNodeMock: () => ({
                measureInWindow: (done: (...frame: number[]) => void) => done(16, h.y, 358, 176),
            }),
        });
    });
    act(() => {
        tree.root.findByType('SideDragArea' as any).props.onLayout({ nativeEvent: { layout: { width: 358 } } });
    });
    const host = (name: string) => tree.root.findAll((node: ReactTestInstance) => (node.type as unknown) === name);
    const transforms = () => host('Animated.View').map((node) => Object.assign({}, ...[node.props.style].flat().filter(Boolean)).transform);
    return { tree, chart, scope, checks, host, transforms };
}

describe('statistics chart entrance', () => {
    it('draws the axis at once and holds the bars at the baseline until the chart is in view', () => {
        const { scope, host, transforms, checks } = mountChart(24);
        expect(host('SvgText').length).toBeGreaterThan(0);
        expect(h.timings).toHaveLength(0);
        expect(transforms()).toHaveLength(CHART_MAX_LAYERS);
        expect(transforms().every((transform) => transform[0].scaleY.outputRange[0] === 0)).toBe(true);

        act(() => scope.check());
        expect(h.timings).toHaveLength(0);

        h.y = 600;
        act(() => scope.check());
        expect(h.timings).toHaveLength(1);
        expect(h.timings[0].config).toMatchObject({ toValue: 1, duration: CHART_ENTRANCE_MS, useNativeDriver: true });
        // It no longer listens to the scroll.
        expect(checks.size).toBe(0);
    });

    it('plays once: not on another scroll, a selection or a change of period', () => {
        h.y = 300;
        const { tree, chart, scope, transforms, host } = mountChart(30);
        expect(h.timings).toHaveLength(1);
        act(() => h.timings[0].finish());
        expect(transforms().every((transform) => transform === undefined)).toBe(true);

        act(() => scope.check());
        act(() => {
            host('SideDragArea')[0].props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } });
        });
        act(() => tree.update(chart(pointsOf(7, 9))));
        expect(h.timings).toHaveLength(1);
        expect(transforms()).toEqual(Array(7).fill(undefined));
    });

    it('shows the finished chart from the first frame under Reduce Motion', () => {
        h.reduceMotion = true;
        const { transforms } = mountChart(24);
        expect(transforms()).toEqual(Array(CHART_MAX_LAYERS).fill(undefined));
        expect(h.timings).toHaveLength(0);
    });

    it('shows a chart that was scrolled past without playing', () => {
        h.y = -900;
        const { transforms } = mountChart(24);
        expect(h.timings).toHaveLength(0);
        expect(transforms()).toEqual(Array(CHART_MAX_LAYERS).fill(undefined));
    });

    it('draws every bar exactly once, however it is split into layers', () => {
        for (const count of [7, 365]) {
            const { host, tree } = mountChart(count);
            // Both series of a bucket: a plain piece below and one on top, square when it is thin.
            expect(host('Rect').length + host('Path').length).toBe(count * 2);
            act(() => tree.unmount());
        }
    });
});

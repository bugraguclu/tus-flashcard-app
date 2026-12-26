import React, { useMemo } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import Svg from 'react-native-svg';
import type { ChartEntrance } from '../../hooks/useChartEntrance';
import { chartEntranceWindow, chartLayers } from '../../lib/chartEntrance';
import { easedWindow } from '../../lib/motion';

interface GrowInProps {
    entrance: ChartEntrance;
    /** Position in the stagger, of `count`. */
    index: number;
    count: number;
    /** `up` grows from the bottom edge, `right` from the left one. */
    direction: 'up' | 'right';
    style?: StyleProp<ViewStyle>;
    children?: React.ReactNode;
}

/** Content that grows from the edge its values are measured from. */
export function GrowIn({ entrance: { clock, settled }, index, count, direction, style, children }: GrowInProps) {
    const progress = useMemo(() => {
        const { start, end } = chartEntranceWindow(index, count);
        return clock.interpolate({ ...easedWindow(start, end), extrapolate: 'clamp' });
    }, [clock, index, count]);
    return (
        <Animated.View
            style={[style, !settled && {
                transformOrigin: direction === 'up' ? 'bottom' : 'left',
                transform: [direction === 'up' ? { scaleY: progress } : { scaleX: progress }],
            }]}
        >
            {children}
        </Animated.View>
    );
}

interface ChartBarsProps {
    entrance: ChartEntrance;
    count: number;
    /** Left edge of the first bucket and the width of each. */
    plotLeft: number;
    step: number;
    /** Distance from the top of the chart to its baseline. */
    baseline: number;
    /** SVG of one bucket's bar, in the chart's own coordinates. */
    renderBar: (index: number) => React.ReactNode;
}

/** Room beside a layer for a bar a little wider than its bucket. */
const LAYER_OVERHANG = 2;

/**
 * A chart's bars, laid over an Svg that holds its axis, grid and labels. They are drawn once, in
 * a few layers of neighbours that end on the baseline, and the entrance scales the layers; no
 * bar is drawn again on the way.
 */
export function ChartBars({ entrance, count, plotLeft, step, baseline, renderBar }: ChartBarsProps) {
    const layers = useMemo(() => chartLayers(count), [count]);
    return layers.map(({ first, last }, index) => {
        // Whole points, so the layer sits on the pixel grid and its bars are as sharp as in one Svg.
        const left = Math.floor(plotLeft + first * step) - LAYER_OVERHANG;
        const width = Math.ceil(plotLeft + (last + 1) * step) + LAYER_OVERHANG - left;
        return (
            <GrowIn
                key={index}
                entrance={entrance}
                index={index}
                count={layers.length}
                direction="up"
                style={{ position: 'absolute', left, top: 0, width, height: baseline }}
            >
                <Svg width={width} height={baseline} viewBox={`${left} 0 ${width} ${baseline}`}>
                    {Array.from({ length: last - first + 1 }, (_, offset) => renderBar(first + offset))}
                </Svg>
            </GrowIn>
        );
    });
}

/**
 * Content uncovered from left to right, for a line that would look stretched if it were scaled.
 * The window slides in while its content slides back by as much, so the content itself stands
 * still.
 */
export function WipeIn({ entrance: { clock, settled }, width, children }: {
    entrance: ChartEntrance;
    width: number;
    children: React.ReactNode;
}) {
    const [cover, hold] = useMemo(() => {
        const { inputRange, outputRange } = easedWindow(0, 1);
        const slide = (from: number) => clock.interpolate({
            inputRange,
            outputRange: outputRange.map((share) => from * (1 - share)),
            extrapolate: 'clamp',
        });
        return [slide(-width), slide(width)];
    }, [clock, width]);
    const fill = { position: 'absolute', left: 0, top: 0, bottom: 0, width } as const;
    return (
        <Animated.View style={[fill, { overflow: 'hidden' }, !settled && { transform: [{ translateX: cover }] }]}>
            <Animated.View style={[fill, !settled && { transform: [{ translateX: hold }] }]}>{children}</Animated.View>
        </Animated.View>
    );
}

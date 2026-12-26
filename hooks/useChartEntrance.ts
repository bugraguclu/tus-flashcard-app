import { createContext, useContext, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Animated, Easing, useWindowDimensions, type View } from 'react-native';
import { NATIVE_DRIVER } from '../constants/motion';
import { CHART_ENTRANCE_MS, chartEntranceVerdict } from '../lib/chartEntrance';
import { useReduceMotion } from './useReduceMotion';

/** Tells the charts in a scroll view that they may have come into view. */
export interface ChartEntranceScope {
    subscribe: (check: () => void) => () => void;
    /** Call on scroll and whenever the content moves; costs nothing once every chart has entered. */
    check: () => void;
}

const ChartEntranceContext = createContext<ChartEntranceScope | null>(null);
export const ChartEntranceProvider = ChartEntranceContext.Provider;

export function useChartEntranceScope(): ChartEntranceScope {
    const waiting = useRef(new Set<() => void>()).current;
    return useMemo(() => ({
        subscribe: (check) => {
            waiting.add(check);
            return () => { waiting.delete(check); };
        },
        check: () => { waiting.forEach((check) => check()); },
    }), [waiting]);
}

export interface ChartEntrance {
    /** The view whose place in the window decides when the entrance plays. */
    targetRef: RefObject<View | null>;
    /** Runs linearly from 0 to 1 over the entrance. */
    clock: Animated.Value;
    /** Nothing left to play: draw the chart plainly, without a transform. */
    settled: boolean;
}

/**
 * Plays a chart's entrance once, the first time the learner can see it. `ready` says the chart
 * has something to draw. New data in a chart that has entered is drawn at once: another period
 * has other buckets on another axis, so a bar on its way from one to the other would stand at
 * heights that mean nothing. Reduce Motion shows the finished chart from the start.
 */
export function useChartEntrance(ready: boolean): ChartEntrance {
    const reduceMotion = useReduceMotion();
    const scope = useContext(ChartEntranceContext);
    const { height: windowHeight } = useWindowDimensions();
    const windowHeightRef = useRef(windowHeight);
    windowHeightRef.current = windowHeight;
    const targetRef = useRef<View>(null);
    const clock = useRef(new Animated.Value(0)).current;
    const started = useRef(false);
    const [settled, setSettled] = useState(reduceMotion);

    useEffect(() => {
        if (!ready || settled) return undefined;
        // Reduce Motion was turned on, or the chart lost its data and got it back mid-entrance.
        if (reduceMotion || started.current) {
            setSettled(true);
            return undefined;
        }
        let live = true;
        let unsubscribe = () => {};
        const play = () => {
            started.current = true;
            unsubscribe();
            Animated.timing(clock, {
                toValue: 1,
                duration: CHART_ENTRANCE_MS,
                easing: Easing.linear,
                useNativeDriver: NATIVE_DRIVER,
                isInteraction: false,
            }).start(() => { if (live) setSettled(true); });
        };
        const check = () => {
            if (started.current) return;
            const target = targetRef.current;
            if (typeof target?.measureInWindow !== 'function') {
                setSettled(true);
                return;
            }
            target.measureInWindow((_x, y, _width, height) => {
                if (!live || started.current) return;
                const verdict = chartEntranceVerdict(y, height, windowHeightRef.current);
                if (verdict === 'play') play();
                else if (verdict === 'skip') setSettled(true);
            });
        };
        unsubscribe = scope?.subscribe(check) ?? unsubscribe;
        check();
        return () => {
            live = false;
            unsubscribe();
            clock.stopAnimation();
        };
    }, [clock, ready, reduceMotion, scope, settled]);

    return { targetRef, clock, settled: settled || reduceMotion };
}

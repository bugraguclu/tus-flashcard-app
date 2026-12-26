import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, type LayoutChangeEvent } from 'react-native';
import { NATIVE_DRIVER } from '../constants/motion';
import { LARGE_TITLE_DEFAULT_HEIGHT } from '../lib/collapsingTitle';

export interface CollapsingTitleBinding {
    /** For `ScreenHeader`'s `collapse`: the header fades its small title in as the large one leaves. */
    header: { scrollY: Animated.Value; largeTitleHeight: number };
    /** For `LargeTitle`'s `onLayout`, so the header knows how far the large title has to travel. */
    onLargeTitleLayout: (event: LayoutChangeEvent) => void;
    /**
     * Spread on the screen's `Animated.ScrollView`. Empty when the screen passes the scroll offset
     * it already tracks (pull-to-refresh's `scrollY`), whose own scroll props feed it.
     */
    scrollProps: Record<string, unknown>;
}

/**
 * Wires a screen's scroll view to its collapsing large title (`ScreenHeader` `collapse` +
 * `LargeTitle`). Pass `trackedScrollY` when the scroll view already reports its offset there.
 */
export function useCollapsingTitle(trackedScrollY?: Animated.Value): CollapsingTitleBinding {
    const ownScrollY = useRef(new Animated.Value(0)).current;
    const scrollY = trackedScrollY ?? ownScrollY;
    const [largeTitleHeight, setLargeTitleHeight] = useState(LARGE_TITLE_DEFAULT_HEIGHT);

    const onLargeTitleLayout = useCallback((event: LayoutChangeEvent) => {
        const height = Math.round(event.nativeEvent.layout.height);
        if (height > 0) setLargeTitleHeight((current) => (current === height ? current : height));
    }, []);

    const scrollProps = useMemo<Record<string, unknown>>(() => (trackedScrollY ? {} : {
        onScroll: Animated.event([{ nativeEvent: { contentOffset: { y: ownScrollY } } }], { useNativeDriver: NATIVE_DRIVER }),
        scrollEventThrottle: 16,
    }), [ownScrollY, trackedScrollY]);

    const header = useMemo(() => ({ scrollY, largeTitleHeight }), [scrollY, largeTitleHeight]);
    return { header, onLargeTitleLayout, scrollProps };
}

import { useEffect, useRef, useState } from 'react';
import type { ViewToken } from 'react-native';

/**
 * The day of the top visible row of a timeline whose sections are days. The list hands its
 * visible rows over in list order, section headers and footers included.
 */
export function topVisibleDay(tokens: readonly Pick<ViewToken, 'section'>[]): number | null {
    for (const token of tokens) {
        const dayNumber = (token.section as { dayNumber?: unknown } | undefined)?.dayNumber;
        if (typeof dayNumber === 'number') return dayNumber;
    }
    return null;
}

/**
 * The day at the top of the study calendar's timeline, which the month or week above marks as the
 * list scrolls, as TUSBuddy's calendar does. It starts over when `resetKey` changes (another
 * period), and the handlers keep one identity, as a VirtualizedList requires.
 */
export function useTimelineFollowedDay(resetKey: string) {
    const [followedDay, setFollowedDay] = useState<number | null>(null);
    useEffect(() => { setFollowedDay(null); }, [resetKey]);
    const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
        const day = topVisibleDay(viewableItems);
        if (day !== null) setFollowedDay(day);
    }).current;
    const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 10 }).current;
    return { followedDay, setFollowedDay, timelineViewability: { onViewableItemsChanged, viewabilityConfig } };
}

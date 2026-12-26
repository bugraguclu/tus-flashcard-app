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

/** How long the mark waits on the day the list is travelling to. */
const TRAVEL_LIMIT_MS = 2500;

/**
 * The day at the top of the study calendar's timeline, which the month or week above marks as the
 * list scrolls, as TUSBuddy's calendar does. It starts over when `resetKey` changes (another
 * period), and the handlers keep one identity, as a VirtualizedList requires.
 *
 * `travelTo` marks a day the list is about to be sent to. A day far down a long month is reached
 * in several jumps, and the days passed on the way are not marked: the mark waits on that day
 * until the list shows it, or for `TRAVEL_LIMIT_MS` when it cannot (the last day of a short list).
 */
export function useTimelineFollowedDay(resetKey: string) {
    const [followedDay, setFollowedDay] = useState<number | null>(null);
    const travel = useRef<{ dayNumber: number; untilMs: number } | null>(null);
    useEffect(() => {
        travel.current = null;
        setFollowedDay(null);
    }, [resetKey]);
    const travelTo = useRef((dayNumber: number) => {
        travel.current = { dayNumber, untilMs: Date.now() + TRAVEL_LIMIT_MS };
        setFollowedDay(dayNumber);
    }).current;
    const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
        const day = topVisibleDay(viewableItems);
        if (day === null) return;
        const target = travel.current;
        if (target && day !== target.dayNumber && Date.now() < target.untilMs) return;
        travel.current = null;
        setFollowedDay(day);
    }).current;
    const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 10 }).current;
    return { followedDay, travelTo, timelineViewability: { onViewableItemsChanged, viewabilityConfig } };
}

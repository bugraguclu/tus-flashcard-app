import { describe, expect, it } from 'vitest';
import { topVisibleDay } from '../hooks/useTimelineFollowedDay';

describe('topVisibleDay', () => {
    it('takes the day of the first visible row, header or card', () => {
        expect(topVisibleDay([{ section: { dayNumber: 20 } }, { section: { dayNumber: 21 } }])).toBe(20);
        expect(topVisibleDay([{ section: undefined }, { section: { dayNumber: 7 } }])).toBe(7);
        expect(topVisibleDay([])).toBeNull();
    });
});

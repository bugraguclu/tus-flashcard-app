import { describe, expect, it } from 'vitest';
import { retryAfterOf, retryDelay } from './syncBackoff';

describe('retry delays', () => {
    it('doubles up to a minute', () => {
        const middle = () => 0.5;
        expect([1, 2, 3, 4, 5, 50].map((failures) => retryDelay(failures, null, middle))).toEqual([5_000, 10_000, 20_000, 40_000, 60_000, 60_000]);
    });

    it('spreads devices that lost the server in the same second', () => {
        expect(retryDelay(1, null, () => 0)).toBe(2_500);
        expect(retryDelay(1, null, () => 0.999)).toBeGreaterThan(7_400);
    });

    it('never comes back before the server allows it', () => {
        expect(retryDelay(1, 120, () => 0)).toBeGreaterThanOrEqual(120_000);
        expect(retryAfterOf({ code: 'rate_limited', retryAfter: 7 })).toBe(7);
        expect(retryAfterOf(new Error('x'))).toBeNull();
    });
});

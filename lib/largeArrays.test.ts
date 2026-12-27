import { describe, expect, it } from 'vitest';
import { appendAll, largestOf, smallestOf } from './largeArrays';

describe('collection-sized lists', () => {
    it('handles more items than a call takes arguments', () => {
        const values = Array.from({ length: 300_000 }, (_, index) => index);
        expect(() => Math.min(...values)).toThrow(RangeError);
        expect(smallestOf(values)).toBe(0);
        expect(largestOf(values)).toBe(299_999);
        const target = [-1];
        appendAll(target, values);
        expect(target).toHaveLength(300_001);
        expect(smallestOf([])).toBeNull();
        expect(largestOf([])).toBeNull();
    });
});

import { describe, expect, it, vi } from 'vitest';
import { RateLimiter } from './rateLimit.ts';

describe('rate limiter', () => {
    it('counts uses in a window and says when the next one opens', () => {
        let now = 0;
        const limiter = new RateLimiter(() => now);
        expect(limiter.take('a', 2, 60_000)).toEqual({ ok: true });
        expect(limiter.take('a', 2, 60_000)).toEqual({ ok: true });
        now = 15_000;
        expect(limiter.take('a', 2, 60_000)).toEqual({ ok: false, retryAfter: 45 });
        limiter.refund('a');
        expect(limiter.take('a', 2, 60_000)).toEqual({ ok: true });
        now = 60_000;
        expect(limiter.take('a', 2, 60_000)).toEqual({ ok: true });
    });

    it('drops expired windows once there are many, without walking them for every request', () => {
        let now = 0;
        const limiter = new RateLimiter(() => now);
        for (let index = 0; index <= 50_000; index += 1) limiter.take(`key-${index}`, 1, 60_000);
        const sweep = vi.spyOn(limiter, 'sweep');
        for (let index = 0; index < 100; index += 1) limiter.take('busy', 1_000, 60_000);
        expect(sweep.mock.calls.length).toBeLessThanOrEqual(1);
        now = 61_000;
        limiter.take('late', 1, 60_000);
        expect(limiter.size).toBe(1);
    });
});

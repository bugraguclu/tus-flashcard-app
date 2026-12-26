/*
 * When to try again after a failure. Every open app loses its connection in the same second when
 * the server restarts; without the spread they would all come back in the same second too, again
 * and again.
 */

const FIRST_RETRY_MS = 5_000;
const MAX_RETRY_MS = 60_000;

/**
 * The wait before retry number `failures` (1 for the first): it doubles up to a minute, spread
 * over half to one and a half times that, and is never shorter than what the server asked for.
 */
export function retryDelay(failures: number, retryAfterSeconds: number | null = null, random: () => number = Math.random): number {
    const base = Math.min(MAX_RETRY_MS, FIRST_RETRY_MS * 2 ** Math.max(0, Math.min(failures, 10) - 1));
    const spread = base * (0.5 + random());
    return Math.round(Math.max(spread, (retryAfterSeconds ?? 0) * 1000 + spread * 0.1));
}

/** Seconds the server asked for, when the failure carries them (`rate_limited`). */
export function retryAfterOf(error: unknown): number | null {
    const value = (error as { retryAfter?: unknown } | null)?.retryAfter;
    return typeof value === 'number' && value > 0 ? value : null;
}

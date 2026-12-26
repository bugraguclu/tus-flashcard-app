/**
 * When Apple's rating prompt may be asked for. iOS decides whether it really appears (at most three
 * times in 365 days) and never says; these rules keep the app's own requests rare and well timed.
 * There is no question of our own before it and no reward for it: Apple forbids both.
 * https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews
 */

export const RATING_MIN_STUDY_DAYS = 7;
export const RATING_MIN_ANSWERS = 200;
export const RATING_MIN_DAYS_BETWEEN = 120;
/** How long the finished screen stays untouched before the prompt is considered. */
export const RATING_SETTLE_MS = 2500;

const DAY_MS = 86_400_000;

export interface RatingHistory {
    /** When this installation began counting; an imported review history is older and is not a habit here. */
    since: number;
    lastRequestedAt: number | null;
    lastVersion: string | null;
}

export interface StudyHabit {
    days: number;
    answers: number;
}

/** The stored history, or null when there is none or it cannot be read (counting then starts over). */
export function parseRatingHistory(raw: string | null | undefined): RatingHistory | null {
    if (!raw) return null;
    try {
        const value = JSON.parse(raw) as Partial<RatingHistory> | null;
        if (!value || !Number.isFinite(value.since)) return null;
        const requested = value.lastRequestedAt;
        return {
            since: Number(value.since),
            lastRequestedAt: typeof requested === 'number' && Number.isFinite(requested) ? requested : null,
            lastVersion: typeof value.lastVersion === 'string' ? value.lastVersion : null,
        };
    } catch {
        return null;
    }
}

/** Whether a request is allowed now, before the review log is read: once per version, 120 days apart. */
export function ratingRequestAllowed(history: RatingHistory | null, version: string | null | undefined, nowMs: number): boolean {
    if (!history || !version) return false;
    if (history.lastVersion === version) return false;
    return history.lastRequestedAt === null || nowMs - history.lastRequestedAt >= RATING_MIN_DAYS_BETWEEN * DAY_MS;
}

export function isStudyHabit({ days, answers }: StudyHabit): boolean {
    return days >= RATING_MIN_STUDY_DAYS && answers >= RATING_MIN_ANSWERS;
}

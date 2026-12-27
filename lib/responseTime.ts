/**
 * How long things may take, by what the learner is doing. `docs/YANIT_SURELERI.md` lists every
 * operation with its class and the research behind the numbers.
 *
 * Results are never held back to look slower: in the studies people prefer the faster system every
 * time, and the tasks where a pause cut errors were ones whose mistakes are hard to undo. What can
 * be too fast is only what has to be noticed or read, so those are the only minimums here.
 */

/** `target` is what to build for, `limit` what must not be passed; in milliseconds, from the tap to the result on screen. */
export const ResponseBudget = {
    /** Showing the answer, grading, undo, a switch: the result feels like the finger's own doing. */
    direct: { target: 100, limit: 200 },
    /** A menu, a filter, a search result: the screen stays, its content changes. */
    update: { target: 300, limit: 1000 },
    /** Another screen with its data. */
    screen: { target: 300, limit: 1000 },
    /** From the icon to a deck list that can be used. */
    launch: { target: 1000, limit: 2000 },
    /** Import, export, backup, checks: as long as it takes, with an indicator, and with progress past the limit. */
    work: { target: 1000, limit: 10_000 },
} as const;

/** A wait shorter than this shows no indicator: a spinner that only flashes is noise. */
export const WAIT_INDICATOR_DELAY_MS = 300;
/** An indicator that did appear on a control stays this long, so it is seen and not a flicker. */
export const WAIT_INDICATOR_MIN_MS = 500;

/** Typing pauses this long before a search runs, so a word is searched once and not letter by letter. */
export const SEARCH_PAUSE_MS = 200;

/** A state that is a single word or a tick ("Kaydedildi", "Kopyalandı"). */
export const CONFIRMATION_MS = 2000;
const NOTICE_MAX_MS = 6000;
/** Time to notice a message that appears by itself, before reading starts. */
const NOTICE_SEEN_MS = 1000;
/** About 17 characters a second, the subtitle limit for adults. */
const NOTICE_READ_MS_PER_CHARACTER = 60;

/** How long a message that leaves by itself stays: long enough to be noticed and read once. */
export function noticeDuration(text: string): number {
    const reading = NOTICE_SEEN_MS + [...text.trim()].length * NOTICE_READ_MS_PER_CHARACTER;
    return Math.min(NOTICE_MAX_MS, Math.max(CONFIRMATION_MS, reading));
}

/**
 * How much longer a control keeps its indicator once its work has taken `elapsedMs`: not at all
 * when the indicator never appeared, otherwise the rest of its minimum.
 */
export function waitIndicatorHold(elapsedMs: number): number {
    if (elapsedMs <= WAIT_INDICATOR_DELAY_MS) return 0;
    return Math.max(0, WAIT_INDICATOR_DELAY_MS + WAIT_INDICATOR_MIN_MS - elapsedMs);
}

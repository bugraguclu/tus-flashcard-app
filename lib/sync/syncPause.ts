/*
 * Sync work on a whole collection (the first link, the daily check) is hundreds of thousands of
 * rows on the thread that also draws the screen. It runs in short steps with a pause after each,
 * so a card can be answered in between (docs/HESAP_SENKRON.md §16).
 */

/** How long one step may hold the thread: about one frame. */
export const STEP_MS = 12;

/** Lets touches, timers and drawing run. A hidden tab has nobody waiting, and slows its timers down. */
export function pauseForApp(): Promise<void> {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return Promise.resolve();
    return new Promise((resolve) => { setTimeout(resolve, 0); });
}

export function stepClock(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

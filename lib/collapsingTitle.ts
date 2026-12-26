/**
 * The collapsing large title, as plain numbers (iOS large titles, Material 3's large top app bar):
 * a screen opens with its title written large at the top of its content; as the content scrolls up,
 * that title slides under the header and the header's own small title fades in, with a hairline
 * under the header. Scrolling back to the top brings the large title back. Nothing here is timed:
 * every value follows the scroll offset, so it stops wherever the finger stops.
 */

/** The large title's height before it has been measured (one 32-point line plus its padding). */
export const LARGE_TITLE_DEFAULT_HEIGHT = 52;

/** The share of the large title that has to pass under the header before the small title starts to show. */
export const SMALL_TITLE_START = 0.55;

/**
 * Scroll offsets between which the header's small title (and its hairline) go from hidden to
 * shown, for a large title `height` points tall. It is fully shown once the large title has gone
 * under the header, as UIKit does.
 */
export function smallTitleRange(height: number): [number, number] {
    const safe = Number.isFinite(height) && height > 0 ? height : LARGE_TITLE_DEFAULT_HEIGHT;
    const end = Math.round(safe);
    const start = Math.round(safe * SMALL_TITLE_START);
    return [start, Math.max(start + 1, end)];
}

/** How far the small title is shown (0…1) at scroll offset `offset`. */
export function smallTitleProgress(offset: number, height: number): number {
    const [start, end] = smallTitleRange(height);
    if (!Number.isFinite(offset) || offset <= start) return 0;
    if (offset >= end) return 1;
    return (offset - start) / (end - start);
}

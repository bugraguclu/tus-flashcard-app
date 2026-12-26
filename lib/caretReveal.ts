/** Space kept between the caret's line and the edge of the area it is brought into. */
export const CARET_MARGIN = 14;

interface CaretRevealInput {
    /** Scroll offset now. */
    offset: number;
    /** Top and bottom edge of the scrolled area on screen (it ends where the toolbar begins). */
    viewTop: number;
    viewBottom: number;
    /** The caret's line on screen, in the same coordinates. */
    caretTop: number;
    caretBottom: number;
}

/** The scroll offset that brings the caret's line into view, or null when it is already there. */
export function caretRevealOffset({ offset, viewTop, viewBottom, caretTop, caretBottom }: CaretRevealInput): number | null {
    if (viewBottom <= viewTop) return null;
    const below = caretBottom + CARET_MARGIN - viewBottom;
    if (below > 0) return Math.round(offset + below);
    const above = viewTop + CARET_MARGIN - caretTop;
    if (above <= 0 || offset <= 0) return null;
    // A line too tall for the area (a large picture) keeps showing its end, where the caret is.
    if (caretBottom - caretTop + 2 * CARET_MARGIN > viewBottom - viewTop) return null;
    return Math.max(0, Math.round(offset - above));
}

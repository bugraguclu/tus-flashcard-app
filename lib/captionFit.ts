/**
 * Sizing a short caption to the room it has, for the web build, which ignores React Native's
 * `adjustsFontSizeToFit`. Text is not measured: a glyph is taken as `CAPTION_EM_WIDTH` of the
 * font size, a little wider than a semibold Latin glyph, so the estimate errs on the small side.
 *
 * Import-free on purpose: the dock's geometry and the stopwatch pickers both use it.
 */

export const CAPTION_EM_WIDTH = 0.62;

/**
 * The font size at which `text` fits on one line of `width` points when drawn at `textScale`
 * times its designed size; never above `base`. An unmeasured width (0) keeps `base`. The result
 * may be below any floor the caller keeps, so the caller can tell that it does not fit.
 */
export function fitCaptionFontSize(text: string, width: number, base: number, textScale = 1): number {
    const length = [...text].length;
    if (!(width > 0) || length === 0) return base;
    const fit = width / (length * CAPTION_EM_WIDTH * Math.max(1, textScale));
    return Math.floor(Math.min(base, fit) * 10) / 10;
}

/** The longest word of any of the captions: the one that must not break inside itself. */
export function longestCaptionWord(captions: readonly string[]): string {
    let longest = '';
    for (const caption of captions) {
        for (const word of caption.split(/\s+/)) {
            if ([...word].length > [...longest].length) longest = word;
        }
    }
    return longest;
}

/** A tile's width as a share of the grid in the subject picker, by its number of columns. */
export const SUBJECT_TILE_SHARE = { 3: 0.31, 2: 0.48 } as const;
/** A subject tile's side padding and border, inside which its caption sits. */
export const SUBJECT_TILE_INSET = 2 * 4 + 2 * 1;
/** The smallest a tile's caption shrinks to before the grid drops to two columns. */
export const SUBJECT_CAPTION_MIN_SCALE = 0.8;

/**
 * The subject picker's columns and caption size for a grid `gridWidth` points wide: three columns
 * as TUSBuddy draws them while `word` (the longest course name, "Mikrobiyoloji") fits a tile at
 * no less than `SUBJECT_CAPTION_MIN_SCALE` of `base`, otherwise two, so a name never breaks
 * inside itself. Large text sizes (1.2 and up) always take two. An unmeasured grid keeps three
 * columns at `base` until it is measured.
 */
export function subjectGridFit(gridWidth: number, word: string, base: number, textScale = 1): { columns: 2 | 3; fontSize: number } {
    const smallest = base * SUBJECT_CAPTION_MIN_SCALE;
    const size = (columns: 2 | 3) => fitCaptionFontSize(word, gridWidth * SUBJECT_TILE_SHARE[columns] - SUBJECT_TILE_INSET, base, textScale);
    if (textScale < 1.2) {
        const three = size(3);
        if (three >= smallest) return { columns: 3, fontSize: three };
    }
    return { columns: 2, fontSize: Math.max(smallest, size(2)) };
}

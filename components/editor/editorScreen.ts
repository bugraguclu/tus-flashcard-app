import { rememberedCurrentDeck } from '../../lib/currentDeck';
import { getDeckByName } from '../../lib/deckManager';

export function parseCardId(raw: string | string[] | undefined): number | null {
    if (!raw) return null;
    const value = Array.isArray(raw) ? raw[0] : raw;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

/**
 * The deck "Add new cards to: current deck" means. The in-memory study scope can still hold the
 * name a deck had before it was renamed or moved; the stored current deck follows the rename, so
 * it is asked when the scope's name finds no deck.
 */
export function currentDeckForNewNote(activeDeckName: string | null) {
    for (const name of [activeDeckName, rememberedCurrentDeck()]) {
        const deck = name ? getDeckByName(name) : null;
        if (deck) return deck;
    }
    return null;
}

// The preview dialog picks its card body height before the card renders, so the sheet never
// resizes once the WebView reports its intrinsic height. Everything else in the dialog — title
// with its close button, side toggle and padding — is fixed, and fits in this much.
const PREVIEW_CHROME_HEIGHT = 152;
const PREVIEW_BODY_MIN_HEIGHT = 180;
const PREVIEW_BODY_MAX_HEIGHT = 380;

/** The height of the preview's card body on a screen this tall. */
export function previewBodyHeightFor(screenHeight: number): number {
    return Math.max(
        PREVIEW_BODY_MIN_HEIGHT,
        Math.min(PREVIEW_BODY_MAX_HEIGHT, Math.round(screenHeight * 0.85) - PREVIEW_CHROME_HEIGHT),
    );
}

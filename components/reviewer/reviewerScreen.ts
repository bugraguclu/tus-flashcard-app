import { Platform } from 'react-native';


/** Web-only tooltip via HTML title attribute */
export function webTitle(text: string): Record<string, string> {
    return Platform.OS === 'web' ? { title: text } : {};
}

/**
 * Default filtered-deck names are persisted, so a deck created while the app was in English
 * can later appear in a Turkish reviewer. Translate only Anki's generated prefix; user-chosen
 * deck names remain untouched.
 */
export function localizeFilteredDeckDisplayName(displayName: string, locale: 'tr' | 'en'): string {
    const localizedPrefix = locale === 'tr' ? 'Filtrelenmiş Deste' : 'Filtered Deck';
    return displayName.replace(
        /^(?:Filtered Deck|Filtrelenmiş Deste)(?=\s|$)/i,
        localizedPrefix,
    );
}

/** Corner radius of the card frame; the whiteboard canvas is clipped to the same shape. */
export const CARD_FRAME_RADIUS = 20;

/**
 * Smallest frame the card document is given. The card panel sets the card's own minimum height
 * and centres a short document inside it, so the document itself only needs room for a line.
 */
export const CARD_DOCUMENT_MIN_HEIGHT = 32;

/** Cards left today, as the toolbar counts them. */
export type QueueStats = { newCount: number; learningCount: number; reviewCount: number };

/** How long the × after an Again answer stays, its entrance and exit included. */
export const ANSWER_FEEDBACK_MS = 550;

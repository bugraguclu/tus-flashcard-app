/** Nothing to see or tap: spaces, zero-width characters and controls, pasted from a web page. */
const INVISIBLE = /^[\p{White_Space}\p{Cf}\p{Cc}]*$/u;

/** Deck paths are normalized component by component. Never merge existing case-colliding trees
 * implicitly: callers address an existing tree by id and use its exact stored path for scope.
 * https://docs.ankiweb.net/getting-started.html#decks
 */
export function normalizeDeckName(name: string): string {
    return name.normalize('NFC').split('::').map(part => (INVISIBLE.test(part) ? 'blank' : part.trim())).join('::');
}
export function deckNameKey(name: string): string { return normalizeDeckName(name).toLowerCase(); }

import { Platform } from 'react-native';
import type { Deck } from '../../lib/models';
import { HOVER_ROW_DATA } from '../../lib/webHover';

/** Web-only tooltip via HTML title attribute */
export function webTitle(text: string): Record<string, string> {
    return Platform.OS === 'web' ? { title: text } : {};
}

/** The dialog or menu open over the deck list, and the deck it is about. */
export type ModalState =
    | { kind: 'menu'; deck: Deck }
    | { kind: 'rename'; deck: Deck }
    | { kind: 'create-subdeck'; deck: Deck }
    | { kind: 'description'; deck: Deck }
    | { kind: 'custom'; deck: Deck }
    | null;

/** Keep disclosure state attached to the same decks after an Anki-style subtree rename. */
export function remapExpandedDeckPaths(
    paths: Set<string>,
    oldPath: string,
    newPath: string,
    additionallyExpand?: string | null,
): Set<string> {
    const next = new Set<string>();
    for (const path of paths) {
        if (path === oldPath || path.startsWith(`${oldPath}::`)) {
            next.add(`${newPath}${path.slice(oldPath.length)}`);
        } else {
            next.add(path);
        }
    }
    if (additionallyExpand) next.add(additionallyExpand);
    return next;
}

export interface DeckRowPress { pressed: boolean; onPressedChange: (pressed: boolean) => void }

/** Web: the row tints and rings as a whole around its name button (lib/webHover.ts). */
export const HOVER_ROW_PROPS = Platform.OS === 'web' ? ({ dataSet: HOVER_ROW_DATA } as object) : {};

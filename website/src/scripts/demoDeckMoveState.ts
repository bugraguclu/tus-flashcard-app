import type { DemoDeckChoice } from './demoControls';

export interface DemoMovableDeck { id: string; parent: string | null; locked: boolean }
export interface DemoDeckDestination { parent: string | null; anchor?: string; placement?: 'before' | 'after' }
export interface DemoDeckProjection { parents: Map<string, string | null>; order: string[] }
export const projections = new WeakMap<HTMLElement, DemoDeckProjection>();

export function isDemoDescendant(items: readonly DemoMovableDeck[], id: string, ancestor: string): boolean {
  let parent = items.find((item) => item.id === id)?.parent;
  const seen = new Set<string>();
  while (parent && !seen.has(parent)) {
    if (parent === ancestor) return true;
    seen.add(parent); parent = items.find((item) => item.id === parent)?.parent;
  }
  return false;
}

/** One demo mutation path for both drag and menu; never edits the supplied snapshot. */
export function planDemoDeckMove<T extends DemoMovableDeck>(items: readonly T[], id: string, destination: DemoDeckDestination): T[] | null {
  const source = items.find((item) => item.id === id);
  const parent = destination.parent ? items.find((item) => item.id === destination.parent) : null;
  if (!source || source.locked || items.some((item) => item.locked && isDemoDescendant(items, item.id, id))) return null;
  if (destination.parent && (!parent || parent.locked || parent.id === id || isDemoDescendant(items, parent.id, id))) return null;
  const anchor = destination.anchor ? items.find((item) => item.id === destination.anchor) : null;
  if (destination.anchor && (!anchor || anchor.locked || anchor.id === id || anchor.parent !== destination.parent || isDemoDescendant(items, anchor.id, id))) return null;
  const result = items.filter((item) => item.id !== id);
  const moved = { ...source, parent: destination.parent };
  const index = anchor ? result.findIndex((item) => item.id === anchor.id) + (destination.placement === 'after' ? 1 : 0) : result.length;
  result.splice(index, 0, moved);
  return result;
}

/** Keep the demo's picker and sidebar on the hierarchy and order shown in its deck list. */
export function projectDemoDeckMoves(root: HTMLElement, decks: DemoDeckChoice[]) {
  const state = projections.get(root);
  if (!state) return decks;
  const result = decks.map((deck) => state.parents.has(deck.id) ? { ...deck, parentId: state.parents.get(deck.id) } : { ...deck });
  const rank = (id: string) => { const index = state.order.indexOf(id); return index < 0 ? state.order.length : index; };
  result.sort((a, b) => rank(a.id) - rank(b.id));
  for (const deck of result) {
    let parent = deck.parentId;
    let depth = 0;
    const seen = new Set([deck.id]);
    while (parent && !seen.has(parent)) { seen.add(parent); depth++; parent = result.find((item) => item.id === parent)?.parentId; }
    deck.depth = depth;
  }
  return result;
}

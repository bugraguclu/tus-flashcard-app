// Whether the keyboard or a pointer (finger, mouse) was used last. The page starts as if by pointer:
// a key press is seen before it moves focus, so a keyboard user's first Tab already shows the ring,
// while a phone opening a link to one question does not ring that question for good.
// styles/focus.css decides what each mode shows.

const root = document.documentElement;

/** Keys that move focus, or operate a control so that a script moves it. */
const MOVES = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape']);
const PRESSES = new Set(['Enter', ' ']);

/** A phone's own keyboard sends Enter from a field too; that is still typing, not moving about. */
const typing = (target: EventTarget | null) => target instanceof Element && target.matches('input, textarea, select');

root.toggleAttribute('data-pointer', true);
addEventListener('pointerdown', () => { root.toggleAttribute('data-pointer', true); }, true);
addEventListener('keydown', (event) => {
  if (MOVES.has(event.key) || (PRESSES.has(event.key) && !typing(event.target))) root.toggleAttribute('data-pointer', false);
}, true);

// The browser stops scrolling once a control is inside the window or its row, so a bar that floats
// over the page's edge may still lie on it (Safari ignores `scroll-padding` here) and a table's or a
// card row's far end stays cut. The control that shows the ring is brought clear of both.
addEventListener('focusin', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || target.tabIndex < 0 || !focusedByKeyboard(target)) return;
  // A radio or checkbox that is not itself drawn is shown by its label.
  const label = target instanceof HTMLInputElement && target.offsetWidth <= 1 ? target.labels?.[0] : null;
  (label ?? target).scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
});

/** Whether `element` has focus and the keyboard put it there. */
export const focusedByKeyboard = (element: Element | null) =>
  !root.hasAttribute('data-pointer') && Boolean(element?.matches(':focus-visible'));

/**
 * Hover feedback for a mouse on the web build. iPhone has no pointer, so nothing here runs there.
 *
 * React Native Web draws no hover state, so a desktop user moving the mouse over the deck list,
 * a menu or a button saw nothing change until they clicked. The pointer now tints the innermost
 * control under it with the theme's `hoverOverlay`, laid over the control's own background as a
 * background image: its colour, corners, border and shadow stay as they are, and nothing new
 * stacks or clips. Backdrops behind dialogs and menus are pressable too, but they cover most of
 * the window, so anything that large is left untinted.
 *
 * A list row whose main control covers only part of it (a deck's name beside its counts and
 * buttons) is tinted as a whole, edge to edge, as a desktop list does: the row carries
 * `data-hover-row` and its main control `data-row-primary`, which then takes no tint of its own,
 * so no box is drawn around the name alone. The row's other buttons still tint on top of it.
 *
 * Under the same mouse, lists show a thin scroll bar again. React Native Web hides it for every
 * scroll view drawn without an indicator, which suits a phone, where the bar shows while the
 * finger moves; a mouse user otherwise cannot see how long a list is or drag its bar.
 */

/** What counts as a control the pointer can tint. */
export const HOVER_TARGET_SELECTOR = [
    'button',
    'a[href]',
    '[role="button"]',
    '[role="link"]',
    '[role="menuitem"]',
    '[role="tab"]',
    '[role="switch"]',
    '[role="checkbox"]',
    '[role="radio"]',
].join(',');

/** The attribute the tinted control carries while the pointer is over it. */
export const HOVER_ATTRIBUTE = 'data-tus-hover';

/**
 * Marks the visible shape of a control that takes presses over a larger area (a calendar day,
 * search-clear circle, or round recorder button with its caption): the tint and keyboard focus
 * ring (hooks/useWebKeyboardNavigation.ts) go on that shape instead of the whole target.
 */
export const FACE_ATTRIBUTE = 'data-focus-face';

/** `dataSet` keys (React Native Web writes them as `data-hover-row` / `data-row-primary`). */
export const HOVER_ROW_DATA = { hoverRow: 'true' } as const;
/** The same for a row with a face and corners of its own: its focus ring lies over that edge. */
export const HOVER_CARD_DATA = { hoverRow: 'card' } as const;
export const ROW_PRIMARY_DATA = { rowPrimary: 'true' } as const;
/** A control drawn without a box (a picture you can tap): a square tint would draw one round it. */
export const NO_HOVER_TINT_DATA = { noHoverTint: 'true' } as const;
const NO_HOVER_TINT_SELECTOR = '[data-no-hover-tint]';
const HOVER_ROW_SELECTOR = '[data-hover-row]';
const ROW_PRIMARY_SELECTOR = '[data-row-primary]';

/** A control covering more than this share of the window is a backdrop, not something to tint. */
const MAX_HOVER_AREA_SHARE = 0.4;

export function isHoverableSize(
    rect: { width: number; height: number },
    viewport: { width: number; height: number },
): boolean {
    const area = rect.width * rect.height;
    const viewportArea = viewport.width * viewport.height;
    return area > 0 && viewportArea > 0 && area <= viewportArea * MAX_HOVER_AREA_SHARE;
}

export function isDisabledControl(element: Element): boolean {
    return element.getAttribute('aria-disabled') === 'true'
        || (element as HTMLButtonElement).disabled === true;
}

/** React Native Web's class for a scroll view without an indicator (`scrollbar-width: none`). */
const HIDDEN_SCROLLBAR_SELECTOR = '[class*="r-scrollbarWidth-"]';

/**
 * A link drawn as words inside a sentence (`<Text onPress accessibilityRole="link">`, which React
 * Native Web renders as a `<span>`). Under the mouse its words underline, as a web link does,
 * instead of a tinted box: a box behind words in a sentence reads as a highlight, not a link.
 */
const TEXT_LINK_SELECTOR = 'span[role="link"]';

export function hoverStyleSheet(overlay: string, scrollbarThumb?: string): string {
    const scrollbars = scrollbarThumb
        ? `\n  ${HIDDEN_SCROLLBAR_SELECTOR} { scrollbar-width: thin !important; scrollbar-color: ${scrollbarThumb} transparent !important; }`
        : '';
    const tinted = `[${HOVER_ATTRIBUTE}]:not(:has([${FACE_ATTRIBUTE}])):not(${TEXT_LINK_SELECTOR}), [${HOVER_ATTRIBUTE}] [${FACE_ATTRIBUTE}]`;
    return `@media (hover: hover) and (pointer: fine) {
  ${tinted} { background-image: linear-gradient(${overlay}, ${overlay}); }
  ${TEXT_LINK_SELECTOR}[${HOVER_ATTRIBUTE}] { text-decoration-line: underline; text-underline-offset: 0.15em; }${scrollbars}
}`;
}

/**
 * Starts tinting controls under the mouse in `doc`, with `overlay` as the tint (and thin scroll
 * bars in `scrollbarThumb`), and returns the function that stops it. Calling it again with new
 * colours (a theme change) replaces the old.
 */
export function installWebHover(doc: Document, overlay: string, scrollbarThumb?: string): () => void {
    const style = doc.createElement('style');
    style.setAttribute('data-tus-hover-style', '');
    style.textContent = hoverStyleSheet(overlay, scrollbarThumb);
    doc.head.appendChild(style);

    let current: Element | null = null;
    let currentRow: Element | null = null;
    const clear = () => {
        current?.removeAttribute(HOVER_ATTRIBUTE);
        currentRow?.removeAttribute(HOVER_ATTRIBUTE);
        current = null;
        currentRow = null;
    };
    const view = doc.defaultView;
    const hoverable = (element: Element | null): element is Element => Boolean(element
        && !isDisabledControl(element)
        && !element.matches(NO_HOVER_TINT_SELECTOR)
        && view
        && isHoverableSize(element.getBoundingClientRect(), { width: view.innerWidth, height: view.innerHeight }));
    const onPointerOver = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        const origin = event.target as Element | null;
        const canClosest = typeof origin?.closest === 'function';
        const target = canClosest ? origin.closest(HOVER_TARGET_SELECTOR) : null;
        const row = canClosest ? origin.closest(HOVER_ROW_SELECTOR) : null;
        const nextRow = hoverable(row) ? row : null;
        // A row's main control is covered by the row's own tint.
        const next = hoverable(target) && !(nextRow && target.matches(ROW_PRIMARY_SELECTOR)) ? target : null;
        if (next === current && nextRow === currentRow) return;
        clear();
        for (const element of [nextRow, next]) element?.setAttribute(HOVER_ATTRIBUTE, '');
        current = next;
        currentRow = nextRow;
    };
    // A click usually opens or changes something; the tint should not linger on what moved away.
    const onPointerDown = () => clear();
    doc.addEventListener('pointerover', onPointerOver);
    doc.addEventListener('pointerdown', onPointerDown, true);
    doc.documentElement.addEventListener('pointerleave', clear);

    return () => {
        doc.removeEventListener('pointerover', onPointerOver);
        doc.removeEventListener('pointerdown', onPointerDown, true);
        doc.documentElement.removeEventListener('pointerleave', clear);
        clear();
        style.remove();
    };
}

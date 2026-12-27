/**
 * Web only: the app's one focus ring, the same one the website draws (website/src/styles/focus.css):
 * 2 px, in the theme's action teal, with 2 px between it and the control.
 *
 * - The ring shows while the keyboard moves focus (`html[data-focus-ring]`); a tap or a click leaves
 *   none behind. A text field is the exception: it wears its ring however it was reached, as the
 *   ring says where the typing goes.
 * - A control with a face of its own (filled, outlined) wears it outside, over a band of the card
 *   colour, so it stays clear of whatever is beside it.
 * - One without a face (a row, an icon or text button) wears it just inside its own touch area:
 *   outside, it would run over the words next to it or under its card's rounded edge.
 * - A field, and a field drawn as a row, wears it over its own border, so nothing can cut it.
 *
 * `focusShapeOf` decides which; `markFocusShape` writes it on the control as focus arrives, and the
 * rules below read it.
 */

/** Room a ring drawn outside a control needs: 2 px of gap and 2 px of ring. */
export const FOCUS_RING_ROOM = 4;
/** From this size a faceless control's own area holds the ring clear of its icon or words. */
const PLAIN_MIN_SIDE = 36;
/** What a ring inside a faceless control takes from its edge, with a pixel to spare. */
const PLAIN_INNER_ROOM = 5;

export type FocusShape = 'face' | 'plain' | 'clipped' | 'words' | 'field';

export interface FocusBox { left: number; top: number; right: number; bottom: number }

export interface FocusLook {
    rect: FocusBox;
    /** What cuts the control's surroundings: the nearest clipping box, or the window. */
    clip: FocusBox;
    /** Whether the control draws a fill, an edge or a shadow of its own. */
    faced: boolean;
    /** An `<input>` or `<textarea>` that takes text. */
    textField: boolean;
    /** Room between the control's edges and its words and icons, where that is known. */
    inner?: number;
}

/** Where a control's ring goes. `null`: a bare text field, whose caret alone shows it has focus. */
export function focusShapeOf({ rect, clip, faced, textField, inner = Infinity }: FocusLook): FocusShape | null {
    if (textField) return faced ? 'field' : null;
    const outer = Math.min(
        rect.left - clip.left,
        clip.right - rect.right,
        rect.top - clip.top,
        clip.bottom - rect.bottom,
    );
    if (faced) return outer < FOCUS_RING_ROOM ? 'clipped' : 'face';
    const small = Math.min(rect.right - rect.left, rect.bottom - rect.top) < PLAIN_MIN_SIDE;
    // Words that fill their button from edge to edge would lie on a ring drawn inside it.
    return (small || inner < PLAIN_INNER_ROOM) && outer >= FOCUS_RING_ROOM ? 'words' : 'plain';
}

/** Input types that are typed into; the others (a switch, a checkbox, a slider) are controls. */
export function isTextField(element: Element): boolean {
    if (element.tagName === 'TEXTAREA') return true;
    return element.tagName === 'INPUT'
        && !['checkbox', 'radio', 'range', 'button', 'submit', 'file', 'color'].includes((element as HTMLInputElement).type);
}

function drawsFace(style: CSSStyleDeclaration): boolean {
    const clear = style.backgroundColor === 'transparent' || /,\s*0\)$/.test(style.backgroundColor);
    const edge = [
        [style.borderTopWidth, style.borderTopStyle], [style.borderLeftWidth, style.borderLeftStyle],
    ].every(([width, kind]) => parseFloat(width) > 0 && kind !== 'none');
    return !clear || edge;
}

/** The least room between an element's edges and the words and pictures in it. */
function innerRoom(element: HTMLElement, rect: DOMRect, view: Window): number {
    const doc = element.ownerDocument;
    let room = Infinity;
    const take = (box: DOMRect) => {
        if (box.width === 0 || box.height === 0) return;
        room = Math.min(room, box.left - rect.left, rect.right - box.right, box.top - rect.top, rect.bottom - box.bottom);
    };
    element.querySelectorAll('svg, img').forEach((picture) => take(picture.getBoundingClientRect()));
    // An icon's coloured tile counts as much as the icon on it.
    element.querySelectorAll('div').forEach((part) => { if (drawsFace(view.getComputedStyle(part))) take(part.getBoundingClientRect()); });
    const range = doc.createRange();
    const words = doc.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
        range.selectNodeContents(words.currentNode);
        take(range.getBoundingClientRect());
    }
    return room;
}

/** The part that draws a faceless pressable's face: one that fills it, up to two levels down. */
function faceInside(element: HTMLElement, rect: DOMRect, view: Window): HTMLElement | null {
    for (const part of element.querySelectorAll<HTMLElement>(':scope > div, :scope > div > div')) {
        const box = part.getBoundingClientRect();
        if (box.width >= rect.width - 2 && box.height >= rect.height * 0.8 && drawsFace(view.getComputedStyle(part))) return part;
    }
    return null;
}

/** Marks a control, as focus reaches it, with where its ring goes. */
export function markFocusShape(element: HTMLElement): void {
    const view = element.ownerDocument.defaultView;
    if (!view) return;
    const rect = element.getBoundingClientRect();
    const box = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    let clip: HTMLElement | null = element.parentElement;
    while (clip && clip !== element.ownerDocument.body) {
        const style = view.getComputedStyle(clip);
        if (style.overflowX !== 'visible' || style.overflowY !== 'visible') break;
        clip = clip.parentElement;
    }
    // Its own look, without the corners an earlier visit gave it.
    delete element.dataset.focusSquare;
    const style = view.getComputedStyle(element);
    const ownFace = drawsFace(style);
    const face = ownFace ? null : faceInside(element, rect, view);
    const shape = focusShapeOf({
        rect: box,
        clip: clip && clip !== element.ownerDocument.body
            ? clip.getBoundingClientRect()
            : { left: 0, top: 0, right: view.innerWidth, bottom: view.innerHeight },
        faced: ownFace || face !== null,
        textField: isTextField(element),
        inner: innerRoom(element, rect, view),
    });
    if (shape) element.dataset.focusShape = shape;
    else delete element.dataset.focusShape;
    // The ring follows the control's own corners; only one that has none is given some.
    if (parseFloat(style.borderTopLeftRadius) > 0) return;
    // A line of words in a sentence takes tight corners, a button of the usual height rounder ones.
    const corner = face ? view.getComputedStyle(face).borderTopLeftRadius : rect.height < PLAIN_MIN_SIDE ? '4px' : '8px';
    element.style.setProperty('--tus-focus-corner', corner);
    element.dataset.focusSquare = '';
}

const ON = 'html[data-focus-ring]';
const PRESSABLE = ':is(button, a, [role="button"], [role="checkbox"], [role="radio"])';
const RING = 'outline: 2px solid var(--tus-focus-ring) !important;';
const HALO = 'box-shadow: 0 0 0 2px var(--tus-focus-halo) !important;';
const NONE = 'outline: none !important; box-shadow: none !important;';

export const FOCUS_RING_CSS = `
/* React Native Web's switch input covers a pill but has square corners of its own. */
[data-switch] input[role="switch"] { border-radius: 9999px; }
/* Its thumb has an independent focus halo; the shared keyboard ring is the sole indicator. */
[data-switch] > div { box-shadow: none !important; }
/* The knob (the second part, over the track) keeps a soft shadow: white on a white card, it is what
   shows where an off switch stands. */
[data-switch] > div:nth-of-type(2) { box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35) !important; }
html:not([data-focus-ring]) :focus { outline: none !important; }
${ON} :focus { ${RING} outline-offset: 2px !important; ${HALO} }
${ON} [data-focus-square]:focus { border-radius: var(--tus-focus-corner); }
${ON} [data-focus-shape="clipped"]:focus {
    outline-offset: -2px !important;
    box-shadow: inset 0 0 0 4px var(--tus-focus-halo) !important;
}
${ON} [data-focus-shape="plain"]:focus { outline-offset: -4px !important; box-shadow: none !important; }
${ON} [data-focus-shape="plain"][data-focus-square]:focus { border-radius: 14px; }
/* A dock shortcut: on its own edge, as its caption fills its width. Its corners follow the panel's
   only at the panel's ends; between two shortcuts the round ones cut through the caption. */
${ON} [data-focus-inset][data-focus-shape]:focus { outline-offset: -1px !important; box-shadow: none !important; }
${ON} [data-focus-inset]:focus:not(:first-child) { border-top-left-radius: 14px; border-bottom-left-radius: 14px; }
${ON} [data-focus-inset]:focus:not(:last-child) { border-top-right-radius: 14px; border-bottom-right-radius: 14px; }
/* A link drawn as words underlines as the keyboard reaches it, as it does under the mouse (lib/webHover.ts). */
${ON} [data-focus-shape="words"]:focus { outline-offset: 1px !important; box-shadow: none !important; }
${ON} span[role="link"]:focus { text-decoration-line: underline; text-underline-offset: 0.15em; }
/* A control whose visible shape is smaller than its press area wears the ring on that shape. */
${ON} ${PRESSABLE}:focus:has([data-focus-face]) { ${NONE} }
${ON} ${PRESSABLE}:focus [data-focus-face] { ${RING} outline-offset: 2px !important; ${HALO} }
/* A list row whose main control is only part of it wears the ring on the whole row. */
${ON} [data-row-primary]:focus { ${NONE} }
${ON} [data-hover-row]:has([data-row-primary]:focus) { ${RING} outline-offset: -4px !important; }
${ON} [data-hover-row="true"]:has([data-row-primary]:focus) { border-radius: 14px; }
${ON} [data-hover-row="card"]:has([data-row-primary]:focus) { outline-offset: -2px !important; }
/* Fields, however they were reached. */
:is(input, textarea):focus:not([data-switch] *, [type="checkbox"], [type="radio"], [type="range"]) { ${NONE} }
html [data-focus-shape="field"]:focus:focus { ${RING} outline-offset: -2px !important; }
html [data-field-row] :is(input, textarea):focus:focus { ${NONE} }
[data-field-row]:has(input:focus, textarea:focus) { ${RING} outline-offset: -2px !important; }
/* A frame never matches :focus while its own document has it, so it is marked. Its words start at its
   very edge: a card field's ring goes round it, the study card's into the room its card leaves. A
   finger in either is answered by the caret, as in any page of text. */
${ON} [data-field-row][data-frame-focus] { ${RING} outline-offset: 2px !important; border-radius: 6px; }
${ON} iframe[data-frame-focus] { ${RING} outline-offset: 6px !important; border-radius: 10px; }
`;

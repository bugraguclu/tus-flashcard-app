import { parseOcclusionBody } from './imageOcclusion';
import type { NoteType } from './models';
import { ownValue } from './ownValue';

// ---- Cloze Parsing ----
// Anki's cloze grammar, ported from rslib/src/cloze.rs: `{{c1::text}}`, multi-ordinal
// `{{c1,2::text}}`, an optional hint after a second `::`, and arbitrary nesting. An opening that
// never closes is not a cloze — Anki leaves it as literal text, and so does this parser.

type ClozeChild = { kind: 'text'; value: string } | ClozeNode;

interface ClozeNode {
    kind: 'cloze';
    ordinals: number[];
    /** The ordinal list exactly as written, so `data-ordinal` round-trips ("1,2" stays "1,2"). */
    ordinalsText: string;
    /** Text after a second `::`, shown in brackets instead of "..." on the question side. */
    hint: string | null;
    children: ClozeChild[];
}

/** Sticky so the scanner can test for an opening at one exact offset. */
const CLOZE_OPEN = /\{\{c(\d+(?:,\d+)*)::/y;

/**
 * How many deletions may stand inside one another. Real notes nest two or three; past this an
 * opening is ordinary text, so a field of nothing but `{{c1::` cannot exhaust the stack.
 */
const MAX_CLOZE_DEPTH = 64;

/**
 * The longest hidden text written into `data-cloze`. Encoding an attribute that already holds an
 * encoded one multiplies its length, so each deletion of the same card inside another nearly tripled
 * the page: thirteen took half a minute. Nothing in the app reads the value; past this it is left empty.
 */
const MAX_DATA_CLOZE_CHARS = 20_000;

interface ClozeFrame {
    ordinals: number[];
    ordinalsText: string;
    /** The literal `{{cN::` this frame opened with, replayed if it never closes. */
    literal: string;
    children: ClozeChild[];
}

/**
 * Split `{{c1::text::hint}}` into content and hint once the frame's children are known.
 *
 * Anki splits on the **first** `::` of the **first** text run inside the cloze, and only once
 * (rslib/src/cloze.rs: `if cloze.hint.is_none() { text.split_once("::") }`). So `{{c1::a::b::c}}`
 * hides "a" behind the hint "b::c", and anything after the split — including a nested cloze —
 * stays part of the content rather than becoming more hint.
 */
function closeClozeFrame(frame: ClozeFrame): ClozeNode {
    const children = frame.children;
    let hint: string | null = null;
    for (let index = 0; index < children.length; index++) {
        const child = children[index];
        if (child.kind !== 'text') continue;
        const separator = child.value.indexOf('::');
        if (separator === -1) continue;
        hint = child.value.slice(separator + 2);
        const head = child.value.slice(0, separator);
        if (head) children[index] = { kind: 'text', value: head };
        else children.splice(index, 1);
        break;
    }
    return {
        kind: 'cloze',
        ordinals: frame.ordinals,
        ordinalsText: frame.ordinalsText,
        hint,
        children,
    };
}

export function parseClozeNodes(text: string): ClozeChild[] {
    // Some older shared decks contain a common editor typo such as
    // `{{c1:<b>:answer</b>}}`: the two delimiter colons were split around
    // an opening emphasis tag. The intent is unambiguous, so recover it at
    // render time without rewriting the learner's imported note.
    text = text.replace(
        /\{\{c(\d+(?:,\d+)*):((?:<(?:b|strong|i|em|u)>)+):/gi,
        '{{c$1::$2',
    );
    const root: ClozeChild[] = [];
    const stack: ClozeFrame[] = [];
    let children = root;
    let cursor = 0;
    let index = 0;

    const flushText = (upTo: number) => {
        if (upTo > cursor) children.push({ kind: 'text', value: text.slice(cursor, upTo) });
    };

    while (index < text.length) {
        if (stack.length < MAX_CLOZE_DEPTH && text.charCodeAt(index) === 123 /* { */ && text.startsWith('{{c', index)) {
            CLOZE_OPEN.lastIndex = index;
            const open = CLOZE_OPEN.exec(text);
            if (open) {
                flushText(index);
                const frame: ClozeFrame = {
                    ordinals: open[1].split(',').map(Number),
                    ordinalsText: open[1],
                    literal: open[0],
                    children: [],
                };
                stack.push(frame);
                children = frame.children;
                index = CLOZE_OPEN.lastIndex;
                cursor = index;
                continue;
            }
        }
        if (text.charCodeAt(index) === 125 /* } */ && text.startsWith('}}', index) && stack.length > 0) {
            flushText(index);
            const frame = stack.pop()!;
            children = stack.length ? stack[stack.length - 1].children : root;
            children.push(closeClozeFrame(frame));
            index += 2;
            cursor = index;
            continue;
        }
        index++;
    }
    flushText(text.length);

    // Unclosed openings never became clozes. Unwind them back into their parent as the literal
    // `{{cN::` plus whatever was collected after it, so the learner sees the source text — which
    // is what Anki shows for a malformed deletion.
    while (stack.length > 0) {
        const frame = stack.pop()!;
        const parent = stack.length ? stack[stack.length - 1].children : root;
        parent.push({ kind: 'text', value: frame.literal });
        for (const child of frame.children) parent.push(child);
    }
    return root;
}

const NAMED_ATTRIBUTE_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

/**
 * Text in an attribute, encoded as Anki encodes it (measured in Anki 26.09.3): `& < > "` as named
 * entities, and every other character below U+0100 that is not an ASCII letter or digit as a hex
 * reference of at least two digits, so the attribute cannot break out of its quotes. A browser reads the same text back
 * either way; a card text export is then the bytes Anki writes.
 */
function encodeClozeAttribute(value: string): string {
    return value.replace(/[^A-Za-z0-9\u0100-\uffff]/g, (char) => NAMED_ATTRIBUTE_ENTITIES[char]
        ?? `&#x${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')};`);
}

/** The Image Occlusion shape properties Anki writes, under the attribute names it gives them. */
const OCCLUSION_PROPERTIES: Record<string, string> = {
    left: 'left', top: 'top', width: 'width', height: 'height', rx: 'rx', ry: 'ry', points: 'points',
    angle: 'angle', text: 'text', scale: 'scale', fs: 'font-size', oi: 'occludeInactive', fill: 'fill',
};

/**
 * An Image Occlusion deletion (`{{c1::image-occlusion:rect:left=.1:top=.2:…}}`) as Anki renders it:
 * an empty `<div>` carrying the shape for Anki's occlusion script — `cloze` while it is asked,
 * `cloze-highlight` on its answer and `cloze-inactive` otherwise. Properties Anki does not know
 * are left out, and only the text of a text shape is encoded. The properties are read with Anki's
 * grammar (lib/imageOcclusion.ts), so an escaped `\:` in a label stays part of it.
 */
function renderOcclusion(text: string, ordinals: string, className: string): string {
    const { kind, properties } = parseOcclusionBody(text.slice('image-occlusion:'.length));
    let out = `<div class="${className}" data-ordinal="${ordinals}" `;
    if (kind) out += `data-shape="${kind}" `;
    for (const property of properties) {
        const name = ownValue(OCCLUSION_PROPERTIES, property.name);
        if (!name) continue;
        out += `data-${name}="${name === 'text' ? encodeClozeAttribute(property.value) : property.value}" `;
    }
    return `${out}></div>`;
}

export function renderClozeChildren(
    children: ClozeChild[],
    activeOrd: number,
    side: 'question' | 'answer',
): string {
    let out = '';
    for (const child of children) {
        if (child.kind === 'text') {
            out += child.value;
            continue;
        }
        const active = child.ordinals.includes(activeOrd);
        const ownText = child.children.map((part) => (part.kind === 'text' ? part.value : '')).join('');
        if (ownText.startsWith('image-occlusion:')) {
            // An occlusion has no hint: a `::` in it is part of its properties. A `c0` deletion (a
            // text label) is asked on both sides of every card, so Anki's script always draws it.
            const body = child.hint === null ? ownText : `${ownText}::${child.hint}`;
            const className = child.ordinals.includes(0) ? 'cloze'
                : !active ? 'cloze-inactive' : side === 'question' ? 'cloze' : 'cloze-highlight';
            out += renderOcclusion(body, child.ordinalsText, className);
            continue;
        }
        const inner = renderClozeChildren(child.children, activeOrd, side);
        if (!active) {
            // Anki keeps the other deletions visible on both sides, tagged so a note type can
            // dim or colour them (`.cloze-inactive`).
            out += `<span class="cloze-inactive" data-ordinal="${child.ordinalsText}">${inner}</span>`;
        } else if (side === 'question') {
            out += `<span class="cloze" data-cloze="${inner.length > MAX_DATA_CLOZE_CHARS ? '' : encodeClozeAttribute(inner)}"`
                + ` data-ordinal="${child.ordinalsText}">[${child.hint ?? '...'}]</span>`;
        } else {
            out += `<span class="cloze" data-ordinal="${child.ordinalsText}">${inner}</span>`;
        }
    }
    return out;
}

/** Every cloze ordinal used in the text, ascending. `{{c1,3::x}}` contributes both 1 and 3. */
export function extractClozeNumbers(text: string): number[] {
    const numbers = new Set<number>();
    const walk = (children: ClozeChild[]) => {
        for (const child of children) {
            if (child.kind !== 'cloze') continue;
            for (const ordinal of child.ordinals) if (ordinal > 0) numbers.add(ordinal);
            walk(child.children);
        }
    };
    walk(parseClozeNodes(text));
    return Array.from(numbers).sort((a, b) => a - b);
}

/**
 * The number Anki's cloze button uses: one past the highest cloze number in any field of the
 * note, or (Anki's "same cloze" shortcut) the highest number itself; 1 for a note without any.
 */
export function nextClozeNumber(fields: string[], same = false): number {
    const highest = fields.reduce((most, field) => Math.max(most, extractClozeNumbers(field || '').pop() ?? 0), 0);
    return same ? Math.max(1, highest) : highest + 1;
}

/**
 * Index of the field a cloze note type clozes over, resolved from the `cloze` (or `cloze-only`)
 * filter in its template — Anki's source of truth. Filters chain, so `{{edit:cloze:Text}}` and
 * `{{cloze:Text}}` resolve identically. Falls back to a field literally named "Text", then to the
 * first field, so custom cloze note types are not silently broken.
 */
export function clozeFieldIndex(noteType: NoteType): number {
    for (const template of noteType.templates) {
        for (const match of template.qfmt.matchAll(/\{\{([^{}]+?)\}\}/g)) {
            const parts = match[1].split(':').map((part) => part.trim());
            const field = parts.pop() ?? '';
            if (!parts.some((filter) => filter === 'cloze' || filter === 'cloze-only')) continue;
            const index = noteType.fields.findIndex((entry) => entry.name === field);
            if (index !== -1) return index;
        }
    }
    const named = noteType.fields.findIndex((f) => f.name === 'Text');
    return named === -1 ? 0 : named;
}

/** Render cloze deletion for a specific ordinal (question side) */
export function renderClozeQuestion(text: string, targetOrd: number): string {
    return renderClozeChildren(parseClozeNodes(text), targetOrd, 'question');
}

/** Render cloze deletion for a specific ordinal (answer side) */
export function renderClozeAnswer(text: string, targetOrd: number): string {
    return renderClozeChildren(parseClozeNodes(text), targetOrd, 'answer');
}

/**
 * Anki's `cloze-only` filter: just the elided text, with everything around it dropped. Repeated
 * identical deletions collapse to one entry, and the parts are joined with ", ".
 */
export function renderClozeOnly(text: string, targetOrd: number, side: 'question' | 'answer'): string {
    const parts: string[] = [];
    const walk = (children: ClozeChild[]) => {
        for (const child of children) {
            if (child.kind !== 'cloze') continue;
            if (child.ordinals.includes(targetOrd)) {
                const value = side === 'question'
                    ? `[${child.hint ?? '...'}]`
                    : renderClozeChildren(child.children, targetOrd, 'answer');
                if (!parts.includes(value)) parts.push(value);
            }
            walk(child.children);
        }
    };
    walk(parseClozeNodes(text));
    return parts.join(', ');
}

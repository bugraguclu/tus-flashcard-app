// Text matching for Anki search terms: case folding, `*`/`_` wildcards with their escapes, and
// the HTML and cloze views of a field that some terms read.
//
// Behaviour reference: https://docs.ankiweb.net/searching.html (simple searches, wildcards,
// matching special characters, formatting). Independently implemented and pinned by
// lib/ankiSearchParity.test.ts and lib/searchSyntax.test.ts.

import { ankiRegex } from './ankiRegex';
import { replaceClosed } from './linearHtml';
import { ownValue } from './ownValue';

/**
 * Case folding for text searches. Anki's SQL LIKE folds only ASCII letters, which leaves a Turkish
 * learner's "Şok" or "TİROİD" blind to "şok" and "tiroid"; a phone keyboard capitalises the first
 * letter on its own. This folds every letter, and reads I, İ, ı and i as one letter, because an
 * upper-case I cannot say whether it stands for "ı" (SIK → sık) or "i" (INSULIN → insulin).
 */
export function foldSearchCase(value: string): string {
    return value.replace(/[Iİı]/g, 'i').toLowerCase();
}

// One-character and ligature equivalences observed in Anki's nc search beyond Unicode NFKD.
// https://github.com/ankitects/anki/blob/26.09.3/rslib/src/text.rs#L367-L418
const EXTRA_ACCENT_EQUIVALENCES = new Map(Object.entries({
    A: 'ɑ', AE: 'Æ', ae: 'æ', D: 'ÐĐ', d: 'ðđ', E: '€Ə', e: 'ǝ', H: 'Ħ', h: 'ħ',
    i: 'ı', k: 'ĸ', L: 'Ł', l: 'ł', N: 'Ŋ', n: 'ŋ', O: 'Ø', o: 'ø', OE: 'Œ', oe: 'œ',
    s: 'ß', T: 'Ŧ', t: 'ŧ', TH: 'Þ', th: 'þ',
}).flatMap(([replacement, characters]) => [...characters].map((character) => [character, replacement] as const)));

export function withoutCombining(value: string): string {
    let result = '';
    for (const character of value.normalize('NFKD').replace(/\p{M}/gu, '')) {
        result += EXTRA_ACCENT_EQUIVALENCES.get(character) ?? character;
    }
    return result;
}

/** The term's value without the quotes that kept a phrase together; escapes are left in place. */
export function stripSearchQuotes(value: string): string {
    return value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
}

/**
 * The pieces of a search value between its `*` wildcards (any run of characters), each as a regex
 * source: `_` is any one character, and a backslash makes the next character literal (`\*`, `\_`, `\\`, `\"`, `\:`, `\(`, `\)`, `\-`). A lone trailing
 * backslash stays a literal backslash.
 */
function globSegments(value: string): string[] {
    const segments: string[] = [];
    let source = '';
    for (let i = 0; i < value.length; i++) {
        const ch = value[i];
        if (ch === '\\' && i + 1 < value.length) {
            source += escapeRegExp(value[++i]);
        } else if (ch === '*') {
            segments.push(source);
            source = '';
        } else if (ch === '_') {
            source += '.';
        } else {
            source += escapeRegExp(ch);
        }
    }
    return [...segments, source];
}

/**
 * Tests a wildcard pattern piece by piece, each at the first place it fits after the one before.
 * One regex with a `.*` per wildcard gives the same answer, but on a long field without a match it
 * tries every combination: `*e*a*i*r*z` took minutes on one 5,000-character note.
 */
function segmentMatcher(segments: string[], anchored: boolean, flags: string): (value: string) => boolean {
    if (segments.length === 1) {
        const regex = new RegExp(anchored ? `^(?:${segments[0]})$` : segments[0], flags);
        return (value) => regex.test(value);
    }
    const last = segments.length - 1;
    const pieces = segments.flatMap((segment, index) => {
        const source = `${anchored && index === 0 ? '^' : ''}(?:${segment})${anchored && index === last ? '$' : ''}`;
        // An empty piece fits anywhere; only the anchors of a pattern that starts or ends with text matter.
        return segment === '' ? [] : [new RegExp(source, `${flags}g`)];
    });
    return (value) => fitsInOrder(pieces, value);
}

/** Each piece (a global regex) at the first place it fits after the one before. */
function fitsInOrder(pieces: RegExp[], value: string): boolean {
    let from = 0;
    for (const piece of pieces) {
        piece.lastIndex = from;
        if (!piece.test(value)) return false;
        from = piece.lastIndex;
    }
    return true;
}

/** The value with its escapes removed, for terms that compare text literally. */
export function unescapeSearchText(value: string): string {
    return value.replace(/\\([\\"*_:()-])/g, '$1');
}

/** Index of the first `:` that is not escaped with a backslash, or -1. */
export function firstUnescapedColon(term: string): number {
    for (let i = 0; i < term.length; i++) {
        if (term[i] === '\\') { i++; continue; }
        if (term[i] === ':') return i;
    }
    return -1;
}

export interface GlobOptions {
    /** Whole value (field searches, names) rather than anywhere inside it (plain text). */
    anchored: boolean;
    /** Compare without combining marks, for `nc:`. */
    noCombining?: boolean;
    /** Field text: fold case with `foldSearchCase` rather than the regex's own case matching. */
    textCase?: boolean;
}

/** A folded `*`/`_` matcher over one value. The pattern keeps its escapes (see globSegments). */
export function globMatcher(pattern: string, options: GlobOptions): (value: string) => boolean {
    const normalize = (text: string) => {
        const normalized = options.noCombining ? withoutCombining(text) : text.normalize('NFC');
        return options.textCase ? foldSearchCase(normalized) : normalized;
    };
    const matches = segmentMatcher(globSegments(normalize(pattern)), options.anchored, options.textCase ? 'su' : 'isu');
    return (value) => matches(normalize(value));
}

/**
 * `deck:X` and `tag:X` match the name itself and every name nested under it. The wildcard may
 * cross `::`, as Anki's does, so `deck:a*` also finds "ab::c".
 */
export function hierarchicalGlobMatcher(pattern: string, noCombining = false): (value: string) => boolean {
    const normalize = noCombining ? withoutCombining : (text: string) => text.normalize('NFC');
    const segments = globSegments(normalize(pattern));
    const matchesName = segmentMatcher(segments, true, 'isu');
    const matchesNested = segmentMatcher([...segments.slice(0, -1), `${segments[segments.length - 1]}::`, ''], true, 'isu');
    // Deck and tag names repeat across every card of a scan; each distinct name is folded once.
    const verdicts = new Map<string, boolean>();
    return (value) => {
        let verdict = verdicts.get(value);
        if (verdict === undefined) {
            const name = normalize(value);
            verdict = matchesName(name) || matchesNested(name);
            if (verdicts.size < 50_000) verdicts.set(value, verdict);
        }
        return verdict;
    };
}

const HTML_ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/**
 * A field as Anki's sort field stores it: markup removed (media file names kept), entities
 * decoded. Plain text also searches this view of the sort field, which is how a word whose
 * formatting changes mid-word is still found there.
 */
export function stripHtmlForSearch(value: string): string {
    const named = replaceClosed(value, '>', /<img[^>]*>/gi, (tag) => tag.replace(/^<img[^>]*?src=["']?([^"'>\s]+)["']?[^>]*>/i, ' $1 '));
    return replaceClosed(named, '>', /<[^>]*>/g, '')
        .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, body: string) => {
            if (body[0] === '#') {
                const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : Number(body.slice(1));
                return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
            }
            return ownValue(HTML_ENTITIES, body.toLowerCase()) ?? entity;
        });
}

/** `sc:` reads through cloze markup: `{{c1::answer::hint}}` is searched as `answer`. */
export function withoutClozeMarkup(value: string): string {
    // Nested clozes are unwrapped from the inside out: `open` holds the text of each unclosed one.
    const open: { head: string; text: string }[] = [];
    let out = '';
    let copied = 0;
    const put = (text: string) => {
        if (open.length) open[open.length - 1].text += text;
        else out += text;
    };
    for (const token of value.matchAll(/\{\{c\d+::|\}\}/g)) {
        put(value.slice(copied, token.index));
        copied = token.index + token[0].length;
        if (token[0] !== '}}') open.push({ head: token[0], text: '' });
        else if (!open.length) put('}}');
        else {
            const inner = open.pop()!.text;
            const hint = inner.indexOf('::');
            put(hint < 0 ? inner : inner.slice(0, hint));
        }
    }
    put(value.slice(copied));
    return out + open.map(({ head, text }) => head + text).join('');
}

/**
 * `w:` puts word boundaries around the entire wildcard expression. A wildcard can span spaces
 * and field separators, so `w:kalp*böbrek` can match text from two fields of the same note.
 */
export function wordMatcher(pattern: string): (value: string) => boolean {
    const segments = globSegments(pattern);
    segments[0] = `\\b${segments[0]}`;
    segments[segments.length - 1] += '\\b';
    const pieces = segments.filter(Boolean).map((segment) => ankiRegex(segment, { global: true }));
    // A wildcard stays inside its line, so each line is one place to look.
    return (value) => value.normalize('NFC').split(/[\n\r\u2028\u2029]/).some((line) => fitsInOrder(pieces, line));
}

import { decodeHTMLStrict } from 'entities';
import { forwardFinder } from './linearHtml';
import { sanitizeMediaFilename } from './mediaFilename';
import { ownValue } from './ownValue';

/** Matches any media reference a field can carry (image/video/audio tag or [sound:] marker). */
export const FIELD_MEDIA_RE = /<img\b|<video\b|<audio\b|<a\b[^>]*\bhref=|\[sound:/i;

export type MediaReferenceKind = 'image' | 'audio' | 'video' | 'file';

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * A name that can survive being written into a `[sound:…]` marker.
 *
 * Anki reads that marker with a non-greedy match up to the first `]`, so a bracket inside the
 * name truncates the reference and leaves the rest as visible text. Files are picked from the
 * user's own device and are named whatever they are named, so the brackets come out of the name
 * before the file is stored — the file on disk and the reference to it have to agree.
 */
export function soundSafeMediaFilename(filename: string): string {
    return filename.replace(/[[\]]/g, '_');
}

/**
 * The reference a field carries for one stored attachment.
 *
 * The filename reaches here with the user's own characters in it. A quote in a name would close
 * the `src` attribute early and leave the rest of the name being read as markup; an ampersand
 * would be read as an entity and point the reference at a file that does not exist. Escaping is
 * the representation only — an HTML parser decodes `&quot;` back to `"` — so the reference still
 * resolves to the file that was stored.
 */
export function mediaReferenceSnippet(
    kind: MediaReferenceKind,
    filename: string,
    label = filename,
): string {
    const src = escapeHtml(filename);
    if (kind === 'image') return `<img src="${src}">`;
    if (kind === 'audio') return `[sound:${soundSafeMediaFilename(filename)}]`;
    // `playsinline` keeps an iPhone from taking the whole screen the moment a clip starts; the
    // player's own full-screen button is still there for a closer look.
    if (kind === 'video') return `<video controls playsinline src="${src}" disableRemotePlayback></video>`;
    return `<a href="${src}">${escapeHtml(label)}</a>`;
}

/**
 * Every form a stored media file can be referred to from, in one place.
 *
 * There were three of these, and each was missing something the others caught: the media check
 * did not know about `url(…)`, the exporter did not know about `<a href>`, the import rewriter
 * knew about neither, and none of them decoded the entities an attribute is written with. A file
 * a scan misses is a file the audit calls unused, or one an `.apkg` is exported without.
 *
 * The attribute alternative requires whitespace in front of the name so that `data-src="…"` is
 * not read as a `src`, and the prefix and suffix are captured so a rewrite can put a new name
 * back without disturbing how the reference was written.
 */
const REFERENCE_START = /\[sound:|\s(?:src|href|poster)\s*=|url\(/gi;
// src|href|poster = "name" | 'name' | name
const ATTRIBUTE_REFERENCE = /(\s(?:src|href|poster)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+))/iy;
// url("name") | url('name') | url(name); a bare name holds no bracket, as in CSS
const URL_REFERENCE = /(url\(\s*)(?!\s)(?:"([^"]*)"|'([^']*)'|((?:[^"'()\s]+(?:\s+[^"'()\s]+)*)?))(\s*\))/iy;

interface MediaReference {
    kind: 'sound' | 'attribute' | 'url';
    start: number;
    end: number;
    /** What stands before and after the name and its quotes. */
    prefix: string;
    suffix: string;
    quote: '"' | "'" | '';
    value: string;
}

/** Every media reference of a text, in order. */
function mediaReferences(source: string): MediaReference[] {
    const found: MediaReference[] = [];
    const starts = new RegExp(REFERENCE_START);
    const nextBracket = forwardFinder(source, /\]/g);
    for (let match = starts.exec(source); match; match = starts.exec(source)) {
        const start = match.index;
        if (match[0][0] === '[') {
            const bracket = nextBracket(starts.lastIndex);
            if (!bracket) continue;
            found.push({
                kind: 'sound', start, end: bracket.end, prefix: '', suffix: '', quote: '',
                value: source.slice(starts.lastIndex, bracket.start),
            });
            starts.lastIndex = bracket.end;
            continue;
        }
        const kind = match[0].endsWith('(') ? 'url' : 'attribute';
        const pattern = kind === 'url' ? URL_REFERENCE : ATTRIBUTE_REFERENCE;
        pattern.lastIndex = start;
        const parts = pattern.exec(source);
        if (!parts) continue;
        const end = start + parts[0].length;
        found.push({
            kind, start, end, prefix: parts[1], suffix: parts[5] ?? '',
            quote: parts[2] !== undefined ? '"' : parts[3] !== undefined ? "'" : '',
            value: parts[2] ?? parts[3] ?? parts[4] ?? '',
        });
        starts.lastIndex = end;
    }
    return found;
}

/**
 * The stored filename a reference points at, or null when it points somewhere else entirely — a
 * remote URL, a page anchor, or a path trying to climb out of the media folder.
 */
export function localMediaFilename(raw: string): string | null {
    const value = decodeHTMLStrict(raw).trim();
    if (!value) return null;
    if (value.startsWith('#') || value.startsWith('?')) return null;
    if (/^(?:[a-z][a-z0-9+.-]*:)/i.test(value)) return null;
    if (value.startsWith('/') || value.startsWith('\\')) return null;
    if (value.includes('../') || value.includes('..\\')) return null;
    return sanitizeMediaFilename(value) || null;
}

/** Every local media filename referred to by these fields, templates or stylesheets. */
export function extractMediaFilenames(sources: Iterable<string>): Set<string> {
    const filenames = new Set<string>();
    for (const source of sources) {
        if (typeof source !== 'string' || source === '') continue;
        for (const { value } of mediaReferences(source)) {
            const filename = localMediaFilename(value);
            if (filename) filenames.add(filename);
        }
    }
    return filenames;
}

/** Escape a filename for the quoting the reference it is going back into already uses. */
function escapeForQuote(filename: string, quote: '"' | "'"): string {
    const escaped = filename.replace(/&/g, '&amp;');
    return quote === '"' ? escaped.replace(/"/g, '&quot;') : escaped.replace(/'/g, '&#39;');
}

/**
 * Point every reference in this HTML at its new filename, keeping how it was written.
 *
 * Import renames a package's media when a name is already taken, and the notes that came with it
 * have to follow. A reference the rewrite does not recognise is a note left pointing at a file
 * that is not there.
 */
export function rewriteMediaReferences(source: string, renames: Record<string, string>): string {
    if (!source || Object.keys(renames).length === 0) return source;
    const target = (raw: string): string | null => {
        const current = localMediaFilename(raw);
        if (!current) return null;
        const renamed = ownValue(renames, current);
        return renamed && renamed !== current ? renamed : null;
    };
    let out = '';
    let copied = 0;
    for (const reference of mediaReferences(source)) {
        const renamed = target(reference.value);
        if (!renamed) continue;
        // An unquoted value cannot hold a space, so the new name is given quotes to sit in.
        const quote = reference.kind === 'attribute' && reference.quote ? reference.quote : '"';
        out += source.slice(copied, reference.start) + (reference.kind === 'sound'
            ? `[sound:${soundSafeMediaFilename(renamed)}]`
            : `${reference.prefix}${quote}${escapeForQuote(renamed, quote)}${quote}${reference.suffix}`);
        copied = reference.end;
    }
    return out + source.slice(copied);
}

/**
 * Markup scanning whose time grows with the text, not with its square.
 *
 * Note fields, templates and deck descriptions come from packages other people made. A pattern such
 * as `/<style\b[^>]*>[\s\S]*?<\/style>/g` reads to the end of the text for every `<style>` that
 * never closes, so a field of a few kilobytes of `<style><style>…` froze the app for seconds and a
 * larger one for minutes. The helpers here give the results those patterns gave (lib/linearHtml.test.ts
 * compares them on random markup) and look for each closer once.
 *
 * Import-free on purpose: every module that reads fields can use it.
 */

export interface TextMatch {
    start: number;
    end: number;
}

/**
 * Finds the first match of `pattern` at or after a position, for positions that only grow. The last
 * answer is kept, "none" included, so a whole pass reads the text once. `pattern` must be global.
 */
export function forwardFinder(text: string, pattern: RegExp): (from: number) => TextMatch | null {
    const finder = new RegExp(pattern.source, pattern.flags);
    let cached: TextMatch | null = null;
    let exhausted = false;
    return (from) => {
        if (cached && cached.start >= from) return cached;
        if (exhausted) return null;
        finder.lastIndex = from;
        const match = finder.exec(text);
        cached = match ? { start: match.index, end: match.index + match[0].length } : null;
        exhausted = !match;
        return cached;
    };
}

/**
 * `text.replace(pattern, …)` for a pattern that always ends with the literal `closer`: past the last
 * closer nothing can match, so nothing is tried there. The pattern has to match (or fail at once)
 * wherever a closer follows; one that reads past a closer and then fails needs another helper.
 */
export function replaceClosed(
    text: string,
    closer: string,
    pattern: RegExp,
    replacement: string | ((match: string, ...groups: any[]) => string),
): string {
    const last = text.lastIndexOf(closer);
    if (last < 0) return text;
    const stop = last + closer.length;
    return text.slice(0, stop).replace(pattern, replacement as string) + text.slice(stop);
}

/** Every tag replaced (removed by default): `/<[^>]+>/g`. */
export function stripTags(text: string, replacement = ''): string {
    return replaceClosed(text, '>', /<[^>]+>/g, replacement);
}

/** `\s*\n\s*` as one replacement: a run of white space that holds a line break. */
export function collapseLineBreaks(text: string, replacement = ' '): string {
    return text.replace(/\s+/g, (run) => (run.includes('\n') ? replacement : run));
}

/** `</style>`, `</style  >` or `<  /  style  >`. */
export type ContainerCloser = 'strict' | 'trailing' | 'loose';

export interface ContainerMatch {
    /** The container whole, from `<` to the end of its closing tag. */
    match: string;
    /** Lower-case element name. */
    name: string;
    /** The opening tag, `<` and `>` included. */
    opening: string;
    inner: string;
}

export interface ContainerOptions {
    closer?: ContainerCloser;
    /** Allow white space between `<` and the name of the opening tag. */
    looseOpening?: boolean;
    /** Only containers whose opening tag passes; a tag that does not is stepped over whole. */
    accept?: (opening: string) => boolean;
}

const CLOSER_SOURCE: Record<ContainerCloser, (names: string) => string> = {
    strict: (names) => `<\\/(${names})>`,
    trailing: (names) => `<\\/(${names})\\s*>`,
    loose: (names) => `<\\s*\\/\\s*(${names})\\s*>`,
};

/** Where every closing tag starts and ends, by lower-case name. */
function closersByName(text: string, names: string, closer: ContainerCloser): Map<string, TextMatch[]> {
    const found = new Map<string, TextMatch[]>();
    for (const match of text.matchAll(new RegExp(CLOSER_SOURCE[closer](names), 'gi'))) {
        const name = match[1].toLowerCase();
        const list = found.get(name);
        const at = { start: match.index, end: match.index + match[0].length };
        if (list) list.push(at);
        else found.set(name, [at]);
    }
    return found;
}

/**
 * Replaces `<name …>…</name>` from its opening tag to the first closing tag of the same name:
 * `/<(names)\b[^>]*>[\s\S]*?<\/\1>/gi`. `names` is an alternation (`'script|style'`), or null for any
 * element. An opening tag without a closing one is left alone.
 */
export function replaceContainers(
    text: string,
    names: string | null,
    replacement: string | ((container: ContainerMatch) => string),
    options: ContainerOptions = {},
): string {
    if (!text.includes('<')) return text;
    const namePattern = names ?? '[a-z][\\w:-]*';
    const closers = closersByName(text, namePattern, options.closer ?? 'strict');
    if (closers.size === 0) return text;
    const used = new Map<string, number>();
    const open = new RegExp(`<${options.looseOpening ? '\\s*' : ''}(${namePattern})\\b`, 'gi');
    let out = '';
    let copied = 0;
    let tagEnd = -1;
    for (let head = open.exec(text); head; head = open.exec(text)) {
        if (tagEnd < open.lastIndex) tagEnd = text.indexOf('>', open.lastIndex);
        if (tagEnd < 0) break;
        const name = head[1].toLowerCase();
        const candidates = closers.get(name);
        if (!candidates) continue;
        let index = used.get(name) ?? 0;
        while (index < candidates.length && candidates[index].start <= tagEnd) index++;
        used.set(name, index);
        if (index === candidates.length) continue;
        const opening = text.slice(head.index, tagEnd + 1);
        if (options.accept && !options.accept(opening)) {
            open.lastIndex = tagEnd + 1;
            continue;
        }
        const { start, end } = candidates[index];
        out += text.slice(copied, head.index) + (typeof replacement === 'string' ? replacement : replacement({
            match: text.slice(head.index, end), name, opening, inner: text.slice(tagEnd + 1, start),
        }));
        copied = end;
        open.lastIndex = end;
    }
    return copied === 0 ? text : out + text.slice(copied);
}

/** Every container `replaceContainers` would replace, in order. */
export function findContainers(text: string, names: string, options: ContainerOptions = {}): ContainerMatch[] {
    const found: ContainerMatch[] = [];
    replaceContainers(text, names, (container) => { found.push(container); return ''; }, options);
    return found;
}

/**
 * Replaces `head … closer` up to the first closer after each head: `/head([\s\S]*?)closer/g` for one
 * fixed closer. `head` must itself take linear time; both patterns must be global.
 */
export function replaceBetween(
    text: string,
    head: RegExp,
    closer: RegExp,
    replacement: (inner: string, head: RegExpExecArray, match: string) => string,
): string {
    const opener = new RegExp(head.source, head.flags);
    const nextCloser = forwardFinder(text, closer);
    let out = '';
    let copied = 0;
    for (let match = opener.exec(text); match; match = opener.exec(text)) {
        const end = nextCloser(opener.lastIndex);
        if (!end) break;
        out += text.slice(copied, match.index)
            + replacement(text.slice(opener.lastIndex, end.start), match, text.slice(match.index, end.end));
        copied = end.end;
        opener.lastIndex = end.end;
    }
    return copied === 0 ? text : out + text.slice(copied);
}

/** `[anki:tts …]…[/anki:tts]` blocks, with their options as written. */
export function replaceTtsBlocks(text: string, replacement: (options: string, content: string) => string): string {
    if (!/\[anki:tts\b/i.test(text)) return text;
    const nextBracket = forwardFinder(text, /\]/g);
    const nextCloser = forwardFinder(text, /\[\/anki:tts\]/gi);
    const head = /\[anki:tts\b/gi;
    let out = '';
    let copied = 0;
    for (let match = head.exec(text); match; match = head.exec(text)) {
        const bracket = nextBracket(head.lastIndex);
        const close = bracket && nextCloser(bracket.end);
        if (!bracket || !close) break;
        out += text.slice(copied, match.index)
            + replacement(text.slice(head.lastIndex, bracket.start), text.slice(bracket.end, close.start));
        copied = close.end;
        head.lastIndex = close.end;
    }
    return copied === 0 ? text : out + text.slice(copied);
}

/**
 * For every position, where a tag read from there ends when `>` inside quotes does not count; -1 when
 * it never does. One pass from the end answers what a pattern would ask again for each `<`.
 */
function quotedTagEnds(text: string): Int32Array {
    const ends = new Int32Array(text.length + 1);
    ends[text.length] = -1;
    let double = -1;
    let single = -1;
    for (let index = text.length - 1; index >= 0; index--) {
        const code = text.charCodeAt(index);
        if (code === 62 /* > */) ends[index] = index;
        else if (code === 34 /* " */) {
            ends[index] = double < 0 ? -1 : ends[double + 1];
            double = index;
        } else if (code === 39 /* ' */) {
            ends[index] = single < 0 ? -1 : ends[single + 1];
            single = index;
        } else ends[index] = ends[index + 1];
    }
    return ends;
}

export interface TagReplacers {
    tag: (tag: string) => string;
    /** Leave a `<style>…</style>` block whole, so nothing in a stylesheet is read as a tag. */
    skipStyleBlocks?: boolean;
    /** A `[sound:name]` marker outside a tag; without this they are ordinary text. */
    sound?: (marker: string, filename: string) => string;
}

/**
 * Rewrites every tag, tolerating `>` inside quoted attribute values the way a browser's parser does:
 * `/<[a-zA-Z!\/?][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/g`.
 */
export function replaceHtmlTags(text: string, replacers: TagReplacers | ((tag: string) => string)): string {
    const { tag, skipStyleBlocks = false, sound } = typeof replacers === 'function' ? { tag: replacers } as TagReplacers : replacers;
    if (!text.includes('<') && !sound) return text;
    const ends = quotedTagEnds(text);
    const nextAngle = forwardFinder(text, />/g);
    const nextStyleEnd = forwardFinder(text, /<\/style\s*>/gi);
    const nextBracket = forwardFinder(text, /\]/g);
    const styleHead = /<style\b/iy;
    const token = sound ? /<[a-zA-Z!\/?]|\[sound:/gi : /<[a-zA-Z!\/?]/g;
    let out = '';
    let copied = 0;
    const put = (start: number, end: number, value: string) => {
        out += text.slice(copied, start) + value;
        copied = end;
        token.lastIndex = end;
    };
    for (let match = token.exec(text); match; match = token.exec(text)) {
        const start = match.index;
        if (match[0][0] === '[') {
            const bracket = nextBracket(token.lastIndex);
            if (bracket && bracket.start > token.lastIndex) {
                const from = token.lastIndex;
                put(start, bracket.end, sound!(text.slice(start, bracket.end), text.slice(from, bracket.start)));
            }
            continue;
        }
        if (skipStyleBlocks) {
            styleHead.lastIndex = start;
            if (styleHead.test(text)) {
                const angle = nextAngle(styleHead.lastIndex);
                const close = angle && nextStyleEnd(angle.end);
                if (close) {
                    token.lastIndex = close.end;
                    continue;
                }
            }
        }
        const end = ends[start + 1];
        if (end >= 0) put(start, end + 1, tag(text.slice(start, end + 1)));
        else token.lastIndex = start + 1;
    }
    return copied === 0 ? text : out + text.slice(copied);
}

/**
 * Comments, `<style>` and `<script>` blocks, then any other tag, in one pass from the left:
 * `/<!--[\s\S]*?-->|<style\b[\s\S]*?>[\s\S]*?<\/style>|<script\b…|<[\s\S]*?>/gi`, all removed.
 */
export function stripMarkup(text: string, closer: 'strict' | 'trailing' = 'strict'): string {
    if (!text.includes('<')) return text;
    const nextAngle = forwardFinder(text, />/g);
    const nextComment = forwardFinder(text, /-->/g);
    const block = /<(style|script)\b/iy;
    const nextEnd = {
        style: forwardFinder(text, new RegExp(CLOSER_SOURCE[closer]('style'), 'gi')),
        script: forwardFinder(text, new RegExp(CLOSER_SOURCE[closer]('script'), 'gi')),
    };
    let out = '';
    let copied = 0;
    for (let start = text.indexOf('<'); start >= 0; start = text.indexOf('<', copied)) {
        const angle = nextAngle(start + 1);
        let end = angle ? angle.end : -1;
        if (text.startsWith('<!--', start)) {
            const comment = nextComment(start + 4);
            if (comment) end = comment.end;
        } else {
            block.lastIndex = start;
            const head = block.exec(text);
            const open = head && nextAngle(block.lastIndex);
            const close = open && nextEnd[head![1].toLowerCase() as 'style' | 'script'](open.end);
            if (close) end = close.end;
        }
        if (end < 0) break;
        out += text.slice(copied, start);
        copied = end;
    }
    return out + text.slice(copied);
}

/**
 * A tag's closing part, `/\/?\s*>$/`, as [start, end]: read back from the end, because the pattern
 * tries every space of a long run. Null when the text does not end with `>`.
 */
export function tagTailStart(tag: string): number | null {
    let index = tag.length - 1;
    if (tag[index] !== '>') return null;
    while (index > 0 && /\s/.test(tag[index - 1])) index--;
    if (index > 0 && tag[index - 1] === '/') index--;
    return index;
}

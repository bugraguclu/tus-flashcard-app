/**
 * A question copied from a PDF, a chat or a web page arrives whole: the stem, its options and
 * often the answer, all in the Question field. This reads such a field and says how it would be
 * laid out over a multiple-choice note's own fields. It only proposes; the editor asks first.
 */
import { MULTIPLE_CHOICE_LETTERS, type MultipleChoiceLetter } from './multipleChoiceNoteType';

export interface SplitQuestion {
    /** HTML of the stem, without the options. */
    question: string;
    /** HTML of options A to E, without their letters; empty where the question has none. */
    options: string[];
    /** The correct option, when the text names it ("Cevap: C"). */
    answer: MultipleChoiceLetter | null;
    /** What followed the options: "Açıklama: …", or a paragraph of its own under them. */
    explanation: string;
}

/** Longer than any question; a pasted chapter is not searched on every keystroke. */
const MAX_LENGTH = 30_000;
const MIN_OPTIONS = 3;

interface Line {
    html: string;
    text: string;
    /** The line begins in the middle of a written one: "A) … B) …" on a single row. */
    inline: boolean;
}

interface Marker {
    letter: string;
    /** `)`, `.` and so on: the options of one question all use the same one. */
    style: string;
}

const BLOCK_TAG = /^<\/?(?:div|p|br|h[1-6]|blockquote|section|article)\b/i;
const VOID_TAG = /^<(?:img|br|hr|wbr|input)\b|\/>$/i;
/** Flattening these to lines would lose what they show. */
const STRUCTURED = /<(?:table|ul|ol|pre|details)\b/i;
const SPACE = '(?:\\s|&nbsp;)';
const LINE_MARKER = new RegExp(`^((?:<[^>]+>|${SPACE})*)(\\(?)([A-Ea-e])(?:</[^>]+>)*\\s?([).:]|[-–](?=${SPACE}))`);
const INLINE_MARKER = /(\s|&nbsp;)(?=\(?[A-E]\)(?:\s|&nbsp;)*\S)/g;

const NAMES_ANSWER = /^(?:do[ğg]ru\s+)?(?:cevap|yan[ıi]t|(?:correct\s+)?answer)/;

function plainText(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Lower case that treats Turkish capitals as Turkish ("AÇIKLAMA") on every engine. */
function lower(text: string): string {
    return text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
}

function isBlank(line: Line): boolean {
    return line.text === '' && !/<img\b/i.test(line.html);
}

/** The field as written lines, each with its inline formatting closed and opened again around it. */
function toLines(html: string): Line[] {
    const lines: Line[] = [];
    const open: { name: string; tag: string }[] = [];
    let current = '';
    let inline = false;
    const endLine = (nextInline: boolean) => {
        const closed = current + [...open].reverse().map(({ name }) => `</${name}>`).join('');
        lines.push({ html: tidy(closed), text: plainText(closed), inline });
        current = open.map(({ tag }) => tag).join('');
        inline = nextInline;
    };
    for (const token of html.split(/(<[^>]+>)/)) {
        if (!token) continue;
        if (!token.startsWith('<')) {
            const written = token.replace(/\r?\n/g, ' ');
            // "Cevap: B) Sefazolin" names an option on its row; it does not start one.
            const rows = NAMES_ANSWER.test(lower(plainText(current + written))) ? written : written.replace(INLINE_MARKER, '\u0001');
            rows.split('\u0001').forEach((part, index) => {
                if (index > 0) endLine(true);
                current += part;
            });
            continue;
        }
        if (BLOCK_TAG.test(token)) {
            // `</div><div>` is one line end, `<br>` always is; `<div><br></div>` is a blank line.
            if (/^<br\b/i.test(token) || plainText(current) !== '' || /<img\b/i.test(current)) endLine(false);
            continue;
        }
        const name = /^<\/?([a-z0-9]+)/i.exec(token)?.[1]?.toLowerCase();
        current += token;
        if (!name || VOID_TAG.test(token)) continue;
        if (!token.startsWith('</')) open.push({ name, tag: token });
        else {
            const at = open.map((entry) => entry.name).lastIndexOf(name);
            if (at >= 0) open.splice(at, 1);
        }
    }
    if (plainText(current) !== '' || /<img\b/i.test(current)) endLine(false);
    return lines;
}

/** Drops the formatting tags a removed letter leaves empty, and the space around the text. */
function tidy(html: string): string {
    let result = html;
    for (let previous = ''; previous !== result;) {
        previous = result;
        result = result.replace(/<(b|strong|i|em|u|span|font)\b[^>]*>(?:\s|&nbsp;)*<\/\1>/gi, '');
    }
    return result
        .replace(/^((?:<[^>]+>)*)(?:\s|&nbsp;)+/, '$1')
        .replace(/(?:\s|&nbsp;)+((?:<\/[^>]+>)*)$/, '$1');
}

function markerOf(line: Line): Marker | null {
    const match = LINE_MARKER.exec(line.html);
    if (!match) return null;
    if (line.inline && match[4] !== ')') return null;
    return { letter: match[3], style: `${match[2]}${match[4]}${match[3] === match[3].toUpperCase() ? 'A' : 'a'}` };
}

function withoutMarker(line: Line): string {
    return tidy(line.html.replace(LINE_MARKER, (whole, before: string) => before + (whole.match(/<\/[^>]+>/g)?.filter((tag) => !before.includes(tag)).join('') ?? '')));
}

/** The lines the options start on, for the last run of A, B, C… in one style; null when there is none. */
function optionStarts(lines: readonly Line[]): number[] | null {
    const markers = lines.map(markerOf);
    for (let first = lines.length - 1; first >= 0; first -= 1) {
        const marker = markers[first];
        if (!marker || marker.letter.toUpperCase() !== 'A') continue;
        const starts = [first];
        for (let index = first + 1; index < lines.length && starts.length < MULTIPLE_CHOICE_LETTERS.length; index += 1) {
            const next = markers[index];
            if (next?.style === marker.style && next.letter.toUpperCase() === MULTIPLE_CHOICE_LETTERS[starts.length]) starts.push(index);
        }
        if (starts.length >= MIN_OPTIONS) return starts;
    }
    return null;
}

const ANSWER_LINE = /^(?:do[ğg]ru\s+)?(?:cevap|yan[ıi]t|se[çc]enek|[şs][ıi]k|(?:correct\s+)?answer)(?:\s*(?:[ıi]s|[şs][ıi]kk[ıi]))?\s*[:=\-–]?\s*\(?([a-e])(?![a-zçğıöşü])[).:\-–\s]*/;
const EXPLANATION_LINE = /^(?:a[çc][ıi]klama(?:s[ıi])?|[çc][öo]z[üu]m|explanat[ıi]on)\s*[:\-–]\s*/;

/** Removes the first `count` characters of a line's text and keeps the formatting around the rest. */
function dropText(html: string, count: number): string {
    let left = count;
    return tidy(html.split(/(<[^>]+>|&nbsp;)/).map((part) => {
        if (left <= 0 || (part.startsWith('<') && part.endsWith('>'))) return part;
        const length = part === '&nbsp;' ? 1 : part.length;
        if (length <= left) { left -= length; return ''; }
        const rest = part.slice(left);
        left = 0;
        return rest;
    }).join(''));
}

/** How the text of a Question field divides over a multiple-choice note, or null when it does not. */
export function splitPastedQuestion(html: string): SplitQuestion | null {
    if (!html || html.length > MAX_LENGTH || STRUCTURED.test(html)) return null;
    if (!/[Bb](?:<\/[^>]+>)*\s?[).:\-–]/.test(html)) return null;
    const lines = toLines(html);
    const starts = optionStarts(lines);
    if (!starts) return null;

    const stem = lines.slice(0, starts[0]);
    while (stem.length > 0 && isBlank(stem[stem.length - 1])) stem.pop();
    while (stem.length > 0 && isBlank(stem[0])) stem.shift();

    const options = MULTIPLE_CHOICE_LETTERS.map(() => '');
    const explanation: string[] = [];
    let answer: MultipleChoiceLetter | null = null;
    let option = -1;
    let afterOptions = false;
    let blankBefore = false;
    for (let index = starts[0]; index < lines.length; index += 1) {
        const line = lines[index];
        if (starts[option + 1] === index) {
            option += 1;
            options[option] = withoutMarker(line);
            blankBefore = false;
            continue;
        }
        if (isBlank(line)) {
            blankBefore = true;
            continue;
        }
        const text = lower(line.text);
        const answerMatch = option === starts.length - 1 && answer === null ? ANSWER_LINE.exec(text) : null;
        const explanationMatch = option === starts.length - 1 ? EXPLANATION_LINE.exec(text) : null;
        if (answerMatch) {
            answer = answerMatch[1].toUpperCase() as MultipleChoiceLetter;
            afterOptions = true;
            const rest = dropText(line.html, answerMatch[0].length);
            // "Cevap: C) Sefazolin" repeats the option; only something new explains the answer.
            const repeated = plainText(options[MULTIPLE_CHOICE_LETTERS.indexOf(answer)]);
            if (plainText(rest) && lower(plainText(rest)) !== lower(repeated)) explanation.push(rest);
        } else if (explanationMatch) {
            afterOptions = true;
            const rest = dropText(line.html, explanationMatch[0].length);
            if (plainText(rest)) explanation.push(rest);
        } else if (afterOptions || (blankBefore && option === starts.length - 1)) {
            afterOptions = true;
            explanation.push(line.html);
        } else {
            // A long option runs over several lines in a PDF.
            options[option] = `${options[option]} ${line.html}`.trim();
        }
        blankBefore = false;
    }
    if (options.slice(0, starts.length).some((value) => !plainText(value) && !/<img\b/i.test(value))) return null;
    if (answer && !options[MULTIPLE_CHOICE_LETTERS.indexOf(answer)]) answer = null;

    return {
        question: stem.reduce((joined, line, index) => (index === 0 ? line.html : `${joined}${line.inline ? ' ' : '<br>'}${line.html}`), ''),
        options,
        answer,
        explanation: explanation.join('<br>'),
    };
}

/** The multiple-choice note's fields (Question, A–E, Answer, Explanation) after a split; what the text does not say is kept. */
export function fieldsAfterSplit(fields: readonly string[], split: SplitQuestion): string[] {
    const answerIndex = MULTIPLE_CHOICE_LETTERS.length + 1;
    const next = [...fields];
    next[0] = split.question;
    split.options.forEach((option, index) => { next[index + 1] = option; });
    if (split.answer) next[answerIndex] = split.answer;
    if (split.explanation && !next[answerIndex + 1]) next[answerIndex + 1] = split.explanation;
    else if (split.explanation) next[answerIndex + 1] = `${next[answerIndex + 1]}<br>${split.explanation}`;
    return next;
}

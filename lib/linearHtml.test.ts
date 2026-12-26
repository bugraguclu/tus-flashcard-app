import { describe, expect, it, vi } from 'vitest';
import {
    collapseLineBreaks, findContainers, replaceBetween, replaceClosed, replaceContainers, replaceHtmlTags,
    replaceTtsBlocks, stripMarkup, stripTags, tagTailStart,
} from './linearHtml';
import { avPlaybackOrder } from './reviewerAvSequence';
import { ankiTtsPlainText, extractAnkiTtsSegments } from './ankiTts';
import { authoredCanvas, documentCss } from './cardAppearance';
import { deckDescriptionRuns, markdownDescriptionHtml } from './deckDescription';
import { deckDescriptionText } from './deckNavigation';
import { humanizeCardText } from './displayText';
import { occlusionImageFilename, parseOcclusionField } from './imageOcclusion';
import { containsMathDelimiters, stripHtmlInsideMath } from './mathjax';
import { extractMediaFilenames, rewriteMediaReferences } from './mediaAttachment';
import { checksumFieldText } from './noteChecksum';
import { prepareEditorContent } from './richTextEditorContent';
import { stripHtmlForSearch, withoutClozeMarkup } from './searchGlob';
import { normalizeSearchText } from './searchText';
import { extractClozeNumbers, renderClozeAnswer, renderClozeQuestion } from './templateCloze';
import { encodeLocalMediaUrls, sanitizeUntrustedHtml, scrubCss, withoutSelfStart } from './templateSecurity';
import { renderTemplate } from './templates';
import { renderTypeAnswerDiff, typeAnswerPlainText } from './templateTypedAnswer';

vi.mock('react-native', () => ({ Platform: { OS: 'web', select: (o: Record<string, unknown>) => o.web ?? o.default } }));

/** A small fixed generator, so a failure can be run again. */
function random(seed: number): () => number {
    let state = seed;
    return () => {
        state = Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0;
        const mixed = Math.imul(state ^ (state >>> 12), 0x297a2d39);
        return ((mixed ^ (mixed >>> 15)) >>> 0) / 2 ** 32;
    };
}

const PIECES = [
    '<', '>', '"', "'", '/', ' ', '\n', 'a', 'b', '=', '[', ']', '(', ')', '{{', '}}', '::', ':', '-->', '<!--', '\\(', '\\)', '\\[', '\\]',
    '<b>', '</b>', '<p>', '</p>', '<br>', '<style>', '<style ', '</style>', '</style >', '<script>', '</script>', '< script', '< / script >',
    '<audio ', '</audio>', '<video>', '</video >', '<img ', 'src=', ' src="', ' src=\'', 'data=', ' href="x"', 'x.png', '&amp;', '&lt;', '[sound:', '[sound:a.mp3]',
    '{{c1::', '{{c2::', '{{c1::image-occlusion:', 'rect:left=.1', ' hidden', '<div', '</div>', ' style="display:none"', '<tts ', ' service="anki"', '</tts>',
    '[anki:tts', ' lang=tr_TR]', '[/anki:tts]', 'url(', 'url("a.png")', '/*', '*/', '{', '}', '.card', 'background:', 'red', ';', '<?xml', '?>', '<!DOCTYPE', ' onclick=', '--', '→', '==',
];

function samples(count: number, seed: number, longest = 14): string[] {
    const next = random(seed);
    return Array.from({ length: count }, () => Array.from(
        { length: 1 + Math.floor(next() * longest) }, () => PIECES[Math.floor(next() * PIECES.length)],
    ).join(''));
}

/** The first inputs the two functions disagree on, for a readable failure. */
function differences(before: (text: string) => unknown, now: (text: string) => unknown, seed: number, count = 40_000): unknown[] {
    return samples(count, seed)
        .filter((text) => JSON.stringify(before(text)) !== JSON.stringify(now(text)))
        .slice(0, 5)
        .map((text) => ({ text, before: before(text), now: now(text) }));
}

const HTML_TAG = /<[a-zA-Z!\/?][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/g;

describe('the linear helpers give what the patterns gave', () => {
    const cases: [string, (text: string) => unknown, (text: string) => unknown][] = [
        ['tags', (t) => t.replace(/<[^>]+>/g, '·'), (t) => stripTags(t, '·')],
        ['comments', (t) => t.replace(/<!--[\s\S]*?-->/g, '·'), (t) => replaceClosed(t, '-->', /<!--[\s\S]*?-->/g, '·')],
        ['line breaks', (t) => t.replace(/\s*\n\s*/g, '·'), (t) => collapseLineBreaks(t, '·')],
        ['strict containers', (t) => t.replace(/<(style|script)\b[^>]*>([\s\S]*?)<\/\1>/gi, '($1|$2)'),
            (t) => replaceContainers(t, 'style|script', ({ name, inner }) => `(${name}|${inner})`)],
        ['trailing containers', (t) => t.match(/<(audio|video|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi) ?? [],
            (t) => findContainers(t, 'audio|video|style', { closer: 'trailing' }).map(({ match }) => match)],
        ['loose containers', (t) => t.replace(/<\s*(script|style|audio)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '·'),
            (t) => replaceContainers(t, 'script|style|audio', '·', { closer: 'loose', looseOpening: true })],
        ['any element', // Names without `:` and `-`: for `<div:x>` the pattern also tried `div`, which no browser does.
            (t) => t.replace(/[:-]/g, '').replace(/<([a-z][\w:-]*)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '·'),
            (t) => replaceContainers(t.replace(/[:-]/g, ''), null, '·', { closer: 'trailing' })],
        ['quoted tags', (t) => t.replace(HTML_TAG, '($&)'), (t) => replaceHtmlTags(t, (tag) => `(${tag})`)],
        ['quoted tags around stylesheets',
            (t) => t.replace(new RegExp(`<style\\b[^>]*>[\\s\\S]*?<\\/style\\s*>|${HTML_TAG.source}`, 'gi'), (piece) => (/^<style\b/i.test(piece) && /<\/style\s*>$/i.test(piece) && piece.indexOf('</') > 0 ? piece : `(${piece})`)),
            (t) => replaceHtmlTags(t, { tag: (tag) => (/^<style\b/i.test(tag) && /<\/style\s*>$/i.test(tag) && tag.indexOf('</') > 0 ? tag : `(${tag})`), skipStyleBlocks: true })],
        ['tags and sounds', (t) => t.replace(new RegExp(`(${HTML_TAG.source})|\\[sound:([^\\]]+)\\]`, 'gi'), (raw, tag, name) => (tag ? `(${raw})` : `{${name}}`)),
            (t) => replaceHtmlTags(t, { tag: (tag) => `(${tag})`, sound: (_marker, name) => `{${name}}` })],
        ['markup', (t) => t.replace(/<!--[\s\S]*?-->|<style\b[\s\S]*?>[\s\S]*?<\/style>|<script\b[\s\S]*?>[\s\S]*?<\/script>|<[\s\S]*?>/gi, ''), (t) => stripMarkup(t)],
        ['speech blocks', (t) => t.replace(/\[anki:tts\b([^\]]*)\]([\s\S]*?)\[\/anki:tts\]/gi, '($1|$2)'), (t) => replaceTtsBlocks(t, (options, content) => `(${options}|${content})`)],
        ['math', (t) => t.replace(/(\\[([])([\s\S]*?)(\\[)\]])/g, '($2)'), (t) => replaceBetween(t, /\\[([]/g, /\\[)\]]/g, (inner) => `(${inner})`)],
        ['tag tails', (t) => t.match(/\/?\s*>$/)?.index ?? null, tagTailStart],
    ];
    it.each(cases)('%s', (name, before, now) => {
        expect(differences(before, now, name.length * 7919)).toEqual([]);
    });
});

describe('the modules that moved to them read text as before', () => {
    const MEDIA_TAG = /<\b(?:img|audio|video|object|source)\b[^>]+\b(?:src|data)=(?:"([^"]+)"|'([^']+)'|([^ >]+))[^>]*>/gi;
    const MARKUP = /<!--[\s\S]*?-->|<style\b[\s\S]*?>[\s\S]*?<\/style>|<script\b[\s\S]*?>[\s\S]*?<\/script>|<[\s\S]*?>/gi;
    const withoutAmpersand = (check: (text: string) => unknown) => (text: string) => check(text.replace(/&/g, ''));
    // Only plain names are compared; which other links a stylesheet may keep is templates.test.ts's subject.
    const keptName = (name: string) => (/^[\w.]+$/.test(name) ? `«${name}»` : 'none');
    const plainCss = (check: (text: string) => string) => (text: string) => check(text.replace(/[&\\@<]|image/g, ''));
    const cases: [string, (text: string) => unknown, (text: string) => unknown][] = [
        ['checksum text', withoutAmpersand((t) => t.replace(MEDIA_TAG, (_tag, a, b, c) => ` ${a ?? b ?? c ?? ''} `).replace(MARKUP, '')), withoutAmpersand(checksumFieldText)],
        ['a list row', withoutAmpersand((t) => t
            .replace(/\[sound:[^\]]*\]/gi, ' 🔊 Ses ')
            .replace(/<audio\b[^>]*>[\s\S]*?<\/audio>/gi, ' 🔊 Ses ').replace(/<audio\b[^>]*\/?>/gi, ' 🔊 Ses ')
            .replace(/<video\b[^>]*>[\s\S]*?<\/video>/gi, ' 🎬 Video ').replace(/<video\b[^>]*\/?>/gi, ' 🎬 Video ')
            .replace(/<img\b[^>]*\/?>/gi, ' 🖼️ Görsel ')
            .replace(/(?:\{\{c\d+::image-occlusion:[^}]*\}\}\s*)+/g, ' 🖼️ Görüntü örtme ')
            .replace(/\{\{c\d+::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g, '$1')
            .replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(?:p|div)\b[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()), withoutAmpersand((t) => humanizeCardText(t))],
        ['stylesheet of a document', (t) => Array.from(t.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), (match) => match[1]).join('\n'), documentCss],
        ['occlusion picture', (t) => {
            const match = /<img\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(t);
            return (match ? match[1] ?? match[2] ?? match[3] ?? '' : '').replace(/&lt;/g, '<').replace(/&amp;/g, '&') || null;
        }, occlusionImageFilename],
        ['occlusion shapes', (t) => Array.from(t.matchAll(/\{\{c(\d+)(?:,\d+)*::image-occlusion:([\s\S]*?)\}\}/g), (match) => match[0]), (t) => parseOcclusionField(t).map((shape) => shape.source)],
        ['cloze search', (t) => {
            let text = t;
            for (let previous = ''; text !== previous;) {
                previous = text;
                text = text.replace(/\{\{c\d+::((?:(?!\{\{c\d+::)[\s\S])*?)(?:::(?:(?!\{\{c\d+::)[\s\S])*?)?\}\}/g, '$1');
            }
            return text;
        }, withoutClozeMarkup],
        ['search text', (t) => t.replace(/<img[^>]*?src=["']?([^"'>\s]+)["']?[^>]*>/gi, ' $1 ').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&'), stripHtmlForSearch],
        ['math in a cloze', (t) => t.replace(/(\\[([])([\s\S]*?)(\\[)\]])/g, (_match, open: string, inner: string, close: string) => `${open}${inner.replace(/<!--[\s\S]*?-->|<style\b[\s\S]*?>[\s\S]*?<\/style\s*>|<script\b[\s\S]*?>[\s\S]*?<\/script\s*>|<[^>]*>/gi, '')}${close}`), stripHtmlInsideMath],
        ['math test', (t) => /\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/.test(t.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')), containsMathDelimiters],
        ['ruby', (t) => t.replace(/[{}]/g, '').replace(/ ?([^ >]+?)\[(.+?)\]/g, '<ruby><rb>$1</rb><rt>$2</rt></ruby>'),
            (t) => renderTemplate('{{furigana:F}}', { fields: { F: t.replace(/[{}]/g, '') } }).replace(/^$/, '')],
        ['stylesheet links', plainCss((t) => t.replace(/url\(\s*(['"]?)([\s\S]*?)\1\s*\)/gi, (_match, _quote, raw: string) => keptName(raw.trim()))),
            plainCss((t) => scrubCss(t).replace(/url\("([^"]*)"\)/g, (_match, name: string) => keptName(name)))],
    ];
    it.each(cases)('%s', (name, before, now) => {
        const failures = differences(before, now, name.length * 104729, 30_000)
            // The furigana blocks may turn `[anki:tts]` text into speech; that is another test's subject.
            .filter((entry) => !(name === 'ruby' && /anki:tts/i.test((entry as { text: string }).text)));
        expect(failures).toEqual([]);
    });
});

describe('hostile text', () => {
    const LENGTH = 50_000;
    const fill = (piece: string) => piece.repeat(Math.ceil(LENGTH / piece.length));
    const hostile = [
        '<', '<a ', '<a "', "<a '", '<b hidden', '<b style="', '<!--', '<style>', '<style ', '<script>', '<audio>', '<audio ', '<img ', '<img src="', '<span class="a ', '<tts ', '<p>', '<p>&nbsp;', '</b>',
        '[sound:', '[anki:tts ', '[[type:', '[', '[a](', '{{c1::', '{{', '{{c1::image-occlusion:', '{{#a}}', '{', 'a{', '\\(', '\\[', 'url(', 'url("', 'rgb(', '/*', '&', '-', '=', '*a', '`a', 'a[', ' src="',
    ].flatMap((piece) => [fill(piece), `${fill(piece)}>`, `x${fill(piece)}}x}}</style>)]`])
        .concat([`<a${' '.repeat(LENGTH)}`, `a${' '.repeat(LENGTH)}b`, `<a${' '.repeat(LENGTH)}x>`, `url(${' '.repeat(LENGTH)}x`, `.card{background:${fill('rgb(')}}`, `# ${' '.repeat(LENGTH)}x`, `x${'\n'.repeat(LENGTH)}`]);
    const readers: Record<string, (text: string) => unknown> = {
        sanitizeUntrustedHtml, encodeLocalMediaUrls, withoutSelfStart, scrubCss, checksumFieldText, humanizeCardText, ankiTtsPlainText,
        segments: (t) => extractAnkiTtsSegments(t, false), avPlaybackOrder: (t) => avPlaybackOrder(t, false),
        authoredCanvas, documentCss, deckDescriptionRuns, markdownDescriptionHtml, deckDescriptionText,
        parseOcclusionField, occlusionImageFilename, containsMathDelimiters, stripHtmlInsideMath,
        media: (t) => extractMediaFilenames([t]), rewrite: (t) => rewriteMediaReferences(t, { 'a.png': 'b.png' }),
        prepareEditorContent: (t) => prepareEditorContent(t, 'e'), stripHtmlForSearch, withoutClozeMarkup, normalizeSearchText,
        extractClozeNumbers, clozeQuestion: (t) => renderClozeQuestion(t, 1), clozeAnswer: (t) => renderClozeAnswer(t, 1),
        typeAnswerPlainText, diff: (t) => renderTypeAnswerDiff(t.slice(0, 4096), `x${t}`),
        template: (t) => renderTemplate(t, { fields: { a: t }, side: 'question' }),
        filters: (t) => ['text', 'furigana', 'cloze', 'type', 'hint'].map((filter) => renderTemplate(`{{${filter}:a}}`, { fields: { a: t }, clozeOrd: 1, side: 'answer', typedAnswer: 'x' })),
    };
    it.each(Object.keys(readers))('%s reads 50,000 characters of it without stalling', (name) => {
        const slow = hostile.map((text) => {
            const start = process.cpuUsage().user;
            readers[name](text);
            return { text: text.slice(0, 24), ms: Math.round((process.cpuUsage().user - start) / 1000) };
        // Processor time, so a busy machine does not count against it. The old patterns took minutes.
        }).filter(({ ms }) => ms > 1000);
        expect(slow).toEqual([]);
    }, 60_000);
});

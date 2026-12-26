// Plain-text projection of a card field for list views (Kartlarım, empty cards).
// Fields legitimately hold raw HTML and Anki media markup; showing that markup as a
// "card name" is unreadable, so media becomes a small labeled icon and tags are dropped.

import { decodeHtmlText } from './htmlEntities';
import { replaceBetween, replaceClosed, replaceContainers, stripTags } from './linearHtml';

const SOUND = ' 🔊 Ses ';
const VIDEO = ' 🎬 Video ';
const PICTURE = ' 🖼️ Görsel ';

const OCCLUSION_HEAD = /\{\{c\d+::image-occlusion:/g;

/** Every run of Image Occlusion deletions, white space between them included, as one label. */
function replaceOcclusionRuns(text: string, label: string): string {
    const head = new RegExp(OCCLUSION_HEAD);
    let out = '';
    let copied = 0;
    let runEnd = -1;
    for (let match = head.exec(text); match; match = head.exec(text)) {
        const brace = text.indexOf('}', head.lastIndex);
        if (brace < 0) break;
        if (text[brace + 1] !== '}') {
            head.lastIndex = brace;
            continue;
        }
        let end = brace + 2;
        while (end < text.length && /\s/.test(text[end])) end++;
        if (match.index !== runEnd) out += text.slice(copied, match.index) + label;
        copied = end;
        runEnd = end;
        head.lastIndex = end;
    }
    return copied === 0 ? text : out + text.slice(copied);
}

const BLOCK_TAG = /<\/?(?:address|article|aside|blockquote|dd|details|div|dl|dt|figcaption|figure|footer|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|tbody|td|tfoot|th|thead|tr|ul)\b[^>]*>/gi;

type HumanizeCardTextOptions = {
    showAudioFilenames?: boolean;
    /** The Browser already shows the image itself; keep its text label without an emoji. */
    showImageIcon?: boolean;
};

function safeAudioFilename(raw: string): string {
    const decoded = String(raw)
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;/gi, "'")
        .replace(/&amp;/gi, '&');
    const basename = decoded.split(/[\\/]/).filter(Boolean).pop() ?? '';
    return basename
        .replace(/[\u0000-\u001f\u007f<>"']/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120);
}

function audioSourceFromTag(tag: string): string {
    const match = tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    return safeAudioFilename(match?.[1] ?? match?.[2] ?? match?.[3] ?? '');
}

/** Human-friendly one-line rendering of a field: media → icons, HTML and cloze markup stripped. */
export function humanizeCardText(text: string, options: HumanizeCardTextOptions = {}): string {
    let result = text || '';

    const audioLabel = (filename: string) => (options.showAudioFilenames && filename ? ` 🔊 ${filename} ` : SOUND);
    result = replaceClosed(result, ']', /\[sound:([^\]]*)\]/gi, (_match, filename: string) => audioLabel(safeAudioFilename(filename)));
    result = replaceContainers(result, 'audio', ({ match }) => audioLabel(audioSourceFromTag(match)));
    result = replaceClosed(result, '>', /<audio\b[^>]*>/gi, (tag) => audioLabel(audioSourceFromTag(tag)));
    result = replaceContainers(result, 'video', VIDEO);
    result = replaceClosed(result, '>', /<video\b[^>]*>/gi, VIDEO);
    result = replaceClosed(result, '>', /<img\b[^>]*>/gi, options.showImageIcon === false ? PICTURE.replace('🖼️ ', '') : PICTURE);

    // Image Occlusion keeps its masks as clozes ("{{c1::image-occlusion:rect:left=.1:…}}"). They
    // are shapes drawn over the picture, not words, so a run of them reads as one label.
    result = replaceOcclusionRuns(result, options.showImageIcon === false ? ' Görüntü örtme ' : ' 🖼️ Görüntü örtme ');

    // Cloze notes store their prompt as "{{c1::answer::hint}}". A list row is not a review, so
    // show the text a human would read rather than the deletion syntax.
    result = replaceBetween(result, /\{\{c\d+::/g, /\}\}/g, (inner) => {
        const hint = inner.indexOf('::');
        return hint < 0 ? inner : inner.slice(0, hint);
    });

    // A block boundary separates words; inline formatting sits inside a word run, so
    // "<b>Mitral</b>, triküspit" reads "Mitral, triküspit", not "Mitral , triküspit".
    result = stripTags(replaceClosed(result.replace(/<br\s*\/?>/gi, ' '), '>', BLOCK_TAG, ' '));

    // The markup is gone, so what is left is text: "&#x27;" is an apostrophe and "&uuml;" a "ü".
    return decodeHtmlText(result).replace(/\s+/g, ' ').trim();
}

import { describe, expect, it } from 'vitest';
import { Colors } from '../constants/theme';
import { editorDocument } from '../components/editor/fieldDocument';
import { ankiTtsPlainText } from './ankiTts';
import { authoredCanvas } from './cardAppearance';
import { rewriteMediaReferences } from './mediaAttachment';
import type { Note, NoteType } from './models';
import { extractClozeNumbers, nextClozeNumber, renderClozeAnswer, renderClozeQuestion } from './templateCloze';
import { renderCardHtml, renderTemplate, shouldGenerateCard } from './templates';

/* What a shared deck or an add-note link can carry to stop the app instead of teaching something. */

const noteType = (qfmt: string, css = ''): NoteType => ({
    id: 1, name: 'Paket', kind: 'standard', css, sortFieldIdx: 0, mod: 0,
    fields: [{ name: 'Ön', ord: 0, sticky: false }],
    templates: [{ name: 'Kart 1', ord: 0, qfmt, afmt: '{{FrontSide}}' }],
} as unknown as NoteType);
const note = (...fields: string[]): Note => ({ id: 1, noteTypeId: 1, fields, tags: [] } as unknown as Note);

describe('names that every object has', () => {
    const names = ['constructor', 'toString', '__proto__', 'hasOwnProperty'];

    it('renders a template that asks for one as an empty field', () => {
        for (const name of names) {
            const template = `a{{${name}}}b{{text:${name}}}c{{type:${name}}}d{{#${name}}}x{{/${name}}}{{^${name}}}y{{/${name}}}`;
            expect(renderTemplate(template, { fields: { Ön: 'kalp' }, side: 'question' })).toBe('abcdy');
            expect(shouldGenerateCard(noteType(`{{${name}}}`), note('kalp'), 0)).toBe(false);
            expect(renderCardHtml(noteType(`{{Ön}}{{furigana:${name}}}`), note('kalp'), 0, 'answer')).toContain('kalp');
        }
    });

    it('reads one in a stylesheet, a file name or an entity as plain text', () => {
        for (const name of names) {
            expect(authoredCanvas(`.card{background:${name}}`)).toBe(name === 'toString' || name === 'hasOwnProperty' ? 'none' : authoredCanvas('.card{background:foo}'));
            expect(rewriteMediaReferences(`<img src="${name}"> <img src="a.png">`, { 'a.png': 'b.png' })).toBe(`<img src="${name}"> <img src="b.png">`);
        }
        expect(ankiTtsPlainText('&constructor; kalp')).toBe('&constructor; kalp');
    });
});

describe('nesting', () => {
    it('renders sections as deep as a template puts them', () => {
        const depth = 60_000;
        const template = `${'{{#Ön}}'.repeat(depth)}{{Ön}}${'{{/Ön}}'.repeat(depth)}`;
        expect(renderTemplate(template, { fields: { Ön: 'kalp' } })).toBe('kalp');
    });

    it('keeps deletions inside deletions from growing without end', () => {
        const nested = (depth: number) => `${'{{c1::'.repeat(depth)}<b>kalp & damar</b>${'}}'.repeat(depth)}`;
        expect(renderClozeQuestion(nested(3), 1)).toContain('data-cloze="');
        // Thirteen levels of this field (120 characters) took half a minute, and each further one tripled it.
        for (const depth of [15, 60, 5_000]) {
            expect(renderClozeQuestion(nested(depth), 1).length).toBeLessThan(1_000_000);
            if (depth < 64) expect(renderClozeAnswer(nested(depth), 1)).toContain('kalp & damar');
            expect(extractClozeNumbers(nested(depth))).toEqual([1]);
        }
    });

    it('still reads real nested deletions and unclosed ones', () => {
        expect(extractClozeNumbers('{{c1::a {{c2::b}} {{c3::c}}}} {{c4::d')).toEqual([1, 2, 3]);
        const many = '{{c9::x '.concat('{{c1::a}}'.repeat(200_000));
        expect(extractClozeNumbers(many)).toEqual([1]);
        expect(nextClozeNumber([Array.from({ length: 200_000 }, (_, index) => `{{c${index + 1}::a}}`).join('')])).toBe(200_001);
    });
});

describe('repetition', () => {
    it('stops filling a template that repeats one long field without end', () => {
        const field = `<b>${'kalp '.repeat(20_000)}</b>`;
        const repeated = renderTemplate('{{Ön}}'.repeat(100_000), { fields: { Ön: field } });
        expect(repeated.length).toBeLessThan(70_000_000);
        expect(repeated.startsWith(field)).toBe(true);
        expect(renderTemplate(`{{${'text:'.repeat(100_000)}Ön}}!`, { fields: { Ön: field } })).toBe('!');
        expect(renderTemplate('{{Ön}}'.repeat(50), { fields: { Ön: field } })).toBe(field.repeat(50));
    });
});

describe('the editor frame', () => {
    it('writes a field name from a package as text, never as attributes', () => {
        const name = '" autofocus onfocus="x" data-a=\'<b>';
        const html = editorDocument('kalp', name, Colors, 16, false, 120, false, 'nonce', 'contained');
        const editor = /<div id="editor"[^>]*>/.exec(html)![0];
        expect(editor).toContain('data-placeholder="&quot; autofocus onfocus=&quot;x&quot; data-a=&#039;&lt;b&gt;"');
    });
});

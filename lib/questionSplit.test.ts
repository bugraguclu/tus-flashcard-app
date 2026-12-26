import { describe, expect, it } from 'vitest';
import { fieldsAfterSplit, splitPastedQuestion } from './questionSplit';

const lines = (...rows: string[]) => rows.map((row) => `<div>${row || '<br>'}</div>`).join('');

describe('splitting a pasted question over its fields', () => {
    it('reads a question copied as lines, with its answer and explanation', () => {
        expect(splitPastedQuestion(lines(
            '12. Aşağıdakilerden hangisi bir beta-laktamdır?', 'A) Gentamisin', 'B) Sefazolin', 'C) Klindamisin', 'D) Vankomisin', 'E) Linezolid',
            'Cevap: B', 'Açıklama: Sefalosporinler beta-laktamdır.',
        ))).toEqual({
            question: '12. Aşağıdakilerden hangisi bir beta-laktamdır?',
            options: ['Gentamisin', 'Sefazolin', 'Klindamisin', 'Vankomisin', 'Linezolid'],
            answer: 'B',
            explanation: 'Sefalosporinler beta-laktamdır.',
        });
    });

    it('reads options on one row, two to a row, and wrapped over lines', () => {
        const names = ['bir', 'iki', 'üç', 'dört', 'beş'];
        expect(splitPastedQuestion('Hangisi? A) bir B) iki C) üç D) dört E) beş')?.options).toEqual(names);
        expect(splitPastedQuestion(lines('Hangisi?', 'A) bir &nbsp; B) iki', 'C) üç &nbsp; D) dört', 'E) beş'))?.options).toEqual(names);
        expect(splitPastedQuestion('Hangisi?<br>A) uzun bir<br>şık metni<br>B) iki<br>C) üç')?.options)
            .toEqual(['uzun bir şık metni', 'iki', 'üç', '', '']);
    });

    it.each([
        ['A.', 'B.', 'C.', 'D.'], ['(A)', '(B)', '(C)', '(D)'], ['a)', 'b)', 'c)', 'd)'], ['A -', 'B -', 'C -', 'D -'], ['A:', 'B:', 'C:', 'D:'],
    ])('knows the letters written as %s', (...marks) => {
        expect(splitPastedQuestion(lines('Soru?', ...marks.map((mark, index) => `${mark} şık ${index}`)))?.options)
            .toEqual(['şık 0', 'şık 1', 'şık 2', 'şık 3', '']);
    });

    it('keeps formatting, pictures and the lines of the stem', () => {
        const split = splitPastedQuestion('<p>45 yaşında <b>erkek</b>.</p><p>I. ateş<br>II. öksürük</p><img src="ekg.png"><p><b>A)</b> yalnız I</p><p><b>B) I ve II</b></p><p>C) <i>S. aureus</i></p>');
        expect(split?.question).toBe('45 yaşında <b>erkek</b>.<br>I. ateş<br>II. öksürük<br><img src="ekg.png">');
        expect(split?.options.slice(0, 3)).toEqual(['yalnız I', '<b>I ve II</b>', '<i>S. aureus</i>']);
    });

    it.each([
        ['Doğru cevap: C', 'C', ''], ['CEVAP D', 'D', ''], ['Yanıt: (A)', 'A', ''], ['Doğru Cevap: B) iki', 'B', ''],
        ['Cevap: C - Çünkü kalsiyum bağlar.', 'C', 'Çünkü kalsiyum bağlar.'], ['Answer: d', 'D', ''],
    ])('finds the answer in "%s"', (row, answer, explanation) => {
        expect(splitPastedQuestion(lines('Soru?', 'A) bir', 'B) iki', 'C) üç', 'D) dört', row))).toMatchObject({ answer, explanation });
    });

    it('takes a paragraph of its own under the options as the explanation', () => {
        expect(splitPastedQuestion(lines('Soru?', 'A) bir', 'B) iki', 'C) üç', '', 'Kaynak: ders notu')))
            .toMatchObject({ options: ['bir', 'iki', 'üç', '', ''], answer: null, explanation: 'Kaynak: ders notu' });
        // An option that only starts like an answer line stays an option's text.
        expect(splitPastedQuestion(lines('Soru?', 'A) bir', 'B) iki', 'C) Yanıt alınamaz'))?.answer).toBeNull();
    });

    it('leaves alone what is not a question with options', () => {
        for (const html of [
            '', 'Vitamin B) eksikliği', lines('A) bir', 'B) iki'), lines('Hepatit A, B. ve C. tipleri'), '<ul><li>A) bir</li><li>B) iki</li><li>C) üç</li></ul>',
            lines('Soru?', 'A)', 'B)', 'C)'), lines('A) bir', 'C) üç', 'D) dört'),
        ]) expect(splitPastedQuestion(html), html).toBeNull();
    });

    it('fills the note, and keeps an answer and explanation the text does not give', () => {
        const split = splitPastedQuestion(lines('Soru?', 'A) bir', 'B) iki', 'C) üç'))!;
        expect(fieldsAfterSplit(['x', '', '', '', '', '', 'C', 'notum'], split)).toEqual(['Soru?', 'bir', 'iki', 'üç', '', '', 'C', 'notum']);
        const named = splitPastedQuestion(lines('Soru?', 'A) bir', 'B) iki', 'C) üç', 'Cevap: A', 'Çünkü.'))!;
        expect(fieldsAfterSplit(['x', '', '', '', '', '', '', ''], named)).toEqual(['Soru?', 'bir', 'iki', 'üç', '', '', 'A', 'Çünkü.']);
    });

    it('answers at once for a long text without options', () => {
        const long = lines(...Array.from({ length: 400 }, (_, index) => `Satır ${index} B) metin`));
        const started = performance.now();
        expect(splitPastedQuestion(long)).toBeNull();
        expect(performance.now() - started).toBeLessThan(200);
    });
});

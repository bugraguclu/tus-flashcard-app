import { describe, expect, it } from 'vitest';
import { describeError, MAX_MESSAGE_LENGTH, MAX_STACK_FRAMES, redactComponentStack, redactErrorText } from './errorRedaction';

describe('redactErrorText', () => {
    it('keeps what the engine says about the code', () => {
        expect(redactErrorText('undefined is not a function')).toBe('undefined is not a function');
        expect(redactErrorText("Cannot read property 'length' of undefined")).toBe("Cannot read property 'length' of undefined");
        expect(redactErrorText("Cannot read properties of undefined (reading 'length')")).toBe("Cannot read properties of undefined (reading 'length')");
        expect(redactErrorText('Maximum call stack size exceeded')).toBe('Maximum call stack size exceeded');
        expect(redactErrorText('no such table: cards_fts')).toBe('no such table: cards_fts');
        expect(redactErrorText('UNIQUE constraint failed: notes.guid')).toBe('UNIQUE constraint failed: notes.guid');
        expect(redactErrorText("Property 'cardId' doesn't exist")).toBe("Property 'cardId' doesn't exist");
    });

    it.each([
        // JSON.parse in Hermes, V8 and Safari quotes the text it was given.
        'JSON Parse error: Unexpected token: Miyokard',
        'Unexpected token \'M\', "Miyokard enfarktüsü" is not valid JSON',
        'JSON Parse error: Unexpected identifier "Miyokard"',
        // SQLite quotes the word near the mistake, or names it as a column with no quotes at all.
        'Error code 1: near "Miyokard": syntax error',
        'no such column: Miyokard',
        'fts5: syntax error near "Miyokard enfarktüsü" (code 1)',
        // The app's own errors name decks, and SQL is repeated after a failure.
        'Miyokard adlı deste zaten var',
        "SQL exec failed: x\nSQL: INSERT INTO notes VALUES ('Miyokard', 'it''s Miyokard')",
        'Backup not found: Miyokard.colpkg',
        "Cannot read property 'Miyokard' of undefined",
        'No key miyokard_enfarktusu or MiyokardEnfarktusu or miyokardEnfarktusu',
        'unterminated "Miyokard',
        '‘Miyokard’ «Miyokard» “Miyokard” `Miyokard`',
        'MİYOKARD enfarktüsü',
    ])('never keeps card, search or deck text: %s', (message) => {
        const text = redactErrorText(message);
        expect(text.toLocaleLowerCase('tr')).not.toMatch(/miyokard|mi̇yokard|enfarkt/i);
    });

    it('drops addresses, e-mails, paths, tokens and long numbers', () => {
        const text = redactErrorText(
            'Request failed https://host.example/api?token=abc123&mail=a@b.co for ayse.yilmaz@example.com '
            + 'at /Users/ayse/Library/x.db file:///var/mobile/ayse/deste.apkg Bearer eyJhbGciOi.J9 +90 532 123 45 67 1700000000000',
        );
        expect(text).not.toMatch(/host|api\?|token=|abc|ayse|yilmaz|example|apkg|eyJ|532|1700/);
        expect(text).toContain('<url>');
        expect(text).toContain('<email>');
        expect(text).toContain('<path>');
        expect(text).toContain('<number>');
    });

    it('stays short and quick for a huge or odd input', () => {
        expect(redactErrorText('error '.repeat(200_000)).length).toBeLessThanOrEqual(MAX_MESSAGE_LENGTH);
        const startedAt = Date.now();
        redactErrorText('a@'.repeat(500_000));
        redactErrorText(`'${'x'.repeat(500_000)}`);
        expect(Date.now() - startedAt).toBeLessThan(500);
        expect(redactErrorText(undefined)).toBe('');
        expect(redactErrorText({ toString: () => 'Miyokard' })).toBe('');
    });
});

/** The frames kept of an error whose stack is this text. */
const framesOf = (stack: string) => describeError({ stack }).stack;

describe('stacks', () => {
    it('takes nothing from a message of several lines, whatever its lines look like', () => {
        const message = 'Render failed for <b>Etiyoloji</b>\nin Tetani\nin Vitro (x)\nTetani@Miyokard.js:1:2\nat Vitro (Kalp.js:3:4)';
        const error = Object.assign(new Error(message), { stack: `Error: ${message}\n    at render (a.js:1:2)` });
        expect(describeError(error).stack).toEqual(['render (a.js:1:2)']);
        expect(framesOf('Error: x\nin Tetani\n    at render (a.js:1:2)')).toEqual(['render (a.js:1:2)']);
    });

    it('keeps function, file and position from every engine, without folders or addresses', () => {
        expect(framesOf([
            'TypeError: Miyokard',
            '    at renderCard (address at /private/var/containers/Bundle/ayse/main.jsbundle:1:23456)',
            '    at map (native)',
            '    at async load (https://host.example/uygulama/_expo/static/js/web/entry-ab12.js?user=ayse:10:20)',
            '    at https://host.example/entry-ab12.js:3:4',
            'flush@https://host.example/entry-ab12.js:5:6',
            '    at App (http://192.168.1.5:8081/index.bundle//&platform=ios&dev=true:7:8)',
        ].join('\n'))).toEqual([
            'renderCard (main.jsbundle:1:23456)',
            'map (native)',
            'async load (entry-ab12.js:10:20)',
            'entry-ab12.js:3:4',
            'flush (entry-ab12.js:5:6)',
            'App (index.bundle:7:8)',
        ]);
    });

    it('does not take a line of the message for a frame', () => {
        expect(framesOf('Error: at home (Miyokard)\nat Miyokard enfarktüsü\nayse@example.com:1:2\nin Miyokard ve kalp')).toEqual([]);
    });

    it('reads a component stack and stops at the limit', () => {
        expect(redactComponentStack('\n    in DeckRow (at decks.tsx:12)\n    in Card')).toEqual(['DeckRow', 'Card']);
        expect(framesOf('at f (a.js:1:2)\n'.repeat(500))).toHaveLength(MAX_STACK_FRAMES);
    });
});

describe('describeError', () => {
    it('reads the name, the native code and one cause', () => {
        const error = Object.assign(new TypeError('request failed', { cause: new Error('near "Miyokard": syntax error') }), { code: 'ERR_FILE' });
        error.stack = 'TypeError: request failed\n    at f (a.js:1:2)';
        expect(describeError(error)).toEqual({
            name: 'TypeError',
            message: "[ERR_FILE] request failed (cause: Error: near '…': syntax error)",
            stack: ['f (a.js:1:2)'],
        });
    });

    it('survives anything that can be thrown', () => {
        const hostile = new Proxy({}, { get() { throw new Error('no'); } });
        for (const value of [undefined, null, 3, 'timeout', Symbol('x'), {}, [], hostile, { name: 'Miyokard', message: 5, stack: 5 }]) {
            expect(describeError(value).name).toBe('Error');
        }
        expect(describeError('timeout').message).toBe('timeout');
    });
});

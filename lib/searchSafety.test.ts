import { describe, expect, it } from 'vitest';
import { ankiRegex } from './ankiRegex';
import { globMatcher, hierarchicalGlobMatcher, wordMatcher } from './searchGlob';
import { isValidSearchQuery } from './searchValidation';

describe('ankiRegex refuses exponential-backtracking patterns', () => {
    it.each([
        '(a+)+$',
        '^(\\w+\\s?)*$',
        '(x*)*y',
        '((ab)+)+c',
        '(?:[a-z]+)+!',
        '(a{2,})+b',
        '(?<word>\\d+)*z',
        '^(a|a)*$',
        '(a|aa)+$',
        '(?:.|\\s)*x',
        '(?i)(ş|Ş)+$',
        '(\\w|\\d)+!',
        '^(a?){26}a{26}$',
        '(\\w\\w?)+$',
        '(a?b?)*c',
        '(a{1,1000}){1,1000}',
        'a*a*a*b',
    ])('rejects %s', (pattern) => {
        expect(() => ankiRegex(pattern)).toThrow(SyntaxError);
    });

    it.each([
        '(a+)b+',
        '(ab)+',
        '(a|b)+',
        '\\(a+\\)+',
        '[(a+)]+',
        '(a+)?',
        '(a+){2}',
        'kalp\\s+(kası|kapağı)',
        '(?i)ŞEKER+',
        '^\\d+(\\.\\d+)?$',
        '(kalp|böbrek)+',
        '(foo|far)+',
        '(.|\\n)*x',
        '(?:\\s|&nbsp;)+',
        '(\\w\\s?)+',
        '(\\d{2}|[a-z]{2})+',
        '[\\p{L}\\]]+\\s*:\\s*\\S+',
        '.*kalp.*damar.*',
    ])('keeps %s', (pattern) => {
        expect(() => ankiRegex(pattern)).not.toThrow();
    });

    it('answers a refused term as invalid search syntax instead of hanging', () => {
        const started = Date.now();
        expect(isValidSearchQuery('re:"(a+)+$"')).toBe(false);
        expect(isValidSearchQuery('Back:re:"(\\w+\\s?)*$"')).toBe(false);
        expect(isValidSearchQuery('re:"kalp\\s+(kası|kapağı)"')).toBe(true);
        expect(Date.now() - started).toBeLessThan(1000);
    });
});

describe('legacy filtered-deck searches in the Card Browser', () => {
    it('reads is:relearn as relearning cards in Anki 26.09 terms', async () => {
        const { upgradeLegacyStateTerms } = await import('./searchQuery');
        expect(upgradeLegacyStateTerms('deck:Tıp is:relearn')).toBe('deck:Tıp (is:learn is:review)');
        expect(upgradeLegacyStateTerms('(-is:relearn or is:new)')).toBe('(-(is:learn is:review) or is:new)');
        expect(upgradeLegacyStateTerms('front:"is:relearn"')).toBe('front:"is:relearn"');
        expect(upgradeLegacyStateTerms('front:"old is:relearn text" is:relearn'))
            .toBe('front:"old is:relearn text" (is:learn is:review)');
        expect(upgradeLegacyStateTerms('"old is:relearn text"')).toBe('"old is:relearn text"');
        expect(isValidSearchQuery(upgradeLegacyStateTerms('is:relearn deck:Tıp'))).toBe(true);
        expect(isValidSearchQuery('is:relearn deck:Tıp')).toBe(false);
    });
});

describe('searches nobody means to type', () => {
    it('refuses deep nesting and book-sized words instead of running out of stack', () => {
        for (const search of [
            '('.repeat(5_000) + 'a' + ')'.repeat(5_000), '-('.repeat(100_000), 'a'.repeat(1_000_000), `re:${'('.repeat(9_000)}`,
        ]) expect(isValidSearchQuery(search)).toBe(false);
        expect(isValidSearchQuery('('.repeat(50) + 'a' + ')'.repeat(50))).toBe(true);
        expect(isValidSearchQuery(`nid:${Array.from({ length: 5_000 }, (_, id) => 1_700_000_000_000 + id).join(',')}`)).toBe(true);
    });

    it('answers a search full of wildcards on a long field at once', () => {
        const field = 'kalp damar beyin sinir '.repeat(1_000);
        const started = Date.now();
        expect(globMatcher('*a*i*r*e*n*k*l*q', { anchored: false })(field)).toBe(false);
        expect(globMatcher('*a*i*r*e*n*k*l*q*', { anchored: true })(field)).toBe(false);
        expect(wordMatcher('*a*i*r*e*n*k*q')(field)).toBe(false);
        expect(Date.now() - started).toBeLessThan(1_000);
    });

    it('matches wildcards exactly as one regex with a .* for each would', () => {
        const letters = ['a', 'b', ':', '*', '_', ' ', '\n'];
        let seed = 7;
        const pick = (count: number) => { seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648; return Math.floor(seed / 65_536) % count; };
        const word = (from: number, longest: number) => Array.from({ length: pick(longest + 1) }, () => letters[(from + pick(letters.length)) % letters.length]).join('');
        for (let round = 0; round < 600; round++) {
            const pattern = word(0, 5).replace(/\n/g, '');
            const value = word(0, 8);
            const source = pattern.replace(/\*/g, '.*').replace(/_/g, '.');
            const note = JSON.stringify([pattern, value]);
            expect(globMatcher(pattern, { anchored: true })(value), note).toBe(new RegExp(`^(?:${source})$`, 'isu').test(value));
            expect(globMatcher(pattern, { anchored: false })(value), note).toBe(new RegExp(source, 'isu').test(value));
            expect(hierarchicalGlobMatcher(pattern)(value), note).toBe(new RegExp(`^(?:${source})(?:::.*)?$`, 'isu').test(value));
            expect(wordMatcher(pattern)(value), note).toBe(new RegExp(`\\b${source}\\b`, 'iu').test(value));
        }
    });
});

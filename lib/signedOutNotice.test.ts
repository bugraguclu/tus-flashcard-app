import { describe, expect, it } from 'vitest';
import { signedOutNoticeText } from './signedOutNotice';

const tr = (turkish: string) => turkish;
const en = (_turkish: string, english: string) => english;

describe('signedOutNoticeText', () => {
    it('does not promise device storage in the browser', () => {
        expect(signedOutNoticeText('web', tr)).toBe('Hesap açmadan ilerlemen kaydedilmez');
        expect(signedOutNoticeText('web', tr)).not.toMatch(/cihaz/i);
        expect(signedOutNoticeText('web', en)).not.toMatch(/device/i);
    });

    it('says progress stays on the device on iPhone', () => {
        expect(signedOutNoticeText('ios', tr)).toBe('Hesap açmadan ilerlemen yalnızca bu cihazda kalır');
        expect(signedOutNoticeText('ios', en)).toMatch(/this device only/);
    });
});

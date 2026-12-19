import { describe, expect, it } from 'vitest';
import {
    isAccountScreenPath, rememberSignedOutNotice, signedOutNoticeSeenThisSession, signedOutNoticeText,
} from './signedOutNotice';

const tr = (turkish: string) => turkish;
const en = (_turkish: string, english: string) => english;

describe('signedOutNoticeText', () => {
    it('does not promise device storage in the browser', () => {
        expect(signedOutNoticeText('web', tr)).toBe('Hesap açmadan ilerlemen yalnızca bu tarayıcıda kalır');
        expect(signedOutNoticeText('web', tr)).not.toMatch(/cihaz/i);
        expect(signedOutNoticeText('web', en)).not.toMatch(/device/i);
    });

    it('says progress stays on the device on iPhone', () => {
        expect(signedOutNoticeText('ios', tr)).toBe('Hesap açmadan ilerlemen yalnızca bu cihazda kalır');
        expect(signedOutNoticeText('ios', en)).toMatch(/this device only/);
    });
});

describe('signed-out notice in a browser', () => {
    it('is remembered for the tab session, so a reload does not show it again', () => {
        const saved = new Map<string, string>();
        const store = { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); } };
        expect(signedOutNoticeSeenThisSession(store)).toBe(false);
        rememberSignedOutNotice(store);
        expect(signedOutNoticeSeenThisSession(store)).toBe(true);
    });

    it('shows as before when the browser refuses storage', () => {
        const blocked = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
        expect(() => rememberSignedOutNotice(blocked)).not.toThrow();
        expect(signedOutNoticeSeenThisSession(blocked)).toBe(false);
        expect(signedOutNoticeSeenThisSession(null)).toBe(false);
    });

    it('stays off the sign-in and account screens', () => {
        expect(isAccountScreenPath('/sign-in')).toBe(true);
        expect(isAccountScreenPath('/uygulama/account')).toBe(true);
        expect(isAccountScreenPath('/decks')).toBe(false);
        expect(isAccountScreenPath('/account-settings')).toBe(false);
    });
});

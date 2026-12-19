/** How long after the app settles the signed-out notice drops in, and how long it stays. */
export const SIGNED_OUT_NOTICE_DELAY_MS = 900;
export const SIGNED_OUT_NOTICE_VISIBLE_MS = 4000;

type Localize = (turkish: string, english: string) => string;

/**
 * What a learner without an account is told about their progress. On iPhone the collection lives
 * in the app, so the notice says it stays on the device. The browser's copy can go with the site's
 * data, so the web build does not promise that it is kept on the device; it says where the
 * progress is, which is true after a reload too (the sign-in screen says the same).
 */
export function signedOutNoticeText(platform: string, l: Localize): string {
    return platform === 'web'
        ? l('Hesap açmadan ilerlemen yalnızca bu tarayıcıda kalır', 'Without an account your progress stays in this browser only')
        : l('Hesap açmadan ilerlemen yalnızca bu cihazda kalır', 'Without an account your progress stays on this device only');
}

/** The screens where the learner is already deciding about an account; the notice would cover their buttons. */
export function isAccountScreenPath(pathname: string): boolean {
    return /(^|\/)(sign-in|account)(\/|$)/.test(pathname);
}

/** The part of `sessionStorage` this module uses; tests hand in their own. */
export interface NoticeSessionStore {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
}

const SESSION_KEY = 'tusankim.signedOutNoticeShown';

function browserSession(): NoticeSessionStore | null {
    try {
        return typeof sessionStorage === 'undefined' ? null : sessionStorage;
    } catch {
        return null;
    }
}

/**
 * "Once per launch" in a browser is once per tab session: every reload and every address typed
 * by hand loads the app again, and the notice must not come back over each page.
 */
export function signedOutNoticeSeenThisSession(store: NoticeSessionStore | null = browserSession()): boolean {
    try {
        return store?.getItem(SESSION_KEY) === '1';
    } catch {
        return false;
    }
}

export function rememberSignedOutNotice(store: NoticeSessionStore | null = browserSession()): void {
    try {
        store?.setItem(SESSION_KEY, '1');
    } catch {
        // Private mode without storage: the notice shows once per load, as before.
    }
}

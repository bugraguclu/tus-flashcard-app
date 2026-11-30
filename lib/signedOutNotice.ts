/** How long after the app settles the signed-out notice drops in, and how long it stays. */
export const SIGNED_OUT_NOTICE_DELAY_MS = 900;
export const SIGNED_OUT_NOTICE_VISIBLE_MS = 4000;

type Localize = (turkish: string, english: string) => string;

/**
 * What a learner without an account is told about their progress. On iPhone the collection lives
 * in the app, so the notice says it stays on the device. The browser's copy can go with the site's
 * data, so the web build does not promise that it is kept on the device.
 */
export function signedOutNoticeText(platform: string, l: Localize): string {
    return platform === 'web'
        ? l('Hesap açmadan ilerlemen kaydedilmez', 'Without an account your progress is not saved')
        : l('Hesap açmadan ilerlemen yalnızca bu cihazda kalır', 'Without an account your progress stays on this device only');
}

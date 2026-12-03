/** Wording for Gold weeks and card hours, shared by the reviewer, the catalog and Settings. */

type Localize = (turkish: string, english: string) => string;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** `5 sa 12 dk`, `3 gün 4 sa`, `12 dk`; never "0 dk" while time is left (rounded up). */
export function formatGoldRemaining(ms: number, l: Localize): string {
    const minutes = Math.max(0, Math.ceil(ms / MINUTE));
    if (minutes >= 24 * 60) {
        const days = Math.floor(minutes / (24 * 60));
        const hours = Math.floor((minutes % (24 * 60)) / 60);
        return hours > 0 ? l(`${days} gün ${hours} sa`, `${days} d ${hours} h`) : l(`${days} gün`, `${days} d`);
    }
    if (minutes >= 60) {
        const hours = Math.floor(minutes / 60);
        const rest = minutes % 60;
        return rest > 0 ? l(`${hours} sa ${rest} dk`, `${hours} h ${rest} min`) : l(`${hours} sa`, `${hours} h`);
    }
    return l(`${minutes} dk`, `${minutes} min`);
}

/** The same remaining time read in full by VoiceOver. */
export function spokenGoldRemaining(ms: number, l: Localize): string {
    const minutes = Math.max(0, Math.ceil(ms / MINUTE));
    const days = Math.floor(minutes / (24 * 60));
    const hours = Math.floor((minutes % (24 * 60)) / 60);
    const rest = minutes % 60;
    const parts = [
        days ? l(`${days} gün`, `${days} ${days === 1 ? 'day' : 'days'}`) : '',
        hours ? l(`${hours} saat`, `${hours} ${hours === 1 ? 'hour' : 'hours'}`) : '',
        rest || (!days && !hours) ? l(`${rest} dakika`, `${rest} ${rest === 1 ? 'minute' : 'minutes'}`) : '',
    ].filter(Boolean);
    return parts.join(' ');
}

/** `3 davet hakkın kaldı`, or that none are left. */
export function inviteRemainingLabel(remaining: number, l: Localize): string {
    return remaining > 0
        ? l(`${remaining} davet hakkın kaldı`, `${remaining} ${remaining === 1 ? 'invitation' : 'invitations'} left`)
        : l('Davet hakların doldu', 'No invitations left');
}

export { DAY as GOLD_DAY_MS };

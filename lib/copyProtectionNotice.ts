import { alert } from './confirm';
import { translateActive } from './i18n';

/**
 * The copyright notice shown when a copy or a screenshot of a free Gold-week card is attempted
 * (docs/DENEME_VE_DAVET.md). One attempt often fires several events (a long press, then a
 * selection, then the menu), so the notice shows at most once in a short while.
 */
const QUIET_MS = 4000;
let lastShownAt = -Infinity;
let showing = false;

export function notifyCopyBlocked(now: number = Date.now()): boolean {
    if (showing || now - lastShownAt < QUIET_MS) return false;
    lastShownAt = now;
    showing = true;
    alert(translateActive('gold.copyBlockedTitle'), translateActive('gold.copyBlocked'), () => {
        showing = false;
    });
    // A dialog host that never reports its dismissal must not silence the notice for good.
    setTimeout(() => { showing = false; }, QUIET_MS);
    return true;
}

/** Test hook: forget the last notice. */
export function resetCopyBlockedNotice(): void {
    lastShownAt = -Infinity;
    showing = false;
}

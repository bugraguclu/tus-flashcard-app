/**
 * Defaults a brand-new collection starts with that differ from the ones an existing collection
 * keeps.
 *
 * FSRS: the app is presented as an FSRS reviewer, so a learner who starts today is scheduled by
 * it from the first card. Anki leaves FSRS off until it is switched on, and so does every
 * collection that existed before this default: the stored switch is never reinterpreted. The
 * switch is only written where there is nothing to reinterpret — no saved settings (the learner,
 * a restore or an imported collection would have written them) and no review history.
 */

import { getDB } from './db';
import { getDbSetting } from './dbSettings';
import { APP_SETTINGS_META_KEY, loadSettings, saveCollectionDeckOptions } from './settingsStore';

/** Turn FSRS on for a collection created just now. Returns whether it did. */
export function enableFsrsForFreshCollection(): boolean {
    if (getDbSetting(APP_SETTINGS_META_KEY) !== null) return false;
    const reviewed = getDB().getFirstSync<{ found: number }>('SELECT EXISTS(SELECT 1 FROM revlog) AS found')?.found;
    if (reviewed) return false;
    const current = loadSettings();
    saveCollectionDeckOptions({
        newCardsIgnoreReviewLimit: current.newCardsIgnoreReviewLimit,
        limitsStartFromTop: current.limitsStartFromTop,
        fsrsEnabled: true,
    });
    return true;
}

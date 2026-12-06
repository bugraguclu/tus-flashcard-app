/**
 * Writes the first-run flow's answers to the places the rest of the app already reads: the exam
 * date and the study pet with the Kronometre's preferences, the reminder time with the app
 * settings, and the target branch, last mock score and daily new-card goal as one row of their
 * own (the queue has no daily new-card limit to set), and the card text size with the app settings
 * (`cardZoomPercent`). The appearance and the accent colour are saved the moment they are picked
 * (`saveOnboardingLook`), so the flow itself changes with them.
 *
 * FSRS is not touched here: a new collection is created with it on (`enableFsrsForFreshCollection`)
 * and the flow only reports the switch as it stands.
 */
import { getDbSetting, setDbSetting } from './dbSettings';
import {
    onboardingProfile,
    onboardingSettingsPatch,
    parseOnboardingProfile,
    type OnboardingAnswers,
    type OnboardingProfile,
    type OnboardingThemeMode,
} from './onboarding';
import { loadSettings, saveSettingsDurably } from './settingsStore';
import { loadStopwatchPrefs, saveStopwatchPrefs } from './stopwatchStore';

export const ONBOARDING_PROFILE_KEY = 'onboarding_profile_v1';

export function loadOnboardingProfile(): OnboardingProfile | null {
    return parseOnboardingProfile(getDbSetting(ONBOARDING_PROFILE_KEY));
}

/** Keeps the appearance or the accent colour at once; false if the save failed and the old one stays. */
export async function saveOnboardingLook(look: { themeMode?: OnboardingThemeMode; accentColor?: string }): Promise<boolean> {
    const result = await saveSettingsDurably({ ...loadSettings(), ...look });
    return result.ok;
}

export interface OnboardingApplyResult {
    /** False when the settings row could not be written; the Kronometre's part is still kept. */
    settingsSaved: boolean;
}

/**
 * Keeps everything but the appearance and the accent colour. Safe to run twice: closing the app between this and the
 * last screen starts the flow over, and the second run writes the same rows again.
 */
export async function applyOnboardingAnswers(answers: OnboardingAnswers): Promise<OnboardingApplyResult> {
    const prefs = loadStopwatchPrefs();
    saveStopwatchPrefs({ ...prefs, examDate: answers.examYmd ?? prefs.examDate, pet: answers.pet });
    setDbSetting(ONBOARDING_PROFILE_KEY, JSON.stringify(onboardingProfile(answers)));
    try {
        // A failed settings write must not end the flow.
        const result = await saveSettingsDurably({ ...loadSettings(), ...onboardingSettingsPatch(answers) });
        return { settingsSaved: result.ok };
    } catch (error) {
        console.warn('[Onboarding] settings were not saved:', error);
        return { settingsSaved: false };
    }
}

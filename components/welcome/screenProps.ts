import type { OnboardingAnswers } from '../../lib/onboarding';

/** What every screen of the first-run flow is handed. */
export interface ScreenProps {
    answers: OnboardingAnswers;
    set: (patch: Partial<OnboardingAnswers>) => void;
    next: () => void;
    back: () => void;
    /** How far along the flow this screen is, 0–1. */
    progress: number;
}

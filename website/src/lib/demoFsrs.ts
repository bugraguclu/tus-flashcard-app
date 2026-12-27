import { DEFAULT_DECK_CONFIG } from '../../../lib/models';
import { DEFAULT_FSRS_PARAMETERS, FSRS_DEFAULT_DESIRED_RETENTION, fsrsNextStates } from '../../../lib/fsrs';
import { formatDays, formatLearningDelay, hardDelaySecs } from '../../../lib/schedulingIntervals';

// Nominal first-answer example, using the app's FSRS-6 defaults and 1/10-minute learning steps.
// No review history, parameter optimization or per-card fuzz is applied to this static demo.
const steps = DEFAULT_DECK_CONFIG.learningSteps;
const initial = fsrsNextStates(DEFAULT_FSRS_PARAMETERS, null, FSRS_DEFAULT_DESIRED_RETENTION, 0);
const noon = new Date(2026, 0, 1, 12).getTime();
const learningLabel = (minutes: number) => formatLearningDelay(minutes, noon, 4, 20);

export const INITIAL_FSRS_INTERVALS = {
  again: learningLabel(steps[0]),
  hard: learningLabel((hardDelaySecs(steps, 0) ?? 0) / 60),
  good: learningLabel(steps[1]),
  easy: formatDays(Math.round(initial.easy.interval)),
} as const;

/** Minutes until an answered card is due again in this session; Easy leaves the learning steps. */
export const LEARNING_MINUTES = {
  again: steps[0],
  hard: (hardDelaySecs(steps, 0) ?? 0) / 60,
  good: steps[1],
} as const;

/** Leaving the learning steps always means at least a day, as in the app. */
const wholeDays = (interval: number) => formatDays(Math.max(1, Math.round(interval)));
const graduated = (rating: 'again' | 'hard' | 'good') => fsrsNextStates(DEFAULT_FSRS_PARAMETERS, initial[rating].memory, FSRS_DEFAULT_DESIRED_RETENTION, 0);

/** What the four buttons say when a learning card comes back, by the grade that sent it there. */
export const LEARNING_FSRS_INTERVALS = {
  again: { ...INITIAL_FSRS_INTERVALS, easy: wholeDays(graduated('again').easy.interval) },
  hard: { ...INITIAL_FSRS_INTERVALS, easy: wholeDays(graduated('hard').easy.interval) },
  good: {
    again: learningLabel(steps[0]),
    hard: learningLabel((hardDelaySecs(steps, 1) ?? 0) / 60),
    good: wholeDays(graduated('good').good.interval),
    easy: wholeDays(graduated('good').easy.interval),
  },
} as const;

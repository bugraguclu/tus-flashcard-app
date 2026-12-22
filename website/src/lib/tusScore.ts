/** ÖSYM 2026-TUS/2 guide §§1.5, 4.2. No population statistics are inferred. */
export const TUS_GUIDE_URL = 'https://dokuman.osym.gov.tr/web/2026/7/basvuru-kilavuzu-rn15c8-30102957.pdf';

export function sessionNet(correct: number, wrong: number): number | null {
  if (!Number.isInteger(correct) || !Number.isInteger(wrong)
    || correct < 0 || wrong < 0 || correct + wrong > 100) return null;
  return correct - wrong / 4;
}

export function scoreAfterPenalty(score: number, penalty: boolean): number | null {
  if (!Number.isFinite(score) || score < 0 || score > 85) return null;
  return score * (penalty ? 0.95 : 1);
}

export function rawScoreForTarget(target: number, penalty: boolean): number | null {
  if (!Number.isFinite(target) || target < 0 || target > 85) return null;
  const raw = target / (penalty ? 0.95 : 1);
  return raw <= 85 ? raw : null;
}

/** Points per weighted net. An estimate from recent score distributions, not an ÖSYM figure. */
const BASE = 28.5;
const SLOPE = 0.56;
export const MIN_SCORE = 45;
export const MAX_SCORE = 85;
const round1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

export interface ScorePair { k: number; t: number }

/** Guide §4.2: K = 0,4 Temel + 0,6 Klinik; T = 0,6 Temel + 0,4 Klinik. Both tests are taken as equally spread. */
export function estimateScores(temelNet: number, klinikNet: number): ScorePair {
  return {
    k: clamp(BASE + SLOPE * (0.4 * temelNet + 0.6 * klinikNet), 15, MAX_SCORE),
    t: clamp(BASE + SLOPE * (0.6 * temelNet + 0.4 * klinikNet), 15, MAX_SCORE),
  };
}

export type TargetGap =
  | { kind: 'reached'; surplus: number }
  | { kind: 'short'; points: number; klinikNet: number; temelNet: number }
  | { kind: 'impossible' };

/** What separates a Klinik score from a target, in points and in the extra nets of one test alone. */
export function gapToTarget(currentRawK: number, target: number, penalty: boolean): TargetGap {
  const neededRaw = rawScoreForTarget(target, penalty);
  if (neededRaw === null) return { kind: 'impossible' };
  const factor = penalty ? 0.95 : 1;
  const points = target - currentRawK * factor;
  // Compared as shown, to one decimal: a 59,72 target and a 59,7 result are the same number on screen.
  if (round1(points) <= 0) return { kind: 'reached', surplus: Math.max(0, -points) };
  const weighted = (neededRaw - currentRawK) / SLOPE;
  return { kind: 'short', points, klinikNet: Math.ceil(weighted / 0.6), temelNet: Math.ceil(weighted / 0.4) };
}

/** Total net for a target when both tests end with the same net; null above what 200 questions can give. */
export function totalNetForTarget(target: number, penalty: boolean): number | null {
  const raw = rawScoreForTarget(target, penalty);
  if (raw === null) return null;
  const total = Math.round((raw - BASE) / (SLOPE / 2));
  return total <= 200 ? Math.max(0, total) : null;
}

/** Estimated rank bands by Klinik score; the page explains where they come from. */
export function rankBand(k: number): { band: string; note: string } {
  if (k < MIN_SCORE) return { band: '45 barajının altı', note: '45 puanın altında tercih yapılamamaktadır' };
  if (k < 55) return { band: '~16.000 – 26.000+', note: 'Barajın hemen üstü' };
  if (k < 60) return { band: '~7.500 – 16.000', note: 'Orta dilim' };
  if (k < 65) return { band: '~3.200 – 7.500', note: 'Orta-üst dilim' };
  if (k < 70) return { band: '~1.100 – 3.200', note: 'Üst dilim' };
  if (k < 75) return { band: '~300 – 1.100', note: 'Üst dilim' };
  return { band: 'İlk ~300', note: 'En üst dilim' };
}

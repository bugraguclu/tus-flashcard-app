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

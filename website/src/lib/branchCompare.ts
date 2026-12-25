// Pure logic of the "Dalları karşılaştır" block on /tus-taban-puanlari-ve-kontenjan/.
import { foldTr, formatNumber } from './branchTable';

export interface PlacementRow {
  branch: string;
  period: string;
  min: number;
  max: number;
  quota: number;
  empty: number;
}

export const COMPARE_LIMIT = 4;
/** 45 is the threshold for a preference list; the highest placement in the three periods is 85. */
export const AXIS = { from: 45, to: 85, ticks: [45, 55, 65, 75, 85] } as const;

export const branchSlug = (name: string): string =>
  foldTr(name)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Position on the shared score axis, in percent. */
export function axisPercent(score: number): number {
  const p = ((score - AXIS.from) / (AXIS.to - AXIS.from)) * 100;
  return Math.round(Math.max(0, Math.min(100, p)) * 100) / 100;
}

/** "kardiyoloji,goz-hastaliklari" → branch names; unknown and repeated entries are dropped. */
export function branchesFromParam(param: string | null, names: readonly string[]): string[] | null {
  if (param === null) return null;
  const bySlug = new Map(names.map((n) => [branchSlug(n), n]));
  const picked = param.split(',').flatMap((s) => bySlug.get(s.trim()) ?? []);
  return [...new Set(picked)].slice(0, COMPARE_LIMIT);
}

export const branchesToParam = (branches: readonly string[]): string => branches.map(branchSlug).join(',');

/** One or two sentences under a branch: how the lowest score moved and where the reader's score stands. */
export function compareSentence(rows: readonly PlacementRow[], myScore: number | null): string {
  const newest = rows[0];
  if (!newest) return '';
  const oldest = rows[rows.length - 1];
  const parts: string[] = [];
  if (oldest !== newest) {
    const diff = newest.min - oldest.min;
    const size = formatNumber(Math.abs(diff), 2);
    parts.push(
      Math.abs(diff) < 0.005
        ? `En küçük puan ${oldest.period} ile ${newest.period} arasında değişmemiştir.`
        : `En küçük puan ${oldest.period}–${newest.period} arasında ${size} puan ${diff > 0 ? 'yükselmiştir' : 'düşmüştür'}.`,
    );
  }
  if (myScore !== null) {
    const gap = myScore - newest.min;
    const size = formatNumber(Math.abs(gap), 2);
    parts.push(
      gap >= 0
        ? `Girilen puan, ${newest.period} en küçük puanının ${size} puan üstündedir.`
        : `Girilen puan, ${newest.period} en küçük puanının ${size} puan altındadır.`,
    );
  }
  return parts.join(' ');
}

// Whole days use Turkey's UTC+3 calendar, independently of the visitor's time zone.
const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const turkeyDay = (ms: number): number => Math.floor((ms + TURKEY_OFFSET_MS) / DAY_MS);

/** 0 on the exam day, negative once it has passed. */
export const daysUntil = (isoDate: string, now: Date = new Date()): number =>
  turkeyDay(Date.parse(`${isoDate}T00:00:00+03:00`)) - turkeyDay(now.getTime());

/** Re-arm after each update, rather than counting 24-hour intervals from page load. */
export const millisecondsUntilTurkeyMidnight = (now: Date = new Date()): number =>
  (turkeyDay(now.getTime()) + 1) * DAY_MS - TURKEY_OFFSET_MS - now.getTime();

/** Ignore corrupt, future-dated or clock-reversed history; it must never count upwards. */
export function readRememberedDays(isoDate: string, raw: string | null, now: Date = new Date()): number | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const { days, seenAt } = value as { days?: unknown; seenAt?: unknown };
    if (typeof days !== 'number' || !Number.isSafeInteger(days) || days < 0
      || typeof seenAt !== 'number' || !Number.isSafeInteger(seenAt) || seenAt <= 0
      || seenAt > now.getTime()) return null;
    if (days !== Math.max(daysUntil(isoDate, new Date(seenAt)), 0)
      || days < Math.max(daysUntil(isoDate, now), 0)) return null;
    return days;
  } catch {
    return null;
  }
}

/**
 * Which slots a countdown shows, for slots in date order: up to `limit` exams still ahead, then
 * periods ÖSYM has not dated yet (`null`) to fill the places left. Past exams are never shown, so
 * when the left exam passes the right one moves left and the next period takes its place.
 */
export function shownExamSlots(dates: readonly (string | null)[], limit: number, now: Date = new Date()): boolean[] {
  let left = limit;
  const dated = dates.map((date) => {
    if (date === null || left === 0 || daysUntil(date, now) < 0) return false;
    left -= 1;
    return true;
  });
  return dates.map((date, index) => {
    if (dated[index]) return true;
    if (date !== null || left === 0) return false;
    left -= 1;
    return true;
  });
}

/** The `count` TUS periods after one ÖSYM calls "2027-TUS 2. Dönem": two a year, 1. then 2. */
export function followingTusPeriods(name: string, count: number): string[] {
  const match = /^(\d{4})-TUS (\d)\. ?Dönem$/.exec(name);
  if (!match) throw new Error(`Unknown TUS period name: ${name}`);
  let year = Number(match[1]);
  let period = Number(match[2]);
  const names: string[] = [];
  for (let i = 0; i < count; i += 1) {
    if (period === 2) { year += 1; period = 1; } else period = 2;
    names.push(`${year}-TUS ${period}. Dönem`);
  }
  return names;
}

/** "2027" or "2027–2028": the years of these exams, for a heading such as "2027 TUS sınav takvimi". */
export function examYearsLabel(dates: readonly string[]): string {
  const years = [...new Set(dates.map((date) => date.slice(0, 4)))].sort();
  return years.length > 1 ? `${years[0]}–${years.at(-1)}` : (years[0] ?? '');
}

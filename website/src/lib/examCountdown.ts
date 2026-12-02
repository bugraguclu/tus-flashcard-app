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

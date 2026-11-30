// Whole days from today to an exam day, both read as Turkey dates (UTC+3, no daylight saving).
const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const turkeyDay = (ms: number): number => Math.floor((ms + TURKEY_OFFSET_MS) / DAY_MS);

/** 0 on the exam day, negative once it has passed. */
export const daysUntil = (isoDate: string, now: Date = new Date()): number =>
  turkeyDay(Date.parse(`${isoDate}T00:00:00+03:00`)) - turkeyDay(now.getTime());

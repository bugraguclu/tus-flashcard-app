// The practice-exam log of /puan-hesapla/. It lives only in this browser's localStorage, so every
// value read back is checked: a damaged or older entry is dropped, never shown as a score.

export interface ScoreEntry {
  id: string;
  /** yyyy-mm-dd */
  date: string;
  name: string;
  temel: number;
  klinik: number;
  k: number;
  penalty: boolean;
  /** Net per course, when the exam was entered course by course. */
  courses?: Record<string, number>;
}

export const LOG_KEY = 'tusankim:deneme-kaydi';
export const LOG_LIMIT = 100;

const isNet = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100;

function isIsoDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
}

function readEntry(raw: unknown): ScoreEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, unknown>;
  if (typeof e.id !== 'string' || !isIsoDay(e.date) || !isNet(e.temel) || !isNet(e.klinik) || !isNet(e.k)) return null;
  const entry: ScoreEntry = {
    id: e.id,
    date: e.date,
    name: typeof e.name === 'string' ? e.name.slice(0, 60) : '',
    temel: e.temel,
    klinik: e.klinik,
    k: e.k,
    penalty: e.penalty === true,
  };
  if (e.courses && typeof e.courses === 'object') {
    const courses = Object.fromEntries(Object.entries(e.courses).filter(([, net]) => isNet(net))) as Record<string, number>;
    if (Object.keys(courses).length > 0) entry.courses = courses;
  }
  return entry;
}

export function parseLog(raw: string | null): ScoreEntry[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? sortLog(data.map(readEntry).filter((e): e is ScoreEntry => e !== null)) : [];
  } catch {
    return [];
  }
}

/** Oldest first. Array.sort is stable, so two exams of one day keep the order they were saved in. */
export function sortLog(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date));
}

export const totalNet = (e: ScoreEntry): number => e.temel + e.klinik;

export interface CourseChange { id: string; before: number; after: number; change: number }

/** The last two exams entered course by course, the largest loss first. */
export function courseChanges(entries: readonly ScoreEntry[]): { before: ScoreEntry; after: ScoreEntry; rows: CourseChange[] } | null {
  const [after, before] = entries.filter((e) => e.courses).reverse();
  if (!after || !before) return null;
  const rows = Object.keys(after.courses!)
    .filter((id) => id in before.courses!)
    .map((id) => ({ id, before: before.courses![id], after: after.courses![id], change: after.courses![id] - before.courses![id] }))
    .sort((a, b) => a.change - b.change);
  return rows.length > 0 ? { before, after, rows } : null;
}

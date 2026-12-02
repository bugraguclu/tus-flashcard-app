// Reads the TUS rows of ÖSYM's exam calendar page and turns them into `exams.json` entries.
// Pure functions only: `osym-takvim-izleyici.mjs` fetches the page and writes the files.

export const OSYM_CALENDAR_URL = 'https://www.osym.gov.tr/Sayfa/SinavTakvimi';

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** The page's visible text on one line, entities decoded. */
export function calendarText(html) {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ');
}

const ymd = (dmy) => { const [d, m, y] = dmy.split('.'); return `${y}-${m}-${d}`; };

// "TUS Tıpta Uzmanlık Eğitimi Giriş Sınavı 2027-TUS 1. Dönem Başvuru Tarihi: 02.02.2027 10.02.2027"
// Late application ("Geç Başvuru") and placement rows ("Yerleştirme Tercih") are left out.
const ROW = /TUS Tıpta Uzmanlık Eğitimi Giriş Sınavı (\d{4})-TUS ([12])\. ?Dönem (Başvuru|Sınav|Sonuç) Tarihi: (\d\d\.\d\d\.\d{4})(?: \d\d:\d\d)?(?: (\d\d\.\d\d\.\d{4}))?/g;

/** Every TUS period on the page with the dates ÖSYM lists for it, oldest first. */
export function parseTusCalendar(text) {
  const periods = new Map();
  for (const [, year, period, kind, first, second] of text.matchAll(ROW)) {
    const name = `${year}-TUS ${period}. Dönem`;
    const entry = periods.get(name) ?? { name, year: Number(year), period: Number(period) };
    if (kind === 'Başvuru') { entry.applyStart = ymd(first); entry.applyEnd = ymd(second ?? first); }
    if (kind === 'Sınav') entry.examDate = ymd(first);
    if (kind === 'Sonuç') entry.resultDate = ymd(first);
    periods.set(name, entry);
  }
  return [...periods.values()].sort((a, b) => a.year - b.year || a.period - b.period);
}

const parts = (date) => { const [y, m, d] = date.split('-').map(Number); return { y, m, d }; };
export const dateLabel = (date) => { const { y, m, d } = parts(date); return `${d} ${MONTHS[m - 1]} ${y}`; };

/** "2–10 Şubat 2027", "28 Ocak–5 Şubat 2027" or "28 Aralık 2027–5 Ocak 2028". */
export function rangeLabel(start, end) {
  const a = parts(start); const b = parts(end);
  if (start === end) return dateLabel(start);
  if (a.y !== b.y) return `${dateLabel(start)}–${dateLabel(end)}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m - 1]}–${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${a.d}–${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

const NOT_YET = 'ÖSYM henüz açıklamadı';

/** One `exams.json` entry from a parsed period, keeping fields ÖSYM's page does not carry. */
export function examEntry(period, previous = {}) {
  const { y, m } = parts(period.examDate);
  return {
    id: `${period.year}-${period.period}`,
    name: period.name,
    shortName: `${MONTHS[m - 1]} ${y} TUS`,
    examDate: period.examDate,
    examDateLabel: dateLabel(period.examDate),
    applicationLabel: period.applyStart ? rangeLabel(period.applyStart, period.applyEnd) : NOT_YET,
    resultDate: period.resultDate ?? null,
    resultLabel: period.resultDate ? dateLabel(period.resultDate) : NOT_YET,
    preferenceWindowDays: previous.preferenceWindowDays ?? 35,
  };
}

const FIELDS = ['examDate', 'examDateLabel', 'applicationLabel', 'resultDate', 'resultLabel'];

/**
 * Compares the site's exams with ÖSYM's page. A listed period whose dates moved is updated; a
 * period dated after the site's last exam is appended. A period the page no longer lists (an old
 * year) is left alone. Returns the new list and one line per change.
 */
export function planUpdate(exams, periods) {
  const changes = [];
  const next = exams.map((exam) => {
    const period = periods.find((p) => p.name === exam.name && p.examDate);
    if (!period) return exam;
    const fresh = { ...exam, ...examEntry(period, exam), id: exam.id, shortName: exam.shortName };
    for (const field of FIELDS) {
      if (fresh[field] !== exam[field]) changes.push(`${exam.name}: ${field} ${exam[field] ?? '—'} → ${fresh[field] ?? '—'}`);
    }
    // A month move renames the short label too ("Mart 2027 TUS").
    const short = examEntry(period).shortName;
    if (fresh.examDate !== exam.examDate) fresh.shortName = short;
    return fresh;
  });
  const last = next.at(-1)?.examDate ?? '';
  for (const period of periods) {
    if (!period.examDate || period.examDate <= last || next.some((exam) => exam.name === period.name)) continue;
    const entry = examEntry(period, next.at(-1));
    next.push(entry);
    changes.push(`Yeni dönem: ${entry.name} — sınav ${entry.examDateLabel}, başvuru ${entry.applicationLabel}, sonuç ${entry.resultLabel}`);
  }
  return { exams: next, changes };
}

/** `lib/tusExamDates.ts` with its KNOWN_TUS_EXAMS list replaced by these exams. */
export function withKnownExams(source, exams) {
  const list = exams.map((exam) => `    { ymd: '${exam.examDate}', name: '${exam.name}' },`).join('\n');
  const updated = source.replace(
    /(export const KNOWN_TUS_EXAMS: readonly TusExamDate\[\] = \[\n)[\s\S]*?(\n\];)/,
    `$1${list}$2`,
  );
  if (updated === source && !source.includes(list)) throw new Error('KNOWN_TUS_EXAMS not found');
  return updated;
}
